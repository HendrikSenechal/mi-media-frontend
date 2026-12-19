import { useEffect, useRef, useState } from 'react';
import GoogleMap, { Marker } from './google-map.jsx';
import { hasPoint, pointOf, themeColour } from '../google-maps.js';

// Belgium, when there's nothing to show yet
const DEFAULT_CENTER = { lat: 50.85, lng: 4.35 };
const DEFAULT_ZOOM = 8;

/**
 * Saved locations on a Google map: click a pin to choose it, or anywhere
 * else to start a new location there. Gold for the chosen place, grey for
 * the other saved ones, pale for a spot that isn't saved yet. Loaded
 * lazily, like the client map.
 */
export default function LocationMap({ locations = [], selected, draft, onSelect, onPick, className = '' }) {
  const [map, setMap] = useState(null);
  const saved = locations.filter((location) => hasPoint(location) && location.id !== selected?.id);
  const focus = hasPoint(draft) ? draft : hasPoint(selected) ? selected : null;
  const gold = themeColour('gold-300', '#c9a24a');

  // Clicks on the map itself (not on a pin) start a new location
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });
  useEffect(() => {
    if (!map) return undefined;
    const listener = map.addListener('click', (e) => e.latLng && pick.current({ latitude: e.latLng.lat(), longitude: e.latLng.lng() }));
    return () => listener.remove();
  }, [map]);

  // Moves to the chosen place or the new spot when it changes
  const lat = focus?.latitude;
  const lng = focus?.longitude;
  useEffect(() => {
    if (!map || lat === undefined || lng === undefined) return;
    map.panTo({ lat: Number(lat), lng: Number(lng) });
    if (map.getZoom() < 14) map.setZoom(14);
  }, [map, lat, lng]);

  return (
    <div className={`relative ${className}`}>
      <GoogleMap
        center={focus ? pointOf(focus) : DEFAULT_CENTER}
        zoom={focus ? 15 : DEFAULT_ZOOM}
        options={{ draggableCursor: 'crosshair' }}
        onReady={setMap}
        className="absolute inset-0"
      />
      {saved.map((location) => (
        <Marker
          key={location.id}
          map={map}
          position={pointOf(location)}
          title={location.name}
          pin={{ background: '#a3a3a3', borderColor: '#ffffff', glyphColor: '#ffffff', scale: 0.8 }}
          onClick={() => onSelect(location)}
        />
      ))}
      {hasPoint(selected) && (
        <Marker map={map} position={pointOf(selected)} title={selected.name} zIndex={1000} pin={{ background: gold, borderColor: '#ffffff', glyphColor: '#ffffff' }} />
      )}
      {hasPoint(draft) && (
        <Marker map={map} position={pointOf(draft)} zIndex={2000} pin={{ background: '#ffffff', borderColor: gold, glyphColor: gold }} />
      )}
    </div>
  );
}
