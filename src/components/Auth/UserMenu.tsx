import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../store/useAppStore';
import { SignInDialog } from './SignInDialog';
import { PrivacyModal } from '../PrivacyModal';

/**
 * Header account & privacy menu.
 * Shows optional Sign In when browsing locally, or user avatar/menu when signed in.
 */
export function UserMenu() {
  const { user, signOut } = useAuth();
  const addToast = useAppStore((s) => s.addToast);
  const [isOpen, setIsOpen] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [imgError, setImgError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgError(false);
  }, [user?.picture]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handler);
    }
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('keydown', handler);
    }
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen]);

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowPrivacy(true)}
          aria-label="Privacy, terms, and local data settings"
          className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors min-h-[44px]"
        >
          Privacy
        </button>
        <button
          type="button"
          onClick={() => setShowSignIn(true)}
          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 transition-colors min-h-[44px]"
        >
          Sign in
        </button>
        {showSignIn && <SignInDialog onClose={() => setShowSignIn(false)} />}
        {showPrivacy && <PrivacyModal onClose={() => setShowPrivacy(false)} />}
      </div>
    );
  }

  const handleSignOut = () => {
    signOut();
    setIsOpen(false);
    addToast('info', 'Signed out. Switched back to local mode.');
  };

  const initials = user.given_name?.[0] ?? user.name?.[0] ?? '?';

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={`User menu for ${user.name}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="
          flex items-center gap-2
          rounded-full px-1
          focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface
          transition-opacity hover:opacity-85
          min-w-[44px] min-h-[44px] justify-center
        "
      >
        {user.picture && !imgError ? (
          <img
            src={user.picture}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full border-2 border-slate-600 object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <AvatarFallback initials={initials} />
        )}
        <span className="hidden sm:block text-sm text-slate-200 font-medium max-w-[120px] truncate">
          {user.given_name || user.name}
        </span>
        <ChevronIcon isOpen={isOpen} />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="User menu"
          className="
            absolute right-0 top-full mt-2 z-50
            w-60 bg-slate-800 border border-slate-700
            rounded-xl shadow-xl
            py-1
            animate-fade-in
          "
        >
          {/* User info (non-interactive) */}
          <div className="px-4 py-3 border-b border-slate-700">
            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
            <p className="text-xs text-slate-300 truncate">{user.email}</p>
          </div>

          {/* Privacy & Local Data */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              setShowPrivacy(true);
            }}
            className="
              w-full text-left px-4 py-2.5
              text-sm text-slate-200
              hover:bg-slate-700 hover:text-white
              focus:outline-none focus-visible:bg-slate-700
              transition-colors duration-100
              flex items-center gap-2
              min-h-[44px]
            "
          >
            <ShieldIcon />
            Privacy &amp; Local Data
          </button>

          {/* Sign Out */}
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            className="
              w-full text-left px-4 py-2.5
              text-sm text-slate-200
              hover:bg-slate-700 hover:text-white
              focus:outline-none focus-visible:bg-slate-700
              transition-colors duration-100
              flex items-center gap-2
              min-h-[44px]
            "
          >
            <SignOutIcon />
            Sign out
          </button>
        </div>
      )}

      {showPrivacy && <PrivacyModal onClose={() => setShowPrivacy(false)} />}
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────

function AvatarFallback({ initials }: { initials: string }) {
  return (
    <div className="w-9 h-9 rounded-full bg-brand flex items-center justify-center border-2 border-slate-600">
      <span className="text-white text-sm font-semibold uppercase">{initials}</span>
    </div>
  );
}

function ChevronIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  );
}
