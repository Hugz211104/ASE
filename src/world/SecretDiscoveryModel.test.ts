import { describe, expect, it } from 'vitest';
import { isScenicRiverTile } from './OverworldScenicGenerator';
import { buildFloorSecretNodes, isTimeSanctuaryOpen } from './SecretDiscoveryModel';

describe('SecretDiscoveryModel (Exploration & Secret Discovery)', () => {
  it('generates all 5 secret discovery types on dry land across floors', () => {
    const f1 = buildFloorSecretNodes(1);
    const kinds = new Set(f1.map((n) => n.kind));
    expect(kinds.has('hidden_treasure')).toBe(true);
    expect(kinds.has('secret_cave')).toBe(true);
    expect(kinds.has('ancient_map')).toBe(true);
    expect(kinds.has('shortcut')).toBe(true);
    expect(kinds.has('time_sanctuary')).toBe(true);

    for (const node of f1) {
      expect(isScenicRiverTile(node.tx, node.ty, 1)).toBe(false);
    }
  });

  it('locks time-limited sanctuaries strictly to their active DayPhase windows', () => {
    const nightSite = buildFloorSecretNodes(1).find((n) => n.kind === 'time_sanctuary')!;
    expect(isTimeSanctuaryOpen(nightSite, 'night')).toBe(true);
    expect(isTimeSanctuaryOpen(nightSite, 'day')).toBe(false);
    expect(isTimeSanctuaryOpen(nightSite, 'dawn')).toBe(false);

    const duskSite = buildFloorSecretNodes(2).find((n) => n.kind === 'time_sanctuary')!;
    expect(isTimeSanctuaryOpen(duskSite, 'dawn')).toBe(true);
    expect(isTimeSanctuaryOpen(duskSite, 'sunset')).toBe(true);
    expect(isTimeSanctuaryOpen(duskSite, 'night')).toBe(false);
  });
});
