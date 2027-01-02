import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { DEPTH, TILE_SIZE, type WorldTileKind } from '../config/constants';
import { EventBus } from '../core/EventBus';
import type { Player } from '../entities/Player';
import { InventorySystem } from '../items/InventorySystem';
import { rollGearItem } from '../items/ItemGenerator';
import { UI_FONT } from '../ui/UiHelpers';
import { EnvironmentalPuzzleManager } from './EnvironmentalPuzzleManager';
import { buildFloorSecretNodes, isTimeSanctuaryOpen, type SecretNodeSpec } from './SecretDiscoveryModel';
import { WorldManager } from './WorldManager';

interface LiveSecretNode {
  spec: SecretNodeSpec;
  x: number;
  y: number;
  claimed: boolean;
  unlocked: boolean;
  beacon?: Phaser.GameObjects.Arc;
  vfxSprite?: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
  prompt: Phaser.GameObjects.Text;
  extra: Phaser.GameObjects.GameObject[];
}

/**
 * Runtime manager for Goal 01 (Exploration & Secret Discovery):
 * Hidden Treasures, Secret Caves, Ancient Maps, One-time Shortcuts,
 * and Time-Limited Sanctuaries powered by WorldClock + real animated VFX sheets.
 */
export class SecretDiscoveryManager {
  private readonly nodes: LiveSecretNode[] = [];
  private readonly puzzles: EnvironmentalPuzzleManager;
  private mapRevealed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly floor: number,
    solidGrid?: readonly (readonly boolean[])[],
    tiles?: readonly (readonly WorldTileKind[])[],
    mapId?: string,
  ) {
    this.puzzles = new EnvironmentalPuzzleManager(scene, floor, solidGrid, tiles, mapId);
    const regionId = WorldManager.currentRegionId;
    const regionState = WorldManager.store.isInitialized ? WorldManager.store.getRegionState(regionId) : null;
    const specs = buildFloorSecretNodes(floor, Math.random, solidGrid, tiles, mapId);

    for (const spec of specs) {
      const x = (spec.tx + 0.5) * TILE_SIZE;
      const y = (spec.ty + 0.5) * TILE_SIZE;
      const alreadyDone = Boolean(
        regionState &&
          (spec.kind === 'shortcut'
            ? regionState.unlockedPaths.includes(spec.id)
            : regionState.openedContainers.includes(spec.id)),
      );

      const extra: Phaser.GameObjects.GameObject[] = [];
      let vfxSprite: Phaser.GameObjects.Sprite | undefined;

      const animKey =
        spec.kind === 'time_sanctuary'
          ? 'vfx_constellation'
          : spec.kind === 'shortcut'
            ? 'vfx_magic_aura_ring'
            : spec.kind === 'secret_cave'
              ? 'vfx_mist_wisp'
              : undefined;

      if (animKey && scene.textures.exists(animKey) && scene.anims.exists(animKey)) {
        vfxSprite = scene.add
          .sprite(x, y, animKey)
          .setScale(spec.kind === 'time_sanctuary' ? 0.95 : 0.8)
          .setDepth(DEPTH.landmark + 1.2)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(spec.kind === 'time_sanctuary' ? 0.25 : 0.78);
        vfxSprite.play({ key: animKey, repeat: -1 });
      }

      if (spec.kind === 'hidden_treasure' || spec.kind === 'secret_cave') {
        const key = spec.kind === 'secret_cave' ? 'w4_gate_archway' : 'w1_cainos_props';
        const frame = spec.kind === 'secret_cave' ? undefined : 'chest_wood';
        if (scene.textures.exists(key)) {
          const img = frame
            ? scene.add.image(x, y, key, frame)
            : scene.add.image(x, y, key);
          img
            .setOrigin(0.5, 0.75)
            .setScale(spec.kind === 'secret_cave' ? 0.95 : 1.0)
            .setTint(spec.kind === 'secret_cave' ? 0x94a3b8 : 0xfde047)
            .setAlpha(alreadyDone ? 0.35 : spec.kind === 'hidden_treasure' ? 0 : 0.92)
            .setDepth(DEPTH.landmark + 1.4);
          extra.push(img);
        }
      } else if (spec.kind === 'ancient_map') {
        const scrollGlow = scene.add
          .circle(x, y, 18, 0xfacc15, 0.26)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(DEPTH.landmark + 1.1);
        const icon = scene.add
          .text(x, y, '📜', { fontSize: '20px' })
          .setOrigin(0.5)
          .setDepth(DEPTH.landmark + 1.6);
        extra.push(scrollGlow, icon);
      } else if (spec.kind === 'time_sanctuary') {
        const pillar = scene.textures.exists('vfx_sun_pillar') && scene.anims.exists('vfx_sun_pillar')
          ? scene.add
              .sprite(x, y - 16, 'vfx_sun_pillar')
              .setScale(0.75)
              .setAlpha(0.2)
              .setDepth(DEPTH.landmark + 1.3)
              .setBlendMode(Phaser.BlendModes.ADD)
          : undefined;
        if (pillar) { pillar.play({ key: 'vfx_sun_pillar', repeat: -1 }); extra.push(pillar); }
      }

      const labelColor =
        spec.kind === 'time_sanctuary'
          ? '#e9d5ff'
          : spec.kind === 'ancient_map'
            ? '#fde047'
            : spec.kind === 'shortcut'
              ? '#38bdf8'
              : spec.kind === 'secret_cave'
                ? '#a7f3d0'
                : '#fbbf24';

      const label = scene.add
        .text(x, y - 34, spec.nameVi, {
          fontFamily: UI_FONT,
          fontSize: '7.5px',
          fontStyle: 'bold',
          color: labelColor,
          stroke: '#060a14',
          strokeThickness: 3,
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(DEPTH.popup)
        .setVisible(spec.kind !== 'hidden_treasure' || alreadyDone);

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

      this.nodes.push({
        spec,
        x,
        y,
        claimed: spec.kind !== 'shortcut' && alreadyDone,
        unlocked: spec.kind === 'shortcut' && alreadyDone,
        vfxSprite,
        label,
        prompt,
        extra,
      });
    }
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
    const phase = WorldManager.clock.getCurrentPhase();
    for (const n of this.nodes) {
      if (Math.hypot(player.hitboxCenterX - n.x, player.hitboxCenterY - n.y) > 48) continue;
      if (n.claimed) continue;
      if (n.spec.kind === 'time_sanctuary' && !isTimeSanctuaryOpen(n.spec, phase)) return 'CHƯA ĐẾN GIỜ';
      if (n.spec.kind === 'shortcut') return n.unlocked ? 'ĐI LỐI TẮT [F]' : 'MỞ LỐI TẮT [F]';
      return n.spec.nameVi.toUpperCase();
    }
    return this.puzzles.getInteractHint(player);
  }

  tryInteractF(player: Player): boolean {
    if (this.puzzles.tryInteractF(player)) return true;
    const phase = WorldManager.clock.getCurrentPhase();
    const regionId = WorldManager.currentRegionId;
    for (const n of this.nodes) {
      if (Math.hypot(player.hitboxCenterX - n.x, player.hitboxCenterY - n.y) > 50) continue;
      if (n.claimed) continue;

      if (n.spec.kind === 'time_sanctuary') {
        if (!isTimeSanctuaryOpen(n.spec, phase)) {
          EventBus.emit('ui:toast', { message: `⏳ ${n.spec.nameVi}: ${n.spec.hintVi}`, color: '#c084fc' });
          return true;
        }
        n.claimed = true;
        this.grantDiscoveryReward(player, 2, 3, 'epic', `✦ KHÁM PHÁ ${n.spec.nameVi.toUpperCase()}: Nhận Đồ Sử Thi + Đầy HP/Mana!`, '#e9d5ff');
        player.healFlat(9999);
        player.refillGuardFull();
        WorldManager.recordOpenedContainer(regionId, n.spec.id);
        return true;
      }

      if (n.spec.kind === 'shortcut') {
        if (!n.unlocked) {
          n.unlocked = true;
          WorldManager.recordUnlockedPath(regionId, n.spec.id);
          AudioManager.playShrineActivate();
          EventBus.emit('ui:toast', { message: '✦ ĐÃ MỞ KHÓA LỐI ĐI TẮT VĨNH VIỄN! Nhấn [F] lần nữa để đi tắt.', color: '#38bdf8' });
          return true;
        }
        if (n.spec.shortcutDest) {
          AudioManager.playPortalEnter();
          player.setPosition((n.spec.shortcutDest.x + 0.5) * TILE_SIZE, (n.spec.shortcutDest.y + 0.5) * TILE_SIZE);
          EventBus.emit('ui:toast', { message: '⚡ Đã đi tắt thẳng lên Pháp Trận Bắc!', color: '#38bdf8' });
          return true;
        }
      }

      if (n.spec.kind === 'ancient_map') {
        n.claimed = true;
        this.mapRevealed = true;
        n.label.setAlpha(0.35);
        for (const other of this.nodes) {
          if (other.spec.kind === 'hidden_treasure' || other.spec.kind === 'secret_cave') {
            other.label.setVisible(true);
            if (!other.beacon) {
              other.beacon = this.scene.add
                .circle(other.x, other.y, 28, 0xfacc15, 0.22)
                .setStrokeStyle(2, 0xfef08a, 0.85)
                .setDepth(DEPTH.landmark + 0.8);
            }
          }
        }
        WorldManager.recordOpenedContainer(regionId, n.spec.id);
        AudioManager.playLegendaryDrop();
        EventBus.emit('ui:toast', { message: `📜 ${n.spec.hintVi}`, color: '#fde047' });
        return true;
      }

      if (n.spec.kind === 'hidden_treasure' || n.spec.kind === 'secret_cave') {
        n.claimed = true;
        n.label.setVisible(true).setAlpha(0.4);
        n.beacon?.destroy();
        n.beacon = undefined;
        WorldManager.recordOpenedContainer(regionId, n.spec.id);
        const rarity = n.spec.kind === 'secret_cave' ? 'epic' : 'rare';
        this.grantDiscoveryReward(
          player,
          n.spec.kind === 'secret_cave' ? 3 : 2,
          n.spec.kind === 'secret_cave' ? 5 : 3,
          rarity,
          n.spec.kind === 'secret_cave'
            ? '★ HANG ĐỘNG BÍ MẬT: Kho báu cổ đại + Mảnh Pha Lê!'
            : '★ ĐÃ TÌM THẤY KHO BÁU ẨN!',
          '#facc15',
        );
        return true;
      }
    }
    return false;
  }

  private grantDiscoveryReward(
    _player: Player,
    crystals: number,
    ore: number,
    rarity: 'rare' | 'epic',
    toastMsg: string,
    color: string,
  ): void {
    InventorySystem.stashedMaterials.crystal_shard += crystals;
    InventorySystem.stashedMaterials.iron_ore += ore;
    const reward = rollGearItem(this.floor, rarity, undefined, undefined, InventorySystem.getComputedStats().magicFindPct);
    InventorySystem.addGearToBag(reward);
    InventorySystem.addXp(90 + this.floor * 25);
    InventorySystem.commitChange(true);
    AudioManager.playLegendaryDrop();
    EventBus.emit('ui:toast', { message: `${toastMsg} (+${crystals} Pha Lê, +${ore} Quặng, ${reward.name})`, color });
  }

  update(_deltaMs: number, player: Player): void {
    const phase = WorldManager.clock.getCurrentPhase();
    for (const n of this.nodes) {
      const dist = Math.hypot(player.hitboxCenterX - n.x, player.hitboxCenterY - n.y);
      if (n.spec.kind === 'hidden_treasure' && !n.claimed) {
        const reveal = this.mapRevealed || dist <= 64;
        n.label.setVisible(reveal);
        for (const ex of n.extra) {
          if (ex instanceof Phaser.GameObjects.Image) ex.setAlpha(reveal ? 0.96 : 0);
        }
      }
      if (n.spec.kind === 'time_sanctuary') {
        const open = isTimeSanctuaryOpen(n.spec, phase) && !n.claimed;
        n.vfxSprite?.setAlpha(open ? 0.92 : 0.16);
        for (const ex of n.extra) {
          if (ex instanceof Phaser.GameObjects.Sprite) ex.setAlpha(open ? 0.78 : 0.08);
        }
      }
      n.prompt.setVisible(!n.claimed && dist <= 50);
    }
    this.puzzles.update(_deltaMs, player);
  }

  destroy(): void {
    this.puzzles.destroy();
    for (const n of this.nodes) {
      n.vfxSprite?.destroy();
      n.beacon?.destroy();
      n.label.destroy();
      n.prompt.destroy();
      for (const ex of n.extra) ex.destroy();
    }
    this.nodes.length = 0;
  }
}
