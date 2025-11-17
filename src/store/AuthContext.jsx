import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged as firebaseOnAuthStateChanged,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { auth } from '../firebase.js';
import monitoringService from '../utils/monitoring.js';

const AuthContext = createContext(null);
const isMockAuth = !import.meta.env.VITE_FIREBASE_API_KEY;

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState('viewer');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleUser = async (user) => {
      setCurrentUser(user);
      if (!user) {
        setUserRole('viewer');
        setLoading(false);
        return;
      }

      try {
        if (isMockAuth && user.claims?.role) {
          setUserRole(user.claims.role);
        } else if (user.getIdTokenResult) {
          const token = await user.getIdTokenResult();
          setUserRole(token.claims.role || 'clinician');
        } else {
          setUserRole('clinician');
        }
      } catch (error) {
        monitoringService.trackError(error, { context: 'auth_claims' });
        setUserRole('viewer');
      }
      setLoading(false);
    };

    const unsubscribe = isMockAuth
      ? auth.onAuthStateChanged?.(null, handleUser)
      : firebaseOnAuthStateChanged(auth, handleUser);

    return () => unsubscribe && unsubscribe();
  }, []);

  const logout = async () => {
    monitoringService.trackActivity('logout');
    if (isMockAuth) {
      await auth.signOut();
    } else {
      await firebaseSignOut(auth);
    }
  };

  return (
    <AuthContext.Provider
      value={{ currentUser, userRole, loading, logout, isMockAuth }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
