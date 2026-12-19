import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { ProfileProvider } from './context/ProfileContext';
import { applyThemeFromSettings, loadAppSettings, SETTINGS_CHANGED_EVENT, SETTINGS_STORAGE_KEY } from './utils/settings';
import { initStorage } from './utils/storage';
import './index.css';

// Clean up stale dev service workers; production registration is handled by vite-plugin-pwa autoUpdate.
if ('serviceWorker' in navigator && import.meta.env.DEV) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister();
    });
  });
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

const syncTheme = () => {
  applyThemeFromSettings(loadAppSettings());
};

syncTheme();

window.addEventListener('storage', (event) => {
  if (event.key === SETTINGS_STORAGE_KEY) {
    syncTheme();
  }
});

window.addEventListener(SETTINGS_CHANGED_EVENT, syncTheme);

const startApp = async () => {
  await initStorage();

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <QueryClientProvider client={queryClient}>
          <ProfileProvider>
            <App />
          </ProfileProvider>
        </QueryClientProvider>
      </BrowserRouter>
    </React.StrictMode>
  );
};

startApp().catch((err) => {
  console.error('Failed to bootstrap PHR application:', err);
});

