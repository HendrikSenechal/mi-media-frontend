import { useEffect } from 'react';
import { Outlet, useParams, Navigate } from 'react-router-dom';
import i18n from '../i18n/index.js';

const supportedLanguages = ['en', 'nl'];

export default function LanguageWrapper() {
  const { lang } = useParams();

  useEffect(() => {
    if (supportedLanguages.includes(lang)) {
      i18n.changeLanguage(lang);
      document.documentElement.lang = lang;
    }
  }, [lang]);

  if (!supportedLanguages.includes(lang)) {
    return <Navigate to="/nl" replace />;
  }

  return <Outlet />;
}