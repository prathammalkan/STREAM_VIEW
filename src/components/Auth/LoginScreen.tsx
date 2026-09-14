import React, { useState } from 'react';
import { GoogleSignInButton } from './GoogleSignInButton';

/**
 * Full-screen login page shown to unauthenticated users.
 */
export function LoginScreen() {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4 py-12">
      {/* Background texture */}
      <div
        className="fixed inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.05) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(99,102,241,0.04) 0%, transparent 55%)',
        }}
      />

      <div className="relative w-full max-w-sm">
        {/* Logo / Branding */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand/10 border border-brand/20 mb-5">
            <MonitorIcon />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            MultiView Monitor
          </h1>
          <p className="mt-2 text-slate-400 text-sm leading-relaxed">
            Watch and monitor multiple YouTube videos<br />in one workspace.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <h2 className="text-lg font-semibold text-white mb-1">Sign in to continue</h2>
          <p className="text-slate-400 text-sm mb-6">
            Your sessions and playlists are saved to your account.
          </p>

          <GoogleSignInButton
            onSuccess={() => setErrorMsg(null)}
            onError={(msg) => setErrorMsg(msg)}
          />

          {errorMsg && (
            <div
              role="alert"
              aria-live="polite"
              className="mt-4 p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-sm"
            >
              {errorMsg}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-800">
            <p className="text-xs text-slate-500 leading-relaxed">
              By signing in, your sessions are stored locally in your browser.
              We only request your basic profile information — name, email, and
              avatar. No YouTube account access is requested.
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-slate-600">
          MultiView Monitor — a legitimate multi-video monitoring dashboard.
        </p>
      </div>
    </div>
  );
}

function MonitorIcon() {
  return (
    <svg
      className="w-8 h-8 text-brand"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
      />
    </svg>
  );
}
