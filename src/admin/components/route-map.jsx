import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Car, LoaderCircle, MapPinOff } from 'lucide-react';
import GoogleMap, { Marker } from './google-map.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { pointOf, themeColour, useRoute } from '../google-maps.js';
import { formatDrive, formatKm, formatMoney, travelCost } from '../commissions.js';

// A round marker with the person's first letter, in their colour
function initialPin(name, colour) {
  const pin = document.createElement('span');
  pin.textContent = name.slice(0, 1).toUpperCase();
  pin.style.cssText = `display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:${colour};color:#fff;font:700 12px/1 system-ui,sans-serif;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)`;
  return pin;
}

// One person's way there: their line on the map and their start, and a row
// below the map. `onPath` hands the line up, to fit the map around them all.
function Traveller({ map, traveller, destination, onPath }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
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

  const km = route ? Math.round(route.meters / 100) / 10 : null;
  return (
    <li className="flex items-center gap-2 text-sm">
      <span className="size-2.5 shrink-0 rounded-full" style={{ background: traveller.colour }} />
      <span className="min-w-0 flex-1 truncate font-medium">{traveller.name}</span>
      <Marker map={map} position={pointOf(traveller.from)} content={pin} title={traveller.name} zIndex={500} />
      {route ? (
        <span className="shrink-0 text-neutral-500 admin-dark:text-neutral-400">
          {formatKm(km, i18n.language)} · {formatDrive(route.seconds)}
          {traveller.kmRate !== null && traveller.kmRate !== undefined && (
            <span className="ml-1 font-medium text-neutral-700 admin-dark:text-neutral-200">
              · {t('maps.travelCost', { amount: formatMoney(travelCost(km, traveller.kmRate, traveller.trips ?? 1), i18n.language) })}
            </span>
          )}
        </span>
      ) : failed ? (
        <span className="shrink-0 text-neutral-500 admin-dark:text-neutral-400">{t('maps.noRoute')}</span>
      ) : (
        <LoaderCircle className="size-4 shrink-0 animate-spin text-neutral-400" />
      )}
    </li>
  );
}

/**
 * The place of a commission on a Google map, with the way there of each
 * person on it from their own address. `travellers`: { id, name, colour,
 * from, kmRate, trips (days they drive there) }; `missing`: names of those without an address.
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
      {(travellers.length > 0 || missing.length > 0) && (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-500 admin-dark:text-neutral-400">
            <Car className="size-3.5" />
            {t('maps.routesTitle')}
          </p>
          <ul className="space-y-1">
            {travellers.map((traveller) => (
              <Traveller key={traveller.id} map={map} traveller={traveller} destination={destination} onPath={onPath} />
            ))}
            {missing.map((name) => (
              <li key={name} className="flex items-center gap-2 text-sm text-neutral-500 admin-dark:text-neutral-400">
                <MapPinOff className="size-3.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <span className="shrink-0">{t('maps.noAddress')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
