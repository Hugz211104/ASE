import type { TimeOfDay } from '../config/environmentConfig';

export type DayPhase = 'dawn' | 'day' | 'sunset' | 'night';

export const MINUTES_PER_DAY = 1440;
export const DEFAULT_TIME_SCALE = 5; // 1 real minute = 5 in-game minutes
export const DEFAULT_START_MINUTE = 8 * 60; // Day 1, 08:00
export const DEFAULT_MAX_OFFLINE_GAME_MINUTES = 12 * 60; // 12 in-game hours cap

export interface WorldClockState {
  dayIndex: number;
  minuteOfDay: number;
  totalGameMinutes: number;
  lastSimulatedWallMs: number;
  timeScale: number;
}

export interface WorldClockTimeView {
  readonly dayIndex: number;
  readonly minuteOfDay: number;
  readonly hour: number;
  readonly minute: number;
  readonly totalGameMinutes: number;
  readonly phase: DayPhase;
  readonly formattedTime: string;
}

export interface OfflineAdvanceResult {
  readonly elapsedRealMs: number;
  readonly rawGameMinutes: number;
  readonly appliedGameMinutes: number;
  readonly capped: boolean;
  readonly invalidTimestamp: boolean;
}

export function resolveDayPhase(minuteOfDay: number): DayPhase {
  const m = ((Math.trunc(minuteOfDay) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  if (m >= 300 && m < 420) return 'dawn';     // 05:00 - 07:00
  if (m >= 420 && m < 1020) return 'day';     // 07:00 - 17:00
  if (m >= 1020 && m < 1140) return 'sunset'; // 17:00 - 19:00
  return 'night';                             // 19:00 - 05:00
}

export function dayPhaseToEnvironmentTime(phase: DayPhase): TimeOfDay {
  return phase === 'sunset' ? 'dusk' : phase;
}

/** Returns positive forward game minutes from currentMinuteOfDay to next occurrence of targetHour (0..23). */
export function computeMinutesUntilHour(currentMinuteOfDay: number, targetHour: number): number {
  const cur = ((Math.trunc(currentMinuteOfDay) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const h = ((Math.trunc(targetHour) % 24) + 24) % 24;
  const target = h * 60;
  return target > cur ? target - cur : (MINUTES_PER_DAY - cur) + target;
}

export function createInitialClockState(nowWallMs = Date.now(), timeScale = DEFAULT_TIME_SCALE): WorldClockState {
  return {
    dayIndex: 1,
    minuteOfDay: DEFAULT_START_MINUTE,
    totalGameMinutes: DEFAULT_START_MINUTE,
    lastSimulatedWallMs: nowWallMs,
    timeScale,
  };
}

/**
 * Authoritative, Phaser-independent WorldClock using integer game minutes.
 * Never accumulates floating-point minute drift; supports bounded offline advancement.
 */
export class WorldClockController {
  private totalGameMinutes = DEFAULT_START_MINUTE;
  private timeScale = DEFAULT_TIME_SCALE;
  private lastSimulatedWallMs = Date.now();
  private remainderRealMs = 0;
  private paused = false;
  private maxOfflineGameMinutes = DEFAULT_MAX_OFFLINE_GAME_MINUTES;

  private readonly phaseListeners = new Set<(phase: DayPhase, prev: DayPhase) => void>();
  private readonly newDayListeners = new Set<(dayIndex: number) => void>();
  private readonly minuteListeners = new Set<(view: WorldClockTimeView) => void>();

  constructor(initial?: Partial<WorldClockState>, nowWallMs = Date.now()) {
    this.reset(nowWallMs, initial?.timeScale ?? DEFAULT_TIME_SCALE, initial?.totalGameMinutes ?? DEFAULT_START_MINUTE);
  }

  get isPaused(): boolean { return this.paused; }
  get currentTimeScale(): number { return this.timeScale; }
  getDayIndex(): number { return Math.floor(this.totalGameMinutes / MINUTES_PER_DAY) + 1; }
  getMinuteOfDay(): number { return this.totalGameMinutes % MINUTES_PER_DAY; }
  getCurrentPhase(): DayPhase { return resolveDayPhase(this.getMinuteOfDay()); }

  getCurrentTime(): WorldClockTimeView {
    const minuteOfDay = this.getMinuteOfDay();
    const hour = Math.floor(minuteOfDay / 60);
    const minute = minuteOfDay % 60;
    return {
      dayIndex: this.getDayIndex(),
      minuteOfDay,
      hour,
      minute,
      totalGameMinutes: this.totalGameMinutes,
      phase: resolveDayPhase(minuteOfDay),
      formattedTime: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    };
  }

  getHudLabel(): string {
    const t = this.getCurrentTime();
    const phaseLabel =
      t.phase === 'dawn' ? 'DAWN' : t.phase === 'day' ? 'DAY' : t.phase === 'sunset' ? 'SUNSET' : 'NIGHT';
    return `DAY ${String(t.dayIndex).padStart(2, '0')} • ${t.formattedTime} • ${phaseLabel}`;
  }

  setTimeScale(scale: number): void {
    if (!Number.isFinite(scale) || scale <= 0) return;
    this.timeScale = scale;
  }

  setMaxOfflineGameMinutes(maxMinutes: number): void {
    if (!Number.isFinite(maxMinutes) || maxMinutes < 0) return;
    this.maxOfflineGameMinutes = Math.floor(maxMinutes);
  }

  pause(): void { this.paused = true; }
  resume(nowWallMs = Date.now()): void {
    this.paused = false;
    this.lastSimulatedWallMs = nowWallMs;
  }

  reset(nowWallMs = Date.now(), timeScale = DEFAULT_TIME_SCALE, startTotalMinutes = DEFAULT_START_MINUTE): void {
    this.totalGameMinutes = Math.max(0, Math.floor(startTotalMinutes));
    this.timeScale = Number.isFinite(timeScale) && timeScale > 0 ? timeScale : DEFAULT_TIME_SCALE;
    this.lastSimulatedWallMs = Number.isFinite(nowWallMs) && nowWallMs > 0 ? Math.floor(nowWallMs) : Date.now();
    this.remainderRealMs = 0;
    this.paused = false;
  }

  onPhaseChange(cb: (phase: DayPhase, prev: DayPhase) => void): () => void {
    this.phaseListeners.add(cb);
    return () => { this.phaseListeners.delete(cb); };
  }

  onNewDay(cb: (dayIndex: number) => void): () => void {
    this.newDayListeners.add(cb);
    return () => { this.newDayListeners.delete(cb); };
  }

  onMinuteTick(cb: (view: WorldClockTimeView) => void): () => void {
    this.minuteListeners.add(cb);
    return () => { this.minuteListeners.delete(cb); };
  }

  /** Advances active gameplay clock by real elapsed milliseconds; skips when paused. */
  tickRealMs(deltaRealMs: number, nowWallMs = Date.now()): number {
    if (this.paused || !Number.isFinite(deltaRealMs) || deltaRealMs <= 0) return 0;
    this.lastSimulatedWallMs = nowWallMs;
    const msPerGameMinute = 60_000 / this.timeScale;
    this.remainderRealMs += deltaRealMs;
    const wholeMinutes = Math.floor(this.remainderRealMs / msPerGameMinute);
    if (wholeMinutes <= 0) return 0;
    this.remainderRealMs -= wholeMinutes * msPerGameMinute;
    this.advanceGameMinutes(wholeMinutes, nowWallMs);
    return wholeMinutes;
  }

  /** Deterministically advances integer game minutes and fires phase/new-day events cleanly. */
  advanceGameMinutes(minutes: number, nowWallMs = Date.now()): void {
    const whole = Math.floor(minutes);
    if (!Number.isFinite(whole) || whole <= 0) return;

    const prevPhase = this.getCurrentPhase();
    const prevDay = this.getDayIndex();

    this.totalGameMinutes += whole;
    this.lastSimulatedWallMs = nowWallMs;

    const nextDay = this.getDayIndex();
    const nextPhase = this.getCurrentPhase();

    if (nextDay > prevDay) {
      for (const cb of this.newDayListeners) cb(nextDay);
    }
    if (nextPhase !== prevPhase) {
      for (const cb of this.phaseListeners) cb(nextPhase, prevPhase);
    }
    const view = this.getCurrentTime();
    for (const cb of this.minuteListeners) cb(view);
  }

  /** Synchronizes clock to an authoritative room time (forward or backward), emitting listeners. */
  syncTotalMinutes(targetTotalMinutes: number, nowWallMs = Date.now()): boolean {
    if (!Number.isFinite(targetTotalMinutes) || targetTotalMinutes < 0) return false;
    const nextTotal = Math.floor(targetTotalMinutes);
    if (nextTotal === this.totalGameMinutes) return false;

    const prevPhase = this.getCurrentPhase();
    const prevDay = this.getDayIndex();

    this.totalGameMinutes = nextTotal;
    this.remainderRealMs = 0;
    this.lastSimulatedWallMs = Number.isFinite(nowWallMs) && nowWallMs > 0 ? Math.floor(nowWallMs) : Date.now();

    const nextDay = this.getDayIndex();
    const nextPhase = this.getCurrentPhase();

    if (nextDay !== prevDay) {
      for (const cb of this.newDayListeners) cb(nextDay);
    }
    if (nextPhase !== prevPhase) {
      for (const cb of this.phaseListeners) cb(nextPhase, prevPhase);
    }
    const view = this.getCurrentTime();
    for (const cb of this.minuteListeners) cb(view);
    return true;
  }

  /** Fast-forwards to the next occurrence of targetHour (0..23), firing all clock/day/phase ticks. */
  skipToHour(targetHour: number, nowWallMs = Date.now()): number {
    const delta = computeMinutesUntilHour(this.getMinuteOfDay(), targetHour);
    this.advanceGameMinutes(delta, nowWallMs);
    return delta;
  }

  /**
   * Computes bounded, deterministic offline time advancement from lastSimulatedWallMs -> nowWallMs.
   * Rejects negative elapsed time or invalid system clocks safely without corrupting state.
   */
  applyOfflineElapsed(nowWallMs = Date.now()): OfflineAdvanceResult {
    if (!Number.isFinite(nowWallMs) || nowWallMs <= 0 || !Number.isFinite(this.lastSimulatedWallMs) || this.lastSimulatedWallMs <= 0) {
      this.lastSimulatedWallMs = Number.isFinite(nowWallMs) && nowWallMs > 0 ? Math.floor(nowWallMs) : Date.now();
      return { elapsedRealMs: 0, rawGameMinutes: 0, appliedGameMinutes: 0, capped: false, invalidTimestamp: true };
    }

    const elapsedRealMs = nowWallMs - this.lastSimulatedWallMs;
    if (elapsedRealMs <= 0) {
      // System clock moved backwards or zero elapsed -> clamp safely, never subtract time
      this.lastSimulatedWallMs = Math.floor(nowWallMs);
      return { elapsedRealMs: 0, rawGameMinutes: 0, appliedGameMinutes: 0, capped: false, invalidTimestamp: elapsedRealMs < 0 };
    }

    const rawGameMinutes = Math.floor((elapsedRealMs / 60_000) * this.timeScale);
    const capped = rawGameMinutes > this.maxOfflineGameMinutes;
    const appliedGameMinutes = Math.min(rawGameMinutes, this.maxOfflineGameMinutes);
    this.lastSimulatedWallMs = Math.floor(nowWallMs);

    if (appliedGameMinutes > 0) {
      this.advanceGameMinutes(appliedGameMinutes, nowWallMs);
    }

    return { elapsedRealMs, rawGameMinutes, appliedGameMinutes, capped, invalidTimestamp: false };
  }

  serialize(): WorldClockState {
    return {
      dayIndex: this.getDayIndex(),
      minuteOfDay: this.getMinuteOfDay(),
      totalGameMinutes: this.totalGameMinutes,
      lastSimulatedWallMs: this.lastSimulatedWallMs,
      timeScale: this.timeScale,
    };
  }

  restore(state: WorldClockState, nowWallMs?: number): OfflineAdvanceResult | null {
    const safeTotal =
      typeof state.totalGameMinutes === 'number' && Number.isFinite(state.totalGameMinutes) && state.totalGameMinutes >= 0
        ? Math.floor(state.totalGameMinutes)
        : Math.max(0, (Math.max(1, Math.floor(state.dayIndex || 1)) - 1) * MINUTES_PER_DAY + Math.max(0, Math.floor(state.minuteOfDay || 0)));
    const safeScale =
      typeof state.timeScale === 'number' && Number.isFinite(state.timeScale) && state.timeScale > 0
        ? state.timeScale
        : DEFAULT_TIME_SCALE;
    const safeWall =
      typeof state.lastSimulatedWallMs === 'number' && Number.isFinite(state.lastSimulatedWallMs) && state.lastSimulatedWallMs > 0
        ? Math.floor(state.lastSimulatedWallMs)
        : (nowWallMs ?? Date.now());

    this.totalGameMinutes = safeTotal;
    this.timeScale = safeScale;
    this.lastSimulatedWallMs = safeWall;
    this.remainderRealMs = 0;

    if (nowWallMs !== undefined) {
      return this.applyOfflineElapsed(nowWallMs);
    }
    return null;
  }
}
