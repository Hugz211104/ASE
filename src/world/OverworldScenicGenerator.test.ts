import { describe, expect, it } from 'vitest';
import { WorldTileKind } from '../config/constants';
import { generateScenicOverworldMap, getScenicPaletteForFloor } from './OverworldScenicGenerator';

describe('OverworldScenicGenerator (Chill Scenic Overworld)', () => {
  it('generates open, breezy meadows (>70% walkable, zero dungeon walls)', () => {
    const map = generateScenicOverworldMap(2, 'emerald_forest', 777);
    let walkable = 0;
    let walls = 0;
    const total = map.cols * map.rows;
    for (let r = 0; r < map.rows; r += 1) {
      for (let c = 0; c < map.cols; c += 1) {
        if (!map.solidGrid[r][c]) walkable += 1;
        if (map.tiles[r][c] === WorldTileKind.Wall) walls += 1;
      }
    }
    expect(map.mapId.startsWith('overworld_scenic_f2_')).toBe(true);
    expect(walls).toBe(0);
    expect(walkable / total).toBeGreaterThan(0.7);
    expect(map.camps.length).toBe(5);
  });

  it('provides distinct scenic palettes across overworld routes', () => {
    expect(getScenicPaletteForFloor(1).id).toBe('meadow_brook');
    expect(getScenicPaletteForFloor(2).id).toBe('whispering_glade');
    expect(getScenicPaletteForFloor(3).id).toBe('autumn_orchard');
    expect(getScenicPaletteForFloor(4).id).toBe('citadel_plains');
  });
});
