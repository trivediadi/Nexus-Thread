import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchCurrentUser, loginUser, registerUser } from '../api/auth';
import { getApiErrorMessage, TOKEN_KEY, UNAUTHORIZED_EVENT } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const [authError, setAuthError] = useState(null);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      clearSession();
      setIsLoading(false);
      return null;
    }

    try {
      const currentUser = await fetchCurrentUser();
      setToken(storedToken);
      setUser(currentUser);
      setAuthError(null);
      return currentUser;
    } catch (error) {
      const status = error?.response?.status;
      if (status === 401 || status === 400) {
        clearSession();
      } else {
        setAuthError(getApiErrorMessage(error, 'Failed to verify your session.'));
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  // Verify existing token on initial app mount
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) return;

    let isCancelled = false;

    const verifySession = async () => {
      try {
        const currentUser = await fetchCurrentUser();
        if (!isCancelled) {
          setToken(storedToken);
          setUser(currentUser);
          setAuthError(null);
        }
      } catch (error) {
        if (isCancelled) return;
        const status = error?.response?.status;
        if (status === 401 || status === 400) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        } else {
          setAuthError(getApiErrorMessage(error, 'Failed to verify your session.'));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    verifySession();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Sync logout when any API request receives 401 from client.js
  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
      setAuthError('Your session expired. Please sign in again.');
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(
    async ({ username, password }) => {
      setAuthError(null);
      try {
        const tokenData = await loginUser({ username, password });
        const accessToken = tokenData.access_token;

        localStorage.setItem(TOKEN_KEY, accessToken);
        setToken(accessToken);

        const currentUser = await fetchCurrentUser();
        setUser(currentUser);
        return currentUser;
      } catch (error) {
        clearSession();
        const message = getApiErrorMessage(error, 'Invalid username or password.');
        setAuthError(message);
        throw new Error(message, { cause: error });
      }
    },
    [clearSession]
  );

  const register = useCallback(
    async ({ name, username, email, password }, { autoLogin = true } = {}) => {
      setAuthError(null);
      let createdUser;
      try {
        createdUser = await registerUser({ name, username, email, password });
      } catch (error) {
        const message = getApiErrorMessage(error, 'Registration failed. Please try again.');
        setAuthError(message);
        throw new Error(message, { cause: error });
      }

      if (autoLogin) {
        return await login({
          username: createdUser?.username ?? username.trim().toLowerCase(),
          password,
        });
      }
      return createdUser;
    },
    [login]
  );

  const logout = useCallback(() => {
    clearSession();
    setAuthError(null);
  }, [clearSession]);

  const updateUser = useCallback((updatedUser) => {
    if (!updatedUser) return;
    setUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      authError,
      clearAuthError,
      login,
      register,
      logout,
      refreshUser,
      updateUser,
    }),
    [
      user,
      token,
      isLoading,
      authError,
      clearAuthError,
      login,
      register,
      logout,
      refreshUser,
      updateUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;