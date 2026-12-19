import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPinOff } from 'lucide-react';
import { ADMIN_NS } from '../i18n/index.js';
import { MAP_ID, colorScheme, mapsLibrary } from '../google-maps.js';

/**
 * A Google map in a div of the size `className` gives it. `onReady` gets
 * the map once it's there; the map is made once, so later options don't
 * change it (move it with the map itself).
 */
export default function GoogleMap({ center, zoom, options, onReady, className = '' }) {
  const { t } = useTranslation(ADMIN_NS);
  const box = useRef(null);
  const [failed, setFailed] = useState(false);
  // Only the first values count: the map keeps its own position after that
  const start = useRef({ center, zoom, options, onReady });

  useEffect(() => {
    let cancelled = false;
    mapsLibrary('maps')
      .then(({ Map }) => {
        if (cancelled || !box.current) return;
        const { center: at, zoom: level, options: extra, onReady: ready } = start.current;
        const map = new Map(box.current, {
          center: at,
          zoom: level,
          mapId: MAP_ID,
          colorScheme: colorScheme(),
          streetViewControl: false,
          mapTypeControl: false,
          clickableIcons: false,
          ...extra,
        });
        ready?.(map);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 bg-neutral-100 p-4 text-center text-sm text-neutral-500 admin-dark:bg-neutral-900 admin-dark:text-neutral-400 ${className}`}>
        <MapPinOff className="size-5" />
        {t('maps.unavailable')}
      </div>
    );
  }
  return <div ref={box} className={`bg-neutral-100 admin-dark:bg-neutral-900 ${className}`} />;
}

/**
 * A marker on the map, removed with the component. `pin`: the PinElement's
 * options (colours, scale); or `content`, an element of your own. Made
 * again when what it shows changes: cheap, and it keeps this simple.
 */
export function Marker({ map, position, pin, content, title, zIndex, onClick }) {
  const click = useRef(onClick);
  useEffect(() => {
    click.current = onClick;
  });
  const pinKey = JSON.stringify(pin ?? null);

  useEffect(() => {
    if (!map || !position) return undefined;
    let cancelled = false;
    let marker;
    mapsLibrary('marker').then(({ AdvancedMarkerElement, PinElement }) => {
      if (cancelled) return;
      // The pin is an element itself now; older versions hand it out as .element
      const made = content ? null : new PinElement(JSON.parse(pinKey) ?? {});
      marker = new AdvancedMarkerElement({
        map,
        position,
        title: title ?? '',
        zIndex: zIndex ?? null,
        content: content ?? (made instanceof HTMLElement ? made : made.element),
        gmpClickable: Boolean(click.current),
      });
      marker.addEventListener('gmp-click', () => click.current?.());
    });
    return () => {
      cancelled = true;
      if (marker) marker.map = null;
    };
    // position by its numbers, so a new object with the same point keeps it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, position?.lat, position?.lng, title, zIndex, content, pinKey]);

  return null;
}
