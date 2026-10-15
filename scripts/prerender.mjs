// Post-build step (runs after `vite build`, see package.json).
//
// The site is a client-rendered SPA, so the HTML the server sends is the
// same empty shell for every URL. Search engines that don't run JavaScript,
// and every link-preview bot (WhatsApp, Facebook, LinkedIn, Slack...), would
// see no title, description or image. This writes a copy of dist/index.html
// per page and language - dist/<lang>/<path>/index.html - with that page's
// <head> tags (the same ones the <Seo> component renders at runtime, built
// by src/seo/head.js) and a preload for its hero image, plus sitemap.xml.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { buildHead, pageUrl } from '../src/seo/head.js';
import { pages } from '../src/seo/pages.js';
import { DEFAULT_LANG, LANGUAGES, SITE_URL } from '../src/seo/site-info.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const manifestPath = path.join(dist, '.vite', 'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

const locales = Object.fromEntries(LANGUAGES.map((l) => [
  l, JSON.parse(fs.readFileSync(path.join(root, 'src', 'i18n', 'locales', `${l}.json`), 'utf8')),
]));
const lookup = (obj, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
// Same fallback order as the app: requested language, then Dutch.
const translator = (lang) => (key) => lookup(locales[lang], key) ?? lookup(locales[DEFAULT_LANG], key) ?? key;

const escape = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attrs = (a) => Object.entries(a).map(([k, v]) => `${k.toLowerCase()}="${escape(v)}"`).join(' ');

function renderPage(key, lang) {
  const { title, tags, jsonLd } = buildHead(key, lang, translator(lang));
  const head = [
    `<title data-seo="static">${escape(title)}</title>`,
    ...tags.map(({ tag, attrs: a }) => `<${tag} ${attrs(a)} data-seo="static" />`),
  ];
  const hero = pages[key].hero && manifest[pages[key].hero]?.file;
  if (hero) head.push(`<link rel="preload" as="image" href="/${hero}" fetchpriority="high" data-seo="static" />`);
  if (jsonLd) {
    // "</" can't appear inside a <script> element.
    head.push(`<script type="application/ld+json" data-seo="static">${JSON.stringify(jsonLd).replace(/<\//g, '<\\/')}</script>`);
  }

  return shell
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(/\s*<!-- Defaults for the SPA shell[^>]*-->/, '')
    .replace(/\s*<title[^>]*>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta data-seo="static" name="description"[^>]*>/, '')
    .replace('</head>', `    ${head.join('\n    ')}\n  </head>`);
}

let count = 0;
for (const key of Object.keys(pages)) {
  for (const lang of LANGUAGES) {
    const dir = path.join(dist, lang, pages[key].path);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), renderPage(key, lang));
    count += 1;
  }
}

// sitemap.xml with hreflang alternates for every page
const today = new Date().toISOString().slice(0, 10);
const urls = Object.entries(pages).flatMap(([, page]) => LANGUAGES.map((lang) => [
  '  <url>',
  `    <loc>${pageUrl(lang, page.path)}</loc>`,
  ...LANGUAGES.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl(l, page.path)}" />`),
  `    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(DEFAULT_LANG, page.path)}" />`,
  `    <lastmod>${today}</lastmod>`,
  `    <priority>${page.priority.toFixed(1)}</priority>`,
  '  </url>',
].join('\n')));
fs.writeFileSync(path.join(dist, 'sitemap.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls,
  '</urlset>',
  '',
].join('\n'));

// The manifest was only needed here; don't publish the build's file map.
fs.rmSync(path.join(dist, '.vite'), { recursive: true, force: true });

console.log(`prerender: ${count} pages + sitemap.xml (${SITE_URL})`);
