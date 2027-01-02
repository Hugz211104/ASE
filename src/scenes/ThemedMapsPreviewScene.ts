import Phaser from 'phaser';
import { DEPTH, SCENE_KEYS, TILE_SIZE } from '../config/constants';
import { getThemedMapSpec, THEMED_MAPS, type ThemedMapId } from '../config/themedMapsConfig';
import { generateThemedMap } from '../world/ThemedMapGenerator';
import { renderThemedMap, type RenderedThemedMap } from '../world/ThemedMapRenderer';

/**
 * Interactive preview gallery (?preview=themed-maps) showcasing all 6 distinct
 * themed maps powered by the existing FREE VFX library & Genshin-style sigils.
 */
export class ThemedMapsPreviewScene extends Phaser.Scene {
  private activeId: ThemedMapId = 'sakura_shrine';
  private isNight = false;
  private fitOverview = true;
  private showLabels = true;
  private rendered?: RenderedThemedMap;
  private nightOverlay?: Phaser.GameObjects.Rectangle;
  private labels: Phaser.GameObjects.Text[] = [];
  private toolbarEl?: HTMLDivElement;

  constructor() {
    super('ThemedMapsPreviewScene');
  }

  init(data?: { mapId?: ThemedMapId }): void {
    if (data?.mapId) this.activeId = data.mapId;
  }

  create(): void {
    this.buildMap(this.activeId);
    this.createToolbar();
    this.scale.on('resize', this.applyCamera, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private clearMap(): void {
    this.rendered?.renderTexture.destroy();
    for (const obj of this.rendered?.objects ?? []) obj.destroy();
    this.rendered = undefined;
    for (const l of this.labels) l.destroy();
    this.labels = [];
    this.nightOverlay?.destroy();
    this.nightOverlay = undefined;
  }

  private buildMap(id: ThemedMapId): void {
    this.clearMap();
    this.activeId = id;
    const spec = getThemedMapSpec(id);
    const data = generateThemedMap(spec);
    this.rendered = renderThemedMap(this, data);

    const worldW = spec.cols * TILE_SIZE;
    const worldH = spec.rows * TILE_SIZE;
    this.nightOverlay = this.add
      .rectangle(worldW / 2, worldH / 2, worldW * 2, worldH * 2, spec.palette.nightTint, this.isNight ? spec.palette.nightAlpha : 0)
      .setDepth(DEPTH.vfx + 4);

    for (const f of spec.featureLabels) {
      const txt = this.add
        .text(f.tx * TILE_SIZE, f.ty * TILE_SIZE, f.label, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fef3c7',
          backgroundColor: 'rgba(10, 14, 26, 0.84)',
          padding: { x: 5, y: 2 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setVisible(this.showLabels)
        .setDepth(DEPTH.popup + 4);
      this.labels.push(txt);
    }

    this.applyCamera();
  }

  private applyCamera(): void {
    const spec = getThemedMapSpec(this.activeId);
    const worldW = spec.cols * TILE_SIZE;
    const worldH = spec.rows * TILE_SIZE;
    const cam = this.cameras.main;
    cam.removeBounds();
    cam.setRoundPixels(true);
    const zoom = this.fitOverview
      ? Math.min(this.scale.width / worldW, (this.scale.height - 52) / worldH) * 0.96
      : 1;
    cam.setZoom(zoom);
    cam.centerOn(Math.round(worldW / 2), Math.round(worldH / 2 - 18));
  }

  private createToolbar(): void {
    const bar = document.createElement('div');
    bar.id = 'themed-maps-bar';
    bar.style.cssText =
      'position:fixed;top:8px;left:8px;right:8px;z-index:9000;display:flex;flex-wrap:wrap;gap:5px;padding:6px 8px;background:rgba(10,14,26,0.92);border:1px solid #facc15;border-radius:6px;font-family:monospace;font-size:11px;color:#e2e8f0;align-items:center;';

    const mkBtn = (label: string, onClick: () => void, active = false): HTMLButtonElement => {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = `background:${active ? '#854d0e' : '#1e293b'};color:#f8fafc;border:1px solid ${active ? '#facc15' : '#475569'};padding:3px 7px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:11px;`;
      b.onclick = onClick;
      return b;
    };

    const title = document.createElement('span');
    title.textContent = '6 THEMED MAPS:';
    title.style.cssText = 'color:#facc15;font-weight:bold;margin-right:4px;';
    bar.appendChild(title);

    for (const m of THEMED_MAPS) {
      bar.appendChild(
        mkBtn(m.nameVi, () => {
          this.buildMap(m.id);
          this.refreshToolbar();
        }, m.id === this.activeId),
      );
    }

    bar.append(
      mkBtn(this.isNight ? 'DAY' : 'NIGHT', () => {
        this.isNight = !this.isNight;
        const spec = getThemedMapSpec(this.activeId);
        this.nightOverlay?.setAlpha(this.isNight ? spec.palette.nightAlpha : 0);
        this.refreshToolbar();
      }),
      mkBtn(this.fitOverview ? '1X CRISP' : 'FIT ALL', () => {
        this.fitOverview = !this.fitOverview;
        this.applyCamera();
        this.refreshToolbar();
      }),
      mkBtn(this.showLabels ? 'HIDE LABELS' : 'SHOW LABELS', () => {
        this.showLabels = !this.showLabels;
        for (const l of this.labels) l.setVisible(this.showLabels);
        this.refreshToolbar();
      }),
      mkBtn('EXIT TITLE', () => { this.scene.start(SCENE_KEYS.title); }),
    );

    document.body.appendChild(bar);
    this.toolbarEl = bar;
  }

  private refreshToolbar(): void {
    this.toolbarEl?.remove();
    this.createToolbar();
  }

  private cleanup(): void {
    this.scale.off('resize', this.applyCamera, this);
    this.toolbarEl?.remove();
    this.toolbarEl = undefined;
    this.clearMap();
  }
}
