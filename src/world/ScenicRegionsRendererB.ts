import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ART, SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import {
  addScenicGlow,
  addSoftSunbeams,
  SCENIC_H,
  SCENIC_W,
  spawnSoaringBirds,
  type ScenicRenderResult,
} from './ScenicRegionsRendererA';
import { buildScenicGrid, getScenicGridPortals, scenicHash } from './ScenicTilemapLayout';
import {
  renderScenicTilemap,
  scatterCozyFoliage,
  type ScenicTilemapTheme,
} from './ScenicTilemapRenderer';

const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
const W4 = WAVE4_ASSET_KEYS;

function addShadow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  rx: number,
  ry: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  out.push(
    scene.add.ellipse(Math.round(x), Math.round(y), rx, ry, 0x060b14, 0.34).setDepth(DEPTH.floor + 1.1),
  );
}

function placeReal(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  frame: string | undefined,
  scale: number,
  out: Phaser.GameObjects.GameObject[],
  tint = 0xffffff,
  bias = 0.2,
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key)) return null;
  if (frame && !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(0.5, 1)
    .setScale(scale)
    .setTint(tint)
    .setDepth(computeYDepth(y, SCENIC_H, bias));
  out.push(img);
  return img;
}

const LUMINARA_THEME: ScenicTilemapTheme = {
  stealthixKey: SCENIC_ATLAS.stealthixSpring,
  useCainosGrass: true,
  grassTint: 0x62b8a8,
  waterTint: 0x5eead4,
  cliffTint: 0x5ea39a,
  stoneTint: 0x86c5be,
  bridgeTint: 0x99d6cc,
  treeTintA: 0x76c7b7,
  treeTintB: 0x6bb0cc,
  bushTint: 0x6ec9b8,
  hasLilyPads: true,
  hasCattails: true,
  hasMushrooms: true,
};

/** 05. LUMINARA GROVE (64x40) — World-Tree Sanctuary Island, NW Ancient Ruins, NE Crystal Glade & Glowing Lagoon */
export function renderLuminaraGrove(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('luminara_grove');
  const portals = getScenicGridPortals('luminara_grove');

  renderScenicTilemap(scene, grid, LUMINARA_THEME, objects);

  // 2 TRUE horizontal arched mossy bridges (West/East) + 1 TRUE vertical-native 2.5D stone bridge (South — zero rotated sprites!)
  for (const [bx, by] of [[656, 688], [1392, 688]]) {
    objects.push(scene.add.image(bx, by, W4.w5Bridge1).setOrigin(0.5, 0.5).setScale(1.38).setTint(0xb8f0e4).setDepth(DEPTH.floor + 2.2));
  }
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('bridge_stone_v')) {
    objects.push(scene.add.image(1024, 912, CS, 'bridge_stone_v').setOrigin(0.5, 0.5).setScale(1.25).setTint(0x99f6e4).setDepth(DEPTH.floor + 2.2));
  }
  // Twin glowing 2.5D cliff waterfalls spilling off NW & NE mossy ruin cliffs
  for (const wx of [480, 1568]) {
    if (scene.textures.exists('w1_env_river') && scene.anims.exists('w1_env_river')) {
      const wf = scene.add.sprite(wx, 354, 'w1_env_river').setAngle(90).setScale(0.95, 1.1).setTint(0x5eead4).setAlpha(0.84).setDepth(DEPTH.floor + 1.6);
      wf.play('w1_env_river');
      objects.push(wf);
    }
    if (scene.textures.exists('vfx_water_splash') && scene.anims.exists('vfx_water_splash')) {
      const sp = scene.add.sprite(wx, 388, 'vfx_water_splash').setScale(0.82).setTint(0x99f6e4).setAlpha(0.72).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 1);
      sp.play({ key: 'vfx_water_splash', repeat: -1 });
      objects.push(sp);
    }
  }

  // Landmark 1 (Center Island): Colossal Sacred World-Tree + Rune Altar + Glowing Seal
  if (scene.textures.exists('genshin_healing_seal') && scene.anims.exists('genshin_healing_seal')) {
    const seal = scene.add.sprite(1024, 688, 'genshin_healing_seal').setDisplaySize(210, 210).setTint(0x2dd4bf).setAlpha(0.76).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.floor + 2.1);
    seal.play('genshin_healing_seal');
    objects.push(seal);
  }
  addShadow(scene, 1024, 696, 170, 42, objects);
  placeReal(scene, 1024, 704, W4.sacredWorldTree, undefined, 1.72, objects, 0xbffcf0, 0.35);
  addScenicGlow(scene, 1024, 636, 310, 0x2dd4bf, 0.32, 0.64, objects, glows);
  placeReal(scene, 1024, 732, CP, 'rune_altar', 1.25, objects, 0xa7f3d0, -0.05);
  placeReal(scene, 1024, 336, CS, 'arch_mossy', 1.4, objects, 0x99f6e4, 0.25);

  // Landmark 2 (NW Terrace) & Landmark 3 (NE Terrace): Ancient Forest Ruins & Arcane Well
  for (const [rx, ry, fr] of [
    [352, 232, 'goddess_statue'], [268, 256, 'pillar_intact'], [436, 256, 'pillar_ruined'],
    [1664, 240, 'ruined_well'], [1580, 256, 'pillar_intact'], [1748, 256, 'pillar_ruined'],
    [872, 640, 'pillar_intact'], [1176, 640, 'pillar_intact'],
    [710, 1020, 'rune_stone'], [1338, 1020, 'rune_stone'],
  ] as const) {
    addShadow(scene, rx, ry - 4, 40, 14, objects);
    placeReal(scene, rx, ry, CP, fr, 1.25, objects, 0xbde8e4, 0.2);
  }

  // Glowing Aether Crystal Spires & Giant Bioluminescent Mushrooms
  for (const [cx, cy, sc, tint] of [
    [352, 480, 1.25, 0x5eead4], [1696, 480, 1.25, 0xc4b5fd],
    [780, 320, 1.15, 0x67e8f9], [1268, 320, 1.15, 0xa78bfa],
  ] as const) {
    placeReal(scene, cx, cy, W4.aetherCrystal, undefined, sc, objects, 0xffffff, 0.25);
    addScenicGlow(scene, cx, cy - 34, 165, tint, 0.26, 0.58, objects, glows);
  }
  for (const [mx, my, sc, tint, glowCol] of [
    [340, 960, 1.22, 0xd8b4fe, 0xc084fc],
    [1708, 960, 1.24, 0xffffff, 0x5eead4],
    [600, 310, 1.05, 0xffffff, 0x5eead4],
    [1448, 310, 1.08, 0xd8b4fe, 0xc084fc],
  ] as const) {
    placeReal(scene, mx, my, SCENIC_ART.shroomGlow, undefined, sc, objects, tint, 0.28);
    addScenicGlow(scene, mx, my - 38, 130, glowCol, 0.26, 0.56, objects, glows);
  }

  scatterCozyFoliage(
    scene,
    grid,
    LUMINARA_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [1024, 688, 220],
      [352, 240, 170],
      [1664, 240, 170],
      [1024, 336, 100],
      [340, 960, 100],
      [1708, 960, 100],
    ],
    404,
    objects,
  );

  if (scene.textures.exists('w1_env_fireflies') && scene.anims.exists('w1_env_fireflies')) {
    for (const [fx, fy] of [[420, 560], [1024, 540], [1620, 560], [560, 960], [1480, 960]]) {
      const ff = scene.add.sprite(fx, fy, 'w1_env_fireflies').setScale(2.0).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 2);
      ff.play('w1_env_fireflies');
      objects.push(ff);
    }
  }
  addSoftSunbeams(scene, [[520, 280], [1024, 340], [1520, 280]], 0x99f6e4, objects);
  return { objects, glowObjects: glows };
}

const AETHERFALL_THEME: ScenicTilemapTheme = {
  stealthixKey: SCENIC_ATLAS.stealthixSpring,
  useCainosGrass: true,
  grassTint: 0xdff7e8,
  waterTint: 0xbae6fd,
  cliffTint: 0xcbd5e1,
  stoneTint: 0xeaf2f8,
  bridgeTint: 0xe2e8f0,
  treeTintA: 0xd4f2dc,
  treeTintB: 0xbef2d8,
  bushTint: 0xcff5df,
  hasLilyPads: true,
  hasCattails: false,
  hasMushrooms: false,
  skyTopHex: '#1e40af',
  skyBotHex: '#e0f2fe',
};

/** 06. AETHERFALL (64x40) — Grand Floating Sky Citadel, Twin Skybridges, Satellite Crystal Shrines & Twin Waterfalls */
export function renderAetherfall(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('aetherfall');
  const portals = getScenicGridPortals('aetherfall');

  renderScenicTilemap(scene, grid, AETHERFALL_THEME, objects);

  // Twin Arched Stone Skybridges spanning West & East gaps
  for (const bx of [476, 1572]) {
    objects.push(scene.add.image(bx, 672, W4.w5Bridge1).setOrigin(0.5, 0.5).setScale(1.36).setTint(0xe2e8f0).setDepth(DEPTH.floor + 2.2));
  }

  // Real pixel-art billowy cloud sea behind AND beneath the floating archipelago
  if (scene.textures.exists(SCENIC_ART.cloud)) {
    for (let i = 0; i < 14; i += 1) {
      const isFar = i < 6;
      const cy = isFar ? 96 + i * 74 : 1040 + ((i - 6) * 30) % 140;
      const cx = Math.floor(scenicHash(i, 7, 41) * SCENIC_W);
      const cloud = scene.add
        .image(cx, cy, SCENIC_ART.cloud)
        .setScale(isFar ? 1.25 : 1.78)
        .setAlpha(isFar ? 0.52 : 0.92)
        .setDepth(isFar ? DEPTH.floor - 1 : DEPTH.vfx + 1.5);
      scene.tweens.add({ targets: cloud, x: cx + (i % 2 === 0 ? 110 : -110), duration: 13000 + i * 1600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      objects.push(cloud);
    }
  }

  // Twin animated sky waterfalls plunging from the crystal spring into the cloud sea
  for (const wx of [900, 1148]) {
    if (scene.textures.exists('w1_env_river') && scene.anims.exists('w1_env_river')) {
      for (let wy = 860; wy <= 1140; wy += 44) {
        const stream = scene.add.sprite(wx, wy, 'w1_env_river').setAngle(90).setScale(1.3, 1.5).setTint(0x7dd3fc).setAlpha(0.88).setDepth(DEPTH.floor + 1.8);
        stream.play({ key: 'w1_env_river', startFrame: Math.floor(wy / 20) % 8 });
        objects.push(stream);
      }
    }
    if (scene.textures.exists(SCENIC_ART.cloud)) {
      for (const [my, sc, a] of [[846, 0.72, 0.9], [1166, 1.55, 0.98]] as const) {
        objects.push(scene.add.image(wx, my, SCENIC_ART.cloud).setScale(sc).setAlpha(a).setDepth(DEPTH.vfx + 1.8));
      }
    }
    if (scene.textures.exists('vfx_water_splash') && scene.anims.exists('vfx_water_splash')) {
      const sp = scene.add.sprite(wx, 858, 'vfx_water_splash').setScale(1.05).setAlpha(0.75).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 2);
      sp.play({ key: 'vfx_water_splash', repeat: -1 });
      objects.push(sp);
    }
  }

  // Grand Sky Citadel Architecture (Tiny Swords Castle, Monastery, Barracks, Towers & Villas)
  addShadow(scene, 1024, 496, 240, 44, objects);
  placeReal(scene, 1024, 512, W4.blueCastle, undefined, 1.05, objects, 0xffffff, 0.3);
  placeReal(scene, 800, 520, W4.blueMonastery, undefined, 0.84, objects, 0xffffff, 0.25);
  placeReal(scene, 1248, 520, W4.blueBarracks, undefined, 0.86, objects, 0xffffff, 0.25);
  placeReal(scene, 892, 548, W4.blueTower, undefined, 0.64, objects, 0xffffff, 0.28);
  placeReal(scene, 1156, 548, W4.blueTower, undefined, 0.64, objects, 0xffffff, 0.28);
  placeReal(scene, 780, 756, W4.blueHouse1, undefined, 0.78, objects, 0xffffff, 0.26);
  placeReal(scene, 1268, 756, W4.blueHouse2, undefined, 0.78, objects, 0xffffff, 0.26);

  // Courtyard Fountain, Magic Sigil & Street Lamps
  placeReal(scene, 1024, 656, H, 'fountain', 1.24, objects, 0xffffff, 0.2);
  if (scene.textures.exists('genshin_sigil_2') && scene.anims.exists('genshin_sigil_2')) {
    const sigil = scene.add.sprite(1024, 642, 'genshin_sigil_2').setDisplaySize(180, 180).setTint(0x38bdf8).setAlpha(0.68).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.floor + 2.1);
    sigil.play('genshin_sigil_2');
    objects.push(sigil);
  }
  for (const [lx, ly] of [[936, 668], [1112, 668], [740, 720], [1308, 720]]) {
    placeReal(scene, lx, ly, H, 'street_lamp', 1.08, objects, 0xffffff, 0.22);
    addScenicGlow(scene, lx, ly - 62, 100, 0xfef08a, 0.16, 0.56, objects, glows);
  }

  // Satellite Island Crystal Sanctuaries
  for (const [cx, cy] of [[248, 592], [1800, 592]]) {
    placeReal(scene, cx, cy, W4.aetherCrystal, undefined, 1.38, objects, 0xffffff, 0.3);
    addScenicGlow(scene, cx, cy - 38, 175, 0x38bdf8, 0.28, 0.62, objects, glows);
  }

  scatterCozyFoliage(
    scene,
    grid,
    AETHERFALL_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 120],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 120],
      [1024, 590, 320],
      [248, 592, 90],
      [1800, 592, 90],
    ],
    505,
    objects,
  );

  addScenicGlow(scene, 1024, 410, 250, 0xfef08a, 0.16, 0.42, objects, glows);
  addSoftSunbeams(scene, [[520, 240], [1024, 200], [1520, 240]], 0xfef9c3, objects);
  spawnSoaringBirds(scene, 7, objects);
  return { objects, glowObjects: glows };
}
