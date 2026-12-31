import { describe, expect, it } from 'vitest';
import { WorldTileKind } from '../config/constants';
import { generateScenicOverworldMap, getScenicPaletteForFloor, isScenicRiverTile } from './OverworldScenicGenerator';

describe('OverworldScenicGenerator (Chill Scenic Overworld)', () => {
  it('generates open meadows with solid river water, traversable bridges, and dry POIs', () => {
    const map = generateScenicOverworldMap(4, 'emerald_forest', 777);
    let walkable = 0;
    let walls = 0;
    let stoneCount = 0;
    let bridgeTiles = 0;
    let solidWaterTiles = 0;
    const total = map.cols * map.rows;

    for (let r = 0; r < map.rows; r += 1) {
      for (let c = 0; c < map.cols; c += 1) {
        if (!map.solidGrid[r][c]) walkable += 1;
        if (map.tiles[r][c] === WorldTileKind.Wall) walls += 1;
        if (map.tiles[r][c] === WorldTileKind.Stone) stoneCount += 1;
        if (isScenicRiverTile(c, r, 4)) {
          if (map.tiles[r][c] === WorldTileKind.Dirt || map.tiles[r][c] === WorldTileKind.Stone) {
            expect(map.solidGrid[r][c]).toBe(false);
            bridgeTiles += 1;
          } else {
            expect(map.solidGrid[r][c]).toBe(true);
            solidWaterTiles += 1;
          }
        }
      }
    }

    expect(map.mapId.startsWith('overworld_scenic_f4_')).toBe(true);
    expect(walls).toBe(0);
    expect(stoneCount).toBeGreaterThanOrEqual(80);
    expect(bridgeTiles).toBeGreaterThan(0);
    expect(solidWaterTiles).toBeGreaterThan(50);
    expect(walkable / total).toBeGreaterThan(0.5);

    // Zero shrines, camps, ores, herbs, or chests may spawn on river water!
    for (const p of [...map.shrineSpots, ...map.oreSpots, ...map.herbSpots, ...map.chestSpots]) {
      expect(isScenicRiverTile(p.x, p.y, 4)).toBe(false);
      expect(map.solidGrid[p.y][p.x]).toBe(false);
    }
    for (const c of map.camps) {
      expect(isScenicRiverTile(c.tx, c.ty, 4)).toBe(false);
    }
  });

  it('provides distinct scenic palettes across overworld routes', () => {
    expect(getScenicPaletteForFloor(1).id).toBe('aether_crystal_valley');
    expect(getScenicPaletteForFloor(2).id).toBe('spirit_world_tree');
    expect(getScenicPaletteForFloor(3).id).toBe('sakura_sunlit_ruins');
    expect(getScenicPaletteForFloor(4).id).toBe('arcane_leyline_highlands');
  });
});
