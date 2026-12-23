import React from 'react';
import type { ValidationResult } from '../../types';

interface ValidationSummaryProps {
  result: ValidationResult;
}

export function ValidationSummary({ result }: ValidationSummaryProps) {
  const { valid, invalid, duplicates } = result;

  if (invalid.length === 0 && duplicates.length === 0) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 text-emerald-400 text-sm"
      >
        <CheckIcon />
        <span>
          {valid.length} valid URL{valid.length !== 1 ? 's' : ''} ready.
        </span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className="rounded-xl border border-slate-700 bg-slate-900 p-4 space-y-3 text-sm"
    >
      {/* Valid count */}
      {valid.length > 0 && (
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckIcon />
          <span>
            {valid.length} valid URL{valid.length !== 1 ? 's' : ''} accepted.
          </span>
        </div>
      )}

      {/* Duplicate warnings */}
      {duplicates.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-400 font-medium">
            <WarnIcon />
            {duplicates.length} duplicate video{duplicates.length !== 1 ? 's' : ''} detected
          </div>
          <ul className="ml-6 space-y-0.5 text-slate-400">
            {duplicates.map((d) => (
              <li key={d.videoId} className="font-mono text-xs">
                {d.videoId} (×{d.indices.length})
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Invalid URLs */}
      {invalid.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-red-400 font-medium">
            <ErrorIcon />
            {invalid.length} invalid URL{invalid.length !== 1 ? 's' : ''} rejected
          </div>
          <ul className="ml-6 space-y-1 text-slate-300">
            {invalid.map((entry, i) => (
              <li key={i} className="text-xs">
                <span className="font-mono text-red-300 break-all">Rejected input {i + 1}</span>
                <span className="ml-1 text-slate-400">— {entry.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
