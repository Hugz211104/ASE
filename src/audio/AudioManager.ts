/**
 * Web Audio API synthesizer for crisp, soft-gained SAO-inspired SFX.
 * Keeps UI audio alive while muting gameplay SFX during ESC pause.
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

  constructor() {
    this.loadSettings();
  }

  get isMuted(): boolean { return this.muted; }
  get sfxVolume(): number { return this.sfxVol; }
  get bgmVolume(): number { return this.bgmVol; }

  private loadSettings(): void {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SETTINGS_KEY) : null;
      if (!raw) return;
      const p = JSON.parse(raw) as { sfxVol?: number; bgmVol?: number; muted?: boolean };
      if (typeof p.sfxVol === 'number') this.sfxVol = Math.max(0, Math.min(1, p.sfxVol));
      if (typeof p.bgmVol === 'number') this.bgmVol = Math.max(0, Math.min(1, p.bgmVol));
      if (typeof p.muted === 'boolean') this.muted = p.muted;
    } catch { /* ignore */ }
  }

  private saveSettings(): void {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ sfxVol: this.sfxVol, bgmVol: this.bgmVol, muted: this.muted }));
      }
    } catch { /* ignore */ }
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
      this.masterGain.gain.value = this.muted ? 0 : 0.24;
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
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.24, this.ctx.currentTime, 0.02);
    }
    this.saveSettings();
    return this.muted;
  }

  /** Silences only gameplay SFX bus so ESC menu & button audio keep playing cleanly. */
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
    osc.stop(startTime + dur + 0.015);
  }

  playSlash(comboStep: number): void {
    const r = this.ready('sfx');
    if (!r) return;
    const base = comboStep === 0 ? 460 : comboStep === 1 ? 580 : 360;
    const dur = comboStep === 2 ? 0.16 : 0.1;
    this.playNoiseBurst(r.ctx, r.out, r.ctx.currentTime, dur, base * 2.2, 0.18);
    this.tone(r, 'triangle', base, 110, r.ctx.currentTime, dur, 0.18);
  }

  playDeflect(): void {
    const r = this.ready('sfx');
    if (!r) return;
    for (const f of [1480, 2240]) this.tone(r, 'sine', f, f * 1.15, r.ctx.currentTime, 0.12, 0.13);
  }

  playDash(): void {
    const r = this.ready('sfx');
    if (r) this.playNoiseBurst(r.ctx, r.out, r.ctx.currentTime, 0.14, 920, 0.22);
  }

  playSonicLeapWindup(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    [880, 1318.5, 1760].forEach((f, i) => this.tone(r, 'sine', f, f, now + i * 0.025, 0.2, 0.11));
  }

  playSonicLeapDash(): void {
    const r = this.ready('sfx');
    if (!r) return;
    this.playNoiseBurst(r.ctx, r.out, r.ctx.currentTime, 0.22, 1650, 0.28);
    this.tone(r, 'sawtooth', 640, 140, r.ctx.currentTime, 0.22, 0.14);
  }

  playShatter(big = false): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    const count = big ? 9 : 5;
    for (let i = 0; i < count; i += 1) {
      const f = 1100 + Math.random() * 1900;
      this.tone(r, 'triangle', f, f * 0.65, now + i * (big ? 0.045 : 0.028), 0.14, big ? 0.14 : 0.09);
    }
    if (big) this.playNoiseBurst(r.ctx, r.out, now, 0.35, 2200, 0.18);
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
    ([1760, 2637, 3520] as const).forEach((f, i) => this.tone(r, 'sine', f, f, now + i * 0.03, 0.28, 0.16));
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
    notes.forEach((f, i) => this.tone(r, 'sine', f, f * 1.08, now + i * 0.04, 0.24, 0.14));
  }

  playVorpalThrust(): void {
    const r = this.ready('sfx');
    if (!r) return;
    const now = r.ctx.currentTime;
    this.playNoiseBurst(r.ctx, r.out, now, 0.32, 1200, 0.3);
    this.tone(r, 'sawtooth', 520, 95, now, 0.32, 0.19);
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
    this.tone(r, 'square', 380, 180, now, 0.09, 0.1);
    this.tone(r, 'triangle', 920, 610, now, 0.11, 0.11);
  }

  playLinkStart(): void {
    const r = this.ready('ui');
    if (!r) return;
    const now = r.ctx.currentTime;
    [440, 554, 659, 880, 1108].forEach((f, i) => this.tone(r, 'sine', f, f, now + i * 0.055, 0.32, 0.14));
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
