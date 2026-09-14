export const MAX_TILES = 12;

export const YOUTUBE_URL_PATTERNS = [
  // https://www.youtube.com/watch?v=VIDEO_ID  (with any surrounding query params)
  /(?:youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/,
  // https://youtu.be/VIDEO_ID
  /(?:youtu\.be\/)([\w-]{11})/,
  // https://www.youtube.com/embed/VIDEO_ID
  /(?:youtube\.com\/embed\/)([\w-]{11})/,
  // https://www.youtube.com/shorts/VIDEO_ID
  /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  // https://www.youtube.com/live/VIDEO_ID   (livestream URLs, ?si= and other params ignored)
  /(?:youtube\.com\/live\/)([\w-]{11})/,
] as const;

export const YOUTUBE_VIDEO_ID_REGEX = /^[\w-]{11}$/;

export const MAX_RETRY_COUNT = 3;
export const RETRY_DELAY_MS = 5000;

export const IDB_DATABASE_NAME = 'stream-view';
export const IDB_DATABASE_VERSION = 1;
export const IDB_SESSIONS_STORE = 'sessions';

export const SESSION_STORAGE_AUTH_KEY = 'sv_auth_user';

export const QUALITY_PREFERENCE = 'tiny'; // lowest: tiny → small → medium → large → hd720 → hd1080

export const GRID_MIN_TILE_WIDTH_PX = {
  few: 320,    // 1–4 tiles
  many: 280,   // 5–12 tiles
} as const;
