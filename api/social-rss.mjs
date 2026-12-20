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
  if (f.arrayValue?.values) {
    return f.arrayValue.values.map((v) => v.stringValue || '').filter(Boolean);
  }
  return '';
}

export default async function handler(req, res) {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/products?pageSize=100`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Firestore REST error: ${response.status}`);

    const data = await response.json();
    const docs = Array.isArray(data.documents) ? data.documents : [];

    // Sort newest listings first so Make.com catches fresh uploads immediately
    docs.sort((a, b) => new Date(b.createTime || 0) - new Date(a.createTime || 0));

    const itemsXml = docs
      .slice(0, 30)
      .map((doc) => {
        const id = doc.name.split('/').pop();
        const f = doc.fields || {};
        const title = getField(f, 'title') || getField(f, 'name');
        if (!title) return '';

        const price = Number(getField(f, 'price') || 0);
        const city =
          getField(f, 'location') ||
          getField(f, 'city') ||
          getField(f, 'state') ||
          'Nigeria';

        const imagesArr = getField(f, 'images');
        const imageUrl =
          getField(f, 'img') ||
          getField(f, 'image') ||
          getField(f, 'imageUrl') ||
          (Array.isArray(imagesArr) && imagesArr[0]) ||
          '';

        if (!imageUrl || !imageUrl.startsWith('http')) return '';

        const productUrl = `${SITE_URL}/product/${encodeURIComponent(id)}`;
        const formattedPrice = price > 0 ? `₦${price.toLocaleString('en-NG')}` : 'Check price on Bold.ng';
        const pubDate = new Date(doc.createTime || doc.updateTime || Date.now()).toUTCString();

        const caption = [
          `🔥 NEW ON BOLD.NG: ${title}`,
          `💰 Price: ${formattedPrice}`,
          `📍 Location: ${city}`,
          `🛡️ Pay safely with Bold.ng Escrow Buyer Protection or chat the seller directly.`,
          `👉 Buy or inspect here: ${productUrl}`,
          `#BoldNG #NigeriaMarketplace #ShopSafely #EscrowNigeria`
        ].join('\n');

        return `    <item>
      <title>${escapeXml(`${title} - ${formattedPrice}`)}</title>
      <link>${escapeXml(productUrl)}</link>
      <guid isPermaLink="false">${escapeXml(id)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(caption)}</description>
      <enclosure url="${escapeXml(imageUrl)}" type="image/jpeg" />
      <media:content url="${escapeXml(imageUrl)}" medium="image" />
    </item>`;
      })
      .filter(Boolean)
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Bold.ng Marketplace - Latest Listings</title>
    <link>${SITE_URL}</link>
    <description>Latest Escrow-protected listings on Bold.ng Marketplace</description>
    <language>en-ng</language>
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('Social RSS error:', err);
    return res.status(500).send('Failed to generate social RSS feed');
  }
}
