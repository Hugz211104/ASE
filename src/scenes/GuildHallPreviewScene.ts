import Phaser from 'phaser';
import { DEPTH, SCENE_KEYS, TILE_SIZE } from '../config/constants';
import {
  GUILD_HALL_COLS,
  GUILD_HALL_ROWS,
  renderGuildHall,
  type RenderedGuildHall,
} from '../world/GuildHallRenderer';

const LABELS: ReadonlyArray<{ readonly text: string; readonly tx: number; readonly ty: number }> = [
  { text: 'QUẦY LỄ TÂN & GIAO NHIỆM VỤ', tx: 14, ty: 4.5 },
  { text: 'BẢNG NHIỆM VỤ', tx: 5.5, ty: 7.4 },
  { text: 'LÒ SƯỞI HỘI QUÁN', tx: 8, ty: 1.6 },
  { text: 'THƯ VIỆN CỔ', tx: 3.7, ty: 1.6 },
  { text: 'KHO VŨ KHÍ', tx: 23.8, ty: 8.2 },
  { text: 'CỔNG THÁP 100 TẦNG', tx: 23, ty: 4.1 },
  { text: 'BÀN RƯỢU MẠO HIỂM GIẢ', tx: 5.5, ty: 13.4 },
];

/**
 * Interactive preview scene for the Adventurer's Guild Hall interior (?preview=guild-hall).
 */
export class GuildHallPreviewScene extends Phaser.Scene {
  private rendered?: RenderedGuildHall;
  private tintOverlay?: Phaser.GameObjects.Rectangle;
  private labelObjects: Phaser.GameObjects.Text[] = [];
  private toolbarEl?: HTMLDivElement;
  private isNight = false;
  private fitOverview = true;
  private showLabels = true;

  constructor() {
    super('GuildHallPreviewScene');
  }

  create(): void {
    this.rendered = renderGuildHall(this);
    const worldW = GUILD_HALL_COLS * TILE_SIZE;
    const worldH = GUILD_HALL_ROWS * TILE_SIZE;
    this.tintOverlay = this.add
      .rectangle(worldW / 2, worldH / 2, worldW * 2, worldH * 2, 0x0c0818, 0)
      .setDepth(DEPTH.vfx + 3);

    for (const l of LABELS) {
      const txt = this.add
        .text(l.tx * TILE_SIZE, l.ty * TILE_SIZE, l.text, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fef3c7',
          backgroundColor: 'rgba(12, 8, 22, 0.85)',
          padding: { x: 5, y: 2 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(DEPTH.popup + 4);
      this.labelObjects.push(txt);
    }

    this.applyCamera();
    this.createToolbar();
    this.scale.on('resize', this.applyCamera, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private applyCamera(): void {
    const worldW = GUILD_HALL_COLS * TILE_SIZE;
    const worldH = GUILD_HALL_ROWS * TILE_SIZE;
    const cam = this.cameras.main;
    cam.removeBounds();
    cam.setRoundPixels(true);
    const zoom = this.fitOverview
      ? Math.min(this.scale.width / worldW, (this.scale.height - 48) / worldH) * 0.96
      : 1;
    cam.setZoom(zoom);
    cam.centerOn(Math.round(worldW / 2), Math.round(worldH / 2 - 14));
  }

  private applyMood(): void {
    this.tintOverlay?.setAlpha(this.isNight ? 0.44 : 0);
    for (const g of this.rendered?.glowObjects ?? []) {
      const img = g as Phaser.GameObjects.Image;
      const target = this.isNight ? Number(img.getData('ghNightAlpha') ?? 0.52) : Number(img.getData('ghDayAlpha') ?? 0.24);
      img.setAlpha(target);
    }
  }

  private createToolbar(): void {
    const bar = document.createElement('div');
    bar.id = 'guild-hall-bar';
    bar.style.cssText =
      'position:fixed;top:8px;left:8px;z-index:9000;display:flex;flex-wrap:wrap;gap:6px;padding:6px 8px;background:rgba(12,8,22,0.92);border:1px solid #facc15;border-radius:6px;font-family:monospace;font-size:11px;color:#e2e8f0;align-items:center;';

    const mkBtn = (label: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText =
        'background:#1e293b;color:#f8fafc;border:1px solid #475569;padding:3px 7px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:11px;';
      b.onclick = onClick;
      return b;
    };

    const title = document.createElement('span');
    title.textContent = 'HỘI MẠO HIỂM GIẢ (GUILD HALL)';
    title.style.cssText = 'color:#facc15;font-weight:bold;margin-right:4px;';
    bar.append(
      title,
      mkBtn('FIT ALL', () => { this.fitOverview = true; this.applyCamera(); }),
      mkBtn('1X CRISP', () => { this.fitOverview = false; this.applyCamera(); }),
      mkBtn('WARM HALL', () => { this.isNight = false; this.applyMood(); }),
      mkBtn('TORCH NIGHT', () => { this.isNight = true; this.applyMood(); }),
      mkBtn('LABELS', () => {
        this.showLabels = !this.showLabels;
        for (const l of this.labelObjects) l.setVisible(this.showLabels);
      }),
      mkBtn('EXIT TITLE', () => { this.scene.start(SCENE_KEYS.title); }),
    );
    document.body.appendChild(bar);
    this.toolbarEl = bar;
  }

  private cleanup(): void {
    this.scale.off('resize', this.applyCamera, this);
    this.toolbarEl?.remove();
    this.toolbarEl = undefined;
    for (const l of this.labelObjects) l.destroy();
    this.labelObjects = [];
    this.rendered?.renderTexture.destroy();
    for (const o of this.rendered?.objects ?? []) o.destroy();
    this.rendered = undefined;
    this.tintOverlay?.destroy();
  }
}
