import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { EventBus } from '../core/EventBus';
import { InventorySystem } from '../items/InventorySystem';
import { ALL_MATERIALS, type GearItem } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
import { makeSaoButton, makeSaoLabel, makeSaoPanel } from './UiHelpers';

export class InventoryOverlay {
  private readonly root: Phaser.GameObjects.Container;
  private readonly content: Phaser.GameObjects.Container;
  private open = false;
  private tab: 'gear' | 'materials' = 'gear';
  private selectedId?: string;

  constructor(private readonly scene: Phaser.Scene, private readonly onClose: () => void) {
    const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.65).setInteractive();
    const panel = makeSaoPanel(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 560, 300, 0x4cc9f0, 0.96);
    const title = makeSaoLabel(scene, 56, 38, 'INVENTORY & EQUIPMENT', '11px', '#4cc9f0', true);
    const closeBtn = makeSaoButton(scene, 558, 44, 52, 18, 'CLOSE', 0xe63946, () => this.onClose(), '7px');
    const gearTab = makeSaoButton(scene, 308, 44, 92, 18, 'GEAR', 0x38bdf8, () => { this.tab = 'gear'; this.render(); }, '7px');
    const matTab = makeSaoButton(scene, 408, 44, 96, 18, 'MATERIALS', 0x86efac, () => { this.tab = 'materials'; this.render(); }, '7px');
    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [dim, panel, title, closeBtn, gearTab, matTab, this.content])
      .setScrollFactor(0).setDepth(75).setVisible(false);
  }

  get isOpen(): boolean { return this.open; }

  show(): void {
    this.open = true;
    this.root.setVisible(true);
    this.render();
  }

  hide(): void {
    this.open = false;
    this.root.setVisible(false);
  }

  refreshIfOpen(): void {
    if (this.open) this.render();
  }

  private render(): void {
    this.content.removeAll(true);
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);

    // Left column: Equipped slots + Computed Stats
    const eq = InventorySystem.equipped;
    const slots: Array<{ key: 'mainHand' | 'offHand' | 'armor'; label: string; item: GearItem | null; locked?: boolean }> = [
      { key: 'mainHand', label: 'MAIN HAND', item: eq.mainHand },
      { key: 'offHand', label: 'OFF HAND', item: eq.offHand, locked: !InventorySystem.dualBladesUnlocked },
      { key: 'armor', label: 'ARMOR', item: eq.armor },
    ];
    slots.forEach((s, idx) => {
      const y = 76 + idx * 46;
      const border = s.locked ? 0x475569 : s.item ? RARITY_META[s.item.rarity].tint : 0x334155;
      add(makeSaoPanel(this.scene, 148, y + 12, 184, 38, border, 0.9));
      add(makeSaoLabel(this.scene, 62, y - 4, s.label, '6.5px', '#94a3b8', true));
      if (s.locked) {
        add(makeSaoLabel(this.scene, 62, y + 8, '[LOCKED] Clear F1 or Forge', '7px', '#64748b'));
      } else if (s.item) {
        const lvl = s.item.upgradeLevel > 0 ? ` +${s.item.upgradeLevel}` : '';
        add(makeSaoLabel(this.scene, 62, y + 6, `${s.item.name}${lvl}`, '8px', RARITY_META[s.item.rarity].color, true));
        add(makeSaoLabel(this.scene, 62, y + 18, formatGearStats(getEffectiveGearStats(s.item)), '6.5px', '#cbd5e1'));
      } else {
        add(makeSaoLabel(this.scene, 62, y + 10, '(Empty)', '7.5px', '#64748b'));
      }
    });

    const st = InventorySystem.getComputedStats();
    add(makeSaoPanel(this.scene, 148, 260, 184, 88, 0x38bdf8, 0.9));
    add(makeSaoLabel(this.scene, 62, 222, 'TOTAL STATS', '7.5px', '#4cc9f0', true));
    add(makeSaoLabel(this.scene, 62, 236, [
      `ATK   : ${st.atk}${st.dualBladesActive ? ' (DUAL)' : ''}`,
      `MAX HP: ${st.maxHp}`,
      `CRIT  : ${Math.round(st.critChance * 100)}%`,
      `GUARD : ${st.maxGuard}`,
      `CDR   : ${Math.round(st.cdr * 100)}%  PARRY: ${st.parryWindowMs}ms`,
    ].join('\n'), '7px', '#e2e8f0').setLineSpacing(3));

    // Right column divider
    add(this.scene.add.rectangle(250, 188, 1, 244, 0x334155));

    if (this.tab === 'materials') {
      add(makeSaoLabel(this.scene, 262, 66, 'MATERIALS (STASHED vs TRIP)', '8px', '#86efac', true));
      ALL_MATERIALS.forEach((id, idx) => {
        const y = 92 + idx * 38;
        const meta = MATERIAL_META[id];
        add(makeSaoPanel(this.scene, 420, y + 8, 316, 30, meta.tint, 0.88));
        add(this.scene.add.rectangle(278, y + 8, 10, 10, meta.tint));
        add(makeSaoLabel(this.scene, 290, y + 2, meta.label, '8px', meta.color, true));
        add(makeSaoLabel(this.scene, 420, y + 2, `STASH: ${InventorySystem.stashedMaterials[id]}`, '7.5px', '#e2e8f0'));
        add(makeSaoLabel(this.scene, 498, y + 2, `TRIP: ${InventorySystem.tripMaterials[id]}`, '7.5px', '#fde68a'));
      });
      return;
    }

    // GEAR tab (grid up to 24 items)
    add(makeSaoLabel(this.scene, 262, 64, `GEAR BAG (${InventorySystem.bag.length}/${ITEMS_CONFIG.maxBagSize})`, '7.5px', '#38bdf8', true));
    const bag = InventorySystem.bag;
    const cols = 6;
    for (let i = 0; i < ITEMS_CONFIG.maxBagSize; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = 286 + col * 53;
      const cy = 96 + row * 38;
      const item = bag[i];
      const isSel = item && item.id === this.selectedId;
      const box = this.scene.add.rectangle(cx, cy, 48, 32, item ? 0x131d33 : 0x0d1424, 0.95)
        .setStrokeStyle(isSel ? 2 : 1, isSel ? 0xfacc15 : item ? RARITY_META[item.rarity].tint : 0x1e293b);
      add(box);
      if (item) {
        box.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          AudioManager.playUiClick();
          this.selectedId = item.id;
          this.render();
        });
        const slotShort = item.slot === 'mainHand' ? 'SWD' : item.slot === 'offHand' ? 'OFF' : 'ARM';
        const lvl = item.upgradeLevel > 0 ? `+${item.upgradeLevel}` : '';
        add(makeSaoLabel(this.scene, cx - 20, cy - 12, `${slotShort}${lvl}`, '6px', RARITY_META[item.rarity].color, true));
        add(makeSaoLabel(this.scene, cx - 20, cy + 0, item.name.slice(0, 8), '6px', '#cbd5e1'));
      }
    }

    // Selected item detail & actions
    const sel = bag.find((x) => x.id === this.selectedId);
    add(makeSaoPanel(this.scene, 420, 266, 316, 74, sel ? RARITY_META[sel.rarity].tint : 0x334155, 0.92));
    if (!sel) {
      add(makeSaoLabel(this.scene, 272, 258, 'Click any item in the bag to inspect,\nEquip, or Salvage into materials.', '7.5px', '#64748b'));
      return;
    }
    const meta = RARITY_META[sel.rarity];
    const lvl = sel.upgradeLevel > 0 ? ` +${sel.upgradeLevel}` : '';
    add(makeSaoLabel(this.scene, 270, 236, `[${meta.label}] ${sel.name}${lvl}`, '8px', meta.color, true));
    add(makeSaoLabel(this.scene, 270, 250, formatGearStats(getEffectiveGearStats(sel)), '7px', '#e2e8f0'));
    const cur = InventorySystem.equipped[sel.slot];
    add(makeSaoLabel(this.scene, 270, 262, cur ? `vs ${cur.name}: ${formatGearStats(getEffectiveGearStats(cur))}` : 'Slot empty', '6.5px', '#94a3b8'));

    const oreBack = meta.salvageOre + Math.floor(sel.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
    add(makeSaoButton(this.scene, 330, 286, 98, 20, 'EQUIP', 0x38bdf8, () => {
      const res = InventorySystem.equipFromBag(sel.id);
      if (!res.ok) EventBus.emit('ui:toast', { message: res.reason ?? 'Cannot equip', color: '#f87171' });
      else { this.selectedId = undefined; AudioManager.playChestOpen(); this.render(); }
    }, '7.5px'));
    add(makeSaoButton(this.scene, 470, 286, 148, 20, `SALVAGE (+${oreBack}O +${meta.salvageCrystal}C)`, 0xf97316, () => {
      const res = InventorySystem.salvageFromBag(sel.id);
      if (res) {
        this.selectedId = undefined;
        EventBus.emit('ui:toast', { message: `Salvaged: +${res.ore} Ore${res.crystal ? ` +${res.crystal} Crystal` : ''}`, color: '#fde68a' });
        this.render();
      }
    }, '6.5px'));
  }

  destroy(): void {
    this.root.destroy();
  }
}
