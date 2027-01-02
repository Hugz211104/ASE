export interface ProjectedPoint {
  x: number;
  y: number;
  inView: boolean;
}

/**
 * Projects a Phaser world-space (or scrollFactor=0 screen-space) point into exact CSS
 * viewport pixel coordinates relative to the canvas bounding rect.
 */
export function projectWorldToCss(
  wx: number,
  wy: number,
  scrollFactorX: number,
  scrollFactorY: number,
  camScrollX: number,
  camScrollY: number,
  camZoom: number,
  camCenterX: number,
  camCenterY: number,
  camWidth: number,
  camHeight: number,
  rectLeft: number,
  rectTop: number,
  rectWidth: number,
  rectHeight: number,
  marginPx = 120,
): ProjectedPoint {
  const safeCamW = Math.max(1, camWidth);
  const safeCamH = Math.max(1, camHeight);
  const safeZoom = Math.max(0.1, camZoom);

  let localX: number;
  let localY: number;
  if (scrollFactorX === 0 && scrollFactorY === 0) {
    localX = wx;
    localY = wy;
  } else {
    const viewX = (wx - camScrollX * scrollFactorX) - (camCenterX * (1 - scrollFactorX));
    const viewY = (wy - camScrollY * scrollFactorY) - (camCenterY * (1 - scrollFactorY));
    localX = (viewX - safeCamW / 2) * safeZoom + safeCamW / 2;
    localY = (viewY - safeCamH / 2) * safeZoom + safeCamH / 2;
  }

  const x = rectLeft + (localX / safeCamW) * rectWidth;
  const y = rectTop + (localY / safeCamH) * rectHeight;
  const inView =
    x >= rectLeft - marginPx &&
    x <= rectLeft + rectWidth + marginPx &&
    y >= rectTop - marginPx &&
    y <= rectTop + rectHeight + marginPx;

  return { x, y, inView };
}

/**
 * Maps a Phaser bitmap/canvas font size string to a razor-sharp HiDPI CSS pixel size
 * so small 8-10px in-world labels remain crisp and readable at any zoom level.
 */
export function computeCrispDomFontPx(
  rawFontSize: string | number | undefined,
  camZoom: number,
): number {
  let basePx = 10;
  if (typeof rawFontSize === 'number' && Number.isFinite(rawFontSize)) {
    basePx = rawFontSize;
  } else if (typeof rawFontSize === 'string') {
    const parsed = Number.parseFloat(rawFontSize);
    if (Number.isFinite(parsed) && parsed > 0) basePx = parsed;
  }
  const scale = Math.min(1.45, Math.max(1.15, camZoom * 0.72));
  return Math.round(Math.max(13, Math.min(24, basePx * scale)));
}
