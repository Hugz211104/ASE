import { describe, expect, it } from 'vitest';
import { WorldTileKind } from '../config/constants';
import { computeEdgeMask, tileHash } from './GroundEdgeMath';

describe('GroundEdgeBlender helpers', () => {
  it('tileHash is deterministic and bounded within [0, 1)', () => {
    const a = tileHash(12, 7, 101);
    const b = tileHash(12, 7, 101);
    const c = tileHash(13, 7, 101);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(1);
  });

  it('computeEdgeMask flags bordering grass tiles and safely handles out-of-bounds', () => {
    const map = {
      rows: 3,
      cols: 3,
      tiles: [
        [WorldTileKind.Grass, WorldTileKind.Grass, WorldTileKind.Dirt],
        [WorldTileKind.Dirt, WorldTileKind.Dirt, WorldTileKind.Stone],
        [WorldTileKind.Grass, WorldTileKind.Stone, WorldTileKind.Stone],
      ],
    };
    const isGrass = (k: WorldTileKind) => k === WorldTileKind.Grass;
    const center = computeEdgeMask(map, 1, 1, isGrass);
    expect(center.n).toBe(true);
    expect(center.s).toBe(false);
    expect(center.w).toBe(false);
    expect(center.e).toBe(false);
    expect(center.nw).toBe(true);
    expect(center.sw).toBe(true);

    const corner = computeEdgeMask(map, 0, 0, isGrass);
    expect(corner.n).toBe(false);
    expect(corner.w).toBe(false);
    expect(corner.e).toBe(true);
  });
});
