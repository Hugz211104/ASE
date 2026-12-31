import { describe, expect, it } from 'vitest';
import {
  KEYBOARD_GROUPS,
  TUTORIAL_STEPS,
  TUTORIAL_STORAGE_KEY,
  clampTutorialStep,
  hasSeenTutorial,
  markTutorialSeen,
} from './TutorialGuideModel';

describe('TutorialGuideModel', () => {
  it('provides 5 complete bilingual tutorial steps and clamps indices safely', () => {
    expect(TUTORIAL_STEPS).toHaveLength(5);
    for (const step of TUTORIAL_STEPS) {
      expect(step.titleVi.length).toBeGreaterThan(4);
      expect(step.titleEn.length).toBeGreaterThan(4);
      expect(step.bulletsVi.length).toBeGreaterThanOrEqual(3);
      expect(step.bulletsEn.length).toBeGreaterThanOrEqual(3);
    }
    expect(clampTutorialStep(-5)).toBe(0);
    expect(clampTutorialStep(2)).toBe(2);
    expect(clampTutorialStep(99)).toBe(TUTORIAL_STEPS.length - 1);
    const deflectStep = TUTORIAL_STEPS[1];
    expect(deflectStep.id).toBe('combat-deflect');
    expect(deflectStep.bulletsVi.join(' ')).toContain('BLOCK');
    expect(deflectStep.bulletsVi.join(' ')).toContain('DEFLECT');
  });

  it('includes all core keyboard bindings across 3 categories', () => {
    expect(KEYBOARD_GROUPS.map((g) => g.id)).toEqual(['movement', 'combat', 'menus']);
    const allKeys = KEYBOARD_GROUPS.flatMap((g) => g.rows.flatMap((r) => r.keys));
    for (const required of ['W', 'Space', 'F', 'N', 'Q', 'E', 'R', '1', 'I', 'K', 'H', 'ESC']) {
      expect(allKeys).toContain(required);
    }
  });

  it('persists first-time tutorial dismissal and handles failing storage safely', () => {
    const map = new Map<string, string>();
    const memStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };
    expect(hasSeenTutorial(memStorage)).toBe(false);
    expect(markTutorialSeen(memStorage)).toBe(true);
    expect(map.get(TUTORIAL_STORAGE_KEY)).toBe('1');
    expect(hasSeenTutorial(memStorage)).toBe(true);

    const brokenStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(hasSeenTutorial(brokenStorage)).toBe(false);
    expect(markTutorialSeen(brokenStorage)).toBe(false);
  });
});
