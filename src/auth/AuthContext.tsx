import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { AuthUser } from '../types';
import {
  decodeGoogleCredential,
  persistAuthUser,
  loadPersistedAuthUser,
  clearPersistedAuthUser,
} from './googleAuth';

// ─── Context Shape ─────────────────────────────────────────────────────────

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  /** Handles credential (JWT ID-token) sign-in. Returns true on success. */
  signIn: (credential: string) => boolean;
  /** Handles direct user-object sign-in (implicit / userinfo flow). */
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

  // Restore session on mount
  useEffect(() => {
    const persisted = loadPersistedAuthUser();
    if (persisted) {
      setUserState(persisted);
    }
    setIsLoading(false);
  }, []);

  // Listen for custom auth event dispatched by GoogleSignInButton (implicit flow)
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<AuthUser>).detail;
      setUserState(detail);
      setError(null);
    };
    window.addEventListener('mvm:auth:login', handler);
    return () => window.removeEventListener('mvm:auth:login', handler);
  }, []);

  /** For credential (JWT ID token) flow */
  const signIn = useCallback((credential: string): boolean => {
    setError(null);

    // Sentinel used by implicit flow (user already persisted)
    if (credential === '__implicit__') {
      const persisted = loadPersistedAuthUser();
      if (persisted) {
        setUserState(persisted);
        return true;
      }
      setError('Sign-in failed. Please try again.');
      return false;
    }

    // JWT ID-token flow
    const decoded = decodeGoogleCredential(credential);
    if (!decoded) {
      setError('Sign-in failed. The credential was invalid or expired. Please try again.');
      return false;
    }
    setUserState(decoded);
    persistAuthUser(decoded);
    return true;
  }, []);

  /** For implicit/userinfo flow: receive a complete AuthUser object */
  const setUser = useCallback((u: AuthUser) => {
    setUserState(u);
    persistAuthUser(u);
    setError(null);
  }, []);

  const signOut = useCallback(() => {
    setUserState(null);
    clearPersistedAuthUser();
    setError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, signIn, setUser, signOut, error }),
    [user, isLoading, signIn, setUser, signOut, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
