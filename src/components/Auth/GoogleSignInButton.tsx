import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CredentialResponse, accounts as GISAccounts } from 'google-one-tap';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../store/useAppStore';
import { decodeGoogleCredential } from '../../auth/googleAuth';

// Extend window so we can access the GIS global loaded via the external script.
declare global {
  interface Window {
    google?: { accounts: GISAccounts };
  }
}

/**
 * "Continue with Google" button — Google Identity Services (GIS) popup flow.
 *
 * ── How it works ──────────────────────────────────────────────────────────
 * 1. The GIS script (accounts.google.com/gsi/client) is loaded once, lazily.
 * 2. google.accounts.id.initialize() registers a callback and the Client ID.
 * 3. google.accounts.id.renderButton() renders Google's official button inside
 *    our container div. Clicking it opens the GIS popup (no redirect_uri
 *    required — only Authorized JavaScript Origins must be configured).
 * 4. After the user authenticates, GIS calls our callback with a CredentialResponse
 *    containing a signed Google ID token (JWT).
 * 5. We decode the JWT with jwt-decode (client-side only — see security note),
 *    extract the minimum profile fields, and store them in app state.
 *
 * ── Security note ─────────────────────────────────────────────────────────
 * The ID token is decoded client-side with jwt-decode. This extracts the
 * payload but does NOT cryptographically verify the token's signature.
 * For this frontend-only PWA — where we only use the profile for UI display
 * and to scope saved sessions in local IndexedDB — this is acceptable.
 *
 * If StreamView ever adds a backend that makes decisions based on the user's
 * identity (e.g., API access, server-side data, billing), the ID token must
 * be sent to the backend and verified server-side via Google's token
 * introspection endpoint or using a JWT library with Google's public keys.
 *
 * ── Scopes ────────────────────────────────────────────────────────────────
 * GIS `google.accounts.id` issues ID tokens with openid + profile + email
 * by default. No YouTube, Drive, or any other Google service permission is
 * requested or granted.
 *
 * ── Idempotency ───────────────────────────────────────────────────────────
 * The GIS script is loaded once (guarded by element ID 'gis-script').
 * The button is rendered once per mount (guarded by `renderedRef`).
 * Re-renders do not re-initialize or re-inject the script.
 */

const GIS_SCRIPT_ID = 'gis-script';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

interface GoogleSignInButtonProps {
  onSuccess?: () => void;
  onError?: (msg: string) => void;
}

export function GoogleSignInButton({ onSuccess, onError }: GoogleSignInButtonProps) {
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const renderedRef = useRef(false);     // prevents double renderButton() on strict-mode double-invoke
  const callbackRef = useRef<(response: CredentialResponse) => void>(() => {});

  const { setUser } = useAuth();
  const addToast = useAppStore((s) => s.addToast);
  const [scriptError, setScriptError] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const isClientIdMissing =
    !clientId || clientId === 'your-google-client-id-here.apps.googleusercontent.com';

  // Keep callbackRef current so GIS always calls the latest closure
  // without needing to re-initialize after every React render.
  const handleCredentialResponse = useCallback(
    (response: CredentialResponse) => {
      if (!response.credential) {
        const msg = 'Sign-in failed: no credential received from Google.';
        onError?.(msg);
        return;
      }

      const user = decodeGoogleCredential(response.credential);
      if (!user) {
        const msg = 'Sign-in failed: the credential was invalid or expired. Please try again.';
        onError?.(msg);
        return;
      }

      setUser(user);
      addToast('success', `Welcome, ${user.given_name || user.name}!`);
      onSuccess?.();
    },
    [setUser, addToast, onSuccess, onError]
  );

  useEffect(() => {
    callbackRef.current = handleCredentialResponse;
  }, [handleCredentialResponse]);

  // Render the GIS button into the container div.
  // Called once after the GIS script is ready.
  const renderGISButton = useCallback(() => {
    if (renderedRef.current) return;
    if (!buttonContainerRef.current) return;
    if (!window.google?.accounts?.id) return;
    if (isClientIdMissing || !clientId) return;

    renderedRef.current = true;
    setIsInitializing(false);

    // Stable wrapper so GIS callback always uses the latest closure ref.
    const stableCallback = (response: CredentialResponse) => {
      callbackRef.current(response);
    };

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: stableCallback,
      cancel_on_tap_outside: true,
      context: 'signin',
      itp_support: true, // Supports Intelligent Tracking Prevention (Safari)
    });

    window.google.accounts.id.renderButton(buttonContainerRef.current, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      // Width matches the login card — GIS clamps to its min/max internally.
      width: Math.min(buttonContainerRef.current.offsetWidth || 400, 400),
      logo_alignment: 'left',
    });
  }, [clientId, isClientIdMissing]);

  // Load the GIS script exactly once, idempotently.
  useEffect(() => {
    if (isClientIdMissing) {
      setIsInitializing(false);
      return;
    }

    // Already loaded
    if (window.google?.accounts?.id) {
      renderGISButton();
      return;
    }

    // Script tag already injected (e.g. HMR, StrictMode second pass)
    const existing = document.getElementById(GIS_SCRIPT_ID);
    if (existing) {
      if (window.google?.accounts?.id) {
        renderGISButton();
      } else {
        existing.addEventListener('load', renderGISButton, { once: true });
      }
      return () => existing.removeEventListener('load', renderGISButton);
    }

    // First load
    const script = document.createElement('script');
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = renderGISButton;
    script.onerror = () => {
      setScriptError(true);
      setIsInitializing(false);
      onError?.(
        'Failed to load Google Sign-In. Please check your network connection and try refreshing.'
      );
    };
    document.head.appendChild(script);

    return () => {
      script.removeEventListener('load', renderGISButton);
    };
  }, [isClientIdMissing, renderGISButton, onError]);

  // ── Render ───────────────────────────────────────────────────────────────

  if (isClientIdMissing) {
    return (
      <div
        role="alert"
        className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/50 text-amber-300 text-sm"
      >
        <p className="font-medium">Google Client ID not configured</p>
        <p className="mt-1 text-xs text-amber-400/80">
          Set{' '}
          <code className="font-mono bg-amber-900/40 px-1 rounded">VITE_GOOGLE_CLIENT_ID</code> in
          your environment. See the README for setup instructions.
        </p>
      </div>
    );
  }

  if (scriptError) {
    return (
      <div
        role="alert"
        className="p-4 rounded-xl bg-red-950/40 border border-red-800/50 text-red-300 text-sm"
      >
        Failed to load Google Sign-In. Check your network connection and refresh the page.
      </div>
    );
  }

  return (
    <div className="w-full min-h-[48px] flex items-center justify-center">
      {/* Spinner shown while GIS script is loading */}
      {isInitializing && (
        <div
          className="w-5 h-5 border-2 border-slate-600 border-t-slate-300 rounded-full animate-spin"
          aria-label="Loading Google Sign-In…"
          role="status"
        />
      )}
      {/*
        GIS renders its own button element inside this div.
        The div is always in the DOM so the ref is stable across renders.
        visibility:hidden keeps the space reserved while the script loads.
      */}
      <div
        ref={buttonContainerRef}
        className="w-full"
        style={{ visibility: isInitializing ? 'hidden' : 'visible' }}
        aria-label="Sign in with Google"
      />
    </div>
  );
}
