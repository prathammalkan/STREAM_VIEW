import React from 'react';
import { UserMenu } from './Auth/UserMenu';
import { useAppStore } from '../store/useAppStore';

export function Header() {
  const { view, setView, videos } = useAppStore((s) => ({
    view: s.view,
    setView: s.setView,
    videos: s.videos,
  }));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-sm">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Branding */}
        <button
          type="button"
          onClick={() => setView('dashboard')}
          className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-lg min-h-[44px] px-1"
          aria-label="Stream View — go to dashboard"
        >
          <MonitorIcon />
          <span className="font-semibold text-white text-base hidden sm:block">
            Stream View
          </span>
        </button>

        {/* Centre: view indicator */}
        {view === 'grid' && videos.length > 0 && (
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span className="font-medium text-slate-200">{videos.length}</span>
            <span>{videos.length === 1 ? 'video' : 'videos'}</span>
          </div>
        )}

        {/* Right: user menu */}
        <div className="flex items-center gap-2">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

function MonitorIcon() {
  return (
    <svg
      className="w-6 h-6 text-brand flex-shrink-0"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
      />
    </svg>
  );
}
