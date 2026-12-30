import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { getUpgradeCost, ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { EventBus } from '../core/EventBus';
import { InventorySystem } from '../items/InventorySystem';
import type { EquipSlot, MaterialBag, MaterialId } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
import { makeSaoButton, makeSaoLabel, makeSaoPanel } from './UiHelpers';

export class BlacksmithOverlay {
  private readonly root: Phaser.GameObjects.Container;
  private readonly content: Phaser.GameObjects.Container;
  private open = false;
  private tab: 'upgrade' | 'forge' | 'alchemy' = 'upgrade';
  private selectedSlot: EquipSlot = 'mainHand';

  constructor(private readonly scene: Phaser.Scene, private readonly onClose: () => void) {
    const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.65).setInteractive();
    const panel = makeSaoPanel(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 540, 294, 0xf4c542, 0.96);
    const title = makeSaoLabel(scene, 68, 42, 'ELARA FORGE & ALCHEMY', '10.5px', '#f4c542', true);
    const closeBtn = makeSaoButton(scene, 550, 48, 52, 18, 'CLOSE', 0xe63946, () => this.onClose(), '7px');
    const t1 = makeSaoButton(scene, 134, 72, 114, 18, 'UPGRADE', 0x38bdf8, () => { this.tab = 'upgrade'; this.render(); }, '7px');
    const t2 = makeSaoButton(scene, 260, 72, 126, 18, 'FORGE SPECIAL', 0xc084fc, () => { this.tab = 'forge'; this.render(); }, '7px');
    const t3 = makeSaoButton(scene, 386, 72, 114, 18, 'ALCHEMY', 0x86efac, () => { this.tab = 'alchemy'; this.render(); }, '7px');
    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [dim, panel, title, closeBtn, t1, t2, t3, this.content])
      .setScrollFactor(0).setDepth(76).setVisible(false);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.setVisible(true); this.render(); }
  hide(): void { this.open = false; this.root.setVisible(false); }
  refreshIfOpen(): void { if (this.open) this.render(); }

  private formatCost(cost: Partial<MaterialBag>): string {
    return Object.entries(cost)
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => {
        const id = k as MaterialId;
        const have = InventorySystem.getTotalMaterial(id);
        return `${MATERIAL_META[id].label}: ${have}/${v}`;
      })
      .join('  |  ');
  }

  private render(): void {
    this.content.removeAll(true);
    if (this.tab === 'upgrade') this.renderUpgrade();
    else if (this.tab === 'forge') this.renderForge();
    else this.renderAlchemy();
  }

  private renderUpgrade(): void {
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);
    const slots: Array<{ slot: EquipSlot; label: string }> = [
      { slot: 'mainHand', label: 'MAIN HAND' },
      { slot: 'offHand', label: 'OFF HAND' },
      { slot: 'armor', label: 'ARMOR' },
    ];
    slots.forEach((s, idx) => {
      const y = 118 + idx * 54;
      const item = InventorySystem.equipped[s.slot];
      const active = this.selectedSlot === s.slot;
      const box = makeSaoPanel(this.scene, 168, y, 188, 44, active ? 0xfacc15 : 0x334155, 0.92)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { AudioManager.playUiClick(); this.selectedSlot = s.slot; this.render(); });
      add(box);
      add(makeSaoLabel(this.scene, 82, y - 16, s.label, '6.5px', '#94a3b8', true));
      add(makeSaoLabel(this.scene, 82, y - 4, item ? `${item.name} +${item.upgradeLevel}` : '(Empty)', '8px', item ? RARITY_META[item.rarity].color : '#64748b', true));
      if (item) add(makeSaoLabel(this.scene, 82, y + 8, formatGearStats(getEffectiveGearStats(item)), '6.5px', '#cbd5e1'));
    });

    // Right preview panel
    const item = InventorySystem.equipped[this.selectedSlot];
    add(makeSaoPanel(this.scene, 424, 178, 286, 170, 0xf4c542, 0.92));
    if (!item) {
      add(makeSaoLabel(this.scene, 300, 166, 'Equip an item in this slot first.', '8px', '#94a3b8'));
      return;
    }
    add(makeSaoLabel(this.scene, 294, 106, `${item.name}  +${item.upgradeLevel} → +${Math.min(10, item.upgradeLevel + 1)}`, '9px', RARITY_META[item.rarity].color, true));
    if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) {
      add(makeSaoLabel(this.scene, 294, 146, 'MAX UPGRADE LEVEL REACHED (+10)', '8px', '#facc15', true));
      return;
    }
    const before = getEffectiveGearStats(item);
    const after = getEffectiveGearStats({ ...item, upgradeLevel: item.upgradeLevel + 1 });
    add(makeSaoLabel(this.scene, 294, 130, `BEFORE: ${formatGearStats(before)}`, '7.5px', '#cbd5e1'));
    add(makeSaoLabel(this.scene, 294, 146, `AFTER : ${formatGearStats(after)}`, '7.5px', '#86efac', true));
    const cost = getUpgradeCost(item.upgradeLevel);
    const affordable = InventorySystem.hasMaterials(cost);
    add(makeSaoLabel(this.scene, 294, 172, 'REQUIRED (100% SUCCESS):', '7px', '#f4c542', true));
    add(makeSaoLabel(this.scene, 294, 186, this.formatCost(cost), '6.8px', affordable ? '#e2e8f0' : '#f87171').setWordWrapWidth(260));
    add(makeSaoLabel(this.scene, 294, 210, '+5 & +8 enhance sword slash VFX glow!', '6.5px', '#38bdf8'));

    add(makeSaoButton(this.scene, 424, 240, 166, 24, affordable ? 'UPGRADE (+1)' : 'NEED MATERIALS', affordable ? 0x38bdf8 : 0x64748b, () => {
      const res = InventorySystem.upgradeEquipped(this.selectedSlot);
      if (res.ok) {
        AudioManager.playChestOpen();
        EventBus.emit('ui:toast', { message: `Upgraded to +${res.newLevel}!`, color: '#facc15' });
        this.render();
      } else {
        EventBus.emit('ui:toast', { message: res.reason ?? 'Upgrade failed', color: '#f87171' });
      }
    }, '8px'));
  }

  private renderForge(): void {
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);
    ITEMS_CONFIG.specialRecipes.forEach((rec, idx) => {
      const y = 122 + idx * 66;
      const can = InventorySystem.hasMaterials(rec.cost);
      add(makeSaoPanel(this.scene, 320, y, 496, 56, 0xc084fc, 0.92));
      add(makeSaoLabel(this.scene, 86, y - 20, `[EPIC] ${rec.name}`, '9px', '#c084fc', true));
      add(makeSaoLabel(this.scene, 250, y - 19, rec.desc, '7px', '#e0fbfc'));
      add(makeSaoLabel(this.scene, 86, y + 2, this.formatCost(rec.cost), '6.8px', can ? '#cbd5e1' : '#f87171'));
      add(makeSaoButton(this.scene, 514, y, 88, 24, can ? 'FORGE' : 'LOCKED', can ? 0xc084fc : 0x64748b, () => {
        const res = InventorySystem.forgeSpecial(rec.id);
        if (res.ok) {
          AudioManager.playLinkStart();
          EventBus.emit('ui:toast', { message: `Forged ${rec.name}! Sent to Bag.`, color: '#c084fc' });
          this.render();
        } else {
          EventBus.emit('ui:toast', { message: res.reason ?? 'Cannot forge', color: '#f87171' });
        }
      }, '7.5px'));
    });
  }

  private renderAlchemy(): void {
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);
    add(makeSaoPanel(this.scene, 320, 178, 420, 152, 0x86efac, 0.92));
    add(makeSaoLabel(this.scene, 140, 118, 'HP POTION BREWING', '10px', '#86efac', true));
    add(makeSaoLabel(this.scene, 140, 140, `Current Stock: ${InventorySystem.potions} / ${BALANCE.potion.maxCount}  (Key [1] = +45% Max HP, 3s CD)`, '7.5px', '#e2e8f0'));
    const can = InventorySystem.hasMaterials(ITEMS_CONFIG.alchemy.cost) && InventorySystem.potions < BALANCE.potion.maxCount;
    add(makeSaoLabel(this.scene, 140, 168, `COST: ${this.formatCost(ITEMS_CONFIG.alchemy.cost)}`, '8px', can ? '#86efac' : '#f87171'));
    add(makeSaoButton(this.scene, 320, 218, 172, 26, can ? 'BREW +1 HP POTION' : 'UNAVAILABLE', can ? 0x52b788 : 0x64748b, () => {
      const res = InventorySystem.brewPotion();
      if (res.ok) {
        AudioManager.playPotionDrink();
        EventBus.emit('ui:toast', { message: 'Brewed +1 HP Potion!', color: '#86efac' });
        this.render();
      } else {
        EventBus.emit('ui:toast', { message: res.reason ?? 'Cannot brew', color: '#f87171' });
      }
    }, '8px'));
  }

  destroy(): void { this.root.destroy(); }
}
