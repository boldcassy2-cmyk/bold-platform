import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const SITE_URL = 'https://www.thebold.com.ng';
const PRODUCT_BASE_URL = `${SITE_URL}/product`;

function getDb() {
  if (!getApps().length) {
    const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
    if (!raw) throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_JSON');

    const jsonStr = raw.startsWith('{')
      ? raw
      : Buffer.from(raw, 'base64').toString('utf8');
    const serviceAccount = JSON.parse(jsonStr);

    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }

    initializeApp({
      credential: cert(serviceAccount)
    });
  }
  return getFirestore();
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .trim();
}

function getPrimaryImage(data) {
  const candidates = [
    data.imageUrl,
    data.image,
    data.thumbnail,
    Array.isArray(data.images) ? data.images[0] : null
  ];

  for (const item of candidates) {
    const url = typeof item === 'string' ? item : item?.url || item?.src;
    if (typeof url === 'string' && /^https?:\/\//i.test(url.trim())) {
      return url.trim();
    }
  }
  return '';
}

function detectCondition(data) {
  const raw = String(data.condition || '').toLowerCase();
  const text = `${data.title || ''} ${data.description || ''}`.toLowerCase();

  if (raw.includes('refurb') || text.includes('refurbished')) return 'refurbished';
  if (
    raw.includes('used') ||
    raw.includes('fairly') ||
    text.includes('uk used') ||
    text.includes('uk-used') ||
    text.includes('foreign used')
  ) {
    return 'used';
  }
  return 'new';
}

function detectBrand(data) {
  if (data.brand && String(data.brand).trim()) {
    return String(data.brand).trim().slice(0, 70);
  }
  const title = String(data.title || '');
  const knownBrands = ['HP', 'Dell', 'Lenovo', 'Apple', 'MacBook', 'Samsung', 'Asus', 'Acer', 'Sony', 'Tecno', 'Infinix', 'itel'];
  for (const brand of knownBrands) {
    if (new RegExp(`\\b${brand}\\b`, 'i').test(title)) {
      return brand === 'MacBook' ? 'Apple' : brand;
    }
  }
  return 'Bold.ng';
}

function detectAvailability(data) {
  if (String(data.sellerType || '').toLowerCase() === 'solo') return;
      const status = String(data.status || '').toLowerCase();
  if (
    status === 'sold' ||
    status === 'out_of_stock' ||
    data.inStock === false ||
    (typeof data.stock === 'number' && data.stock <= 0)
  ) {
    return 'out_of_stock';
  }
  return 'in_stock';
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).send('Method not allowed');
  }

  try {
    const db = getDb();
    const snapshot = await db.collection('products').limit(1000).get();

    const itemsXml = [];

    snapshot.forEach((doc) => {
      const data = doc.data() || {};
      if (String(data.sellerType || '').toLowerCase() === 'solo') return;
      const status = String(data.status || '').toLowerCase();

      if (['deleted', 'draft', 'rejected', 'suspended', 'hidden'].includes(status)) {
        return;
      }

      const title = String(data.title || '').trim().slice(0, 150);
      const priceNum = Number(data.price);
      const imageLink = getPrimaryImage(data);

      if (!title || !Number.isFinite(priceNum) || priceNum <= 0 || !imageLink) {
        return;
      }

      const description = String(data.description || title).trim().slice(0, 5000);
      const link = `${PRODUCT_BASE_URL}/${encodeURIComponent(doc.id)}`;
      const availability = detectAvailability(data);
      const condition = detectCondition(data);
      const brand = detectBrand(data);
      const category = String(data.category || '').trim();
      if (['real estate', 'property', 'land', 'service', 'vehicle', 'job'].some((b) => category.toLowerCase().includes(b))) return;

      itemsXml.push(`    <item>
      <g:id>${escapeXml(doc.id)}</g:id>
      <g:title>${escapeXml(title)}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${priceNum.toFixed(2)} NGN</g:price>
      <g:condition>${condition}</g:condition>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:identifier_exists>no</g:identifier_exists>${
        category ? `\n      <g:product_type>${escapeXml(category)}</g:product_type>` : ''
      }
    </item>`);
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Bold.ng Marketplace Product Feed</title>
    <link>${SITE_URL}</link>
    <description>Live product catalog for BOLD DOT NG MARKETPLACE (www.thebold.com.ng)</description>
${itemsXml.join('\n')}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('Google Merchant Feed error:', err);
    return res.status(500).send('Feed error: ' + (err?.message || String(err)));
  }
}


