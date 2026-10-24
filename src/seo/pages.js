// Every indexable route, per language: /<lang>/<path>. Shared by the <Seo>
// component, the sitemap and the prerender script. `ogImage` lives in
// public/og/; `hero` is the source path of the page's above-the-fold image,
// preloaded in the prerendered HTML (looked up in Vite's build manifest).

// `service`: the service types offered on that page, per language - the
// search terms people use for them (JSON-LD Service.serviceType).

export const pages = {
  home: { path: '', ogImage: 'home.jpg', priority: 1.0, business: true },
  event: {
    path: 'foto/event', ogImage: 'event.jpg', hero: 'src/assets/landing/event.jpg', priority: 0.9, breadcrumb: true, business: true,
    service: {
      nl: ['Eventfotografie', 'Bedrijfsfotografie', 'Bedrijfsreportage', 'Congresfotografie', 'Fotograaf personeelsfeest', 'Fotograaf teambuilding', 'Bedrijfsvideo', 'Aftermovie'],
      en: ['Event photography', 'Corporate photography', 'Business photography', 'Conference photography', 'Company event photography', 'Corporate video', 'Event aftermovie'],
    },
  },
  nightlife: {
    path: 'foto/nightlife', ogImage: 'nightlife.jpg', hero: 'src/assets/landing/nightlife.jpg', priority: 0.9, breadcrumb: true, business: true,
    service: {
      nl: ['Nightlifefotografie', 'Festivalfotografie', 'Clubfotografie', 'Fuiffotografie', 'Aftermovie', 'Photobooth'],
      en: ['Nightlife photography', 'Festival photography', 'Club photography', 'Party photography', 'Event aftermovie', 'Photobooth'],
    },
  },
  wedding: {
    path: 'foto/wedding', ogImage: 'wedding.jpg', hero: 'src/assets/landing/wedding.jpg', priority: 0.9, breadcrumb: true, business: true,
    service: {
      nl: ['Trouwfotografie', 'Huwelijksfotografie', 'Trouwreportage', 'Fotograaf burgerlijk huwelijk', 'Fotograaf trouwfeest'],
      en: ['Wedding photography', 'Wedding photographer', 'Civil wedding photography', 'Wedding reception photography'],
    },
  },
  about: { path: 'about', ogImage: 'about.jpg', priority: 0.7, breadcrumb: true, faq: true, business: true },
  contact: { path: 'contact', ogImage: 'contact.jpg', priority: 0.8, breadcrumb: true, business: true },
  privacyPolicy: { path: 'privacy-policy', ogImage: 'home.jpg', priority: 0.2, breadcrumb: true },
  disclaimer: { path: 'disclaimer', ogImage: 'home.jpg', priority: 0.2, breadcrumb: true },
  cookiePolicy: { path: 'cookie-policy', ogImage: 'home.jpg', priority: 0.2, breadcrumb: true },
};
