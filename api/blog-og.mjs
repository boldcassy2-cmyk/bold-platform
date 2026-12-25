export default async function handler(req, res) {
  const { slug } = req.query;
  const projectId = 'bold-ng-platform-e77d1';
  const siteUrl = 'https://thebold.com.ng';

  let title = 'Bold.ng Blog';
  let description = 'Guides, tips, and updates from Bold.ng — Nigeria’s scam-free hybrid marketplace.';
  let image = `${siteUrl}/bold-hq.jpg`;

  if (slug) {
    try {
      let fields = null;

      // 1. Query blogPosts where slug == slug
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
              ? postImg.replace('/upload/', '/upload/w_1200,h_630,c_limit,q_auto,f_jpg/')
              : postImg;
        }
      }
    } catch (err) {
      console.error('Blog OG metadata fetch failed:', err);
    }
  }

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const articleUrl = `${siteUrl}/blog/${encodeURIComponent(slug || '')}`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
  res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Bold.ng" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:url" content="${escapeHtml(articleUrl)}" />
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