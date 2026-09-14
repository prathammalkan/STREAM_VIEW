// ─── Video / Player Types ──────────────────────────────────────────────────

export interface VideoEntry {
  id: string;           // unique instance ID (nanoid)
  videoId: string;      // YouTube video ID
  url: string;          // original URL
  title: string | null;
  addedAt: number;      // timestamp
}

export type PlayerStatus =
  | 'idle'
  | 'loading'
  | 'buffering'
  | 'playing'
  | 'paused'
  | 'ended'
  | 'error';

export interface PlayerState {
  status: PlayerStatus;
  muted: boolean;
  error: PlayerError | null;
  retryCount: number;
  qualityLabel: string | null;
}

export type PlayerErrorCode =
  | 'private'
  | 'deleted'
  | 'embedding_disabled'
  | 'region_restricted'
  | 'unknown';

export interface PlayerError {
  code: PlayerErrorCode;
  message: string;
  ytErrorCode?: number;
}

// ─── Auth Types ────────────────────────────────────────────────────────────

export interface AuthUser {
  sub: string;           // Google user ID (stable identifier)
  name: string;
  email: string;
  picture: string;
  given_name: string;
}

// ─── Session Types ─────────────────────────────────────────────────────────

export interface SavedSession {
  id: string;            // nanoid
  name: string;
  userId: string;        // AuthUser.sub
  videoIds: string[];    // YouTube video IDs in order
  urls: string[];        // original URLs in order
  createdAt: number;
  updatedAt: number;
}

// ─── Validation Types ──────────────────────────────────────────────────────

export interface ValidationResult {
  valid: VideoEntry[];
  invalid: InvalidEntry[];
  duplicates: DuplicateGroup[];
}

export interface InvalidEntry {
  raw: string;
  reason: string;
}

export interface DuplicateGroup {
  videoId: string;
  indices: number[];
}

// ─── UI State ──────────────────────────────────────────────────────────────

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

export type AppView = 'dashboard' | 'grid';
