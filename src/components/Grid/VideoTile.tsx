import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useYouTubePlayer } from '../../hooks/useYouTubePlayer';
import { PlayerControls } from './PlayerControls';
import { ErrorState } from './ErrorState';
import { ReplaceVideoDialog } from './ReplaceVideoDialog';
import { getWatchUrl } from '../../utils/youtube';
import type { VideoEntry, PlayerError } from '../../types';

interface VideoTileProps {
  entry: VideoEntry;
}

export function VideoTile({ entry }: VideoTileProps) {
  const containerId = useId().replace(/:/g, '-');
  const playerContainerId = `yt-player-${containerId}`;

  const [showReplace, setShowReplace] = useState(false);
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);
  const manualPauseRef = useRef(false);

  const {
    playerState,
    setPlayerStatus,
    setPlayerError,
    setTitle,
    incrementRetry,
    removeVideo,
    replaceVideo,
    addToast,
  } = useAppStore((s) => ({
    playerState: s.playerStates[entry.id],
    setPlayerStatus: s.setPlayerStatus,
    setPlayerError: s.setPlayerError,
    setTitle: s.setTitle,
    incrementRetry: s.incrementRetry,
    removeVideo: s.removeVideo,
    replaceVideo: s.replaceVideo,
    addToast: s.addToast,
  }));

  const status = playerState?.status ?? 'loading';
  const error = playerState?.error ?? null;
  const retryCount = playerState?.retryCount ?? 0;
  const isMuted = playerState?.muted ?? true;

  // Listen for global Start All / Stop All so manualPauseRef stays accurate
  useEffect(() => {
    const handleStartAll = () => {
      manualPauseRef.current = false;
    };
    const handleStopAll = () => {
      manualPauseRef.current = true;
    };
    window.addEventListener('sv:player:start-all', handleStartAll);
    window.addEventListener('sv:player:stop-all', handleStopAll);
    return () => {
      window.removeEventListener('sv:player:start-all', handleStartAll);
      window.removeEventListener('sv:player:stop-all', handleStopAll);
    };
  }, []);

  // Reset playback-tracking when videoId changes
  useEffect(() => {
    setHasPlayedOnce(false);
    manualPauseRef.current = false;
  }, [entry.videoId]);

  const handleReady = useCallback(() => {
    setPlayerStatus(entry.id, 'playing');
  }, [entry.id, setPlayerStatus]);

  const handleTitleAvailable = useCallback(
    (title: string) => setTitle(entry.id, title),
    [entry.id, setTitle]
  );

  const handleError = useCallback(
    (err: PlayerError) => {
      setPlayerError(entry.id, err);
      setPlayerStatus(entry.id, 'error');
    },
    [entry.id, setPlayerError, setPlayerStatus]
  );

  const handleStateChange = useCallback(
    (state: number) => {
      // YT.PlayerState values: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
      if (state === 1) {
        setHasPlayedOnce(true);
        manualPauseRef.current = false;
      }
      const stateMap: Record<number, typeof status> = {
        [-1]: 'idle',
        [0]: 'ended',
        [1]: 'playing',
        [2]: 'paused',
        [3]: 'buffering',
        [5]: 'idle',
      };
      const mapped = stateMap[state];
      if (mapped) setPlayerStatus(entry.id, mapped);
    },
    [entry.id, setPlayerStatus]
  );

  const handleRetry = useCallback(
    (count: number) => {
      incrementRetry(entry.id);
      setPlayerStatus(entry.id, 'loading');
      if (count === 1) {
        addToast('info', `Retrying video… (attempt ${count})`);
      }
    },
    [entry.id, incrementRetry, setPlayerStatus, addToast]
  );

  const handleMaxRetries = useCallback(() => {
    setPlayerError(entry.id, {
      code: 'unknown',
      message: 'Maximum retry attempts reached.',
    });
    setPlayerStatus(entry.id, 'error');
  }, [entry.id, setPlayerError, setPlayerStatus]);

  const player = useYouTubePlayer({
    videoId: entry.videoId,
    containerId: playerContainerId,
    onReady: handleReady,
    onTitleAvailable: handleTitleAvailable,
    onError: handleError,
    onStateChange: handleStateChange,
    onRetry: handleRetry,
    onMaxRetriesReached: handleMaxRetries,
  });

  const handlePlay = useCallback(() => {
    manualPauseRef.current = false;
    player.play();
  }, [player]);

  const handlePause = useCallback(() => {
    manualPauseRef.current = true;
    player.pause();
  }, [player]);

  const handleReload = useCallback(() => {
    setHasPlayedOnce(false);
    manualPauseRef.current = false;
    const store = useAppStore.getState();
    store.resetRetry(entry.id);
    store.setPlayerError(entry.id, null);
    store.setPlayerStatus(entry.id, 'loading');
    player.reload();
  }, [entry.id, player]);

  const handleMute = useCallback(() => {
    player.mute();
    useAppStore.getState().setPlayerState(entry.id, { muted: true });
  }, [player, entry.id]);

  const handleUnmute = useCallback(() => {
    player.unmute();
    useAppStore.getState().setPlayerState(entry.id, { muted: false });
  }, [player, entry.id]);

  const handleReplace = useCallback(
    (newEntry: VideoEntry) => {
      replaceVideo(entry.id, newEntry);
      setShowReplace(false);
    },
    [entry.id, replaceVideo]
  );

  const showAutoplayNotice =
    status === 'paused' &&
    retryCount === 0 &&
    !hasPlayedOnce &&
    !manualPauseRef.current;

  return (
    <article
      className="relative flex flex-col bg-slate-900 border border-slate-800 rounded-xl overflow-hidden"
      aria-label={`Video tile: ${entry.title ?? entry.videoId}`}
    >
      {/* Player area */}
      <div className="relative w-full" style={{ paddingBottom: '56.25%' /* 16:9 */ }}>
        {/* YouTube embed container */}
        <div
          id={playerContainerId}
          className="absolute inset-0"
          aria-label={`YouTube player for video ${entry.videoId}`}
        />

        {/* Loading overlay */}
        {status === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 pointer-events-none">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Buffering overlay */}
        {status === 'buffering' && (
          <div className="absolute top-2 right-2 pointer-events-none">
            <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Error overlay — replaces the player visually */}
        {status === 'error' && error && (
          <div className="absolute inset-0 bg-slate-900 flex items-center justify-center">
            <ErrorState
              error={error}
              retryCount={retryCount}
              onRetry={handleReload}
              onReplace={() => setShowReplace(true)}
            />
          </div>
        )}

        {/* Autoplay blocked notice (never shown on manual pause / Stop All) */}
        {showAutoplayNotice && (
          <div className="absolute bottom-2 left-2 right-2 pointer-events-none">
            <div className="bg-slate-800/90 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 text-center">
              Click Play — browser requires user interaction before autoplay.
            </div>
          </div>
        )}
      </div>

      {/* Controls bar */}
      <PlayerControls
        status={status}
        isMuted={isMuted}
        videoTitle={entry.title}
        onPlay={handlePlay}
        onPause={handlePause}
        onMute={handleMute}
        onUnmute={handleUnmute}
        onReload={handleReload}
        onFullscreen={player.requestFullscreen}
        onOpenYouTube={() => window.open(getWatchUrl(entry.videoId), '_blank', 'noopener,noreferrer')}
        onRemove={() => removeVideo(entry.id)}
      />

      {/* Replace dialog */}
      {showReplace && (
        <ReplaceVideoDialog
          currentVideoId={entry.videoId}
          onReplace={handleReplace}
          onCancel={() => setShowReplace(false)}
        />
      )}
    </article>
  );
}
