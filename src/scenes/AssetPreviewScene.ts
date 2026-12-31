import Phaser from 'phaser';
import {
  preloadWave1Assets,
  registerWave1Animations,
  WAVE1_AMBIENT_SHEETS,
  WAVE1_ENV_TEXTURES,
} from '../assets/Wave1AssetManifest';
import { SCENE_KEYS } from '../config/constants';
import { AudioManager } from '../audio/AudioManager';
import { UI_FONT } from '../ui/UiHelpers';

/**
 * Isolated visual review scene for AS-003 Wave 1 assets (accessed via ?preview=wave1).
 * Does not alter production gameplay.
 */
export class AssetPreviewScene extends Phaser.Scene {
  private activeAudio?: Phaser.Sound.BaseSound;

  constructor() {
    super('AssetPreviewScene');
  }

  preload(): void {
    preloadWave1Assets(this, true);
  }

  create(): void {
    registerWave1Animations(this);
    this.cameras.main.setBackgroundColor(0x0d111d);

    const styleTitle = { fontFamily: UI_FONT, fontSize: '12px', fontStyle: 'bold', color: '#fef08a' };
    const styleSub = { fontFamily: UI_FONT, fontSize: '9px', color: '#94a3b8' };

    this.add.text(12, 8, 'AETHER SPIRE — WAVE 1 ASSET PREVIEW (AS-003)', styleTitle).setResolution(2);
    this.add.text(12, 23, '1x Native 32x32 (Cainos) | 2x Integer 16x16 (Stealthix / aamatniekss) | Animated Weather & Ambient FX (B-01/C-01)', styleSub).setResolution(2);

    // Row 1: Environment tilesets (evenly spaced 5 columns across 640px, zero label overlap)
    const envShowcase: Array<{ key: string; label: string; x: number; y: number; scale: number; cropW: number; cropH: number }> = [
      { key: 'w1_cainos_grass', label: 'A-01 Grass (32px 1x)', x: 12, y: 48, scale: 0.45, cropW: 256, cropH: 170 },
      { key: 'w1_cainos_stone', label: 'A-01 Stone (32px 1x)', x: 138, y: 48, scale: 0.45, cropW: 256, cropH: 170 },
      { key: 'w1_stealthix_spring', label: 'A-02 Spring (16px 2x)', x: 264, y: 48, scale: 0.45, cropW: 256, cropH: 170 },
      { key: 'w1_aamat_tiles', label: 'A-03 Forest (16px 2x)', x: 390, y: 48, scale: 0.8, cropW: 128, cropH: 96 },
      { key: 'w1_aamat_deco', label: 'A-03 Props (16px 2x)', x: 516, y: 48, scale: 0.38, cropW: 256, cropH: 200 },
    ];

    for (const item of envShowcase) {
      this.add.text(item.x, item.y - 11, item.label, styleSub).setResolution(2);
      if (this.textures.exists(item.key)) {
        this.add.image(item.x, item.y, item.key).setOrigin(0, 0).setCrop(0, 0, item.cropW, item.cropH).setScale(item.scale);
      }
    }

    // Row 2: Animated Ambient VFX & Weather Overlays (B-01 / C-01)
    this.add.text(14, 152, 'ANIMATED AMBIENT & WEATHER LOOPS (B-01 / C-01 — Nearest-Neighbor)', styleTitle).setResolution(2);
    const fxKeys = WAVE1_AMBIENT_SHEETS.slice(0, 10);
    fxKeys.forEach((spec, idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const bx = 14 + col * 124;
      const by = 172 + row * 82;
      this.add.rectangle(bx, by, 116, 68, 0x161f33, 0.95).setOrigin(0, 0).setStrokeStyle(1, 0x334155);
      this.add.text(bx + 4, by + 2, spec.key.replace('w1_', ''), styleSub).setResolution(2);
      if (this.textures.exists(spec.key) && this.anims.exists(spec.key)) {
        const sp = this.add.sprite(bx + 58, by + 40, spec.key);
        const fit = Math.min(96 / spec.frameWidth, 48 / spec.frameHeight, 1.5);
        sp.setScale(fit).play(spec.key);
      }
    });

    // Bottom bar: Audio test buttons & Return to Title
    const btns: Array<{ label: string; key: string; x: number }> = [
      { label: '▶ Havenfall BGM', key: 'w1_bgm_havenfall', x: 14 },
      { label: '▶ Deepwood BGM', key: 'w1_bgm_deepwood', x: 132 },
      { label: '▶ Hearth Fire MP3', key: 'w1_amb_hearth', x: 252 },
    ];
    for (const b of btns) {
      const txt = this.add.text(b.x, 340, b.label, { ...styleSub, backgroundColor: '#1e293b', color: '#38bdf8', padding: { x: 6, y: 3 } })
        .setResolution(2)
        .setInteractive({ useHandCursor: true });
      txt.on('pointerdown', () => {
        AudioManager.unlock();
        this.activeAudio?.stop();
        this.activeAudio?.destroy();
        if (this.cache.audio.exists(b.key)) {
          this.activeAudio = this.sound.add(b.key, { loop: true, volume: 0.35 });
          this.activeAudio.play();
        }
      });
    }

    const backBtn = this.add.text(530, 340, '[EXIT TO TITLE]', { ...styleSub, backgroundColor: '#312e81', color: '#fef08a', padding: { x: 6, y: 3 } })
      .setResolution(2)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      this.activeAudio?.stop();
      this.activeAudio?.destroy();
      this.scene.start(SCENE_KEYS.title);
    });

    // Keep unused import lint happy while exposing count in header
    this.add.text(440, 8, `Loaded Env:${WAVE1_ENV_TEXTURES.length} FX:${WAVE1_AMBIENT_SHEETS.length}`, styleSub).setResolution(2);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.activeAudio?.stop();
      this.activeAudio?.destroy();
      this.activeAudio = undefined;
    });
  }
}
