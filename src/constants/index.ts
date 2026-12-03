export const MAX_TILES = 12;

export const YOUTUBE_VIDEO_ID_REGEX = /^[\w-]{11}$/;

export const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
]);

export const MAX_RETRY_COUNT = 3;
export const RETRY_DELAY_MS = 5000;

export const IDB_DATABASE_NAME = 'stream-view';
export const IDB_DATABASE_VERSION = 1;
export const IDB_SESSIONS_STORE = 'sessions';

export const SESSION_STORAGE_AUTH_KEY = 'sv_auth_user';
export const LOCAL_GUEST_USER_ID = 'local-guest';

export const QUALITY_PREFERENCE = 'tiny'; // lowest: tiny → small → medium → large → hd720 → hd1080
