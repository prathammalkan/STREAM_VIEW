import React from 'react';
import { UrlInput } from './UrlInput';
import { SessionList } from './SessionList';

export function Dashboard() {
  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Hero */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          MultiView Monitor
        </h1>
        <p className="text-slate-400 text-base sm:text-lg max-w-md mx-auto">
          Watch and monitor multiple YouTube videos in one workspace.
        </p>
      </div>

      {/* Quick-start steps */}
      <div className="flex items-center justify-center gap-2 text-xs text-slate-500 flex-wrap">
        {['Paste URLs', 'Validate', 'Create Grid', 'Start All'].map((step, i, arr) => (
          <React.Fragment key={step}>
            <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
              {step}
            </span>
            {i < arr.length - 1 && (
              <svg className="w-3 h-3 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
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
    </main>
  );
}
