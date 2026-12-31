const NG_STATES = {
  AB: 'Abia State',
  AD: 'Adamawa State',
  AK: 'Akwa Ibom State',
  AN: 'Anambra State',
  BA: 'Bauchi State',
  BY: 'Bayelsa State',
  BE: 'Benue State',
  BO: 'Borno State',
  CR: 'Cross River State',
  DE: 'Delta State',
  EB: 'Ebonyi State',
  ED: 'Edo State',
  EK: 'Ekiti State',
  EN: 'Enugu State',
  FC: 'Abuja (FCT)',
  GO: 'Gombe State',
  IM: 'Imo State',
  JI: 'Jigawa State',
  KD: 'Kaduna State',
  KN: 'Kano State',
  KT: 'Katsina State',
  KE: 'Kebbi State',
  KO: 'Kogi State',
  KW: 'Kwara State',
  LA: 'Lagos State',
  NA: 'Nasarawa State',
  NI: 'Niger State',
  OG: 'Ogun State',
  ON: 'Ondo State',
  OS: 'Osun State',
  OY: 'Oyo State',
  PL: 'Plateau State',
  RI: 'Rivers State',
  SO: 'Sokoto State',
  TA: 'Taraba State',
  YO: 'Yobe State',
  ZA: 'Zamfara State'
};

function getCountryName(code) {
  if (!code) return 'Nigeria';
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    return names.of(code.toUpperCase()) || code;
  } catch {
    return code === 'NG' ? 'Nigeria' : code;
  }
}

export default function handler(req, res) {
  const isViewerMode =
    req.query?.mode === 'viewer' ||
    String(req.url || '').includes('mode=viewer');

  if (isViewerMode) {
    const countryCode = String(req.headers['x-vercel-ip-country'] || 'NG').toUpperCase();
    const regionCode = String(req.headers['x-vercel-ip-country-region'] || '').toUpperCase();
    const rawCity = req.headers['x-vercel-ip-city'] || '';

    let city = '';
    try {
      city = rawCity ? decodeURIComponent(String(rawCity)) : '';
    } catch {
      city = String(rawCity);
    }

    const country = getCountryName(countryCode);
    let state = '';

    if (countryCode === 'NG' && NG_STATES[regionCode]) {
      state = NG_STATES[regionCode];
    } else if (city) {
      state = city;
    } else if (regionCode) {
      state = regionCode;
    }

    const location = state ? `${state}, ${country}` : country;

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      city: city || state || country,
      state: state || 'Unknown',
      country,
      location
    });
  }

  const city = req.headers['x-vercel-ip-city'] ? decodeURIComponent(req.headers['x-vercel-ip-city']) : '';
  const region = req.headers['x-vercel-ip-country-region'] ? decodeURIComponent(req.headers['x-vercel-ip-country-region']) : '';
  const country = req.headers['x-vercel-ip-country'] || 'NG';
  const location = [city, region].filter(Boolean).join(', ') || (country === 'NG' ? 'Nigeria' : country);
  res.status(200).json({ city, region, country, location });
}