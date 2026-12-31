import { describe, expect, it } from 'vitest';
import { resolveEventSpawnTile } from './events/WorldEventSpawnLogic';

describe('WorldEventEncounterManager', () => {
  it('picks the matching eliteCampId location when present', () => {
    const map = {
      cols: 64,
      rows: 64,
      camps: [
        { id: 'camp_sw', tx: 14, ty: 44, members: [] },
        { id: 'camp_elite', tx: 32, ty: 18, members: [] },
      ],
    };
    expect(resolveEventSpawnTile(map, 'camp_elite')).toEqual({ tx: 32, ty: 18 });
  });

  it('falls back to last camp or map center when camp id is missing', () => {
    const withCamps = {
      cols: 64,
      rows: 64,
      camps: [{ id: 'camp_a', tx: 22, ty: 26, members: [] }],
    };
    expect(resolveEventSpawnTile(withCamps, 'camp_missing')).toEqual({ tx: 22, ty: 26 });
    expect(resolveEventSpawnTile({ cols: 60, rows: 40, camps: [] }, 'camp_missing')).toEqual({ tx: 30, ty: 20 });
  });
});
