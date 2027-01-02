import { describe, expect, it } from 'vitest';
import { computeCrispDomFontPx, projectWorldToCss } from './WorldTextProjection';

describe('WorldTextProjection', () => {
  it('projects centered world coordinates accurately at 1x and 2x camera zoom', () => {
    // World point at exact center of camera view (camScroll=100,200, camSize=640x360 -> center 420,380)
    const p1 = projectWorldToCss(420, 380, 1, 1, 100, 200, 1, 320, 180, 640, 360, 0, 0, 1280, 720);
    expect(p1.x).toBeCloseTo(640, 1);
    expect(p1.y).toBeCloseTo(360, 1);
    expect(p1.inView).toBe(true);

    // Offset +80 world X at zoom 2x on 1280x720 canvas (2x CSS scale) -> +80*2*2 = +320 CSS px
    const p2 = projectWorldToCss(500, 380, 1, 1, 100, 200, 2, 320, 180, 640, 360, 0, 0, 1280, 720);
    expect(p2.x).toBeCloseTo(960, 1);
    expect(p2.y).toBeCloseTo(360, 1);
    expect(p2.inView).toBe(true);

    // Far off-screen point is culled
    const off = projectWorldToCss(5000, 380, 1, 1, 100, 200, 1, 320, 180, 640, 360, 0, 0, 1280, 720);
    expect(off.inView).toBe(false);
  });

  it('computes legible HiDPI CSS font sizes across zooms and bounds', () => {
    expect(computeCrispDomFontPx('8px', 2)).toBe(13);
    expect(computeCrispDomFontPx('9px', 2)).toBe(13);
    expect(computeCrispDomFontPx('10px', 2)).toBe(14);
    expect(computeCrispDomFontPx('12px', 1)).toBe(14);
    expect(computeCrispDomFontPx('32px', 2)).toBe(24);
    expect(computeCrispDomFontPx(undefined, 2)).toBe(14);
  });
});
