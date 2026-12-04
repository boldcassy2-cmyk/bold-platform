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
    const { reference, productId: fallbackProductId } = req.body || {};
    if (!reference) {
      return res.status(400).json({ error: 'Missing transaction reference' });
    }

    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return res.status(500).json({ error: 'Missing PAYSTACK_SECRET_KEY' });
    }

    // Verify directly with Paystack's server API
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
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

    const meta = data.metadata || {};
    const productId = meta.productId || fallbackProductId;
    if (!productId) {
      return res.status(400).json({ error: 'Missing productId in transaction metadata' });
    }

    const adType = meta.adType === 'sponsored' ? 'sponsored' : 'ad';
    const durationDays = Number(meta.durationDays || 7);
    const targetLocation = meta.targetLocation || 'All Nigeria';
    const expectedNaira = AD_PRICING[adType]?.[durationDays] || 3000;
    const expectedKobo = expectedNaira * 100;

    if (Number(data.amount) < expectedKobo) {
      return res.status(400).json({ error: 'Paid amount is less than required campaign price' });
    }

    const db = getDb();
    const productRef = db.collection('products').doc(productId);
    const snap = await productRef.get();

    if (!snap.exists) {
      return res.status(404).json({ error: 'Listing not found in Firestore' });
    }

    // Prevent duplicate duration stacking if webhook already activated this exact reference
    const existing = snap.data() || {};
    if (existing.adStatus === 'active' && existing.adPaymentRef === data.reference) {
      return res.status(200).json({
        activated: true,
        alreadyActive: true,
        adExpiresAt: existing.adExpiresAt
      });
    }

    const now = new Date();
    const expires = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    await productRef.update({
      adType,
      adDurationDays: durationDays,
      adTargetLocation: targetLocation,
      adAmountNaira: expectedNaira,
      adSenderName: 'Paystack Auto-Bot',
      adPaymentRef: data.reference || reference,
      adStatus: 'active',
      adApprovedAt: now.toISOString(),
      adExpiresAt: expires.toISOString(),
      adRejectionReason: '',
      promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
      isPromoted: true,
      isPremium: adType === 'sponsored'
    });

    return res.status(200).json({
      activated: true,
      adType,
      durationDays,
      adExpiresAt: expires.toISOString()
    });
  } catch (err) {
    console.error('Verify Paystack Ad error:', err);
    return res.status(500).json({ error: 'Server error verifying Paystack payment' });
  }
}