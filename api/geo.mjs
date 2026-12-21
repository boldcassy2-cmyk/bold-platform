export default function handler(req, res) {
  const city = req.headers['x-vercel-ip-city'] ? decodeURIComponent(req.headers['x-vercel-ip-city']) : '';
  const region = req.headers['x-vercel-ip-country-region'] ? decodeURIComponent(req.headers['x-vercel-ip-country-region']) : '';
  const country = req.headers['x-vercel-ip-country'] || 'NG';
  const location = [city, region].filter(Boolean).join(', ') || (country === 'NG' ? 'Nigeria' : country);
  res.status(200).json({ city, region, country, location });
}
