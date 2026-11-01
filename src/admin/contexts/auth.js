import { createContext, useContext } from 'react';
import { API_CACHE } from '../pwa.js';

export const JWT_TOKEN_KEY = 'jwtToken';
export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

// "Stay signed in on this device" keeps the token in localStorage (and the
// backend makes it last 30 days); otherwise sessionStorage, which the
// browser clears when it closes. Storage can be blocked (private mode).
const storages = () => [localStorage, sessionStorage];

/** The stored token, from either storage. */
export function readToken() {
  try {
    return localStorage.getItem(JWT_TOKEN_KEY) ?? sessionStorage.getItem(JWT_TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Stores a new token: on this device, or for this browser session only. */
export function storeToken(token, remember) {
  try {
    clearToken();
    (remember ? localStorage : sessionStorage).setItem(JWT_TOKEN_KEY, token);
  } catch {
    // Signed in until the page reloads
  }
}

export function clearToken() {
  try {
    for (const storage of storages()) storage.removeItem(JWT_TOKEN_KEY);
  } catch {
    // Nothing stored
  }
  // The data kept for offline use belongs to the account that signs out
  globalThis.caches?.delete(API_CACHE).catch(() => {});
}
