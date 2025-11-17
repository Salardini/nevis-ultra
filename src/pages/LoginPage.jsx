import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase.js';
import { useAuth } from '../store/AuthContext.jsx';
import { getFirebaseAuthErrorMessage } from '../utils/errorHandling.jsx';

export default function LoginPage() {
  const { currentUser, isMockAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      const from = location.state?.from?.pathname || '/';
      navigate(from, { replace: true });
    }
  }, [currentUser, navigate, location.state]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isMockAuth && auth.signInWithEmailAndPassword) {
        await auth.signInWithEmailAndPassword(null, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      if (err?.code === 'auth/multi-factor-required') {
        navigate('/mfa', { state: { resolver: err.resolver } });
        return;
      }
      setError(getFirebaseAuthErrorMessage(err?.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-900">
      <form onSubmit={handleLogin} className="card w-full max-w-md space-y-4">
        <div>
          <p className="text-sm text-slate-500">Nevis Medical Documentation</p>
          <h1 className="text-2xl font-semibold">Sign in</h1>
        </div>
        <input
          className="input-field"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <input
          className="input-field"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button className="btn-primary w-full" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
