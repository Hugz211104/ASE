import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { DEPTH, TILE_SIZE, type WorldTileKind } from '../config/constants';
import { EventBus } from '../core/EventBus';
import type { Player } from '../entities/Player';
import { InventorySystem } from '../items/InventorySystem';
import { rollGearItem } from '../items/ItemGenerator';
import { UI_FONT } from '../ui/UiHelpers';
import {
  buildEnvPuzzleNodes,
  canOpenSealedCave,
  isMistPathOpen,
  type EnvPuzzleSpec,
} from './EnvironmentalPuzzleModel';
import { WorldManager } from './WorldManager';

interface LivePuzzle {
  spec: EnvPuzzleSpec;
  x: number;
  y: number;
  done: boolean;
  label: Phaser.GameObjects.Text;
  prompt: Phaser.GameObjects.Text;
  vfx?: Phaser.GameObjects.Sprite;
  bridgeImg?: Phaser.GameObjects.Image;
  barrier?: Phaser.GameObjects.Text;
  objects: Phaser.GameObjects.GameObject[];
}

/**
 * Interactive Environmental Storytelling Manager:
 * makes Overworld terrain itself a living source of curiosity & reward
 * (ancient beehive trees, repairable broken bridges, sealed caves,
 * rune clue ruins, and fog-veiled time-dependent paths).
 */
export class EnvironmentalPuzzleManager {
  private readonly items: LivePuzzle[] = [];

  constructor(
    scene: Phaser.Scene,
    private readonly floor: number,
    solidGrid?: readonly (readonly boolean[])[],
    tiles?: readonly (readonly WorldTileKind[])[],
    private readonly mapId?: string,
  ) {
    const regionId = WorldManager.currentRegionId;
    const regionState = WorldManager.store.isInitialized ? WorldManager.store.getRegionState(regionId) : null;
    const specs = buildEnvPuzzleNodes(floor, Math.random, solidGrid, tiles, mapId);

    for (const spec of specs) {
      const x = (spec.tx + 0.5) * TILE_SIZE;
      const y = (spec.ty + 0.5) * TILE_SIZE;
      const done = Boolean(
        regionState &&
          (regionState.unlockedPaths.includes(spec.id) || regionState.openedContainers.includes(spec.id)),
      );
      const objects: Phaser.GameObjects.GameObject[] = [];
      let vfx: Phaser.GameObjects.Sprite | undefined;
      let bridgeImg: Phaser.GameObjects.Image | undefined;
      let barrier: Phaser.GameObjects.Text | undefined;

      if (spec.kind === 'ancient_tree_hive') {
        if (scene.textures.exists('w4_sacred_world_tree')) {
          objects.push(
            scene.add.image(x, y + 6, 'w4_sacred_world_tree').setOrigin(0.5, 0.8).setScale(0.72).setDepth(DEPTH.wall + 0.8),
          );
        }
        objects.push(scene.add.text(x + 12, y - 14, '🍯', { fontSize: '14px' }).setOrigin(0.5).setDepth(DEPTH.popup));
      } else if (spec.kind === 'broken_bridge') {
        if (scene.textures.exists('w5_bridge_2')) {
          bridgeImg = scene.add.image(x, y, 'w5_bridge_2').setOrigin(0.5, 0.5).setScale(0.72).setTint(done ? 0xffffff : 0x78716c).setAlpha(done ? 0.98 : 0.78).setDepth(DEPTH.landmark + 0.6);
          objects.push(bridgeImg);
        }
        if (!done) {
          barrier = scene.add.text(x, y - 4, '🚧', { fontSize: '14px' }).setOrigin(0.5).setDepth(DEPTH.popup);
          objects.push(barrier);
        }
      } else if (spec.kind === 'sealed_cave') {
        if (scene.textures.exists('w4_gate_archway')) {
          objects.push(
            scene.add.image(x, y + 4, 'w4_gate_archway').setOrigin(0.5, 0.72).setScale(0.9).setTint(done ? 0x6ee7b7 : 0xa78bfa).setDepth(DEPTH.landmark + 0.8),
          );
        }
        if (scene.textures.exists('vfx_magic_aura_ring') && scene.anims.exists('vfx_magic_aura_ring')) {
          vfx = scene.add.sprite(x, y, 'vfx_magic_aura_ring').setScale(0.78).setTint(0xc084fc).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.landmark + 1);
          vfx.play({ key: 'vfx_magic_aura_ring', repeat: -1 });
        }
      } else if (spec.kind === 'rune_clue_ruin') {
        if (scene.textures.exists('w1_cainos_props')) {
          objects.push(
            scene.add.image(x, y + 4, 'w1_cainos_props', 'rune_stone').setOrigin(0.5, 0.85).setScale(1.0).setDepth(DEPTH.landmark + 0.9),
          );
        }
        objects.push(scene.add.circle(x, y - 10, 14, 0x38bdf8, 0.24).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.landmark + 0.7));
      } else if (spec.kind === 'mist_path') {
        if (scene.textures.exists('vfx_mist_wisp') && scene.anims.exists('vfx_mist_wisp')) {
          vfx = scene.add.sprite(x, y, 'vfx_mist_wisp').setScale(0.95).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.landmark + 1.2);
          vfx.play({ key: 'vfx_mist_wisp', repeat: -1 });
        }
        if (scene.textures.exists('vfx_constellation') && scene.anims.exists('vfx_constellation')) {
          const cs = scene.add.sprite(x, y, 'vfx_constellation').setScale(0.65).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.landmark + 0.9);
          cs.play({ key: 'vfx_constellation', repeat: -1 });
          objects.push(cs);
        }
      }

      const label = scene.add
        .text(x, y - 34, `❓ ${spec.titleVi}`, {
          fontFamily: UI_FONT,
          fontSize: '7.5px',
          fontStyle: 'bold',
          color: spec.kind === 'broken_bridge' ? '#fdba74' : spec.kind === 'sealed_cave' ? '#c084fc' : spec.kind === 'mist_path' ? '#bae6fd' : '#fde68a',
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

      this.items.push({ spec, x, y, done, label, prompt, vfx, bridgeImg, barrier, objects });
    }
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
    for (const it of this.items) {
      if (Math.hypot(player.hitboxCenterX - it.x, player.hitboxCenterY - it.y) <= 50) {
        return it.spec.titleVi.toUpperCase();
      }
    }
    return null;
  }

  tryInteractF(player: Player): boolean {
    const regionId = WorldManager.currentRegionId;
    const phase = WorldManager.clock.getCurrentPhase();

    for (const it of this.items) {
      if (Math.hypot(player.hitboxCenterX - it.x, player.hitboxCenterY - it.y) > 52) continue;

      if (it.spec.kind === 'ancient_tree_hive') {
        if (it.done) {
          EventBus.emit('ui:toast', { message: 'Hốc cây cổ thụ đã thu hoạch hết mật hôm nay!', color: '#cbd5e1' });
          return true;
        }
        it.done = true;
        it.label.setAlpha(0.4);
        InventorySystem.stashedMaterials.healing_herb += 3;
        InventorySystem.stashedMaterials.crystal_shard += 1;
        InventorySystem.commitChange(true);
        player.healFlat(Math.round(player.getMaxHp() * 0.2));
        WorldManager.recordOpenedContainer(regionId, it.spec.id);
        AudioManager.playChestOpen();
        EventBus.emit('ui:toast', { message: '🍯 Hốc Cây Cổ Thụ: +3 Thảo Dược, +1 Pha Lê & hồi 20% HP!', color: '#fde047' });
        return true;
      }

      if (it.spec.kind === 'broken_bridge') {
        if (!it.done) {
          const ok = InventorySystem.consumeMaterials({ iron_ore: 2, healing_herb: 2 });
          if (!ok) {
            EventBus.emit('ui:toast', { message: `🚧 ${it.spec.riddleVi}`, color: '#fdba74' });
            return true;
          }
          it.done = true;
          it.bridgeImg?.setTint(0xffffff).setAlpha(0.98);
          it.barrier?.setVisible(false);
          it.label.setText(`✦ ${it.spec.titleVi} (ĐÃ SỬA)`).setColor('#86efac');
          WorldManager.recordUnlockedPath(regionId, it.spec.id);
          InventorySystem.commitChange(true);
          AudioManager.playForgeHammer(true);
          EventBus.emit('ui:toast', { message: '✦ ĐÃ SỬA XONG CẦU GỖ! Nhấn [F] lần nữa để băng qua sông.', color: '#86efac' });
          return true;
        }
        if (it.spec.dest) {
          AudioManager.playPortalEnter();
          const isVertical = Boolean(this.mapId?.startsWith('emerald_deepwood_'));
          const destX = isVertical ? (player.hitboxCenterX < it.x ? 54 : 47) : it.spec.dest.x;
          const destY = isVertical ? it.spec.dest.y : (player.hitboxCenterY > it.y ? it.spec.ty - 3 : it.spec.ty + 3);
          player.setPosition((destX + 0.5) * TILE_SIZE, (destY + 0.5) * TILE_SIZE);
          EventBus.emit('ui:toast', { message: 'Đã băng qua cây cầu mới sửa sang bờ bên kia!', color: '#86efac' });
          return true;
        }
      }

      if (it.spec.kind === 'sealed_cave') {
        if (it.done) {
          EventBus.emit('ui:toast', { message: 'Hang phong ấn cổ đã được khám phá xong!', color: '#cbd5e1' });
          return true;
        }
        const check = canOpenSealedCave(it.spec, InventorySystem.level, InventorySystem.stashedMaterials.crystal_shard);
        if (!check.ok) {
          EventBus.emit('ui:toast', { message: `🔒 ${check.reasonVi}`, color: '#c084fc' });
          return true;
        }
        it.done = true;
        it.label.setAlpha(0.4);
        const gear = rollGearItem(this.floor, 'epic', undefined, undefined, InventorySystem.getComputedStats().magicFindPct);
        InventorySystem.addGearToBag(gear);
        InventorySystem.stashedMaterials.crystal_shard += 2;
        InventorySystem.addXp(110 + this.floor * 20);
        InventorySystem.commitChange(true);
        WorldManager.recordOpenedContainer(regionId, it.spec.id);
        AudioManager.playLegendaryDrop();
        EventBus.emit('ui:toast', { message: `★ MỞ HANG PHONG ẤN: Nhận ${gear.name} + 2 Pha Lê!`, color: '#e9d5ff' });
        return true;
      }

      if (it.spec.kind === 'rune_clue_ruin') {
        AudioManager.playShrineActivate();
        EventBus.emit('ui:toast', { message: `📜 ${it.spec.riddleVi}`, color: '#38bdf8' });
        return true;
      }

      if (it.spec.kind === 'mist_path') {
        if (!isMistPathOpen(it.spec, phase)) {
          EventBus.emit('ui:toast', { message: `🌫 ${it.spec.riddleVi}`, color: '#bae6fd' });
          return true;
        }
        if (it.spec.dest) {
          AudioManager.playPortalEnter();
          player.setPosition((it.spec.dest.x + 0.5) * TILE_SIZE, (it.spec.dest.y + 0.5) * TILE_SIZE);
          EventBus.emit('ui:toast', { message: '✦ Sương mù rẽ lối — bạn đã xuyên qua Lối Mòn Bí Ẩn!', color: '#7dd3fc' });
          return true;
        }
      }
    }
    return false;
  }

  update(_deltaMs: number, player: Player): void {
    const phase = WorldManager.clock.getCurrentPhase();
    for (const it of this.items) {
      const dist = Math.hypot(player.hitboxCenterX - it.x, player.hitboxCenterY - it.y);
      it.prompt.setVisible(dist <= 52);
      if (it.spec.kind === 'mist_path') {
        const open = isMistPathOpen(it.spec, phase);
        it.vfx?.setAlpha(open ? 0.25 : 0.88);
        it.label.setText(open ? `✦ ${it.spec.titleVi} (ĐÃ MỞ)` : `🌫 ${it.spec.titleVi} (ĐANG SƯƠNG)`);
      }
    }
  }

  destroy(): void {
    for (const it of this.items) {
      it.vfx?.destroy();
      it.label.destroy();
      it.prompt.destroy();
      for (const o of it.objects) o.destroy();
    }
    this.items.length = 0;
  }
}
