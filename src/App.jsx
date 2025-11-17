import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import LoadingFallback from './components/LoadingFallback.jsx';
import { useAuth } from './store/AuthContext.jsx';
import { useAppStore } from './store/appStore.js';
import monitoringService from './utils/monitoring.js';
import { ErrorBoundary } from './utils/errorHandling.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const GeneratePage = lazy(() => import('./pages/GeneratePage.jsx'));
const Patients = lazy(() => import('./pages/Patients.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const ServicesPage = lazy(() => import('./pages/Services.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const MfaPage = lazy(() => import('./pages/MfaPage.jsx'));

const SESSION_TIMEOUT = 15 * 60 * 1000;

function RequireAuth({ children }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingFallback message="Validating session" />;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

function AppShell() {
  const { currentUser, logout } = useAuth();
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleDarkMode = useAppStore((state) => state.toggleDarkMode);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(darkMode));
  }, [darkMode]);

  useEffect(() => {
    if (!currentUser) {
      return undefined;
    }

    const resetTimer = () => {
      monitoringService.trackActivity('session_activity');
      clearTimeout(window.__nevisSessionTimer);
      window.__nevisSessionTimer = setTimeout(async () => {
        monitoringService.trackActivity('session_timeout');
        await logout();
        alert('Session expired due to inactivity. Please log in again.');
      }, SESSION_TIMEOUT);
    };

    resetTimer();
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((event) => window.addEventListener(event, resetTimer));

    return () => {
      clearTimeout(window.__nevisSessionTimer);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [currentUser, logout]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {currentUser && (
        <Sidebar onToggleDarkMode={toggleDarkMode} darkMode={darkMode} />
      )}
      <main className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
            <Route
              path="/"
              element={
                <RequireAuth>
                  <Dashboard />
                </RequireAuth>
              }
            />
            <Route
              path="/generate"
              element={
                <RequireAuth>
                  <GeneratePage />
                </RequireAuth>
              }
            />
            <Route
              path="/patients"
              element={
                <RequireAuth>
                  <Patients />
                </RequireAuth>
              }
            />
            <Route
              path="/settings"
              element={
                <RequireAuth>
                  <Settings />
                </RequireAuth>
              }
            />
            <Route
              path="/services"
              element={
                <RequireAuth>
                  <ServicesPage />
                </RequireAuth>
              }
            />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/mfa" element={<MfaPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
