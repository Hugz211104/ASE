import { describe, expect, it } from 'vitest';
import { computeFloorRarityWeights } from './ItemGenerator';

describe('ItemGenerator floor rarity scaling', () => {
  it('strictly increases epic and legendary share as dungeon floor rises', () => {
    const base = { common: 60, rare: 28, epic: 9, legendary: 3 };
    const f1 = computeFloorRarityWeights(base, 1);
    const f6 = computeFloorRarityWeights(base, 6);
    const f12 = computeFloorRarityWeights(base, 12);

    const share = (w: typeof base, k: keyof typeof base) => w[k] / (w.common + w.rare + w.epic + w.legendary);

    expect(share(f1, 'common')).toBeCloseTo(0.6, 5);
    expect(share(f6, 'epic')).toBeGreaterThan(share(f1, 'epic'));
    expect(share(f12, 'legendary')).toBeGreaterThan(share(f6, 'legendary'));
    expect(share(f12, 'common')).toBeLessThan(share(f1, 'common'));
  });
});
