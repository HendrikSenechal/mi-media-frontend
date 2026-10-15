import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Landing from '../components/home/landing.jsx';
import Seo from '../components/general/seo.jsx';

function Home() {
  const { t } = useTranslation();

  // The reel-style mobile landing (see landing.jsx) wants zero visible
  // scroll UI - toggles the app-wide SimpleBar scrollbar off (see
  // index.css's body.hide-page-scrollbar rule) only while this page is
  // mounted, since SimpleBar itself lives outside this page's own markup.
  useEffect(() => {
    document.body.classList.add('hide-page-scrollbar');
    return () => document.body.classList.remove('hide-page-scrollbar');
  }, []);

  return (
    <div>
      <Seo page="home" />
      <h1 className="sr-only">{t('seo.home.h1')}</h1>
      <Landing />
    </div>
  );
}

export default Home;
