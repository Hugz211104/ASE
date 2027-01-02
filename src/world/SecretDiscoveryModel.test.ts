import { describe, expect, it } from 'vitest';
import { WorldTileKind } from '../config/constants';
import { generateScenicOverworldMap, isScenicRiverTile } from './OverworldScenicGenerator';
import { buildFloorSecretNodes, isTimeSanctuaryOpen } from './SecretDiscoveryModel';

function makeSeededRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('SecretDiscoveryModel (Randomized Presence & Locations)', () => {
  it('randomly includes or omits secrets and places them on dry non-overlapping tiles', () => {
    const run1 = buildFloorSecretNodes(1, makeSeededRng(101));
    const run2 = buildFloorSecretNodes(1, makeSeededRng(202));

    // Verify all spawned nodes are off-river and spaced cleanly
    for (const run of [run1, run2]) {
      for (let i = 0; i < run.length; i += 1) {
        expect(isScenicRiverTile(run[i].tx, run[i].ty, 1)).toBe(false);
        for (let j = i + 1; j < run.length; j += 1) {
          expect(Math.hypot(run[i].tx - run[j].tx, run[i].ty - run[j].ty)).toBeGreaterThanOrEqual(4);
        }
      }
    }

    // With rng returning 0.99, optional secrets are omitted (random có hoặc không!)
    const sparse = buildFloorSecretNodes(1, () => 0.99);
    expect(sparse.length).toBe(0);

    // With rng returning 0.01, all secret types spawn and Ancient Map lists real coords
    const full = buildFloorSecretNodes(1, () => 0.01);
    const mapNode = full.find((n) => n.kind === 'ancient_map')!;
    const treasure = full.find((n) => n.kind === 'hidden_treasure')!;
    expect(mapNode).toBeDefined();
    expect(mapNode.hintVi).toContain(`(${treasure.tx},${treasure.ty})`);
  });

  it('locks time-limited sanctuaries strictly to their active DayPhase windows', () => {
    const nightSite = buildFloorSecretNodes(1, () => 0.01).find((n) => n.kind === 'time_sanctuary')!;
    expect(isTimeSanctuaryOpen(nightSite, 'night')).toBe(true);
    expect(isTimeSanctuaryOpen(nightSite, 'day')).toBe(false);

    const duskSite = buildFloorSecretNodes(2, () => 0.01).find((n) => n.kind === 'time_sanctuary')!;
    expect(isTimeSanctuaryOpen(duskSite, 'dawn')).toBe(true);
    expect(isTimeSanctuaryOpen(duskSite, 'sunset')).toBe(true);
    expect(isTimeSanctuaryOpen(duskSite, 'night')).toBe(false);
  });

  it('tucks hidden treasures off roads/plazas and beside tree cover on scenic maps', () => {
    const map = generateScenicOverworldMap(2, 'emerald_forest', 2027);
    const nodes = buildFloorSecretNodes(2, makeSeededRng(77), map.solidGrid, map.tiles, map.mapId);
    for (const n of nodes) {
      expect(map.tiles[n.ty][n.tx]).toBe(WorldTileKind.Grass);
      expect(isScenicRiverTile(n.tx, n.ty, 2)).toBe(false);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const k = map.tiles[n.ty + dy]?.[n.tx + dx];
          expect(k).not.toBe(WorldTileKind.Dirt);
          expect(k).not.toBe(WorldTileKind.Stone);
        }
      }
      if (n.kind === 'hidden_treasure') {
        let nearTree = false;
        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            if (map.tiles[n.ty + dy]?.[n.tx + dx] === WorldTileKind.Tree) nearTree = true;
          }
        }
        expect(nearTree).toBe(true);
      }
    }
  });
});
