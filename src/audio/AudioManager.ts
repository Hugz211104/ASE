import type { ParticleDensityLevel } from '../config/environmentProfiles';
import type { WeaponType } from '../items/ItemTypes';

/**
 * Web Audio API synthesizer for crisp, punchy medieval-action SFX.
 * Distinct weapon acoustic signatures, meaty impact crunches, and blacksmith anvil harmonics.
 */
const SETTINGS_KEY = 'aether_spire_settings_v1';

class SaoAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private muted = false;
  private gamePaused = false;
  private sfxVol = 0.8;
  private bgmVol = 0.8;
  private ambientVol = 0.7;
  private _ambientVfxEnabled = true;
  private _particleDensity: ParticleDensityLevel = 'medium';
  private readonly settingsListeners = new Set<() => void>();

  constructor() {
    this.loadSettings();
  }

  get isMuted(): boolean { return this.muted; }
  get sfxVolume(): number { return this.sfxVol; }
  get bgmVolume(): number { return this.bgmVol; }
  get ambientVolume(): number { return this.ambientVol; }
  get ambientVfxEnabled(): boolean { return this._ambientVfxEnabled; }
  get particleDensity(): ParticleDensityLevel { return this._particleDensity; }

  onSettingsChange(fn: () => void): () => void {
    this.settingsListeners.add(fn);
    return () => { this.settingsListeners.delete(fn); };
  }

  private notifySettings(): void {
    for (const fn of this.settingsListeners) fn();
  }

  private loadSettings(): void {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SETTINGS_KEY) : null;
      if (!raw) return;
      const p = JSON.parse(raw) as {
        sfxVol?: number;
        bgmVol?: number;
        ambientVol?: number;
        muted?: boolean;
        ambientVfxEnabled?: boolean;
        particleDensity?: ParticleDensityLevel;
      };
      if (typeof p.sfxVol === 'number') this.sfxVol = Math.max(0, Math.min(1, p.sfxVol));
      if (typeof p.bgmVol === 'number') this.bgmVol = Math.max(0, Math.min(1, p.bgmVol));
      if (typeof p.ambientVol === 'number') this.ambientVol = Math.max(0, Math.min(1, p.ambientVol));
      if (typeof p.muted === 'boolean') this.muted = p.muted;
      if (typeof p.ambientVfxEnabled === 'boolean') this._ambientVfxEnabled = p.ambientVfxEnabled;
      if (p.particleDensity && ['disabled', 'low', 'medium', 'high'].includes(p.particleDensity)) {
        this._particleDensity = p.particleDensity;
      }
    } catch { /* ignore */ }
  }

  private saveSettings(): void {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          SETTINGS_KEY,
          JSON.stringify({
            sfxVol: this.sfxVol,
            bgmVol: this.bgmVol,
            ambientVol: this.ambientVol,
            muted: this.muted,
            ambientVfxEnabled: this._ambientVfxEnabled,
            particleDensity: this._particleDensity,
          }),
        );
      }
    } catch { /* ignore */ }
    this.notifySettings();
  }

  setSfxVolume(v: number): void {
    this.sfxVol = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
    if (this.sfxGain && this.ctx && !this.gamePaused) this.sfxGain.gain.setValueAtTime(this.sfxVol, this.ctx.currentTime);
    if (this.uiGain && this.ctx) this.uiGain.gain.setValueAtTime(Math.max(0.2, this.sfxVol), this.ctx.currentTime);
    this.saveSettings();
  }

  setBgmVolume(v: number): void {
    this.bgmVol = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
    this.saveSettings();
  }

  setAmbientVolume(v: number): void {
    this.ambientVol = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
    this.saveSettings();
  }

  setAmbientVfxEnabled(enabled: boolean): void {
    this._ambientVfxEnabled = enabled;
    this.saveSettings();
  }

  setParticleDensity(level: ParticleDensityLevel): void {
    this._particleDensity = level;
    this._ambientVfxEnabled = level !== 'disabled';
    this.saveSettings();
  }

  cycleParticleDensity(): ParticleDensityLevel {
    const order: readonly ParticleDensityLevel[] = ['disabled', 'low', 'medium', 'high'];
    const idx = order.indexOf(this._ambientVfxEnabled ? this._particleDensity : 'disabled');
    const next = order[(idx + 1) % order.length];
    this.setParticleDensity(next);
    return next;
  }

  getAudioNodes(): { ctx: AudioContext; master: GainNode } | null {
    if (!this.ctx || !this.masterGain) this.unlock();
    return this.ctx && this.masterGain ? { ctx: this.ctx, master: this.masterGain } : null;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.28;
      this.sfxGain.gain.value = this.gamePaused ? 0 : this.sfxVol;
      this.uiGain.gain.value = Math.max(0.2, this.sfxVol);
      this.sfxGain.connect(this.masterGain);
      this.uiGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime, 0.02);
    }
    this.saveSettings();
    return this.muted;
  }

  setPaused(paused: boolean): void {
    this.gamePaused = paused;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(paused ? 0 : this.sfxVol, this.ctx.currentTime);
    }
  }

  private ready(channel: 'sfx' | 'ui' = 'sfx'): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || (channel === 'sfx' && this.gamePaused)) return null;
    if (!this.ctx || !this.sfxGain || !this.uiGain) this.unlock();
    if (!this.ctx || !this.sfxGain || !this.uiGain || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: channel === 'ui' ? this.uiGain : this.sfxGain };
  }

  private tone(
    r: { ctx: AudioContext; out: AudioNode },
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startTime: number,
    dur: number,
    vol: number,
  ): void {
    const osc = r.ctx.createOscillator();
    const gain = r.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + dur);
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    osc.connect(gain).connect(r.out);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  playSlash(comboStep: number): void {
    this.playWeaponSlash('longsword', comboStep, comboStep >= 2);
  }

  playWeaponSlash(type: WeaponType, comboStep: number, isFinisher: boolean): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    const pitchBoost = isFinisher ? 1.15 : 1 + (comboStep % 3) * 0.08;

    if (type === 'greatsword') {
      // Colossal weighty air-cleave + low steel roar
      const dur = isFinisher ? 0.28 : 0.2;
      this.playNoiseBurst(r.ctx, r.out, now, dur, 420 * pitchBoost, isFinisher ? 0.34 : 0.26);
      this.tone(r, 'sawtooth', 190 * pitchBoost, 48, now, dur, isFinisher ? 0.26 : 0.2);
      this.tone(r, 'sine', 95, 34, now, dur + 0.04, 0.28);
    } else if (type === 'battleaxe') {
      // Brutal low crunching wind cleave
      const dur = isFinisher ? 0.3 : 0.19;
      this.playNoiseBurst(r.ctx, r.out, now, dur, 560, isFinisher ? 0.36 : 0.26);
      this.tone(r, 'sawtooth', 240, 62, now, dur, 0.22);
      this.tone(r, 'sine', 110, 38, now, dur, 0.26);
    } else if (type === 'katana') {
      // Razor high-shing iaido whip
      const dur = isFinisher ? 0.2 : 0.11;
      this.playNoiseBurst(r.ctx, r.out, now, dur, 2200 * pitchBoost, 0.2);
      this.tone(r, 'sine', 1950 * pitchBoost, 1280, now, dur * 1.1, 0.14);
      this.tone(r, 'triangle', 740 * pitchBoost, 240, now, dur, 0.15);
    } else if (type === 'spear') {
      // Supersonic piercing lance whistle
      const dur = isFinisher ? 0.2 : 0.13;
      this.playNoiseBurst(r.ctx, r.out, now, dur, 1650 * pitchBoost, 0.24);
      this.tone(r, 'triangle', 920 * pitchBoost, 180, now, dur, 0.19);
    } else if (type === 'warhammer') {
      // Deep seismic hammer thump + metallic bell clang
      const dur = isFinisher ? 0.34 : 0.22;
      this.playNoiseBurst(r.ctx, r.out, now, dur, 340, isFinisher ? 0.38 : 0.28);
      this.tone(r, 'sawtooth', 155, 36, now, dur, 0.28);
      this.tone(r, 'sine', 84, 28, now, dur + 0.05, 0.32);
    } else if (type === 'scythe') {
      // Eerie reaping wind whoosh + dark harmonic hum
      const dur = isFinisher ? 0.25 : 0.16;
      this.playNoiseBurst(r.ctx, r.out, now, dur, 1180 * pitchBoost, 0.24);
      this.tone(r, 'sawtooth', 420 * pitchBoost, 130, now, dur, 0.18);
      this.tone(r, 'sine', 640, 290, now, dur, 0.14);
    } else if (type === 'rapier') {
      // Crisp piercing foil zing!
      const dur = isFinisher ? 0.16 : 0.09;
      this.playNoiseBurst(r.ctx, r.out, now, dur, 2700 * pitchBoost, 0.18);
      this.tone(r, 'sine', 2280 * pitchBoost, 1450, now, dur, 0.14);
    } else if (type === 'bow') {
      // Taut bowstring twang + arrow whistle!
      this.tone(r, 'triangle', 260, 145, now, 0.12, 0.22);
      this.playNoiseBurst(r.ctx, r.out, now + 0.02, 0.11, 2400 * pitchBoost, 0.18);
    } else if (type === 'staff') {
      // Crystalline arcane cast chime!
      this.tone(r, 'sine', 780 * pitchBoost, 1360 * pitchBoost, now, 0.16, 0.17);
      this.tone(r, 'triangle', 520, 920, now + 0.02, 0.15, 0.14);
    } else if (type === 'gauntlets') {
      // Snappy martial punch impact whip!
      this.playNoiseBurst(r.ctx, r.out, now, 0.08, 1200 * pitchBoost, 0.24);
      this.tone(r, 'sine', 220 * pitchBoost, 65, now, 0.09, 0.24);
    } else if (type === 'twin_daggers') {
      // Rapid crisp double zip!
      this.playNoiseBurst(r.ctx, r.out, now, 0.08, 2500, 0.18);
      this.tone(r, 'triangle', 1150, 420, now, 0.07, 0.14);
      if (isFinisher) {
        this.playNoiseBurst(r.ctx, r.out, now + 0.05, 0.1, 2900, 0.22);
        this.tone(r, 'sine', 1480, 560, now + 0.05, 0.09, 0.16);
      }
    } else {
      // Balanced resonant longsword slash
      const base = comboStep === 0 ? 480 : comboStep === 1 ? 600 : 390;
      const dur = isFinisher ? 0.18 : 0.11;
      this.playNoiseBurst(r.ctx, r.out, now, dur, base * 2.3, isFinisher ? 0.26 : 0.2);
      this.tone(r, 'triangle', base, 115, now, dur, isFinisher ? 0.22 : 0.18);
      if (isFinisher) this.tone(r, 'sine', 140, 52, now, 0.16, 0.18);
    }
  }

  playHitImpact(heavy: boolean, crit: boolean): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    // Punchy low-end body thud
    this.tone(r, 'sine', heavy || crit ? 150 : 120, 36, now, heavy || crit ? 0.15 : 0.09, heavy || crit ? 0.34 : 0.22);
    // Crisp impact snap
    this.playNoiseBurst(r.ctx, r.out, now, heavy ? 0.11 : 0.07, crit ? 2400 : heavy ? 900 : 1400, heavy || crit ? 0.26 : 0.16);
    if (crit) {
      // Blazing metallic crit ring!
      this.tone(r, 'sine', 1760, 2349, now, 0.18, 0.14);
      this.tone(r, 'triangle', 1175, 1760, now + 0.02, 0.16, 0.12);
    }
  }

  playHeavySlam(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.tone(r, 'sine', 125, 28, now, 0.32, 0.42);
    this.tone(r, 'sawtooth', 88, 30, now, 0.26, 0.22);
    this.playNoiseBurst(r.ctx, r.out, now, 0.26, 380, 0.32);
  }

  playForgeHammer(evolved: boolean): void {
    const r = this.ready('ui');
    if (!r) return;
    const now = r.ctx.currentTime;
    // Crisp metallic anvil strike
    this.tone(r, 'triangle', 1420, 1380, now, 0.24, 0.18);
    this.tone(r, 'sine', 2840, 2790, now, 0.2, 0.12);
    this.playNoiseBurst(r.ctx, r.out, now, 0.08, 2600, 0.18);
    if (evolved) {
      // Triumphant ascending weapon evolution chord!
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.tone(r, 'sine', f, f * 1.01, now + 0.09 + i * 0.05, 0.36, 0.15);
      });
    }
  }

  playDeflect(): void {
    const r = this.ready('sfx');
    if (!r) return;
    for (const f of [1480, 2240]) this.tone(r, 'sine', f, f * 1.15, r.ctx.currentTime, 0.12, 0.13);
  }

  playDash(): void {
    const r = this.ready('sfx');
    if (r) this.playNoiseBurst(r.ctx, r.out, r.ctx.currentTime, 0.14, 980, 0.24);
  }

  playSonicLeapWindup(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    [880, 1318.5, 1760].forEach((f, i) => this.tone(r, 'sine', f, f, now + i * 0.025, 0.2, 0.12));
  }

  playSonicLeapDash(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.playNoiseBurst(r.ctx, r.out, now, 0.24, 1700, 0.32);
    this.tone(r, 'sawtooth', 680, 120, now, 0.24, 0.18);
    this.tone(r, 'sine', 140, 42, now, 0.22, 0.28);
  }

  playShatter(big = false): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    if (big) {
      this.tone(r, 'sine', 110, 26, now, 0.45, 0.42);
    }
    const count = big ? 11 : 6;
    for (let i = 0; i < count; i += 1) {
      const f = 1100 + Math.random() * 2000;
      this.tone(r, 'triangle', f, f * 0.62, now + i * (big ? 0.04 : 0.026), 0.16, big ? 0.16 : 0.1);
    }
    if (big) this.playNoiseBurst(r.ctx, r.out, now, 0.42, 2200, 0.24);
  }

  playChestOpen(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(r, 'sine', f, f, now + i * 0.055, 0.24, 0.14));
  }

  playPortalEnter(): void {
    const r = this.ready('sfx');
    if (r) this.tone(r, 'sine', 320, 1480, r.ctx.currentTime, 0.4, 0.18);
  }

  playUiClick(): void {
    const r = this.ready('ui');
    if (r) this.tone(r, 'sine', 980, 660, r.ctx.currentTime, 0.06, 0.1);
  }

  playUiSlide(): void {
    const r = this.ready('ui');
    if (!r) return;
    this.playNoiseBurst(r.ctx, r.out, r.ctx.currentTime, 0.09, 1300, 0.09);
    this.tone(r, 'sine', 980, 660, r.ctx.currentTime, 0.06, 0.1);
  }

  playParrySuccess(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.tone(r, 'sine', 160, 48, now, 0.18, 0.34);
    ([1760, 2637, 3520] as const).forEach((f, i) => this.tone(r, 'sine', f, f, now + i * 0.028, 0.32, 0.18));
  }

  playBossTelegraph(): void {
    const r = this.ready('sfx');
    if (r) this.tone(r, 'square', 190, 115, r.ctx.currentTime, 0.16, 0.075);
  }

  playBlockHit(): void {
    const r = this.ready('sfx');
    if (!r) return;
    this.playNoiseBurst(r.ctx, r.out, r.ctx.currentTime, 0.08, 420, 0.24);
    this.tone(r, 'triangle', 260, 120, r.ctx.currentTime, 0.1, 0.2);
  }

  playGuardBreak(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.playNoiseBurst(r.ctx, r.out, now, 0.28, 760, 0.28);
    this.tone(r, 'sawtooth', 320, 75, now, 0.3, 0.18);
  }

  playUltimateCharge(isDual: boolean): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    const notes = isDual ? [659, 987, 1318, 1760] : [220, 330, 440, 660];
    notes.forEach((f, i) => this.tone(r, 'sine', f, f * 1.08, now + i * 0.04, 0.26, 0.16));
  }

  playVorpalThrust(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.tone(r, 'sine', 135, 32, now, 0.36, 0.42);
    this.playNoiseBurst(r.ctx, r.out, now, 0.34, 1300, 0.34);
    this.tone(r, 'sawtooth', 540, 88, now, 0.34, 0.22);
  }

  playPotionDrink(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    [523, 698, 880].forEach((f, i) => this.tone(r, 'sine', f, f * 1.12, now + i * 0.05, 0.16, 0.13));
  }

  playCoinPickup(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.tone(r, 'sine', 1320, 1760, now, 0.07, 0.09);
  }

  playShieldClang(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.tone(r, 'square', 380, 180, now, 0.09, 0.12);
    this.tone(r, 'triangle', 920, 610, now, 0.12, 0.13);
  }

  playLinkStart(): void {
    const r = this.ready('ui');
    if (!r) return;
    const now = r.ctx.currentTime;
    [440, 554, 659, 880, 1108].forEach((f, i) => this.tone(r, 'sine', f, f, now + i * 0.055, 0.32, 0.14));
  }

  playLegendaryDrop(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    // Iconic deep Diablo resonant gong + celestial golden chime!
    this.tone(r, 'sine', 110, 82, now, 0.9, 0.38);
    this.tone(r, 'triangle', 220, 218, now, 0.75, 0.24);
    [659.25, 987.77, 1318.5, 1975.5].forEach((f, i) => {
      this.tone(r, 'sine', f, f * 1.005, now + 0.05 + i * 0.055, 0.52, 0.15);
    });
  }

  playLevelUp(): void {
    const r = this.ready('ui');
    if (!r) return;
    const now = r.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
      this.tone(r, 'triangle', f, f * 1.01, now + i * 0.065, 0.42, 0.17);
    });
  }

  playLightningZap(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.playNoiseBurst(r.ctx, r.out, now, 0.1, 3100, 0.2);
    this.tone(r, 'sawtooth', 1420, 320, now, 0.09, 0.14);
  }

  playShrineActivate(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.tone(r, 'sine', 165, 330, now, 0.45, 0.26);
    [440, 659.25, 880, 1318.5].forEach((f, i) => {
      this.tone(r, 'sine', f, f, now + i * 0.05, 0.36, 0.16);
    });
  }

  playThunder(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    // Sharp lightning crack followed by deep rolling thunder rumble!
    this.playNoiseBurst(r.ctx, r.out, now, 0.14, 2400, 0.28);
    this.playNoiseBurst(r.ctx, r.out, now + 0.08, 0.85, 190, 0.32);
    this.tone(r, 'sawtooth', 85, 28, now + 0.05, 0.72, 0.22);
    this.tone(r, 'sine', 64, 24, now + 0.1, 0.88, 0.3);
  }

  playWindGust(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.playNoiseBurst(r.ctx, r.out, now, 0.55, 620, 0.14);
  }

  private playNoiseBurst(ctx: AudioContext, out: AudioNode, t: number, dur: number, freq: number, vol: number): void {
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(out);
    src.start(t);
    src.stop(t + dur);
  }
}

export const AudioManager = new SaoAudioManager();
