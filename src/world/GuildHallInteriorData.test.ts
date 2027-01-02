import { describe, expect, it } from 'vitest';
import {
  GUILD_INTERIOR_COLS,
  GUILD_INTERIOR_ROWS,
  GUILD_QUEST_LIST,
  GUILD_TAVERN_TABLES,
  SEVEN_APEX_BOUNTIES,
  buildGuildHallWorldMap,
} from './GuildHallInteriorData';

describe('GuildHallInteriorData', () => {
  it('lists 7 Apex Bounties with only Lycaron known and 6 mystery names', () => {
    expect(SEVEN_APEX_BOUNTIES).toHaveLength(7);
    const known = SEVEN_APEX_BOUNTIES.filter((b) => b.known);
    expect(known).toHaveLength(1);
    expect(known[0].name).toBe('LYCARON');
    expect(known[0].imagePath).toBeTruthy();

    const unknown = SEVEN_APEX_BOUNTIES.filter((b) => !b.known);
    expect(unknown).toHaveLength(6);
    for (const u of unknown) {
      expect(u.name.length).toBeGreaterThan(2);
      expect(u.speciesLabel).toContain('???');
    }
  });

  it('builds a valid 32x22 Guild Hall map with walkable key interaction points', () => {
    const map = buildGuildHallWorldMap();
    expect(map.mapId).toBe('guild_hall_interior');
    expect(map.zone).toBe('TOWN');
    expect(map.cols).toBe(GUILD_INTERIOR_COLS);
    expect(map.rows).toBe(GUILD_INTERIOR_ROWS);

    const isWalkable = (x: number, y: number) => !map.solidGrid[y][x];
    // South entry/exit, stage front, quest board front, reception front
    expect(isWalkable(16, 19)).toBe(true);
    expect(isWalkable(16, 7)).toBe(true);
    expect(isWalkable(4, 6)).toBe(true);
    expect(isWalkable(26, 9)).toBe(true);
    // Stage & tavern tables are solid
    expect(isWalkable(16, 4)).toBe(false);
    for (const tb of GUILD_TAVERN_TABLES) {
      expect(isWalkable(tb.x, tb.y)).toBe(false);
      expect(isWalkable(tb.x + 1, tb.y)).toBe(false);
    }
    expect(GUILD_QUEST_LIST.some((q) => q.isSpecial)).toBe(true);
  });
});
