import { jwtDecode } from 'jwt-decode';
import type { AuthUser } from '../types';
import { SESSION_STORAGE_AUTH_KEY } from '../constants';

// ─── Token Decoding ────────────────────────────────────────────────────────

interface GoogleJwtPayload {
  sub: string;
  name: string;
  email: string;
  picture: string;
  given_name: string;
  exp: number;
}

/**
 * Decodes a Google ID token (JWT) and returns typed AuthUser.
 * Returns null if the token is invalid or expired.
 */
export function decodeGoogleCredential(credential: string): AuthUser | null {
  try {
    const payload = jwtDecode<GoogleJwtPayload>(credential);

    // Check expiry
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.exp < nowSec) {
      console.warn('[Auth] Google ID token is expired.');
      return null;
    }

    return {
      sub: payload.sub,
      name: payload.name,
      email: payload.email,
      picture: payload.picture,
      given_name: payload.given_name,
    };
  } catch (err) {
    console.error('[Auth] Failed to decode Google credential:', err);
    return null;
  }
}

// ─── Session Persistence ───────────────────────────────────────────────────
// Stored in sessionStorage (cleared on tab close) — not localStorage,
// so the session does not persist indefinitely between browser sessions.

export function persistAuthUser(user: AuthUser): void {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_AUTH_KEY, JSON.stringify(user));
  } catch {
    // sessionStorage unavailable (private browsing edge cases)
  }
}

export function loadPersistedAuthUser(): AuthUser | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearPersistedAuthUser(): void {
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_AUTH_KEY);
  } catch {
    // ignore
  }
}
