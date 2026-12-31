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

    // Row 1: Environment tilesets (Cainos 32x32 native vs Stealthix/aamatniekss 16x16 @ 2x)
    const envShowcase: Array<{ key: string; label: string; x: number; y: number; scale: number; cropW: number; cropH: number }> = [
      { key: 'w1_cainos_grass', label: 'A-01 Cainos Grass (32px 1x)', x: 14, y: 48, scale: 0.5, cropW: 256, cropH: 160 },
      { key: 'w1_cainos_stone', label: 'A-01 Cainos Stone (32px 1x)', x: 152, y: 48, scale: 0.5, cropW: 256, cropH: 160 },
      { key: 'w1_stealthix_spring', label: 'A-02 Stealthix Spring (16px 2x)', x: 290, y: 48, scale: 0.5, cropW: 256, cropH: 160 },
      { key: 'w1_aamat_tiles', label: 'A-03 aamatniekss Forest (16px 2x)', x: 430, y: 48, scale: 0.85, cropW: 128, cropH: 96 },
      { key: 'w1_aamat_deco', label: 'A-03 Forest Props (16px 2x)', x: 545, y: 48, scale: 0.35, cropW: 256, cropH: 256 },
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
