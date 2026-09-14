import React, { useCallback, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../store/useAppStore';
import { persistAuthUser } from '../../auth/googleAuth';
import type { AuthUser } from '../../types';

interface GoogleSignInButtonProps {
  onSuccess?: () => void;
  onError?: (msg: string) => void;
}

/**
 * "Continue with Google" button.
 *
 * Uses the OAuth 2.0 implicit flow to obtain an access token via a popup,
 * then calls Google's /userinfo endpoint to retrieve the user's profile.
 *
 * Scopes requested: openid profile email — the minimum required to identify
 * the user. No YouTube, Drive, or any other Google service permissions are
 * requested.
 *
 * The Google OAuth Client ID (a public identifier, NOT a secret) is read
 * from the VITE_GOOGLE_CLIENT_ID environment variable.
 */
export function GoogleSignInButton({ onSuccess, onError }: GoogleSignInButtonProps) {
  const { setUser } = useAuth();
  const addToast = useAppStore((s) => s.addToast);
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = useCallback(async () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

    if (!clientId || clientId === 'your-google-client-id-here.apps.googleusercontent.com') {
      const msg =
        'Google Client ID is not configured. Create a .env.local file with VITE_GOOGLE_CLIENT_ID. See README for setup instructions.';
      onError?.(msg);
      addToast('error', msg, 10000);
      return;
    }

    setIsLoading(true);
    try {
      const accessToken = await requestGoogleAccessToken(clientId);
      const profile = await fetchUserProfile(accessToken);
      const user: AuthUser = {
        sub: profile.sub,
        name: profile.name,
        email: profile.email,
        picture: profile.picture,
        given_name: profile.given_name,
      };
      setUser(user);
      persistAuthUser(user);
      addToast('success', `Welcome, ${user.given_name || user.name}!`);
      onSuccess?.();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      console.error('[Auth] Sign-in error:', err);
      onError?.(msg);
    } finally {
      setIsLoading(false);
    }
  }, [setUser, addToast, onSuccess, onError]);

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={isLoading}
      aria-label="Continue with Google"
      className="
        w-full flex items-center justify-center gap-3
        bg-white text-gray-800 font-medium
        px-6 py-3 rounded-xl
        border border-gray-200
        hover:bg-gray-50 active:bg-gray-100
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900
        transition-colors duration-150
        disabled:opacity-50 disabled:cursor-not-allowed
        min-h-[48px]
        select-none
      "
    >
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          <GoogleLogo />
          <span>Continue with Google</span>
        </>
      )}
    </button>
  );
}

// ─── Google G logo ─────────────────────────────────────────────────────────

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

// ─── OAuth Helpers ─────────────────────────────────────────────────────────

interface GoogleUserInfo {
  sub: string;
  name: string;
  email: string;
  picture: string;
  given_name: string;
}

/**
 * Opens a Google OAuth2 popup and resolves with an access token.
 * Uses the implicit (token) response type — no client secret is needed.
 */
function requestGoogleAccessToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const redirectUri = `${window.location.origin}/auth/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'token',
      scope: 'openid profile email',
      prompt: 'select_account',
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    const width = 520;
    const height = 620;
    const left = Math.max(0, Math.round((window.screen.width - width) / 2));
    const top = Math.max(0, Math.round((window.screen.height - height) / 2));

    const popup = window.open(
      authUrl,
      'google-oauth-popup',
      `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
    );

    if (!popup) {
      reject(
        new Error(
          'Popup was blocked. Please allow popups for this site in your browser settings and try again.'
        )
      );
      return;
    }

    let settled = false;
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearInterval(interval);
      clearTimeout(timeout);
      fn();
    };

    const interval = setInterval(() => {
      try {
        if (popup.closed) {
          settle(() => reject(new Error('Sign-in was cancelled.')));
          return;
        }

        const url = popup.location.href;
        // After the redirect, the popup URL will contain our origin
        if (url.startsWith(redirectUri) || url.includes('access_token=')) {
          const fragment = popup.location.hash.replace(/^#/, '');
          const fp = new URLSearchParams(fragment);
          const token = fp.get('access_token');
          const err = fp.get('error');

          popup.close();

          settle(() => {
            if (err) reject(new Error(`Google denied access: ${err}`));
            else if (token) resolve(token);
            else reject(new Error('No access token in the response.'));
          });
        }
      } catch {
        // Cross-origin — popup is on accounts.google.com; ignore until redirect
      }
    }, 300);

    // 5-minute timeout
    const timeout = setTimeout(() => {
      if (!popup.closed) popup.close();
      settle(() => reject(new Error('Sign-in timed out. Please try again.')));
    }, 5 * 60 * 1000);
  });
}

async function fetchUserProfile(accessToken: string): Promise<GoogleUserInfo> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to retrieve user profile (HTTP ${res.status}).`);
  }
  return res.json() as Promise<GoogleUserInfo>;
}
