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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({
      ok: false,
      error: 'Server is missing PAYSTACK_SECRET_KEY environment variable.',
    });
  }

  // GET /api/verify-bank -> Return active Nigerian banks & bank codes
  if (req.method === 'GET') {
    try {
      const bankRes = await fetch(
        'https://api.paystack.co/bank?country=nigeria&perPage=100',
        {
          headers: {
            Authorization: `Bearer ${secretKey}`,
          },
        }
      );

      const bankJson = await bankRes.json();
      if (!bankRes.ok || !bankJson.status) {
        return res.status(bankRes.status || 502).json({
          ok: false,
          error: bankJson.message || 'Unable to load Nigerian bank list.',
        });
      }

      const seen = new Set();
      const banks = (bankJson.data || [])
        .filter((b) => b.active && b.code && !seen.has(b.code) && seen.add(b.code))
        .map((b) => ({ name: b.name, code: b.code }))
        .sort((a, b) => a.name.localeCompare(b.name));

      res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate');
      return res.status(200).json({ ok: true, banks });
    } catch (err) {
      console.error('Paystack bank list error:', err);
      return res.status(500).json({
        ok: false,
        error: 'Failed to reach Paystack bank directory.',
      });
    }
  }

  // POST /api/verify-bank -> Resolve 10-digit NUBAN account name
  if (req.method === 'POST') {
    let body = {};
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
    }

    const accountNumber = String(body.accountNumber || '').replace(/\D/g, '');
    const bankCode = String(body.bankCode || '').trim();

    if (!/^\d{10}$/.test(accountNumber)) {
      return res.status(400).json({
        ok: false,
        error: 'Account number must be exactly 10 digits.',
      });
    }

    if (!/^[a-zA-Z0-9]{2,15}$/.test(bankCode)) {
      return res.status(400).json({
        ok: false,
        error: 'A valid bank code is required.',
      });
    }

    try {
      const url = `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(
        accountNumber
      )}&bank_code=${encodeURIComponent(bankCode)}`;

      const paystackRes = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
      });

      const data = await paystackRes.json();

      if (!paystackRes.ok || !data.status) {
        const statusCode = paystackRes.status === 422 ? 422 : 400;
        return res.status(statusCode).json({
          ok: false,
          error:
            data.message ||
            'Could not resolve account name. Check the account number and selected bank.',
        });
      }

      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({
        ok: true,
        accountNumber: data.data.account_number,
        accountName: data.data.account_name,
        bankId: data.data.bank_id ?? null,
      });
    } catch (err) {
      console.error('Paystack resolve error:', err);
      return res.status(500).json({
        ok: false,
        error: 'Bank verification service is temporarily unavailable.',
      });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed.' });
}
