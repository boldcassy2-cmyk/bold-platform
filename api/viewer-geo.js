export default function handler(req, res) {
  const rawCity = req.headers['x-vercel-ip-city'] || '';
  const rawRegion = req.headers['x-vercel-ip-country-region'] || '';
  const country = req.headers['x-vercel-ip-country'] || 'NG';

  let city = '';
  try {
    city = rawCity ? decodeURIComponent(String(rawCity)) : '';
  } catch {
    city = String(rawCity);
  }

  const place = city || rawRegion || '';
  const location = place ? `${place}, ${country}` : country === 'NG' ? 'Nigeria' : country;

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ city: city || rawRegion || 'Nigeria', country, location });
}