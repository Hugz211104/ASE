import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { ALL_MATERIALS, type GearItem } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
import { makeSaoBox, makeSaoButton, makeSaoLabel, makeSaoPanel } from './UiHelpers';

export class InventoryOverlay {
  private readonly root: Phaser.GameObjects.Container;
  private readonly content: Phaser.GameObjects.Container;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly closeLabel: Phaser.GameObjects.Text;
  private readonly gearTabLabel: Phaser.GameObjects.Text;
  private readonly matTabLabel: Phaser.GameObjects.Text;
  private open = false;
  private tab: 'gear' | 'materials' = 'gear';
  private selectedId?: string;

  constructor(private readonly scene: Phaser.Scene, private readonly onClose: () => void) {
    const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.7).setInteractive();
    const panel = makeSaoPanel(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 576, 308, 0x4cc9f0, 0.97);
    this.titleText = makeSaoLabel(scene, 48, 34, t('inv.title'), '11.5px', '#4cc9f0', true);
    const closeBtn = makeSaoButton(scene, 566, 42, 60, 20, t('inv.close'), 0xe63946, () => this.onClose(), '8.5px');
    const gearTab = makeSaoButton(scene, 308, 42, 96, 20, t('inv.tab_gear'), 0x38bdf8, () => { this.tab = 'gear'; this.render(); }, '8.5px');
    const matTab = makeSaoButton(scene, 412, 42, 104, 20, t('inv.tab_mat'), 0x86efac, () => { this.tab = 'materials'; this.render(); }, '8.5px');
    this.closeLabel = closeBtn.getAt(2) as Phaser.GameObjects.Text;
    this.gearTabLabel = gearTab.getAt(2) as Phaser.GameObjects.Text;
    this.matTabLabel = matTab.getAt(2) as Phaser.GameObjects.Text;

    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [dim, panel, this.titleText, closeBtn, gearTab, matTab, this.content])
      .setScrollFactor(0).setDepth(75).setVisible(false);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.setVisible(true); this.refreshLabels(); this.render(); }
  hide(): void { this.open = false; this.root.setVisible(false); }
  refreshIfOpen(): void { if (this.open) { this.refreshLabels(); this.render(); } }

  private refreshLabels(): void {
    this.titleText.setText(t('inv.title'));
    this.closeLabel.setText(t('inv.close'));
    this.gearTabLabel.setText(t('inv.tab_gear'));
    this.matTabLabel.setText(t('inv.tab_mat'));
  }

  private render(): void {
    this.content.removeAll(true);
    const add = (o: Phaser.GameObjects.GameObject) => this.content.add(o);

    const eq = InventorySystem.equipped;
    const slots: Array<{ key: 'mainHand' | 'offHand' | 'armor'; item: GearItem | null; locked?: boolean }> = [
      { key: 'mainHand', item: eq.mainHand },
      { key: 'offHand', item: eq.offHand, locked: !InventorySystem.dualBladesUnlocked },
      { key: 'armor', item: eq.armor },
    ];
    slots.forEach((s, idx) => {
      const y = 74 + idx * 46;
      const border = s.locked ? 0x475569 : s.item ? RARITY_META[s.item.rarity].tint : 0x334155;
      add(makeSaoBox(this.scene, 144, y + 12, 192, 40, border, 0.94));
      add(makeSaoLabel(this.scene, 54, y - 6, t(`slot.${s.key}`), '7.5px', '#94a3b8', true));
      if (s.locked) {
        add(makeSaoLabel(this.scene, 54, y + 8, t('inv.locked'), '8px', '#64748b'));
      } else if (s.item) {
        const lvl = s.item.upgradeLevel > 0 ? ` +${s.item.upgradeLevel}` : '';
        add(makeSaoLabel(this.scene, 54, y + 5, `${s.item.name}${lvl}`, '9px', RARITY_META[s.item.rarity].color, true));
        add(makeSaoLabel(this.scene, 54, y + 18, formatGearStats(getEffectiveGearStats(s.item)), '7.5px', '#cbd5e1'));
      } else {
        add(makeSaoLabel(this.scene, 54, y + 9, t('inv.empty'), '8px', '#64748b'));
      }
    });

    const st = InventorySystem.getComputedStats();
    add(makeSaoBox(this.scene, 144, 263, 192, 92, 0x38bdf8, 0.94));
    add(makeSaoLabel(this.scene, 54, 220, t('inv.total_stats'), '8.5px', '#4cc9f0', true));
    add(makeSaoLabel(this.scene, 54, 236, [
      `${t('hud.atk')}   : ${st.atk}${st.dualBladesActive ? ` ${t('hud.dual')}` : ''}`,
      `MAX HP : ${st.maxHp}`,
      `${t('hud.crit')}     : ${Math.round(st.critChance * 100)}%   GUARD: ${st.maxGuard}`,
      `CDR    : ${Math.round(st.cdr * 100)}%   PARRY: ${st.parryWindowMs}ms`,
    ].join('\n'), '8px', '#e2e8f0').setLineSpacing(3));

    add(this.scene.add.rectangle(248, 190, 1, 250, 0x334155));

    if (this.tab === 'materials') {
      add(makeSaoLabel(this.scene, 260, 62, t('inv.mat_header'), '9px', '#86efac', true));
      ALL_MATERIALS.forEach((id, idx) => {
        const y = 92 + idx * 40;
        const meta = MATERIAL_META[id];
        add(makeSaoBox(this.scene, 424, y + 8, 328, 32, meta.tint, 0.92));
        add(this.scene.add.rectangle(274, y + 8, 11, 11, meta.tint));
        add(makeSaoLabel(this.scene, 286, y + 1, t(`mat.${id}`), '9px', meta.color, true));
        add(makeSaoLabel(this.scene, 412, y + 1, `${t('inv.stash')}: ${InventorySystem.stashedMaterials[id]}`, '8.5px', '#f1f5f9'));
        add(makeSaoLabel(this.scene, 500, y + 1, `${t('inv.trip')}: ${InventorySystem.tripMaterials[id]}`, '8.5px', '#fde047'));
      });
      return;
    }

    add(makeSaoLabel(this.scene, 260, 61, t('inv.bag_header', { cur: InventorySystem.bag.length, max: ITEMS_CONFIG.maxBagSize }), '8.5px', '#38bdf8', true));
    const bag = InventorySystem.bag;
    const cols = 6;
    for (let i = 0; i < ITEMS_CONFIG.maxBagSize; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = 286 + col * 55;
      const cy = 94 + row * 38;
      const item = bag[i];
      const isSel = item && item.id === this.selectedId;
      const box = this.scene.add.rectangle(cx, cy, 50, 32, item ? 0x152238 : 0x0d1424, 0.95)
        .setStrokeStyle(isSel ? 2 : 1.1, isSel ? 0xfacc15 : item ? RARITY_META[item.rarity].tint : 0x1e293b);
      add(box);
      if (item) {
        box.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          AudioManager.playUiClick();
          this.selectedId = item.id;
          this.render();
        });
        const slotShort = item.slot === 'mainHand' ? 'KIẾM' : item.slot === 'offHand' ? 'PHỤ' : 'GIÁP';
        const lvl = item.upgradeLevel > 0 ? `+${item.upgradeLevel}` : '';
        add(makeSaoLabel(this.scene, cx - 22, cy - 13, `${slotShort}${lvl}`, '7px', RARITY_META[item.rarity].color, true));
        add(makeSaoLabel(this.scene, cx - 22, cy - 1, item.name.slice(0, 7), '7px', '#e2e8f0'));
      }
    }

    const sel = bag.find((x) => x.id === this.selectedId);
    add(makeSaoBox(this.scene, 424, 268, 328, 78, sel ? RARITY_META[sel.rarity].tint : 0x334155, 0.95));
    if (!sel) {
      add(makeSaoLabel(this.scene, 270, 252, t('inv.pick_hint'), '8.5px', '#94a3b8'));
      return;
    }
    const meta = RARITY_META[sel.rarity];
    const lvl = sel.upgradeLevel > 0 ? ` +${sel.upgradeLevel}` : '';
    add(makeSaoLabel(this.scene, 268, 233, `[${t(`rarity.${sel.rarity}`)}] ${sel.name}${lvl}`, '9px', meta.color, true));
    add(makeSaoLabel(this.scene, 268, 248, formatGearStats(getEffectiveGearStats(sel)), '8px', '#f1f5f9'));
    const cur = InventorySystem.equipped[sel.slot];
    add(makeSaoLabel(this.scene, 268, 261, cur ? `vs ${cur.name}: ${formatGearStats(getEffectiveGearStats(cur))}` : t('inv.empty'), '7.5px', '#94a3b8'));

    const oreBack = meta.salvageOre + Math.floor(sel.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
    add(makeSaoButton(this.scene, 330, 289, 112, 22, t('inv.equip'), 0x38bdf8, () => {
      const res = InventorySystem.equipFromBag(sel.id);
      if (!res.ok) EventBus.emit('ui:toast', { message: res.reason ?? 'Cannot equip', color: '#f87171' });
      else { this.selectedId = undefined; AudioManager.playChestOpen(); this.render(); }
    }, '8.5px'));
    add(makeSaoButton(this.scene, 482, 289, 168, 22, t('inv.salvage', { ore: oreBack, cry: meta.salvageCrystal }), 0xf97316, () => {
      const res = InventorySystem.salvageFromBag(sel.id);
      if (res) {
        this.selectedId = undefined;
        EventBus.emit('ui:toast', { message: `+${res.ore} ${t('mat.iron_ore')}${res.crystal ? ` +${res.crystal} ${t('mat.crystal_shard')}` : ''}`, color: '#fde68a' });
        this.render();
      }
    }, '8px'));
  }

  destroy(): void { this.root.destroy(); }
}
