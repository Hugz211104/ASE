import type Phaser from 'phaser';
import { WAVE1_AUDIO_TRACKS } from '../assets/Wave1AssetManifest';
import type { ZoneId } from '../config/constants';
import { AudioManager } from './AudioManager';
import { BgmSynth } from './BgmSynth';

/**
 * Plays Wave 1 external BGM & ambient loops with runtime codec fallback to BgmSynth.
 * Respects AudioManager.isMuted, AudioManager.bgmVolume, autoplay unlock, and avoids duplicates.
 */
export class AmbientAudioController {
  private bgmSound?: Phaser.Sound.BaseSound;
  private bgmKey = '';
  private bgmBaseVol = 0.3;
  private ambSound?: Phaser.Sound.BaseSound;
  private ambKey = '';
  private ambBaseVol = 0.16;
  private paused = false;

  constructor(private readonly scene: Phaser.Scene) {}

  private getVolumeFor(base: number): number {
    if (AudioManager.isMuted || this.paused) return 0;
    return Math.max(0, Math.min(1, base * AudioManager.bgmVolume));
  }

  private findBaseVol(key: string, fallback: number): number {
    return WAVE1_AUDIO_TRACKS.find((t) => t.key === key)?.defaultVolume ?? fallback;
  }

  setZoneAudio(zone: ZoneId): void {
    if (zone === 'BOSS_ARENA') {
      this.stopAll();
      BgmSynth.setMode('BOSS');
      BgmSynth.setPaused(false);
      return;
    }

    const desiredBgm = zone === 'TOWN' ? 'w1_bgm_havenfall' : 'w1_bgm_deepwood';
    const desiredAmb = zone === 'TOWN' ? 'w1_amb_hearth' : '';

    const hasExternalBgm = this.playBgmIfCached(desiredBgm);
    if (hasExternalBgm) {
      BgmSynth.stop();
    } else {
      BgmSynth.setMode('DUNGEON');
      BgmSynth.setPaused(false);
    }

    if (desiredAmb) {
      this.playAmbienceIfCached(desiredAmb);
    } else {
      this.stopAmbience();
    }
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
      const snd = this.scene.sound.add(key, { loop: true, volume: this.getVolumeFor(this.bgmBaseVol) });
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
      const snd = this.scene.sound.add(key, { loop: true, volume: this.getVolumeFor(this.ambBaseVol) });
      snd.play();
      this.ambSound = snd;
      this.ambKey = key;
      return true;
    } catch {
      return false;
    }
  }

  syncVolumes(): void {
    const bgmVol = this.getVolumeFor(this.bgmBaseVol);
    const ambVol = this.getVolumeFor(this.ambBaseVol);
    if (this.bgmSound && 'setVolume' in this.bgmSound) {
      (this.bgmSound as Phaser.Sound.WebAudioSound).setVolume(bgmVol);
    }
    if (this.ambSound && 'setVolume' in this.ambSound) {
      (this.ambSound as Phaser.Sound.WebAudioSound).setVolume(ambVol);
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
    this.stopAll();
  }
}
