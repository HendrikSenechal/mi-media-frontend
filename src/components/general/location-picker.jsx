// src/components/general/location-picker.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import { loadGoogleMaps } from '../../lib/google-maps-loader.js';
import { MapPin } from 'lucide-react';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

let sessionToken; // shared across renders, reset after a completed selection

// Google's place in parts, as the webapp saves an address or a location
function placeParts(place, name) {
  const part = (type, short = false) => {
    const found = place.addressComponents?.find((component) => component.types.includes(type));
    return (short ? found?.shortText : found?.longText) ?? undefined;
  };
  const city = part('locality') ?? part('postal_town') ?? part('administrative_area_level_2');
  return {
    name: (name || place.formattedAddress || '').slice(0, 255),
    street: part('route'),
    houseNumber: part('street_number')?.slice(0, 20),
    postalCode: part('postal_code'),
    city,
    country: part('country', true),
    latitude: place.location ? Number(place.location.lat().toFixed(6)) : undefined,
    longitude: place.location ? Number(place.location.lng().toFixed(6)) : undefined,
    googlePlaceId: place.id,
  };
}

/** An address as text; `onPlace` gets the place it was picked from, or null once it's typed over. */
export default function LocationPickerField({ value, onChange, onPlace, error, placeholder, dark = true, strong = false }) {
  const [query, setQuery] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [placesLib, setPlacesLib] = useState(null);
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!API_KEY) {
      console.error('Missing VITE_GOOGLE_MAPS_API_KEY');
      return;
    }
    loadGoogleMaps(API_KEY).then((maps) => {
      setPlacesLib(maps.places);
      sessionToken = new maps.places.AutocompleteSessionToken();
    });
  }, []);

  // Keep the visible input text (and any stale suggestions) in sync with
  // the external value — e.g. when the parent form calls reset() after a
  // successful submit.
  useEffect(() => {
    setQuery(value || '');
    if (!value) setSuggestions([]);
  }, [value]);

  useEffect(() => {
    const handleClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const fetchSuggestions = useCallback(
    async (input) => {
      if (!placesLib || !input.trim()) {
        setSuggestions([]);
        return;
      }
      try {
        const { suggestions: results } = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken,
          includedRegionCodes: ['be'], // drop this line if you don't want to bias to Belgium
        });
        setSuggestions(results ?? []);
      } catch (err) {
        console.error('Places autocomplete error:', err);
        setSuggestions([]);
      }
    },
    [placesLib],
  );

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    onChange?.(val);
    onPlace?.(null);
    setOpen(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(val), 300);
  };

  const handleSelect = async (suggestion) => {
    const place = suggestion.placePrediction.toPlace();
    await place.fetchFields({ fields: ['formattedAddress', 'addressComponents', 'location'] });
    setQuery(place.formattedAddress);
    onChange?.(place.formattedAddress);
    onPlace?.(placeParts(place, suggestion.placePrediction.mainText?.text));
    setSuggestions([]);
    setOpen(false);
    sessionToken = new placesLib.AutocompleteSessionToken(); // new session after each completed pick
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-200 z-10" />
      <input
        value={query}
        onChange={handleInputChange}
        onFocus={() => query && setOpen(true)}
        placeholder={placeholder}
        autoComplete="off"
        className={`w-full rounded-xl border px-4 py-3 pl-10 transition focus:outline-none focus:ring-1 ${
          strong
            ? 'border-white/25 bg-white/15 text-white placeholder-white'
            : dark
              ? 'border-white/10 bg-white/5 text-white placeholder-white/40'
              : 'border-neutral-300 bg-neutral-100 text-neutral-900 placeholder-neutral-400'
        } ${
          error
            ? 'border-red-500 bg-red-500/5 focus:border-red-500 focus:ring-red-500'
            : 'focus:border-gold-200/60 focus:ring-gold-200/60'
        }`}
      />
      {open && suggestions.length > 0 && (
        <ul
          className={`absolute z-20 mt-1 w-full overflow-hidden rounded-xl border shadow-2xl ${
            dark
              ? 'border-white/10 bg-neutral-900 shadow-neutral-900/20'
              : 'border-neutral-200 bg-white shadow-neutral-900/10'
          }`}
        >
          {suggestions.map((s) => {
            const pred = s.placePrediction;
            return (
              <li
                key={pred.placeId}
                onClick={() => handleSelect(s)}
                className={`cursor-pointer px-4 py-2 text-sm transition ${
                  dark ? 'text-white hover:bg-white/5' : 'text-neutral-900 hover:bg-neutral-900/5'
                }`}
              >
                <span className="font-medium">{pred.mainText?.text}</span>{' '}
                <span className={dark ? 'text-white/50' : 'text-neutral-500'}>{pred.secondaryText?.text}</span>
              </li>
            );
          })}
        </ul>
      )}
      {error && <p className="mt-1 text-xs text-red-400">{error.message}</p>}
    </div>
  );
}