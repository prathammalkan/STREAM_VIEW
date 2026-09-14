import { YOUTUBE_URL_PATTERNS, YOUTUBE_VIDEO_ID_REGEX, MAX_TILES } from '../constants';
import type { VideoEntry, ValidationResult, InvalidEntry, DuplicateGroup } from '../types';

// ─── Nano-id polyfill (no external dep needed for simple IDs) ──────────────
let _idCounter = 0;
export function generateId(): string {
  return `${Date.now().toString(36)}-${(++_idCounter).toString(36)}`;
}

// ─── Video ID Extraction ───────────────────────────────────────────────────

/**
 * Extracts an 11-character YouTube video ID from a URL string.
 * Returns null if no valid ID can be found.
 *
 * Supported formats:
 *   https://www.youtube.com/watch?v=VIDEO_ID         (standard watch)
 *   https://youtube.com/watch?v=VIDEO_ID             (no www)
 *   https://youtu.be/VIDEO_ID                        (short link)
 *   https://www.youtube.com/embed/VIDEO_ID           (embed)
 *   https://www.youtube.com/shorts/VIDEO_ID          (Shorts)
 *   https://www.youtube.com/live/VIDEO_ID            (livestream)
 *   https://youtube.com/live/VIDEO_ID                (no www)
 *
 * Query parameters (?si=, ?feature=share, ?t=, &list= etc.) are ignored —
 * the video ID is always extracted from the appropriate URL component only.
 */
export function extractVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  for (const pattern of YOUTUBE_URL_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match?.[1] && YOUTUBE_VIDEO_ID_REGEX.test(match[1])) {
      return match[1];
    }
  }

  return null;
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

function parseLine(raw: string): ParseLineResult {
  const trimmed = raw.trim();

  if (!trimmed) return { raw, videoId: null }; // blank line — silently skip

  // Must at minimum look like a URL or a plain video ID
  const looksLikeUrl =
    trimmed.startsWith('http://') || trimmed.startsWith('https://');
  const looksLikeId = YOUTUBE_VIDEO_ID_REGEX.test(trimmed);

  if (!looksLikeUrl && !looksLikeId) {
    return {
      raw,
      videoId: null,
      reason: `"${trimmed}" does not look like a YouTube URL or video ID.`,
    };
  }

  // Reject non-YouTube domains
  if (looksLikeUrl) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.replace(/^www\./, '');
      if (host !== 'youtube.com' && host !== 'youtu.be') {
        return {
          raw,
          videoId: null,
          reason: `"${trimmed}" is not a YouTube URL (got host: ${host}).`,
        };
      }
    } catch {
      return {
        raw,
        videoId: null,
        reason: `"${trimmed}" is not a valid URL.`,
      };
    }
  }

  const videoId = looksLikeId ? trimmed : extractVideoId(trimmed);

  if (!videoId) {
    return {
      raw,
      videoId: null,
      reason: `Could not extract a video ID from "${trimmed}". Check the URL format.`,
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
 * Returns the YouTube embed URL for a given video ID.
 */
export function getEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    enablejsapi: '1',
    mute: '1',
    loop: '1',
    playlist: videoId,
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
    vq: 'tiny',
  });
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

/**
 * Returns the YouTube watch URL for a given video ID.
 */
export function getWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
