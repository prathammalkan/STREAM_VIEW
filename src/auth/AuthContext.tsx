import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { accounts as GISAccounts } from 'google-one-tap';
import type { AuthUser } from '../types';
import {
  decodeGoogleCredential,
  persistAuthUser,
  loadPersistedAuthUser,
  clearPersistedAuthUser,
} from './googleAuth';
import { AuthContext, type AuthContextValue } from './authContextInstance';

// Allow window.google to be typed without relying on UMD globals.
declare global {
  interface Window {
    google?: { accounts: GISAccounts };
  }
}

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Restore session persisted in sessionStorage from a previous page load.
  useEffect(() => {
    const persisted = loadPersistedAuthUser();
    if (persisted) {
      setUserState(persisted);
    }
    setIsLoading(false);
  }, []);

  /**
   * Decodes and validates a Google ID token (JWT) returned by the GIS callback.
   *
   * Security note: jwt-decode performs client-side decoding only — it does NOT
   * verify the JWT signature. This is acceptable for this frontend-only PWA
   * where the identity is used solely for UI display and local session scoping.
   * If a backend is added, ID tokens must be verified server-side.
   */
  const signIn = useCallback((credential: string): boolean => {
    setError(null);
    const decoded = decodeGoogleCredential(credential);
    if (!decoded) {
      setError('Sign-in failed. The credential was invalid or expired. Please try again.');
      return false;
    }
    setUserState(decoded);
    persistAuthUser(decoded);
    return true;
  }, []);

  const signOut = useCallback(() => {
    setUserState(null);
    clearPersistedAuthUser();
    setError(null);

    // Revoke GIS session state so the account chooser appears on next sign-in.
    if (window.google?.accounts?.id) {
      try {
        window.google.accounts.id.disableAutoSelect();
      } catch {
        // GIS may not be loaded if the user never clicked sign-in this session.
      }
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, signIn, signOut, error }),
    [user, isLoading, signIn, signOut, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
