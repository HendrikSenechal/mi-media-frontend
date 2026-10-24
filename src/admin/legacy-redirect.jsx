import { Navigate, useLocation } from 'react-router-dom';

// Old admin URLs without a language (/login, /dashboard...) forward to the
// same page in the admin language used last, Dutch by default. Kept tiny and
// free of admin imports, since it's part of the site's main bundle.
export default function LegacyAdminRedirect() {
  const { pathname, search } = useLocation();
  let lang = 'nl';

  try {
    if (localStorage.getItem('adminLanguage') === 'en') lang = 'en';
  } catch {
    // storage unavailable: Dutch
  }

  return <Navigate replace to={`/${lang}${pathname}${search}`} />;
}
