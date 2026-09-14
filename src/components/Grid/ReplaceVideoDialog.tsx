import React, { useId, useState } from 'react';
import { extractVideoId, generateId } from '../../utils/youtube';
import type { VideoEntry } from '../../types';

interface ReplaceVideoDialogProps {
  currentVideoId: string;
  onReplace: (newEntry: VideoEntry) => void;
  onCancel: () => void;
}

export function ReplaceVideoDialog({
  currentVideoId,
  onReplace,
  onCancel,
}: ReplaceVideoDialogProps) {
  const inputId = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) { setError('Please enter a YouTube URL.'); return; }

    const videoId = extractVideoId(trimmed) ?? (trimmed.match(/^[\w-]{11}$/) ? trimmed : null);
    if (!videoId) {
      setError('Could not extract a valid YouTube video ID. Check the URL format.');
      return;
    }

    const entry: VideoEntry = {
      id: generateId(),
      videoId,
      url: trimmed,
      title: null,
      addedAt: Date.now(),
    };
    onReplace(entry);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="replace-dialog-title"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-slide-up">
        <h2 id="replace-dialog-title" className="text-base font-semibold text-white mb-1">
          Replace video
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Current: <span className="font-mono text-slate-400">{currentVideoId}</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor={inputId} className="block text-sm text-slate-300 mb-1.5">
              New YouTube URL
            </label>
            <input
              id={inputId}
              type="url"
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(null); }}
              placeholder="https://www.youtube.com/watch?v=..."
              autoFocus
              onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}
              className="w-full bg-slate-800 border border-slate-600 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand transition-colors"
            />
            {error && (
              <p role="alert" className="text-xs text-red-400 mt-1.5">{error}</p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!value.trim()}
              className="flex-1 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 disabled:opacity-50"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
