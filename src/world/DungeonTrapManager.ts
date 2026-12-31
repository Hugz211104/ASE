import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { DEPTH, TILE_SIZE, type TileCoord } from '../config/constants';
import type { Player } from '../entities/Player';
import {
  computeTrapDamage,
  stepTrapState,
  TRAP_TIMINGS,
  type TrapKind,
  type TrapPhase,
} from './DungeonTrapLogic';
import type { WorldMapData } from './WorldMapGenerator';

interface ActiveTrap {
  readonly kind: TrapKind;
  readonly x: number;
  readonly y: number;
  readonly base: Phaser.GameObjects.Graphics;
  readonly fx: Phaser.GameObjects.Graphics;
  phase: TrapPhase;
  timerMs: number;
  hitThisCycle: boolean;
}

const TRAP_KINDS: readonly TrapKind[] = ['spike', 'poison_vent', 'flame_jet'];

/**
 * Interactive medieval dungeon/wilderness floor traps (spike grates, poison vents, flame runes).
 * Telegraphs clearly before triggering so players can dodge-dash through safely.
 */
export class DungeonTrapManager {
  private readonly traps: ActiveTrap[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    map: WorldMapData,
    private readonly floor: number,
  ) {
    const spots = this.selectTrapSpots(map);
    spots.forEach((spot, idx) => {
      const kind = TRAP_KINDS[(idx + floor) % TRAP_KINDS.length];
      const x = Math.round((spot.x + 0.5) * TILE_SIZE);
      const y = Math.round((spot.y + 0.5) * TILE_SIZE);
      const base = this.drawTrapBase(kind, x, y);
      const fx = scene.add.graphics().setDepth(DEPTH.landmark + 0.8);
      this.traps.push({
        kind,
        x,
        y,
        base,
        fx,
        phase: 'idle',
        timerMs: TRAP_TIMINGS[kind].idleMs * (0.4 + ((idx * 37) % 60) / 100),
        hitThisCycle: false,
      });
    });
  }

  private selectTrapSpots(map: WorldMapData): TileCoord[] {
    if (map.zone === 'BOSS_ARENA') {
      return [
        { x: 8, y: 9 },
        { x: 15, y: 9 },
        { x: 11, y: 12 },
        { x: 12, y: 6 },
      ];
    }
    if (map.zone !== 'FIELD' || map.pathCoords.length < 12) return [];
    const targetCount = Math.min(10, 4 + Math.min(6, this.floor));
    const chosen: TileCoord[] = [];
    const step = Math.max(1, Math.floor(map.pathCoords.length / (targetCount + 2)));
    for (let i = step; i < map.pathCoords.length && chosen.length < targetCount; i += step) {
      const c = map.pathCoords[i];
      if (map.solidGrid[c.y]?.[c.x]) continue;
      // Keep well clear of south entrance gate (y >= 54) & north boss gate (y <= 10)
      if (c.y > map.rows - 9 || c.y < 9) continue;
      if (chosen.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 6)) continue;
      chosen.push(c);
    }
    return chosen;
  }

  private drawTrapBase(kind: TrapKind, x: number, y: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setDepth(DEPTH.floor + 1.1);
    if (kind === 'spike') {
      g.fillStyle(0x334155, 0.92).fillRect(x - 11, y - 11, 22, 22);
      g.lineStyle(1, 0x1e293b, 1).strokeRect(x - 11, y - 11, 22, 22);
      g.fillStyle(0x0f172a, 0.95);
      for (const ox of [-6, 0, 6]) {
        for (const oy of [-6, 0, 6]) {
          g.fillCircle(x + ox, y + oy, 2);
        }
      }
    } else if (kind === 'poison_vent') {
      g.fillStyle(0x1f3a2c, 0.92).fillCircle(x, y, 12);
      g.lineStyle(2, 0x3f6212, 0.9).strokeCircle(x, y, 11);
      g.fillStyle(0x14532d, 0.95).fillCircle(x, y, 7);
    } else {
      g.fillStyle(0x451a03, 0.9).fillRect(x - 11, y - 11, 22, 22);
      g.lineStyle(1, 0xb45309, 0.9).strokeRect(x - 11, y - 11, 22, 22);
      g.lineStyle(1, 0xf97316, 0.55).strokeCircle(x, y, 7);
    }
    return g;
  }

  private redrawTrapFx(trap: ActiveTrap): void {
    const g = trap.fx;
    g.clear();
    if (trap.phase === 'telegraph') {
      const col = trap.kind === 'spike' ? 0xfacc15 : trap.kind === 'poison_vent' ? 0x4ade80 : 0xf97316;
      g.lineStyle(2, col, 0.85).strokeCircle(trap.x, trap.y, TRAP_TIMINGS[trap.kind].radiusPx - 2);
      g.fillStyle(col, 0.22).fillCircle(trap.x, trap.y, TRAP_TIMINGS[trap.kind].radiusPx - 4);
    } else if (trap.phase === 'active') {
      if (trap.kind === 'spike') {
        g.fillStyle(0xe2e8f0, 1);
        for (const ox of [-6, 0, 6]) {
          for (const oy of [-6, 0, 6]) {
            g.fillTriangle(
              trap.x + ox - 2.5, trap.y + oy + 2,
              trap.x + ox + 2.5, trap.y + oy + 2,
              trap.x + ox, trap.y + oy - 8,
            );
          }
        }
      } else if (trap.kind === 'poison_vent') {
        g.fillStyle(0x4ade80, 0.42).fillCircle(trap.x, trap.y, TRAP_TIMINGS.poison_vent.radiusPx);
        g.fillStyle(0xa3e635, 0.55).fillCircle(trap.x - 5, trap.y - 4, 8).fillCircle(trap.x + 6, trap.y + 3, 7);
      } else {
        g.fillStyle(0xf97316, 0.65).fillCircle(trap.x, trap.y, TRAP_TIMINGS.flame_jet.radiusPx);
        g.fillStyle(0xfef08a, 0.78).fillCircle(trap.x, trap.y - 2, 10);
      }
    }
  }

  update(deltaMs: number, player: Player): void {
    if (this.traps.length === 0) return;
    const px = player.hitboxCenterX;
    const py = player.hitboxCenterY;

    for (const trap of this.traps) {
      const prevPhase = trap.phase;
      const step = stepTrapState(trap.kind, trap.phase, trap.timerMs, deltaMs);
      trap.phase = step.phase;
      trap.timerMs = step.timerMs;

      if (step.justActivated) {
        trap.hitThisCycle = false;
        if (Math.hypot(px - trap.x, py - trap.y) < 160) {
          AudioManager.playUiClick();
        }
      }
      if (trap.phase !== prevPhase) {
        this.redrawTrapFx(trap);
      }

      if (trap.phase === 'active' && !trap.hitThisCycle && !player.isDead) {
        const dist = Math.hypot(px - trap.x, py - trap.y);
        if (dist <= TRAP_TIMINGS[trap.kind].radiusPx) {
          const dmg = computeTrapDamage(trap.kind, this.floor, player.currentMaxHp);
          if (player.takeDamage(dmg, trap.x, trap.y)) {
            trap.hitThisCycle = true;
          }
        }
      }
    }
  }

  destroy(): void {
    for (const trap of this.traps) {
      trap.base.destroy();
      trap.fx.destroy();
    }
    this.traps.length = 0;
  }
}
