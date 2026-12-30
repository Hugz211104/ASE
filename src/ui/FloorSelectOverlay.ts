import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { WORLD_CONFIG } from '../config/worldConfig';
import { EventBus } from '../core/EventBus';
import { InventorySystem } from '../items/InventorySystem';
import { makeSaoButton, makeSaoLabel, makeSaoPanel } from './UiHelpers';

export class FloorSelectOverlay {
  private readonly root: Phaser.GameObjects.Container;
  private readonly content: Phaser.GameObjects.Container;
  private open = false;

  constructor(private readonly scene: Phaser.Scene, private readonly onClose: () => void) {
    const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.65).setInteractive();
    const panel = makeSaoPanel(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 390, 250, 0x38bdf8, 0.96);
    const title = makeSaoLabel(scene, 148, 66, 'TELEPORT GATE — SELECT FLOOR', '10px', '#38bdf8', true);
    const closeBtn = makeSaoButton(scene, 474, 72, 52, 18, 'CLOSE', 0xe63946, () => this.onClose(), '7px');
    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [dim, panel, title, closeBtn, this.content])
      .setScrollFactor(0).setDepth(77).setVisible(false);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.setVisible(true); this.render(); }
  hide(): void { this.open = false; this.root.setVisible(false); }

  private render(): void {
    this.content.removeAll(true);
    const maxF = Math.max(1, InventorySystem.maxUnlockedFloor);
    const startF = Math.max(1, maxF - 5);
    const floors: number[] = [];
    for (let f = startF; f <= maxF; f += 1) floors.push(f);

    floors.forEach((floor, idx) => {
      const y = 108 + idx * 32;
      const biome = WORLD_CONFIG.field.biomes[(floor - 1) % WORLD_CONFIG.field.biomes.length].name;
      const boss = floor % 2 === 1 ? ENEMY_BALANCE.bossFloor1.name : ENEMY_BALANCE.bossFloor2.name;
      this.content.add(makeSaoButton(
        this.scene,
        GAME_WIDTH / 2,
        y,
        340,
        24,
        `FLOOR ${floor}  •  ${biome}  •  ${boss}`,
        floor % 2 === 1 ? 0x38bdf8 : 0xc084fc,
        () => {
          AudioManager.playPortalEnter();
          this.onClose();
          EventBus.emit('world:travel', { zone: 'FIELD', floor, spawnKey: 'south' });
        },
        '7px',
      ));
    });
  }

  destroy(): void { this.root.destroy(); }
}
