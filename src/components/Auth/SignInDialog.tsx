import React, { useId, useRef, useState } from 'react';
import { GoogleSignInButton } from './GoogleSignInButton';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface SignInDialogProps {
  onClose: () => void;
}

/**
 * Optional Google Sign-In dialog accessible from the header.
 */
export function SignInDialog({ onClose }: SignInDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useFocusTrap(dialogRef, onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 sm:p-8 shadow-2xl w-full max-w-sm animate-slide-up"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-white">
              Optional Google Sign-In
            </h2>
            <p className="text-slate-300 text-sm mt-1">
              Scope saved IndexedDB sessions to your Google profile on this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <GoogleSignInButton
          onSuccess={() => {
            setErrorMsg(null);
            onClose();
          }}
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

        <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
          <p className="text-xs text-slate-400 leading-relaxed">
            No sign-in is required to use Stream View. When signed in, only basic profile
            fields (<code className="font-mono text-slate-300">openid profile email</code>) are
            kept in <code className="font-mono text-slate-300">sessionStorage</code> for this tab.
            No YouTube account access is requested.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors min-h-[44px]"
          >
            Continue without signing in
          </button>
        </div>
      </div>
    </div>
  );
}
