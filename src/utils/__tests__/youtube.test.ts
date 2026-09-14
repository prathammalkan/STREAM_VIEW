import { describe, it, expect } from 'vitest';
import {
  extractVideoId,
  parseAndValidateUrls,
  removeDuplicates,
  enforceMaxTiles,
  isValidVideoId,
} from '../../utils/youtube';
import { MAX_TILES } from '../../constants';

describe('extractVideoId', () => {
  it('extracts ID from standard watch URL', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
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

  it('extracts ID from URL with extra parameters', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s&list=PLtest')).toBe('dQw4w9WgXcQ');
  });

  it('returns null for non-YouTube URL', () => {
    expect(extractVideoId('https://vimeo.com/123456')).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(extractVideoId('')).toBeNull();
  });

  it('returns null for malformed URL', () => {
    expect(extractVideoId('not a url at all')).toBeNull();
  });

  it('returns null for YouTube URL without video ID', () => {
    expect(extractVideoId('https://www.youtube.com/channel/UCtest')).toBeNull();
  });
});

describe('isValidVideoId', () => {
  it('accepts valid 11-char alphanumeric IDs', () => {
    expect(isValidVideoId('dQw4w9WgXcQ')).toBe(true);
    expect(isValidVideoId('xvFZjo5PgG0')).toBe(true);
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
  it('parses multiple valid URLs', () => {
    const input = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://youtu.be/xvFZjo5PgG0';
    const result = parseAndValidateUrls(input);
    expect(result.valid).toHaveLength(2);
    expect(result.invalid).toHaveLength(0);
    expect(result.valid[0].videoId).toBe('dQw4w9WgXcQ');
    expect(result.valid[1].videoId).toBe('xvFZjo5PgG0');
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

  it('detects duplicates', () => {
    const input = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const result = parseAndValidateUrls(input);
    expect(result.valid).toHaveLength(2);
    expect(result.duplicates).toHaveLength(1);
    expect(result.duplicates[0].videoId).toBe('dQw4w9WgXcQ');
    expect(result.duplicates[0].indices).toHaveLength(2);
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
});

describe('enforceMaxTiles', () => {
  it(`allows up to ${MAX_TILES} tiles`, () => {
    const urls = Array.from({ length: MAX_TILES }, (_, i) =>
      `https://www.youtube.com/watch?v=${`abcdefghij${i}`.slice(0, 11)}`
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
});
