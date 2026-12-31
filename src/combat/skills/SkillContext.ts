import type Phaser from 'phaser';
import type { DamageCategory, ElementType } from '../../config/elementConfig';
import { SKILLS_BY_ID, type ActiveSkillId } from '../../config/skillsConfig';
import { I18n } from '../../core/I18n';
import type { CombatSystem, HitStyleOpts } from '../CombatSystem';
import type { VfxManager } from '../VfxManager';

export const SKILL_AFFINITY: Record<ActiveSkillId, { element: ElementType; damageCategory: DamageCategory }> = {
  gale_dash: { element: 'physical', damageCategory: 'pierce' },
  thunder_blink: { element: 'lightning', damageCategory: 'magic' },
  whirlwind_tempest: { element: 'physical', damageCategory: 'slash' },
  fireball_volley: { element: 'fire', damageCategory: 'magic' },
  molten_spear: { element: 'fire', damageCategory: 'pierce' },
  quad_nova: { element: 'holy', damageCategory: 'slash' },
  meteor_cataclysm: { element: 'fire', damageCategory: 'blunt' },
  glacial_lotus: { element: 'ice', damageCategory: 'magic' },
  earth_spikes: { element: 'physical', damageCategory: 'blunt' },
  healing_sanctuary: { element: 'holy', damageCategory: 'magic' },
  crimson_tempest: { element: 'fire', damageCategory: 'slash' },
  judgement_of_heaven: { element: 'holy', damageCategory: 'magic' },
  abyssal_void_slash: { element: 'shadow', damageCategory: 'slash' },
  solar_laser_beam: { element: 'holy', damageCategory: 'magic' },
  tidal_cataclysm: { element: 'ice', damageCategory: 'magic' },
  arrow_barrage: { element: 'physical', damageCategory: 'pierce' },
  rain_of_arrows: { element: 'physical', damageCategory: 'pierce' },
  piercing_gale_shot: { element: 'physical', damageCategory: 'pierce' },
};

export interface SkillContext {
  readonly combat: CombatSystem;
  readonly vfx: VfxManager;
  readonly hitIds: Set<number>;
  stateTimerMs: number;
  lockedAngle: number;
  phase: 'WINDUP' | 'ACTIVE' | 'FINISHER' | 'RECOVER';
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  stepIdx: number;
  sqCenterX: number;
  sqCenterY: number;
  ultIsStarburst: boolean;
  activeSkillId: ActiveSkillId;
  activeRankMult: number;
}

export function placeSkillBlade(
  s: Phaser.GameObjects.Sprite,
  hx: number,
  hy: number,
  ang: number,
  reach: number,
  baseScale: number,
  sx = 1,
): void {
  s.setPosition(hx + Math.cos(ang) * reach, hy + Math.sin(ang) * reach)
    .setRotation(ang)
    .setFlipY(Math.cos(ang) < 0)
    .setScale(baseScale * sx, baseScale * (sx > 1.1 ? 1.1 : 1));
}

export function skillLabelFor(id: ActiveSkillId): string {
  const c = SKILLS_BY_ID[id];
  return I18n.getLang() === 'vi' ? c.nameVi : c.nameEn;
}

export function withSkillAffinity(ctx: SkillContext, style: HitStyleOpts): HitStyleOpts {
  const aff = SKILL_AFFINITY[ctx.activeSkillId];
  return { ...style, element: aff.element, damageCategory: aff.damageCategory };
}
