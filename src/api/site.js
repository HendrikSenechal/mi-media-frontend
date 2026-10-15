import { FacebookIcon, InstagramIcon, WhatsappIcon } from '../components/general/brand-icons.jsx';
import { business } from '../seo/site-info.js';

// Contact details and social profiles for the UI (navbar, footer, about
// section). The underlying facts live in seo/site-info.js, which the
// structured data uses too.
export const contact = {
  email: business.email,
  vat: business.vat,
};

export const socialLinks = [
  { label: 'Instagram', href: business.socials.instagram, Icon: InstagramIcon },
  { label: 'Facebook', href: business.socials.facebook, Icon: FacebookIcon },
  { label: 'WhatsApp', href: business.whatsapp, Icon: WhatsappIcon },
];

export const languages = [
  { code: 'en', label: 'English' },
  { code: 'nl', label: 'Nederlands' },
];
