import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { accounts as GISAccounts } from 'google-one-tap';
import type { AuthUser } from '../types';
import {
  decodeGoogleCredential,
  persistAuthUser,
  loadPersistedAuthUser,
  clearPersistedAuthUser,
} from './googleAuth';

// Allow window.google to be typed without relying on UMD globals.
declare global {
  interface Window {
    google?: { accounts: GISAccounts };
  }
}

// ─── Context Shape ─────────────────────────────────────────────────────────

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  /**
   * Accepts a raw Google ID token (JWT string) from a GIS credential response,
   * decodes it, persists the user, and updates React state.
   * Returns true on success, false if the credential is invalid/expired.
   */
  signIn: (credential: string) => boolean;
  /**
   * Accepts a pre-decoded AuthUser object (e.g. from session restore).
   * Persists and sets state directly without decoding a JWT.
   */
  setUser: (user: AuthUser) => void;
  signOut: () => void;
  error: string | null;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ──────────────────────────────────────────────────────────────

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
   * Decodes a Google ID token (JWT) returned by the GIS credential callback.
   * This is the primary sign-in path used by GoogleSignInButton.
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

  /** Receives a complete, pre-decoded AuthUser (used by GoogleSignInButton directly). */
  const setUser = useCallback((u: AuthUser) => {
    setUserState(u);
    persistAuthUser(u);
    setError(null);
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
    () => ({ user, isLoading, signIn, setUser, signOut, error }),
    [user, isLoading, signIn, setUser, signOut, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
