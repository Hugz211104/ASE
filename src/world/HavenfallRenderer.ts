import Phaser from 'phaser';
import { DEPTH, TILE_SIZE } from '../config/constants';
import {
  HAVENFALL_BENCHES,
  HAVENFALL_BUILDINGS,
  HAVENFALL_FLOWER_BEDS,
  HAVENFALL_GATE_TOWERS,
  HAVENFALL_LAMP_POSTS,
  HAVENFALL_STALLS,
  type HavenfallBuildingSpec,
  type HavenfallStallSpec,
} from '../config/havenfallLayout';
import { UI_FONT } from '../ui/UiHelpers';

/**
 * Renders Havenfall's 7 handcrafted fantasy districts with crisp pixel-art architecture,
 * layered Y-depth sorting, warm lantern glows, market canopies, and approved Wave 1 props.
 */
export function renderHavenfallDistricts(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  // 1. Central Plaza ornamental pavement border & cobblestone rings
  drawPlazaOrnament(scene, out);

  // 2. Town Gate stone watchtowers & archway banner bar
  drawTownGate(scene, out);

  // 3. Buildings (Adventurer Inn, Adventurer Guild, Blacksmith Forge, 2 Residential Cottages)
  for (const b of HAVENFALL_BUILDINGS) {
    drawBuilding(scene, b, out);
  }

  // 4. Guild Quest/Notice Board & Blacksmith outdoor crates/woodpile
  drawQuestBoard(scene, 20, 5, out);
  drawBlacksmithYard(scene, out);

  // 5. Market Street stalls with striped canopies & goods
  for (const s of HAVENFALL_STALLS) {
    drawMarketStall(scene, s, out);
  }

  // 6. Benches, Flower Beds & Residential Garden Fences
  for (const b of HAVENFALL_BENCHES) drawBench(scene, b.x, b.y, out);
  for (const f of HAVENFALL_FLOWER_BEDS) drawFlowerBed(scene, f.x, f.y, out);
  drawResidentialFences(scene, out);

  // 7. Street Lamp Posts with subtle warm glow pools
  for (const l of HAVENFALL_LAMP_POSTS) drawLampPost(scene, l.x, l.y, out);
}

function drawPlazaOrnament(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  const g = scene.add.graphics().setDepth(DEPTH.floor + 1);
  // Crisp stone curb around plaza (x: 10..20, y: 8..16)
  g.lineStyle(2, 0x94a3b8, 0.55).strokeRect(10 * TILE_SIZE + 2, 8 * TILE_SIZE + 2, 11 * TILE_SIZE - 4, 9 * TILE_SIZE - 4);
  g.lineStyle(1, 0xfef08a, 0.28).strokeRect(10 * TILE_SIZE + 6, 8 * TILE_SIZE + 6, 11 * TILE_SIZE - 12, 9 * TILE_SIZE - 12);
  // Concentric cobblestone halo around central fountain (15, 12)
  const fx = 15.5 * TILE_SIZE;
  const fy = 12.5 * TILE_SIZE;
  g.lineStyle(2, 0xcbd5e1, 0.42).strokeCircle(fx, fy, 46);
  g.lineStyle(1.5, 0x94a3b8, 0.35).strokeCircle(fx, fy, 68);
  out.push(g);
}

function drawTownGate(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  const g = scene.add.graphics().setDepth(DEPTH.wall + 2);
  for (const t of HAVENFALL_GATE_TOWERS) {
    const px = t.x * TILE_SIZE;
    const py = t.y * TILE_SIZE;
    g.fillStyle(0x334155, 1).fillRect(px, py - 8, TILE_SIZE, TILE_SIZE + 8);
    g.fillStyle(0x475569, 1).fillRect(px + 2, py - 6, TILE_SIZE - 4, TILE_SIZE - 2);
    g.fillStyle(0x64748b, 1).fillRect(px + 2, py - 8, 8, 6).fillRect(px + 22, py - 8, 8, 6);
    g.lineStyle(2, 0x0f172a, 0.9).strokeRect(px, py - 8, TILE_SIZE, TILE_SIZE + 8);
  }
  // Overhead wooden gate beam spanning x=14..16 (above player so player walks cleanly under!)
  const arch = scene.add.graphics().setDepth(DEPTH.entity + 4);
  arch.fillStyle(0x451a03, 0.95).fillRect(14 * TILE_SIZE - 4, TILE_SIZE - 12, 3 * TILE_SIZE + 8, 10);
  arch.lineStyle(1.5, 0xf59e0b, 0.85).strokeRect(14 * TILE_SIZE - 4, TILE_SIZE - 12, 3 * TILE_SIZE + 8, 10);
  out.push(g, arch);
}

function drawBuilding(
  scene: Phaser.Scene,
  b: HavenfallBuildingSpec,
  out: Phaser.GameObjects.GameObject[],
): void {
  const x = b.tx * TILE_SIZE;
  const y = b.ty * TILE_SIZE;
  const pw = b.w * TILE_SIZE;
  const ph = b.h * TILE_SIZE;

  // Base wall & shadow (solid footprint)
  const base = scene.add.graphics().setDepth(DEPTH.wall + 1);
  base.fillStyle(0x090d16, 0.38).fillRect(x - 3, y + ph - 6, pw + 6, 12);
  base.fillStyle(b.wallColor, 1).fillRect(x + 2, y + ph * 0.42, pw - 4, ph * 0.58);
  base.lineStyle(2, 0x1e1b2e, 0.95).strokeRect(x + 2, y + ph * 0.42, pw - 4, ph * 0.58);

  // Timber beams
  base.fillStyle(0x451a03, 1);
  base.fillRect(x + 4, y + ph * 0.42, 4, ph * 0.58);
  base.fillRect(x + pw - 8, y + ph * 0.42, 4, ph * 0.58);
  base.fillRect(x + 2, y + ph - 6, pw - 4, 6);

  // Arched wooden front door centered
  const doorW = 20;
  const doorH = 26;
  const doorX = x + Math.floor((pw - doorW) / 2);
  const doorY = y + ph - doorH;
  base.fillStyle(0x5c2d0e, 1).fillRect(doorX, doorY, doorW, doorH);
  base.lineStyle(2, 0x1e1b2e, 1).strokeRect(doorX, doorY, doorW, doorH);
  base.fillStyle(0xfacc15, 1).fillRect(doorX + doorW - 6, doorY + 13, 3, 3);

  // Warm glowing windows flanking the door
  const winY = y + ph - 24;
  for (const wx of [x + 14, x + pw - 28]) {
    base.fillStyle(0x1e1b2e, 1).fillRect(wx - 1, winY - 1, 16, 14);
    base.fillStyle(b.accentColor, 0.9).fillRect(wx + 1, winY + 1, 12, 10);
    base.lineStyle(1, 0x451a03, 0.9).lineBetween(wx + 7, winY, wx + 7, winY + 12);
    base.lineBetween(wx, winY + 6, wx + 14, winY + 6);
  }

  // Upper roof rendered above entity depth so player can walk behind roof eaves
  const roof = scene.add.graphics().setDepth(DEPTH.entity + 3);
  const roofH = Math.round(ph * 0.56);
  roof.fillStyle(b.roofColor, 1).fillRect(x - 4, y - 6, pw + 8, roofH);
  // Pixel roof shingle stripes
  roof.fillStyle(0x000000, 0.16);
  for (let ry = y + 2; ry < y - 6 + roofH; ry += 8) {
    roof.fillRect(x - 4, ry, pw + 8, 2);
  }
  roof.fillStyle(b.roofTrimColor, 1).fillRect(x - 4, y - 6 + roofH - 4, pw + 8, 4);
  roof.lineStyle(2, 0x140f24, 0.95).strokeRect(x - 4, y - 6, pw + 8, roofH);

  if (b.hasChimney) {
    roof.fillStyle(0x475569, 1).fillRect(x + pw - 22, y - 16, 14, 16);
    roof.lineStyle(2, 0x0f172a, 0.95).strokeRect(x + pw - 22, y - 16, 14, 16);
  }
  out.push(base, roof);

  if (b.signText) {
    const sign = scene.add
      .text(x + pw / 2, y + roofH - 12, b.signText, {
        fontFamily: UI_FONT,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#fef3c7',
        stroke: '#140f24',
        strokeThickness: 3,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.entity + 4);
    out.push(sign);
  }
}

function drawMarketStall(scene: Phaser.Scene, s: HavenfallStallSpec, out: Phaser.GameObjects.GameObject[]): void {
  const x = s.tx * TILE_SIZE;
  const y = s.ty * TILE_SIZE;
  const pw = s.w * TILE_SIZE;
  const g = scene.add.graphics().setDepth(DEPTH.wall + 2);

  // Wooden counter + goods crates
  g.fillStyle(0x090d16, 0.35).fillRect(x - 2, y + 26, pw + 4, 8);
  g.fillStyle(0x78350f, 1).fillRect(x + 2, y + 14, pw - 4, 16);
  g.lineStyle(2, 0x1e1b2e, 0.95).strokeRect(x + 2, y + 14, pw - 4, 16);
  g.fillStyle(s.goodsColor, 1).fillRect(x + 8, y + 17, 14, 7).fillRect(x + pw - 24, y + 17, 14, 7);

  // Striped canopy above counter
  const canopy = scene.add.graphics().setDepth(DEPTH.entity + 3);
  const stripeW = 8;
  for (let i = 0; i < Math.ceil(pw / stripeW); i += 1) {
    canopy.fillStyle(i % 2 === 0 ? s.stripeA : s.stripeB, 1);
    canopy.fillRect(x - 2 + i * stripeW, y - 4, stripeW, 18);
  }
  canopy.lineStyle(2, 0x1e1b2e, 0.95).strokeRect(x - 2, y - 4, pw + 4, 18);
  out.push(g, canopy);
}

function drawQuestBoard(scene: Phaser.Scene, tx: number, ty: number, out: Phaser.GameObjects.GameObject[]): void {
  const x = tx * TILE_SIZE + 4;
  const y = ty * TILE_SIZE + 4;
  const g = scene.add.graphics().setDepth(DEPTH.landmark + 2);
  g.fillStyle(0x5c2d0e, 1).fillRect(x, y, 24, 18);
  g.fillStyle(0x78350f, 1).fillRect(x + 4, y + 18, 4, 8).fillRect(x + 16, y + 18, 4, 8);
  g.fillStyle(0xfef3c7, 1).fillRect(x + 3, y + 3, 7, 8).fillRect(x + 13, y + 4, 8, 6);
  g.fillStyle(0xfca5a5, 1).fillRect(x + 5, y + 12, 6, 4);
  g.lineStyle(1.5, 0x1e1b2e, 1).strokeRect(x, y, 24, 18);
  out.push(g);
}

function drawBlacksmithYard(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  const g = scene.add.graphics().setDepth(DEPTH.landmark + 1);
  // Warm forge hearth glow outside Blacksmith workshop (6, 9)
  const glow = scene.add.circle(6.5 * TILE_SIZE, 9.5 * TILE_SIZE, 42, 0xf97316, 0.16).setDepth(DEPTH.landmark).setBlendMode(Phaser.BlendModes.ADD);
  // Wood pile & iron crates at (6, 11) and (7, 11)
  g.fillStyle(0x78350f, 1).fillRect(6 * TILE_SIZE + 4, 11 * TILE_SIZE + 8, 22, 14);
  g.lineStyle(1.5, 0x1e1b2e, 1).strokeRect(6 * TILE_SIZE + 4, 11 * TILE_SIZE + 8, 22, 14);
  g.fillStyle(0x64748b, 1).fillRect(7 * TILE_SIZE + 6, 11 * TILE_SIZE + 10, 16, 12);
  g.lineStyle(1.5, 0x1e1b2e, 1).strokeRect(7 * TILE_SIZE + 6, 11 * TILE_SIZE + 10, 16, 12);
  out.push(glow, g);
}

function drawBench(scene: Phaser.Scene, tx: number, ty: number, out: Phaser.GameObjects.GameObject[]): void {
  const x = tx * TILE_SIZE + 3;
  const y = ty * TILE_SIZE + 10;
  const g = scene.add.graphics().setDepth(DEPTH.landmark + 1);
  g.fillStyle(0x090d16, 0.3).fillRect(x, y + 10, 26, 4);
  g.fillStyle(0x92400e, 1).fillRect(x, y, 26, 9);
  g.lineStyle(1.5, 0x1e1b2e, 1).strokeRect(x, y, 26, 9);
  out.push(g);
}

function drawFlowerBed(scene: Phaser.Scene, tx: number, ty: number, out: Phaser.GameObjects.GameObject[]): void {
  const x = tx * TILE_SIZE + 2;
  const y = ty * TILE_SIZE + 6;
  const g = scene.add.graphics().setDepth(DEPTH.landmark);
  g.fillStyle(0x57534e, 1).fillRect(x, y, 28, 20);
  g.fillStyle(0x166534, 1).fillRect(x + 2, y + 2, 24, 16);
  const petals = [0xf472b6, 0xfacc15, 0x38bdf8, 0xfb923c, 0xfef08a];
  for (let i = 0; i < 6; i += 1) {
    g.fillStyle(petals[i % petals.length], 1).fillRect(x + 4 + (i % 3) * 8, y + 4 + Math.floor(i / 3) * 7, 4, 4);
  }
  out.push(g);
}

function drawResidentialFences(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  const g = scene.add.graphics().setDepth(DEPTH.landmark + 1);
  const segments: Array<[number, number, number]> = [
    [2, 17, 5],
    [23, 17, 5],
  ];
  for (const [tx, ty, count] of segments) {
    const x = tx * TILE_SIZE;
    const y = ty * TILE_SIZE + 12;
    g.fillStyle(0x78350f, 1).fillRect(x, y + 4, count * TILE_SIZE, 4);
    for (let i = 0; i <= count * 2; i += 1) {
      g.fillStyle(0x92400e, 1).fillRect(x + i * 16, y, 4, 12);
    }
  }
  out.push(g);
}

function drawLampPost(scene: Phaser.Scene, tx: number, ty: number, out: Phaser.GameObjects.GameObject[]): void {
  const cx = (tx + 0.5) * TILE_SIZE;
  const cy = (ty + 0.5) * TILE_SIZE;
  const glow = scene.add
    .circle(cx, cy - 8, 30, 0xfef08a, 0.14)
    .setDepth(DEPTH.landmark)
    .setBlendMode(Phaser.BlendModes.ADD);
  const g = scene.add.graphics().setDepth(DEPTH.landmark + 2);
  g.fillStyle(0x334155, 1).fillRect(cx - 2, cy - 10, 4, 18);
  g.fillStyle(0xfef08a, 1).fillRect(cx - 4, cy - 14, 8, 6);
  g.lineStyle(1, 0x0f172a, 1).strokeRect(cx - 4, cy - 14, 8, 6);
  out.push(glow, g);
}
