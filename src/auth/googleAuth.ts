import { jwtDecode } from 'jwt-decode';
import type { AuthUser } from '../types';
import { SESSION_STORAGE_AUTH_KEY } from '../constants';

// ─── Token Decoding ────────────────────────────────────────────────────────

const ALLOWED_GOOGLE_ISSUERS = new Set([
  'https://accounts.google.com',
  'accounts.google.com',
]);

interface GoogleJwtPayload {
  sub?: unknown;
  name?: unknown;
  email?: unknown;
  picture?: unknown;
  given_name?: unknown;
  exp?: unknown;
  iss?: unknown;
  aud?: unknown;
}

function isValidHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getConfiguredClientId(): string | null {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  if (
    !clientId ||
    clientId === 'your-google-client-id-here.apps.googleusercontent.com'
  ) {
    return null;
  }
  return clientId;
}

function isValidAuthUser(candidate: unknown): candidate is AuthUser {
  if (typeof candidate !== 'object' || candidate === null) return false;
  const record = candidate as Record<string, unknown>;
  if (typeof record.sub !== 'string' || record.sub.trim().length === 0) return false;
  if (typeof record.name !== 'string') return false;
  if (typeof record.email !== 'string') return false;
  if (typeof record.given_name !== 'string') return false;
  if (typeof record.picture !== 'string') return false;
  if (record.picture !== '' && !isValidHttpsUrl(record.picture)) return false;
  return true;
}

/**
 * Decodes a Google ID token (JWT) and returns a validated AuthUser.
 * Returns null if the token is malformed, expired, or fails claim checks.
 *
 * Note: Signature verification requires a backend with Google's JWKS.
 * Client-side claim validation prevents malformed/expired/wrong-issuer tokens.
 */
export function decodeGoogleCredential(
  credential: string,
  expectedClientId: string | null = getConfiguredClientId()
): AuthUser | null {
  if (typeof credential !== 'string' || !credential.trim()) {
    return null;
  }

  try {
    const payload = jwtDecode<GoogleJwtPayload>(credential);
    if (typeof payload !== 'object' || payload === null) {
      return null;
    }

    // Require numeric expiry in the future
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= nowSec
    ) {
      console.warn('[Auth] Google ID token is missing or expired.');
      return null;
    }

    // Validate issuer
    if (typeof payload.iss !== 'string' || !ALLOWED_GOOGLE_ISSUERS.has(payload.iss)) {
      console.warn('[Auth] Google ID token has unexpected issuer.');
      return null;
    }

    // Validate audience when client ID is configured
    if (expectedClientId && payload.aud !== expectedClientId) {
      console.warn('[Auth] Google ID token audience mismatch.');
      return null;
    }

    // Validate required subject and string claims
    if (typeof payload.sub !== 'string' || payload.sub.trim().length === 0) {
      console.warn('[Auth] Google ID token missing valid sub.');
      return null;
    }

    const email = typeof payload.email === 'string' ? payload.email : '';
    const name =
      typeof payload.name === 'string' && payload.name.trim()
        ? payload.name
        : email || 'Google User';
    const givenName =
      typeof payload.given_name === 'string' ? payload.given_name : '';
    const picture = isValidHttpsUrl(payload.picture) ? payload.picture : '';

    return {
      sub: payload.sub,
      name,
      email,
      picture,
      given_name: givenName,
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
  if (!isValidAuthUser(user)) return;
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
    const parsed: unknown = JSON.parse(raw);
    if (!isValidAuthUser(parsed)) {
      clearPersistedAuthUser();
      return null;
    }
    return parsed;
  } catch {
    clearPersistedAuthUser();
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
