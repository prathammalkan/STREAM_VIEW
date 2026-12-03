import React, { useId, useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface SaveSessionDialogProps {
  onSave: (name: string) => void;
  onCancel: () => void;
  defaultName?: string;
  isSaving?: boolean;
  isUpdate?: boolean;
}

export function SaveSessionDialog({
  onSave,
  onCancel,
  defaultName = '',
  isSaving = false,
  isUpdate = false,
}: SaveSessionDialogProps) {
  const inputId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [name, setName] = React.useState(defaultName);

  useFocusTrap(dialogRef, onCancel);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-dialog-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-slide-up"
      >
        <h2 id="save-dialog-title" className="text-base font-semibold text-white mb-4">
          {isUpdate ? 'Update session' : 'Save session'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor={inputId} className="block text-sm text-slate-200 mb-1.5">
              Session name
            </label>
            <input
              id={inputId}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My watch session"
              maxLength={80}
              autoFocus
              required
              aria-required="true"
              className="w-full bg-slate-800 border border-slate-600 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand transition-colors"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={!name.trim() || isSaving}
              className="flex-1 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 disabled:opacity-50"
            >
              {isSaving ? 'Saving…' : isUpdate ? 'Update' : 'Save'}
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
