import Phaser from 'phaser';
import { DEPTH } from '../config/constants';
import type { WeaponEvoStage } from '../config/weaponsConfig';
import type { TrackTweenFn } from './VfxEffects';

function drawCrescentRibbon(
  g: Phaser.GameObjects.Graphics,
  outerR: number,
  thickness: number,
  halfRad: number,
  color: number,
  alpha: number,
  segments = 18,
): void {
  const pts: Phaser.Types.Math.Vector2Like[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = Phaser.Math.Linear(-halfRad, halfRad, i / segments);
    pts.push({ x: Math.cos(a) * outerR, y: Math.sin(a) * outerR });
  }
  for (let i = segments; i >= 0; i -= 1) {
    const t = i / segments;
    const a = Phaser.Math.Linear(-halfRad, halfRad, t);
    const belly = Math.sin(t * Math.PI); // 0 at tips, 1 at belly -> true razor tapered crescent!
    const innerR = Math.max(4, outerR - thickness * (0.12 + 0.88 * Math.pow(belly, 0.72)));
    pts.push({ x: Math.cos(a) * innerR, y: Math.sin(a) * innerR });
  }
  g.fillStyle(color, alpha).fillPoints(pts, true);
}

export function spawnScreenFlash(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  color: number,
  alpha = 0.22,
  durationMs = 150,
): void {
  const sw = scene.scale.width;
  const sh = scene.scale.height;
  const rect = scene.add
    .rectangle(sw / 2, sh / 2, sw * 2, sh * 2, color, alpha)
    .setScrollFactor(0)
    .setDepth(DEPTH.popup + 4)
    .setBlendMode(Phaser.BlendModes.ADD);
  track(rect, { alpha: 0, duration: durationMs, ease: 'Quad.Out' });
}

export function spawnGroundCrack(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  radius: number,
  glowColor: number,
): void {
  const g = scene.add.graphics().setDepth(DEPTH.telegraph + 1).setPosition(x, y);
  // Dark scorched center crater
  g.fillStyle(0x090b12, 0.52).fillEllipse(0, 0, radius * 1.15, radius * 0.68);
  const rays = 6;
  for (let i = 0; i < rays; i += 1) {
    const baseAng = (Math.PI * 2 * i) / rays + Phaser.Math.FloatBetween(-0.28, 0.28);
    const len = radius * Phaser.Math.FloatBetween(0.75, 1.35);
    const mx = Math.cos(baseAng + 0.16) * (len * 0.52);
    const my = Math.sin(baseAng + 0.16) * (len * 0.52) * 0.7;
    const ex = Math.cos(baseAng) * len;
    const ey = Math.sin(baseAng) * len * 0.7;
    g.lineStyle(3.2, 0x090b12, 0.85).lineBetween(0, 0, mx, my).lineBetween(mx, my, ex, ey);
    g.lineStyle(1.4, glowColor, 0.9).lineBetween(0, 0, mx, my).lineBetween(mx, my, ex * 0.88, ey * 0.88);
  }
  track(g, { alpha: 0, duration: 1050, ease: 'Cubic.In' });
}

export function spawnHeavyDebris(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  count: number,
  color: number,
): void {
  for (let i = 0; i < count; i += 1) {
    const ang = angleRad + Phaser.Math.FloatBetween(-1.5, 1.5);
    const dist = Phaser.Math.FloatBetween(18, 52);
    const sz = Phaser.Math.Between(3, 6);
    const chunk = scene.add
      .rectangle(x, y, sz, sz - 1, i % 3 === 0 ? color : i % 2 === 0 ? 0x64748b : 0x334155)
      .setDepth(DEPTH.vfx)
      .setRotation(Phaser.Math.FloatBetween(0, 3.14));
    track(chunk, {
      x: x + Math.cos(ang) * dist,
      y: y + Math.sin(ang) * dist - Phaser.Math.Between(6, 18),
      rotation: chunk.rotation + Phaser.Math.FloatBetween(-6, 6),
      alpha: 0,
      scaleX: 0.3,
      scaleY: 0.3,
      duration: Phaser.Math.Between(260, 440),
      ease: 'Cubic.Out',
    });
  }
}

export function spawnTaperedSlash(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  range: number,
  arcDeg: number,
  flip: boolean,
  primaryColor: number,
  coreColor: number,
  thickMult = 1,
  evoStage: WeaponEvoStage = 0,
  isSkill = false,
): void {
  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 1)
    .setPosition(x, y)
    .setRotation(angleRad)
    .setBlendMode(Phaser.BlendModes.ADD);
  if (flip) g.setScale(1, -1);

  const halfRad = Phaser.Math.DegToRad(Math.min(340, arcDeg) / 2);
  const baseThick = (isSkill ? 19 : 13) * thickMult * (1 + evoStage * 0.12);

  // Layer 1: Wide additive outer bloom
  drawCrescentRibbon(g, range * 1.02, baseThick * 1.55, halfRad * 1.04, primaryColor, 0.3);
  // Layer 2: Vivid main crescent body
  drawCrescentRibbon(g, range * 0.96, baseThick, halfRad, primaryColor, 0.86);
  // Layer 3: Blazing white-hot razor outer lip
  drawCrescentRibbon(g, range * 0.99, baseThick * 0.36, halfRad * 0.94, coreColor, 1.0);
  // Speed-line streak inside the crescent
  g.lineStyle(1.4, 0xffffff, 0.85)
    .beginPath()
    .arc(0, 0, range * 0.72, -halfRad * 0.78, halfRad * 0.78, false)
    .strokePath();

  // Stage 3 Mythic outer golden/astral halo wake!
  if (evoStage >= 3) {
    drawCrescentRibbon(g, range * 1.12, baseThick * 0.42, halfRad * 1.08, 0xfacc15, 0.55);
  }

  track(g, {
    alpha: 0,
    scaleX: isSkill ? 1.24 : 1.16,
    scaleY: flip ? -(isSkill ? 1.2 : 1.14) : isSkill ? 1.2 : 1.14,
    rotation: angleRad + (flip ? -0.18 : 0.18),
    duration: isSkill ? 220 : 165,
    ease: 'Cubic.Out',
  });

  // Trailing slash embers & tip sparks
  const sparkCount = (isSkill ? 8 : 4) + evoStage * 3;
  for (let i = 0; i < sparkCount; i += 1) {
    const t = Phaser.Math.FloatBetween(-0.9, 0.9);
    const a = angleRad + t * halfRad;
    const r = range * Phaser.Math.FloatBetween(0.75, 1.06);
    const sx = x + Math.cos(a) * r;
    const sy = y + Math.sin(a) * r;
    const len = Phaser.Math.FloatBetween(5, 11);
    const col = evoStage >= 3 && i % 3 === 0 ? 0xfacc15 : i % 2 === 0 ? 0xffffff : primaryColor;
    const sp = scene.add
      .rectangle(sx, sy, len, 2, col)
      .setDepth(DEPTH.vfx + 1)
      .setRotation(a + (flip ? -0.5 : 0.5))
      .setBlendMode(Phaser.BlendModes.ADD);
    track(sp, {
      x: sx + Math.cos(a) * Phaser.Math.FloatBetween(14, 34),
      y: sy + Math.sin(a) * Phaser.Math.FloatBetween(14, 34),
      alpha: 0,
      scaleX: 0.15,
      duration: Phaser.Math.Between(160, 280),
      ease: 'Cubic.Out',
    });
  }
}

export function spawnSpearThrust(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  range: number,
  primaryColor: number,
  coreColor: number,
  evoStage: WeaponEvoStage,
  isFinisher: boolean,
): void {
  const len = range * (isFinisher ? 1.24 : 1.08);
  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 1)
    .setPosition(x, y)
    .setRotation(angleRad)
    .setBlendMode(Phaser.BlendModes.ADD);

  const w = (isFinisher ? 15 : 10) * (1 + evoStage * 0.12);
  // Outer lance cone
  g.fillStyle(primaryColor, 0.32).fillTriangle(4, -w, 4, w, len * 1.08, 0);
  // Main blazing lance shaft
  g.fillStyle(primaryColor, 0.88).fillTriangle(6, -w * 0.55, 6, w * 0.55, len, 0);
  // White-hot needle core
  g.fillStyle(coreColor, 1).fillTriangle(8, -w * 0.22, 8, w * 0.22, len * 1.04, 0);
  if (evoStage >= 2) {
    g.lineStyle(2, 0xfef08a, 0.85).lineBetween(8, 0, len * 1.12, 0);
  }

  track(g, {
    alpha: 0,
    scaleX: 1.22,
    scaleY: 0.38,
    duration: isFinisher ? 240 : 170,
    ease: 'Cubic.Out',
  });

  // Expanding supersonic Mach rings perpendicular to thrust!
  const ringCount = isFinisher ? 3 : 2;
  for (let i = 1; i <= ringCount; i += 1) {
    const dist = (len * i) / (ringCount + 0.5);
    const rx = x + Math.cos(angleRad) * dist;
    const ry = y + Math.sin(angleRad) * dist;
    const ring = scene.add
      .graphics()
      .setDepth(DEPTH.vfx + 1)
      .setPosition(rx, ry)
      .setRotation(angleRad)
      .setBlendMode(Phaser.BlendModes.ADD);
    ring.lineStyle(2.8, i === ringCount ? coreColor : primaryColor, 0.95).strokeEllipse(0, 0, 8, 22 + i * 4);
    ring.lineStyle(1.2, 0xffffff, 0.9).strokeEllipse(0, 0, 5, 16 + i * 3);
    track(ring, {
      scaleX: 1.8,
      scaleY: 2.1,
      alpha: 0,
      duration: 210 + i * 35,
      ease: 'Cubic.Out',
    });
  }
}

export function spawnKatanaIaido(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  range: number,
  arcDeg: number,
  flip: boolean,
  primaryColor: number,
  coreColor: number,
  evoStage: WeaponEvoStage,
  isFinisher: boolean,
): void {
  // Razor-thin blazing crescent
  spawnTaperedSlash(scene, track, x, y, angleRad, range, arcDeg, flip, primaryColor, coreColor, 0.72, evoStage, isFinisher);

  // Signature razor anime flash-cut line extending cleanly across target!
  const cx = x + Math.cos(angleRad) * (range * 0.58);
  const cy = y + Math.sin(angleRad) * (range * 0.58);
  const cutAngle = angleRad + (flip ? -0.95 : 0.95);
  const halfLen = range * (isFinisher ? 0.95 : 0.65);

  const line = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 2)
    .setPosition(cx, cy)
    .setRotation(cutAngle)
    .setBlendMode(Phaser.BlendModes.ADD);
  line.lineStyle(isFinisher ? 9 : 6, primaryColor, 0.5).lineBetween(-halfLen, 0, halfLen, 0);
  line.lineStyle(isFinisher ? 3 : 2, coreColor, 1).lineBetween(-halfLen * 1.1, 0, halfLen * 1.1, 0);
  track(line, { scaleX: 1.32, scaleY: 0.25, alpha: 0, duration: isFinisher ? 260 : 175, ease: 'Cubic.Out' });
}

export function spawnPhantomAfterSlash(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  primaryColor: number,
): void {
  const ang = Phaser.Math.FloatBetween(-0.9, 0.9);
  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 2)
    .setPosition(x, y)
    .setRotation(ang)
    .setBlendMode(Phaser.BlendModes.ADD);
  g.lineStyle(10, primaryColor, 0.55).lineBetween(-36, 0, 36, 0);
  g.lineStyle(3, 0xffffff, 1).lineBetween(-44, 0, 44, 0);
  g.lineStyle(2, primaryColor, 0.8).lineBetween(0, -14, 0, 14);
  track(g, { scaleX: 1.45, scaleY: 0.18, alpha: 0, duration: 250, ease: 'Cubic.Out' });
}

export function spawnWhirlwindCleave(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  radius: number,
  primaryColor: number,
  coreColor: number,
  evoStage: WeaponEvoStage,
): void {
  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 1)
    .setPosition(x, y)
    .setBlendMode(Phaser.BlendModes.ADD);

  // Two opposing blazing tapered arcs spinning 360°!
  const thick = 16 * (1 + evoStage * 0.12);
  drawCrescentRibbon(g, radius * 1.04, thick * 1.4, 2.35, primaryColor, 0.42, 24);
  drawCrescentRibbon(g, radius * 0.98, thick, 2.2, primaryColor, 0.92, 24);
  drawCrescentRibbon(g, radius * 1.02, thick * 0.35, 2.0, coreColor, 1.0, 24);
  g.lineStyle(3, 0xfef08a, 0.85).strokeCircle(0, 0, radius * 0.82);

  track(g, {
    rotation: Math.PI * 1.65,
    scaleX: 1.28,
    scaleY: 1.28,
    alpha: 0,
    duration: 320,
    ease: 'Cubic.Out',
  });

  spawnGroundCrack(scene, track, x, y + 6, radius * 0.8, primaryColor);
  spawnHeavyDebris(scene, track, x, y, 0, 10 + evoStage * 2, primaryColor);
}

export function spawnTwinCrossSlash(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  range: number,
  primaryColor: number,
  coreColor: number,
  evoStage: WeaponEvoStage,
  isFinisher: boolean,
): void {
  const cx = x + Math.cos(angleRad) * (range * 0.65);
  const cy = y + Math.sin(angleRad) * (range * 0.65);
  const r = range * (isFinisher ? 0.72 : 0.48);

  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 2)
    .setPosition(cx, cy)
    .setRotation(angleRad)
    .setBlendMode(Phaser.BlendModes.ADD);
  const w = isFinisher ? 11 : 7;
  g.lineStyle(w, primaryColor, 0.52).lineBetween(-r, -r * 0.85, r, r * 0.85).lineBetween(-r, r * 0.85, r, -r * 0.85);
  g.lineStyle(w * 0.36, coreColor, 1).lineBetween(-r * 1.1, -r * 0.9, r * 1.1, r * 0.9).lineBetween(-r * 1.1, r * 0.9, r * 1.1, -r * 0.9);
  if (evoStage >= 2) {
    g.lineStyle(2, 0xfacc15, 0.85).strokeCircle(0, 0, r * 0.55);
  }
  track(g, { scaleX: 1.42, scaleY: 1.42, alpha: 0, duration: isFinisher ? 230 : 145, ease: 'Cubic.Out' });
}

export function spawnHeavyImpactBurst(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  isCrit: boolean,
  isSkill: boolean,
  isHeavy: boolean,
  customColor?: number,
): void {
  const primary = isCrit ? 0xfacc15 : customColor ?? (isSkill ? 0x38bdf8 : 0xe0fbfc);
  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 2)
    .setPosition(x, y)
    .setRotation(angleRad)
    .setBlendMode(Phaser.BlendModes.ADD);

  // Diagonal razor slash-scar across enemy sprite
  const cutLen = isCrit ? 28 : isHeavy ? 24 : isSkill ? 20 : 15;
  g.lineStyle(isCrit ? 8 : isHeavy ? 6 : 4, primary, 0.55).lineBetween(-cutLen, -cutLen * 0.35, cutLen, cutLen * 0.35);
  g.lineStyle(isCrit ? 3 : 2, 0xffffff, 1).lineBetween(-cutLen * 1.15, -cutLen * 0.4, cutLen * 1.15, cutLen * 0.4);
  // Impact star cross
  g.lineStyle(isCrit ? 2.8 : 1.8, 0xffffff, 0.95)
    .lineBetween(-cutLen * 0.6, cutLen * 0.6, cutLen * 0.6, -cutLen * 0.6);
  // Blazing white core flash circle
  g.fillStyle(0xffffff, 0.9).fillCircle(0, 0, isCrit ? 7 : isHeavy ? 5.5 : 4);
  track(g, { scaleX: 1.55, scaleY: 1.55, alpha: 0, duration: isCrit ? 230 : isHeavy ? 185 : 140, ease: 'Cubic.Out' });

  // Directional blazing spark fan
  const sparkCount = isCrit ? 14 : isHeavy ? 10 : isSkill ? 8 : 5;
  for (let i = 0; i < sparkCount; i += 1) {
    const ang = isCrit
      ? (Math.PI * 2 * i) / sparkCount + Phaser.Math.FloatBetween(-0.18, 0.18)
      : angleRad + Phaser.Math.FloatBetween(-1.25, 1.25);
    const dist = Phaser.Math.FloatBetween(isCrit ? 30 : 18, isCrit ? 70 : isHeavy ? 54 : 38);
    const sp = scene.add
      .rectangle(x, y, isCrit ? 8 : isHeavy ? 6 : 5, 2, i % 2 === 0 ? 0xffffff : primary)
      .setDepth(DEPTH.vfx + 2)
      .setRotation(ang)
      .setBlendMode(Phaser.BlendModes.ADD);
    track(sp, {
      x: x + Math.cos(ang) * dist,
      y: y + Math.sin(ang) * dist,
      alpha: 0,
      scaleX: 0.15,
      duration: isCrit ? 280 : isHeavy ? 220 : 175,
      ease: 'Cubic.Out',
    });
  }

  // Impact shockwave ring on Crit, Heavy, or Skill hits
  if (isCrit || isHeavy || isSkill) {
    const ring = scene.add
      .graphics()
      .setDepth(DEPTH.vfx + 1)
      .setPosition(x, y)
      .setBlendMode(Phaser.BlendModes.ADD);
    ring.lineStyle(isCrit ? 3.5 : 2.5, primary, 0.95).strokeCircle(0, 0, isCrit ? 12 : 9);
    ring.lineStyle(1.4, 0xffffff, 0.9).strokeCircle(0, 0, isCrit ? 8 : 6);
    track(ring, {
      scaleX: isCrit ? 3.1 : 2.2,
      scaleY: isCrit ? 3.1 : 2.2,
      alpha: 0,
      duration: isCrit ? 270 : 200,
      ease: 'Cubic.Out',
    });
  }
}

export function spawnParryMandala(scene: Phaser.Scene, track: TrackTweenFn, x: number, y: number): void {
  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 2)
    .setPosition(x, y)
    .setBlendMode(Phaser.BlendModes.ADD);
  g.lineStyle(3, 0xfacc15, 0.98).strokeCircle(0, 0, 18);
  g.lineStyle(1.5, 0xffffff, 0.95).strokeCircle(0, 0, 13);
  // 8-point golden sunburst star
  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI * i) / 4;
    const len = i % 2 === 0 ? 32 : 20;
    g.lineStyle(i % 2 === 0 ? 3 : 1.8, i % 2 === 0 ? 0xffffff : 0xfacc15, 0.95).lineBetween(0, 0, Math.cos(a) * len, Math.sin(a) * len);
  }
  track(g, { scaleX: 2.3, scaleY: 2.3, rotation: 0.75, alpha: 0, duration: 340, ease: 'Cubic.Out' });
  spawnScreenFlash(scene, track, 0xfacc15, 0.2, 160);
}

export function spawnSupernovaDetonation(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  color: number,
  scale = 1,
): void {
  const g = scene.add
    .graphics()
    .setDepth(DEPTH.vfx + 2)
    .setPosition(x, y)
    .setBlendMode(Phaser.BlendModes.ADD);
  g.fillStyle(0xffffff, 0.92).fillCircle(0, 0, 14 * scale);
  g.lineStyle(5, color, 0.9).strokeCircle(0, 0, 20 * scale);
  g.lineStyle(2, 0xffffff, 0.95).strokeCircle(0, 0, 14 * scale);
  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI * i) / 4 + 0.2;
    const len = (i % 2 === 0 ? 48 : 30) * scale;
    g.lineStyle(i % 2 === 0 ? 4 : 2, i % 2 === 0 ? color : 0xffffff, 0.9).lineBetween(0, 0, Math.cos(a) * len, Math.sin(a) * len);
  }
  track(g, { scaleX: 2.6, scaleY: 2.6, rotation: 0.55, alpha: 0, duration: 420, ease: 'Cubic.Out' });
  spawnScreenFlash(scene, track, color, 0.24, 200);
}

export function spawnBladeAuraMote(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  color: number,
  isMythic: boolean,
): void {
  const sz = isMythic ? 3 : 2;
  const mote = scene.add
    .rectangle(x, y, sz, sz, isMythic && Math.random() < 0.45 ? 0xfef08a : color, 0.9)
    .setDepth(DEPTH.vfx)
    .setBlendMode(Phaser.BlendModes.ADD);
  track(mote, {
    x: x + Phaser.Math.FloatBetween(-9, 9),
    y: y - Phaser.Math.FloatBetween(10, 22),
    scaleX: 0.1,
    scaleY: 0.1,
    alpha: 0,
    duration: Phaser.Math.Between(280, 440),
    ease: 'Quad.Out',
  });
}

export function spawnWeaponGhost(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  textureKey: string,
  originX: number,
  rotation: number,
  flipY: boolean,
  scaleX: number,
  scaleY: number,
  tint: number,
): void {
  const ghost = scene.add
    .image(x, y, textureKey)
    .setOrigin(originX, 0.5)
    .setRotation(rotation)
    .setFlipY(flipY)
    .setScale(scaleX, scaleY)
    .setTintFill(tint)
    .setAlpha(0.55)
    .setDepth(DEPTH.entity)
    .setBlendMode(Phaser.BlendModes.ADD);
  track(ghost, { alpha: 0, duration: 150, ease: 'Quad.Out' });
}
