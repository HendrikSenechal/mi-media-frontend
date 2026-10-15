// Assets referenced by a computed path (numbered gallery photos, each
// portfolio's video folder). Vite only bundles files it can see at build
// time, so a plain '/src/assets/...' string works in dev but is missing from
// the production build. Globbing them here lets Vite include and hash them.
const files = import.meta.glob(
  ['/src/assets/prtf-*/prtf-*.jpg', '/src/assets/prtf-*/sized/prtf-*.jpg', '/src/assets/prtf-*/video/*.{mp4,jpg}'],
  { eager: true, query: '?url', import: 'default' },
);

/** URL for a file under src/assets, e.g. assetUrl('prtf-event/prtf-event-1.jpg'). */
export function assetUrl(path) {
  const url = files[`/src/assets/${path}`];
  if (!url && import.meta.env.DEV) console.warn(`Missing asset: ${path}`);
  return url;
}
