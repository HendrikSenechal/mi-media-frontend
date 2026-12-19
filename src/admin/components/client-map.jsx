import { useState } from 'react';
import GoogleMap, { Marker } from './google-map.jsx';
import { themeColour } from '../google-maps.js';

/**
 * A Google map with a pin on the client's location. Loaded only on the
 * screens that show one.
 */
export default function ClientMap({ latitude, longitude, className = '' }) {
  const [map, setMap] = useState(null);
  const position = { lat: Number(latitude), lng: Number(longitude) };

  return (
    <div className={`relative ${className}`}>
      {/* Made again for another place: the map keeps its own position */}
      <GoogleMap
        key={`${latitude},${longitude}`}
        center={position}
        zoom={15}
        options={{ gestureHandling: 'cooperative' }}
        onReady={setMap}
        className="absolute inset-0"
      />
      <Marker map={map} position={position} pin={{ background: themeColour('gold-300', '#c9a24a'), borderColor: '#ffffff', glyphColor: '#ffffff' }} />
    </div>
  );
}
