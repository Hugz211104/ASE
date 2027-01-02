import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../core/EventBus', () => ({
  EventBus: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}));

import { WorldManager } from '../WorldManager';
import { GOBLIN_SPAWN_CHANCE, shouldSpawnTreasureGoblin } from '../events/WorldEventSpawnLogic';
import {
  canEventNpcAppear,
  getNpcRelationship,
  getRelationshipTier,
  getSeasonInfo,
  giftFavoriteToNpc,
  isNpcBirthday,
  NPC_SOCIAL_PROFILES,
  talkWithNpc,
} from './NpcRelationshipSystem';

describe('Living World: Goblin Spawn Rate & NPC Relationship System', () => {
  beforeEach(() => {
    WorldManager.initializeNewWorld(4242, 1_700_000_000_000);
  });

  it('reduces Treasure Goblin encounter rate to a rare 20% spawn chance', () => {
    expect(GOBLIN_SPAWN_CHANCE).toBe(0.2);
    expect(shouldSpawnTreasureGoblin(() => 0.19)).toBe(true);
    expect(shouldSpawnTreasureGoblin(() => 0.2)).toBe(false);
    expect(shouldSpawnTreasureGoblin(() => 0.85)).toBe(false);
  });

  it('computes 4 relationship tiers and persists talk/gift/birthday bonuses in WorldStateStore', () => {
    expect(getRelationshipTier(0)).toBe('stranger');
    expect(getRelationshipTier(25)).toBe('acquaintance');
    expect(getRelationshipTier(60)).toBe('close');
    expect(getRelationshipTier(100)).toBe('trusted');

    const t1 = talkWithNpc('npc_blacksmith', 1);
    expect(t1.gained).toBe(5);
    expect(talkWithNpc('npc_blacksmith', 1).gained).toBe(0); // once per day

    // Normal gift gives +15 points
    const g1 = giftFavoriteToNpc('npc_blacksmith', 1, 2);
    expect(g1.ok).toBe(true);
    expect(g1.birthdayBonus).toBe(false);
    expect(g1.gained).toBe(15);
    expect(getNpcRelationship('npc_blacksmith').points).toBe(20);

    // Blacksmith birthday = Season 1 (Hạ), day 5 -> global dayIndex = 28 + 5 = 33
    const bdayDay = 28 + 5;
    expect(isNpcBirthday(NPC_SOCIAL_PROFILES.npc_blacksmith, bdayDay)).toBe(true);
    const g2 = giftFavoriteToNpc('npc_blacksmith', bdayDay, 1);
    expect(g2.ok).toBe(true);
    expect(g2.birthdayBonus).toBe(true);
    expect(g2.gained).toBe(45);
    expect(getNpcRelationship('npc_blacksmith').points).toBe(65);
    expect(getRelationshipTier(getNpcRelationship('npc_blacksmith').points)).toBe('close');
  });

  it('tracks seasonal festivals and event-only NPC visibility', () => {
    expect(getSeasonInfo(7).festivalName).toBe('Lễ Hội Hoa Xuân');
    expect(getSeasonInfo(8).festivalName).toBeNull();
    expect(canEventNpcAppear(false, 8)).toBe(false);
    expect(canEventNpcAppear(true, 8)).toBe(true);
    expect(canEventNpcAppear(false, 7)).toBe(true);
  });
});
