import crypto from 'crypto';
import admin from 'firebase-admin';

// Keep raw body intact so HMAC-SHA512 signature verification matches Paystack's exact bytes
export const config = {
  api: {
    bodyParser: false
  }
};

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

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

function isValidSignature(rawBody, signature, secret) {
  if (!signature || typeof signature !== 'string') return false;
  const expectedHex = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedHex, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const rawBody = await readRawBody(req);
    const secret = process.env.PAYSTACK_SECRET_KEY;

    if (!secret) {
      return res.status(500).json({ error: 'Missing PAYSTACK_SECRET_KEY' });
    }

    const signature = req.headers['x-paystack-signature'];
    if (!isValidSignature(rawBody, signature, secret)) {
      return res.status(401).json({ error: 'Invalid Paystack signature' });
    }

    const event = JSON.parse(rawBody.toString('utf8'));

    if (event.event !== 'charge.success') {
      return res.status(200).json({ received: true, ignored: event.event });
    }

    const data = event.data || {};
    const reference = String(data.reference || '').trim();
    const meta = data.metadata || {};
    const productId = String(meta.productId || '').trim();
    const adType = meta.adType === 'sponsored' ? 'sponsored' : 'ad';
    const durationDays = Number(meta.durationDays);
    const targetLocation = String(meta.targetLocation || 'All Nigeria').trim();
    const sellerUid = String(meta.sellerUid || '').trim();

    if (!reference || !productId) {
      return res.status(200).json({ received: true, skipped: 'Missing reference or productId' });
    }

    // Strict tier & currency validation (prevents durationDays tampering)
    const expectedNaira = AD_PRICING[adType]?.[durationDays];
    if (!expectedNaira) {
      return res.status(200).json({ received: true, skipped: `Invalid durationDays: ${durationDays}` });
    }
    if (String(data.currency || '').toUpperCase() !== 'NGN') {
      return res.status(200).json({ received: true, skipped: `Invalid currency: ${data.currency}` });
    }

    const expectedKobo = expectedNaira * 100;
    if (Number(data.amount) < expectedKobo) {
      return res.status(200).json({ received: true, skipped: 'Paid amount below required tier price' });
    }

    const db = getDb();
    const orderRef = db.collection('ad_orders').doc(reference);
    const productRef = db.collection('products').doc(productId);

    const outcome = await db.runTransaction(async (tx) => {
      const existingOrder = await tx.get(orderRef);
      if (existingOrder.exists && existingOrder.data()?.status === 'active') {
        return { duplicate: true };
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
        reference,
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
        adPaymentRef: reference,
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

      return { activated: true, expiresIso };
    });

    return res.status(200).json({ received: true, ...outcome });
  } catch (err) {
    console.error('Paystack webhook error:', err);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
}
