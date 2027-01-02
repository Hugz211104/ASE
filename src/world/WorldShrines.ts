import Phaser from 'phaser';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { AudioManager } from '../audio/AudioManager';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { SHRINE_CONFIG, type ShrineKind } from '../config/arpgConfig';
import { DEPTH, TEXTURE_KEYS, TILE_SIZE, type TileCoord } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { I18n } from '../core/I18n';
import { EnemyBase } from '../entities/EnemyBase';
import type { Player } from '../entities/Player';
import { UI_FONT } from '../ui/UiHelpers';
import { shouldSpawnTreasureGoblin } from './events/WorldEventSpawnLogic';
import { pickWalkableGoblinTile } from './WorldMapGenerator';

const SHRINE_KINDS: readonly ShrineKind[] = ['frenzy', 'conduit', 'aegis'];

interface ShrineNode {
  kind: ShrineKind;
  x: number;
  y: number;
  used: boolean;
  pillar: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  beam: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  prompt: Phaser.GameObjects.Text;
}

export class TreasureGoblin extends EnemyBase {
  private fleeAngle = 0;
  private sparkleTimerMs = 0;
  private laughTimerMs = 1500;
  private readonly tagText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, floor: number, onDeath: (e: EnemyBase) => void) {
    const texKey = scene.textures.exists('w4_mob_raider_red') ? 'w4_mob_raider_red' : TEXTURE_KEYS.enemyRanged;
    super(
      scene,
      x,
      y,
      {
        textureKey: texKey,
        maxHp: Math.round(95 * (1 + (floor - 1) * 0.35)),
        hitboxWidth: 18,
        hitboxHeight: 16,
      },
      onDeath,
    );
    this.restingTint = 0xfacc15;
    this.animator.setBaseTint(0xfacc15);
    this.visual.setScale(0.95);
    this.tagText = scene.add
      .text(0, -28, '★ GOBLIN', {
        fontFamily: UI_FONT,
        fontSize: '7.5px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#060a14',
        strokeThickness: 3,
      })
      .setResolution(2)
      .setOrigin(0.5);
    this.add(this.tagText);
  }

  protected updateAI(deltaMs: number, player: Player, _combat: CombatSystem, vfx: VfxManager): void {
    const dx = this.hitboxCenterX - player.hitboxCenterX;
    const dy = this.hitboxCenterY - player.hitboxCenterY;
    const dist = Math.hypot(dx, dy);

    if (dist < 170) {
      this.fleeAngle = Math.atan2(dy, dx) + Math.sin(this.scene.time.now * 0.004) * 0.45;
      const spd = 112;
      this.body.setVelocity(Math.cos(this.fleeAngle) * spd, Math.sin(this.fleeAngle) * spd);
      this.visual.setFlipX(Math.cos(this.fleeAngle) < 0);

      this.sparkleTimerMs -= deltaMs;
      if (this.sparkleTimerMs <= 0) {
        this.sparkleTimerMs = 150;
        vfx.spawnBladeAuraMote(this.hitboxCenterX, this.hitboxCenterY, 0xfacc15, true);
      }
      this.laughTimerMs -= deltaMs;
      if (this.laughTimerMs <= 0) {
        this.laughTimerMs = 2400;
        vfx.spawnTextPopup(this.hitboxCenterX, this.y - 24, 'HEHE!', '#fde047');
        AudioManager.playCoinPickup();
      }
    } else {
      const wander = Math.sin(this.scene.time.now * 0.0015) * 28;
      this.body.setVelocity(wander, Math.cos(this.scene.time.now * 0.0012) * 24);
    }
  }
}

export class FieldEventsManager {
  private readonly shrines: ShrineNode[] = [];
  private goblin?: TreasureGoblin;
  private clock = 0;

  constructor(
    scene: Phaser.Scene,
    floor: number,
    private readonly onGoblinKilled: (goblin: EnemyBase) => void,
    shrineSpots?: readonly TileCoord[],
    solidGrid?: readonly (readonly boolean[])[],
    pathCoords?: readonly TileCoord[],
  ) {
    // Spawn 2 Diablo Shrines at procedurally generated road junctions
    const spots: Array<[number, number]> =
      shrineSpots && shrineSpots.length > 0
        ? shrineSpots.map((s) => [s.x, s.y])
        : [[18, 42], [46, 22]];
    spots.forEach(([tx, ty], i) => {
      const kind = SHRINE_KINDS[(floor + i + Math.floor(Math.random() * 3)) % SHRINE_KINDS.length];
      const cfg = SHRINE_CONFIG[kind];
      const x = (tx + 0.5) * TILE_SIZE;
      const y = (ty + 0.5) * TILE_SIZE;

      const beam = scene.add
        .rectangle(x, y - 28, 12, 64, cfg.tint, 0.2)
        .setDepth(DEPTH.landmark)
        .setBlendMode(Phaser.BlendModes.ADD);
      let pillar: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
      if (scene.textures.exists(WAVE4_ASSET_KEYS.shrineAltar)) {
        pillar = scene.add
          .image(x, y - 4, WAVE4_ASSET_KEYS.shrineAltar)
          .setOrigin(0.5, 0.65)
          .setDepth(DEPTH.entity - 1);
      } else {
        const g = scene.add.graphics().setDepth(DEPTH.entity - 1).setPosition(x, y);
        g.fillStyle(0x1e293b, 1).fillRect(-8, -10, 16, 20);
        g.lineStyle(2, cfg.tint, 0.95).strokeRect(-8, -10, 16, 20);
        g.fillStyle(cfg.tint, 0.9).fillCircle(0, -14, 6);
        g.fillStyle(0xffffff, 0.95).fillCircle(0, -14, 2.5);
        pillar = g;
      }

      const title = I18n.getLang() === 'vi' ? cfg.nameVi : cfg.nameEn;
      const label = scene.add
        .text(x, y - 36, title, {
          fontFamily: UI_FONT,
          fontSize: '7.5px',
          fontStyle: 'bold',
          color: cfg.color,
          stroke: '#060a14',
          strokeThickness: 3,
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(DEPTH.popup);

      const prompt = scene.add
        .text(x, y + 18, '[F]', {
          fontFamily: UI_FONT,
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#fde047',
          stroke: '#060a14',
          strokeThickness: 3,
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(DEPTH.popup)
        .setVisible(false);

      this.shrines.push({ kind, x, y, used: false, pillar, beam, label, prompt });
    });

    // Rare Golden Treasure Goblin spawn (20% chance per visit) on a walkable tile
    if (shouldSpawnTreasureGoblin()) {
      const gTile = pickWalkableGoblinTile(solidGrid, pathCoords);
      const gx = (gTile.x + 0.5) * TILE_SIZE;
      const gy = (gTile.y + 0.5) * TILE_SIZE;
      this.goblin = new TreasureGoblin(scene, gx, gy, floor, (dead) => {
        this.onGoblinKilled(dead);
        dead.destroy();
        this.goblin = undefined;
      });
    }
  }

  getActiveGoblin(): TreasureGoblin | undefined {
    return this.goblin?.alive ? this.goblin : undefined;
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
    for (const s of this.shrines) {
      if (s.used) continue;
      if (Math.hypot(player.hitboxCenterX - s.x, player.hitboxCenterY - s.y) <= 46) {
        return I18n.getLang() === 'vi' ? 'KÍCH ĐỀN' : 'SHRINE';
      }
    }
    return null;
  }

  tryInteractF(player: Player): boolean {
    for (const s of this.shrines) {
      if (s.used) continue;
      if (Math.hypot(player.hitboxCenterX - s.x, player.hitboxCenterY - s.y) <= 42) {
        s.used = true;
        s.beam.setVisible(false);
        s.prompt.setVisible(false);
        s.label.setAlpha(0.35);
        s.pillar.setAlpha(0.45);
        const cfg = SHRINE_CONFIG[s.kind];
        player.activateShrine(s.kind);
        AudioManager.playShrineActivate();
        const name = I18n.getLang() === 'vi' ? cfg.nameVi : cfg.nameEn;
        const desc = I18n.getLang() === 'vi' ? cfg.descVi : cfg.descEn;
        EventBus.emit('ui:toast', { message: `✦ ${name}: ${desc}`, color: cfg.color });
        return true;
      }
    }
    return false;
  }

  update(deltaMs: number, player: Player, combat: CombatSystem, vfx: VfxManager): void {
    this.clock += deltaMs * 0.005;
    for (const s of this.shrines) {
      if (s.used) continue;
      s.beam.setAlpha(0.14 + (Math.sin(this.clock * 2) + 1) * 0.08);
      const near = Math.hypot(player.hitboxCenterX - s.x, player.hitboxCenterY - s.y) <= 46;
      s.prompt.setVisible(near);
    }
    if (this.goblin?.alive) {
      this.goblin.update(deltaMs, player, combat, vfx);
    }
  }

  destroy(): void {
    for (const s of this.shrines) {
      s.pillar.destroy();
      s.beam.destroy();
      s.label.destroy();
      s.prompt.destroy();
    }
    this.shrines.length = 0;
    this.goblin?.destroy();
    this.goblin = undefined;
  }
}
