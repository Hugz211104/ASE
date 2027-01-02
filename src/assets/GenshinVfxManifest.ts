import Phaser from 'phaser';

export const GENSHIN_VFX_KEYS = {
  sigil1: 'gvfx_sigil_1',
  sigil2: 'gvfx_sigil_2',
  sigil6: 'gvfx_sigil_6',
  speedRadial: 'gvfx_speed_radial',
  healingSeal: 'gvfx_healing_seal',
} as const;

const GENSHIN_SHEETS: ReadonlyArray<{
  key: string;
  path: string;
  frameWidth: number;
  frameHeight: number;
  frameRate: number;
  repeat: number;
}> = [
  { key: GENSHIN_VFX_KEYS.sigil1, path: 'assets/vfx_genshin/genshin_sigil_1.png', frameWidth: 128, frameHeight: 128, frameRate: 10, repeat: -1 },
  { key: GENSHIN_VFX_KEYS.sigil2, path: 'assets/vfx_genshin/genshin_sigil_2.png', frameWidth: 128, frameHeight: 128, frameRate: 10, repeat: -1 },
  { key: GENSHIN_VFX_KEYS.sigil6, path: 'assets/vfx_genshin/genshin_sigil_6.png', frameWidth: 128, frameHeight: 128, frameRate: 10, repeat: -1 },
  { key: GENSHIN_VFX_KEYS.speedRadial, path: 'assets/vfx_genshin/genshin_speed_radial.png', frameWidth: 128, frameHeight: 128, frameRate: 28, repeat: 0 },
  { key: GENSHIN_VFX_KEYS.healingSeal, path: 'assets/vfx_genshin/genshin_healing_seal.png', frameWidth: 64, frameHeight: 64, frameRate: 7, repeat: -1 },
];

export function preloadGenshinVfxAssets(scene: Phaser.Scene): void {
  for (const s of GENSHIN_SHEETS) {
    if (!scene.textures.exists(s.key)) {
      scene.load.spritesheet(s.key, s.path, {
        frameWidth: s.frameWidth,
        frameHeight: s.frameHeight,
      });
    }
  }
}

export function registerGenshinVfxAnims(scene: Phaser.Scene): void {
  for (const s of GENSHIN_SHEETS) {
    if (!scene.textures.exists(s.key)) continue;
    scene.textures.get(s.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    if (!scene.anims.exists(s.key)) {
      const frames = scene.anims.generateFrameNumbers(s.key, {});
      if (frames.length > 0) {
        scene.anims.create({
          key: s.key,
          frames,
          frameRate: s.frameRate,
          repeat: s.repeat,
        });
      }
    }
  }
}
