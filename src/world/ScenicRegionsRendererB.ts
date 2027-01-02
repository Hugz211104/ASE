import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { ensureScenicTexturesA, makeNearestTex, SCENIC_TEX_A } from './ScenicLandmarkTexturesA';
import { ensureScenicTexturesB, SCENIC_TEX_B } from './ScenicLandmarkTexturesB';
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

/**
 * 05. LUMINARA GROVE — Real tilemap bioluminescent sanctuary with 2.5D mossy terraces,
 * autotiled glowing lagoon, 3 stone bridges, World-Tree, ruins, giant mushrooms & fireflies.
 */
export function renderLuminaraGrove(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesA(scene);
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('luminara_grove');
  const portals = getScenicGridPortals('luminara_grove');

  renderScenicTilemap(scene, grid, LUMINARA_THEME, objects);

  // Real arched mossy bridges over West, East & South lagoon crossings
  for (const [bx, by] of [[384, 448], [896, 448]]) {
    objects.push(
      scene.add.image(bx, by, W4.w5Bridge1).setOrigin(0.5, 0.5).setScale(1.22).setTint(0xb8f0e4).setDepth(DEPTH.floor + 2.2),
    );
  }
  objects.push(
    scene.add.image(640, 560, SCENIC_TEX_A.mossBridgeV).setOrigin(0.5, 0.5).setScale(1.06).setDepth(DEPTH.floor + 2.2),
  );

  // Central Sanctuary Island: Glowing Sigil + Sacred World-Tree + Rune Altar + North Mossy Arch
  if (scene.textures.exists('genshin_healing_seal') && scene.anims.exists('genshin_healing_seal')) {
    const seal = scene.add
      .sprite(640, 442, 'genshin_healing_seal')
      .setDisplaySize(176, 176)
      .setTint(0x2dd4bf)
      .setAlpha(0.76)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 2.1);
    seal.play('genshin_healing_seal');
    objects.push(seal);
  }
  addShadow(scene, 640, 448, 150, 38, objects);
  placeReal(scene, 640, 454, W4.sacredWorldTree, undefined, 1.55, objects, 0xbffcf0, 0.35);
  addScenicGlow(scene, 640, 390, 270, 0x2dd4bf, 0.3, 0.62, objects, glows);
  placeReal(scene, 640, 472, CP, 'rune_altar', 1.15, objects, 0xa7f3d0, -0.05);
  placeReal(scene, 640, 224, CS, 'arch_mossy', 1.3, objects, 0x99f6e4, 0.25);

  // Ancient ruins & statues flanking the sanctuary (strictly off paths & bridge mouths!)
  for (const [rx, ry, fr] of [
    [536, 398, 'pillar_intact'], [744, 398, 'pillar_intact'],
    [320, 286, 'goddess_statue'], [960, 286, 'ruined_well'],
    [432, 650, 'rune_stone'], [848, 650, 'rune_stone'],
  ] as const) {
    addShadow(scene, rx, ry - 4, 38, 12, objects);
    placeReal(scene, rx, ry, CP, fr, 1.22, objects, 0xbde8e4, 0.2);
  }

  // Glowing Aether Crystal Spires & Giant Bioluminescent Mushrooms on scenic clearings
  for (const [cx, cy, sc, tint] of [
    [256, 344, 1.2, 0x5eead4], [1024, 344, 1.2, 0xc4b5fd],
    [480, 220, 1.05, 0x67e8f9], [800, 220, 1.05, 0xa78bfa],
  ] as const) {
    placeReal(scene, cx, cy, W4.aetherCrystal, undefined, sc, objects, 0xffffff, 0.25);
    addScenicGlow(scene, cx, cy - 32, 145, tint, 0.26, 0.58, objects, glows);
  }
  for (const [mx, my, key, sc, tint] of [
    [224, 576, SCENIC_TEX_B.shroomViolet, 1.08, 0xc084fc],
    [1056, 576, SCENIC_TEX_B.shroomTeal, 1.1, 0x5eead4],
  ] as const) {
    placeReal(scene, mx, my, key, undefined, sc, objects, 0xffffff, 0.28);
    addScenicGlow(scene, mx, my - 34, 118, tint, 0.26, 0.54, objects, glows);
  }

  // Dense organic enchanted forest ring strictly clear of portals, roads, ruins & bridges
  scatterCozyFoliage(
    scene,
    grid,
    LUMINARA_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 110],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 110],
      [640, 440, 175],
      [640, 224, 90],
      [256, 344, 80],
      [1024, 344, 80],
      [224, 576, 80],
      [1056, 576, 80],
    ],
    404,
    objects,
  );

  // Real animated Wave1 fireflies & drifting mist wisps
  if (scene.textures.exists('w1_env_fireflies') && scene.anims.exists('w1_env_fireflies')) {
    for (const [fx, fy] of [[280, 380], [640, 360], [1000, 380], [360, 620], [920, 620]]) {
      const ff = scene.add
        .sprite(fx, fy, 'w1_env_fireflies')
        .setScale(1.8)
        .setAlpha(0.78)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.vfx + 2);
      ff.play('w1_env_fireflies');
      objects.push(ff);
    }
  }
  if (scene.textures.exists('w1_wx_fog') && scene.anims.exists('w1_wx_fog')) {
    for (const fx of [320, 960]) {
      const fg = scene.add
        .sprite(fx, 690, 'w1_wx_fog')
        .setDisplaySize(520, 120)
        .setTint(0x99f6e4)
        .setAlpha(0.28)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.vfx + 1);
      fg.play('w1_wx_fog');
      objects.push(fg);
    }
  }
  addSoftSunbeams(scene, [[420, 220], [640, 260], [860, 220]], 0x99f6e4, objects);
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

/**
 * 06. AETHERFALL — Real tilemap 2.5D floating sky-cliff islands, Tiny Swords Sky Citadel,
 * stone skybridges, twin seamless waterfalls, drifting clouds & sunlit crystal shrines.
 */
export function renderAetherfall(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('aetherfall');
  const portals = getScenicGridPortals('aetherfall');

  renderScenicTilemap(scene, grid, AETHERFALL_THEME, objects);

  // Real arched stone skybridges spanning West & East gaps between satellite islands and central citadel
  for (const bx of [304, 976]) {
    objects.push(
      scene.add.image(bx, 448, W4.w5Bridge1).setOrigin(0.5, 0.5).setScale(1.18).setTint(0xe2e8f0).setDepth(DEPTH.floor + 2.2),
    );
  }

  // Layered drifting cloud sea behind AND beneath the floating archipelago
  for (let i = 0; i < 10; i += 1) {
    const isFar = i < 4;
    const cy = isFar ? 84 + i * 64 : 668 + ((i - 4) * 26) % 110;
    const cx = Math.floor(scenicHash(i, 7, 41) * SCENIC_W);
    const cloud = scene.add
      .image(cx, cy, SCENIC_TEX_B.cloudPuff)
      .setScale(isFar ? 1.15 : 1.72)
      .setAlpha(isFar ? 0.52 : 0.9)
      .setDepth(isFar ? DEPTH.floor - 1 : DEPTH.vfx + 1.5);
    scene.tweens.add({
      targets: cloud,
      x: cx + (i % 2 === 0 ? 105 : -105),
      duration: 12000 + i * 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(cloud);
  }

  // Twin seamless animated sky waterfalls dropping from the crystal spring into the cloud sea
  const wfKey = makeNearestTex(scene, '__sc_af_waterfall_col', 48, 240, (ctx) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(4, 0, 40, 240);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(10, 0, 28, 240);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(16, 0, 14, 240);
    for (let y = 0; y < 240; y += 24) {
      ctx.fillStyle = 'rgba(240, 249, 255, 0.78)';
      ctx.fillRect(12 + (y % 16), y, 6, 14);
      ctx.fillRect(28 - (y % 12), y + 10, 5, 10);
    }
  });
  for (const wx of [560, 720]) {
    objects.push(scene.add.image(wx, 540, wfKey).setOrigin(0.5, 0).setDepth(DEPTH.floor + 1.8));
    for (const [my, sc, a] of [[540, 0.72, 0.9], [762, 1.48, 0.98]] as const) {
      objects.push(
        scene.add
          .image(wx, my, SCENIC_TEX_B.cloudPuff)
          .setScale(sc, sc * 0.78)
          .setAlpha(a)
          .setDepth(DEPTH.vfx + 1.8),
      );
    }
    if (scene.textures.exists('vfx_water_splash') && scene.anims.exists('vfx_water_splash')) {
      const sp = scene.add
        .sprite(wx, 550, 'vfx_water_splash')
        .setScale(0.92)
        .setAlpha(0.72)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.vfx + 2);
      sp.play({ key: 'vfx_water_splash', repeat: -1 });
      objects.push(sp);
    }
  }

  // Real Sky Citadel Architecture (Tiny Swords Castle, Monastery, Barracks, Towers & Villas)
  addShadow(scene, 640, 326, 210, 40, objects);
  placeReal(scene, 640, 336, W4.blueCastle, undefined, 0.9, objects, 0xffffff, 0.3);
  placeReal(scene, 476, 344, W4.blueMonastery, undefined, 0.7, objects, 0xffffff, 0.25);
  placeReal(scene, 804, 344, W4.blueBarracks, undefined, 0.72, objects, 0xffffff, 0.25);
  placeReal(scene, 540, 366, W4.blueTower, undefined, 0.54, objects, 0xffffff, 0.28);
  placeReal(scene, 740, 366, W4.blueTower, undefined, 0.54, objects, 0xffffff, 0.28);
  placeReal(scene, 444, 488, W4.blueHouse1, undefined, 0.66, objects, 0xffffff, 0.26);
  placeReal(scene, 836, 488, W4.blueHouse2, undefined, 0.66, objects, 0xffffff, 0.26);

  // Courtyard Fountain, Magic Sigil & Street Lamps
  placeReal(scene, 640, 438, H, 'fountain', 1.12, objects, 0xffffff, 0.2);
  if (scene.textures.exists('genshin_sigil_2') && scene.anims.exists('genshin_sigil_2')) {
    const sigil = scene.add
      .sprite(640, 426, 'genshin_sigil_2')
      .setDisplaySize(156, 156)
      .setTint(0x38bdf8)
      .setAlpha(0.66)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 2.1);
    sigil.play('genshin_sigil_2');
    objects.push(sigil);
  }
  for (const [lx, ly] of [[566, 444], [714, 444], [442, 478], [838, 478]]) {
    placeReal(scene, lx, ly, H, 'street_lamp', 1.0, objects, 0xffffff, 0.22);
    addScenicGlow(scene, lx, ly - 58, 90, 0xfef08a, 0.14, 0.54, objects, glows);
  }

  // Satellite Island Crystal Sanctuaries placed north of bridge-to-portal paths
  for (const [cx, cy] of [[126, 404], [1154, 404]]) {
    placeReal(scene, cx, cy, W4.aetherCrystal, undefined, 1.22, objects, 0xffffff, 0.3);
    addScenicGlow(scene, cx, cy - 34, 150, 0x38bdf8, 0.26, 0.58, objects, glows);
  }

  scatterCozyFoliage(
    scene,
    grid,
    AETHERFALL_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 120],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 120],
      [640, 380, 275],
      [126, 404, 80],
      [1154, 404, 80],
    ],
    505,
    objects,
  );

  addScenicGlow(scene, 640, 260, 220, 0xfef08a, 0.16, 0.42, objects, glows);
  addSoftSunbeams(scene, [[320, 180], [640, 150], [960, 180]], 0xfef9c3, objects);
  spawnSoaringBirds(scene, 6, objects);
  return { objects, glowObjects: glows };
}
