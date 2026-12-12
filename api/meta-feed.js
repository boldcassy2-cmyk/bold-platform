import admin from 'firebase-admin';

if (!admin.apps.length) {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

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

export default async function handler(req, res) {
  try {
    const onlyPromoted = req.query?.promoted === 'true';
    const snapshot = await db.collection('products').limit(500).get();

    const itemsXml = [];

    snapshot.forEach((doc) => {
      const data = doc.data() || {};

      // Skip inactive or sold items
      const status = String(data.status || '').toLowerCase();
      if (status === 'sold' || status === 'deleted' || status === 'draft' || data.sold === true) {
        return;
      }

      // Optional filter for paid/boosted ads only (?promoted=true)
      const isPromoted = Boolean(
        data.isPromoted || data.promoted || data.isFeatured || data.boosted || data.adTier
      );
      if (onlyPromoted && !isPromoted) {
        return;
      }

      const title = data.title || data.name || '';
      const rawPrice = Number(String(data.price ?? 0).replace(/[^0-9.]/g, ''));
      const imageUrl =
        data.imageUrl ||
        data.image ||
        (Array.isArray(data.images) && data.images.length > 0 ? data.images[0] : '') ||
        data.thumbnail ||
        '';

      // Meta & Google require title, valid price, and full https image URL
      if (!title || !rawPrice || rawPrice <= 0 || !String(imageUrl).startsWith('http')) {
        return;
      }

      const description = (data.description || data.notes || title).slice(0, 4900);
      const brand = data.brand || data.sellerName || data.storeName || 'Bold.ng';
      const condition = normalizeCondition(data.condition || title);

      itemsXml.push(`
    <item>
      <g:id>${escapeXml(doc.id)}</g:id>
      <g:title>${escapeXml(title)}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>https://thebold.com.ng/product/${escapeXml(doc.id)}</g:link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:condition>${condition}</g:condition>
      <g:availability>in stock</g:availability>
      <g:price>${rawPrice.toFixed(2)} NGN</g:price>
    </item>`);
    });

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
    return res.status(500).json({ error: 'Failed to generate product feed' });
  }
}
