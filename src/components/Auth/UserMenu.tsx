import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../store/useAppStore';

/**
 * User menu shown in the header when signed in.
 * Displays the user's avatar and name, with a Sign Out action.
 */
export function UserMenu() {
  const { user, signOut } = useAuth();
  const addToast = useAppStore((s) => s.addToast);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  if (!user) return null;

  const handleSignOut = () => {
    signOut();
    setIsOpen(false);
    addToast('info', 'Signed out successfully.');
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
          rounded-full
          focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface
          transition-opacity hover:opacity-80
          min-w-[44px] min-h-[44px] justify-center
        "
      >
        {user.picture ? (
          <img
            src={user.picture}
            alt={user.name}
            className="w-9 h-9 rounded-full border-2 border-slate-600 object-cover"
            onError={(e) => {
              // Fallback to initials if image fails
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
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
            w-56 bg-slate-800 border border-slate-700
            rounded-xl shadow-xl
            py-1
            animate-fade-in
          "
        >
          {/* User info (non-interactive) */}
          <div className="px-4 py-3 border-b border-slate-700">
            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
            <p className="text-xs text-slate-400 truncate">{user.email}</p>
          </div>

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

function SignOutIcon() {
  return (
    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  );
}
