import { useState, useCallback, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import * as api from '../api/index.js';
import { AuthContext, clearToken, readToken, storeToken } from './auth.js';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken);

  // The signed-in user's profile (name, role...), loaded once there's a token
  const {
    data: user,
    isLoading: userLoading,
    error: userError,
  } = useSWR(token ? 'users/me' : null, api.getById);

  const {
    trigger: doLogin,
    isMutating: loginLoading,
    error: loginError,
  } = useSWRMutation('sessions', api.post);

  const setSession = useCallback((newToken, remember) => {
    setToken(newToken);
    storeToken(newToken, remember);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    clearToken();
  }, []);

  // A token the backend rejects (expired, other secret...) means signed out
  useEffect(() => {
    if (userError?.response?.status === 401) {
      logout();
    }
  }, [userError, logout]);

  const login = useCallback(
    // `remember`: stay signed in on this device
    async (email, password, remember = false) => {
      try {
        const { token: newToken } = await doLogin({ email, password, remember });
        setSession(newToken, remember);
        return true;
      } catch (error) {
        console.error(error);
        return false;
      }
    },
    [doLogin, setSession],
  );

  const value = useMemo(
    () => ({
      token,
      user,
      error: loginError || userError,
      loading: loginLoading || userLoading,
      isAuthed: Boolean(token),
      ready: !userLoading,
      login,
      logout,
    }),
    [token, user, loginError, userError, loginLoading, userLoading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
