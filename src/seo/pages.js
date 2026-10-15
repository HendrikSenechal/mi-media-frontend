// Every indexable route, per language: /<lang>/<path>. Shared by the <Seo>
// component, the sitemap and the prerender script. `ogImage` lives in
// public/og/; `hero` is the source path of the page's above-the-fold image,
// preloaded in the prerendered HTML (looked up in Vite's build manifest).

export const pages = {
  home: { path: '', ogImage: 'home.jpg', priority: 1.0 },
  event: { path: 'foto/event', ogImage: 'event.jpg', hero: 'src/assets/landing/event.jpg', priority: 0.9, breadcrumb: true, service: true },
  nightlife: { path: 'foto/nightlife', ogImage: 'nightlife.jpg', hero: 'src/assets/landing/nightlife.jpg', priority: 0.9, breadcrumb: true, service: true },
  wedding: { path: 'foto/wedding', ogImage: 'wedding.jpg', hero: 'src/assets/landing/wedding.jpg', priority: 0.9, breadcrumb: true, service: true },
  about: { path: 'about', ogImage: 'about.jpg', priority: 0.7, breadcrumb: true, faq: true },
  contact: { path: 'contact', ogImage: 'contact.jpg', priority: 0.8, breadcrumb: true },
  privacyPolicy: { path: 'privacy-policy', ogImage: 'home.jpg', priority: 0.2, breadcrumb: true },
  disclaimer: { path: 'disclaimer', ogImage: 'home.jpg', priority: 0.2, breadcrumb: true },
  cookiePolicy: { path: 'cookie-policy', ogImage: 'home.jpg', priority: 0.2, breadcrumb: true },
};
