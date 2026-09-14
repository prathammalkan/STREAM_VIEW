import React, { useEffect, useRef } from 'react';
import type { VideoEntry, DuplicateGroup } from '../../types';

interface DuplicateDialogProps {
  duplicates: VideoEntry[];
  onKeep: () => void;
  onRemove: () => void;
  onCancel: () => void;
}

export function DuplicateDialog({
  duplicates,
  onKeep,
  onRemove,
  onCancel,
}: DuplicateDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Find duplicate video IDs
  const seen = new Map<string, number>();
  duplicates.forEach((v) => seen.set(v.videoId, (seen.get(v.videoId) ?? 0) + 1));
  const dupGroups: DuplicateGroup[] = Array.from(seen.entries())
    .filter(([, count]) => count > 1)
    .map(([videoId, count]) => ({
      videoId,
      indices: Array.from({ length: count }, (_, i) => i),
    }));

  // Trap focus inside dialog
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const focusable = el.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable[0]?.focus();

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };

    document.addEventListener('keydown', handleTab);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleTab);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dup-dialog-title"
      aria-describedby="dup-dialog-desc"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* Dialog box */}
      <div
        ref={dialogRef}
        className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 w-full max-w-md animate-slide-up"
      >
        <div className="flex items-start gap-3 mb-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h2 id="dup-dialog-title" className="text-base font-semibold text-white">
              Duplicate videos detected
            </h2>
            <p id="dup-dialog-desc" className="text-sm text-slate-400 mt-1">
              {dupGroups.length} video ID{dupGroups.length !== 1 ? 's appear' : ' appears'} more than once.
              How would you like to proceed?
            </p>
          </div>
        </div>

        {/* Duplicate list */}
        <ul className="mb-5 space-y-1 bg-slate-800/60 rounded-lg p-3 text-xs font-mono">
          {dupGroups.map((g) => (
            <li key={g.videoId} className="flex items-center justify-between gap-2">
              <span className="text-slate-300 truncate">{g.videoId}</span>
              <span className="flex-shrink-0 text-amber-400 font-semibold">×{g.indices.length}</span>
            </li>
          ))}
        </ul>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onRemove}
            className="flex-1 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            Remove duplicates
          </button>
          <button
            type="button"
            onClick={onKeep}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-100 text-sm font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            Keep duplicates
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-transparent hover:bg-slate-800 text-slate-400 text-sm font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-600 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
