import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { ensureScenicTexturesB, SCENIC_TEX_B } from './ScenicLandmarkTexturesB';
import { makeNearestTex } from './ScenicLandmarkTexturesA';
import {
  addScenicGlow,
  addSoftSunbeams,
  SCENIC_H,
  SCENIC_W,
  spawnSoaringBirds,
  type ScenicRenderResult,
} from './ScenicRegionsRendererA';

/** 04. GOLDENWIND PLAINS — Turning wooden windmill, swaying wheat terraces, real farmhouses & brook */
export function renderGoldenwindPlains(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_goldenwind', SCENIC_W, SCENIC_H, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, SCENIC_H);
    grad.addColorStop(0, '#c27b3a');
    grad.addColorStop(0.28, '#97a646');
    grad.addColorStop(0.7, '#768c3a');
    grad.addColorStop(1, '#586e2b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);

    // Warm golden sunset horizon glow
    ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
    ctx.beginPath();
    ctx.arc(640, 100, 320, 0, Math.PI * 2);
    ctx.fill();

    // Rolling warm grass hills
    for (let x = 0; x < SCENIC_W; x += 2) {
      const y1 = 210 + Math.sin(x * 0.004) * 28;
      ctx.fillStyle = '#8da041';
      ctx.fillRect(x, y1, 2, 120);
      const y2 = 520 + Math.cos(x * 0.0035) * 32;
      ctx.fillStyle = '#627831';
      ctx.fillRect(x, y2, 2, 280);
    }

    // Winding dirt farm road leading up to the windmill ridge
    for (let y = 210; y < SCENIC_H; y += 4) {
      const cx = 640 + Math.sin(y * 0.008) * 90;
      ctx.fillStyle = '#8a6235';
      ctx.fillRect(cx - 46, y, 92, 4);
      ctx.fillStyle = '#c49658';
      ctx.fillRect(cx - 38, y, 76, 4);
    }

    // Gentle sunlit brook with rounded headwater spring pond in SE meadow
    ctx.fillStyle = '#2c6178';
    ctx.beginPath();
    ctx.ellipse(740, 622, 48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f9fbd';
    ctx.beginPath();
    ctx.ellipse(740, 622, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let x = 740; x < SCENIC_W; x += 4) {
      const cy = 620 + Math.sin(x * 0.012) * 32;
      ctx.fillStyle = '#38768f';
      ctx.fillRect(x, cy - 22, 4, 44);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(x, cy - 10, 4, 16);
    }

    // Scattered warm wildflowers (buttercups, white daisies, poppies)
    for (let i = 0; i < 160; i += 1) {
      const fx = (i * 89) % SCENIC_W;
      const fy = 210 + ((i * 53) % (SCENIC_H - 220));
      ctx.fillStyle = i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#ffffff' : '#fb923c';
      ctx.fillRect(fx, fy, 4, 3);
    }
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  // Swaying terraced golden wheat fields
  for (const [wx, wy] of [
    [180, 430], [320, 450], [210, 540], [360, 560],
    [930, 380], [1070, 400], [950, 490], [1090, 510],
  ]) {
    const patch = scene.add
      .image(wx, wy, SCENIC_TEX_B.wheatPatch)
      .setScale(1.35)
      .setDepth(DEPTH.floor + 1.2);
    scene.tweens.add({
      targets: patch,
      x: wx + 4,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(patch);
  }

  for (const [hx, hy] of [[440, 420], [490, 440], [830, 355]]) {
    objects.push(
      scene.add.image(hx, hy, SCENIC_TEX_B.hayBale).setOrigin(0.5, 1).setScale(1.25).setDepth(computeYDepth(hy, SCENIC_H)),
    );
  }
  const hasH1 = scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse1);
  objects.push(
    scene.add
      .image(880, 310, hasH1 ? WAVE4_ASSET_KEYS.yellowHouse1 : SCENIC_TEX_B.farmHouse)
      .setOrigin(0.5, 1)
      .setScale(hasH1 ? 0.92 : 1.35)
      .setDepth(computeYDepth(310, SCENIC_H, 0.2)),
  );
  addScenicGlow(scene, 880, 265, 170, 0xfbbf24, 0.22, 0.56, objects, glows);
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse2)) {
    objects.push(
      scene.add.image(1030, 345, WAVE4_ASSET_KEYS.yellowHouse2).setOrigin(0.5, 1).setScale(0.78).setDepth(computeYDepth(345, SCENIC_H, 0.2)),
    );
  }
  const P = HAVENFALL_ATLAS_KEYS.cainosPlants;
  if (scene.textures.exists(P)) {
    for (const [tx, ty, fr, sc] of [
      [130, 300, 'oak_large_1', 1.4], [1160, 290, 'oak_large_2', 1.45],
      [140, 690, 'oak_med_3', 1.3], [1140, 680, 'oak_large_1', 1.35],
    ] as const) {
      if (scene.textures.get(P).has(fr)) {
        objects.push(
          scene.add.image(tx, ty, P, fr).setOrigin(0.5, 1).setScale(sc).setTint(0xffdf8c).setDepth(computeYDepth(ty, SCENIC_H, 0.3)),
        );
      }
    }
  }
  if (scene.textures.exists(WAVE4_ASSET_KEYS.w5Bridge1)) {
    objects.push(
      scene.add.image(925, 650, WAVE4_ASSET_KEYS.w5Bridge1).setOrigin(0.5, 1).setScale(1.15).setDepth(DEPTH.floor + 2.2),
    );
  }

  // Monumental Wooden Windmill with continuously turning cloth sails!
  const mill = scene.add
    .image(440, 285, SCENIC_TEX_B.windmillBody)
    .setOrigin(0.5, 1)
    .setScale(1.55)
    .setDepth(computeYDepth(285, SCENIC_H, 0.2));
  const sails = scene.add
    .image(440, 200, SCENIC_TEX_B.windmillSails)
    .setScale(1.45)
    .setDepth(computeYDepth(285, SCENIC_H, 0.45));
  scene.tweens.add({ targets: sails, angle: 360, duration: 9000, repeat: -1, ease: 'Linear' });
  objects.push(mill, sails);

  addSoftSunbeams(scene, [[300, 180], [640, 220], [980, 210]], 0xfde047, objects);
  spawnSoaringBirds(scene, 5, objects);
  return { objects, glowObjects: glows };
}
