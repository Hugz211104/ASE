import { describe, expect, it } from 'vitest';
import {
  SCENIC_PLAYABLE_COLS,
  SCENIC_PLAYABLE_LIST,
  SCENIC_PLAYABLE_ROWS,
  SCENIC_PORTAL_EAST,
  SCENIC_PORTAL_WEST,
  buildScenicPlayableWorldMap,
  isScenicPlayableFloor,
} from './ScenicPlayableMaps';

describe('ScenicPlayableMaps (AS-ART-007 playable overworld chain)', () => {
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

  it('builds walkable 40x25 overworld maps matching 1280x800 dioramas with open portal tiles', () => {
    for (const meta of SCENIC_PLAYABLE_LIST) {
      expect(isScenicPlayableFloor(meta.floor)).toBe(true);
      const map = buildScenicPlayableWorldMap(meta.floor);
      expect(map.cols).toBe(SCENIC_PLAYABLE_COLS);
      expect(map.rows).toBe(SCENIC_PLAYABLE_ROWS);
      expect(map.solidGrid[SCENIC_PORTAL_WEST.y][SCENIC_PORTAL_WEST.x]).toBe(false);
      expect(map.solidGrid[SCENIC_PORTAL_EAST.y][SCENIC_PORTAL_EAST.x]).toBe(false);
      expect(map.solidGrid[0][0]).toBe(true);
      expect(map.camps.length).toBe(0);
    }
  });
});
