import React from 'react';
import type { PlayerStatus } from '../../types';

interface PlayerControlsProps {
  status: PlayerStatus;
  isMuted: boolean;
  onPlay: () => void;
  onPause: () => void;
  onReload: () => void;
  onMute: () => void;
  onUnmute: () => void;
  onRemove: () => void;
  onOpenYouTube: () => void;
  onFullscreen: () => void;
  videoTitle?: string | null;
}

export function PlayerControls({
  status,
  isMuted,
  onPlay,
  onPause,
  onReload,
  onMute,
  onUnmute,
  onRemove,
  onOpenYouTube,
  onFullscreen,
  videoTitle,
}: PlayerControlsProps) {
  const isPlaying = status === 'playing';
  const isError = status === 'error';

  return (
    <div className="flex flex-wrap items-center gap-1 px-2 py-1 bg-slate-900/95 backdrop-blur-sm border-t border-slate-700/50">
      {/* Title */}
      <div className="flex-1 min-w-[110px] mr-1 px-1">
        <p
          className="text-xs text-slate-200 truncate leading-tight"
          title={videoTitle ?? 'Title unavailable'}
        >
          {videoTitle ?? <span className="text-slate-400 italic">Title unavailable</span>}
        </p>
        <StatusIndicator status={status} />
      </div>

      {/* Action buttons (44px touch targets) */}
      <div className="flex items-center flex-wrap">
        {!isError && (
          <IconButton
            label={isPlaying ? 'Pause' : 'Play'}
            onClick={isPlaying ? onPause : onPlay}
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </IconButton>
        )}

        <IconButton label={isMuted ? 'Unmute' : 'Mute'} onClick={isMuted ? onUnmute : onMute}>
          {isMuted ? <MuteIcon /> : <UnmuteIcon />}
        </IconButton>

        <IconButton label="Reload player" onClick={onReload}>
          <ReloadIcon />
        </IconButton>

        <IconButton label="Fullscreen" onClick={onFullscreen}>
          <FullscreenIcon />
        </IconButton>

        <IconButton label="Open on YouTube" onClick={onOpenYouTube}>
          <YouTubeIcon />
        </IconButton>

        <IconButton label="Remove this tile" onClick={onRemove} danger>
          <RemoveIcon />
        </IconButton>
      </div>
    </div>
  );
}

// ─── Status Indicator ──────────────────────────────────────────────────────

const statusLabels: Record<PlayerStatus, string> = {
  idle: 'Idle',
  loading: 'Loading…',
  buffering: 'Buffering…',
  playing: 'Playing',
  paused: 'Paused',
  ended: 'Ended',
  error: 'Error',
};

const statusColors: Record<PlayerStatus, string> = {
  idle: 'text-slate-400',
  loading: 'text-slate-300',
  buffering: 'text-amber-400',
  playing: 'text-emerald-400',
  paused: 'text-slate-300',
  ended: 'text-slate-400',
  error: 'text-red-400',
};

function StatusIndicator({ status }: { status: PlayerStatus }) {
  return (
    <span
      aria-live="polite"
      aria-label={`Player status: ${statusLabels[status]}`}
      className={`text-[11px] font-medium leading-tight ${statusColors[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

// ─── Icon Button ────────────────────────────────────────────────────────────

interface IconButtonProps {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}

function IconButton({ label, onClick, danger, children }: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`
        flex-shrink-0 min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center
        transition-colors duration-100
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand
        ${
          danger
            ? 'text-slate-400 hover:text-red-400 hover:bg-red-950/40'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }
      `}
    >
      {children}
    </button>
  );
}

// ─── Icons ─────────────────────────────────────────────────────────────────

function PlayIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
  );
}

function MuteIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
    </svg>
  );
}

function UnmuteIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M12 6v12m-4.343-9.657L5.05 9.95M19 12a7 7 0 00-7-7" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
    </svg>
  );
}

function ReloadIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function RemoveIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
