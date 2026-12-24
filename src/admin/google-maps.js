import { useEffect, useState } from 'react';
import { loadGoogleMaps } from '../lib/google-maps-loader.js';

// Google Maps for the webapp's maps and routes. The key is the website's
// own (the request form's address field uses it too). Markers need a map
// id: VITE_GOOGLE_MAPS_MAP_ID, or Google's demo id until there's one.
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
export const MAP_ID = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

/** One of Google's libraries ('maps', 'marker', 'routes'), loaded once. */
export async function mapsLibrary(name) {
  if (!API_KEY) throw new Error('Missing VITE_GOOGLE_MAPS_API_KEY');
  await loadGoogleMaps(API_KEY);
  return window.google.maps.importLibrary(name);
}

/** The webapp's look right now: the map follows it when it's made. */
export const colorScheme = () => (document.documentElement.dataset.adminMode === 'dark' ? 'DARK' : 'LIGHT');

/** A colour from the theme (e.g. gold-300), as a value Google can use. */
export function themeColour(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
  return value || fallback;
}

export const hasPoint = (place) =>
  place?.latitude !== null && place?.latitude !== undefined && place?.longitude !== null && place?.longitude !== undefined;
export const pointOf = (place) => ({ lat: Number(place.latitude), lng: Number(place.longitude) });

// ---- Routes ----

// One answer per pair of points for as long as the webapp is open: the map
// and the fee suggestion ask for the same route
const routes = new Map();

/**
 * The route by car from one point to another: its length in metres, its
 * duration in seconds and its line on the map. Routes API first; the older
 * Directions service when that one isn't turned on for the key.
 */
export function routeBetween(from, to) {
  const key = [from.lat, from.lng, to.lat, to.lng].map((n) => n.toFixed(5)).join(',');
  if (!routes.has(key)) {
    const promise = computeRoute(from, to).catch((error) => {
      routes.delete(key); // try again next time
      throw error;
    });
    routes.set(key, promise);
  }
  return routes.get(key);
}

async function computeRoute(from, to) {
  const library = await mapsLibrary('routes');
  if (library.Route?.computeRoutes) {
    try {
      const { routes: found } = await library.Route.computeRoutes({
        origin: from,
        destination: to,
        travelMode: 'DRIVING',
        fields: ['distanceMeters', 'durationMillis', 'path'],
      });
      const [route] = found ?? [];
      if (route) {
        return {
          meters: route.distanceMeters,
          seconds: Math.round(route.durationMillis / 1000),
          path: route.path.map((point) => ({ lat: point.lat, lng: point.lng })),
        };
      }
    } catch {
      // Not turned on for this key: the Directions service below
    }
  }
  const { routes: [route] = [] } = await new library.DirectionsService().route({ origin: from, destination: to, travelMode: 'DRIVING' });
  if (!route) throw new Error('No route');
  const [leg] = route.legs;
  return {
    meters: leg.distance.value,
    seconds: leg.duration.value,
    path: route.overview_path.map((point) => ({ lat: point.lat(), lng: point.lng() })),
  };
}

/**
 * The route between two places ({ latitude, longitude }) in a component:
 * { route, failed }, with route null while it's on its way or when a place
 * is missing.
 */
export function useRoute(from, to) {
  const ready = hasPoint(from) && hasPoint(to);
  const key = ready ? [from.latitude, from.longitude, to.latitude, to.longitude].join(',') : null;
  const [state, setState] = useState({ key: null, route: null, failed: false });

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    const [a, b, c, d] = key.split(',').map(Number);
    routeBetween({ lat: a, lng: b }, { lat: c, lng: d })
      .then((route) => !cancelled && setState({ key, route, failed: false }))
      .catch(() => !cancelled && setState({ key, route: null, failed: true }));
    return () => {
      cancelled = true;
    };
  }, [key]);

  // An answer for other places than these doesn't count
  return state.key === key && key ? { route: state.route, failed: state.failed } : { route: null, failed: false };
}

// ---- Places ----

// Where places are looked for: Belgium and its neighbours
const PLACE_REGIONS = ['be', 'nl', 'fr', 'lu', 'de'];
// Places in Belgium come first
const BELGIUM = { north: 51.51, south: 49.49, east: 6.41, west: 2.54 };
// One session per search until a place is picked (Google bills it as one)
let placeSession = null;

/**
 * Google Maps places matching `input` (venues and addresses, in every address field of the webapp):
 * [{ placeId, name, detail }], best first.
 */
export async function searchPlaces(input, language) {
  const { AutocompleteSuggestion, AutocompleteSessionToken } = await mapsLibrary('places');
  placeSession ??= new AutocompleteSessionToken();
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input,
    sessionToken: placeSession,
    includedRegionCodes: PLACE_REGIONS,
    locationBias: BELGIUM,
    language,
  });
  return (suggestions ?? [])
    .map((suggestion) => suggestion.placePrediction)
    .filter(Boolean)
    .map((prediction) => ({
      placeId: prediction.placeId,
      name: prediction.mainText?.text ?? prediction.text?.text ?? '',
      detail: prediction.secondaryText?.text ?? '',
    }));
}

// An address's parts from Google's components, as we save them; `read`
// gives a component's [long, short] text (it differs per service)
function addressParts(components, read) {
  const part = (type, short = false) => {
    const found = components?.find((component) => component.types.includes(type));
    return found ? read(found)[short ? 1 : 0] : null;
  };
  return {
    street: part('route'),
    houseNumber: part('street_number'),
    postalCode: part('postal_code'),
    city: part('locality') ?? part('postal_town') ?? part('administrative_area_level_2'),
    country: part('country', true) ?? 'BE',
  };
}

// "Veldstraat 12, 9000 Gent"
const addressLabel = ({ street, houseNumber, postalCode, city }) =>
  [[street, houseNumber], [postalCode, city]].map((line) => line.filter(Boolean).join(' ')).filter(Boolean).join(', ');

// A picked place's fields. Ends the search's session
async function placeDetails(placeId, language, fields) {
  const { Place } = await mapsLibrary('places');
  const place = new Place({ id: placeId, requestedLanguage: language });
  await place.fetchFields({ fields: ['formattedAddress', 'addressComponents', 'location', ...fields], sessionToken: placeSession ?? undefined });
  placeSession = null;
  return {
    place,
    address: {
      ...addressParts(place.addressComponents, (component) => [component.longText, component.shortText]),
      latitude: place.location ? Number(place.location.lat().toFixed(6)) : null,
      longitude: place.location ? Number(place.location.lng().toFixed(6)) : null,
    },
  };
}

/**
 * A place as a new location (name, address parts, coordinates and its
 * place id), ready to save.
 */
export async function placeAsLocation(placeId, language) {
  const { place, address } = await placeDetails(placeId, language, ['displayName']);
  return { name: place.displayName || place.formattedAddress?.split(',')[0] || '', ...address, googlePlaceId: placeId };
}

/** Only a place's address: its parts, coordinates and `label` ("Veldstraat 12, 9000 Gent"). */
export async function placeAsAddress(placeId, language) {
  const { place, address } = await placeDetails(placeId, language, []);
  return { label: addressLabel(address) || place.formattedAddress || '', ...address };
}

/**
 * The nearest address to a point ({ latitude, longitude }), keeping the
 * point itself; null when there's none.
 */
export async function addressAt({ latitude, longitude }, language) {
  const { Geocoder } = await mapsLibrary('geocoding');
  let results;
  try {
    ({ results } = await new Geocoder().geocode({ location: { lat: latitude, lng: longitude }, language }));
  } catch (error) {
    if (error?.code === 'ZERO_RESULTS') return null;
    throw error;
  }
  const has = (type) => (result) => result.address_components.some((component) => component.types.includes(type));
  // With a house number when there is one near, else the street
  const found = results.find(has('street_number')) ?? results.find(has('route')) ?? results.find(has('locality'));
  if (!found) return null;
  const address = addressParts(found.address_components, (component) => [component.long_name, component.short_name]);
  return { label: addressLabel(address) || found.formatted_address, ...address, latitude, longitude };
}

/** Whether Google Maps can be used here (a key is set). */
export const mapsAvailable = () => Boolean(API_KEY);

// ---- Status ----

// Two fixed points in Gent (Korenmarkt, Sint-Pieters station) for the test
const TEST_FROM = { lat: 51.0547, lng: 3.7214 };
const TEST_TO = { lat: 51.0359, lng: 3.7108 };
const TEST_TIMEOUT = 10_000;
const TEST_EVERY = 60_000;
let lastCheck = null;

// What Google's error says, in the status card's terms
function statusOf(error) {
  const message = String(error?.message ?? error);
  if (/billing/i.test(message)) return 'billing';
  if (/OVER_QUERY_LIMIT|RESOURCE_EXHAUSTED|quota|429/i.test(message)) return 'limit';
  if (/API.?KEY|REQUEST_DENIED|PERMISSION_DENIED|referer|403|not authorized/i.test(message)) return 'key';
  return 'error';
}

/**
 * Whether Google Maps works with the website's key: one test route between
 * two fixed points, from this browser (the key only works on our own
 * websites, so the server can't test it). At most once a minute, unless
 * `refresh`. { status, ms?, message? }
 */
export async function checkMaps(refresh = false) {
  if (!API_KEY) return { status: 'off' };
  if (!refresh && lastCheck && Date.now() - lastCheck.at < TEST_EVERY) return lastCheck.result;

  const started = performance.now();
  let timer;
  let result;
  try {
    const { Route } = await mapsLibrary('routes');
    const test = Route.computeRoutes({ origin: TEST_FROM, destination: TEST_TO, travelMode: 'DRIVING', fields: ['distanceMeters'] });
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), TEST_TIMEOUT);
    });
    const { routes: found } = await Promise.race([test, late]);
    result = found?.length ? { status: 'ok', ms: Math.round(performance.now() - started) } : { status: 'error', message: 'No route found' };
  } catch (error) {
    result = error?.message === 'timeout' ? { status: 'slow' } : { status: statusOf(error), message: String(error?.message ?? error) };
  } finally {
    clearTimeout(timer);
  }
  lastCheck = { at: Date.now(), result };
  return result;
}
