import { describe, expect, it } from 'vitest';
import {
  AdaptiveQualityController,
  combineParticleBudget,
  DOWNGRADE_HOLD_MS,
  estimateInitialQualityTier,
  normalizeQualityMode,
  SWITCH_COOLDOWN_MS,
  UPGRADE_TO_BALANCED_HOLD_MS,
  UPGRADE_TO_HIGH_HOLD_MS,
} from './PerformanceModel';

function feedFrames(ctrl: AdaptiveQualityController, dtMs: number, totalMs: number): boolean {
  let changed = false;
  const count = Math.ceil(totalMs / dtMs);
  for (let i = 0; i < count; i += 1) {
    if (ctrl.recordFrame(dtMs)) changed = true;
  }
  return changed;
}

describe('PerformanceModel', () => {
  it('estimates initial tier from hardware capabilities rather than UA alone', () => {
    expect(estimateInitialQualityTier({ hardwareConcurrency: 8, deviceMemory: 8, devicePixelRatio: 1, isTouch: false, viewportWidth: 1280, viewportHeight: 720 })).toBe('high');
    expect(estimateInitialQualityTier({ hardwareConcurrency: 6, deviceMemory: 8, devicePixelRatio: 1, isTouch: false, viewportWidth: 1280, viewportHeight: 720 })).toBe('balanced');
    expect(estimateInitialQualityTier({ hardwareConcurrency: 8, deviceMemory: 6, devicePixelRatio: 3, isTouch: true, viewportWidth: 844, viewportHeight: 390 })).toBe('balanced');
    expect(estimateInitialQualityTier({ hardwareConcurrency: 4, deviceMemory: 4, devicePixelRatio: 2, isTouch: true, viewportWidth: 844, viewportHeight: 390 })).toBe('low');
    expect(estimateInitialQualityTier({ hardwareConcurrency: 8, deviceMemory: 2, devicePixelRatio: 1, isTouch: false, viewportWidth: 1280, viewportHeight: 720 })).toBe('low');
  });

  it('applies hysteresis so short spikes do not downgrade and recovery upgrades slowly', () => {
    const ctrl = new AdaptiveQualityController('high', 'auto');

    // Short spike (< hold time) must NOT downgrade
    feedFrames(ctrl, 40, 1200);
    expect(ctrl.getTier()).toBe('high');

    // Sustained drop -> downgrades high -> balanced
    expect(feedFrames(ctrl, 35, DOWNGRADE_HOLD_MS + 1000)).toBe(true);
    expect(ctrl.getTier()).toBe('balanced');

    // Cooldown prevents instant double downgrade
    expect(feedFrames(ctrl, 45, 2500)).toBe(false);
    expect(ctrl.getTier()).toBe('balanced');

    // Wait past cooldown and stay slow -> downgrades balanced -> low
    feedFrames(ctrl, 45, SWITCH_COOLDOWN_MS + DOWNGRADE_HOLD_MS + 1000);
    expect(ctrl.getTier()).toBe('low');

    // Brief good frames must NOT upgrade immediately
    feedFrames(ctrl, 16, SWITCH_COOLDOWN_MS + 2000);
    expect(ctrl.getTier()).toBe('low');

    // Long sustained 60fps window upgrades low -> balanced -> high
    feedFrames(ctrl, 16, UPGRADE_TO_BALANCED_HOLD_MS + 3000);
    expect(ctrl.getTier()).toBe('balanced');

    feedFrames(ctrl, 16, SWITCH_COOLDOWN_MS + UPGRADE_TO_HIGH_HOLD_MS + 3000);
    expect(ctrl.getTier()).toBe('high');
  });

  it('respects manual user overrides and combines particle budgets multiplicatively', () => {
    const ctrl = new AdaptiveQualityController('high', 'low');
    expect(ctrl.getTier()).toBe('low');
    expect(feedFrames(ctrl, 16, 30_000)).toBe(false);
    expect(ctrl.getTier()).toBe('low');

    ctrl.setMode('high');
    expect(ctrl.getTier()).toBe('high');
    expect(feedFrames(ctrl, 50, 15_000)).toBe(false);
    expect(ctrl.getTier()).toBe('high');

    expect(normalizeQualityMode('bogus')).toBe('auto');
    expect(normalizeQualityMode('balanced')).toBe('balanced');

    // Preserves user particleDensity multiplier alongside quality tier multiplier
    expect(combineParticleBudget(80, 0, 1.0)).toBe(0);
    expect(combineParticleBudget(80, 0.5, 1.0)).toBe(40);
    expect(combineParticleBudget(80, 0.5, 0.55)).toBe(22);
    expect(combineParticleBudget(80, 1.0, 0.2)).toBe(16);
  });
});
