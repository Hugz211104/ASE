import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class FloorSelectOverlay {
  private readonly root: HTMLDivElement;
  private open = false;

  constructor(_scene: Phaser.Scene, private readonly onClose: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'as-backdrop';
    this.root.style.display = 'none';
    getUiLayer().appendChild(this.root);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.style.display = 'flex'; this.render(); }
  hide(): void { this.open = false; this.root.style.display = 'none'; }
  refreshIfOpen(): void { if (this.open) this.render(); }

  private render(): void {
    const maxF = Math.max(1, InventorySystem.maxUnlockedFloor);
    const startF = Math.max(1, maxF - 5);
    const floors: number[] = [];
    for (let f = startF; f <= maxF; f += 1) floors.push(f);

    const rows = floors.map((floor) => {
      const biome = t(`biome.${(floor - 1) % 3}`);
      const boss = floor % 2 === 1 ? ENEMY_BALANCE.bossFloor1.name : ENEMY_BALANCE.bossFloor2.name;
      const cls = floor % 2 === 1 ? 'as-btn' : 'as-btn purple';
      return `<button class="${cls}" style="width:100%;text-align:left;padding:10px 14px" data-floor="${floor}">${escHtml(t('floor.row', { floor, biome, boss }))}</button>`;
    }).join('');

    this.root.innerHTML = `
      <div class="as-modal" style="width:520px;max-width:90vw">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(t('floor.title'))}</div>
          <button class="as-btn red" data-act="close">${escHtml(t('inv.close'))}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:9px">${rows}</div>
      </div>`;

    bindClick(this.root.querySelector('[data-act="close"]'), () => this.onClose());
    this.root.querySelectorAll<HTMLElement>('[data-floor]').forEach((el) => {
      bindClick(el, () => {
        const floor = Number(el.dataset.floor) || 1;
        AudioManager.playPortalEnter();
        this.onClose();
        EventBus.emit('world:travel', { zone: 'FIELD', floor, spawnKey: 'south' });
      });
    });
  }

  destroy(): void { this.root.remove(); }
}
