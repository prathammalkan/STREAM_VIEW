import { create } from 'zustand';
import type {
  VideoEntry,
  PlayerState,
  PlayerError,
  AppView,
  Toast,
  ToastType,
  SavedSession,
} from '../types';
import { generateId } from '../utils/youtube';
import { MAX_TILES } from '../constants';

// ─── State Shape ───────────────────────────────────────────────────────────

interface AppState {
  // View
  view: AppView;

  // URL Input
  rawInput: string;

  // Active video tiles
  videos: VideoEntry[];

  // Per-tile player state (keyed by VideoEntry.id)
  playerStates: Record<string, PlayerState>;

  // Saved sessions (shared across Dashboard & GlobalControls)
  sessions: SavedSession[];
  sessionsLoading: boolean;
  sessionsError: string | null;

  // Current session
  currentSessionId: string | null;
  currentSessionName: string | null;

  // Toast notifications
  toasts: Toast[];

  // ─── Actions ─────────────────────────────────────────────────────────────

  setView: (view: AppView) => void;
  setRawInput: (input: string) => void;

  // Videos
  setVideos: (videos: VideoEntry[]) => void;
  addVideo: (video: VideoEntry) => void;
  removeVideo: (id: string) => void;
  replaceVideo: (id: string, newVideo: VideoEntry) => void;
  clearVideos: () => void;

  // Player state (per tile)
  setPlayerState: (id: string, state: Partial<PlayerState>) => void;
  setPlayerError: (id: string, error: PlayerError | null) => void;
  setPlayerStatus: (id: string, status: PlayerState['status']) => void;
  setTitle: (id: string, title: string) => void;
  incrementRetry: (id: string) => void;
  resetRetry: (id: string) => void;

  // Sessions
  setSessions: (sessions: SavedSession[]) => void;
  setSessionsLoading: (loading: boolean) => void;
  setSessionsError: (error: string | null) => void;
  setCurrentSession: (id: string | null, name: string | null) => void;
  clearCurrentSession: () => void;

  // Toasts
  addToast: (type: ToastType, message: string, duration?: number) => void;
  removeToast: (id: string) => void;
}

// ─── Default Player State ──────────────────────────────────────────────────

function defaultPlayerState(): PlayerState {
  return {
    status: 'idle',
    muted: true,
    error: null,
    retryCount: 0,
  };
}

// ─── Store ─────────────────────────────────────────────────────────────────

export const useAppStore = create<AppState>((set, get) => ({
  view: 'dashboard',
  rawInput: '',
  videos: [],
  playerStates: {},
  sessions: [],
  sessionsLoading: false,
  sessionsError: null,
  currentSessionId: null,
  currentSessionName: null,
  toasts: [],

  setView: (view) => set({ view }),
  setRawInput: (rawInput) => set({ rawInput }),

  setVideos: (videos) => {
    const capped = videos.slice(0, MAX_TILES);
    const states: Record<string, PlayerState> = {};
    const existing = get().playerStates;
    capped.forEach((v) => {
      states[v.id] = existing[v.id] ?? defaultPlayerState();
    });
    set({ videos: capped, playerStates: states });
  },

  addVideo: (video) => {
    const { videos, playerStates } = get();
    if (videos.length >= MAX_TILES) return;
    set({
      videos: [...videos, video],
      playerStates: { ...playerStates, [video.id]: defaultPlayerState() },
    });
  },

  removeVideo: (id) => {
    const { videos, playerStates } = get();
    const updated = videos.filter((v) => v.id !== id);
    const updatedStates = { ...playerStates };
    delete updatedStates[id];
    set({ videos: updated, playerStates: updatedStates });
  },

  replaceVideo: (id, newVideo) => {
    const { videos, playerStates } = get();
    const updatedVideos = videos.map((v) => (v.id === id ? newVideo : v));
    const updatedStates = { ...playerStates };
    delete updatedStates[id];
    updatedStates[newVideo.id] = defaultPlayerState();
    set({ videos: updatedVideos, playerStates: updatedStates });
  },

  clearVideos: () => set({ videos: [], playerStates: {} }),

  setPlayerState: (id, state) =>
    set((prev) => ({
      playerStates: {
        ...prev.playerStates,
        [id]: { ...(prev.playerStates[id] ?? defaultPlayerState()), ...state },
      },
    })),

  setPlayerError: (id, error) =>
    set((prev) => ({
      playerStates: {
        ...prev.playerStates,
        [id]: {
          ...(prev.playerStates[id] ?? defaultPlayerState()),
          error,
          status: error ? 'error' : prev.playerStates[id]?.status ?? 'idle',
        },
      },
    })),

  setPlayerStatus: (id, status) =>
    set((prev) => ({
      playerStates: {
        ...prev.playerStates,
        [id]: { ...(prev.playerStates[id] ?? defaultPlayerState()), status },
      },
    })),

  setTitle: (id, title) =>
    set((prev) => ({
      videos: prev.videos.map((v) => (v.id === id ? { ...v, title } : v)),
    })),

  incrementRetry: (id) =>
    set((prev) => ({
      playerStates: {
        ...prev.playerStates,
        [id]: {
          ...(prev.playerStates[id] ?? defaultPlayerState()),
          retryCount: (prev.playerStates[id]?.retryCount ?? 0) + 1,
        },
      },
    })),

  resetRetry: (id) =>
    set((prev) => ({
      playerStates: {
        ...prev.playerStates,
        [id]: { ...(prev.playerStates[id] ?? defaultPlayerState()), retryCount: 0 },
      },
    })),

  setSessions: (sessions) => set({ sessions }),
  setSessionsLoading: (sessionsLoading) => set({ sessionsLoading }),
  setSessionsError: (sessionsError) => set({ sessionsError }),

  setCurrentSession: (id, name) =>
    set({ currentSessionId: id, currentSessionName: name }),

  clearCurrentSession: () =>
    set({ currentSessionId: null, currentSessionName: null }),

  addToast: (type, message, duration = 4000) => {
    const id = generateId();
    set((prev) => ({ toasts: [...prev.toasts, { id, type, message, duration }] }));
    if (duration > 0) {
      setTimeout(() => {
        set((prev) => ({ toasts: prev.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },

  removeToast: (id) =>
    set((prev) => ({ toasts: prev.toasts.filter((t) => t.id !== id) })),
}));
