// Plain data (no JSX/Vite imports) so both the app and the post-build
// prerender script (scripts/prerender.mjs) can import it.

export const SITE_URL = 'https://www.mircophoto.com';
export const SITE_NAME = 'Mirco Photo';

export const LANGUAGES = ['nl', 'en'];
export const DEFAULT_LANG = 'nl';
export const OG_LOCALES = { nl: 'nl_BE', en: 'en_GB' };

// Other spellings people search the brand by (JSON-LD alternateName)
export const ALTERNATE_NAMES = ['Mirco Foto', 'Mirco Photography', 'mircophoto'];

// Cities the business serves, for JSON-LD areaServed: Ghent first, then the
// larger towns of East Flanders. Names differ per language only for Ghent.
export const SERVICE_AREA = {
  cities: ['Gent', 'Aalst', 'Sint-Niklaas', 'Dendermonde', 'Lokeren', 'Deinze', 'Oudenaarde', 'Eeklo', 'Wetteren', 'Zottegem', 'Ninove', 'Geraardsbergen', 'Merelbeke-Melle', 'Destelbergen', 'Lochristi', 'Evergem'],
  localNames: { en: { Gent: 'Ghent' } },
  region: { nl: 'Oost-Vlaanderen', en: 'East Flanders' },
  country: { nl: 'België', en: 'Belgium' },
};

export const team = [
  { name: 'Hendrik Senechal', jobTitle: { nl: 'Fotograaf (second shooter)', en: 'Photographer (second shooter)' } },
];

export const business = {
  founder: 'Mirco Buyls',
  founderJobTitle: { nl: 'Fotograaf en videograaf', en: 'Photographer and videographer' },
  email: 'mirco.buyls@gmail.com',
  vat: 'BE1033.469.573',
  locality: 'Gent',
  region: 'Oost-Vlaanderen',
  country: 'BE',
  socials: {
    instagram: 'https://www.instagram.com/mirco_photo/',
    facebook: 'https://www.facebook.com/MircoPhoto/',
    linkedin: 'https://www.linkedin.com/in/mirco-buyls-119bb319b/',
  },
};
