import Phaser from 'phaser';
import { startLazyScene } from './LazySceneLoader';
import { DEPTH, SCENE_KEYS } from '../config/constants';
import { renderGoldenwindPlains } from '../world/ScenicGoldenwindRenderer';
import {
  renderFrostveilHighlands,
  renderSakuraValley,
  SCENIC_H,
  SCENIC_W,
  type ScenicRenderResult,
} from '../world/ScenicRegionsRendererA';
import { renderAetherfall, renderLuminaraGrove } from '../world/ScenicRegionsRendererB';

export type ScenicRegionKey =
  | 'sakura_valley'
  | 'frostveil_highlands'
  | 'goldenwind_plains'
  | 'luminara_grove'
  | 'aetherfall';

type LightingMood = 'morning' | 'afternoon' | 'sunset' | 'twilight' | 'night';

const MOODS: Readonly<Record<LightingMood, { label: string; color: number; alpha: number; glowFactor: number }>> = {
  morning: { label: 'SÁNG SỚM', color: 0xfef3c7, alpha: 0.08, glowFactor: 0.45 },
  afternoon: { label: 'CHIỀU', color: 0x000000, alpha: 0, glowFactor: 0.3 },
  sunset: { label: 'HOÀNG HÔN', color: 0xf97316, alpha: 0.16, glowFactor: 0.72 },
  twilight: { label: 'CHẠNG VẠNG', color: 0x312e81, alpha: 0.28, glowFactor: 0.88 },
  night: { label: 'ĐÊM', color: 0x090d24, alpha: 0.46, glowFactor: 1.0 },
};

const REGION_LIST: ReadonlyArray<{
  id: ScenicRegionKey;
  label: string;
  defaultMood: LightingMood;
  labels: ReadonlyArray<readonly [string, number, number]>;
}> = [
  {
    id: 'sakura_valley',
    label: 'Sakura Valley',
    defaultMood: 'sunset',
    labels: [
      ['ĐỀN TRÀ HAI TẦNG', 640, 90],
      ['CỔNG TORII SON', 640, 260],
      ['CẦU NGUYỆT HỒ SEN', 640, 420],
    ],
  },
  {
    id: 'frostveil_highlands',
    label: 'Frostveil Highlands',
    defaultMood: 'twilight',
    labels: [
      ['CỰC QUANG BẮC CỰC', 640, 88],
      ['NHÀ GỖ LÒ SƯỞI ẤM', 410, 185],
      ['HỒ GƯƠNG BĂNG', 640, 455],
    ],
  },
  {
    id: 'goldenwind_plains',
    label: 'Goldenwind Plains',
    defaultMood: 'sunset',
    labels: [
      ['CỐI XAY GIÓ CỔ', 440, 120],
      ['TRANG TRẠI ĐÁ', 880, 195],
      ['RUỘNG LÚA MÌ VÀNG', 250, 405],
    ],
  },
  {
    id: 'luminara_grove',
    label: 'Luminara Grove',
    defaultMood: 'night',
    labels: [
      ['HỒ PHÁT QUANG', 640, 340],
      ['NẤM KHỔNG LỒ XANH', 250, 210],
      ['NẤM KHỔNG LỒ TÍM', 1010, 215],
    ],
  },
  {
    id: 'aetherfall',
    label: 'Aetherfall',
    defaultMood: 'morning',
    labels: [
      ['ĐỀN TRỜI MÁI VÀNG', 640, 195],
      ['THÁC MÂY ĐÔI', 640, 560],
      ['ĐẢO PHA LÊ TÂY', 210, 325],
    ],
  },
];

/**
 * AS-ART-006 Interactive Scenic Regions Showcase (?preview=scenic-regions).
 * Displays handcrafted, non-palette-swapped dioramas with 5 lighting moods.
 */
export class ScenicRegionsPreviewScene extends Phaser.Scene {
  private activeId: ScenicRegionKey = 'sakura_valley';
  private mood: LightingMood = 'sunset';
  private fitOverview = true;
  private showLabels = false;
  private returnToGame = false;
  private rendered?: ScenicRenderResult;
  private moodOverlay?: Phaser.GameObjects.Rectangle;
  private labelObjects: Phaser.GameObjects.Text[] = [];
  private toolbarEl?: HTMLDivElement;

  constructor() {
    super('ScenicRegionsPreviewScene');
  }

  init(data?: { regionId?: ScenicRegionKey; returnToGame?: boolean }): void {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const qpRegion = params?.get('region') as ScenicRegionKey | null;
    if (data?.regionId && REGION_LIST.some((r) => r.id === data.regionId)) {
      this.activeId = data.regionId;
    } else if (qpRegion && REGION_LIST.some((r) => r.id === qpRegion)) {
      this.activeId = qpRegion;
    }
    this.returnToGame = Boolean(data?.returnToGame);
  }

  create(): void {
    this.buildRegion(this.activeId);
    this.createToolbar();
    this.scale.on('resize', this.applyCamera, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private clearRegion(): void {
    for (const o of this.rendered?.objects ?? []) o.destroy();
    this.rendered = undefined;
    for (const l of this.labelObjects) l.destroy();
    this.labelObjects = [];
    this.moodOverlay?.destroy();
    this.moodOverlay = undefined;
  }

  private buildRegion(id: ScenicRegionKey): void {
    this.clearRegion();
    this.activeId = id;
    const idx = REGION_LIST.findIndex((r) => r.id === id);
    const meta = REGION_LIST[idx >= 0 ? idx : 0];
    this.mood = meta.defaultMood;

    if (id === 'sakura_valley') this.rendered = renderSakuraValley(this);
    else if (id === 'frostveil_highlands') this.rendered = renderFrostveilHighlands(this);
    else if (id === 'goldenwind_plains') this.rendered = renderGoldenwindPlains(this);
    else if (id === 'luminara_grove') this.rendered = renderLuminaraGrove(this);
    else this.rendered = renderAetherfall(this);

    this.addSequentialPortals(idx >= 0 ? idx : 0);

    this.moodOverlay = this.add
      .rectangle(SCENIC_W / 2, SCENIC_H / 2, SCENIC_W * 2, SCENIC_H * 2, 0x000000, 0)
      .setDepth(DEPTH.vfx + 5);

    for (const [text, lx, ly] of meta.labels) {
      const txt = this.add
        .text(lx, ly, text, {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fef3c7',
          backgroundColor: 'rgba(10, 14, 26, 0.82)',
          padding: { x: 6, y: 3 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setVisible(this.showLabels)
        .setDepth(DEPTH.popup + 4);
      this.labelObjects.push(txt);
    }

    this.applyMood();
    this.applyCamera();
  }

  private addSequentialPortals(idx: number): void {
    const prev = idx > 0 ? REGION_LIST[idx - 1] : null;
    const next = idx < REGION_LIST.length - 1 ? REGION_LIST[idx + 1] : null;

    const spawnPortal = (x: number, y: number, label: string, color: number, onClick: () => void): void => {
      const outer = this.add
        .circle(x, y, 28, color, 0.28)
        .setStrokeStyle(3, color, 0.95)
        .setDepth(DEPTH.popup + 2)
        .setInteractive({ useHandCursor: true });
      const inner = this.add
        .circle(x, y, 16, 0xffffff, 0.55)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.popup + 2.5);
      const txt = this.add
        .text(x, y - 40, label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fef3c7',
          backgroundColor: 'rgba(10, 14, 26, 0.88)',
          stroke: '#050811',
          strokeThickness: 2,
          padding: { x: 6, y: 3 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(DEPTH.popup + 3);
      this.tweens.add({ targets: [outer, inner], scaleX: 1.12, scaleY: 1.12, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      outer.on('pointerdown', onClick);
      this.rendered?.objects.push(outer, inner, txt);
    };

    if (prev) {
      spawnPortal(82, SCENIC_H * 0.54, `← ${prev.label}`, 0x38bdf8, () => {
        this.buildRegion(prev.id);
        this.refreshToolbar();
      });
    } else {
      spawnPortal(82, SCENIC_H * 0.54, this.returnToGame ? '← Về Havenfall' : '← Màn hình chính', 0xf472b6, () => {
        if (this.returnToGame) {
          this.scene.start(SCENE_KEYS.game);
          this.scene.launch(SCENE_KEYS.ui);
          this.scene.bringToTop(SCENE_KEYS.ui);
        } else {
          this.scene.start(SCENE_KEYS.title);
        }
      });
    }

    if (next) {
      spawnPortal(SCENIC_W - 82, SCENIC_H * 0.54, `${next.label} →`, 0xfacc15, () => {
        this.buildRegion(next.id);
        this.refreshToolbar();
      });
    } else {
      spawnPortal(SCENIC_W - 82, SCENIC_H * 0.54, 'Emerald Deepwood →', 0x34d399, () => {
        void startLazyScene(this, 'EmeraldDeepwoodPreviewScene');
      });
    }
  }

  private applyMood(): void {
    const cfg = MOODS[this.mood];
    this.moodOverlay?.setFillStyle(cfg.color, cfg.alpha);
    for (const g of this.rendered?.glowObjects ?? []) {
      const img = g as Phaser.GameObjects.Image;
      const dayKey = img.getData?.('hfDayKey');
      const nightKey = img.getData?.('hfNightKey');
      if (typeof dayKey === 'string' && typeof nightKey === 'string') {
        const useNight = this.mood === 'twilight' || this.mood === 'night';
        const target = useNight ? nightKey : dayKey;
        if (img.texture?.key !== target && this.textures.exists(target)) img.setTexture(target);
        continue;
      }
      const sunsetA = img.getData('scSunsetAlpha');
      if (typeof sunsetA === 'number') {
        img.setAlpha(this.mood === 'sunset' ? sunsetA : 0);
        continue;
      }
      const dayA = Number(img.getData('scDayAlpha') ?? 0.22);
      const nightA = Number(img.getData('scNightAlpha') ?? 0.56);
      img.setAlpha(dayA + (nightA - dayA) * cfg.glowFactor);
    }
  }

  private applyCamera(): void {
    const cam = this.cameras.main;
    cam.removeBounds();
    cam.setRoundPixels(true);
    const zoom = this.fitOverview
      ? Math.min(this.scale.width / SCENIC_W, (this.scale.height - 54) / SCENIC_H) * 0.98
      : 1;
    cam.setZoom(zoom);
    cam.centerOn(Math.round(SCENIC_W / 2), Math.round(SCENIC_H / 2 - 20));
  }

  private createToolbar(): void {
    const bar = document.createElement('div');
    bar.id = 'scenic-regions-bar';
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
    title.textContent = 'AS-ART-006 SCENIC:';
    title.style.cssText = 'color:#facc15;font-weight:bold;margin-right:4px;';
    bar.appendChild(title);

    bar.appendChild(
      mkBtn('Emerald Deepwood', () => { void startLazyScene(this, 'EmeraldDeepwoodPreviewScene'); }),
    );
    for (const r of REGION_LIST) {
      bar.appendChild(
        mkBtn(r.label, () => {
          this.buildRegion(r.id);
          this.refreshToolbar();
        }, r.id === this.activeId),
      );
    }

    for (const m of ['morning', 'afternoon', 'sunset', 'twilight', 'night'] as const) {
      bar.appendChild(
        mkBtn(MOODS[m].label, () => {
          this.mood = m;
          this.applyMood();
          this.refreshToolbar();
        }, this.mood === m),
      );
    }

    bar.append(
      mkBtn(this.fitOverview ? '1X CRISP' : 'FIT ALL', () => {
        this.fitOverview = !this.fitOverview;
        this.applyCamera();
        this.refreshToolbar();
      }),
      mkBtn(this.showLabels ? 'HIDE LABELS' : 'SHOW LABELS', () => {
        this.showLabels = !this.showLabels;
        for (const l of this.labelObjects) l.setVisible(this.showLabels);
        this.refreshToolbar();
      }),
      mkBtn(this.returnToGame ? '← VỀ HAVENFALL' : 'EXIT TITLE', () => {
        if (this.returnToGame) {
          this.scene.start(SCENE_KEYS.game);
          this.scene.launch(SCENE_KEYS.ui);
          this.scene.bringToTop(SCENE_KEYS.ui);
        } else {
          this.scene.start(SCENE_KEYS.title);
        }
      }),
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
    this.clearRegion();
  }
}
