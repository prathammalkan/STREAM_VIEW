/**
 * Grid layout utility.
 *
 * Calculates the optimal CSS grid-template-columns value based on
 * the number of tiles and the container's available width.
 * Uses auto-fill with minmax — no hard-coded column counts.
 */

export interface GridConfig {
  templateColumns: string;
  minTileWidth: number;
}

/**
 * Returns the preferred minimum tile width (px) for a given tile count.
 * Fewer tiles → wider minimum → larger tiles.
 */
export function getMinTileWidth(tileCount: number): number {
  if (tileCount === 1) return 600;
  if (tileCount <= 2) return 480;
  if (tileCount <= 4) return 320;
  if (tileCount <= 6) return 280;
  return 240;
}

/**
 * Returns the CSS grid-template-columns string for the given tile count.
 */
export function getGridTemplateColumns(tileCount: number): string {
  if (tileCount === 0) return '1fr';
  const minWidth = getMinTileWidth(tileCount);
  return `repeat(auto-fill, minmax(min(${minWidth}px, 100%), 1fr))`;
}

/**
 * Returns the optimal number of columns for a given container width and tile count.
 * Useful for testing and SSR scenarios.
 */
export function calculateColumns(
  containerWidth: number,
  tileCount: number,
  gap = 16
): number {
  if (tileCount === 0 || containerWidth === 0) return 1;
  const minWidth = getMinTileWidth(tileCount);
  const cols = Math.floor((containerWidth + gap) / (minWidth + gap));
  return Math.max(1, Math.min(cols, tileCount));
}
