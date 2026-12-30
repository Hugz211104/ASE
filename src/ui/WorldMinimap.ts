import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { GAME_WIDTH } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import type { MinimapUpdatePayload } from '../core/EventBus';
import { t } from '../core/I18n';

/**
 * Diablo / PoE2 Fog-of-War Exploration Minimap.
 * Field starts shrouded in dark fog and smoothly uncovers terrain, winding roads,
 * camps, shrines, ores, and gates only as the player explores!
 */
export class WorldMinimap {
  private readonly staticG: Phaser.GameObjects.Graphics;
  private readonly fogG: Phaser.GameObjects.Graphics;
  private readonly dynamicG: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private lastMapId = '';
  private drawnMask?: Uint8Array;
  private pathSet = new Set<number>();
  private lastData?: MinimapUpdatePayload;

  constructor(scene: Phaser.Scene) {
    this.staticG = scene.add.graphics().setScrollFactor(0).setDepth(20);
    this.fogG = scene.add.graphics().setScrollFactor(0).setDepth(20.5);
    this.dynamicG = scene.add.graphics().setScrollFactor(0).setDepth(21);
    const { marginRight, marginTop, width } = WORLD_CONFIG.minimap;
    this.label = scene.add
      .text(GAME_WIDTH - marginRight - width / 2, marginTop + WORLD_CONFIG.minimap.height + 3, '', {
        fontFamily: '"Pixelify Sans", "Courier New", monospace',
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#fef3c7',
        stroke: '#1c1231',
        strokeThickness: 2,
        backgroundColor: '#1a132cee',
        padding: { x: 6, y: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(21);
  }

  refreshLang(): void {
    this.lastMapId = '';
    if (this.lastData) this.draw(this.lastData);
  }

  private resetMapFrame(data: MinimapUpdatePayload, ox: number, oy: number, sx: number, sy: number): void {
    this.staticG.clear();
    this.fogG.clear();
    const { width, height, padding } = WORLD_CONFIG.minimap;
    const innerW = width - padding * 2;
    const innerH = height - padding * 2;
    const px = (tx: number) => ox + padding + tx * sx;
    const py = (ty: number) => oy + padding + ty * sy;

    // Outer frame + dark Fog-of-War background
    this.staticG.fillStyle(0x02040a, 0.65).fillRect(ox + 2, oy + 2, width, height);
    this.staticG.fillStyle(BALANCE.colors.minimapBg, 0.94).fillRect(ox, oy, width, height);
    this.staticG.lineStyle(1.5, BALANCE.colors.minimapBorder, 0.88).strokeRect(ox + 0.5, oy + 0.5, width - 1, height - 1);

    this.pathSet.clear();
    for (const p of data.pathCoords) {
      this.pathSet.add(p.y * data.cols + p.x);
    }

    if (data.zone === 'TOWN') {
      const cfg = WORLD_CONFIG.town;
      this.staticG.fillStyle(0x2a4526, 0.88).fillRect(ox + padding, oy + padding, innerW, innerH);
      this.staticG.fillStyle(0x64748b, 0.92).fillRect(
        px(cfg.plaza.x1),
        py(cfg.plaza.y1),
        (cfg.plaza.x2 - cfg.plaza.x1) * sx,
        (cfg.plaza.y2 - cfg.plaza.y1) * sy,
      );
      this.staticG.fillStyle(0x38bdf8, 1).fillRect(px(cfg.northExit.x1), py(0), 3 * sx, 3);
      this.staticG.fillStyle(0xfacc15, 1).fillCircle(px(cfg.blacksmith.tx + 0.5), py(cfg.blacksmith.ty + 0.5), 3.4);
      this.staticG.fillStyle(0x22c55e, 1).fillCircle(px(cfg.fountain.tx + 0.5), py(cfg.fountain.ty + 0.5), 3.6);
      this.staticG.fillStyle(0x38bdf8, 1).fillCircle(px(cfg.teleportGate.tx + 0.5), py(cfg.teleportGate.ty + 0.5), 3.4);
      this.label.setText(t('minimap.town'));
      this.drawnMask = undefined;
    } else if (data.zone === 'FIELD') {
      // Unexplored dark shroud! Tiles appear ONLY as exploredGrid marks them discovered!
      this.staticG.fillStyle(0x060a14, 0.96).fillRect(ox + padding, oy + padding, innerW, innerH);
      this.drawnMask = new Uint8Array(data.cols * data.rows);
      this.label.setText(`${t('minimap.field')} • 0%`);
    } else {
      this.staticG.fillStyle(0x231a24, 0.92).fillRect(ox + padding, oy + padding, innerW, innerH);
      this.staticG.lineStyle(1, 0xe63946, 0.75).strokeRect(ox + padding + 1, oy + padding + 1, innerW - 2, innerH - 2);
      this.label.setText(t('minimap.boss'));
      this.drawnMask = undefined;
    }
  }

  private paintNewlyRevealed(data: MinimapUpdatePayload, ox: number, oy: number, sx: number, sy: number): void {
    const explored = data.exploredGrid;
    if (!explored || !this.drawnMask) return;
    const { padding } = WORLD_CONFIG.minimap;
    const cols = data.cols;
    const rows = data.rows;
    const floorCol = data.biomeFloorColor ?? 0x243b24;
    const pathCol = data.biomePathColor ?? 0x8a6d4b;
    const cellW = Math.ceil(sx + 0.35);
    const cellH = Math.ceil(sy + 0.35);

    const solid = data.solidGrid;
    for (let y = 0; y < rows; y += 1) {
      const rowOff = y * cols;
      const py = oy + padding + y * sy;
      const solidRow = solid?.[y];
      for (let x = 0; x < cols; x += 1) {
        const idx = rowOff + x;
        if (!explored[idx] || this.drawnMask[idx]) continue;
        this.drawnMask[idx] = 1;
        const isWall = solidRow ? solidRow[x] : false;
        if (isWall) {
          // PoE2-style crisp dark slate maze walls contrasting against lit corridors
          this.fogG.fillStyle(0x161b2e, 0.92);
          this.fogG.fillRect(ox + padding + x * sx, py, cellW, cellH);
        } else {
          const isPath = this.pathSet.has(idx);
          this.fogG.fillStyle(isPath ? pathCol : floorCol, isPath ? 0.96 : 0.92);
          this.fogG.fillRect(ox + padding + x * sx, py, cellW, cellH);
        }
      }
    }

    if (data.exploredPct !== undefined) {
      this.label.setText(`${t('minimap.field')} • ${data.exploredPct}%`);
    }
  }

  private isRevealed(data: MinimapUpdatePayload, tx: number, ty: number): boolean {
    if (data.zone !== 'FIELD' || !data.exploredGrid) return true;
    const x = Math.max(0, Math.min(data.cols - 1, Math.round(tx)));
    const y = Math.max(0, Math.min(data.rows - 1, Math.round(ty)));
    return data.exploredGrid[y * data.cols + x] === 1;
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

    const mapKey = data.mapId ?? `${data.zone}:${data.cols}:${data.rows}:${data.pathCoords.length}`;
    if (mapKey !== this.lastMapId) {
      this.lastMapId = mapKey;
      this.resetMapFrame(data, ox, oy, sx, sy);
    }

    if (data.zone === 'FIELD') {
      this.paintNewlyRevealed(data, ox, oy, sx, sy);
    }

    const g = this.dynamicG;
    g.clear();
    if (data.zone === 'FIELD') {
      // Only show discovered gates, shrines, ores, and monster camps!
      if (data.townGate && this.isRevealed(data, data.townGate.x, data.townGate.y)) {
        g.fillStyle(0x22d3ee, 1).fillRect(px(data.townGate.x) - 3, py(data.townGate.y) - 2, 6, 4);
      }
      if (data.bossGate && this.isRevealed(data, data.bossGate.x, data.bossGate.y)) {
        g.fillStyle(0xe63946, 1).fillRect(px(data.bossGate.x) - 3, py(data.bossGate.y) - 2, 6, 4);
      }
      if (data.shrines) {
        g.fillStyle(0x38bdf8, 1);
        for (const s of data.shrines) {
          if (this.isRevealed(data, s.x, s.y)) {
            g.fillCircle(px(s.x + 0.5), py(s.y + 0.5), 2.8);
          }
        }
      }
      g.fillStyle(0xfef08a, 0.95);
      for (const o of data.ores) {
        if (this.isRevealed(data, o.x, o.y)) g.fillCircle(px(o.x + 0.5), py(o.y + 0.5), 1.8);
      }
      for (const c of data.camps) {
        if (!this.isRevealed(data, c.x, c.y)) continue;
        const color = !c.alive ? 0x64748b : c.isElite ? 0xc084fc : 0xf97316;
        g.fillStyle(color, c.alive ? 1 : 0.65).fillCircle(px(c.x + 0.5), py(c.y + 0.5), c.isElite ? 3.6 : 2.7);
      }
    }
    // Player dot + subtle radar ring
    const ppx = px(data.playerTx);
    const ppy = py(data.playerTy);
    g.lineStyle(1, 0x38bdf8, 0.55).strokeCircle(ppx, ppy, 5.2);
    g.fillStyle(0xffffff, 1).fillCircle(ppx, ppy, 2.5);
  }

  destroy(): void {
    this.staticG.destroy();
    this.fogG.destroy();
    this.dynamicG.destroy();
    this.label.destroy();
  }
}
