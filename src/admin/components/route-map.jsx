import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPinOff } from 'lucide-react';
import GoogleMap, { Marker } from './google-map.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { pointOf, themeColour, useRoute } from '../google-maps.js';

// A round marker with the person's first letter, in their colour
function initialPin(name, colour) {
  const pin = document.createElement('span');
  pin.textContent = name.slice(0, 1).toUpperCase();
  pin.style.cssText = `display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:${colour};color:#fff;font:700 12px/1 system-ui,sans-serif;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)`;
  return pin;
}

// Someone without a way there on the map, and why
function NoRoute({ name, children }) {
  return (
    <li className="flex items-center gap-2 text-sm text-neutral-500 admin-dark:text-neutral-400">
      <MapPinOff className="size-3.5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <span className="shrink-0">{children}</span>
    </li>
  );
}

// One person's way there: their line on the map and their start; below the
// map only when no route was found. `onPath` hands the line up, to fit the map around them all.
function Traveller({ map, traveller, destination, onPath }) {
  const { t } = useTranslation(ADMIN_NS);
  const { route, failed } = useRoute(traveller.from, destination);
  const [pin] = useState(() => initialPin(traveller.name, traveller.colour));

  useEffect(() => {
    if (!map || !route) return undefined;
    const line = new window.google.maps.Polyline({ map, path: route.path, strokeColor: traveller.colour, strokeOpacity: 0.9, strokeWeight: 4 });
    onPath(traveller.id, route.path);
    return () => {
      line.setMap(null);
      onPath(traveller.id, null);
    };
  }, [map, route, traveller.colour, traveller.id, onPath]);

  return (
    <>
      <Marker map={map} position={pointOf(traveller.from)} content={pin} title={traveller.name} zIndex={500} />
      {failed && <NoRoute name={traveller.name}>{t('maps.noRoute')}</NoRoute>}
    </>
  );
}

/**
 * The place of a commission on a Google map, with the way there of each
 * person on it from their own address. `travellers`: { id, name, colour,
 * from }; `missing`: names of those without an address.
 */
export default function RouteMap({ destination, travellers = [], missing = [], className = '' }) {
  const { t } = useTranslation(ADMIN_NS);
  const [map, setMap] = useState(null);
  const [paths, setPaths] = useState({});
  const at = pointOf(destination);

  const onPath = useCallback((id, path) => setPaths((current) => ({ ...current, [id]: path })), []);

  // Around the place and every way there, once the routes are in
  useEffect(() => {
    const points = Object.values(paths).filter(Boolean).flat();
    if (!map || !points.length) return;
    const bounds = new window.google.maps.LatLngBounds(at);
    for (const point of points) bounds.extend(point);
    map.fitBounds(bounds, 40);
  }, [map, paths, at.lat, at.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="relative min-h-64 flex-1 overflow-hidden rounded-item">
        <GoogleMap center={at} zoom={14} options={{ gestureHandling: 'cooperative' }} onReady={setMap} className="absolute inset-0" />
        <Marker map={map} position={at} title={destination.name} zIndex={1000} pin={{ background: themeColour('gold-300', '#c9a24a'), borderColor: '#ffffff', glyphColor: '#ffffff' }} />
      </div>
      <ul className="space-y-1 empty:hidden">
        {travellers.map((traveller) => (
          <Traveller key={traveller.id} map={map} traveller={traveller} destination={destination} onPath={onPath} />
        ))}
        {missing.map((name) => (
          <NoRoute key={name} name={name}>{t('maps.noAddress')}</NoRoute>
        ))}
      </ul>
    </div>
  );
}
