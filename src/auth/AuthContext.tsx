import { createContext, useContext, useEffect, useRef, useState } from 'react';

type AuthContextType = {
  token: string | null;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

const COGNITO_DOMAIN =
  'https://us-east-162gy7dolw.auth.us-east-1.amazoncognito.com';

const CLIENT_ID = '6bo3lpstfl2ob99q4o5hccd4t1';
const REDIRECT_URI = window.location.origin;

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const exchangeStartedRef = useRef(false);

  // exchange code for token
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');

    if (!code || localStorage.getItem('token')) return;
    if (exchangeStartedRef.current) return; // prevent multiple exchanges if the effect runs again before the first exchange finishes
    exchangeStartedRef.current = true;
    fetch(`${COGNITO_DOMAIN}/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: CLIENT_ID,
        code,
        redirect_uri: REDIRECT_URI,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        localStorage.setItem('token', data.id_token);
        setToken(data.id_token);
        window.history.replaceState({}, document.title, '/');
      });
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('token');
    if (saved) setToken(saved);
  }, []);

  const login = () => {
    window.location.href =
      `${COGNITO_DOMAIN}/oauth2/authorize?` +
      `client_id=${CLIENT_ID}` +
      `&response_type=code` +
      `&scope=openid+email+profile` +
      `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    window.location.href =
      `${COGNITO_DOMAIN}/logout?` +
      `client_id=${CLIENT_ID}` +
      `&logout_uri=${encodeURIComponent(REDIRECT_URI)}`;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        isAuthenticated: !!token,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
