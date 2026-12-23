import { describe, it, expect } from 'vitest';
import {
  extractVideoId,
  parseLine,
  parseAndValidateUrls,
  removeDuplicates,
  enforceMaxTiles,
  isValidVideoId,
} from '../../utils/youtube';
import { MAX_TILES } from '../../constants';

// Real-world video ID used in user bug report
const LIVE_ID = 'U00VdUjyWSI';

describe('extractVideoId', () => {
  // ── Standard formats ──────────────────────────────────────────────────────

  it('extracts ID from standard watch URL', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('extracts ID from watch URL without www', () => {
    expect(extractVideoId('https://youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('extracts ID from youtu.be short URL', () => {
    expect(extractVideoId('https://youtu.be/xvFZjo5PgG0')).toBe('xvFZjo5PgG0');
  });

  it('extracts ID from embed URL', () => {
    expect(extractVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('extracts ID from shorts URL', () => {
    expect(extractVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  // ── Live / Livestream URLs ─────────────────────────────────────────────────

  it('extracts ID from /live/ URL (no query params)', () => {
    expect(extractVideoId(`https://www.youtube.com/live/${LIVE_ID}`)).toBe(LIVE_ID);
  });

  it('extracts ID from /live/ URL with ?si= parameter', () => {
    expect(extractVideoId(`https://www.youtube.com/live/${LIVE_ID}?si=foo`)).toBe(LIVE_ID);
  });

  it('extracts ID from /live/ URL with multiple query parameters', () => {
    expect(
      extractVideoId(`https://www.youtube.com/live/${LIVE_ID}?si=abc&feature=share&t=42`)
    ).toBe(LIVE_ID);
  });

  it('extracts ID from /live/ URL without www', () => {
    expect(extractVideoId(`https://youtube.com/live/${LIVE_ID}?si=bar`)).toBe(LIVE_ID);
  });

  // ── Query parameters must not corrupt watch-URL extraction ─────────────────

  it('extracts ID from watch URL with extra parameters', () => {
    expect(
      extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s&list=PLtest')
    ).toBe('dQw4w9WgXcQ');
  });

  it('extracts ID from watch URL where v= is not the first param', () => {
    expect(
      extractVideoId('https://www.youtube.com/watch?list=PLtest&v=dQw4w9WgXcQ&t=30s')
    ).toBe('dQw4w9WgXcQ');
  });

  // ── Rejection cases ────────────────────────────────────────────────────────

  it('returns null for non-YouTube URL', () => {
    expect(extractVideoId('https://vimeo.com/123456')).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(extractVideoId('')).toBeNull();
  });

  it('returns null for malformed / non-URL string', () => {
    expect(extractVideoId('not a url at all')).toBeNull();
  });

  it('returns null for YouTube URL without video ID', () => {
    expect(extractVideoId('https://www.youtube.com/channel/UCtest')).toBeNull();
  });

  it('returns null for /live/ URL with no ID after the path', () => {
    expect(extractVideoId('https://www.youtube.com/live/')).toBeNull();
  });

  it('returns null for /live/ URL with an ID that is too short', () => {
    expect(extractVideoId('https://www.youtube.com/live/short')).toBeNull();
  });

  it('returns null for /live/ URL with an ID containing invalid characters', () => {
    expect(extractVideoId('https://www.youtube.com/live/invalid.id!')).toBeNull();
  });

  it('supports m.youtube.com and youtube-nocookie.com hosts', () => {
    expect(extractVideoId('https://m.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractVideoId('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('rejects >11-char malformed video IDs instead of truncating', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ123')).toBeNull();
    expect(extractVideoId('https://www.youtube.com/live/dQw4w9WgXcQ123')).toBeNull();
    expect(extractVideoId('https://youtu.be/dQw4w9WgXcQ123')).toBeNull();
  });

  it('rejects nested YouTube URLs inside unrelated query parameters', () => {
    expect(
      extractVideoId('https://www.youtube.com/watch?next=https://youtu.be/dQw4w9WgXcQ')
    ).toBeNull();
  });

  it('rejects insecure http:// URLs', () => {
    expect(extractVideoId('http://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parseLine('http://www.youtube.com/watch?v=dQw4w9WgXcQ').videoId).toBeNull();
  });

  it('parseLine rejects non-YouTube domains even with embedded YouTube IDs', () => {
    const res = parseLine('https://evil.com/?youtu.be/dQw4w9WgXcQ');
    expect(res.videoId).toBeNull();
    expect(res.reason).toMatch(/not a YouTube URL/i);
  });
});

describe('isValidVideoId', () => {
  it('accepts valid 11-char alphanumeric IDs', () => {
    expect(isValidVideoId('dQw4w9WgXcQ')).toBe(true);
    expect(isValidVideoId('xvFZjo5PgG0')).toBe(true);
    expect(isValidVideoId(LIVE_ID)).toBe(true);
  });

  it('rejects IDs that are too short', () => {
    expect(isValidVideoId('short')).toBe(false);
  });

  it('rejects IDs that are too long', () => {
    expect(isValidVideoId('toolongtobeavideoid')).toBe(false);
  });

  it('rejects IDs with invalid characters', () => {
    expect(isValidVideoId('invalid!@#$%^&')).toBe(false);
  });
});

describe('parseAndValidateUrls', () => {
  it('parses multiple valid URLs including a live URL', () => {
    const input = [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtu.be/xvFZjo5PgG0',
      `https://www.youtube.com/live/${LIVE_ID}?si=foo`,
    ].join('\n');
    const result = parseAndValidateUrls(input);
    expect(result.valid).toHaveLength(3);
    expect(result.invalid).toHaveLength(0);
    expect(result.valid[0].videoId).toBe('dQw4w9WgXcQ');
    expect(result.valid[1].videoId).toBe('xvFZjo5PgG0');
    expect(result.valid[2].videoId).toBe(LIVE_ID);
  });

  it('preserves the original raw URL on each valid entry', () => {
    const liveUrl = `https://www.youtube.com/live/${LIVE_ID}?si=foo`;
    const result = parseAndValidateUrls(liveUrl);
    expect(result.valid[0].url).toBe(`https://www.youtube.com/watch?v=${result.valid[0].videoId}`);
    expect(result.valid[0].videoId).toBe(LIVE_ID);
  });

  it('parses a shorts URL', () => {
    const result = parseAndValidateUrls('https://www.youtube.com/shorts/dQw4w9WgXcQ');
    expect(result.valid).toHaveLength(1);
    expect(result.valid[0].videoId).toBe('dQw4w9WgXcQ');
  });

  it('skips blank lines silently', () => {
    const input = '\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ\n\n';
    const result = parseAndValidateUrls(input);
    expect(result.valid).toHaveLength(1);
    expect(result.invalid).toHaveLength(0);
  });

  it('reports invalid URLs', () => {
    const input = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://vimeo.com/123';
    const result = parseAndValidateUrls(input);
    expect(result.valid).toHaveLength(1);
    expect(result.invalid).toHaveLength(1);
    expect(result.invalid[0].raw).toBe('https://vimeo.com/123');
  });

  it('reports a malformed YouTube URL as invalid', () => {
    const result = parseAndValidateUrls('https://www.youtube.com/live/?si=foo');
    expect(result.valid).toHaveLength(0);
    expect(result.invalid).toHaveLength(1);
  });

  // ── Duplicate detection uses extracted video ID, not raw URL ──────────────

  it('detects duplicates for two identical watch URLs', () => {
    const input =
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const result = parseAndValidateUrls(input);
    expect(result.duplicates).toHaveLength(1);
    expect(result.duplicates[0].videoId).toBe('dQw4w9WgXcQ');
    expect(result.duplicates[0].indices).toHaveLength(2);
  });

  it('detects duplicate between a /live/ URL and a watch URL for the same video ID', () => {
    const input = [
      `https://www.youtube.com/watch?v=${LIVE_ID}`,
      `https://www.youtube.com/live/${LIVE_ID}?si=foo`,
    ].join('\n');
    const result = parseAndValidateUrls(input);
    // Both parse to the same video ID — must be reported as a duplicate
    expect(result.valid).toHaveLength(2);
    expect(result.duplicates).toHaveLength(1);
    expect(result.duplicates[0].videoId).toBe(LIVE_ID);
  });

  it('detects duplicate between a /live/ URL and a youtu.be URL for the same video ID', () => {
    const input = [
      `https://youtu.be/${LIVE_ID}`,
      `https://www.youtube.com/live/${LIVE_ID}?si=bar`,
    ].join('\n');
    const result = parseAndValidateUrls(input);
    expect(result.duplicates).toHaveLength(1);
    expect(result.duplicates[0].videoId).toBe(LIVE_ID);
  });

  it('returns empty result for empty input', () => {
    const result = parseAndValidateUrls('');
    expect(result.valid).toHaveLength(0);
    expect(result.invalid).toHaveLength(0);
    expect(result.duplicates).toHaveLength(0);
  });

  it('rejects non-URL non-ID input', () => {
    const result = parseAndValidateUrls('just some random text\nanother random line');
    expect(result.valid).toHaveLength(0);
    expect(result.invalid).toHaveLength(2);
  });
});

describe('removeDuplicates', () => {
  it('removes duplicate video IDs keeping first occurrence', () => {
    const result = parseAndValidateUrls(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://youtu.be/xvFZjo5PgG0'
    );
    const deduped = removeDuplicates(result.valid);
    expect(deduped).toHaveLength(2);
    expect(deduped[0].videoId).toBe('dQw4w9WgXcQ');
    expect(deduped[1].videoId).toBe('xvFZjo5PgG0');
  });

  it('deduplicates a /live/ URL and a watch URL pointing to the same video', () => {
    const result = parseAndValidateUrls(
      `https://www.youtube.com/watch?v=${LIVE_ID}\nhttps://www.youtube.com/live/${LIVE_ID}?si=foo`
    );
    const deduped = removeDuplicates(result.valid);
    expect(deduped).toHaveLength(1);
    expect(deduped[0].videoId).toBe(LIVE_ID);
  });
});

describe('enforceMaxTiles', () => {
  it(`allows up to ${MAX_TILES} tiles`, () => {
    const urls = Array.from(
      { length: MAX_TILES },
      (_, i) => `https://www.youtube.com/watch?v=${`abcdefghij${i}`.slice(0, 11)}`
    ).join('\n');
    const result = parseAndValidateUrls(urls);
    const { entries, trimmed } = enforceMaxTiles(result.valid);
    expect(entries.length).toBeLessThanOrEqual(MAX_TILES);
    expect(trimmed).toBe(0);
  });

  it(`trims entries beyond ${MAX_TILES}`, () => {
    const entries = Array.from({ length: MAX_TILES + 3 }, (_, i) => ({
      id: `id-${i}`,
      videoId: `abcdefghij${i}`.slice(0, 11),
      url: `https://www.youtube.com/watch?v=abcdefghij${i}`,
      title: null,
      addedAt: Date.now(),
    }));
    const { entries: result, trimmed } = enforceMaxTiles(entries);
    expect(result).toHaveLength(MAX_TILES);
    expect(trimmed).toBe(3);
  });

  it('max limit is still 12', () => {
    expect(MAX_TILES).toBe(12);
  });
});
