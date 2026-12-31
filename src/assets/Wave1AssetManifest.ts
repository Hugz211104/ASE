import type Phaser from 'phaser';

export interface Wave1ImageSpec {
  readonly key: string;
  readonly path: string;
  readonly sourceId: string;
  readonly nativeTileSize: 16 | 32;
  readonly recommendedScale: 1 | 2;
}

export interface Wave1SheetSpec {
  readonly key: string;
  readonly path: string;
  readonly sourceId: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly frames: number;
  readonly fps: number;
  readonly loop: boolean;
}

export interface Wave1AudioSpec {
  readonly key: string;
  readonly oggPath?: string;
  readonly mp3Path?: string;
  readonly sourceId: string;
  readonly defaultVolume: number;
}

export const WAVE1_ENV_TEXTURES: readonly Wave1ImageSpec[] = [
  { key: 'w1_cainos_grass', path: 'assets/external/environment/cainos_grass_tiles.png', sourceId: 'A-01', nativeTileSize: 32, recommendedScale: 1 },
  { key: 'w1_cainos_stone', path: 'assets/external/environment/cainos_stone_ground.png', sourceId: 'A-01', nativeTileSize: 32, recommendedScale: 1 },
  { key: 'w1_cainos_wall', path: 'assets/external/environment/cainos_wall_tiles.png', sourceId: 'A-01', nativeTileSize: 32, recommendedScale: 1 },
  { key: 'w1_cainos_plants', path: 'assets/external/environment/cainos_plants.png', sourceId: 'A-01', nativeTileSize: 32, recommendedScale: 1 },
  { key: 'w1_cainos_props', path: 'assets/external/environment/cainos_props.png', sourceId: 'A-01', nativeTileSize: 32, recommendedScale: 1 },
  { key: 'w1_cainos_struct', path: 'assets/external/environment/cainos_struct.png', sourceId: 'A-01', nativeTileSize: 32, recommendedScale: 1 },
  { key: 'w1_stealthix_spring', path: 'assets/external/environment/stealthix_nature_spring.png', sourceId: 'A-02', nativeTileSize: 16, recommendedScale: 2 },
  { key: 'w1_stealthix_autumn', path: 'assets/external/environment/stealthix_nature_autumn.png', sourceId: 'A-02', nativeTileSize: 16, recommendedScale: 2 },
  { key: 'w1_stealthix_snow', path: 'assets/external/environment/stealthix_nature_snow.png', sourceId: 'A-02', nativeTileSize: 16, recommendedScale: 2 },
  { key: 'w1_aamat_tiles', path: 'assets/external/environment/aamatniekss_forest_tiles.png', sourceId: 'A-03', nativeTileSize: 16, recommendedScale: 2 },
  { key: 'w1_aamat_deco', path: 'assets/external/environment/aamatniekss_forest_decorations.png', sourceId: 'A-03', nativeTileSize: 16, recommendedScale: 2 },
];

export const WAVE1_AMBIENT_SHEETS: readonly Wave1SheetSpec[] = [
  { key: 'w1_env_fireflies', path: 'assets/external/ambient/env_fireflies_64x64_16f.png', sourceId: 'B-01', frameWidth: 64, frameHeight: 64, frames: 16, fps: 10, loop: true },
  { key: 'w1_env_pollen', path: 'assets/external/ambient/env_pollen_64x64_16f.png', sourceId: 'B-01', frameWidth: 64, frameHeight: 64, frames: 16, fps: 10, loop: true },
  { key: 'w1_env_light_motes', path: 'assets/external/ambient/env_light_motes_64x64_12f.png', sourceId: 'B-01', frameWidth: 64, frameHeight: 64, frames: 12, fps: 10, loop: true },
  { key: 'w1_env_leaves', path: 'assets/external/ambient/env_leaves_128x128_12f.png', sourceId: 'B-01', frameWidth: 128, frameHeight: 128, frames: 12, fps: 10, loop: true },
  { key: 'w1_env_river', path: 'assets/external/ambient/env_river_surface_64x32_8f.png', sourceId: 'B-01', frameWidth: 64, frameHeight: 32, frames: 8, fps: 8, loop: true },
  { key: 'w1_env_ripples', path: 'assets/external/ambient/env_rain_ripples_32x16_12f.png', sourceId: 'B-01', frameWidth: 32, frameHeight: 16, frames: 12, fps: 12, loop: true },
  { key: 'w1_wx_rain', path: 'assets/external/weather/wx_rain_128x128_8f.png', sourceId: 'C-01', frameWidth: 128, frameHeight: 128, frames: 8, fps: 16, loop: true },
  { key: 'w1_wx_heavy_rain', path: 'assets/external/weather/wx_heavy_rain_128x128_8f.png', sourceId: 'C-01', frameWidth: 128, frameHeight: 128, frames: 8, fps: 20, loop: true },
  { key: 'w1_wx_fog', path: 'assets/external/weather/wx_fog_bank_256x64_16f.png', sourceId: 'C-01', frameWidth: 256, frameHeight: 64, frames: 16, fps: 8, loop: true },
  { key: 'w1_wx_snow', path: 'assets/external/weather/wx_snow_128x128_12f.png', sourceId: 'C-01', frameWidth: 128, frameHeight: 128, frames: 12, fps: 12, loop: true },
  { key: 'w1_wx_aurora', path: 'assets/external/weather/wx_aurora_256x64_16f.png', sourceId: 'C-01', frameWidth: 256, frameHeight: 64, frames: 16, fps: 8, loop: true },
];

export const WAVE1_AUDIO_TRACKS: readonly Wave1AudioSpec[] = [
  { key: 'w1_bgm_havenfall', oggPath: 'assets/external/audio/bgm_havenfall_village.ogg', sourceId: 'F-02', defaultVolume: 0.34 },
  { key: 'w1_bgm_title', oggPath: 'assets/external/audio/bgm_title_sanctuary.ogg', sourceId: 'F-02', defaultVolume: 0.32 },
  { key: 'w1_bgm_deepwood', oggPath: 'assets/external/audio/bgm_deepwood_explore.ogg', sourceId: 'F-02', defaultVolume: 0.3 },
  { key: 'w1_amb_hearth', mp3Path: 'assets/external/audio/amb_hearth_fire.mp3', sourceId: 'F-01', defaultVolume: 0.16 },
];

/**
 * Runtime codec capability detection (does not rely solely on user-agent strings).
 */
export function detectAudioCodecSupport(): { oggVorbis: boolean; mp3: boolean } {
  if (typeof document === 'undefined') return { oggVorbis: false, mp3: false };
  try {
    const audio = document.createElement('audio');
    const ogg = audio.canPlayType('audio/ogg; codecs="vorbis"');
    const mp3 = audio.canPlayType('audio/mpeg');
    return {
      oggVorbis: ogg === 'probably' || ogg === 'maybe',
      mp3: mp3 === 'probably' || mp3 === 'maybe',
    };
  } catch {
    return { oggVorbis: false, mp3: false };
  }
}

export function selectAudioUrl(
  spec: Wave1AudioSpec,
  caps: { oggVorbis: boolean; mp3: boolean },
): string | null {
  if (spec.oggPath && caps.oggVorbis) return spec.oggPath;
  if (spec.mp3Path && caps.mp3) return spec.mp3Path;
  return null;
}

export function preloadWave1Assets(scene: Phaser.Scene, includeEnvSheets = false): void {
  if (includeEnvSheets) {
    for (const img of WAVE1_ENV_TEXTURES) {
      if (!scene.textures.exists(img.key)) {
        scene.load.image(img.key, img.path);
      }
    }
  }

  for (const sheet of WAVE1_AMBIENT_SHEETS) {
    if (!scene.textures.exists(sheet.key)) {
      scene.load.spritesheet(sheet.key, sheet.path, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
      });
    }
  }

  const caps = detectAudioCodecSupport();
  for (const track of WAVE1_AUDIO_TRACKS) {
    if (scene.cache.audio.exists(track.key)) continue;
    const url = selectAudioUrl(track, caps);
    if (url) {
      scene.load.audio(track.key, url);
    }
  }
}

export function registerWave1Animations(scene: Phaser.Scene): void {
  for (const s of WAVE1_AMBIENT_SHEETS) {
    if (!scene.textures.exists(s.key)) continue;
    if (scene.anims.exists(s.key)) continue;
    scene.anims.create({
      key: s.key,
      frames: scene.anims.generateFrameNumbers(s.key, { start: 0, end: s.frames - 1 }),
      frameRate: s.fps,
      repeat: s.loop ? -1 : 0,
    });
  }
}
