import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIME_SCALE,
  WorldClockController,
  computeMinutesUntilHour,
  resolveDayPhase,
} from './WorldClock';

describe('AS-008 WorldClock', () => {
  it('initializes at Day 1 08:00 (DAY) and resolves all 4 day phases accurately', () => {
    const clock = new WorldClockController();
    const t = clock.getCurrentTime();
    expect(t.dayIndex).toBe(1);
    expect(t.formattedTime).toBe('08:00');
    expect(t.phase).toBe('day');
    expect(clock.currentTimeScale).toBe(DEFAULT_TIME_SCALE);

    expect(resolveDayPhase(4 * 60 + 59)).toBe('night');
    expect(resolveDayPhase(5 * 60)).toBe('dawn');
    expect(resolveDayPhase(6 * 60 + 59)).toBe('dawn');
    expect(resolveDayPhase(7 * 60)).toBe('day');
    expect(resolveDayPhase(17 * 60)).toBe('sunset');
    expect(resolveDayPhase(19 * 60)).toBe('night');
  });

  it('rolls over minutes, hours, days, emits phase & new-day events, and respects pause/resume', () => {
    const clock = new WorldClockController();
    const phases: string[] = [];
    const days: number[] = [];
    clock.onPhaseChange((next) => phases.push(next));
    clock.onNewDay((d) => days.push(d));

    // Pause stops tickRealMs completely
    clock.pause();
    expect(clock.tickRealMs(60_000)).toBe(0);
    expect(clock.getMinuteOfDay()).toBe(480);

    // Resume advances cleanly at 5 game-min per 1 real-min (12,000 ms = 1 game min)
    clock.resume();
    expect(clock.tickRealMs(60_000)).toBe(5);
    expect(clock.getCurrentTime().formattedTime).toBe('08:05');

    // Advance 9 hours (540 min) -> 17:05 (sunset)
    clock.advanceGameMinutes(540);
    expect(clock.getCurrentPhase()).toBe('sunset');

    // Advance 2 hours (120 min) -> 19:05 (night)
    clock.advanceGameMinutes(120);
    expect(clock.getCurrentPhase()).toBe('night');

    // Advance 10 hours (600 min) -> Day 2, 05:05 (dawn)
    clock.advanceGameMinutes(600);
    expect(clock.getDayIndex()).toBe(2);
    expect(clock.getCurrentTime().formattedTime).toBe('05:05');
    expect(clock.getCurrentPhase()).toBe('dawn');
    expect(phases).toEqual(['sunset', 'night', 'dawn']);
    expect(days).toEqual([2]);
  });

  it('serializes and restores cleanly without drift', () => {
    const clockA = new WorldClockController();
    clockA.advanceGameMinutes(1440 * 2 + 125); // Day 3, 10:05
    const saved = clockA.serialize();

    const clockB = new WorldClockController();
    clockB.restore(saved);
    expect(clockB.getDayIndex()).toBe(3);
    expect(clockB.getCurrentTime().formattedTime).toBe('10:05');
  });

  it('skips forward to any chosen 24h hour (wrapping cleanly across midnight)', () => {
    expect(computeMinutesUntilHour(8 * 60, 21)).toBe(13 * 60);
    expect(computeMinutesUntilHour(21 * 60, 8)).toBe(11 * 60);
    expect(computeMinutesUntilHour(8 * 60, 8)).toBe(24 * 60);

    const clock = new WorldClockController(); // Day 1, 08:00
    const days: number[] = [];
    clock.onNewDay((d) => days.push(d));

    clock.skipToHour(21);
    expect(clock.getDayIndex()).toBe(1);
    expect(clock.getCurrentTime().formattedTime).toBe('21:00');
    expect(clock.getCurrentPhase()).toBe('night');

    clock.skipToHour(8);
    expect(clock.getDayIndex()).toBe(2);
    expect(clock.getCurrentTime().formattedTime).toBe('08:00');
    expect(clock.getCurrentPhase()).toBe('day');
    expect(days).toEqual([2]);
  });

  it('syncs forward and backward cleanly while emitting phase, day, and minute listeners', () => {
    const clock = new WorldClockController(); // Day 1, 08:00
    const phases: string[] = [];
    const days: number[] = [];
    const minutes: number[] = [];
    clock.onPhaseChange((next) => phases.push(next));
    clock.onNewDay((d) => days.push(d));
    clock.onMinuteTick((v) => minutes.push(v.totalGameMinutes));

    // No-op when already equal or invalid
    expect(clock.syncTotalMinutes(8 * 60)).toBe(false);
    expect(clock.syncTotalMinutes(-5)).toBe(false);
    expect(clock.syncTotalMinutes(Number.NaN)).toBe(false);

    // Forward sync to Day 2, 22:30 (night)
    expect(clock.syncTotalMinutes(1440 + 22 * 60 + 30)).toBe(true);
    expect(clock.getDayIndex()).toBe(2);
    expect(clock.getCurrentTime().formattedTime).toBe('22:30');
    expect(clock.getCurrentPhase()).toBe('night');

    // Backward sync to Day 1, 08:05 (day)
    expect(clock.syncTotalMinutes(8 * 60 + 5)).toBe(true);
    expect(clock.getDayIndex()).toBe(1);
    expect(clock.getCurrentTime().formattedTime).toBe('08:05');
    expect(clock.getCurrentPhase()).toBe('day');

    expect(phases).toEqual(['night', 'day']);
    expect(days).toEqual([2, 1]);
    expect(minutes).toEqual([1440 + 22 * 60 + 30, 8 * 60 + 5]);
  });
});
