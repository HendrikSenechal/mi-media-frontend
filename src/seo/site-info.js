// Plain data (no JSX/Vite imports) so both the app and the post-build
// prerender script (scripts/prerender.mjs) can import it.

export const SITE_URL = 'https://www.mircophoto.com';
export const SITE_NAME = 'Mirco Photo';

export const LANGUAGES = ['nl', 'en'];
export const DEFAULT_LANG = 'nl';
export const OG_LOCALES = { nl: 'nl_BE', en: 'en_GB' };

export const business = {
  founder: 'Mirco Buyls',
  email: 'mirco.buyls@gmail.com',
  vat: 'BE1033.469.573',
  // WhatsApp chat link. The number is deliberately not displayed on the site.
  whatsapp: 'https://wa.me/32471646520',
  locality: 'Gent',
  region: 'Oost-Vlaanderen',
  country: 'BE',
  socials: {
    instagram: 'https://www.instagram.com/mirco_photo/',
    facebook: 'https://www.facebook.com/MircoPhoto/',
  },
};
