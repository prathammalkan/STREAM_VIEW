import React from 'react';
import type { PlayerError } from '../../types';
import { MAX_RETRY_COUNT } from '../../constants';

interface ErrorStateProps {
  error: PlayerError;
  retryCount: number;
  onRetry: () => void;
  onReplace: () => void;
}

const errorMessages: Record<string, { title: string; description: string }> = {
  private: {
    title: 'Private video',
    description: 'This video is private and cannot be played.',
  },
  deleted: {
    title: 'Video unavailable',
    description: 'This video has been deleted or is no longer available.',
  },
  embedding_disabled: {
    title: 'Embedding disabled',
    description: 'The video owner has disabled playback on external websites.',
  },
  region_restricted: {
    title: 'Region restricted',
    description: 'This video is not available in your region.',
  },
  unknown: {
    title: 'Playback error',
    description: 'An unexpected error occurred during playback.',
  },
};

export function ErrorState({ error, retryCount, onRetry, onReplace }: ErrorStateProps) {
  const info = errorMessages[error.code] ?? errorMessages.unknown;
  const canRetry = retryCount < MAX_RETRY_COUNT;

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center h-full w-full gap-3 p-4 text-center"
    >
      {/* Icon */}
      <div className="w-11 h-11 rounded-full bg-red-950/50 border border-red-800/50 flex items-center justify-center">
        <svg
          className="w-5 h-5 text-red-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>

      <div>
        <p className="text-sm font-semibold text-red-300">{info.title}</p>
        <p className="text-xs text-slate-300 mt-1 max-w-[220px] mx-auto">
          {error.message || info.description}
        </p>
        {error.ytErrorCode && (
          <p className="text-xs text-slate-400 mt-1">Code: {error.ytErrorCode}</p>
        )}
      </div>

      {retryCount >= MAX_RETRY_COUNT && (
        <p className="text-xs text-slate-400">
          Maximum retries reached ({MAX_RETRY_COUNT}).
        </p>
      )}

      <div className="flex flex-wrap gap-2 justify-center">
        {canRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-3.5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            Retry {retryCount > 0 ? `(${retryCount}/${MAX_RETRY_COUNT})` : ''}
          </button>
        )}
        <button
          type="button"
          onClick={onReplace}
          className="px-3.5 py-2 rounded-lg bg-brand/20 hover:bg-brand/30 text-brand-light text-xs font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Replace URL
        </button>
      </div>
    </div>
  );
}
