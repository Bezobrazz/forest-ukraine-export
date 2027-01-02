import { products } from './catalog';

// Keep the sitemap, canonical URLs and language alternates on the real domain.
// A missing deployment environment deliberately fails closed.
export const siteOrigin = 'https://pinebarkukraine.com';
export const indexable = process.env.VERCEL_ENV === 'production';
const basePaths = [
  '/', '/catalog/', '/calculator/', '/production/', '/export/', '/contacts/',
  ...products.map(product => '/catalog/' + product.id + '/'),
];

export function languagePaths(pathname: string) {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') + '/';
  const en = normalized.replace(/^\/uk(?=\/)/, '') || '/';
  return { en, uk: '/uk' + en };
}
export const siteUrl = (path: string) => new URL(path, siteOrigin).href;
export const alternates = (pathname: string) => {
  const paths = languagePaths(pathname);
  return [
    { lang: 'en', href: siteUrl(paths.en) },
    { lang: 'uk-UA', href: siteUrl(paths.uk) },
    { lang: 'x-default', href: siteUrl(paths.en) },
  ];
};
export const robotsContent = indexable
  ? 'User-agent: *\nAllow: /\nSitemap: ' + siteOrigin + '/sitemap.xml\n'
  : 'User-agent: *\nDisallow: /\n';
export function sitemapXml() {
  // The production sitemap includes only known, public HTML pages, never PDFs,
  // APIs, parameter variants or future/preview URLs.
  const entries = basePaths.flatMap(en => [en, '/uk' + en]).map(path =>
    '  <url>\n    <loc>' + siteUrl(path) + '</loc>\n' +
    alternates(path).map(alt => '    <xhtml:link rel="alternate" hreflang="' + alt.lang + '" href="' + alt.href + '" />').join('\n') +
    '\n  </url>'
  );
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    entries.join('\n') + '\n</urlset>\n';
}
