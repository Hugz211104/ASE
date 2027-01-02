import { describe, expect, it } from 'vitest';
import { WorldTileKind } from '../config/constants';
import {
  buildEnvPuzzleNodes,
  canOpenSealedCave,
  isMistPathOpen,
} from './EnvironmentalPuzzleModel';
import { generateScenicOverworldMap, isScenicRiverTile } from './OverworldScenicGenerator';

describe('EnvironmentalPuzzleModel ("Ở đó có gì nhỉ?")', () => {
  it('places broken_bridge ON actual river water and other landmarks on dry off-road grass', () => {
    const map = generateScenicOverworldMap(2, 'emerald_forest', 2027);
    const nodes = buildEnvPuzzleNodes(2, () => 0.01, map.solidGrid, map.tiles, map.mapId);
    const kinds = new Set(nodes.map((n) => n.kind));
    expect(kinds.has('ancient_tree_hive')).toBe(true);
    expect(kinds.has('broken_bridge')).toBe(true);
    expect(kinds.has('sealed_cave')).toBe(true);
    expect(kinds.has('rune_clue_ruin')).toBe(true);
    expect(kinds.has('mist_path')).toBe(true);

    for (const n of nodes) {
      if (n.kind === 'broken_bridge') {
        expect(isScenicRiverTile(n.tx, n.ty, 2)).toBe(true);
        expect(map.tiles[n.ty][n.tx]).not.toBe(WorldTileKind.Dirt);
        expect(map.tiles[n.ty][n.tx]).not.toBe(WorldTileKind.Stone);
      } else {
        expect(isScenicRiverTile(n.tx, n.ty, 2)).toBe(false);
        expect(map.tiles[n.ty][n.tx]).toBe(WorldTileKind.Grass);
      }
    }

    const deepwoodBridge = buildEnvPuzzleNodes(1, () => 0.01, undefined, undefined, 'emerald_deepwood_f1_6001').find(
      (n) => n.kind === 'broken_bridge',
    );
    expect(deepwoodBridge?.tx).toBe(50);
    expect(deepwoodBridge?.ty).toBe(41);
  });

  it('enforces sealed cave unlock conditions and mist path time windows', () => {
    const nodes = buildEnvPuzzleNodes(1, () => 0.01);
    const cave = nodes.find((n) => n.kind === 'sealed_cave')!;
    expect(canOpenSealedCave(cave, 1, 0).ok).toBe(false);
    expect(canOpenSealedCave(cave, 3, 0).ok).toBe(true);
    expect(canOpenSealedCave(cave, 1, 1).ok).toBe(true);

    const mist = nodes.find((n) => n.kind === 'mist_path')!;
    expect(isMistPathOpen(mist, 'day')).toBe(false);
    expect(isMistPathOpen(mist, 'dawn')).toBe(true);
    expect(isMistPathOpen(mist, 'sunset')).toBe(true);
    expect(isMistPathOpen(mist, 'night')).toBe(true);
  });
});
