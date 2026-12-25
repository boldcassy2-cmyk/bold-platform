export default async function handler(req, res) {
  const { id, type, slug } = req.query;
  const projectId = 'bold-ng-platform-e77d1';
  const siteUrl = 'https://thebold.com.ng';

  const isBlog = type === 'blog' || Boolean(slug);

  let title = isBlog ? 'Bold.ng Blog' : 'Bold.ng Marketplace';
  let description = isBlog
    ? 'Guides, tips, and updates from Bold.ng — Nigeria’s scam-free hybrid marketplace.'
    : 'Shop verified escrow-protected merchants and local solo sellers on Bold.ng.';
  let image = `${siteUrl}/bold-hq.jpg`;
  let pageUrl = isBlog
    ? `${siteUrl}/blog/${encodeURIComponent(slug || '')}`
    : `${siteUrl}/product/${encodeURIComponent(id || '')}`;

  try {
    if (isBlog && slug) {
      let fields = null;

      // 1. Query blogPosts by slug
      const queryUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`;
      const queryRes = await fetch(queryUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'blogPosts' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'slug' },
                op: 'EQUAL',
                value: { stringValue: String(slug) },
              },
            },
            limit: 1,
          },
        }),
      });

      if (queryRes.ok) {
        const rows = await queryRes.json();
        if (Array.isArray(rows) && rows[0]?.document?.fields) {
          fields = rows[0].document.fields;
        }
      }

      // 2. Fallback: direct lookup by document ID
      if (!fields) {
        const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/blogPosts/${encodeURIComponent(slug)}`;
        const docRes = await fetch(docUrl);
        if (docRes.ok) {
          const docData = await docRes.json();
          fields = docData.fields || null;
        }
      }

      if (fields) {
        const postTitle = fields.title?.stringValue;
        const postDesc =
          fields.excerpt?.stringValue ||
          fields.summary?.stringValue ||
          fields.body?.stringValue ||
          fields.content?.stringValue;
        const postImg =
          fields.coverImage?.stringValue ||
          fields.coverPhoto?.stringValue ||
          fields.image?.stringValue ||
          fields.img?.stringValue ||
          fields.imageUrl?.stringValue ||
          fields.photoUrl?.stringValue;

        if (postTitle) title = `${postTitle} | Bold.ng`;
        if (postDesc) description = postDesc.replace(/\s+/g, ' ').trim().slice(0, 160);
        if (postImg && postImg.startsWith('http')) {
          image =
            postImg.includes('res.cloudinary.com') && postImg.includes('/upload/')
              ? postImg.replace('/upload/', '/upload/w_600,h_315,c_limit,q_auto:eco,f_jpg/')
              : postImg;
        }
      }
    } else if (id) {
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
    }
  } catch (err) {
    console.error('OG metadata fetch failed:', err);
  }

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\u20A6|₦/g, 'NGN ');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
  res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="${isBlog ? 'article' : 'website'}" />
  <meta property="og:site_name" content="Bold.ng" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="600" />
  <meta property="og:image:height" content="315" />
  <meta property="og:url" content="${escapeHtml(pageUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
</body>
</html>`);
}