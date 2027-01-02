// Run after an Astro build: node scripts/verify-seo.mjs <static-output> production|preview
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const [dir = '.vercel/output/static', mode = 'preview'] = process.argv.slice(2);
const origin = 'https://pinebarkukraine.com';
const env = mode === 'production' ? 'index,follow' : 'noindex,nofollow';
const walk = d => readdirSync(d,{withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(join(d,e.name)) : [join(d,e.name)]);
const pages = walk(dir).filter(f=>f.endsWith('/index.html'));
assert.equal(pages.length,22);
const sitemap=readFileSync(join(dir,'sitemap.xml'),'utf8');
const locs=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.equal(locs.length,22);
assert.equal(new Set(locs).size,22);
const titles=new Set();
for(const file of pages) {
  const route=file.slice(dir.length).replace(/index\.html$/, '');
  const html=readFileSync(file,'utf8');
  const head=html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] || '';
  const title=head.match(/<title>([^<]+)<\/title>/)?.[1];
  const en=route.replace(/^\/uk(?=\/)/,'')||'/';
  const canonical=origin+route;
  assert(title && !titles.has(title), `Missing/duplicate title: ${route}`);titles.add(title);
  assert(head.includes('name="description" content="'), `Missing description: ${route}`);
  assert(head.includes('name="robots" content="'+env+'"'), `Robots: ${route}`);
  assert(head.includes('rel="canonical" href="'+canonical+'"'), `Canonical: ${route}`);
  for(const [lang,url] of [['en',origin+en],['uk-UA',origin+'/uk'+en],['x-default',origin+en]]) {
    assert(head.includes('rel="alternate" hreflang="'+lang+'" href="'+url+'"'), `Hreflang ${lang}: ${route}`);
    assert(locs.includes(url), `Alternate missing from sitemap: ${url}`);
  }
  assert(locs.includes(canonical), `No sitemap URL: ${route}`);
}
const robots=readFileSync(join(dir,'robots.txt'),'utf8');
assert(robots.includes(mode==='production'?'Allow: /':'Disallow: /'));
assert.equal(robots.includes('Sitemap: '+origin+'/sitemap.xml'),mode==='production');
assert(!locs.some(u=>/\/api\/|\/documents\/|vercel\.app/.test(u)));
console.log(`PASS ${mode}: 22 HTML pages, 22 sitemap URLs, unique titles, canonical + reciprocal hreflang, environment-safe robots`);
