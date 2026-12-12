const PROJECT_ID =
  process.env.VITE_FIREBASE_PROJECT_ID ||
  process.env.FIREBASE_PROJECT_ID ||
  'bold-ng-platform-e77d1';

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const normalizeCondition = (raw = '') => {
  const val = String(raw).toLowerCase();
  if (val.includes('new')) return 'new';
  if (val.includes('refurb')) return 'refurbished';
  return 'used';
};

const unwrapValue = (val) => {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(unwrapValue);
  if ('mapValue' in val) {
    const obj = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = unwrapValue(v);
    }
    return obj;
  }
  return undefined;
};

async function fetchProducts() {
  // Method 1: Try Firebase Admin SDK if env var is configured
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      const { default: admin } = await import('firebase-admin');
      if (!admin.apps.length) {
        const raw = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
        if (raw.private_key) {
          raw.private_key = raw.private_key.replace(/\\n/g, '\n');
        }
        admin.initializeApp({ credential: admin.credential.cert(raw) });
      }
      const snapshot = await admin.firestore().collection('products').limit(500).get();
      return snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() || {}) }));
    } catch (adminErr) {
      console.warn('Admin SDK fallback to REST:', adminErr.message);
    }
  }

  // Method 2: Fallback to Firestore REST API (same project as sitemap.js)
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/products?pageSize=300`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Firestore REST error: ${resp.status} ${resp.statusText}`);
  }
  const json = await resp.json();
  return (json.documents || []).map((doc) => {
    const id = doc.name.split('/').pop();
    const data = {};
    for (const [k, v] of Object.entries(doc.fields || {})) {
      data[k] = unwrapValue(v);
    }
    return { id, ...data };
  });
}

export default async function handler(req, res) {
  try {
    const onlyPromoted = req.query?.promoted === 'true';
    const products = await fetchProducts();
    const itemsXml = [];

    for (const data of products) {
      const status = String(data.status || '').toLowerCase();
      if (status === 'sold' || status === 'deleted' || status === 'draft' || data.sold === true) {
        continue;
      }

      const isPromoted = Boolean(
        data.isPromoted || data.promoted || data.isFeatured || data.boosted || data.adTier
      );
      if (onlyPromoted && !isPromoted) {
        continue;
      }

      const title = data.title || data.name || '';
      const rawPrice = Number(String(data.price ?? 0).replace(/[^0-9.]/g, ''));
      const imageUrl =
        data.imageUrl ||
        data.image ||
        (Array.isArray(data.images) && data.images.length > 0 ? data.images[0] : '') ||
        data.thumbnail ||
        '';

      if (!title || !rawPrice || rawPrice <= 0 || !String(imageUrl).startsWith('http')) {
        continue;
      }

      const description = (data.description || data.notes || title).slice(0, 4900);
      const brand = data.brand || data.sellerName || data.storeName || 'Bold.ng';
      const condition = normalizeCondition(data.condition || title);

      itemsXml.push(`
    <item>
      <g:id>${escapeXml(data.id)}</g:id>
      <g:title>${escapeXml(title)}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>https://thebold.com.ng/product/${escapeXml(data.id)}</g:link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:condition>${condition}</g:condition>
      <g:availability>in stock</g:availability>
      <g:price>${rawPrice.toFixed(2)} NGN</g:price>
    </item>`);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Bold.ng Marketplace Catalog</title>
    <link>https://thebold.com.ng</link>
    <description>Verified deals and listings on Bold.ng</description>${itemsXml.join('')}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate');
    return res.status(200).send(xml);
  } catch (error) {
    console.error('Meta feed error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate product feed' });
  }
}
