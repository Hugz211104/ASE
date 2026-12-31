import { describe, expect, it } from 'vitest';
import { BOSS_ARENA_THEMES, getBossThemeForFloor } from './BossArenaThemes';

describe('BossArenaThemes', () => {
  it('rotates cleanly across all 4 themed dungeon bosses', () => {
    expect(getBossThemeForFloor(1).id).toBe('crimson_citadel');
    expect(getBossThemeForFloor(2).id).toBe('void_sanctum');
    expect(getBossThemeForFloor(3).id).toBe('obsidian_vault');
    expect(getBossThemeForFloor(4).id).toBe('bone_ossuary');
    expect(getBossThemeForFloor(5).id).toBe('crimson_citadel');
  });

  it('uses distinct wave4 combat boss sprites and non-empty brazier layouts', () => {
    const textures = new Set(BOSS_ARENA_THEMES.map((theme) => theme.bossTextureKey));
    expect(textures.size).toBe(4);
    for (const theme of BOSS_ARENA_THEMES) {
      expect(theme.bossTextureKey.startsWith('w4_boss_')).toBe(true);
      expect(theme.braziers.length).toBeGreaterThanOrEqual(4);
    }
  });
});
