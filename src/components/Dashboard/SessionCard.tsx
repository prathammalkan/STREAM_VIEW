import React, { useState } from 'react';
import type { SavedSession } from '../../types';
import { ConfirmDialog } from '../ConfirmDialog';

interface SessionCardProps {
  session: SavedSession;
  onLoad: (session: SavedSession) => void;
  onRename: (sessionId: string, newName: string) => Promise<void>;
  onDelete: (sessionId: string) => Promise<void>;
}

export function SessionCard({ session, onLoad, onRename, onDelete }: SessionCardProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(session.name);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === session.name) {
      setIsRenaming(false);
      setRenameValue(session.name);
      return;
    }
    setIsSaving(true);
    try {
      await onRename(session.id, trimmed);
    } finally {
      setIsSaving(false);
      setIsRenaming(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(session.id);
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const updatedDate = new Date(session.updatedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="group flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 rounded-xl bg-slate-800/50 border border-slate-700/60 hover:border-slate-600 transition-colors">
      {/* Icon */}
      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-slate-700 flex items-center justify-center">
        <svg className="w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
        </svg>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        {isRenaming ? (
          <form onSubmit={(e) => void handleRenameSubmit(e)} className="flex items-center gap-2">
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsRenaming(false);
                  setRenameValue(session.name);
                }
              }}
              autoFocus
              maxLength={80}
              aria-label="Rename session"
              className="flex-1 min-w-0 bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-brand"
            />
            <button
              type="submit"
              disabled={isSaving}
              aria-label="Save rename"
              className="px-2.5 min-h-[44px] text-xs font-medium text-brand-light hover:text-white transition-colors"
            >
              {isSaving ? '…' : 'Save'}
            </button>
          </form>
        ) : (
          <p className="text-sm font-medium text-slate-100 truncate">{session.name}</p>
        )}
        <p className="text-xs text-slate-400 mt-0.5">
          {session.videoIds.length} video{session.videoIds.length !== 1 ? 's' : ''} · {updatedDate}
        </p>
      </div>

      {/* Actions — always visible on touch screens, reveal on hover/focus on desktop */}
      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => onLoad(session)}
          aria-label={`Load session "${session.name}"`}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-brand-light hover:bg-brand/15 transition-colors min-h-[44px] min-w-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Load
        </button>
        <button
          type="button"
          onClick={() => {
            setIsRenaming(true);
            setRenameValue(session.name);
          }}
          aria-label={`Rename session "${session.name}"`}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition-colors min-h-[44px] min-w-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
        >
          Rename
        </button>
        <button
          type="button"
          onClick={() => setShowDeleteConfirm(true)}
          disabled={isDeleting}
          aria-label={`Delete session "${session.name}"`}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors min-h-[44px] min-w-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50"
        >
          {isDeleting ? '…' : 'Delete'}
        </button>
      </div>

      {showDeleteConfirm && (
        <ConfirmDialog
          title={`Delete "${session.name}"?`}
          description="This saved session will be permanently removed from your local browser storage."
          confirmLabel="Delete"
          danger
          isLoading={isDeleting}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
