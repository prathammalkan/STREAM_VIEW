import React, { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useAuth } from '../../hooks/useAuth';
import { useSessions } from '../../hooks/useSessions';
import { SaveSessionDialog } from '../Dashboard/SaveSessionDialog';
import { MAX_TILES } from '../../constants';

/**
 * Global controls bar shown above the video grid.
 *
 * Start All: requests muted playback on all tiles.
 * Stop All: pauses all tiles.
 * Save Session: opens the save dialog.
 * Add Videos: returns to dashboard (preserving the grid).
 * Clear Grid: removes all tiles.
 *
 * Note on autoplay: browsers restrict autoplay of unmuted media.
 * Start All requests muted playback and informs the user if blocked.
 */
export function GlobalControls() {
  const { user } = useAuth();
  const { createSession, fetchSessions } = useSessions();

  const {
    videos,
    playerStates,
    currentSessionName,
    setView,
    clearVideos,
    setCurrentSession,
    addToast,
  } = useAppStore((s) => ({
    videos: s.videos,
    playerStates: s.playerStates,
    currentSessionName: s.currentSessionName,
    setView: s.setView,
    clearVideos: s.clearVideos,
    setCurrentSession: s.setCurrentSession,
    addToast: s.addToast,
  }));

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleStartAll = () => {
    // Dispatch a custom event that each VideoTile listens to via useYouTubePlayer
    window.dispatchEvent(new CustomEvent('mvm:player:start-all'));
    addToast(
      'info',
      'Requesting playback on all tiles (muted). Browser autoplay policies may require manual interaction.'
    );
  };

  const handleStopAll = () => {
    window.dispatchEvent(new CustomEvent('mvm:player:stop-all'));
    addToast('info', 'Paused all players.');
  };

  const handleClearGrid = () => {
    if (!window.confirm('Clear the grid? All tiles will be removed.')) return;
    clearVideos();
    setView('dashboard');
  };

  const handleSaveSession = async (name: string) => {
    if (!user) { addToast('error', 'You must be signed in to save sessions.'); return; }
    setIsSaving(true);
    try {
      const session = await createSession(
        user.sub,
        name,
        videos.map((v) => v.videoId),
        videos.map((v) => v.url)
      );
      setCurrentSession(session.id, session.name);
      await fetchSessions(user.sub);
      setShowSaveDialog(false);
      addToast('success', `Session "${name}" saved.`);
    } catch {
      addToast('error', 'Failed to save session.');
    } finally {
      setIsSaving(false);
    }
  };

  const playingCount = Object.values(playerStates).filter(
    (s) => s.status === 'playing'
  ).length;

  const canAddMore = videos.length < MAX_TILES;

  return (
    <div
      className="sticky top-14 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur-sm"
      role="toolbar"
      aria-label="Grid controls"
    >
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 h-12 flex items-center gap-2 overflow-x-auto">
        {/* Start All */}
        <ControlButton
          onClick={handleStartAll}
          label="Start All — request muted playback on all tiles"
          variant="primary"
          icon={<PlayAllIcon />}
        >
          Start All
        </ControlButton>

        {/* Stop All */}
        <ControlButton
          onClick={handleStopAll}
          label="Stop All — pause all players"
          icon={<StopIcon />}
        >
          Stop All
        </ControlButton>

        <div className="w-px h-5 bg-slate-700 flex-shrink-0 mx-1" aria-hidden="true" />

        {/* Add Videos */}
        {canAddMore && (
          <ControlButton
            onClick={() => setView('dashboard')}
            label="Go back to dashboard to add more videos"
            icon={<AddIcon />}
          >
            Add Videos
          </ControlButton>
        )}

        {/* Save Session */}
        <ControlButton
          onClick={() => setShowSaveDialog(true)}
          label="Save current video set as a session"
          icon={<SaveIcon />}
        >
          {currentSessionName ? `Save "${currentSessionName}"` : 'Save Session'}
        </ControlButton>

        {/* Clear Grid */}
        <ControlButton
          onClick={handleClearGrid}
          label="Clear all tiles from the grid"
          icon={<ClearIcon />}
          danger
        >
          Clear Grid
        </ControlButton>

        {/* Right side: stats */}
        <div className="ml-auto flex-shrink-0 text-xs text-slate-500 flex items-center gap-1.5">
          <span className="text-slate-300 font-medium">{playingCount}</span>
          <span>playing</span>
          <span className="text-slate-700">·</span>
          <span className="text-slate-300 font-medium">{videos.length}</span>
          <span>total</span>
        </div>
      </div>

      {showSaveDialog && (
        <SaveSessionDialog
          onSave={(name) => void handleSaveSession(name)}
          onCancel={() => setShowSaveDialog(false)}
          defaultName={currentSessionName ?? ''}
          isSaving={isSaving}
        />
      )}
    </div>
  );
}

// ─── Control Button ────────────────────────────────────────────────────────

interface ControlButtonProps {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  variant?: 'default' | 'primary';
  danger?: boolean;
}

function ControlButton({
  onClick,
  label,
  children,
  icon,
  variant = 'default',
  danger,
}: ControlButtonProps) {
  const base =
    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 select-none';
  const styles = danger
    ? 'text-red-400 hover:bg-red-950/40 hover:text-red-300 focus-visible:ring-red-500'
    : variant === 'primary'
    ? 'bg-brand hover:bg-brand-dark text-white focus-visible:ring-brand'
    : 'text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:ring-slate-500';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${base} ${styles}`}
    >
      {icon}
      <span className="hidden sm:inline">{children}</span>
    </button>
  );
}

// ─── Icons ──────────────────────────────────────────────────────────────────

function PlayAllIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
  );
}

function AddIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}
