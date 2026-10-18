export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/manage/',
        '/guard/',
        '/owner/',
        '/account/',
        '/stay/',
        '/api/',
        '/dev/',
      ],
    },
    sitemap: 'https://dormio.in/sitemap.xml',
  };
}
