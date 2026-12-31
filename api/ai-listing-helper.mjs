function formatConditionLabel(raw) {
  const val = String(raw || '').trim().toLowerCase();
  const map = {
    brand_new: 'Brand New',
    new: 'Brand New',
    uk_used: 'UK Used',
    foreign_used: 'Foreign Used',
    nigerian_used: 'Nigerian Used',
    used: 'Clean Used',
    refurbished: 'Refurbished',
    open_box: 'Open Box'
  };
  return map[val] || (val ? val.replace(/[_-]+/g, ' ') : 'Quality Verified');
}

function buildSmartFallback({ prompt, title, category, subCategory, condition, price, location, specs }) {
  const baseText = String(prompt || title || 'Quality Product').trim();
  const condLabel = formatConditionLabel(condition);
  const loc = String(location || 'Nigeria').trim();
  const numericPrice = Number(String(price || '').replace(/[^0-9.]/g, ''));
  const priceLine = numericPrice > 0 ? `₦${numericPrice.toLocaleString('en-NG')}` : 'transparent upfront price';

  const specLines = Object.entries(specs || {})
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .slice(0, 6)
    .map(([k, v]) => `• ${k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}: ${String(v).trim()}`);

  const cleanTitle = `${baseText}${condLabel && !baseText.toLowerCase().includes(condLabel.toLowerCase()) ? ` (${condLabel})` : ''}`.slice(0, 85);

  const descriptionParts = [
    `Upgrade your everyday experience with the ${baseText} — ${condLabel} and ready for immediate delivery or pickup in ${loc}.`,
    '',
    'Key Highlights:',
    ...(specLines.length > 0
      ? specLines
      : [
          `• Condition: ${condLabel}`,
          `• Category: ${subCategory || category || 'Marketplace Deal'}`,
          `• Location: ${loc}`,
          '• Tested and inspected for reliable performance'
        ]),
    '',
    'Buy Safely on Bold.ng:',
    '• Protected by 3-Step Bold-Escrow — funds are held safely until you receive and confirm your item.',
    '• Real, honest upfront pricing — no "DM for price" stress.',
    `• Fast nationwide delivery or physical inspection in ${loc}.`,
    '',
    'Tap "Buy Safely via Escrow" to lock yours in now, or use "Quick Ask Seller" to confirm availability and delivery time.'
  ];

  const baseWords = baseText
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 4);

  const shortName = baseWords.join(' ') || 'product';
  const keywords = Array.from(
    new Set([
      `${shortName} price in Nigeria`,
      `buy ${shortName} ${loc.split(',')[0].trim() || 'Lagos'}`,
      `${shortName} ${condLabel.toLowerCase()}`,
      subCategory ? `${subCategory.toLowerCase()} Nigeria` : 'online shopping Nigeria',
      category ? `${category.toLowerCase()} deals Lagos` : 'verified deals Nigeria',
      'Bold.ng escrow',
      'safe online shopping Nigeria',
      'verified sellers Nigeria'
    ])
  ).slice(0, 8);

  const socialCaption = `${cleanTitle} — ${priceLine}\n\nCondition: ${condLabel} | Location: ${loc}\nPay safely with 3-Step Bold-Escrow (money is only released after you confirm delivery).\n\nOrder or chat privately on www.thebold.com.ng`;

  return {
    title: cleanTitle,
    description: descriptionParts.join('\n'),
    keywords,
    socialCaption,
    source: 'template'
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const prompt = String(body.prompt || '').trim();
    const title = String(body.title || '').trim();
    const category = String(body.category || '').trim();
    const subCategory = String(body.subCategory || '').trim();
    const condition = String(body.condition || 'brand_new').trim();
    const price = String(body.price || '').trim();
    const location = String(body.location || 'Lagos').trim();
    const specs = body.specs && typeof body.specs === 'object' ? body.specs : {};

    if (!prompt && !title) {
      return res.status(400).json({ error: 'Please enter a few product details or a rough title first.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json(
        buildSmartFallback({ prompt, title, category, subCategory, condition, price, location, specs })
      );
    }

    const condLabel = formatConditionLabel(condition);
    const specText = Object.entries(specs)
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');

    const instruction = [
      'You are an expert Nigerian e-commerce copywriter for Bold.ng (www.thebold.com.ng), a trusted marketplace with 3-Step Bold-Escrow protection.',
      'Write a high-converting listing from the seller notes below.',
      'Rules:',
      '1. Never include "DM for price" or "Call for price".',
      '2. Keep "title" crisp, SEO-friendly, and under 85 characters.',
      '3. Make "description" scannable with short bullet points, honest specs, and a brief Bold-Escrow buyer trust note.',
      '4. Return 8 high-intent Nigerian buyer SEO keywords in "keywords" (strings only).',
      '5. Write a short, punchy WhatsApp Status / Facebook ad caption in "socialCaption" mentioning www.thebold.com.ng and Bold-Escrow.',
      'Return valid JSON with exact keys: title, description, keywords, socialCaption.',
      '',
      `Seller notes: ${prompt || title}`,
      title ? `Current title: ${title}` : '',
      category ? `Category: ${category} / ${subCategory}` : '',
      `Condition: ${condLabel}`,
      price ? `Price (Naira): ${price}` : '',
      `Location: ${location}`,
      specText ? `Specs: ${specText}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 14000);

    try {
      const geminiResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: instruction }] }],
            generationConfig: {
              temperature: 0.6,
              responseMimeType: 'application/json'
            }
          })
        }
      );

      clearTimeout(timeout);

      if (!geminiResp.ok) {
        return res.status(200).json(
          buildSmartFallback({ prompt, title, category, subCategory, condition, price, location, specs })
        );
      }

      const geminiData = await geminiResp.json();
      const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleaned);

      const fallback = buildSmartFallback({ prompt, title, category, subCategory, condition, price, location, specs });
      return res.status(200).json({
        title: String(parsed.title || fallback.title).trim().slice(0, 95),
        description: String(parsed.description || fallback.description).trim(),
        keywords: Array.isArray(parsed.keywords) && parsed.keywords.length > 0
          ? parsed.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 10)
          : fallback.keywords,
        socialCaption: String(parsed.socialCaption || fallback.socialCaption).trim(),
        source: 'gemini'
      });
    } catch {
      clearTimeout(timeout);
      return res.status(200).json(
        buildSmartFallback({ prompt, title, category, subCategory, condition, price, location, specs })
      );
    }
  } catch (err) {
    console.error('ai-listing-helper error:', err);
    return res.status(500).json({ error: 'Could not generate listing right now. Please try again.' });
  }
}