import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { AppProvider } from './contexts/AppContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { DialogProvider } from './contexts/DialogContext.jsx';
import { NotificationProvider } from './contexts/NotificationContext.jsx';
import { registerServiceWorker } from './utils/pushNotificationService';

// Daftarkan Service Worker PWA secara otomatis di latar belakang
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    registerServiceWorker();
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename="/">
      <AuthProvider>
        <AppProvider>
          <DialogProvider>
            <NotificationProvider>
              <App />
            </NotificationProvider>
          </DialogProvider>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
