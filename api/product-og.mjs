export default async function handler(req, res) {
  const { id } = req.query;
  const projectId = 'bold-ng-platform-e77d1';
  const siteUrl = 'https://thebold.com.ng';

  let title = 'Bold.ng Marketplace';
  let description = 'Shop verified escrow-protected merchants and local solo sellers on Bold.ng.';
  let image = `${siteUrl}/bold-hq.jpg`;

  if (id) {
    try {
      const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/products/${encodeURIComponent(id)}`;
      const response = await fetch(firestoreUrl);

      if (response.ok) {
        const data = await response.json();
        const f = data.fields || {};

        const prodTitle = f.title?.stringValue;
        const prodPrice = f.price?.integerValue || f.price?.doubleValue || f.price?.stringValue;
        const prodImg = f.img?.stringValue || f.image?.stringValue || f.mediaUrl?.stringValue;
        const prodDesc = f.description?.stringValue;

        if (prodTitle) {
          const formattedPrice = prodPrice
            ? ` - NGN ${Number(prodPrice).toLocaleString('en-NG')}`
            : '';
          title = `${prodTitle}${formattedPrice} | Bold.ng`;
        }
        if (prodDesc) description = prodDesc.slice(0, 160);
        if (prodImg && prodImg.startsWith('http')) {
          image =
            prodImg.includes('res.cloudinary.com') && prodImg.includes('/upload/')
              ? prodImg.replace('/upload/', '/upload/w_800,h_600,c_limit,q_auto,f_jpg/')
              : prodImg;
        }
      }
    } catch (err) {
      console.error('OG metadata fetch failed:', err);
    }
  }

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/\u20A6|₦/g, 'NGN ');

  const productUrl = `${siteUrl}/product/${encodeURIComponent(id || '')}`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
  res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />

  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Bold.ng" />
  <meta property="og:url" content="${escapeHtml(productUrl)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="800" />
  <meta property="og:image:height" content="600" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
</head>
<body>
  <p>View this product on <a href="${escapeHtml(productUrl)}">Bold.ng</a>.</p>
</body>
</html>`);
}
