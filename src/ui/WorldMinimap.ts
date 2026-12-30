import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { GAME_WIDTH, type ZoneId } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import type { MinimapUpdatePayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { UI_FONT } from './UiHelpers';

export class WorldMinimap {
  private readonly staticG: Phaser.GameObjects.Graphics;
  private readonly dynamicG: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private lastCacheKey = '';
  private lastData?: MinimapUpdatePayload;

  constructor(scene: Phaser.Scene) {
    this.staticG = scene.add.graphics().setScrollFactor(0).setDepth(20);
    this.dynamicG = scene.add.graphics().setScrollFactor(0).setDepth(21);
    const { marginRight, marginTop, width } = WORLD_CONFIG.minimap;
    this.label = scene.add
      .text(GAME_WIDTH - marginRight - width / 2, marginTop + WORLD_CONFIG.minimap.height + 3, '', {
        fontFamily: UI_FONT,
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#cbd5e1',
        stroke: '#050811',
        strokeThickness: 2,
        backgroundColor: '#0b1224dd',
        padding: { x: 5, y: 1 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(21);
  }

  refreshLang(): void {
    this.lastCacheKey = '';
    if (this.lastData) this.draw(this.lastData);
  }

  private drawStaticLayer(data: MinimapUpdatePayload, ox: number, oy: number, sx: number, sy: number): void {
    const g = this.staticG;
    g.clear();
    const { width, height, padding } = WORLD_CONFIG.minimap;
    const innerW = width - padding * 2;
    const innerH = height - padding * 2;
    const px = (tx: number) => ox + padding + tx * sx;
    const py = (ty: number) => oy + padding + ty * sy;

    g.fillStyle(0x02040a, 0.55).fillRect(ox + 2, oy + 2, width, height);
    g.fillStyle(BALANCE.colors.minimapBg, 0.92).fillRect(ox, oy, width, height);
    g.lineStyle(1.5, BALANCE.colors.minimapBorder, 0.85).strokeRect(ox + 0.5, oy + 0.5, width - 1, height - 1);

    if (data.zone === 'TOWN') {
      const cfg = WORLD_CONFIG.town;
      g.fillStyle(0x2a4526, 0.88).fillRect(ox + padding, oy + padding, innerW, innerH);
      g.fillStyle(0x64748b, 0.92).fillRect(
        px(cfg.plaza.x1),
        py(cfg.plaza.y1),
        (cfg.plaza.x2 - cfg.plaza.x1) * sx,
        (cfg.plaza.y2 - cfg.plaza.y1) * sy,
      );
      g.fillStyle(0x38bdf8, 1).fillRect(px(cfg.northExit.x1), py(0), 3 * sx, 3);
      g.fillStyle(0xfacc15, 1).fillCircle(px(cfg.blacksmith.tx + 0.5), py(cfg.blacksmith.ty + 0.5), 3.4);
      g.fillStyle(0x22c55e, 1).fillCircle(px(cfg.fountain.tx + 0.5), py(cfg.fountain.ty + 0.5), 3.6);
      g.fillStyle(0x38bdf8, 1).fillCircle(px(cfg.teleportGate.tx + 0.5), py(cfg.teleportGate.ty + 0.5), 3.4);
      this.label.setText(t('minimap.town'));
    } else if (data.zone === 'FIELD') {
      g.fillStyle(0x243b24, 0.88).fillRect(ox + padding, oy + padding, innerW, innerH);
      g.fillStyle(0x8a6d4b, 0.92);
      for (const p of data.pathCoords) {
        g.fillRect(px(p.x), py(p.y), Math.max(2, sx * 2), Math.max(2, sy * 2));
      }
      if (data.townGate) g.fillStyle(0x22d3ee, 1).fillRect(px(data.townGate.x) - 3, py(data.townGate.y) - 2, 6, 4);
      if (data.bossGate) g.fillStyle(0xe63946, 1).fillRect(px(data.bossGate.x) - 3, py(data.bossGate.y) - 2, 6, 4);
      this.label.setText(t('minimap.field'));
    } else {
      g.fillStyle(0x231a24, 0.92).fillRect(ox + padding, oy + padding, innerW, innerH);
      g.lineStyle(1, 0xe63946, 0.75).strokeRect(ox + padding + 1, oy + padding + 1, innerW - 2, innerH - 2);
      this.label.setText(t('minimap.boss'));
    }
  }

  draw(data: MinimapUpdatePayload): void {
    this.lastData = data;
    const { marginRight, marginTop, width, height, padding } = WORLD_CONFIG.minimap;
    const ox = GAME_WIDTH - marginRight - width;
    const oy = marginTop;
    const sx = (width - padding * 2) / Math.max(1, data.cols);
    const sy = (height - padding * 2) / Math.max(1, data.rows);
    const px = (tx: number) => ox + padding + tx * sx;
    const py = (ty: number) => oy + padding + ty * sy;

    const key: `${ZoneId}:${number}:${number}:${number}` = `${data.zone}:${data.cols}:${data.rows}:${data.pathCoords.length}`;
    if (key !== this.lastCacheKey) {
      this.lastCacheKey = key;
      this.drawStaticLayer(data, ox, oy, sx, sy);
    }

    const g = this.dynamicG;
    g.clear();
    if (data.zone === 'FIELD') {
      g.fillStyle(0xfef08a, 0.95);
      for (const o of data.ores) g.fillCircle(px(o.x + 0.5), py(o.y + 0.5), 1.8);
      for (const c of data.camps) {
        const color = !c.alive ? 0x64748b : c.isElite ? 0xc084fc : 0xf97316;
        g.fillStyle(color, c.alive ? 1 : 0.65).fillCircle(px(c.x + 0.5), py(c.y + 0.5), c.isElite ? 3.6 : 2.7);
      }
    }
    g.fillStyle(0xffffff, 1).fillCircle(px(data.playerTx), py(data.playerTy), 2.6);
  }

  destroy(): void {
    this.staticG.destroy();
    this.dynamicG.destroy();
    this.label.destroy();
  }
}
