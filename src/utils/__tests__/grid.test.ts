import { describe, it, expect } from 'vitest';
import { getGridTemplateColumns, getMinTileWidth, calculateColumns } from '../../utils/grid';

describe('getMinTileWidth', () => {
  it('returns 600px for a single tile', () => {
    expect(getMinTileWidth(1)).toBe(600);
  });

  it('returns 480px for 2 tiles', () => {
    expect(getMinTileWidth(2)).toBe(480);
  });

  it('returns 320px for 4 tiles', () => {
    expect(getMinTileWidth(4)).toBe(320);
  });

  it('returns 280px for 6 tiles', () => {
    expect(getMinTileWidth(6)).toBe(280);
  });

  it('returns 240px for 12 tiles', () => {
    expect(getMinTileWidth(12)).toBe(240);
  });
});

describe('getGridTemplateColumns', () => {
  it('returns 1fr for 0 tiles', () => {
    expect(getGridTemplateColumns(0)).toBe('1fr');
  });

  it('returns a valid CSS repeat() string for any tile count', () => {
    for (let i = 1; i <= 12; i++) {
      const result = getGridTemplateColumns(i);
      expect(result).toMatch(/^repeat\(auto-fill,/);
      expect(result).toMatch(/minmax\(/);
    }
  });
});

describe('calculateColumns', () => {
  it('returns 1 for a container narrower than the min tile width', () => {
    const cols = calculateColumns(300, 6);
    expect(cols).toBe(1);
  });

  it('returns at most the tile count', () => {
    const cols = calculateColumns(2000, 3);
    expect(cols).toBeLessThanOrEqual(3);
  });

  it('returns at least 1', () => {
    expect(calculateColumns(0, 0)).toBe(1);
    expect(calculateColumns(100, 1)).toBe(1);
  });

  it('calculates correct columns for a typical desktop layout', () => {
    // 1280px wide, 6 tiles, minWidth ~280px
    const cols = calculateColumns(1280, 6);
    expect(cols).toBeGreaterThan(1);
    expect(cols).toBeLessThanOrEqual(6);
  });
});
