import React from 'react';
import { AuthProvider } from './auth/AuthContext';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { VideoGrid } from './components/Grid/VideoGrid';
import { GlobalControls } from './components/Grid/GlobalControls';
import { ToastContainer } from './components/ToastContainer';
import { useAppStore } from './store/useAppStore';

function AppShell() {
  const view = useAppStore((s) => s.view);

  return (
    <div className="flex flex-col min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-brand focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <Header />

      <main id="main-content" className="flex-1">
        {view === 'dashboard' ? (
          <Dashboard />
        ) : (
          <>
            <GlobalControls />
            <VideoGrid />
          </>
        )}
      </main>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
