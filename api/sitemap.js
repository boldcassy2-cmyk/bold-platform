const SITE_URL = 'https://thebold.com.ng';
const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'bold-ng-platform-e77d1';

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function readField(fields, key) {
  const val = fields?.[key];
  if (!val) return null;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  return null;
}

export default async function handler(req, res) {
  const nowMs = Date.now();
  const todayIso = new Date().toISOString().split('T')[0];

  const staticRoutes = [
    { loc: `${SITE_URL}/`, changefreq: 'daily', priority: '1.0', lastmod: todayIso },
    { loc: `${SITE_URL}/marketplace`, changefreq: 'hourly', priority: '0.9', lastmod: todayIso },
    { loc: `${SITE_URL}/escrow`, changefreq: 'weekly', priority: '0.7', lastmod: todayIso },
    { loc: `${SITE_URL}/signup`, changefreq: 'monthly', priority: '0.6', lastmod: todayIso }
  ];

  let productEntries = [];

  if (PROJECT_ID) {
    try {
      const endpoint = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/products?pageSize=1000`;
      const response = await fetch(endpoint);

      if (response.ok) {
        const data = await response.json();
        const docs = Array.isArray(data.documents) ? data.documents : [];

        productEntries = docs
          .map((doc) => {
            const id = doc.name?.split('/').pop();
            const fields = doc.fields || {};
            const status = readField(fields, 'status');
            const isSold = readField(fields, 'isSold');

            if (!id || status === 'sold' || isSold === true) return null;

            const adStatus = readField(fields, 'adStatus');
            const adType = readField(fields, 'adType');
            const promoTier = readField(fields, 'promoTier');
            const isPremium = readField(fields, 'isPremium');
            const adExpiresAt = readField(fields, 'adExpiresAt');

            let isActiveAd = adStatus === 'active';
            if (isActiveAd && adExpiresAt) {
              const expMs = new Date(adExpiresAt).getTime();
              if (!Number.isNaN(expMs) && expMs <= nowMs) {
                isActiveAd = false;
              }
            }

            const isSponsored =
              isActiveAd && (adType === 'sponsored' || promoTier === 'premium' || isPremium === true);

            const lastmodRaw = doc.updateTime || readField(fields, 'adApprovedAt') || todayIso;
            const lastmod = String(lastmodRaw).split('T')[0];

            return {
              loc: `${SITE_URL}/product/${encodeURIComponent(id)}`,
              lastmod,
              changefreq: isSponsored ? 'daily' : isActiveAd ? 'daily' : 'weekly',
              priority: isSponsored ? '1.0' : isActiveAd ? '0.9' : '0.8',
              rank: isSponsored ? 3 : isActiveAd ? 2 : 1
            };
          })
          .filter(Boolean)
          .sort((a, b) => b.rank - a.rank);
      }
    } catch (err) {
      console.error('Sitemap Firestore fetch error:', err);
    }
  }

  const allUrls = [...staticRoutes, ...productEntries];
  const xmlItems = allUrls
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${escapeXml(u.changefreq)}</changefreq>
    <priority>${escapeXml(u.priority)}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlItems}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(xml);
}