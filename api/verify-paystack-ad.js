import admin from 'firebase-admin';

const AD_PRICING = {
  ad: { 3: 1500, 7: 3000, 14: 5500, 30: 10000 },
  sponsored: { 3: 3000, 7: 6000, 14: 11000, 30: 20000 }
};

function getDb() {
  if (!admin.apps.length) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }
  return admin.firestore();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { reference } = req.body || {};
    const cleanRef = String(reference || '').trim();
    if (!cleanRef) {
      return res.status(400).json({ error: 'Missing transaction reference' });
    }

    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return res.status(500).json({ error: 'Missing PAYSTACK_SECRET_KEY' });
    }

    // Verify directly with Paystack's server API
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(cleanRef)}`,
      {
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const verifyJson = await verifyRes.json();
    const data = verifyJson?.data;

    if (!verifyJson?.status || data?.status !== 'success') {
      return res.status(400).json({
        error: 'Transaction not verified as successful on Paystack',
        paystackStatus: data?.status || 'unknown'
      });
    }

    const verifiedRef = String(data.reference || cleanRef).trim();
    const meta = data.metadata || {};
    const productId = String(meta.productId || '').trim();
    const sellerUid = String(meta.sellerUid || '').trim();

    if (!productId) {
      return res.status(400).json({ error: 'Missing productId in verified transaction metadata' });
    }

    const adType = meta.adType === 'sponsored' ? 'sponsored' : 'ad';
    const durationDays = Number(meta.durationDays);
    const targetLocation = String(meta.targetLocation || 'All Nigeria').trim();

    // Strict tier & currency validation (prevents durationDays tampering)
    const expectedNaira = AD_PRICING[adType]?.[durationDays];
    if (!expectedNaira) {
      return res.status(400).json({ error: `Invalid campaign duration: ${durationDays}` });
    }
    if (String(data.currency || '').toUpperCase() !== 'NGN') {
      return res.status(400).json({ error: `Invalid currency: ${data.currency}` });
    }

    const expectedKobo = expectedNaira * 100;
    if (Number(data.amount) < expectedKobo) {
      return res.status(400).json({ error: 'Paid amount is less than required campaign price' });
    }

    const db = getDb();
    const orderRef = db.collection('ad_orders').doc(verifiedRef);
    const productRef = db.collection('products').doc(productId);

    const outcome = await db.runTransaction(async (tx) => {
      const existingOrder = await tx.get(orderRef);
      if (existingOrder.exists && existingOrder.data()?.status === 'active') {
        return {
          activated: true,
          alreadyActive: true,
          adExpiresAt: existingOrder.data()?.expiresAt || null
        };
      }

      const productSnap = await tx.get(productRef);
      if (!productSnap.exists) {
        return { missingProduct: true };
      }

      const nowMs = Date.now();
      const existingExpiryMs = Date.parse(productSnap.data()?.adExpiresAt || '');
      // Stack days if the product already has an active unexpired boost
      const baseMs = !Number.isNaN(existingExpiryMs) && existingExpiryMs > nowMs ? existingExpiryMs : nowMs;
      const expiresIso = new Date(baseMs + durationDays * 24 * 60 * 60 * 1000).toISOString();
      const nowIso = new Date(nowMs).toISOString();

      tx.set(orderRef, {
        reference: verifiedRef,
        productId,
        sellerUid,
        adType,
        durationDays,
        targetLocation,
        amountKobo: Number(data.amount),
        expectedKobo,
        currency: 'NGN',
        customerEmail: data.customer?.email || '',
        status: 'active',
        paidAt: data.paid_at || nowIso,
        activatedAt: nowIso,
        expiresAt: expiresIso
      });

      tx.update(productRef, {
        adType,
        adDurationDays: durationDays,
        adTargetLocation: targetLocation,
        adAmountNaira: expectedNaira,
        adSenderName: 'Paystack Verified',
        adPaymentRef: verifiedRef,
        adStatus: 'active',
        adApprovedAt: nowIso,
        adExpiresAt: expiresIso,
        adRejectionReason: '',
        promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
        isPromoted: true,
        isPremium: adType === 'sponsored',
        isSponsored: true,
        boostWeight: adType === 'sponsored' ? 20 : 10,
        boostExpiresAt: expiresIso
      });

      return {
        activated: true,
        adType,
        durationDays,
        adExpiresAt: expiresIso
      };
    });

    if (outcome.missingProduct) {
      return res.status(404).json({ error: 'Listing not found in Firestore' });
    }

    return res.status(200).json(outcome);
  } catch (err) {
    console.error('Verify Paystack Ad error:', err);
    return res.status(500).json({ error: 'Server error verifying Paystack payment' });
  }
}
