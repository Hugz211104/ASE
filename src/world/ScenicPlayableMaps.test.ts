import { describe, expect, it } from 'vitest';
import {
  buildScenicPlayableWorldMap,
  getScenicPlayableMeta,
  isScenicPlayableFloor,
  SCENIC_PLAYABLE_COLS,
  SCENIC_PLAYABLE_LIST,
  SCENIC_PLAYABLE_ROWS,
} from './ScenicPlayableMaps';

describe('ScenicPlayableMaps', () => {
  it('exposes all 5 expanded 64x40 playable scenic regions on floors 11..15', () => {
    expect(SCENIC_PLAYABLE_COLS).toBe(64);
    expect(SCENIC_PLAYABLE_ROWS).toBe(40);
    expect(SCENIC_PLAYABLE_LIST).toHaveLength(5);
    for (const floor of [11, 12, 13, 14, 15]) {
      expect(isScenicPlayableFloor(floor)).toBe(true);
      const meta = getScenicPlayableMeta(floor)!;
      const map = buildScenicPlayableWorldMap(floor);
      expect(map.cols).toBe(64);
      expect(map.rows).toBe(40);
      expect(map.solidGrid[meta.westPortal.y][meta.westPortal.x]).toBe(false);
      expect(map.solidGrid[meta.eastPortal.y][meta.eastPortal.x]).toBe(false);
    }
  });

  it('blocks water & sky voids while keeping bridges walkable', () => {
    // Sakura Valley: river at (14, 22) is solid, Moon Bridge at (31, 21) is walkable
    const sakura = buildScenicPlayableWorldMap(11);
    expect(sakura.solidGrid[22][14]).toBe(true);
    expect(sakura.solidGrid[21][31]).toBe(false);

    // Luminara Grove: lagoon water at (32, 14) is solid, East Bridge at (44, 21) is walkable
    const lum = buildScenicPlayableWorldMap(14);
    expect(lum.solidGrid[14][32]).toBe(true);
    expect(lum.solidGrid[21][44]).toBe(false);

    // Aetherfall: sky void at (5, 5) is solid, West Skybridge at (15, 20) is walkable
    const aeth = buildScenicPlayableWorldMap(15);
    expect(aeth.solidGrid[5][5]).toBe(true);
    expect(aeth.solidGrid[20][15]).toBe(false);
  });
});
