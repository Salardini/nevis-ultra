import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function MfaPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const resolver = location.state?.resolver;
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!resolver) {
      navigate('/login');
    }
  }, [resolver, navigate]);

  const handleVerification = async (event) => {
    event.preventDefault();
    if (!resolver) return;
    setError('');
    setLoading(true);
    try {
      if (resolver.resolveSignIn) {
        await resolver.resolveSignIn({ verificationCode: code });
      } else if (resolver.verify) {
        await resolver.verify(code);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-900">
      <form className="card w-full max-w-md space-y-4" onSubmit={handleVerification}>
        <div>
          <p className="text-sm text-slate-500">Multi-factor authentication</p>
          <h1 className="text-2xl font-semibold">Verification</h1>
        </div>
        <input
          className="input-field"
          placeholder="Enter verification code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          required
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button className="btn-primary w-full" type="submit" disabled={loading}>
          {loading ? 'Verifying…' : 'Verify'}
        </button>
      </form>
    </div>
  );
}
