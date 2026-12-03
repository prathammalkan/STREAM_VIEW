import React, { useState } from 'react';
import { UrlInput } from './UrlInput';
import { SessionList } from './SessionList';
import { PrivacyModal } from '../PrivacyModal';

export function Dashboard() {
  const [privacyTab, setPrivacyTab] = useState<'privacy' | 'terms' | null>(null);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Hero */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Stream View
        </h1>
        <p className="text-slate-300 text-base sm:text-lg max-w-md mx-auto">
          Watch and monitor up to 12 YouTube streams in one private, local-first workspace.
        </p>
      </div>

      {/* Quick-start steps */}
      <div className="flex items-center justify-center gap-2 text-xs text-slate-400 flex-wrap">
        {['Paste URLs', 'Validate', 'Create Grid', 'Start All'].map((step, i, arr) => (
          <React.Fragment key={step}>
            <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-200">
              {step}
            </span>
            {i < arr.length - 1 && (
              <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* URL Input */}
      <section aria-label="Create a new video grid" className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <UrlInput />
      </section>

      {/* Saved Sessions */}
      <section aria-label="Saved sessions">
        <h2 className="text-base font-semibold text-slate-200 mb-4">Saved Sessions</h2>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <SessionList />
        </div>
      </section>

      {/* Public Product Capabilities & FAQ (SEO/AEO + Transparency) */}
      <section aria-label="About Stream View" className="border-t border-slate-800 pt-8 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200">
          How Stream View Works
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-300 leading-relaxed">
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
            <h3 className="font-medium text-white mb-1">No Account Required</h3>
            <p className="text-slate-400">
              Start building multi-stream grids immediately. Saved sessions stay in your
              browser&apos;s IndexedDB with optional Google Sign-In.
            </p>
          </div>
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
            <h3 className="font-medium text-white mb-1">Privacy-Enhanced Embeds</h3>
            <p className="text-slate-400">
              Uses <code className="font-mono text-slate-200">youtube-nocookie.com</code>{' '}
              IFrame players with independent mute, play/pause, reload, and replace controls.
            </p>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-400">
          <span>Stream View · Multi-stream monitoring PWA</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPrivacyTab('privacy')}
              className="hover:text-white underline underline-offset-2 min-h-[44px] inline-flex items-center"
            >
              Privacy &amp; Delete Local Data
            </button>
            <button
              type="button"
              onClick={() => setPrivacyTab('terms')}
              className="hover:text-white underline underline-offset-2 min-h-[44px] inline-flex items-center"
            >
              Terms of Use
            </button>
          </div>
        </footer>
      </section>

      {privacyTab && (
        <PrivacyModal
          initialTab={privacyTab}
          onClose={() => setPrivacyTab(null)}
        />
      )}
    </div>
  );
}
