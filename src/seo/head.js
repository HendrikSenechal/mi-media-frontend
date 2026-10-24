// Builds a page's <head> tags and JSON-LD from plain data. The <Seo>
// component turns the result into React elements; scripts/prerender.mjs
// serialises the same result into static HTML, so both always agree.
import { ALTERNATE_NAMES, business, DEFAULT_LANG, LANGUAGES, OG_LOCALES, SERVICE_AREA, SITE_NAME, SITE_URL, team } from './site-info.js';
import { pages } from './pages.js';
import { DEFAULT_LISTS } from '../api/page-list-defaults.js';

export const pageUrl = (lang, path) => `${SITE_URL}/${lang}${path ? `/${path}` : ''}`;

// Ghent and the larger East Flemish towns, then the province and the country
const areaServed = (lang) => [
  ...SERVICE_AREA.cities.map((city) => ({ '@type': 'City', name: SERVICE_AREA.localNames[lang]?.[city] ?? city })),
  { '@type': 'AdministrativeArea', name: SERVICE_AREA.region[lang] },
  { '@type': 'Country', name: SERVICE_AREA.country[lang] },
];

// Every service offered on the site (pages.js), for the business' knowsAbout
const allServices = (lang) => [...new Set(Object.values(pages).flatMap((p) => p.service?.[lang] ?? []))];

// `contact`: { email, vat, socials } as edited in the admin (the defaults
// from site-info.js when prerendering)
const businessSchema = (lang, t, contact) => ({
  '@type': 'ProfessionalService',
  '@id': `${SITE_URL}/#business`,
  name: SITE_NAME,
  alternateName: ALTERNATE_NAMES,
  url: pageUrl(lang, ''),
  logo: `${SITE_URL}/logo.png`,
  image: `${SITE_URL}/og/home.jpg`,
  description: t('seo.home.description'),
  email: contact.email,
  vatID: contact.vat.replace(/\./g, ''),
  founder: { '@type': 'Person', name: business.founder, jobTitle: business.founderJobTitle[lang] },
  employee: team.map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.jobTitle[lang] })),
  address: {
    '@type': 'PostalAddress',
    addressLocality: business.locality,
    addressRegion: business.region,
    addressCountry: business.country,
  },
  areaServed: areaServed(lang),
  knowsAbout: allServices(lang),
  knowsLanguage: ['nl', 'en'],
  sameAs: [contact.socials.instagram, contact.socials.facebook, contact.socials.linkedin],
});

const websiteSchema = (lang, t) => ({
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: pageUrl(lang, ''),
  inLanguage: lang,
  description: t('seo.home.description'),
  publisher: { '@id': `${SITE_URL}/#business` },
});

const breadcrumbSchema = (lang, t, key) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: t('seo.home.name'), item: pageUrl(lang, '') },
    { '@type': 'ListItem', position: 2, name: t(`seo.${key}.name`), item: pageUrl(lang, pages[key].path) },
  ],
});

const serviceSchema = (lang, t, key) => ({
  '@type': 'Service',
  name: t(`seo.${key}.name`),
  serviceType: pages[key].service[lang] ?? t(`seo.${key}.name`),
  description: t(`seo.${key}.description`),
  url: pageUrl(lang, pages[key].path),
  provider: { '@id': `${SITE_URL}/#business` },
  areaServed: areaServed(lang),
});

// The FAQ the site ships with (questions edited in the admin aren't known
// when the pages are prerendered)
const faqSchema = (t) => ({
  '@type': 'FAQPage',
  mainEntity: DEFAULT_LISTS.about.faq.map((f) => ({
    '@type': 'Question',
    name: t(f.keys.question),
    acceptedAnswer: { '@type': 'Answer', text: t(f.keys.answer) },
  })),
});

/**
 * @param {string} key   page key from pages.js, or 'notFound'
 * @param {string} lang  'nl' | 'en'
 * @param {(key: string) => string} t  translation lookup for `lang`
 * @param {{ email: string, vat: string, socials: object }} [contact]  contact details (default: site-info.js)
 * @returns {{ title: string, tags: {tag: string, attrs: object}[], jsonLd: object|null }}
 */
export function buildHead(key, lang, t, contact = business) {
  const page = pages[key];
  const title = t(`seo.${key}.title`);

  if (!page) {
    return { title, tags: [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, follow' } }], jsonLd: null };
  }

  const description = t(`seo.${key}.description`);
  const url = pageUrl(lang, page.path);
  const image = `${SITE_URL}/og/${page.ogImage}`;

  const tags = [
    { tag: 'meta', attrs: { name: 'description', content: description } },
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    ...LANGUAGES.map((l) => ({ tag: 'link', attrs: { rel: 'alternate', hrefLang: l, href: pageUrl(l, page.path) } })),
    { tag: 'link', attrs: { rel: 'alternate', hrefLang: 'x-default', href: pageUrl(DEFAULT_LANG, page.path) } },
    { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
    { tag: 'meta', attrs: { property: 'og:site_name', content: SITE_NAME } },
    { tag: 'meta', attrs: { property: 'og:title', content: title } },
    { tag: 'meta', attrs: { property: 'og:description', content: description } },
    { tag: 'meta', attrs: { property: 'og:url', content: url } },
    { tag: 'meta', attrs: { property: 'og:image', content: image } },
    { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
    { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
    { tag: 'meta', attrs: { property: 'og:locale', content: OG_LOCALES[lang] } },
    ...LANGUAGES.filter((l) => l !== lang).map((l) => ({ tag: 'meta', attrs: { property: 'og:locale:alternate', content: OG_LOCALES[l] } })),
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    { tag: 'meta', attrs: { name: 'twitter:title', content: title } },
    { tag: 'meta', attrs: { name: 'twitter:description', content: description } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
  ];

  const graph = [];
  if (page.business) graph.push(businessSchema(lang, t, contact));
  if (key === 'home') graph.push(websiteSchema(lang, t));
  if (page.breadcrumb) graph.push(breadcrumbSchema(lang, t, key));
  if (page.service) graph.push(serviceSchema(lang, t, key));
  if (page.faq) graph.push(faqSchema(t));

  return { title, tags, jsonLd: graph.length ? { '@context': 'https://schema.org', '@graph': graph } : null };
}
