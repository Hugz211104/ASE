import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { DEPTH, SCENE_KEYS, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import type { EnvironmentState, TimeOfDay, WeatherType } from '../config/environmentConfig';
import { HAVENFALL_DISTRICTS } from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';
import { AmbientVfxManager } from '../world/AmbientVfxManager';
import { generateWorldMap, type WorldMapData } from '../world/WorldMapGenerator';
import { renderWorld, type RenderedWorld } from '../world/WorldRenderer';
import { updateHavenfallLighting } from '../world/HavenfallRenderer';

const TIME_TINTS: Record<TimeOfDay, { color: number; alpha: number }> = {
  dawn: { color: 0xf59e0b, alpha: 0.12 },
  day: { color: 0x000000, alpha: 0 },
  dusk: { color: 0x4c1d95, alpha: 0.25 },
  night: { color: 0x081028, alpha: 0.5 },
};

/**
 * AS-005.1/005.3 Visual Approval Gate (?preview=havenfall-v2).
 * Displays 100% real bitmap pixel-art Havenfall Town + side-by-side Sprite Gallery.
 * Never reads or modifies SaveSystem.
 */
export class HavenfallV2PreviewScene extends Phaser.Scene {
  private map!: WorldMapData;
  private rendered?: RenderedWorld;
  private ambientVfx?: AmbientVfxManager;
  private timeOverlay?: Phaser.GameObjects.Rectangle;
  private collisionGfx?: Phaser.GameObjects.Graphics;
  private labelGroup: Phaser.GameObjects.GameObject[] = [];
  private galleryGroup: Phaser.GameObjects.GameObject[] = [];
  private toolbarEl?: HTMLDivElement;

  private mode: 'town' | 'gallery' = 'town';
  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherType = 'clear_sun';
  private showCollisions = false;
  private showLabels = true;
  private fitOverview = false;
  private forcedFloor?: number;

  constructor() {
    super('HavenfallV2PreviewScene');
  }

  init(data?: { floor?: number }): void {
    this.forcedFloor = typeof data?.floor === 'number' ? data.floor : undefined;
  }

  create(): void {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const floor = this.forcedFloor ?? (search.includes('preview=ironhaven') ? 8 : search.includes('preview=timberbrook') ? 4 : 1);
    this.map = generateWorldMap('TOWN', floor);
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;

    this.rendered = renderWorld(this, this.map);
    if (floor === 1) this.spawnNpcAndPortalVisuals();

    this.ambientVfx = new AmbientVfxManager(this);
    this.timeOverlay = this.add
      .rectangle(worldW / 2, worldH / 2, worldW * 3, worldH * 3, 0x000000, 0)
      .setDepth(DEPTH.vfx + 4);

    this.buildCollisionOverlay();
    if (!this.map.mapId.startsWith('timberbrook_') && !this.map.mapId.startsWith('ironhaven_citadel_')) {
      this.buildDistrictLabels();
    }
    this.buildSpriteGallery();
    this.applyModeVisibility();
    this.applyEnvironment();
    this.applyCameraMode();

    this.createToolbar();
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  update(_time: number, delta: number): void {
    if (this.mode === 'town') {
      this.ambientVfx?.update(delta);
    }
  }

  private spawnNpcAndPortalVisuals(): void {
    const cfg = WORLD_CONFIG.town;
    const out = this.rendered?.overlayProps ?? [];
    if (this.textures.exists(TEXTURE_KEYS.npcSmith)) {
      out.push(
        this.add
          .image((cfg.blacksmith.tx + 0.5) * TILE_SIZE, (cfg.blacksmith.ty + 0.5) * TILE_SIZE, TEXTURE_KEYS.npcSmith)
          .setDepth(DEPTH.entity),
      );
    }
    if (this.textures.exists(HAVENFALL_ATLAS_KEYS.hyptosis)) {
      out.push(
        this.add
          .image((cfg.blacksmith.tx + 1.5) * TILE_SIZE, (cfg.blacksmith.ty + 0.7) * TILE_SIZE, HAVENFALL_ATLAS_KEYS.hyptosis, 'anvil')
          .setScale(0.75)
          .setDepth(DEPTH.landmark + 2),
      );
    }
    if (this.textures.exists(TEXTURE_KEYS.portal)) {
      out.push(
        this.add
          .image((cfg.teleportGate.tx + 0.5) * TILE_SIZE, (cfg.teleportGate.ty + 0.5) * TILE_SIZE, TEXTURE_KEYS.portal)
          .setDepth(DEPTH.landmark + 2),
      );
    }
  }

  private buildCollisionOverlay(): void {
    this.collisionGfx = this.add.graphics().setDepth(DEPTH.popup + 5);
    this.collisionGfx.fillStyle(0xef4444, 0.3);
    this.collisionGfx.lineStyle(1, 0xf87171, 0.7);
    for (let y = 0; y < this.map.rows; y += 1) {
      for (let x = 0; x < this.map.cols; x += 1) {
        if (!this.map.solidGrid[y][x]) continue;
        this.collisionGfx.fillRect(x * TILE_SIZE + 1, y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        this.collisionGfx.strokeRect(x * TILE_SIZE + 1, y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }
  }

  private buildDistrictLabels(): void {
    for (const d of HAVENFALL_DISTRICTS) {
      const txt = this.add
        .text(Math.round((d.tx + 0.5) * TILE_SIZE), Math.round((d.ty - 0.8) * TILE_SIZE), d.name.toUpperCase(), {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#fef3c7',
          backgroundColor: 'rgba(10, 15, 28, 0.85)',
          padding: { x: 5, y: 2 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(DEPTH.popup + 6);
      this.labelGroup.push(txt);
    }
  }

  private buildSpriteGallery(): void {
    const H = HAVENFALL_ATLAS_KEYS.hyptosis;
    const A = HAVENFALL_ATLAS_KEYS.ansimuz;
    const P = HAVENFALL_ATLAS_KEYS.cainosPlants;

    const bg = this.add.rectangle(480, 384, 1400, 1000, 0x0f172a, 1).setDepth(DEPTH.popup + 10);
    const header = this.add
      .text(480, 54, 'HAVENFALL V2 — REAL BITMAP PIXEL ART GALLERY (COHESIVE STYLE)', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#facc15',
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup + 11);
    this.galleryGroup.push(bg, header);

    const cards: ReadonlyArray<{ label: string; key: string; frame?: string; x: number; y: number; scale: number }> = [
      { label: 'Adventurer Inn\n(Hearth & Hollow)', key: HAVENFALL_ATLAS_KEYS.hhInnDay, x: 150, y: 215, scale: 0.9 },
      { label: 'Adventurer Guild\n(Hearth & Hollow)', key: HAVENFALL_ATLAS_KEYS.hhGuildDay, x: 340, y: 215, scale: 0.9 },
      { label: 'Blacksmith Forge\n(Hearth & Hollow)', key: HAVENFALL_ATLAS_KEYS.hhForgeDay, x: 540, y: 215, scale: 0.85 },
      { label: 'Red Cottage\n(Hearth & Hollow)', key: HAVENFALL_ATLAS_KEYS.hhCottageRedDay, x: 720, y: 215, scale: 0.95 },
      { label: 'Blue House\n(Hearth & Hollow)', key: HAVENFALL_ATLAS_KEYS.hhCottageBlueDay, x: 870, y: 215, scale: 0.82 },

      { label: 'Fortress Wall\n(Hyptosis CC-BY)', key: H, frame: 'wall_battlement', x: 140, y: 425, scale: 1.05 },
      { label: 'Watchtower\n(Hyptosis CC-BY)', key: H, frame: 'watchtower', x: 310, y: 425, scale: 0.62 },
      { label: 'Gate Portcullis\n(Hyptosis CC-BY)', key: H, frame: 'gate_arch', x: 465, y: 425, scale: 1.15 },
      { label: 'Stone Fountain\n(Hyptosis CC-BY)', key: H, frame: 'fountain', x: 625, y: 425, scale: 1.35 },
      { label: 'Street Lamp\n(Hyptosis CC-BY)', key: H, frame: 'street_lamp', x: 800, y: 425, scale: 1.15 },

      { label: 'Oak Tree 1\n(Cainos A-01)', key: P, frame: 'oak_large_1', x: 140, y: 650, scale: 0.85 },
      { label: 'Oak Tree 2\n(Cainos A-01)', key: P, frame: 'oak_large_2', x: 310, y: 650, scale: 0.85 },
      { label: 'Pine Tree\n(ansimuz CC0)', key: A, frame: 'pine_single', x: 465, y: 650, scale: 1.4 },
      { label: 'Bush & Foliage\n(Cainos A-01)', key: P, frame: 'bush_2', x: 625, y: 650, scale: 1.5 },
    ];

    for (const c of cards) {
      if (this.textures.exists(c.key) && (!c.frame || this.textures.get(c.key).has(c.frame))) {
        const img = this.add.image(c.x, c.y, c.key, c.frame).setOrigin(0.5, 1).setScale(c.scale).setDepth(DEPTH.popup + 11);
        this.galleryGroup.push(img);
      }
      const lbl = this.add
        .text(c.x, c.y + 8, c.label, { fontFamily: 'monospace', fontSize: '10px', color: '#e2e8f0', align: 'center' })
        .setResolution(2)
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.popup + 11);
      this.galleryGroup.push(lbl);
    }

    // Animated Wildlife preview in gallery
    if (this.textures.exists(HAVENFALL_ATLAS_KEYS.fox) && this.anims.exists('hf_fox_walk')) {
      const fox = this.add.sprite(795, 610, HAVENFALL_ATLAS_KEYS.fox).setScale(1.4).setDepth(DEPTH.popup + 11);
      fox.play('hf_fox_walk');
      const lbl = this.add
        .text(795, 658, 'Animated Wildlife\n(LPC CC-BY 4.0)', { fontFamily: 'monospace', fontSize: '10px', color: '#e2e8f0', align: 'center' })
        .setResolution(2)
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.popup + 11);
      this.galleryGroup.push(fox, lbl);
    }
  }

  private applyModeVisibility(): void {
    const isTown = this.mode === 'town';
    this.collisionGfx?.setVisible(isTown && this.showCollisions);
    for (const l of this.labelGroup) (l as Phaser.GameObjects.Text).setVisible(isTown && this.showLabels);
    for (const g of this.galleryGroup) (g as Phaser.GameObjects.Image).setVisible(!isTown);
  }

  private applyEnvironment(): void {
    const env: EnvironmentState = { biomeId: 'emerald_forest', timeOfDay: this.timeOfDay, weather: this.weather };
    this.ambientVfx?.configure('TOWN', env, this.map.cols * TILE_SIZE, this.map.rows * TILE_SIZE);
    const tint = TIME_TINTS[this.timeOfDay];
    this.timeOverlay?.setFillStyle(tint.color, tint.alpha);
    updateHavenfallLighting(this.rendered?.overlayProps, this.timeOfDay);
  }

  private applyCameraMode(): void {
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;
    const cam = this.cameras.main;
    cam.removeBounds();
    cam.setRoundPixels(true);
    const zoom = this.fitOverview
      ? Math.min(this.scale.width / worldW, (this.scale.height - 44) / worldH) * 0.96
      : 1;
    cam.setZoom(zoom);
    cam.centerOn(Math.round(worldW / 2), Math.round(worldH / 2 - 14));
  }

  private readonly handleResize = (): void => {
    this.applyCameraMode();
  };

  private createToolbar(): void {
    const bar = document.createElement('div');
    bar.id = 'havenfall-v2-bar';
    bar.style.cssText =
      'position:fixed;top:8px;left:8px;z-index:9000;display:flex;flex-wrap:wrap;gap:6px;padding:6px 8px;background:rgba(10,14,26,0.92);border:1px solid #facc15;border-radius:6px;font-family:monospace;font-size:11px;color:#e2e8f0;';

    const mkBtn = (label: string, onClick: () => void, id: string): HTMLButtonElement => {
      const b = document.createElement('button');
      b.textContent = label;
      b.dataset.v2Btn = id;
      b.style.cssText =
        'background:#1e293b;color:#f8fafc;border:1px solid #475569;padding:3px 7px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:11px;';
      b.onclick = onClick;
      return b;
    };

    const title = document.createElement('span');
    title.textContent = this.map.mapId.startsWith('ironhaven_citadel_')
      ? 'IRONHAVEN CITADEL PREVIEW'
      : this.map.mapId.startsWith('timberbrook_')
        ? 'TIMBERBROOK VILLAGE PREVIEW'
        : 'HAVENFALL V2 (REAL PIXEL ART)';
    title.style.cssText = 'color:#facc15;font-weight:bold;align-self:center;margin-right:4px;';
    bar.appendChild(title);

    bar.append(
      mkBtn('1X CRISP', () => { this.fitOverview = false; this.applyCameraMode(); }, 'zoom-1x'),
      mkBtn('FIT ALL', () => { this.fitOverview = true; this.applyCameraMode(); }, 'zoom-fit'),
      mkBtn('FULL TOWN', () => { this.mode = 'town'; this.applyModeVisibility(); }, 'mode-town'),
      mkBtn('SPRITE GALLERY', () => { this.mode = 'gallery'; this.applyModeVisibility(); }, 'mode-gallery'),
      mkBtn('DAY', () => { this.timeOfDay = 'day'; this.applyEnvironment(); }, 'time-day'),
      mkBtn('NIGHT', () => { this.timeOfDay = 'night'; this.applyEnvironment(); }, 'time-night'),
      mkBtn('CLEAR', () => { this.weather = 'clear_sun'; this.applyEnvironment(); }, 'weather-clear'),
      mkBtn('RAIN', () => { this.weather = 'rain'; this.applyEnvironment(); }, 'weather-rain'),
      mkBtn('COLLISIONS', () => { this.showCollisions = !this.showCollisions; this.applyModeVisibility(); }, 'toggle-collisions'),
      mkBtn('LABELS', () => { this.showLabels = !this.showLabels; this.applyModeVisibility(); }, 'toggle-labels'),
      mkBtn('EXIT TITLE', () => { this.scene.start(SCENE_KEYS.title); }, 'exit-title'),
    );

    document.body.appendChild(bar);
    this.toolbarEl = bar;
  }

  private cleanup(): void {
    this.scale.off('resize', this.handleResize, this);
    this.toolbarEl?.remove();
    this.toolbarEl = undefined;
    this.ambientVfx?.destroy();
    this.ambientVfx = undefined;
    this.collisionGfx?.destroy();
    for (const obj of this.labelGroup) obj.destroy();
    for (const obj of this.galleryGroup) obj.destroy();
    this.labelGroup = [];
    this.galleryGroup = [];
    if (this.rendered) {
      this.rendered.renderTexture.destroy();
      for (const p of this.rendered.overlayProps) p.destroy();
      if (this.rendered.wallGroup?.children) this.rendered.wallGroup.clear(true, true);
      this.rendered = undefined;
    }
  }
}
