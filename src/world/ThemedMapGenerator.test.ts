import { describe, expect, it } from 'vitest';
import { THEMED_MAPS } from '../config/themedMapsConfig';
import { generateThemedMap, ThemedTileKind } from './ThemedMapGenerator';

describe('ThemedMapGenerator (6 distinct themed maps)', () => {
  it('defines 6 unique map IDs, layouts, and distinct primary VFX themes', () => {
    expect(THEMED_MAPS.length).toBe(6);
    expect(new Set(THEMED_MAPS.map((m) => m.id)).size).toBe(6);
    expect(new Set(THEMED_MAPS.map((m) => m.layout)).size).toBe(6);
    expect(new Set(THEMED_MAPS.map((m) => m.primaryVfx)).size).toBe(6);
    expect(new Set(THEMED_MAPS.map((m) => m.palette.groundBase)).size).toBe(6);
  });

  it('generates valid dimensions, walkable spawn, and solid perimeter/abyss for every map', () => {
    for (const spec of THEMED_MAPS) {
      const map = generateThemedMap(spec);
      expect(map.tiles.length).toBe(spec.rows);
      expect(map.tiles[0].length).toBe(spec.cols);
      expect(map.solidGrid[map.spawn.ty][map.spawn.tx]).toBe(false);
      expect(map.tiles[map.spawn.ty][map.spawn.tx]).toBe(ThemedTileKind.Path);
      expect(map.solidGrid[0][0]).toBe(true);
      expect(map.solidGrid[spec.rows - 1][spec.cols - 1]).toBe(true);
    }
  });
});
