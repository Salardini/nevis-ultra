import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

function createMockAuth() {
  let currentUser = null;
  const listeners = new Set();

  const notify = () => {
    listeners.forEach((listener) => listener(currentUser));
  };

  return {
    get currentUser() {
      return currentUser;
    },
    async signInWithEmailAndPassword(_auth, email) {
      currentUser = {
        uid: `mock-user-${Date.now()}`,
        email,
        getIdToken: async () => 'mock-token',
        claims: { role: 'clinician' }
      };
      notify();
      return { user: currentUser };
    },
    async signOut() {
      currentUser = null;
      notify();
    },
    onAuthStateChanged(_auth, callback) {
      listeners.add(callback);
      callback(currentUser);
      return () => listeners.delete(callback);
    },
    setMockUser(user) {
      currentUser = user;
      notify();
    }
  };
}

let app;
let auth;

if (!firebaseConfig.apiKey) {
  console.warn('Firebase API key not provided. Using mock auth for local development.');
  app = { mock: true };
  auth = createMockAuth();
} else {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }
  auth = getAuth(app);
}

export { app, auth };
