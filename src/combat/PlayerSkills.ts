import type { CombatSystem } from './CombatSystem';
import type { PlayerActionHost } from './PlayerActions';
import type { SkillContext } from './skills/SkillContext';
import { enterSlotE, updateSlotE } from './skills/SkillsSlotE';
import { enterSlotQ, updateSlotQ } from './skills/SkillsSlotQ';
import { enterSlotR, updateSlotR } from './skills/SkillsSlotR';
import type { VfxManager } from './VfxManager';

export class PlayerSkillController {
  private readonly ctx: SkillContext;

  constructor(combat: CombatSystem, vfx: VfxManager) {
    this.ctx = {
      combat,
      vfx,
      hitIds: new Set<number>(),
      stateTimerMs: 0,
      lockedAngle: 0,
      phase: 'WINDUP',
      startX: 0,
      startY: 0,
      targetX: 0,
      targetY: 0,
      stepIdx: 0,
      sqCenterX: 0,
      sqCenterY: 0,
      ultIsStarburst: false,
      activeSkillId: 'gale_dash',
      activeRankMult: 1,
    };
  }

  enterSonicLeap(host: PlayerActionHost): void { enterSlotQ(this.ctx, host); }
  updateSonicLeap(host: PlayerActionHost, dt: number): void { updateSlotQ(this.ctx, host, dt); }

  enterHorizontalSquare(host: PlayerActionHost): void { enterSlotE(this.ctx, host); }
  updateHorizontalSquare(host: PlayerActionHost, dt: number): void { updateSlotE(this.ctx, host, dt); }

  enterUltimate(host: PlayerActionHost): void { enterSlotR(this.ctx, host); }
  updateUltimate(host: PlayerActionHost, dt: number): void { updateSlotR(this.ctx, host, dt); }
}
