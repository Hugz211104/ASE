import { describe, expect, it } from 'vitest';
import {
  buildEnvPuzzleNodes,
  canOpenSealedCave,
  isMistPathOpen,
} from './EnvironmentalPuzzleModel';
import { isScenicRiverTile } from './OverworldScenicGenerator';

describe('EnvironmentalPuzzleModel ("Ở đó có gì nhỉ?")', () => {
  it('spawns all 5 interactive environmental landmarks on dry tiles when rng permits', () => {
    const nodes = buildEnvPuzzleNodes(2, () => 0.01);
    const kinds = new Set(nodes.map((n) => n.kind));
    expect(kinds.has('ancient_tree_hive')).toBe(true);
    expect(kinds.has('broken_bridge')).toBe(true);
    expect(kinds.has('sealed_cave')).toBe(true);
    expect(kinds.has('rune_clue_ruin')).toBe(true);
    expect(kinds.has('mist_path')).toBe(true);
    for (const n of nodes) {
      expect(isScenicRiverTile(n.tx, n.ty, 2)).toBe(false);
    }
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
