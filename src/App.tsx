import React from 'react';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { LoginScreen } from './components/Auth/LoginScreen';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { VideoGrid } from './components/Grid/VideoGrid';
import { GlobalControls } from './components/Grid/GlobalControls';
import { ToastContainer } from './components/ToastContainer';
import { useAppStore } from './store/useAppStore';

// ─── Inner App (requires auth context) ────────────────────────────────────

function AppShell() {
  const view = useAppStore((s) => s.view);

  return (
    <div className="flex flex-col min-h-dvh">
      <Header />

      <main className="flex-1">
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

// ─── Root App ──────────────────────────────────────────────────────────────

export default function App() {
  return (
    <AuthProvider>
      <ProtectedRoute fallback={<LoginScreen />}>
        <AppShell />
      </ProtectedRoute>
    </AuthProvider>
  );
}
