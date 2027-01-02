import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { HAVENFALL_BUILDINGS, HAVENFALL_STALLS } from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';
import type { MinimapUpdatePayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { MobileInput } from '../core/MobileInput';
import { getScenicPlayableByMapId } from '../world/ScenicPlayableMaps';
import { isGuildHallMapId } from '../world/GuildHallInteriorData';
import { buildScenicGrid } from '../world/ScenicTilemapLayout';

/**
 * Diablo / PoE2 Fog-of-War Exploration Minimap.
 * Anchored dynamically to the true top-right edge of the expanded edge-to-edge screen.
 */
export class WorldMinimap {
  private readonly scene: Phaser.Scene;
  private readonly staticG: Phaser.GameObjects.Graphics;
  private readonly fogG: Phaser.GameObjects.Graphics;
  private readonly dynamicG: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private lastMapId = '';
  private drawnMask?: Uint8Array;
  private pathSet = new Set<number>();
  private lastData?: MinimapUpdatePayload;

  private readonly onResize = (): void => {
    this.lastMapId = '';
    if (this.lastData) this.draw(this.lastData);
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.staticG = scene.add.graphics().setScrollFactor(0).setDepth(20);
    this.fogG = scene.add.graphics().setScrollFactor(0).setDepth(20.5);
    this.dynamicG = scene.add.graphics().setScrollFactor(0).setDepth(21);
    const dim = this.getMetrics();
    this.label = scene.add
      .text(dim.ox + dim.width / 2, dim.oy + dim.height + 5, '', {
        fontFamily: '"Pixelify Sans", "Courier New", monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef3c7',
        stroke: '#1c1231',
        strokeThickness: 2,
        backgroundColor: '#1a132cf0',
        padding: { x: 6, y: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(21);
    scene.scale.on('resize', this.onResize);
  }

  private getMetrics(): { ox: number; oy: number; width: number; height: number; padding: number } {
    const cfg = WORLD_CONFIG.minimap;
    const compact = MobileInput.enabled || this.scene.scale.height < 350;
    const width = compact ? 74 : cfg.width;
    const height = compact ? 74 : cfg.height;
    const marginRight = compact ? 8 : cfg.marginRight;
    const marginTop = compact ? 6 : cfg.marginTop;
    const ox = Math.max(8, this.scene.scale.width - marginRight - width);
    return { ox, oy: marginTop, width, height, padding: cfg.padding };
  }

  refreshLang(): void {
    this.lastMapId = '';
    if (this.lastData) this.draw(this.lastData);
  }

  private resetMapFrame(data: MinimapUpdatePayload, ox: number, oy: number, sx: number, sy: number, width: number, height: number, padding: number): void {
    this.staticG.clear();
    this.fogG.clear();
    this.label.setPosition(ox + width / 2, oy + height + 5);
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
      if (isGuildHallMapId(data.mapId)) {
        this.staticG.fillStyle(0x3b2416, 0.95).fillRect(ox + padding, oy + padding, innerW, innerH);
        this.staticG.fillStyle(0x7f1d1d, 0.95).fillRect(px(10), py(3), 12 * sx, 3 * sy);
        this.staticG.fillStyle(0xfacc15, 1).fillCircle(px(16), py(4.5), 3.4);
        this.staticG.fillStyle(0x38bdf8, 1).fillCircle(px(4.5), py(5.5), 2.8);
        this.staticG.fillStyle(0x93c5fd, 1).fillCircle(px(26), py(8.5), 2.8);
        this.staticG.fillStyle(0xfacc15, 1).fillRect(px(14.5), py(data.rows - 2), 3 * sx, 3);
        this.label.setText('HỘI MẠO HIỂM GIẢ');
        this.drawnMask = undefined;
        return;
      }
      const cfg = WORLD_CONFIG.town;
      this.staticG.fillStyle(0x2a4526, 0.92).fillRect(ox + padding, oy + padding, innerW, innerH);
      // Draw town roads / dirt paths
      this.staticG.fillStyle(0x7d6548, 0.9);
      for (const p of data.pathCoords) {
        this.staticG.fillRect(px(p.x), py(p.y), Math.ceil(sx + 0.3), Math.ceil(sy + 0.3));
      }
      // Central cobble plaza
      this.staticG.fillStyle(0x6e7b8f, 0.95).fillRect(
        px(cfg.plaza.x1),
        py(cfg.plaza.y1),
        (cfg.plaza.x2 - cfg.plaza.x1) * sx,
        (cfg.plaza.y2 - cfg.plaza.y1) * sy,
      );
      // Building roofs & footprints for clear town orientation
      for (const b of HAVENFALL_BUILDINGS) {
        this.staticG.fillStyle(b.roofColor, 0.95).fillRect(px(b.tx), py(b.ty), b.w * sx, b.h * sy);
        this.staticG.lineStyle(0.8, 0xfef3c7, 0.45).strokeRect(px(b.tx), py(b.ty), b.w * sx, b.h * sy);
      }
      // Market stalls
      this.staticG.fillStyle(0xd97706, 0.92);
      for (const s of HAVENFALL_STALLS) {
        this.staticG.fillRect(px(s.tx), py(s.ty), s.w * sx, Math.max(2, sy));
      }
      // Key landmarks (including West Branch marker pointing toward the 6 Scenic Regions)
      this.staticG.fillStyle(0x38bdf8, 1).fillRect(px(cfg.northExit.x1), py(0), (cfg.northExit.x2 - cfg.northExit.x1) * sx, 3);
      this.staticG.fillStyle(0xf472b6, 1).fillCircle(px(4.5), py(21.5), 3.4);
      this.staticG.fillStyle(0xf472b6, 0.95).fillRect(px(1), py(21.2), 3.2 * sx, 2);
      this.staticG.fillStyle(0xfacc15, 1).fillCircle(px(cfg.blacksmith.tx + 0.5), py(cfg.blacksmith.ty + 0.5), 3.4);
      this.staticG.fillStyle(0x22c55e, 1).fillCircle(px(cfg.fountain.tx + 0.5), py(cfg.fountain.ty + 0.5), 3.6);
      this.staticG.fillStyle(0x38bdf8, 1).fillCircle(px(cfg.teleportGate.tx + 0.5), py(cfg.teleportGate.ty + 0.5), 3.4);
      this.label.setText(t('minimap.town'));
      this.drawnMask = undefined;
    } else if (data.zone === 'FIELD') {
      const scenicMeta = getScenicPlayableByMapId(data.mapId);
      if (scenicMeta) {
        const grid = buildScenicGrid(scenicMeta.id);
        const pal = scenicMeta.minimapColors;
        const cw = Math.ceil(sx + 0.35);
        const ch = Math.ceil(sy + 0.35);
        this.staticG.fillStyle(0x0c1b2e, 0.96).fillRect(ox + padding, oy + padding, innerW, innerH);
        for (let y = 0; y < grid.length; y += 1) {
          for (let x = 0; x < grid[y].length; x += 1) {
            const c = grid[y][x];
            if (c === 'void') continue;
            const col =
              c === 'water'
                ? pal.water
                : c === 'cliff'
                  ? pal.cliff
                  : c === 'dirt' || c === 'stone' || c === 'bridge' || c === 'stairs'
                    ? pal.path
                    : pal.grass;
            this.staticG.fillStyle(col, c === 'plateau' ? 1 : 0.92).fillRect(px(x), py(y), cw, ch);
          }
        }
        // Highlight West & East scenic portals immediately on the minimap
        this.staticG.fillStyle(scenicMeta.prev.tint, 1).fillCircle(px(scenicMeta.westPortal.x + 0.5), py(scenicMeta.westPortal.y + 0.5), 3.3);
        this.staticG.fillStyle(scenicMeta.next.tint, 1).fillCircle(px(scenicMeta.eastPortal.x + 0.5), py(scenicMeta.eastPortal.y + 0.5), 3.3);
        this.label.setText(scenicMeta.titleVi.split(' (')[0]);
        this.drawnMask = undefined;
      } else {
        // Unexplored dark shroud! Tiles appear ONLY as exploredGrid marks them discovered!
        this.staticG.fillStyle(0x060a14, 0.96).fillRect(ox + padding, oy + padding, innerW, innerH);
        this.drawnMask = new Uint8Array(data.cols * data.rows);
        this.label.setText(`${t('minimap.field')} • 0%`);
      }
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
    const { ox, oy, width, height, padding } = this.getMetrics();
    const sx = (width - padding * 2) / Math.max(1, data.cols);
    const sy = (height - padding * 2) / Math.max(1, data.rows);
    const px = (tx: number) => ox + padding + tx * sx;
    const py = (ty: number) => oy + padding + ty * sy;

    const mapKey = `${data.mapId ?? data.zone}:${data.cols}:${data.rows}:${width}:${Math.round(ox)}`;
    if (mapKey !== this.lastMapId) {
      this.lastMapId = mapKey;
      this.resetMapFrame(data, ox, oy, sx, sy, width, height, padding);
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
    this.scene.scale.off('resize', this.onResize);
    this.staticG.destroy();
    this.fogG.destroy();
    this.dynamicG.destroy();
    this.label.destroy();
  }
}
