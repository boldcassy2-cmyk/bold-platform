const PROJECT_ID = 'bold-ng-platform-e77d1';
const SITE_URL = 'https://www.thebold.com.ng';

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getField(fields, key) {
  const f = fields?.[key];
  if (!f) return '';
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.integerValue !== undefined) return Number(f.integerValue);
  if (f.doubleValue !== undefined) return Number(f.doubleValue);
  if (f.booleanValue !== undefined) return f.booleanValue;
  if (f.arrayValue?.values) {
    return f.arrayValue.values.map((v) => v.stringValue || '').filter(Boolean);
  }
  return '';
}

function mapCondition(raw = '') {
  const val = String(raw).toLowerCase();
  if (val.includes('new') && !val.includes('used')) return 'new';
  if (val.includes('refurb')) return 'refurbished';
  return 'used';
}

export default async function handler(req, res) {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/products?pageSize=200`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Firestore REST error: ${response.status}`);
    }

    const data = await response.json();
    const docs = data.documents || [];

    const itemsXml = docs
      .map((doc) => {
        const id = doc.name.split('/').pop();
        const f = doc.fields || {};

        const title = getField(f, 'title') || getField(f, 'name');
        const price = Number(getField(f, 'price') || 0);
        const description =
          getField(f, 'description') ||
          `${title} available on Bold.ng with Escrow Buyer Protection.`;

        const imagesArr = getField(f, 'images');
        const imageLink =
          getField(f, 'image') ||
          getField(f, 'imageUrl') ||
          (Array.isArray(imagesArr) && imagesArr[0]) ||
          '';

        if (!title || price <= 0 || !imageLink) return '';

        const condition = mapCondition(getField(f, 'condition') || title);
        const brand = getField(f, 'brand') || 'Bold.ng Merchant';
        const category = getField(f, 'category') || 'Marketplace';
        const productLink = `${SITE_URL}/product/${encodeURIComponent(id)}`;

        return `    <item>
      <g:id>${escapeXml(id)}</g:id>
      <g:title>${escapeXml(title.slice(0, 150))}</g:title>
      <g:description>${escapeXml(String(description).slice(0, 5000))}</g:description>
      <g:link>${escapeXml(productLink)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
      <g:availability>in_stock</g:availability>
      <g:price>${price.toFixed(2)} NGN</g:price>
      <g:condition>${condition}</g:condition>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:product_type>${escapeXml(category)}</g:product_type>
    </item>`;
      })
      .filter(Boolean)
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Bold.ng Marketplace</title>
    <link>${SITE_URL}</link>
    <description>Verified Escrow Marketplace in Nigeria</description>
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('Product feed error:', err);
    return res.status(500).send('Failed to generate product feed');
  }
}
