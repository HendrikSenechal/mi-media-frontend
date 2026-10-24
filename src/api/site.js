import { useTranslation } from 'react-i18next';
import { FacebookIcon, InstagramIcon, LinkedinIcon } from '../components/general/brand-icons.jsx';
import { business } from '../seo/site-info.js';

// Contact details and social profiles for the UI (navbar, footer, about
// section): editable in the admin (contactInfo.* texts, with the footer),
// with the facts in seo/site-info.js as the default. The structured data
// (seo/head.js) gets them from the Seo component; the prerendered HTML
// keeps the defaults.

// Only real web links: anything else (a typo, a script) keeps the default
const webLink = (value, fallback) => (/^https?:\/\/\S+$/i.test(value ?? '') ? value : fallback);

/**
 * Every contact detail as edited in the admin:
 * { email, vat, socials: { instagram, facebook, linkedin } }.
 */
export function useBusinessContact() {
  const { t } = useTranslation();
  return {
    email: t('contactInfo.email', business.email),
    vat: t('contactInfo.vat', business.vat),
    socials: Object.fromEntries(
      Object.entries(business.socials).map(([key, fallback]) => [key, webLink(t(`contactInfo.${key}`, fallback), fallback)]),
    ),
  };
}

/** { email, vat }: the contact details to show. */
export function useContact() {
  const { email, vat } = useBusinessContact();
  return { email, vat };
}

/** The social profiles: [{ label, href, Icon }]. */
export function useSocialLinks() {
  const { socials } = useBusinessContact();
  return [
    { label: 'Instagram', key: 'instagram', Icon: InstagramIcon },
    { label: 'Facebook', key: 'facebook', Icon: FacebookIcon },
    { label: 'LinkedIn', key: 'linkedin', Icon: LinkedinIcon },
  ].map(({ key, ...link }) => ({ ...link, href: socials[key] }));
}

export const languages = [
  { code: 'en', label: 'English' },
  { code: 'nl', label: 'Nederlands' },
];
