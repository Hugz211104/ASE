export type MobileAction =
  | 'attack'
  | 'parry'
  | 'dash'
  | 'skill1'
  | 'skill2'
  | 'ult'
  | 'potion'
  | 'interact'
  | 'teleport';

const STORAGE_KEY = 'aether_spire_touch_v1';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const touchPts = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return coarse || touchPts;
}

class MobileInputStore {
  private _enabled = false;
  private manualOverride: boolean | null = null;
  private readonly listeners = new Set<(enabled: boolean) => void>();
  private readonly queue: MobileAction[] = [];

  moveX = 0;
  moveY = 0;
  lastAimAngle = 0;
  attackHeld = false;
  blockHeld = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === '1') this.manualOverride = true;
        else if (saved === '0') this.manualOverride = false;
      } catch { /* ignore */ }
      this._enabled = this.manualOverride ?? detectTouchDevice();

      // Auto-activate touch UI on first real finger tap unless user explicitly turned it OFF
      window.addEventListener(
        'touchstart',
        () => {
          if (this.manualOverride === null && !this._enabled) {
            this._enabled = true;
            this.notify();
          }
        },
        { passive: true },
      );
    }
  }

  get enabled(): boolean {
    return this._enabled;
  }

  setEnabled(next: boolean, persist = true): void {
    this.manualOverride = next;
    if (persist && typeof window !== 'undefined') {
      try { window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
    }
    if (this._enabled === next) return;
    this._enabled = next;
    if (!next) this.resetInputs();
    this.notify();
  }

  toggle(): boolean {
    const next = !this._enabled;
    this.setEnabled(next, true);
    return next;
  }

  onChange(fn: (enabled: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  private notify(): void {
    for (const fn of this.listeners) fn(this._enabled);
  }

  setJoystick(nx: number, ny: number): void {
    const len = Math.hypot(nx, ny);
    if (len < 0.14) {
      this.moveX = 0;
      this.moveY = 0;
      return;
    }
    const clamped = Math.min(1, len);
    this.moveX = (nx / len) * clamped;
    this.moveY = (ny / len) * clamped;
    this.lastAimAngle = Math.atan2(this.moveY, this.moveX);
  }

  queueAction(act: MobileAction): void {
    this.queue.push(act);
  }

  consumeActions(): MobileAction[] {
    if (this.queue.length === 0) return [];
    return this.queue.splice(0, this.queue.length);
  }

  resetInputs(): void {
    this.moveX = 0;
    this.moveY = 0;
    this.attackHeld = false;
    this.blockHeld = false;
    this.queue.length = 0;
  }
}

export const MobileInput = new MobileInputStore();
