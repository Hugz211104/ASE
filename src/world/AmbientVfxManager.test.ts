import { beforeEach, describe, expect, it, vi } from 'vitest';

const bgmSynthMock = vi.hoisted(() => ({
  setMode: vi.fn(),
  setPaused: vi.fn(),
  stop: vi.fn(),
}));

vi.mock('phaser', () => ({
  default: {
    BlendModes: { ADD: 1 },
    Math: {
      Between: (min: number) => min,
      FloatBetween: (min: number) => min,
    },
  },
}));

vi.mock('../audio/BgmSynth', () => ({ BgmSynth: bgmSynthMock }));

import { AmbientAudioController } from '../audio/AmbientAudioController';
import { AudioManager } from '../audio/AudioManager';
import { ENVIRONMENT_PROFILES, resolveEnvironmentProfile } from '../config/environmentProfiles';
import { AmbientVfxManager } from './AmbientVfxManager';

function createFakeScene(availableKeys: string[] = [], cachedAudio: string[] = []) {
  const keySet = new Set(availableKeys);
  const audioSet = new Set(cachedAudio);
  const sprites: Array<{ active: boolean; destroy: ReturnType<typeof vi.fn> }> = [];
  const sounds: Array<{ key: string; isPlaying: boolean; volume: number; play: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; destroy: ReturnType<typeof vi.fn>; setVolume: ReturnType<typeof vi.fn> }> = [];

  const scene = {
    scale: { width: 640, height: 360, on: vi.fn(), off: vi.fn() },
    textures: { exists: (k: string) => keySet.has(k) },
    anims: { exists: (k: string) => keySet.has(k) },
    tweens: { add: vi.fn(), killTweensOf: vi.fn() },
    add: {
      sprite: vi.fn(() => {
        const sp = {
          active: true,
          x: 0,
          y: 0,
          setDepth() { return this; },
          setAlpha() { return this; },
          setScrollFactor() { return this; },
          setBlendMode() { return this; },
          play: vi.fn(),
          destroy: vi.fn(function (this: { active: boolean }) { this.active = false; }),
        };
        sprites.push(sp);
        return sp;
      }),
    },
    cache: { audio: { exists: (k: string) => audioSet.has(k) } },
    sound: {
      add: vi.fn((key: string, cfg: { volume: number }) => {
        const snd = {
          key,
          isPlaying: false,
          volume: cfg.volume,
          play: vi.fn(function (this: { isPlaying: boolean }) { this.isPlaying = true; }),
          stop: vi.fn(function (this: { isPlaying: boolean }) { this.isPlaying = false; }),
          destroy: vi.fn(),
          setVolume: vi.fn(function (this: { volume: number }, v: number) { this.volume = v; }),
        };
        sounds.push(snd);
        return snd;
      }),
    },
  };
  return { scene, sprites, sounds };
}

describe('EnvironmentProfiles, AmbientVfxManager & AmbientAudioController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    AudioManager.setParticleDensity('medium');
    AudioManager.setBgmVolume(0.8);
    AudioManager.setAmbientVolume(0.7);
    if (AudioManager.isMuted) AudioManager.toggleMute();
  });

  it('resolves distinct profiles for Havenfall, Emerald Deepwood, and Dungeon/Boss Arena', () => {
    expect(resolveEnvironmentProfile('TOWN', 'emerald_forest').id).toBe('havenfall');
    expect(resolveEnvironmentProfile('FIELD', 'emerald_forest').id).toBe('emerald_deepwood');
    expect(resolveEnvironmentProfile('FIELD', 'shadow_cavern').id).toBe('dungeon_arena');
    expect(resolveEnvironmentProfile('BOSS_ARENA', 'emerald_forest').id).toBe('dungeon_arena');
  });

  it('respects density levels, avoids duplicate weather layers, and cleans up idempotently', () => {
    const keys = [
      'w1_env_leaves', 'w1_env_pollen', 'w1_env_light_motes', 'w1_env_fireflies',
      'w1_wx_rain', 'w1_wx_fog', 'w1_wx_aurora',
    ];
    const { scene, sprites } = createFakeScene(keys);
    const mgr = new AmbientVfxManager(scene as unknown as Phaser.Scene);

    mgr.configure('FIELD', { biomeId: 'emerald_forest', timeOfDay: 'day', weather: 'rain' }, 2048, 2048);
    const medCount = mgr.activeAmbientCount;
    expect(medCount).toBeGreaterThan(0);
    expect(mgr.activeWeatherOverlayKey).toBe('w1_wx_rain');

    // Switch weather -> old rain tiles destroyed, new fog overlay active
    mgr.configure('FIELD', { biomeId: 'emerald_forest', timeOfDay: 'night', weather: 'mystic_fog' }, 2048, 2048);
    expect(mgr.activeWeatherOverlayKey).toBe('w1_wx_fog');

    // Disable ambient VFX via settings -> 0 active ambient sprites
    AudioManager.setParticleDensity('disabled');
    expect(mgr.activeAmbientCount).toBe(0);
    expect(mgr.activeWeatherOverlayKey).toBe('');

    // Re-enable low vs high density
    AudioManager.setParticleDensity('low');
    const lowCount = mgr.activeAmbientCount;
    AudioManager.setParticleDensity('high');
    expect(mgr.activeAmbientCount).toBeGreaterThan(lowCount);

    // Idempotent destroy
    mgr.destroy();
    mgr.destroy();
    expect(mgr.activeAmbientCount).toBe(0);
    expect(sprites.every((s) => !s.active)).toBe(true);
  });

  it('prevents duplicate audio playback, syncs mute, and falls back to BgmSynth when audio is missing', () => {
    const { scene, sounds } = createFakeScene([], ['w1_bgm_havenfall', 'w1_amb_hearth']);
    const ctrl = new AmbientAudioController(scene as unknown as Phaser.Scene);

    // Applying Havenfall twice does NOT spawn duplicate sound instances
    ctrl.applyProfile(ENVIRONMENT_PROFILES.havenfall, 'TOWN');
    ctrl.applyProfile(ENVIRONMENT_PROFILES.havenfall, 'TOWN');
    expect(sounds).toHaveLength(2);
    expect(ctrl.currentBgmKey).toBe('w1_bgm_havenfall');
    expect(ctrl.currentAmbienceKey).toBe('w1_amb_hearth');
    expect(bgmSynthMock.stop).toHaveBeenCalled();

    // Mute sets volumes to 0 immediately
    AudioManager.toggleMute();
    expect(sounds[0].volume).toBe(0);
    expect(sounds[1].volume).toBe(0);
    AudioManager.toggleMute();

    // Missing audio track (Deepwood not in cache) falls back cleanly to BgmSynth
    ctrl.applyProfile(ENVIRONMENT_PROFILES.emerald_deepwood, 'FIELD');
    expect(ctrl.currentBgmKey).toBe('');
    expect(bgmSynthMock.setMode).toHaveBeenCalledWith('DUNGEON');

    // Idempotent destroy stops all sounds
    ctrl.destroy();
    ctrl.destroy();
    expect(ctrl.currentBgmKey).toBe('');
  });
});
