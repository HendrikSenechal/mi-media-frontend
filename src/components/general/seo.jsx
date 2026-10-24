import { useTranslation } from 'react-i18next';
import { buildHead } from '../../seo/head.js';
import { useBusinessContact } from '../../api/site.js';

/**
 * Seo
 * Per-page <title>, meta description, canonical, hreflang, Open Graph and
 * JSON-LD. React 19 hoists <title>/<meta>/<link> rendered anywhere into
 * <head>, and swaps them on client-side navigation. The same tags are also
 * written into static HTML at build time (scripts/prerender.mjs) for
 * crawlers and link previews that don't run JavaScript.
 *
 * @param {{ page: string }} props  key from seo/pages.js, or 'notFound'
 */
export default function Seo({ page }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'nl';
  const contact = useBusinessContact();
  const { title, tags, jsonLd } = buildHead(page, lang, (key) => t(key), contact);

  return (
    <>
      <title>{title}</title>
      {tags.map(({ tag: Tag, attrs }) => (
        <Tag key={`${attrs.name ?? attrs.property ?? attrs.rel}-${attrs.hrefLang ?? ''}-${attrs.content ?? ''}`} {...attrs} />
      ))}
      {jsonLd ? (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      ) : null}
    </>
  );
}
