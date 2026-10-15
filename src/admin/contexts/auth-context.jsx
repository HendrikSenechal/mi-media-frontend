import { useState, useCallback, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import * as api from '../api/index.js';
import { JWT_TOKEN_KEY, AuthContext } from './auth.js';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem(JWT_TOKEN_KEY));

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

  const setSession = useCallback((newToken) => {
    setToken(newToken);
    localStorage.setItem(JWT_TOKEN_KEY, newToken);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    localStorage.removeItem(JWT_TOKEN_KEY);
  }, []);

  // A token the backend rejects (expired, other secret...) means signed out
  useEffect(() => {
    if (userError?.response?.status === 401) {
      logout();
    }
  }, [userError, logout]);

  const login = useCallback(
    async (email, password) => {
      try {
        const { token: newToken } = await doLogin({ email, password });
        setSession(newToken);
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
