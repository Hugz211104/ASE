import { BALANCE } from '../config/balance';
import { AudioManager } from './AudioManager';

export type BgmMode = 'DUNGEON' | 'BOSS';

// MIDI note numbers for calm dungeon arpeggio & intense minor boss theme
const DUNGEON_LEAD = [62, 65, 69, 72, 69, 65, 64, 67, 71, 69, 65, 62, 60, 64, 67, 64];
const DUNGEON_BASS = [38, 0, 38, 0, 41, 0, 41, 0, 43, 0, 43, 0, 40, 0, 36, 0];

const BOSS_LEAD = [57, 64, 60, 69, 64, 62, 60, 59, 57, 65, 64, 69, 72, 71, 69, 64];
const BOSS_BASS = [45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43, 40, 40, 47, 40];

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class ChiptuneBgmSynth {
  private timerId: number | null = null;
  private mode: BgmMode = 'DUNGEON';
  private paused = false;
  private step = 0;

  setMode(mode: BgmMode): void {
    if (this.mode === mode && this.timerId !== null) return;
    this.mode = mode;
    this.step = 0;
    this.restartLoop();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.stopLoop();
    } else {
      this.restartLoop();
    }
  }

  start(): void {
    if (this.paused) return;
    this.restartLoop();
  }

  stop(): void {
    this.stopLoop();
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private restartLoop(): void {
    this.stopLoop();
    if (typeof window === 'undefined' || this.paused) return;
    const stepMs =
      this.mode === 'BOSS' ? BALANCE.bgm.bossStepMs : BALANCE.bgm.dungeonStepMs;
    this.timerId = window.setInterval(() => this.tick(), stepMs);
  }

  private tick(): void {
    if (this.paused || AudioManager.isMuted) return;
    const nodes = AudioManager.getAudioNodes();
    if (!nodes || nodes.ctx.state !== 'running') return;

    const { ctx, master } = nodes;
    const isBoss = this.mode === 'BOSS';
    const leadPattern = isBoss ? BOSS_LEAD : DUNGEON_LEAD;
    const bassPattern = isBoss ? BOSS_BASS : DUNGEON_BASS;
    const idx = this.step % leadPattern.length;
    this.step += 1;

    const now = ctx.currentTime;
    const dur = (isBoss ? BALANCE.bgm.bossStepMs : BALANCE.bgm.dungeonStepMs) / 1000;
    const vol = BALANCE.bgm.volume * AudioManager.bgmVolume;
    if (vol <= 0.001) return;

    const lead = leadPattern[idx];
    if (lead > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isBoss ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(midiToHz(lead), now);
      gain.gain.setValueAtTime(vol * (isBoss ? 0.55 : 0.7), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.85);
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + dur * 0.88);
    }

    const bass = bassPattern[idx];
    if (bass > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isBoss ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(midiToHz(bass), now);
      gain.gain.setValueAtTime(vol * (isBoss ? 0.5 : 0.65), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.92);
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + dur * 0.95);
    }
  }
}

export const BgmSynth = new ChiptuneBgmSynth();
