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

async function fetchAllProducts() {
  let docs = [];
  let pageToken = '';

  do {
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/products?pageSize=300${tokenParam}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Firestore REST error: ${res.status}`);

    const data = await res.json();
    if (Array.isArray(data.documents)) {
      docs = docs.concat(data.documents);
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken && docs.length < 5000);

  return docs;
}

export default async function handler(req, res) {
  try {
    const docs = await fetchAllProducts();
    const today = new Date().toISOString().split('T')[0];

    const staticUrls = [
      { loc: `${SITE_URL}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
      { loc: `${SITE_URL}/terms`, lastmod: today, changefreq: 'monthly', priority: '0.4' }
    ];

    const staticXml = staticUrls
      .map(
        (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
      )
      .join('\n');

    const productXml = docs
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
        const imageLink =
          getField(f, 'image') ||
          getField(f, 'imageUrl') ||
          (Array.isArray(imagesArr) && imagesArr[0]) ||
          '';

        const lastmod = doc.updateTime
          ? doc.updateTime.split('T')[0]
          : today;

        const priceTag = price > 0 ? ` - NGN ${price.toLocaleString('en-NG')}` : '';
        const imageTitle = `${title}${priceTag} in ${city} | Bold.ng`;
        const productUrl = `${SITE_URL}/product/${encodeURIComponent(id)}`;

        const imageBlock = imageLink
          ? `\n    <image:image>
      <image:loc>${escapeXml(imageLink)}</image:loc>
      <image:title>${escapeXml(imageTitle.slice(0, 150))}</image:title>
    </image:image>`
          : '';

        return `  <url>
    <loc>${escapeXml(productUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>${imageBlock}
  </url>`;
      })
      .filter(Boolean)
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${staticXml}
${productXml}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('Sitemap error:', err);
    return res.status(500).send('Failed to generate sitemap');
  }
}
