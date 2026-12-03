import { useEffect, useRef, useCallback } from 'react';
import { MAX_RETRY_COUNT, RETRY_DELAY_MS, QUALITY_PREFERENCE } from '../constants';
import type { PlayerError, PlayerErrorCode } from '../types';

// Cast to satisfy @types/youtube SuggestedVideoQuality union
const QUALITY = QUALITY_PREFERENCE as YT.SuggestedVideoQuality;

declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

// ─── YouTube IFrame API Loader ─────────────────────────────────────────────

let apiLoadPromise: Promise<void> | null = null;

export function loadYouTubeApi(): Promise<void> {
  if (apiLoadPromise) return apiLoadPromise;

  apiLoadPromise = new Promise<void>((resolve, reject) => {
    if (typeof window.YT !== 'undefined' && window.YT.Player) {
      resolve();
      return;
    }

    const originalCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      originalCallback?.();
      resolve();
    };

    const existing = document.getElementById('yt-iframe-api') as HTMLScriptElement | null;
    const script = existing ?? document.createElement('script');

    const handleError = () => {
      apiLoadPromise = null;
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      reject(new Error('Failed to load YouTube IFrame API.'));
    };

    script.addEventListener('error', handleError, { once: true });

    if (!existing) {
      script.id = 'yt-iframe-api';
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

// Reset helper for unit tests
export function _resetYouTubeApiPromiseForTests(): void {
  apiLoadPromise = null;
}

// ─── Error Code Mapping ────────────────────────────────────────────────────

function mapYtError(code: number): PlayerError {
  const codeMap: Record<number, { errorCode: PlayerErrorCode; message: string }> = {
    2: { errorCode: 'unknown', message: 'Invalid video ID.' },
    5: { errorCode: 'unknown', message: 'HTML5 player error.' },
    100: { errorCode: 'deleted', message: 'This video is unavailable or deleted.' },
    101: { errorCode: 'embedding_disabled', message: 'The video owner has disabled embedding.' },
    150: { errorCode: 'embedding_disabled', message: 'The video owner has disabled embedding.' },
  };
  const mapped = codeMap[code];
  return {
    code: mapped?.errorCode ?? 'unknown',
    message: mapped?.message ?? `Playback error (code ${code}).`,
    ytErrorCode: code,
  };
}

// ─── Hook Interface ────────────────────────────────────────────────────────

export interface UseYouTubePlayerOptions {
  videoId: string;
  containerId: string;
  onReady?: () => void;
  onTitleAvailable?: (title: string) => void;
  onError?: (err: PlayerError) => void;
  onStateChange?: (state: number) => void;
  onRetry?: (count: number) => void;
  onMaxRetriesReached?: () => void;
}

export interface UseYouTubePlayerReturn {
  play: () => void;
  pause: () => void;
  mute: () => void;
  unmute: () => void;
  isMuted: () => boolean;
  reload: () => void;
  requestFullscreen: () => void;
}

export function useYouTubePlayer(
  options: UseYouTubePlayerOptions
): UseYouTubePlayerReturn {
  const {
    videoId,
    containerId,
    onReady,
    onTitleAvailable,
    onError,
    onStateChange,
    onRetry,
    onMaxRetriesReached,
  } = options;

  const playerRef = useRef<YT.Player | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const lastVideoIdRef = useRef(videoId);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const scheduleRetry = useCallback(() => {
    clearRetryTimer();
    if (retryCountRef.current >= MAX_RETRY_COUNT) {
      onMaxRetriesReached?.();
      return;
    }
    retryCountRef.current += 1;
    onRetry?.(retryCountRef.current);
    retryTimerRef.current = setTimeout(() => {
      if (!mountedRef.current) return;
      playerRef.current?.loadVideoById(lastVideoIdRef.current);
    }, RETRY_DELAY_MS);
  }, [clearRetryTimer, onRetry, onMaxRetriesReached]);

  const initPlayer = useCallback(() => {
    loadYouTubeApi()
      .then(() => {
        if (!mountedRef.current) return;

        const container = document.getElementById(containerId);
        if (!container) return;

        // Destroy existing player cleanly
        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            /* ignore */
          }
          playerRef.current = null;
        }

        playerRef.current = new window.YT.Player(containerId, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          playerVars: {
            autoplay: 1,
            mute: 1,
            loop: 1,
            playlist: videoId,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            enablejsapi: 1,
            vq: QUALITY_PREFERENCE,
          } as YT.PlayerVars,
          events: {
            onReady: (event) => {
              if (!mountedRef.current) return;
              retryCountRef.current = 0;
              try {
                event.target.setPlaybackQuality(QUALITY);
                event.target.playVideo();
              } catch {
                /* browser may block autoplay */
              }

              // Attempt to get title via getVideoData (available after ready)
              try {
                const data = (
                  event.target as unknown as { getVideoData: () => { title?: string } }
                ).getVideoData();
                if (data?.title) onTitleAvailable?.(data.title);
              } catch {
                /* not available */
              }

              onReady?.();
            },
            onStateChange: (event) => {
              if (!mountedRef.current) return;
              onStateChange?.(event.data);

              // Re-request quality after buffering starts
              if (event.data === window.YT.PlayerState.BUFFERING) {
                try {
                  event.target.setPlaybackQuality(QUALITY);
                } catch {
                  /* ignore */
                }
              }
            },
            onError: (event) => {
              if (!mountedRef.current) return;
              const err = mapYtError(event.data);
              // Only retry transient errors
              const retryable = event.data === 5 || event.data === 2;
              if (retryable) {
                scheduleRetry();
              } else {
                onError?.(err);
              }
            },
          },
        });
      })
      .catch(() => {
        if (!mountedRef.current) return;
        onError?.({
          code: 'unknown',
          message: 'Failed to load YouTube Player API. Check your connection and retry.',
        });
      });
  }, [containerId, videoId, onReady, onTitleAvailable, onError, onStateChange, scheduleRetry]);

  // Initialize on mount
  useEffect(() => {
    mountedRef.current = true;
    lastVideoIdRef.current = videoId;
    initPlayer();

    return () => {
      mountedRef.current = false;
      clearRetryTimer();
      try {
        playerRef.current?.destroy();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerId]); // Only re-init when the container changes (tile mount/unmount)

  // Listen for global Start All / Stop All events dispatched by GlobalControls
  useEffect(() => {
    const handleStartAll = () => {
      try {
        playerRef.current?.playVideo();
      } catch {
        /* ignore */
      }
    };
    const handleStopAll = () => {
      try {
        playerRef.current?.pauseVideo();
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('sv:player:start-all', handleStartAll);
    window.addEventListener('sv:player:stop-all', handleStopAll);
    return () => {
      window.removeEventListener('sv:player:start-all', handleStartAll);
      window.removeEventListener('sv:player:stop-all', handleStopAll);
    };
  }, []);

  // Handle videoId changes without full re-init
  useEffect(() => {
    if (videoId !== lastVideoIdRef.current) {
      lastVideoIdRef.current = videoId;
      retryCountRef.current = 0;
      clearRetryTimer();
      try {
        playerRef.current?.loadVideoById(videoId);
        playerRef.current?.setPlaybackQuality(QUALITY);
      } catch {
        /* player not ready */
      }
    }
  }, [videoId, clearRetryTimer]);

  return {
    play: () => {
      try {
        playerRef.current?.playVideo();
      } catch {
        /* ignore */
      }
    },
    pause: () => {
      try {
        playerRef.current?.pauseVideo();
      } catch {
        /* ignore */
      }
    },
    mute: () => {
      try {
        playerRef.current?.mute();
      } catch {
        /* ignore */
      }
    },
    unmute: () => {
      try {
        playerRef.current?.unMute();
      } catch {
        /* ignore */
      }
    },
    isMuted: () => {
      try {
        return playerRef.current?.isMuted() ?? true;
      } catch {
        return true;
      }
    },
    reload: () => {
      retryCountRef.current = 0;
      clearRetryTimer();
      initPlayer();
    },
    requestFullscreen: () => {
      try {
        const iframe = document.querySelector<HTMLIFrameElement>(`#${containerId} iframe`);
        iframe?.requestFullscreen?.();
      } catch {
        /* ignore */
      }
    },
  };
}
