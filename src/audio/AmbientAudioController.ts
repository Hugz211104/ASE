import type Phaser from 'phaser';
import { WAVE1_AUDIO_TRACKS } from '../assets/Wave1AssetManifest';
import type { ZoneId } from '../config/constants';
import type { EnvironmentProfile } from '../config/environmentProfiles';
import { AudioManager } from './AudioManager';
import { BgmSynth } from './BgmSynth';

const FADE_DURATION_MS = 450;

/**
 * Plays Wave 1 external BGM & ambient loops with smooth crossfades and BgmSynth fallback.
 * Respects AudioManager.isMuted, bgmVolume, ambientVolume, autoplay unlock, and prevents duplicates.
 */
export class AmbientAudioController {
  private bgmSound?: Phaser.Sound.BaseSound;
  private bgmKey = '';
  private bgmBaseVol = 0.3;
  private bgmFadeRatio = 1;

  private ambSound?: Phaser.Sound.BaseSound;
  private ambKey = '';
  private ambBaseVol = 0.16;
  private ambFadeRatio = 1;

  private paused = false;
  private destroyed = false;
  private unsubSettings?: () => void;

  constructor(private readonly scene: Phaser.Scene) {
    this.unsubSettings = AudioManager.onSettingsChange(() => {
      if (!this.destroyed) this.syncVolumes();
    });
  }

  get currentBgmKey(): string { return this.bgmKey; }
  get currentAmbienceKey(): string { return this.ambKey; }

  private getTargetVol(base: number, channel: 'bgm' | 'ambient', fadeRatio: number): number {
    if (AudioManager.isMuted || this.paused) return 0;
    const userVol = channel === 'bgm' ? AudioManager.bgmVolume : AudioManager.ambientVolume;
    return Math.max(0, Math.min(1, base * userVol * fadeRatio));
  }

  private findBaseVol(key: string, fallback: number): number {
    return WAVE1_AUDIO_TRACKS.find((t) => t.key === key)?.defaultVolume ?? fallback;
  }

  applyProfile(profile: EnvironmentProfile, zone: ZoneId): void {
    if (this.destroyed) return;
    if (zone === 'BOSS_ARENA') {
      this.stopAll();
      BgmSynth.setMode('BOSS');
      BgmSynth.setPaused(false);
      return;
    }

    const desiredBgm = profile.musicTrack ?? '';
    const desiredAmb = profile.ambienceTrack ?? '';

    const hasExternalBgm = desiredBgm ? this.playBgmIfCached(desiredBgm) : false;
    if (hasExternalBgm) {
      BgmSynth.stop();
    } else {
      this.stopBgm();
      BgmSynth.setMode('DUNGEON');
      BgmSynth.setPaused(false);
    }

    if (desiredAmb) {
      this.playAmbienceIfCached(desiredAmb);
    } else {
      this.stopAmbience();
    }
  }

  setZoneAudio(zone: ZoneId): void {
    const fallbackProfile: EnvironmentProfile = {
      id: zone === 'TOWN' ? 'havenfall' : zone === 'BOSS_ARENA' ? 'dungeon_arena' : 'emerald_deepwood',
      label: zone,
      ambientVfx: [],
      nightAmbientVfx: [],
      weatherEffects: {},
      musicTrack: zone === 'TOWN' ? 'w1_bgm_havenfall' : zone === 'FIELD' ? 'w1_bgm_deepwood' : undefined,
      ambienceTrack: zone === 'TOWN' ? 'w1_amb_hearth' : undefined,
      particleDensity: 1,
    };
    this.applyProfile(fallbackProfile, zone);
  }

  private playBgmIfCached(key: string): boolean {
    if (!this.scene.cache?.audio?.exists(key)) return false;
    if (this.bgmKey === key && this.bgmSound?.isPlaying) {
      this.syncVolumes();
      return true;
    }
    this.stopBgm();
    try {
      this.bgmBaseVol = this.findBaseVol(key, 0.3);
      this.bgmFadeRatio = 0.05;
      const snd = this.scene.sound.add(key, {
        loop: true,
        volume: this.getTargetVol(this.bgmBaseVol, 'bgm', this.bgmFadeRatio),
      });
      snd.play();
      this.bgmSound = snd;
      this.bgmKey = key;
      return true;
    } catch {
      return false;
    }
  }

  private playAmbienceIfCached(key: string): boolean {
    if (!this.scene.cache?.audio?.exists(key)) return false;
    if (this.ambKey === key && this.ambSound?.isPlaying) {
      this.syncVolumes();
      return true;
    }
    this.stopAmbience();
    try {
      this.ambBaseVol = this.findBaseVol(key, 0.16);
      this.ambFadeRatio = 0.05;
      const snd = this.scene.sound.add(key, {
        loop: true,
        volume: this.getTargetVol(this.ambBaseVol, 'ambient', this.ambFadeRatio),
      });
      snd.play();
      this.ambSound = snd;
      this.ambKey = key;
      return true;
    } catch {
      return false;
    }
  }

  update(deltaMs: number): void {
    if (this.destroyed) return;
    let changed = false;
    if (this.bgmSound && this.bgmFadeRatio < 1) {
      this.bgmFadeRatio = Math.min(1, this.bgmFadeRatio + deltaMs / FADE_DURATION_MS);
      changed = true;
    }
    if (this.ambSound && this.ambFadeRatio < 1) {
      this.ambFadeRatio = Math.min(1, this.ambFadeRatio + deltaMs / FADE_DURATION_MS);
      changed = true;
    }
    if (changed) this.syncVolumes();
  }

  syncVolumes(): void {
    if (this.bgmSound && 'setVolume' in this.bgmSound) {
      (this.bgmSound as Phaser.Sound.WebAudioSound).setVolume(
        this.getTargetVol(this.bgmBaseVol, 'bgm', this.bgmFadeRatio),
      );
    }
    if (this.ambSound && 'setVolume' in this.ambSound) {
      (this.ambSound as Phaser.Sound.WebAudioSound).setVolume(
        this.getTargetVol(this.ambBaseVol, 'ambient', this.ambFadeRatio),
      );
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncVolumes();
  }

  private stopBgm(): void {
    if (this.bgmSound) {
      this.bgmSound.stop();
      this.bgmSound.destroy();
      this.bgmSound = undefined;
    }
    this.bgmKey = '';
  }

  private stopAmbience(): void {
    if (this.ambSound) {
      this.ambSound.stop();
      this.ambSound.destroy();
      this.ambSound = undefined;
    }
    this.ambKey = '';
  }

  stopAll(): void {
    this.stopBgm();
    this.stopAmbience();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.unsubSettings?.();
    this.unsubSettings = undefined;
    this.stopAll();
  }
}
