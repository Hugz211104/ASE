import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { getUpgradeCost, ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import type { EquipSlot, MaterialBag, MaterialId } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
import { makeSaoBox, makeSaoButton, makeSaoLabel, makeSaoPanel } from './UiHelpers';

export class BlacksmithOverlay {
  private readonly root: Phaser.GameObjects.Container;
  private readonly content: Phaser.GameObjects.Container;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly tabLabels: Phaser.GameObjects.Text[] = [];
  private readonly closeLabel: Phaser.GameObjects.Text;
  private open = false;
  private tab: 'upgrade' | 'forge' | 'alchemy' = 'upgrade';
  private selectedSlot: EquipSlot = 'mainHand';

  constructor(private readonly scene: Phaser.Scene, private readonly onClose: () => void) {
    const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.7).setInteractive();
    const panel = makeSaoPanel(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 558, 304, 0xf4c542, 0.97);
    this.titleText = makeSaoLabel(scene, 56, 36, t('smith.title'), '11.5px', '#f4c542', true);
    const closeBtn = makeSaoButton(scene, 560, 44, 60, 20, t('inv.close'), 0xe63946, () => this.onClose(), '8.5px');
    const t1 = makeSaoButton(scene, 126, 70, 120, 20, t('smith.tab_up'), 0x38bdf8, () => { this.tab = 'upgrade'; this.render(); }, '8.5px');
    const t2 = makeSaoButton(scene, 258, 70, 134, 20, t('smith.tab_forge'), 0xc084fc, () => { this.tab = 'forge'; this.render(); }, '8.5px');
    const t3 = makeSaoButton(scene, 390, 70, 118, 20, t('smith.tab_alch'), 0x86efac, () => { this.tab = 'alchemy'; this.render(); }, '8.5px');
    this.closeLabel = closeBtn.getAt(2) as Phaser.GameObjects.Text;
    this.tabLabels.push(t1.getAt(2) as Phaser.GameObjects.Text, t2.getAt(2) as Phaser.GameObjects.Text, t3.getAt(2) as Phaser.GameObjects.Text);

    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [dim, panel, this.titleText, closeBtn, t1, t2, t3, this.content])
      .setScrollFactor(0).setDepth(76).setVisible(false);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.setVisible(true); this.refreshLabels(); this.render(); }
  hide(): void { this.open = false; this.root.setVisible(false); }
  refreshIfOpen(): void { if (this.open) { this.refreshLabels(); this.render(); } }

  private refreshLabels(): void {
    this.titleText.setText(t('smith.title'));
    this.closeLabel.setText(t('inv.close'));
    this.tabLabels[0].setText(t('smith.tab_up'));
    this.tabLabels[1].setText(t('smith.tab_forge'));
    this.tabLabels[2].setText(t('smith.tab_alch'));
  }

  private formatCost(cost: Partial<MaterialBag>): string {
    return Object.entries(cost)
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${t(`mat.${k as MaterialId}`)}: ${InventorySystem.getTotalMaterial(k as MaterialId)}/${v}`)
      .join('  •  ');
  }

  private render(): void {
    this.content.removeAll(true);
    if (this.tab === 'upgrade') this.renderUpgrade();
    else if (this.tab === 'forge') this.renderForge();
    else this.renderAlchemy();
  }

  private renderUpgrade(): void {
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);
    const slots: EquipSlot[] = ['mainHand', 'offHand', 'armor'];
    slots.forEach((slot, idx) => {
      const y = 120 + idx * 56;
      const item = InventorySystem.equipped[slot];
      const active = this.selectedSlot === slot;
      const box = makeSaoBox(this.scene, 158, y, 198, 46, active ? 0xfacc15 : 0x334155, 0.94)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { AudioManager.playUiClick(); this.selectedSlot = slot; this.render(); });
      add(box);
      add(makeSaoLabel(this.scene, 68, y - 19, t(`slot.${slot}`), '7.5px', '#94a3b8', true));
      add(makeSaoLabel(this.scene, 68, y - 6, item ? `${item.name} +${item.upgradeLevel}` : t('inv.empty'), '9px', item ? RARITY_META[item.rarity].color : '#64748b', true));
      if (item) add(makeSaoLabel(this.scene, 68, y + 7, formatGearStats(getEffectiveGearStats(item)), '7.5px', '#cbd5e1'));
    });

    const item = InventorySystem.equipped[this.selectedSlot];
    add(makeSaoBox(this.scene, 424, 182, 304, 182, 0xf4c542, 0.95));
    if (!item) {
      add(makeSaoLabel(this.scene, 290, 168, t('smith.need_equip'), '9px', '#94a3b8'));
      return;
    }
    add(makeSaoLabel(this.scene, 286, 102, `${item.name}  +${item.upgradeLevel} → +${Math.min(10, item.upgradeLevel + 1)}`, '10px', RARITY_META[item.rarity].color, true));
    if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) {
      add(makeSaoLabel(this.scene, 286, 148, t('smith.max_lvl'), '9.5px', '#facc15', true));
      return;
    }
    const before = getEffectiveGearStats(item);
    const after = getEffectiveGearStats({ ...item, upgradeLevel: item.upgradeLevel + 1 });
    add(makeSaoLabel(this.scene, 286, 126, `${t('smith.before')}: ${formatGearStats(before)}`, '8.5px', '#cbd5e1'));
    add(makeSaoLabel(this.scene, 286, 144, `${t('smith.after')}: ${formatGearStats(after)}`, '8.5px', '#86efac', true));
    const cost = getUpgradeCost(item.upgradeLevel);
    const affordable = InventorySystem.hasMaterials(cost);
    add(makeSaoLabel(this.scene, 286, 170, t('smith.req'), '8px', '#f4c542', true));
    add(makeSaoLabel(this.scene, 286, 186, this.formatCost(cost), '8px', affordable ? '#f1f5f9' : '#f87171').setWordWrapWidth(278));
    add(makeSaoLabel(this.scene, 286, 214, t('smith.vfx_hint'), '7.5px', '#38bdf8'));

    add(makeSaoButton(this.scene, 424, 248, 180, 26, affordable ? t('smith.btn_up') : t('smith.btn_need'), affordable ? 0x38bdf8 : 0x64748b, () => {
      const res = InventorySystem.upgradeEquipped(this.selectedSlot);
      if (res.ok) {
        AudioManager.playChestOpen();
        EventBus.emit('ui:toast', { message: `+${res.newLevel}!`, color: '#facc15' });
        this.render();
      } else {
        EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
      }
    }, '9px'));
  }

  private renderForge(): void {
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);
    ITEMS_CONFIG.specialRecipes.forEach((rec, idx) => {
      const y = 122 + idx * 66;
      const can = InventorySystem.hasMaterials(rec.cost);
      add(makeSaoBox(this.scene, 320, y, 514, 56, 0xc084fc, 0.94));
      add(makeSaoLabel(this.scene, 76, y - 22, `[${t('rarity.epic')}] ${rec.name}`, '9.5px', '#c084fc', true));
      add(makeSaoLabel(this.scene, 250, y - 21, rec.desc, '8px', '#e0fbfc'));
      add(makeSaoLabel(this.scene, 76, y + 1, this.formatCost(rec.cost), '8px', can ? '#e2e8f0' : '#f87171'));
      add(makeSaoButton(this.scene, 520, y, 96, 26, can ? t('smith.btn_forge') : t('smith.btn_lock'), can ? 0xc084fc : 0x64748b, () => {
        const res = InventorySystem.forgeSpecial(rec.id);
        if (res.ok) {
          AudioManager.playLinkStart();
          EventBus.emit('ui:toast', { message: `${rec.name}!`, color: '#c084fc' });
          this.render();
        } else {
          EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
        }
      }, '8.5px'));
    });
  }

  private renderAlchemy(): void {
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);
    add(makeSaoBox(this.scene, 320, 182, 444, 158, 0x86efac, 0.94));
    add(makeSaoLabel(this.scene, 120, 118, t('smith.alch_title'), '11px', '#86efac', true));
    add(makeSaoLabel(this.scene, 120, 144, t('smith.alch_stock', { cur: InventorySystem.potions, max: BALANCE.potion.maxCount }), '8.5px', '#f1f5f9'));
    const can = InventorySystem.hasMaterials(ITEMS_CONFIG.alchemy.cost) && InventorySystem.potions < BALANCE.potion.maxCount;
    add(makeSaoLabel(this.scene, 120, 172, this.formatCost(ITEMS_CONFIG.alchemy.cost), '9px', can ? '#86efac' : '#f87171', true));
    add(makeSaoButton(this.scene, 320, 224, 194, 28, can ? t('smith.alch_btn') : t('smith.alch_unavail'), can ? 0x22c55e : 0x64748b, () => {
      const res = InventorySystem.brewPotion();
      if (res.ok) {
        AudioManager.playPotionDrink();
        EventBus.emit('ui:toast', { message: '+1 HP Potion!', color: '#86efac' });
        this.render();
      } else {
        EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
      }
    }, '9px'));
  }

  destroy(): void { this.root.destroy(); }
}
