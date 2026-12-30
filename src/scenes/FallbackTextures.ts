import type Phaser from 'phaser';
import { TEXTURE_KEYS, TILE_SIZE } from '../config/constants';

export function generateProceduralAlwaysTextures(scene: Phaser.Scene): void {
  const mk = (fn: (g: Phaser.GameObjects.Graphics) => void, key: string, w: number, h = w): void => {
    const g = scene.make.graphics({ x: 0, y: 0 });
    fn(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };

  mk((g) => {
    g.fillStyle(0xe63946, 0.95).fillCircle(5, 5, 5);
    g.fillStyle(0xff9f1c, 1).fillCircle(5, 5, 3);
    g.fillStyle(0xfff3b0, 1).fillCircle(4, 4, 1.5);
  }, TEXTURE_KEYS.enemyBullet, 10);

  mk((g) => {
    g.fillStyle(0x0077b6, 0.95).fillCircle(5, 5, 5);
    g.fillStyle(0x4cc9f0, 1).fillCircle(5, 5, 3);
    g.fillStyle(0xe0fbfc, 1).fillCircle(4, 4, 1.5);
  }, TEXTURE_KEYS.blueFlame, 10);

  mk((g) => {
    g.lineStyle(2, 0xe63946, 0.9).strokeCircle(16, 16, 13).strokeCircle(16, 16, 7);
    g.fillStyle(0xe63946, 0.85).fillRect(14, 2, 4, 28).fillRect(2, 14, 28, 4);
    g.fillStyle(0xffccd5, 1).fillCircle(16, 16, 3);
  }, TEXTURE_KEYS.bossSigil, TILE_SIZE);

  mk((g) => {
    g.fillStyle(0x2b3446, 1).fillRect(0, 3, 6, 4);
    g.fillStyle(0x9fb1c8, 1).fillRect(6, 1, 2, 8);
    g.fillStyle(0x1b2230, 1).fillRect(8, 3, 18, 4);
    g.fillStyle(0x4cc9f0, 1).fillRect(8, 2, 19, 1).fillRect(8, 7, 19, 1);
    g.fillStyle(0xe0fbfc, 1).fillRect(25, 3, 5, 4).fillRect(30, 4, 2, 2);
  }, TEXTURE_KEYS.swordBlade, 32, 10);

  mk((g) => {
    g.fillStyle(0x1b4332, 1).fillRect(0, 3, 6, 4);
    g.fillStyle(0x90e0ef, 1).fillRect(6, 1, 2, 8);
    g.fillStyle(0x2ec4b6, 1).fillRect(8, 3, 18, 4);
    g.fillStyle(0x9bf6ff, 1).fillRect(8, 2, 19, 1).fillRect(8, 7, 19, 1);
    g.fillStyle(0xe0fbfc, 1).fillRect(25, 3, 5, 4).fillRect(30, 4, 2, 2);
  }, TEXTURE_KEYS.darkRepulser, 32, 10);

  mk((g) => {
    g.fillStyle(0x4cc9f0, 0.95).fillCircle(5, 5, 5);
    g.fillStyle(0xf4c542, 1).fillCircle(5, 5, 3);
    g.fillStyle(0xffffff, 1).fillCircle(4, 4, 1.5);
  }, TEXTURE_KEYS.reflectedBullet, 10);

  // Crisp 18x6 pixel arrow for Bow class
  mk((g) => {
    g.fillStyle(0xfef3c7, 0.95).fillRect(0, 1, 3, 1).fillRect(0, 4, 3, 1);
    g.fillStyle(0xcbd5e1, 1).fillRect(2, 2, 11, 2);
    g.fillStyle(0xffffff, 1).fillTriangle(12, 0, 12, 6, 18, 3);
  }, 'player_arrow', 18, 6);

  // Crisp 12x12 arcane star orb for Staff class
  mk((g) => {
    g.fillStyle(0xc084fc, 0.55).fillCircle(6, 6, 6);
    g.fillStyle(0xe9d5ff, 0.95).fillCircle(6, 6, 4);
    g.fillStyle(0xffffff, 1).fillRect(5, 1, 2, 10).fillRect(1, 5, 10, 2);
  }, 'player_magic_bolt', 12, 12);

  // Herb bush (glowing green leaf cluster)
  mk((g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(16, 26, 20, 6);
    g.fillStyle(0x1b4332, 1).fillCircle(12, 20, 6).fillCircle(20, 20, 6).fillCircle(16, 15, 7);
    g.fillStyle(0x40916c, 1).fillCircle(11, 18, 4).fillCircle(20, 18, 4).fillCircle(16, 13, 5);
    g.fillStyle(0x95d5b2, 1).fillRect(13, 12, 2, 2).fillRect(18, 16, 2, 2).fillRect(11, 19, 2, 2);
    g.fillStyle(0xd8f3dc, 1).fillRect(15, 10, 2, 2);
  }, TEXTURE_KEYS.herbNode, TILE_SIZE);

  // Town healing fountain (48x48)
  mk((g) => {
    g.fillStyle(0x000000, 0.32).fillEllipse(24, 38, 42, 14);
    g.fillStyle(0x64748b, 1).fillCircle(24, 26, 19);
    g.fillStyle(0x94a3b8, 1).fillCircle(24, 25, 16);
    g.fillStyle(0x0ea5e9, 1).fillCircle(24, 25, 13);
    g.fillStyle(0x38bdf8, 0.9).fillCircle(24, 24, 10);
    g.fillStyle(0xcbd5e1, 1).fillRect(20, 12, 8, 14);
    g.fillStyle(0x95d5b2, 1).fillCircle(24, 12, 4);
    g.fillStyle(0xe0fbfc, 1).fillCircle(23, 11, 2).fillRect(16, 22, 2, 2).fillRect(30, 26, 2, 2);
  }, TEXTURE_KEYS.fountain, 48);

  // Blacksmith anvil (32x32)
  mk((g) => {
    g.fillStyle(0x000000, 0.35).fillEllipse(16, 27, 22, 6);
    g.fillStyle(0x334155, 1).fillRect(10, 20, 12, 6);
    g.fillStyle(0x475569, 1).fillRect(6, 14, 20, 6);
    g.fillStyle(0x64748b, 1).fillRect(4, 12, 24, 4);
    g.fillStyle(0x94a3b8, 1).fillRect(8, 12, 16, 2);
    g.fillStyle(0xf97316, 0.85).fillRect(14, 10, 4, 2);
  }, TEXTURE_KEYS.anvil, TILE_SIZE);
}

export function generateFallbackByKey(scene: Phaser.Scene, key: string): void {
  const g = scene.make.graphics({ x: 0, y: 0 });
  switch (key) {
    case TEXTURE_KEYS.floor:
      g.fillStyle(0x3b4252, 1).fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      g.fillStyle(0x464e61, 1).fillRect(1, 1, 14, 14).fillRect(17, 1, 14, 14).fillRect(1, 17, 14, 14).fillRect(17, 17, 14, 14);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.wall:
      g.fillStyle(0x111827, 1).fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      g.fillStyle(0x1f2937, 1).fillRect(0, 3, TILE_SIZE, 18);
      g.fillStyle(0x64748b, 1).fillRect(0, 0, TILE_SIZE, 3);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.grassTile:
      g.fillStyle(0x3a6b35, 1).fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      g.fillStyle(0x477d41, 1).fillRect(2, 4, 4, 2).fillRect(18, 10, 5, 2).fillRect(9, 22, 4, 2).fillRect(24, 25, 4, 2);
      g.fillStyle(0x2f592b, 1).fillRect(12, 6, 3, 2).fillRect(4, 16, 3, 2).fillRect(22, 18, 3, 2);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.dirtPath:
      g.fillStyle(0x8a6d4b, 1).fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      g.fillStyle(0x9c7d58, 1).fillRect(2, 3, 6, 4).fillRect(16, 12, 7, 4).fillRect(6, 22, 6, 4);
      g.fillStyle(0x70563a, 1).fillRect(14, 4, 4, 2).fillRect(22, 24, 5, 3).fillRect(3, 14, 3, 3);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.treeObstacle:
      g.fillStyle(0x000000, 0.35).fillEllipse(16, 28, 22, 6);
      g.fillStyle(0x5c3a21, 1).fillRect(13, 18, 6, 11);
      g.fillStyle(0x1b4332, 1).fillCircle(16, 14, 12);
      g.fillStyle(0x2d6a4f, 1).fillCircle(14, 12, 9).fillCircle(20, 14, 7);
      g.fillStyle(0x52b788, 1).fillCircle(13, 9, 4).fillCircle(19, 10, 3);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.oreNode:
      g.fillStyle(0x000000, 0.35).fillEllipse(16, 27, 22, 6);
      g.fillStyle(0x334155, 1).fillRect(6, 14, 20, 12).fillRect(9, 10, 14, 6);
      g.fillStyle(0x475569, 1).fillRect(8, 12, 12, 8);
      g.fillStyle(0x0ea5e9, 1).fillRect(12, 7, 4, 9).fillRect(19, 12, 5, 8);
      g.fillStyle(0xbae6fd, 1).fillRect(13, 8, 2, 5).fillRect(20, 13, 2, 4);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.chest:
      g.fillStyle(0x6e4219, 1).fillRect(4, 10, 24, 16);
      g.fillStyle(0xf4c542, 1).fillRect(4, 16, 24, 2).fillRect(13, 15, 6, 6);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.chestOpen:
      g.fillStyle(0x523012, 1).fillRect(4, 6, 24, 8);
      g.fillStyle(0x24170e, 1).fillRect(6, 14, 20, 11);
      g.fillStyle(0xf4c542, 1).fillRect(4, 6, 24, 2).fillRect(4, 24, 24, 2);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.portal:
      g.lineStyle(3, 0x4cc9f0, 0.95).strokeCircle(16, 16, 13);
      g.fillStyle(0xcaf0f8, 0.85).fillCircle(16, 16, 5);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.player:
      g.fillStyle(0x171c29, 1).fillRect(9, 13, 14, 12);
      g.fillStyle(0xf2cfb3, 1).fillRect(11, 6, 10, 8);
      g.fillStyle(0x11131a, 1).fillRect(10, 3, 12, 5);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.enemyMelee:
      g.fillStyle(0x9b2226, 1).fillRect(8, 11, 16, 14);
      g.fillStyle(0xe63946, 1).fillRect(10, 5, 12, 8);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.enemyRanged:
      g.fillStyle(0x7b2cbf, 1).fillRect(9, 8, 14, 18);
      g.fillStyle(0xc77dff, 1).fillRect(11, 4, 10, 6);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.enemyShield:
      g.fillStyle(0x000000, 0.4).fillEllipse(16, 28, 18, 6);
      g.fillStyle(0x1f2937, 1).fillRect(10, 22, 5, 6).fillRect(17, 22, 5, 6);
      g.fillStyle(0x475569, 1).fillRect(9, 10, 14, 13);
      g.fillStyle(0x64748b, 1).fillRect(10, 4, 12, 8);
      g.fillStyle(0xff4d6d, 1).fillRect(13, 7, 2, 2).fillRect(17, 7, 2, 2);
      g.fillStyle(0x334155, 1).fillRect(4, 9, 10, 17);
      g.fillStyle(0x94a3b8, 1).fillRect(5, 10, 8, 15);
      g.fillStyle(0x38bdf8, 1).fillRect(8, 12, 2, 11);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.bossFloor1:
      g.fillStyle(0x780000, 1).fillRect(8, 16, 32, 22);
      g.fillStyle(0x5c372d, 1).fillRect(15, 7, 18, 12);
      g.fillStyle(0xd4a373, 1).fillRect(11, 3, 5, 7).fillRect(32, 3, 5, 7);
      g.generateTexture(key, 48, 48);
      break;
    case TEXTURE_KEYS.bossGleamEyes:
      g.fillStyle(0x000000, 0.45).fillEllipse(24, 42, 34, 10);
      g.fillStyle(0x1d4ed8, 1).fillRect(9, 15, 30, 21);
      g.fillStyle(0x1e40af, 1).fillRect(14, 6, 20, 12);
      g.fillStyle(0x93c5fd, 1).fillRect(10, 2, 6, 7).fillRect(32, 2, 6, 7);
      g.fillStyle(0xfacc15, 1).fillRect(18, 10, 4, 3).fillRect(26, 10, 4, 3);
      g.fillStyle(0x334155, 1).fillRect(38, 6, 6, 30);
      g.generateTexture(key, 48, 48);
      break;
    case TEXTURE_KEYS.npcSmith:
      g.fillStyle(0x000000, 0.35).fillEllipse(16, 28, 16, 5);
      g.fillStyle(0x92400e, 1).fillRect(11, 16, 10, 8);
      g.fillStyle(0xf2cfb3, 1).fillRect(11, 6, 10, 8);
      g.fillStyle(0xf472b6, 1).fillRect(9, 3, 14, 6).fillRect(21, 6, 4, 6);
      g.fillStyle(0x78350f, 1).fillRect(23, 12, 2, 11);
      g.fillStyle(0x94a3b8, 1).fillRect(21, 9, 6, 4);
      g.generateTexture(key, TILE_SIZE, TILE_SIZE);
      break;
    case TEXTURE_KEYS.iconSonicLeap:
      g.fillStyle(0x0b1020, 1).fillRect(0, 0, 32, 32);
      g.lineStyle(2, 0x4cc9f0, 1).strokeRect(2, 2, 28, 28);
      g.lineStyle(3, 0xe0fbfc, 1).lineBetween(8, 24, 24, 8);
      g.generateTexture(key, 32, 32);
      break;
  }
  g.destroy();
}
