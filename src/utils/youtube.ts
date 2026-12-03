import {
  ALLOWED_YOUTUBE_HOSTS,
  MAX_TILES,
  YOUTUBE_VIDEO_ID_REGEX,
} from '../constants';
import type { VideoEntry, ValidationResult, InvalidEntry, DuplicateGroup } from '../types';

// ─── Unique ID Generation ──────────────────────────────────────────────────

let _idCounter = 0;

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${(++_idCounter).toString(36)}`;
}

// ─── Video ID Extraction ───────────────────────────────────────────────────

const YOUTU_BE_PATH_REGEX = /^\/([\w-]{11})\/?$/;
const YOUTUBE_SUBPATH_REGEX = /^\/(?:embed|shorts|live)\/([\w-]{11})\/?$/;

/**
 * Strictly extracts an 11-character YouTube video ID from an HTTPS URL string.
 * Rejects non-YouTube hosts, HTTP/non-HTTPS protocols, >11-char IDs, and
 * embedded URLs inside unrelated query parameters.
 */
export function extractVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  if (host === 'youtu.be') {
    const match = parsed.pathname.match(YOUTU_BE_PATH_REGEX);
    return match?.[1] && isValidVideoId(match[1]) ? match[1] : null;
  }

  if (parsed.pathname === '/watch' || parsed.pathname === '/watch/') {
    const vValues = parsed.searchParams.getAll('v');
    if (vValues.length !== 1) return null;
    const candidate = vValues[0];
    return isValidVideoId(candidate) ? candidate : null;
  }

  const pathMatch = parsed.pathname.match(YOUTUBE_SUBPATH_REGEX);
  return pathMatch?.[1] && isValidVideoId(pathMatch[1]) ? pathMatch[1] : null;
}

/**
 * Returns true if the given string is a valid 11-char YouTube video ID.
 */
export function isValidVideoId(id: string): boolean {
  return YOUTUBE_VIDEO_ID_REGEX.test(id);
}

// ─── URL Validation & Parsing ──────────────────────────────────────────────

export interface ParseLineResult {
  raw: string;
  videoId: string | null;
  reason?: string;
}

export function parseLine(raw: string): ParseLineResult {
  const trimmed = raw.trim();

  if (!trimmed) return { raw, videoId: null }; // blank line — silently skip

  // Allow raw 11-char video ID directly
  if (isValidVideoId(trimmed)) {
    return { raw, videoId: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      raw,
      videoId: null,
      reason: `"${trimmed}" does not look like a valid HTTPS YouTube URL or 11-character video ID.`,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      raw,
      videoId: null,
      reason: `"${trimmed}" must use https://.`,
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      raw,
      videoId: null,
      reason: `"${trimmed}" is not a YouTube URL (got host: ${host}).`,
    };
  }

  const videoId = extractVideoId(trimmed);
  if (!videoId) {
    return {
      raw,
      videoId: null,
      reason: `Could not extract a valid 11-character video ID from "${trimmed}". Check the URL format.`,
    };
  }

  return { raw, videoId };
}

// ─── Full Validation Pipeline ──────────────────────────────────────────────

/**
 * Parses a multiline string of YouTube URLs.
 * Returns valid entries, invalid entries, and duplicate groups.
 * Does NOT silently remove duplicates.
 */
export function parseAndValidateUrls(raw: string): ValidationResult {
  const lines = raw.split('\n');
  const valid: VideoEntry[] = [];
  const invalid: InvalidEntry[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue; // skip blank lines silently

    const result = parseLine(trimmed);

    if (result.videoId) {
      valid.push({
        id: generateId(),
        videoId: result.videoId,
        url: trimmed,
        title: null,
        addedAt: Date.now(),
      });
    } else if (result.reason) {
      invalid.push({ raw: trimmed, reason: result.reason });
    }
  }

  // Detect duplicates
  const seenIds = new Map<string, number[]>();
  valid.forEach((entry, idx) => {
    const existing = seenIds.get(entry.videoId) ?? [];
    seenIds.set(entry.videoId, [...existing, idx]);
  });

  const duplicates: DuplicateGroup[] = [];
  for (const [videoId, indices] of seenIds.entries()) {
    if (indices.length > 1) {
      duplicates.push({ videoId, indices });
    }
  }

  return { valid, invalid, duplicates };
}

/**
 * Removes all but the first occurrence of each duplicate video ID.
 */
export function removeDuplicates(entries: VideoEntry[]): VideoEntry[] {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.has(entry.videoId)) return false;
    seen.add(entry.videoId);
    return true;
  });
}

/**
 * Enforces the maximum tile count, returning the trimmed list.
 */
export function enforceMaxTiles(
  entries: VideoEntry[],
  max = MAX_TILES
): { entries: VideoEntry[]; trimmed: number } {
  if (entries.length <= max) return { entries, trimmed: 0 };
  return { entries: entries.slice(0, max), trimmed: entries.length - max };
}

/**
 * Returns the YouTube watch URL for a given video ID.
 */
export function getWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
