import Phaser from 'phaser';
import { startLazyScene } from './LazySceneLoader';
import { DEPTH, SCENE_KEYS, TILE_SIZE } from '../config/constants';
import type { EnvironmentState, TimeOfDay, WeatherType } from '../config/environmentConfig';
import { DEEPWOOD_AREAS } from '../config/emeraldDeepwoodLayout';
import { AmbientVfxManager } from '../world/AmbientVfxManager';
import { generateWorldMap, type WorldMapData } from '../world/WorldMapGenerator';
import { renderWorld, type RenderedWorld } from '../world/WorldRenderer';

const TIME_TINTS: Record<TimeOfDay, { color: number; alpha: number }> = {
  dawn: { color: 0xf59e0b, alpha: 0.12 },
  day: { color: 0x000000, alpha: 0 },
  dusk: { color: 0x4c1d95, alpha: 0.25 },
  night: { color: 0x070d24, alpha: 0.5 },
};

/**
 * AS-006 Development-only Emerald Deepwood Preview (?preview=emerald-deepwood).
 * Inspects all 6 handcrafted areas, Day/Night, Rain/Fog, Collision & POI labels
 * without reading or modifying SaveSystem.
 */
export class EmeraldDeepwoodPreviewScene extends Phaser.Scene {
  private map!: WorldMapData;
  private rendered?: RenderedWorld;
  private ambientVfx?: AmbientVfxManager;
  private timeOverlay?: Phaser.GameObjects.Rectangle;
  private collisionGfx?: Phaser.GameObjects.Graphics;
  private labelGroup: Phaser.GameObjects.GameObject[] = [];
  private toolbarEl?: HTMLDivElement;

  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherType = 'clear_sun';
  private showCollisions = false;
  private showLabels = true;
  private focusPoi: string = 'overview';

  constructor() {
    super('EmeraldDeepwoodPreviewScene');
  }

  create(): void {
    this.map = generateWorldMap('FIELD', 1, 'emerald_forest', 6001);
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;

    this.rendered = renderWorld(this, this.map);
    this.ambientVfx = new AmbientVfxManager(this);
    this.timeOverlay = this.add
      .rectangle(worldW / 2, worldH / 2, worldW * 2, worldH * 2, 0x000000, 0)
      .setDepth(DEPTH.vfx + 4);

    this.buildCollisionOverlay();
    this.buildAreaLabels();
    this.applyEnvironment();
    this.focusCamera('overview');

    this.createToolbar();
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  update(_time: number, delta: number): void {
    this.ambientVfx?.update(delta);
  }

  private buildCollisionOverlay(): void {
    this.collisionGfx = this.add.graphics().setDepth(DEPTH.popup + 5);
    this.collisionGfx.fillStyle(0xef4444, 0.28);
    for (let y = 0; y < this.map.rows; y += 1) {
      for (let x = 0; x < this.map.cols; x += 1) {
        if (!this.map.solidGrid[y][x]) continue;
        this.collisionGfx.fillRect(x * TILE_SIZE + 1, y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }
    this.collisionGfx.setVisible(this.showCollisions);
  }

  private buildAreaLabels(): void {
    for (const a of DEEPWOOD_AREAS) {
      const txt = this.add
        .text((a.center.x + 0.5) * TILE_SIZE, (a.center.y - 2) * TILE_SIZE, a.name.toUpperCase(), {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#fef3c7',
          backgroundColor: 'rgba(10, 15, 28, 0.85)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.popup + 6);
      this.labelGroup.push(txt);
    }
  }

  private applyEnvironment(): void {
    const env: EnvironmentState = { biomeId: 'emerald_forest', timeOfDay: this.timeOfDay, weather: this.weather };
    this.ambientVfx?.configure('FIELD', env, this.map.cols * TILE_SIZE, this.map.rows * TILE_SIZE);
    const tint = TIME_TINTS[this.timeOfDay];
    this.timeOverlay?.setFillStyle(tint.color, tint.alpha);
  }

  private focusCamera(target: string): void {
    this.focusPoi = target;
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;
    const cam = this.cameras.main;
    cam.removeBounds();
    cam.setRoundPixels(true);

    if (target === 'overview') {
      const z = Math.min(this.scale.width / worldW, (this.scale.height - 84) / worldH) * 0.94;
      cam.setZoom(Math.max(0.28, Math.min(1, z)));
      cam.centerOn(worldW / 2, worldH / 2 - 42);
      return;
    }

    const area = DEEPWOOD_AREAS.find((a) => a.id === target);
    if (!area) return;
    cam.setZoom(1);
    const cy = target === 'crystal_creek' ? area.center.y - 4.5 : area.center.y;
    cam.centerOn(Math.round((area.center.x + 0.5) * TILE_SIZE), Math.round((cy + 0.5) * TILE_SIZE));
  }

  private readonly handleResize = (): void => {
    this.focusCamera(this.focusPoi);
  };

  private createToolbar(): void {
    const bar = document.createElement('div');
    bar.id = 'deepwood-preview-bar';
    bar.style.cssText =
      'position:fixed;top:8px;left:8px;z-index:9000;display:flex;flex-wrap:wrap;gap:5px;padding:6px 8px;background:rgba(10,14,26,0.92);border:1px solid #4ade80;border-radius:6px;font-family:monospace;font-size:11px;color:#e2e8f0;';

    const mkBtn = (label: string, onClick: () => void, id: string): HTMLButtonElement => {
      const b = document.createElement('button');
      b.textContent = label;
      b.dataset.dwBtn = id;
      b.style.cssText =
        'background:#1e293b;color:#f8fafc;border:1px solid #475569;padding:3px 6px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:11px;';
      b.onclick = onClick;
      return b;
    };

    const title = document.createElement('span');
    title.textContent = 'EMERALD DEEPWOOD';
    title.style.cssText = 'color:#4ade80;font-weight:bold;align-self:center;margin-right:4px;';
    bar.appendChild(title);

    bar.append(
      mkBtn('OVERVIEW', () => this.focusCamera('overview'), 'poi-overview'),
      mkBtn('ENTRANCE', () => this.focusCamera('forest_entrance'), 'poi-entrance'),
      mkBtn('MEADOW', () => this.focusCamera('green_meadow'), 'poi-meadow'),
      mkBtn('WOODS', () => this.focusCamera('ancient_woods'), 'poi-woods'),
      mkBtn('CREEK', () => this.focusCamera('crystal_creek'), 'poi-creek'),
      mkBtn('CAMP', () => this.focusCamera('abandoned_camp'), 'poi-camp'),
      mkBtn('RUINS', () => this.focusCamera('ancient_ruins'), 'poi-ruins'),
      mkBtn('DAY', () => { this.timeOfDay = 'day'; this.applyEnvironment(); }, 'time-day'),
      mkBtn('NIGHT', () => { this.timeOfDay = 'night'; this.applyEnvironment(); }, 'time-night'),
      mkBtn('CLEAR', () => { this.weather = 'clear_sun'; this.applyEnvironment(); }, 'wx-clear'),
      mkBtn('RAIN', () => { this.weather = 'rain'; this.applyEnvironment(); }, 'wx-rain'),
      mkBtn('FOG', () => { this.weather = 'mystic_fog'; this.applyEnvironment(); }, 'wx-fog'),
      mkBtn('COLLISIONS', () => {
        this.showCollisions = !this.showCollisions;
        this.collisionGfx?.setVisible(this.showCollisions);
      }, 'toggle-collisions'),
      mkBtn('LABELS', () => {
        this.showLabels = !this.showLabels;
        for (const l of this.labelGroup) (l as Phaser.GameObjects.Text).setVisible(this.showLabels);
      }, 'toggle-labels'),
      mkBtn('← ALL 6 SCENIC', () => { void startLazyScene(this, 'ScenicRegionsPreviewScene'); }, 'back-scenic'),
      mkBtn('EXIT TITLE', () => this.scene.start(SCENE_KEYS.title), 'exit-title'),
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
    for (const l of this.labelGroup) l.destroy();
    this.labelGroup = [];
    if (this.rendered) {
      this.rendered.renderTexture.destroy();
      for (const p of this.rendered.overlayProps) p.destroy();
      if (this.rendered.wallGroup?.children) this.rendered.wallGroup.clear(true, true);
      this.rendered = undefined;
    }
  }
}
