import { describe, expect, it } from 'vitest';
import {
  SCENIC_PLAYABLE_COLS,
  SCENIC_PLAYABLE_LIST,
  SCENIC_PLAYABLE_ROWS,
  buildScenicPlayableWorldMap,
  isScenicPlayableFloor,
} from './ScenicPlayableMaps';

describe('ScenicPlayableMaps (pixel-accurate logic & collisions)', () => {
  it('links floors 11..15 sequentially from Havenfall west branch to Emerald Deepwood', () => {
    expect(SCENIC_PLAYABLE_LIST.length).toBe(5);
    expect(SCENIC_PLAYABLE_LIST[0].prev.zone).toBe('TOWN');
    expect(SCENIC_PLAYABLE_LIST[0].prev.floor).toBe(1);
    for (let i = 0; i < SCENIC_PLAYABLE_LIST.length - 1; i += 1) {
      expect(SCENIC_PLAYABLE_LIST[i].next.floor).toBe(SCENIC_PLAYABLE_LIST[i + 1].floor);
      expect(SCENIC_PLAYABLE_LIST[i + 1].prev.floor).toBe(SCENIC_PLAYABLE_LIST[i].floor);
    }
    expect(SCENIC_PLAYABLE_LIST[4].next.zone).toBe('FIELD');
    expect(SCENIC_PLAYABLE_LIST[4].next.floor).toBe(1);
  });

  it('keeps portals walkable on dry land and blocks water, sky voids, and buildings', () => {
    for (const meta of SCENIC_PLAYABLE_LIST) {
      expect(isScenicPlayableFloor(meta.floor)).toBe(true);
      const map = buildScenicPlayableWorldMap(meta.floor);
      expect(map.cols).toBe(SCENIC_PLAYABLE_COLS);
      expect(map.rows).toBe(SCENIC_PLAYABLE_ROWS);
      expect(map.solidGrid[meta.westPortal.y][meta.westPortal.x]).toBe(false);
      expect(map.solidGrid[meta.eastPortal.y][meta.eastPortal.x]).toBe(false);
      expect(map.solidGrid[0][0]).toBe(true);
      expect(map.camps.length).toBe(0);
    }

    // Sakura Valley: water off bridge is SOLID; Moon Bridge center is WALKABLE
    const sakura = buildScenicPlayableWorldMap(11);
    expect(sakura.solidGrid[14][8]).toBe(true);
    expect(sakura.solidGrid[14][20]).toBe(false);

    // Luminara Grove: lagoon water is SOLID; West & East arched bridges are WALKABLE
    const luminara = buildScenicPlayableWorldMap(14);
    expect(luminara.solidGrid[10][20]).toBe(true);
    expect(luminara.solidGrid[14][13]).toBe(false);
    expect(luminara.solidGrid[14][27]).toBe(false);

    // Aetherfall: empty blue sky outside islands is SOLID; West skybridge is WALKABLE
    const aether = buildScenicPlayableWorldMap(15);
    expect(aether.solidGrid[3][3]).toBe(true);
    expect(aether.solidGrid[14][9]).toBe(false);
  });
});
