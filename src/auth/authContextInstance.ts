import { createContext } from 'react';
import type { AuthUser } from '../types';

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  /**
   * Accepts a raw Google ID token (JWT string) from a GIS credential response,
   * validates and decodes it, persists the user, and updates React state.
   * Returns true on success, false if the credential is invalid/expired.
   */
  signIn: (credential: string) => boolean;
  signOut: () => void;
  error: string | null;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
