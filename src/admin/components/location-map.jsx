import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Pins drawn in CSS, like the client map: gold for the chosen place, grey for
// other saved ones, dashed for a spot that isn't saved yet
const pin = (style, size) =>
  L.divIcon({
    className: '',
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.35);${style}"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
  });
const SELECTED = pin('background:var(--color-gold-300,#c9a24a);border:3px solid #fff', 24);
const SAVED = pin('background:#a3a3a3;border:2px solid #fff', 18);
const DRAFT = pin('background:rgba(201,162,74,.35);border:3px dashed var(--color-gold-400,#a8862f)', 24);

// Belgium, when there's nothing to show yet
const DEFAULT_CENTER = [50.85, 4.35];
const DEFAULT_ZOOM = 8;

const hasPoint = (place) => place?.latitude !== null && place?.latitude !== undefined && place?.longitude !== null && place?.longitude !== undefined;
const pointOf = (place) => [place.latitude, place.longitude];

// Clicks on the map itself (not on a pin)
function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick({ latitude: e.latlng.lat, longitude: e.latlng.lng }) });
  return null;
}

// Moves to the chosen place or the new spot when it changes
function FollowFocus({ focus }) {
  const map = useMap();
  const lat = focus?.latitude;
  const lng = focus?.longitude;
  useEffect(() => {
    if (lat !== undefined && lng !== undefined) map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
  }, [map, lat, lng]);
  return null;
}

/**
 * Saved locations on a map (OpenStreetMap): click a pin to choose it, or
 * anywhere else to start a new location there. Loaded lazily, like the
 * client map.
 */
export default function LocationMap({ locations = [], selected, draft, onSelect, onPick, className = '' }) {
  const saved = locations.filter((location) => hasPoint(location) && location.id !== selected?.id);
  const focus = hasPoint(draft) ? draft : hasPoint(selected) ? selected : null;
  const start = focus ? { center: pointOf(focus), zoom: 15 } : { center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM };

  return (
    <MapContainer center={start.center} zoom={start.zoom} scrollWheelZoom className={`z-0 cursor-crosshair ${className}`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onPick} />
      <FollowFocus focus={focus} />
      {saved.map((location) => (
        <Marker key={location.id} position={pointOf(location)} icon={SAVED} eventHandlers={{ click: () => onSelect(location) }}>
          <Tooltip direction="top" offset={[0, -18]}>{location.name}</Tooltip>
        </Marker>
      ))}
      {hasPoint(selected) && (
        <Marker position={pointOf(selected)} icon={SELECTED} zIndexOffset={1000}>
          <Tooltip direction="top" offset={[0, -24]}>{selected.name}</Tooltip>
        </Marker>
      )}
      {hasPoint(draft) && <Marker position={pointOf(draft)} icon={DRAFT} zIndexOffset={2000} />}
    </MapContainer>
  );
}
