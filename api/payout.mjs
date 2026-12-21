const ALLOWED_ORIGINS = [
  'https://thebold.com.ng',
  'https://www.thebold.com.ng',
  'http://localhost:5173',
  'http://localhost:3000',
];

export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({
      ok: false,
      error: 'Server is missing PAYSTACK_SECRET_KEY environment variable.',
    });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
  }

  const accountNumber = String(body.accountNumber || '').replace(/\D/g, '');
  const bankCode = String(body.bankCode || '').trim();
  const accountName = String(body.accountName || 'BOLD.NG Merchant').trim();
  const amountNaira = Number(body.amountNaira || 0);
  const txId = String(body.txId || 'order').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  const reason = String(body.reason || 'BOLD.NG Escrow Merchant Payout').slice(0, 100);

  if (!/^\d{10}$/.test(accountNumber) || !bankCode) {
    return res.status(400).json({
      ok: false,
      error: 'Merchant 10-digit account number and bank code are required.',
    });
  }

  if (!Number.isFinite(amountNaira) || amountNaira < 100) {
    return res.status(400).json({
      ok: false,
      error: 'Payout amount must be at least ₦100.',
    });
  }

  try {
    // Step 1: Create (or fetch) Paystack Transfer Recipient
    const recipientRes = await fetch('https://api.paystack.co/transferrecipient', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'nuban',
        name: accountName,
        account_number: accountNumber,
        bank_code: bankCode,
        currency: 'NGN',
      }),
    });

    const recipientJson = await recipientRes.json();
    if (!recipientRes.ok || !recipientJson.status || !recipientJson.data?.recipient_code) {
      return res.status(400).json({
        ok: false,
        error: recipientJson.message || 'Could not register merchant bank recipient on Paystack.',
      });
    }

    const recipientCode = recipientJson.data.recipient_code;
    const reference = `bold_${txId}_${Date.now()}`.toLowerCase().slice(0, 48);

    // Step 2: Initiate Paystack Transfer (amount in kobo)
    const transferRes = await fetch('https://api.paystack.co/transfer', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: 'balance',
        amount: Math.round(amountNaira * 100),
        recipient: recipientCode,
        reason,
        reference,
      }),
    });

    const transferJson = await transferRes.json();
    if (!transferRes.ok || !transferJson.status) {
      return res.status(400).json({
        ok: false,
        error: transferJson.message || 'Paystack transfer failed. Check your Paystack Balance and Transfer settings.',
      });
    }

    return res.status(200).json({
      ok: true,
      transferCode: transferJson.data?.transfer_code || '',
      reference: transferJson.data?.reference || reference,
      status: transferJson.data?.status || 'success',
      recipientCode,
      amountNaira,
    });
  } catch (err) {
    console.error('Paystack payout error:', err);
    return res.status(500).json({
      ok: false,
      error: 'Payout service could not reach Paystack.',
    });
  }
}
