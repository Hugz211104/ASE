import { describe, expect, it } from 'vitest';
import { BALANCE } from './balance';
import { ALL_WEAPON_TYPES } from './weaponsConfig';
import {
  ALL_HERO_CLASS_IDS,
  HERO_CLASSES,
  isSkillAllowedForClass,
  isWeaponAllowedForClass,
} from './heroClasses';

describe('heroClasses (12 Locked Weapon Classes & Skill Trees)', () => {
  it('defines exactly 12 unique hero classes matching all 12 weapon types and uniform player hitbox', () => {
    expect(ALL_HERO_CLASS_IDS.length).toBe(12);
    expect(BALANCE.player.hitboxWidth).toBe(20);
    expect(BALANCE.player.hitboxHeight).toBe(16);
    expect(BALANCE.player.hitboxOffsetX).toBe(-10);
    expect(BALANCE.player.hitboxOffsetY).toBe(0);
    for (const wt of ALL_WEAPON_TYPES) {
      expect(HERO_CLASSES[wt]).toBeDefined();
      expect(HERO_CLASSES[wt].id).toBe(wt);
      expect(HERO_CLASSES[wt].portraitUrl).toBe(`assets/wave4/classes/hero_${wt}.png`);
    }
  });

  it('assigns a unique character model sprite to every class and locks weapons 1-to-1', () => {
    const sprites = new Set(ALL_HERO_CLASS_IDS.map((id) => HERO_CLASSES[id].spriteKey));
    expect(sprites.size).toBe(12);
    expect(isWeaponAllowedForClass('bow', 'bow')).toBe(true);
    expect(isWeaponAllowedForClass('bow', 'greatsword')).toBe(false);
    expect(isWeaponAllowedForClass('staff', 'staff')).toBe(true);
    expect(isWeaponAllowedForClass('staff', 'katana')).toBe(false);
  });

  it('ensures every class starter Q/E/R skill belongs to its own allowed skill tree', () => {
    for (const id of ALL_HERO_CLASS_IDS) {
      const cls = HERO_CLASSES[id];
      expect(isSkillAllowedForClass(id, cls.starterSkills.q)).toBe(true);
      expect(isSkillAllowedForClass(id, cls.starterSkills.e)).toBe(true);
      expect(isSkillAllowedForClass(id, cls.starterSkills.r)).toBe(true);
      expect(cls.allowedSkills.length).toBeGreaterThanOrEqual(6);
    }
  });
});
