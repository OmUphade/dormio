export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dormio.in';

  const staticRoutes = ['', '/search', '/compare', '/saved'].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'daily',
    priority: route === '' ? 1.0 : 0.8,
  }));

  const areas = [
    { city: 'pune', locality: 'hinjawadi' },
    { city: 'pune', locality: 'kothrud' },
    { city: 'pune', locality: 'viman-nagar' },
    { city: 'pune', locality: 'fc-road' },
    { city: 'bengaluru', locality: 'koramangala' },
    { city: 'bengaluru', locality: 'h布置-layout' },
    { city: 'kota', locality: 'indraprastha-industrial-area' },
    { city: 'kota', locality: 'landmark-city' },
  ];

  const areaRoutes = areas.flatMap(({ city, locality }) => [
    {
      url: `${baseUrl}/pg-in/${city}/${locality}`,
      lastModified: new Date().toISOString(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/hostels-in/${city}/${locality}`,
      lastModified: new Date().toISOString(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ]);

  const listingSlugs = [
    'stanza-living-hinjawadi',
    'sai-balaji-boys-pg',
    'annapurna-executive-mess',
  ];

  const listingRoutes = listingSlugs.map((slug) => ({
    url: `${baseUrl}/hostel/${slug}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'daily',
    priority: 0.6,
  }));

  return [...staticRoutes, ...areaRoutes, ...listingRoutes];
}
