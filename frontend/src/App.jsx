import { useEffect, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { LoginForm } from './components/LoginForm';
import { TOKEN_KEY, authAPI, readErrorMessage } from './api/client';

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-card">
        <div className="loading-spinner" />
        <p>Loading workspace...</p>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setUser(null);
      setIsLoading(false);
      return undefined;
    }

    setIsLoading(true);

    authAPI
      .getMe()
      .then(({ data }) => {
        if (!cancelled) {
          setUser(data);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
          setError('Your session expired. Please sign in again.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleLogin = async (credentials) => {
    setIsLoading(true);
    setError('');

    try {
      const { data } = await authAPI.login(credentials);
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
    } catch (loginError) {
      setError(readErrorMessage(loginError));
      throw loginError;
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore logout transport failures and clear local auth state anyway.
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setUser(null);
      setError('');
    }
  };

  if (isLoading && !user) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <LoginForm onLogin={handleLogin} isLoading={isLoading} error={error} />;
  }

  return <Dashboard user={user} onLogout={handleLogout} />;
}
