import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { AuthProvider } from './store/AuthContext.jsx';
import monitoringService from './utils/monitoring.js';

monitoringService.trackActivity('app_start');

window.addEventListener('beforeunload', () => {
  monitoringService.trackActivity('app_exit');
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
