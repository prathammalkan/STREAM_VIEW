import React, { useState, useCallback, useId } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { parseAndValidateUrls, enforceMaxTiles, removeDuplicates } from '../../utils/youtube';
import { MAX_TILES } from '../../constants';
import { ValidationSummary } from './ValidationSummary';
import { DuplicateDialog } from './DuplicateDialog';
import type { VideoEntry, ValidationResult } from '../../types';

export function UrlInput() {
  const textareaId = useId();
  const { rawInput, setRawInput, setVideos, setView, addToast } = useAppStore((s) => ({
    rawInput: s.rawInput,
    setRawInput: s.setRawInput,
    setVideos: s.setVideos,
    setView: s.setView,
    addToast: s.addToast,
  }));

  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [pendingVideos, setPendingVideos] = useState<VideoEntry[]>([]);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);

  const handleCreate = useCallback(() => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      addToast('warning', 'Please paste at least one YouTube URL.');
      return;
    }

    const result = parseAndValidateUrls(trimmed);
    setValidation(result);

    if (result.valid.length === 0) {
      addToast('error', 'No valid YouTube URLs found. Check the input and try again.');
      return;
    }

    if (result.duplicates.length > 0) {
      setPendingVideos(result.valid);
      setShowDuplicateDialog(true);
      return;
    }

    commitVideos(result.valid);
  }, [rawInput, addToast]); // eslint-disable-line react-hooks/exhaustive-deps

  const commitVideos = useCallback(
    (videos: VideoEntry[]) => {
      const { entries, trimmed } = enforceMaxTiles(videos);

      if (trimmed > 0) {
        addToast(
          'warning',
          `Maximum ${MAX_TILES} videos allowed. ${trimmed} URL${trimmed > 1 ? 's were' : ' was'} removed.`
        );
      }

      if (entries.length === 0) {
        addToast('error', 'No videos to display after applying limits.');
        return;
      }

      setVideos(entries);
      setView('grid');
      setShowDuplicateDialog(false);
    },
    [setVideos, setView, addToast]
  );

  const handleDuplicateKeep = useCallback(() => {
    commitVideos(pendingVideos);
  }, [pendingVideos, commitVideos]);

  const handleDuplicateRemove = useCallback(() => {
    commitVideos(removeDuplicates(pendingVideos));
  }, [pendingVideos, commitVideos]);

  const handleDuplicateCancel = useCallback(() => {
    setShowDuplicateDialog(false);
    setPendingVideos([]);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleCreate();
      }
    },
    [handleCreate]
  );

  const lineCount = rawInput.split('\n').filter((l) => l.trim()).length;
  const isOverLimit = lineCount > MAX_TILES;

  return (
    <section aria-label="Add YouTube URLs" className="space-y-4">
      <div>
        <label
          htmlFor={textareaId}
          className="block text-sm font-medium text-slate-300 mb-2"
        >
          Paste YouTube URLs
          <span className="ml-2 text-slate-500 font-normal text-xs">
            one per line · max {MAX_TILES}
          </span>
        </label>
        <textarea
          id={textareaId}
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            setValidation(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            `https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://youtu.be/xvFZjo5PgG0\nhttps://www.youtube.com/watch?v=VIDEO_ID_3\n\nPaste one URL per line. Supports:\n  youtube.com/watch?v=...\n  youtu.be/...\n  youtube.com/shorts/...\n\nPress Ctrl+Enter to create the grid.`
          }
          rows={8}
          aria-label="YouTube URLs, one per line"
          aria-describedby="url-input-help"
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          className={`
            w-full rounded-xl border px-4 py-3
            bg-slate-900 text-slate-100
            placeholder:text-slate-600 placeholder:text-sm
            text-sm font-mono leading-relaxed
            resize-y min-h-[160px]
            focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950
            transition-colors duration-150
            ${isOverLimit ? 'border-amber-600' : 'border-slate-700 hover:border-slate-600'}
          `}
        />
        <div id="url-input-help" className="mt-1.5 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Supports youtube.com/watch, youtu.be, and youtube.com/shorts URLs
          </p>
          <span
            className={`text-xs font-medium ${isOverLimit ? 'text-amber-400' : 'text-slate-500'}`}
            aria-live="polite"
          >
            {lineCount}/{MAX_TILES}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleCreate}
        disabled={!rawInput.trim()}
        className="
          w-full sm:w-auto
          inline-flex items-center justify-center gap-2
          bg-brand hover:bg-brand-dark active:bg-brand-dark
          text-white font-semibold
          px-8 py-3 rounded-xl
          focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950
          transition-colors duration-150
          disabled:opacity-40 disabled:cursor-not-allowed
          min-h-[48px]
          select-none
        "
        aria-label="Create video grid from pasted URLs"
      >
        <GridIcon />
        Create Grid
        <span className="hidden sm:inline text-blue-300 text-xs font-normal ml-1">⌃↵</span>
      </button>

      {/* Validation summary */}
      {validation && (
        <ValidationSummary result={validation} />
      )}

      {/* Duplicate dialog */}
      {showDuplicateDialog && (
        <DuplicateDialog
          duplicates={pendingVideos}
          onKeep={handleDuplicateKeep}
          onRemove={handleDuplicateRemove}
          onCancel={handleDuplicateCancel}
        />
      )}
    </section>
  );
}

function GridIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  );
}
