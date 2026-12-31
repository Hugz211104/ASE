import Phaser from 'phaser';
import { DEPTH, SCENE_KEYS, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import type { EnvironmentState, TimeOfDay, WeatherType } from '../config/environmentConfig';
import { HAVENFALL_DISTRICTS } from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';
import { AmbientVfxManager } from '../world/AmbientVfxManager';
import { generateWorldMap, type WorldMapData } from '../world/WorldMapGenerator';
import { renderWorld, type RenderedWorld } from '../world/WorldRenderer';

const TIME_TINTS: Record<TimeOfDay, { color: number; alpha: number }> = {
  dawn: { color: 0xf59e0b, alpha: 0.12 },
  day: { color: 0x000000, alpha: 0 },
  dusk: { color: 0x4c1d95, alpha: 0.26 },
  night: { color: 0x081028, alpha: 0.52 },
};

/**
 * Development-only interactive Havenfall Town preview (?preview=havenfall).
 * Never reads or writes SaveSystem; loads only Town renderer + AmbientVfxManager.
 */
export class HavenfallPreviewScene extends Phaser.Scene {
  private map!: WorldMapData;
  private rendered?: RenderedWorld;
  private ambientVfx?: AmbientVfxManager;
  private timeOverlay?: Phaser.GameObjects.Rectangle;
  private collisionGfx?: Phaser.GameObjects.Graphics;
  private labelGroup: Phaser.GameObjects.GameObject[] = [];
  private toolbarEl?: HTMLDivElement;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: { w: Phaser.Input.Keyboard.Key; a: Phaser.Input.Keyboard.Key; s: Phaser.Input.Keyboard.Key; d: Phaser.Input.Keyboard.Key };

  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherType = 'clear_sun';
  private showCollisions = false;
  private showLabels = true;
  private fitOverview = true;

  constructor() {
    super('HavenfallPreviewScene');
  }

  create(): void {
    this.map = generateWorldMap('TOWN', 1);
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;

    this.rendered = renderWorld(this, this.map);
    this.spawnTownLandmarkVisuals();

    this.ambientVfx = new AmbientVfxManager(this);
    this.timeOverlay = this.add
      .rectangle(worldW / 2, worldH / 2, worldW * 2, worldH * 2, 0x000000, 0)
      .setDepth(DEPTH.vfx + 4);

    this.buildCollisionOverlay();
    this.buildDistrictLabels();
    this.applyEnvironment();

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.applyCameraMode();

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        w: this.input.keyboard.addKey('W'),
        a: this.input.keyboard.addKey('A'),
        s: this.input.keyboard.addKey('S'),
        d: this.input.keyboard.addKey('D'),
      };
    }

    this.createToolbar();
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  update(_time: number, delta: number): void {
    this.ambientVfx?.update(delta);
    if (!this.fitOverview) {
      const speed = (delta / 1000) * 280;
      const cam = this.cameras.main;
      if (this.cursors?.left.isDown || this.wasd?.a.isDown) cam.scrollX -= speed;
      if (this.cursors?.right.isDown || this.wasd?.d.isDown) cam.scrollX += speed;
      if (this.cursors?.up.isDown || this.wasd?.w.isDown) cam.scrollY -= speed;
      if (this.cursors?.down.isDown || this.wasd?.s.isDown) cam.scrollY += speed;
    }
  }

  private spawnTownLandmarkVisuals(): void {
    const cfg = WORLD_CONFIG.town;
    const out = this.rendered?.overlayProps ?? [];
    const fx = (cfg.fountain.tx + 0.5) * TILE_SIZE;
    const fy = (cfg.fountain.ty + 0.5) * TILE_SIZE;
    const fBase = this.add.circle(fx, fy, 22, 0x64748b).setStrokeStyle(2, 0xcbd5e1).setDepth(DEPTH.landmark + 1);
    const fWater = this.add.circle(fx, fy, 15, 0x38bdf8, 0.85).setDepth(DEPTH.landmark + 2);
    const fSpire = this.add.circle(fx, fy - 2, 5, 0xe0f2fe).setDepth(DEPTH.landmark + 3);
    out.push(fBase, fWater, fSpire);

    const bx = (cfg.blacksmith.tx + 0.5) * TILE_SIZE;
    const by = (cfg.blacksmith.ty + 0.5) * TILE_SIZE;
    if (this.textures.exists(TEXTURE_KEYS.npcSmith)) {
      out.push(this.add.image(bx, by, TEXTURE_KEYS.npcSmith).setDepth(DEPTH.entity));
    }
    const ax = (cfg.blacksmith.tx + 1.5) * TILE_SIZE;
    const ay = (cfg.blacksmith.ty + 0.5) * TILE_SIZE;
    out.push(this.add.rectangle(ax, ay, 18, 12, 0x475569).setStrokeStyle(1, 0x94a3b8).setDepth(DEPTH.landmark + 2));

    const gx = (cfg.teleportGate.tx + 0.5) * TILE_SIZE;
    const gy = (cfg.teleportGate.ty + 0.5) * TILE_SIZE;
    if (this.textures.exists(TEXTURE_KEYS.portal)) {
      out.push(this.add.image(gx, gy, TEXTURE_KEYS.portal).setDepth(DEPTH.landmark + 2));
    }
  }

  private buildCollisionOverlay(): void {
    this.collisionGfx = this.add.graphics().setDepth(DEPTH.popup + 5);
    this.collisionGfx.fillStyle(0xef4444, 0.32);
    this.collisionGfx.lineStyle(1, 0xf87171, 0.7);
    for (let y = 0; y < this.map.rows; y += 1) {
      for (let x = 0; x < this.map.cols; x += 1) {
        if (!this.map.solidGrid[y][x]) continue;
        this.collisionGfx.fillRect(x * TILE_SIZE + 1, y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        this.collisionGfx.strokeRect(x * TILE_SIZE + 1, y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }
    this.collisionGfx.setVisible(this.showCollisions);
  }

  private buildDistrictLabels(): void {
    for (const d of HAVENFALL_DISTRICTS) {
      const px = (d.tx + 0.5) * TILE_SIZE;
      const py = (d.ty + 0.5) * TILE_SIZE;
      const txt = this.add
        .text(px, py, d.name.toUpperCase(), {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#fef3c7',
          backgroundColor: 'rgba(10, 15, 28, 0.82)',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.popup + 6);
      this.labelGroup.push(txt);
    }
  }

  private applyEnvironment(): void {
    const env: EnvironmentState = {
      biomeId: 'emerald_forest',
      timeOfDay: this.timeOfDay,
      weather: this.weather,
    };
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;
    this.ambientVfx?.configure('TOWN', env, worldW, worldH);
    const tint = TIME_TINTS[this.timeOfDay];
    this.timeOverlay?.setFillStyle(tint.color, tint.alpha);
  }

  private applyCameraMode(): void {
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;
    const cam = this.cameras.main;
    if (this.fitOverview) {
      const zoom = Math.min(this.scale.width / worldW, this.scale.height / worldH) * 0.94;
      cam.setZoom(Math.max(0.45, Math.min(1.5, zoom)));
      cam.centerOn(worldW / 2, worldH / 2);
    } else {
      cam.setZoom(1.25);
      cam.centerOn(worldW / 2, worldH / 2);
    }
  }

  private readonly handleResize = (): void => {
    this.applyCameraMode();
  };

  private createToolbar(): void {
    const bar = document.createElement('div');
    bar.id = 'havenfall-preview-bar';
    bar.style.cssText =
      'position:fixed;top:8px;left:8px;z-index:9000;display:flex;flex-wrap:wrap;gap:6px;padding:6px 8px;background:rgba(10,14,26,0.88);border:1px solid #4cc9f0;border-radius:6px;font-family:monospace;font-size:11px;color:#e2e8f0;';

    const mkBtn = (label: string, onClick: () => void, id?: string): HTMLButtonElement => {
      const b = document.createElement('button');
      b.textContent = label;
      if (id) b.dataset.previewBtn = id;
      b.style.cssText =
        'background:#1e293b;color:#f8fafc;border:1px solid #475569;padding:3px 7px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:11px;';
      b.onclick = onClick;
      return b;
    };

    const title = document.createElement('span');
    title.textContent = 'HAVENFALL PREVIEW';
    title.style.cssText = 'color:#facc15;font-weight:bold;align-self:center;margin-right:4px;';
    bar.appendChild(title);

    bar.append(
      mkBtn('FIT', () => { this.fitOverview = true; this.applyCameraMode(); }, 'zoom-fit'),
      mkBtn('1X PAN', () => { this.fitOverview = false; this.applyCameraMode(); }, 'zoom-1x'),
      mkBtn('DAY', () => { this.timeOfDay = 'day'; this.applyEnvironment(); }, 'time-day'),
      mkBtn('DUSK', () => { this.timeOfDay = 'dusk'; this.applyEnvironment(); }, 'time-dusk'),
      mkBtn('NIGHT', () => { this.timeOfDay = 'night'; this.applyEnvironment(); }, 'time-night'),
      mkBtn('CLEAR', () => { this.weather = 'clear_sun'; this.applyEnvironment(); }, 'weather-clear'),
      mkBtn('RAIN', () => { this.weather = 'rain'; this.applyEnvironment(); }, 'weather-rain'),
      mkBtn('FOG', () => { this.weather = 'mystic_fog'; this.applyEnvironment(); }, 'weather-fog'),
      mkBtn('COLLISIONS', () => {
        this.showCollisions = !this.showCollisions;
        this.collisionGfx?.setVisible(this.showCollisions);
      }, 'toggle-collisions'),
      mkBtn('LABELS', () => {
        this.showLabels = !this.showLabels;
        for (const obj of this.labelGroup) (obj as Phaser.GameObjects.Text).setVisible(this.showLabels);
      }, 'toggle-labels'),
      mkBtn('EXIT TITLE', () => {
        this.scene.start(SCENE_KEYS.title);
      }, 'exit-title'),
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
    this.labelGroup = [];
    if (this.rendered) {
      this.rendered.renderTexture.destroy();
      for (const p of this.rendered.overlayProps) p.destroy();
      if (this.rendered.wallGroup?.children) {
        this.rendered.wallGroup.clear(true, true);
      }
      this.rendered = undefined;
    }
  }
}
