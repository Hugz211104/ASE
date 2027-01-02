import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { computeYDepth, DEPTH, TILE_SIZE } from '../config/constants';
import type { TimeOfDay } from '../config/environmentConfig';
import {
  HAVENFALL_BENCHES,
  HAVENFALL_FLOWER_BEDS,
  HAVENFALL_LAMP_POSTS,
  HAVENFALL_STALLS,
} from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';
import { renderHavenfallLifePass } from './HavenfallLifePass';

const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const A = HAVENFALL_ATLAS_KEYS.ansimuz;
const P = HAVENFALL_ATLAS_KEYS.cainosPlants;
const TOWN_WORLD_H = WORLD_CONFIG.town.rows * TILE_SIZE;

function addContactShadow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  const sh = scene.add
    .ellipse(Math.round(x), Math.round(y), Math.round(w), Math.round(h), 0x0b0714, 0.28)
    .setDepth(DEPTH.floor + 1);
  out.push(sh);
}

/**
 * Places a pixel-art sprite strictly at integer coordinates & integer scale (1 or 2)
 * with continuous Y-depth sorting so Kael walks cleanly behind roofs and in front of doorsteps.
 */
function placePixelSprite(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  frame: string,
  depth: number,
  intScale: 1 | 2 = 1,
  out?: Phaser.GameObjects.GameObject[],
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key) || !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(0.5, 1)
    .setScale(intScale)
    .setDepth(depth);
  out?.push(img);
  return img;
}

export const LAMP_GLOW_KEY = '__hf_soft_radial_glow';

export function ensureLampGlowTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(LAMP_GLOW_KEY)) return;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, 'rgba(255, 240, 190, 1)');
  grad.addColorStop(0.35, 'rgba(255, 200, 100, 0.48)');
  grad.addColorStop(0.7, 'rgba(255, 165, 60, 0.14)');
  grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  scene.textures.addCanvas(LAMP_GLOW_KEY, c);
}

function registerGlow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  color: number,
  nightAlpha: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  ensureLampGlowTexture(scene);
  const glow = scene.add
    .image(Math.round(x), Math.round(y), LAMP_GLOW_KEY)
    .setDisplaySize(radius * 2.2, radius * 2.2)
    .setTint(color)
    .setAlpha(0)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.vfx + 6);
  glow.setData('hfGlowNightAlpha', nightAlpha * 1.6);
  glow.setData('hfGlowDayAlpha', 0);
  out.push(glow);
}

function spawnForgeSmoke(
  scene: Phaser.Scene,
  x: number,
  y: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  for (let i = 0; i < 3; i += 1) {
    const puff = scene.add
      .rectangle(Math.round(x + (i - 1) * 3), Math.round(y), 6, 6, 0xdbeafe, 0.36)
      .setDepth(DEPTH.entity + 5);
    scene.tweens.add({
      targets: puff,
      y: y - 42,
      x: x + 10 + i * 4,
      scaleX: 2.1,
      scaleY: 2.1,
      alpha: 0,
      duration: 2400,
      delay: i * 800,
      repeat: -1,
      ease: 'Sine.Out',
    });
    out.push(puff);
  }
}

function placeBuilding(
  scene: Phaser.Scene,
  x: number,
  y: number,
  dayKey: string,
  nightKey: string,
  depth: number,
  out: Phaser.GameObjects.GameObject[],
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(dayKey)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), dayKey)
    .setOrigin(0.5, 1)
    .setScale(1)
    .setDepth(depth);
  if (scene.textures.exists(nightKey)) {
    img.setData('hfDayKey', dayKey);
    img.setData('hfNightKey', nightKey);
  }
  out.push(img);
  return img;
}

/** Adjusts street lamps, forge hearth, fire braziers & Hearth&Hollow lit building windows smoothly. */
export function updateHavenfallLighting(
  objects: readonly Phaser.GameObjects.GameObject[] | undefined,
  timeOfDay: TimeOfDay,
): void {
  if (!objects) return;
  const t = timeOfDay === 'day' ? 0 : timeOfDay === 'night' ? 1 : 0.48;
  const useNightBuilding = timeOfDay === 'night' || timeOfDay === 'dusk';
  for (const obj of objects) {
    const go = obj as Phaser.GameObjects.Image;
    const dayKey = go.getData?.('hfDayKey');
    const nightKey = go.getData?.('hfNightKey');
    if (typeof dayKey === 'string' && typeof nightKey === 'string' && 'setTexture' in go) {
      const target = useNightBuilding ? nightKey : dayKey;
      if (go.texture?.key !== target && go.scene?.textures.exists(target)) {
        go.setTexture(target);
      }
      continue;
    }
    const nightAlpha = go.getData?.('hfGlowNightAlpha');
    if (typeof nightAlpha !== 'number' || !('setAlpha' in go)) continue;
    const dayAlphaRaw = go.getData?.('hfGlowDayAlpha');
    const dayAlpha = typeof dayAlphaRaw === 'number' ? dayAlphaRaw : 0;
    go.setAlpha(dayAlpha + (nightAlpha - dayAlpha) * t);
  }
}

function renderTownGateAndWalls(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Seamless continuous battlement top row (y=0..32) & matching stone body (y=32..96) across north edge
  for (const wx of [2, 6, 10, 20, 24, 28]) {
    placePixelSprite(scene, wx * TILE_SIZE, 32, H, 'wall_top_light', DEPTH.wall + 0.5, 1, out);
  }
  for (let tx = 0; tx < 30; tx += 1) {
    if (tx >= 12 && tx <= 18) continue;
    placePixelSprite(scene, (tx + 0.5) * TILE_SIZE, 96, H, 'wall_body_strip', DEPTH.wall + 0.2, 1, out);
  }

  // Seamless merlon parapet directly above the Town Gate arch (x: 13.5..17.5, y: 0..32)
  placePixelSprite(scene, 15.5 * TILE_SIZE, 32, H, 'wall_top_light', DEPTH.wall + 0.6, 1, out);

  // Fortified watchtowers aligned pixel-for-pixel at y=0..128 flanking the Town Gate
  addContactShadow(scene, 12.1 * TILE_SIZE, 126, 114, 18, out);
  addContactShadow(scene, 18.9 * TILE_SIZE, 126, 114, 18, out);
  placePixelSprite(scene, 12.1 * TILE_SIZE, 128, H, 'watchtower', computeYDepth(128, TOWN_WORLD_H), 1, out);
  placePixelSprite(scene, 18.9 * TILE_SIZE, 128, H, 'watchtower', computeYDepth(128, TOWN_WORLD_H), 1, out);

  // Arched stone portcullis gate overhead (player walks cleanly underneath)
  placePixelSprite(scene, 15.5 * TILE_SIZE, 114, H, 'gate_arch', DEPTH.entity + 6, 1, out);

  // Royal banners mounted cleanly in FRONT of the watchtower piers
  placePixelSprite(scene, 13.4 * TILE_SIZE, 136, H, 'banner_blue', computeYDepth(136, TOWN_WORLD_H), 1, out);
  placePixelSprite(scene, 17.6 * TILE_SIZE, 136, H, 'banner_red', computeYDepth(136, TOWN_WORLD_H), 1, out);
}

function renderDistrictBuildings(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  const K = HAVENFALL_ATLAS_KEYS;

  // F. Adventurer Inn (NW) — Hearth & Hollow golden tavern hall (lit windows at night!)
  const innY = 5.4 * TILE_SIZE;
  addContactShadow(scene, 5.5 * TILE_SIZE, innY - 4, 148, 22, out);
  placeBuilding(scene, 5.5 * TILE_SIZE, innY, K.hhInnDay, K.hhInnNight, computeYDepth(innY, TOWN_WORLD_H), out);

  // B. Adventurer Guild (NE) — Hearth & Hollow Armory Hall (sword banner, sword rack & dummy!)
  const guildY = 5.5 * TILE_SIZE;
  addContactShadow(scene, 24.0 * TILE_SIZE, guildY - 4, 156, 22, out);
  placeBuilding(scene, 24.0 * TILE_SIZE, guildY, K.hhGuildDay, K.hhGuildNight, computeYDepth(guildY, TOWN_WORLD_H), out);
  placePixelSprite(scene, 21.2 * TILE_SIZE, 5.6 * TILE_SIZE, H, 'banner_blue', computeYDepth(5.6 * TILE_SIZE, TOWN_WORLD_H), 1, out);
  placePixelSprite(scene, 26.8 * TILE_SIZE, 5.6 * TILE_SIZE, H, 'banner_red', computeYDepth(5.6 * TILE_SIZE, TOWN_WORLD_H), 1, out);

  // C. Blacksmith Forge (West Wing) — Hearth & Hollow Blacksmith (chimneys, anvil, glowing night windows!)
  const forgeY = 11.4 * TILE_SIZE;
  addContactShadow(scene, 4.1 * TILE_SIZE, forgeY - 4, 184, 24, out);
  placeBuilding(scene, 4.1 * TILE_SIZE, forgeY, K.hhForgeDay, K.hhForgeNight, computeYDepth(forgeY, TOWN_WORLD_H), out);
  spawnForgeSmoke(scene, 5.7 * TILE_SIZE, forgeY - 122, out);
  const forgeSign = scene.add
    .text(Math.round(4.1 * TILE_SIZE), Math.round(forgeY - 118), 'FORGE', {
      fontFamily: '"Pixelify Sans", monospace',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#fde68a',
      backgroundColor: '#2c1810',
      stroke: '#0b0714',
      strokeThickness: 2,
      padding: { x: 4, y: 1 },
    })
    .setResolution(2)
    .setOrigin(0.5)
    .setDepth(computeYDepth(forgeY, TOWN_WORLD_H, 0.05));
  out.push(forgeSign);

  addContactShadow(scene, 6.5 * TILE_SIZE, 10.0 * TILE_SIZE - 2, 26, 10, out);
  addContactShadow(scene, 6.5 * TILE_SIZE, 11.1 * TILE_SIZE - 2, 26, 10, out);
  addContactShadow(scene, 6.5 * TILE_SIZE, 12.1 * TILE_SIZE - 2, 24, 9, out);
  placePixelSprite(scene, 6.5 * TILE_SIZE, 10.0 * TILE_SIZE, H, 'ore_crates', computeYDepth(10.0 * TILE_SIZE, TOWN_WORLD_H), 1, out);
  placePixelSprite(scene, 6.5 * TILE_SIZE, 11.1 * TILE_SIZE, H, 'gold_bin', computeYDepth(11.1 * TILE_SIZE, TOWN_WORLD_H), 1, out);
  placePixelSprite(scene, 6.5 * TILE_SIZE, 12.1 * TILE_SIZE, H, 'barrel', computeYDepth(12.1 * TILE_SIZE, TOWN_WORLD_H), 1, out);
  registerGlow(scene, 6.2 * TILE_SIZE, 10.1 * TILE_SIZE, 38, 0xf97316, 0.24, out);

  // E. Residential District — Hearth & Hollow red cottage (SW) & blue artisan house (SE)
  const swY = 21.3 * TILE_SIZE;
  const seY = 21.3 * TILE_SIZE;
  addContactShadow(scene, 4.9 * TILE_SIZE, swY - 4, 124, 20, out);
  addContactShadow(scene, 25.0 * TILE_SIZE, seY - 4, 168, 22, out);
  placeBuilding(scene, 4.9 * TILE_SIZE, swY, K.hhCottageRedDay, K.hhCottageRedNight, computeYDepth(swY, TOWN_WORLD_H), out);
  placeBuilding(scene, 25.0 * TILE_SIZE, seY, K.hhCottageBlueDay, K.hhCottageBlueNight, computeYDepth(seY, TOWN_WORLD_H), out);

  // Clean horizontal picket fences, flowers & solid stone well
  placePixelSprite(scene, 2.2 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'wood_fence', computeYDepth(21.4 * TILE_SIZE, TOWN_WORLD_H), 2, out);
  placePixelSprite(scene, 27.6 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'wood_fence', computeYDepth(21.4 * TILE_SIZE, TOWN_WORLD_H), 2, out);
  placePixelSprite(scene, 6.8 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'flower_patch', DEPTH.landmark, 2, out);
  placePixelSprite(scene, 22.8 * TILE_SIZE, 21.8 * TILE_SIZE, A, 'daisy_pair', DEPTH.landmark, 2, out);
  addContactShadow(scene, 8.5 * TILE_SIZE, 19.0 * TILE_SIZE - 4, 48, 16, out);
  placePixelSprite(scene, 8.5 * TILE_SIZE, 19.0 * TILE_SIZE, H, 'stone_well', computeYDepth(19.0 * TILE_SIZE, TOWN_WORLD_H), 1, out);
}

function ensurePlazaMedallionTexture(scene: Phaser.Scene): string {
  const key = '__hf_plaza_medallion';
  if (scene.textures.exists(key)) return key;
  const size = 192;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return key;
  ctx.imageSmoothingEnabled = false;
  const cx = size / 2;
  const cy = size / 2;

  // Outer carved slate mosaic ring + subtle moss flecks
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#526072';
  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.fill();

  // Warm sandstone compass band
  ctx.fillStyle = '#7c6a52';
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy, 60, 0, Math.PI * 2);
  ctx.fill();

  // 8-point radial brass/sandstone inlay lines
  ctx.strokeStyle = '#a8906e';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
    ctx.lineTo(cx + Math.cos(a) * 78, cy + Math.sin(a) * 78);
    ctx.stroke();
  }

  // Inner bright stone court framing the healing fountain
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8291a3';
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 64, 0, Math.PI * 2);
  ctx.stroke();

  // Tiny moss specks nestled into outer mosaic ring
  ctx.fillStyle = 'rgba(71, 138, 70, 0.55)';
  for (const [mx, my] of [[-58, -54], [62, -48], [-64, 46], [56, 58]]) {
    ctx.fillRect(cx + mx, cy + my, 6, 4);
    ctx.fillRect(cx + mx + 4, cy + my + 2, 4, 4);
  }

  const tex = scene.textures.addCanvas(key, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

function renderMarketStallsAndPlaza(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // A. Central Plaza — handcrafted compass mosaic medallion + Hyptosis stone fountain & flanking statue
  const f = WORLD_CONFIG.town.fountain;
  const fx = Math.round((f.tx + 0.5) * TILE_SIZE);
  const fy = (f.ty + 1.0) * TILE_SIZE;
  const medKey = ensurePlazaMedallionTexture(scene);
  const medallion = scene.add
    .image(fx, Math.round((f.ty + 0.5) * TILE_SIZE), medKey)
    .setDisplaySize(144, 144)
    .setAlpha(0.56)
    .setDepth(DEPTH.floor + 0.72);
  out.push(medallion);
  addContactShadow(scene, fx, fy - 4, 58, 18, out);
  placePixelSprite(scene, fx, fy, H, 'fountain', computeYDepth(fy, TOWN_WORLD_H), 1, out);
  addContactShadow(scene, 17.5 * TILE_SIZE, 9.0 * TILE_SIZE - 2, 26, 10, out);
  placePixelSprite(scene, 17.5 * TILE_SIZE, 9.0 * TILE_SIZE, H, 'statue', computeYDepth(9.0 * TILE_SIZE, TOWN_WORLD_H), 1, out);

  // Medieval Waystone Shrine framing the East Teleport Gate so the rune portal feels grounded
  const tg = WORLD_CONFIG.town.teleportGate;
  const tgx = Math.round((tg.tx + 0.5) * TILE_SIZE);
  const tgy = Math.round((tg.ty + 0.95) * TILE_SIZE);
  const plinth = scene.add.graphics().setDepth(DEPTH.landmark - 0.5);
  plinth.fillStyle(0x1e293b, 0.35).fillEllipse(tgx, tgy - 6, 60, 20);
  plinth.fillStyle(0x475569, 1).fillEllipse(tgx, tgy - 10, 52, 18);
  plinth.fillStyle(0x64748b, 1).fillEllipse(tgx, tgy - 12, 46, 14);
  plinth.lineStyle(2, 0x334155, 1).strokeEllipse(tgx, tgy - 12, 46, 14);
  // Carved rune border ring etched into stone slab
  plinth.lineStyle(1, 0x38bdf8, 0.45).strokeEllipse(tgx, tgy - 12, 34, 10);
  // Flanking low stone waystone obelisks
  const drawObelisk = (ox: number): void => {
    plinth.fillStyle(0x0f172a, 0.32).fillEllipse(ox, tgy - 8, 16, 6);
    plinth.fillStyle(0x475569, 1).fillRect(ox - 5, tgy - 42, 10, 32);
    plinth.fillStyle(0x64748b, 1).fillRect(ox - 4, tgy - 44, 8, 28);
    plinth.fillStyle(0x94a3b8, 1).fillRect(ox - 3, tgy - 44, 4, 24);
    plinth.fillStyle(0x38bdf8, 0.72).fillRect(ox - 1, tgy - 34, 2, 10);
  };
  drawObelisk(tgx - 28);
  drawObelisk(tgx + 28);
  out.push(plinth);
  registerGlow(scene, tgx, tgy - 18, 42, 0x38bdf8, 0.24, out);

  // D. Market Street — varied stalls & tidy merchant supplies (clean customer frontage, no sliced crate_2stack)
  HAVENFALL_STALLS.forEach((s, idx) => {
    const cx = (s.tx + s.w / 2) * TILE_SIZE;
    const by = (s.ty + 1.0) * TILE_SIZE;
    if (idx === 0 || idx === 3) {
      addContactShadow(scene, cx, by - 3, 60, 14, out);
      placePixelSprite(scene, cx, by, H, 'market_stall', computeYDepth(by, TOWN_WORLD_H), 1, out);
      // Place supply barrel neatly on the outer flank so the central customer lane stays open
      const bx = cx + (s.tx < 15 ? -40 : 40);
      addContactShadow(scene, bx, by - 2, 22, 8, out);
      placePixelSprite(scene, bx, by, H, 'barrel', computeYDepth(by, TOWN_WORLD_H), 1, out);
    } else if (idx === 1) {
      addContactShadow(scene, cx - 18, by - 2, 24, 9, out);
      addContactShadow(scene, cx + 18, by - 2, 24, 9, out);
      placePixelSprite(scene, cx - 18, by, H, 'apple_bin', computeYDepth(by, TOWN_WORLD_H), 1, out);
      placePixelSprite(scene, cx + 18, by, H, 'crate_single', computeYDepth(by, TOWN_WORLD_H), 1, out);
    } else {
      addContactShadow(scene, cx - 18, by - 2, 24, 9, out);
      addContactShadow(scene, cx + 18, by - 2, 24, 9, out);
      placePixelSprite(scene, cx - 18, by, H, 'crate_single', computeYDepth(by, TOWN_WORLD_H), 1, out);
      placePixelSprite(scene, cx + 18, by, H, 'gold_bin', computeYDepth(by, TOWN_WORLD_H), 1, out);
    }
  });
  addContactShadow(scene, 12.2 * TILE_SIZE, 22.4 * TILE_SIZE - 2, 24, 9, out);
  addContactShadow(scene, 18.2 * TILE_SIZE, 22.4 * TILE_SIZE - 2, 24, 9, out);
  placePixelSprite(scene, 12.2 * TILE_SIZE, 22.4 * TILE_SIZE, H, 'crate_single', computeYDepth(22.4 * TILE_SIZE, TOWN_WORLD_H), 1, out);
  placePixelSprite(scene, 18.2 * TILE_SIZE, 22.4 * TILE_SIZE, H, 'crate_single', computeYDepth(22.4 * TILE_SIZE, TOWN_WORLD_H), 1, out);

  // Wooden benches with shadows
  for (const b of HAVENFALL_BENCHES) {
    const cx = (b.x + 0.5) * TILE_SIZE;
    const by = (b.y + 1.0) * TILE_SIZE;
    addContactShadow(scene, cx, by - 3, 52, 11, out);
    placePixelSprite(scene, cx, by, H, 'bench', computeYDepth(by, TOWN_WORLD_H), 1, out);
  }

  // Iron street lamps with shadows & Day/Night controlled warm glows
  for (const lp of HAVENFALL_LAMP_POSTS) {
    const cx = Math.round((lp.x + 0.5) * TILE_SIZE);
    const by = Math.round((lp.y + 1.0) * TILE_SIZE);
    addContactShadow(scene, cx, by - 2, 18, 7, out);
    placePixelSprite(scene, cx, by, H, 'street_lamp', computeYDepth(by, TOWN_WORLD_H), 1, out);
    registerGlow(scene, cx, by - 68, 40, 0xfbbf24, 0.28, out);
  }

  // Cainos bushes with soft ground shadows
  const bushFrames = ['bush_1', 'bush_2', 'bush_3'] as const;
  HAVENFALL_FLOWER_BEDS.forEach((fb, idx) => {
    const cx = (fb.x + 0.5) * TILE_SIZE;
    const by = (fb.y + 1.0) * TILE_SIZE;
    addContactShadow(scene, cx, by - 3, 38, 12, out);
    placePixelSprite(scene, cx, by, P, bushFrames[idx % bushFrames.length], computeYDepth(by, TOWN_WORLD_H), 1, out);
  });
}

function renderRealTreesAndWildlife(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Cainos hand-shaded oak trees aligned directly with solid trunk tiles in WorldMapGenerator
  const oaks: ReadonlyArray<[number, number, string]> = [
    [1.5, 5.9, 'oak_large_1'],
    [9.5, 4.9, 'oak_med_3'],
    [20.5, 4.9, 'oak_large_2'],
    [28.5, 5.9, 'oak_large_1'],
    [1.5, 15.9, 'oak_large_2'],
    [28.5, 14.9, 'oak_large_1'],
    [1.5, 22.9, 'oak_med_3'],
    [28.5, 22.9, 'oak_large_2'],
  ];
  for (const [tx, ty, frame] of oaks) {
    const cx = tx * TILE_SIZE;
    const by = ty * TILE_SIZE;
    addContactShadow(scene, cx, by - 6, 74, 22, out);
    placePixelSprite(scene, cx, by, P, frame, computeYDepth(by, TOWN_WORLD_H, 0.3), 1, out);
  }

  // Tightly cropped ansimuz pine trees (zero stray pixel bleed!)
  const pines: ReadonlyArray<[number, number]> = [
    [9.5, 22.9],
    [21.5, 22.9],
  ];
  for (const [tx, ty] of pines) {
    const cx = tx * TILE_SIZE;
    const by = ty * TILE_SIZE;
    addContactShadow(scene, cx, by - 3, 30, 10, out);
    placePixelSprite(scene, cx, by, A, 'pine_single', computeYDepth(by, TOWN_WORLD_H, 0.2), 2, out);
  }

  // Animated wildlife kept safely on open walkways clear of lamps & props
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.chicken) && scene.anims.exists('hf_chicken_walk')) {
    const spots: ReadonlyArray<[number, number]> = [
      [7.2 * TILE_SIZE, 22.2 * TILE_SIZE],
      [22.4 * TILE_SIZE, 22.2 * TILE_SIZE],
    ];
    for (const [sx, sy] of spots) {
      const chick = scene.add
        .sprite(Math.round(sx), Math.round(sy), HAVENFALL_ATLAS_KEYS.chicken)
        .setScale(1)
        .setDepth(computeYDepth(sy, TOWN_WORLD_H, -0.05));
      chick.play('hf_chicken_walk');
      scene.tweens.add({
        targets: chick,
        x: Math.round(sx + 28),
        duration: 2400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
        onYoyo: () => chick.setFlipX(true),
        onRepeat: () => chick.setFlipX(false),
      });
      out.push(chick);
    }
  }

  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.fox) && scene.anims.exists('hf_fox_walk')) {
    const foxY = Math.round(7.4 * TILE_SIZE);
    const fox = scene.add
      .sprite(Math.round(10.2 * TILE_SIZE), foxY, HAVENFALL_ATLAS_KEYS.fox)
      .setScale(1)
      .setDepth(computeYDepth(foxY, TOWN_WORLD_H, -0.05));
    fox.play('hf_fox_walk');
    scene.tweens.add({
      targets: fox,
      x: Math.round(12.2 * TILE_SIZE),
      duration: 3200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      onYoyo: () => fox.setFlipX(true),
      onRepeat: () => fox.setFlipX(false),
    });
    out.push(fox);
  }
}

/**
 * Renders Havenfall Town's 7 handcrafted districts using cohesive real bitmap pixel-art sprites
 * (Hyptosis + ansimuz + Cainos) with contact shadows, forge smoke/signboard & continuous Y-depth.
 */
export function renderHavenfallDistricts(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  renderTownGateAndWalls(scene, out);
  renderDistrictBuildings(scene, out);
  renderMarketStallsAndPlaza(scene, out);
  renderRealTreesAndWildlife(scene, out);
  renderHavenfallLifePass(scene, out);
  updateHavenfallLighting(out, 'day');
}
