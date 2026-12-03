import React, { useId, useRef, useState } from 'react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useSessions } from '../hooks/useSessions';
import { useAppStore } from '../store/useAppStore';
import { ConfirmDialog } from './ConfirmDialog';

interface PrivacyModalProps {
  initialTab?: 'privacy' | 'terms';
  onClose: () => void;
}

export function PrivacyModal({ initialTab = 'privacy', onClose }: PrivacyModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<'privacy' | 'terms'>(initialTab);
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);
  const [isPurging, setIsPurging] = useState(false);

  const { clearAllSessions } = useSessions();
  const { clearCurrentSession, addToast } = useAppStore((s) => ({
    clearCurrentSession: s.clearCurrentSession,
    addToast: s.addToast,
  }));

  useFocusTrap(dialogRef, onClose, !showPurgeConfirm);

  const handlePurge = async () => {
    setIsPurging(true);
    try {
      await clearAllSessions();
      clearCurrentSession();
      setShowPurgeConfirm(false);
      addToast('success', 'All locally saved sessions have been permanently deleted.');
    } catch {
      addToast('error', 'Failed to delete local sessions.');
    } finally {
      setIsPurging(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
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
        className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto animate-slide-up"
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 id={titleId} className="text-lg font-semibold text-white">
            Privacy, Terms &amp; Local Data
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy and terms dialog"
            className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800 pb-3 mb-4" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'privacy'}
            onClick={() => setTab('privacy')}
            className={`px-3 py-2 rounded-lg text-sm font-medium min-h-[44px] transition-colors ${
              tab === 'privacy'
                ? 'bg-brand text-white'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Privacy Notice
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'terms'}
            onClick={() => setTab('terms')}
            className={`px-3 py-2 rounded-lg text-sm font-medium min-h-[44px] transition-colors ${
              tab === 'terms'
                ? 'bg-brand text-white'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Terms of Use
          </button>
        </div>

        {tab === 'privacy' ? (
          <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
            <p>
              <strong className="text-white">Zero Backend Storage:</strong> Stream View runs
              entirely in your browser. Saved stream grids and URLs are stored locally in your
              browser&apos;s IndexedDB and are never uploaded to our servers.
            </p>
            <p>
              <strong className="text-white">Optional Google Sign-In:</strong> You can use Stream
              View without signing in. If you optionally sign in with Google, only basic profile
              fields (<code className="font-mono text-xs text-slate-200">sub</code>, name, email,
              avatar URL) are kept in <code className="font-mono text-xs text-slate-200">sessionStorage</code>{' '}
              for the active browser tab and cleared when the tab closes.
            </p>
            <p>
              <strong className="text-white">Third-Party Embeds:</strong> Playing videos loads
              YouTube&apos;s IFrame Player API and privacy-enhanced embeds (
              <code className="font-mono text-xs text-slate-200">youtube-nocookie.com</code>),
              which are governed by Google&apos;s Privacy Policy.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
            <p>
              <strong className="text-white">Permitted Use:</strong> Stream View is a multi-stream
              monitoring utility for watching up to 12 public or embeddable YouTube streams
              simultaneously.
            </p>
            <p>
              <strong className="text-white">YouTube Terms:</strong> All embedded playback obeys
              YouTube&apos;s IFrame Player API rules, creator embedding permissions, and browser
              autoplay policies. Stream View does not bypass paywalls, private video locks, or
              browser media policies.
            </p>
            <p>
              <strong className="text-white">No Warranty:</strong> Provided &ldquo;as is&rdquo;
              for personal monitoring and productivity workflows.
            </p>
          </div>
        )}

        {/* Data Deletion Control (GDPR / DPDP) */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-white">Local Session Data</p>
            <p className="text-xs text-slate-400">
              Permanently erase all saved sessions stored in this browser&apos;s IndexedDB.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPurgeConfirm(true)}
            className="px-4 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-700/60 text-red-300 text-sm font-medium transition-colors min-h-[44px] flex-shrink-0"
          >
            Delete All Local Sessions
          </button>
        </div>
      </div>

      {showPurgeConfirm && (
        <ConfirmDialog
          title="Delete all local sessions?"
          description="This will permanently erase every saved video grid stored in IndexedDB on this device. This action cannot be undone."
          confirmLabel="Delete All"
          danger
          isLoading={isPurging}
          onConfirm={() => void handlePurge()}
          onCancel={() => setShowPurgeConfirm(false)}
        />
      )}
    </div>
  );
}
