import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// A gold pin drawn in CSS: Leaflet's own marker images don't survive the
// bundler without extra setup
const PIN = L.divIcon({
  className: '',
  html: '<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--color-gold-300,#c9a24a);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
});

/**
 * A map with a pin on the client's location (OpenStreetMap). Loaded only
 * on the client screen, so the rest of the webapp doesn't carry Leaflet.
 */
export default function ClientMap({ latitude, longitude, className = '' }) {
  const position = [latitude, longitude];

  return (
    <MapContainer
      key={`${latitude},${longitude}`}
      center={position}
      zoom={15}
      scrollWheelZoom={false}
      className={`z-0 ${className}`}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={position} icon={PIN} />
    </MapContainer>
  );
}
