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

    // Verify Paystack HMAC-SHA512 signature
    const signature = req.headers['x-paystack-signature'];
    const expectedHash = crypto
      .createHmac('sha512', secret)
      .update(rawBody)
      .digest('hex');

    if (!signature || signature !== expectedHash) {
      return res.status(401).json({ error: 'Invalid Paystack signature' });
    }

    const event = JSON.parse(rawBody.toString('utf8'));

    if (event.event === 'charge.success') {
      const data = event.data || {};
      const meta = data.metadata || {};
      const productId = meta.productId;
      const adType = meta.adType === 'sponsored' ? 'sponsored' : 'ad';
      const durationDays = Number(meta.durationDays || 7);
      const targetLocation = meta.targetLocation || 'All Nigeria';

      if (!productId) {
        return res.status(200).json({ received: true, skipped: 'No productId in metadata' });
      }

      // Server-side amount verification (Paystack amounts are in kobo)
      const expectedNaira = AD_PRICING[adType]?.[durationDays] || 3000;
      const expectedKobo = expectedNaira * 100;
      if (Number(data.amount) < expectedKobo) {
        return res.status(200).json({ received: true, skipped: 'Paid amount below required tier price' });
      }

      const now = new Date();
      const expires = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
      const db = getDb();

      await db.collection('products').doc(productId).update({
        adType,
        adDurationDays: durationDays,
        adTargetLocation: targetLocation,
        adAmountNaira: expectedNaira,
        adSenderName: 'Paystack Auto-Bot',
        adPaymentRef: data.reference || 'PAYSTACK',
        adStatus: 'active',
        adApprovedAt: now.toISOString(),
        adExpiresAt: expires.toISOString(),
        adRejectionReason: '',
        promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
        isPromoted: true,
        isPremium: adType === 'sponsored'
      });
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Paystack webhook error:', err);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
}