import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { login as loginApi } from '../api/endpoints';

const STORAGE_KEY = 'user_session';

const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Restore session from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const session = JSON.parse(raw);
        if (session?.token && session?.user) {
          setToken(session.token);
          setUser(session.user);
        }
      }
    } catch {
      // Malformed session data — clear it
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await loginApi(username, password);
    const session = {
      token: data.token,
      user: {
        id: data.user.id,
        username: data.user.username,
        role: data.user.role,
      },
    };
    setToken(session.token);
    setUser(session.user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    return session;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
    navigate('/login');
  }, [navigate]);

  const isAuthenticated = useCallback(() => !!token, [token]);

  const isAdmin = useCallback(() => user?.role === 'Admin', [user]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      logout,
      isAuthenticated,
      isAdmin,
    }),
    [user, token, loading, login, logout, isAuthenticated, isAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * Custom hook to access the auth context.
 * Must be used within an AuthProvider.
 * @returns {{
 *   user: {id: string, username: string, role: string} | null,
 *   token: string | null,
 *   loading: boolean,
 *   login: (username: string, password: string) => Promise<Object>,
 *   logout: () => void,
 *   isAuthenticated: () => boolean,
 *   isAdmin: () => boolean,
 * }}
 */
function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { AuthContext, AuthProvider, useAuth };
