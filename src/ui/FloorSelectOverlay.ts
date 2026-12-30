import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { makeSaoButton, makeSaoLabel, makeSaoPanel } from './UiHelpers';

export class FloorSelectOverlay {
  private readonly root: Phaser.GameObjects.Container;
  private readonly content: Phaser.GameObjects.Container;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly closeLabel: Phaser.GameObjects.Text;
  private open = false;

  constructor(private readonly scene: Phaser.Scene, private readonly onClose: () => void) {
    const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.7).setInteractive();
    const panel = makeSaoPanel(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 430, 260, 0x38bdf8, 0.97);
    this.titleText = makeSaoLabel(scene, 122, 62, t('floor.title'), '10.5px', '#38bdf8', true);
    const closeBtn = makeSaoButton(scene, 492, 69, 60, 20, t('inv.close'), 0xe63946, () => this.onClose(), '8.5px');
    this.closeLabel = closeBtn.getAt(2) as Phaser.GameObjects.Text;
    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [dim, panel, this.titleText, closeBtn, this.content])
      .setScrollFactor(0).setDepth(77).setVisible(false);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.setVisible(true); this.render(); }
  hide(): void { this.open = false; this.root.setVisible(false); }
  refreshIfOpen(): void { if (this.open) this.render(); }

  private render(): void {
    this.titleText.setText(t('floor.title'));
    this.closeLabel.setText(t('inv.close'));
    this.content.removeAll(true);
    const maxF = Math.max(1, InventorySystem.maxUnlockedFloor);
    const startF = Math.max(1, maxF - 5);
    const floors: number[] = [];
    for (let f = startF; f <= maxF; f += 1) floors.push(f);

    floors.forEach((floor, idx) => {
      const y = 108 + idx * 33;
      const biome = t(`biome.${(floor - 1) % 3}`);
      const boss = floor % 2 === 1 ? ENEMY_BALANCE.bossFloor1.name : ENEMY_BALANCE.bossFloor2.name;
      this.content.add(makeSaoButton(
        this.scene,
        GAME_WIDTH / 2,
        y,
        384,
        26,
        t('floor.row', { floor, biome, boss }),
        floor % 2 === 1 ? 0x38bdf8 : 0xc084fc,
        () => {
          AudioManager.playPortalEnter();
          this.onClose();
          EventBus.emit('world:travel', { zone: 'FIELD', floor, spawnKey: 'south' });
        },
        '8.5px',
      ));
    });
  }

  destroy(): void { this.root.destroy(); }
}
