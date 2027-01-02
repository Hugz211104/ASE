import Phaser from 'phaser';
import { computeYDepth, DEPTH, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import { ensureGuildHallTextures, GUILD_TEX } from './GuildHallTextures';
import { ensureLampGlowTexture, LAMP_GLOW_KEY } from './HavenfallRenderer';

export const GUILD_HALL_COLS = 28;
export const GUILD_HALL_ROWS = 20;

export interface RenderedGuildHall {
  readonly objects: Phaser.GameObjects.GameObject[];
  readonly renderTexture: Phaser.GameObjects.RenderTexture;
  readonly glowObjects: Phaser.GameObjects.GameObject[];
}

function addWallTorch(
  scene: Phaser.Scene,
  tx: number,
  ty: number,
  objects: Phaser.GameObjects.GameObject[],
  glows: Phaser.GameObjects.GameObject[],
): void {
  ensureLampGlowTexture(scene);
  const x = Math.round((tx + 0.5) * TILE_SIZE);
  const y = Math.round((ty + 0.5) * TILE_SIZE);
  const sconce = scene.add.rectangle(x, y + 6, 4, 10, 0x334155).setDepth(DEPTH.wall + 2);
  const glow = scene.add
    .image(x, y, LAMP_GLOW_KEY)
    .setDisplaySize(136, 136)
    .setTint(0xf97316)
    .setAlpha(0.32)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.vfx + 4);
  glow.setData('ghDayAlpha', 0.24);
  glow.setData('ghNightAlpha', 0.58);
  scene.tweens.add({
    targets: glow,
    scaleX: 1.1,
    scaleY: 1.1,
    duration: Phaser.Math.Between(420, 650),
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  objects.push(sconce, glow);
  glows.push(glow);

  if (scene.textures.exists('vfx_pixel_fire') && scene.anims.exists('vfx_pixel_fire')) {
    const fire = scene.add
      .sprite(x, y - 4, 'vfx_pixel_fire')
      .setScale(0.48)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.wall + 3);
    fire.play('vfx_pixel_fire');
    objects.push(fire);
  }
}

/**
 * Renders the handcrafted Adventurer's Guild Hall interior (28x20 tiles, 32px grid):
 * reception counter, bounty quest board, archive bookshelves, armory weapon racks,
 * stone hearth, crimson-gold runner carpet, glowing Spire teleport sigil, and torchlit walls.
 */
export function renderGuildHall(scene: Phaser.Scene): RenderedGuildHall {
  ensureGuildHallTextures(scene);
  const worldW = GUILD_HALL_COLS * TILE_SIZE;
  const worldH = GUILD_HALL_ROWS * TILE_SIZE;
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const rt = scene.add.renderTexture(0, 0, worldW, worldH).setOrigin(0, 0).setDepth(DEPTH.floor);
  rt.beginDraw();
  for (let row = 0; row < GUILD_HALL_ROWS; row += 1) {
    for (let col = 0; col < GUILD_HALL_COLS; col += 1) {
      const px = col * TILE_SIZE;
      const py = row * TILE_SIZE;
      const isTopBorder = row === 0;
      const isWallFace = row === 1 || row === 2;
      const isSideWall = col === 0 || col === GUILD_HALL_COLS - 1;
      const isBottomWall = row === GUILD_HALL_ROWS - 1;
      if (isTopBorder || isSideWall || isBottomWall) {
        rt.batchDrawFrame(GUILD_TEX.wallTop, undefined, px, py);
      } else if (isWallFace) {
        rt.batchDrawFrame(GUILD_TEX.wallFace, undefined, px, py);
      } else {
        const useAlt = (row * 17 + col * 31) % 7 < 2;
        rt.batchDrawFrame(useAlt ? GUILD_TEX.floorAlt : GUILD_TEX.floor, undefined, px, py);
      }
    }
  }
  // Woven crimson-and-gold runner carpet (crossroads + grand north aisle)
  for (let r = 6; r < GUILD_HALL_ROWS - 1; r += 1) {
    rt.batchDrawFrame(GUILD_TEX.carpetV, undefined, 13 * TILE_SIZE, r * TILE_SIZE);
    rt.batchDrawFrame(GUILD_TEX.carpetV, undefined, 14 * TILE_SIZE, r * TILE_SIZE);
  }
  for (let c = 4; c <= 23; c += 1) {
    rt.batchDrawFrame(GUILD_TEX.carpetH, undefined, c * TILE_SIZE, 11 * TILE_SIZE);
  }
  rt.endDraw();

  const place = (tx: number, ty: number, key: string, depthBias = 0): Phaser.GameObjects.Image => {
    const footY = Math.round((ty + 1) * TILE_SIZE);
    const img = scene.add
      .image(Math.round((tx + 0.5) * TILE_SIZE), footY, key)
      .setOrigin(0.5, 1)
      .setDepth(computeYDepth(footY, worldH, depthBias));
    objects.push(img);
    return img;
  };

  // South double oak entrance door & flanking banners
  place(13.5, GUILD_HALL_ROWS - 0.6, GUILD_TEX.doorDouble, 0.2);
  place(10.5, 2.5, GUILD_TEX.banner, 0.1);
  place(16.5, 2.5, GUILD_TEX.banner, 0.1);

  // North wall stone hearth + crackling fire
  place(7.5, 2.9, GUILD_TEX.hearth, 0.05);
  addWallTorch(scene, 7.5, 2.2, objects, glows);

  // NW Archive Bookshelves & reading nook
  place(3.2, 2.9, GUILD_TEX.bookshelf, 0.05);
  place(2.2, 6.2, GUILD_TEX.bookshelf, 0.05);

  // NE Spire Portal Dais (glowing animated Genshin magic circle + portal!)
  const px = 22.5 * TILE_SIZE;
  const py = 5.6 * TILE_SIZE;
  if (scene.textures.exists('genshin_sigil_1') && scene.anims.exists('genshin_sigil_1')) {
    const sigil = scene.add
      .sprite(px, py, 'genshin_sigil_1')
      .setDisplaySize(132, 132)
      .setTint(0x38bdf8)
      .setAlpha(0.84)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 2.1);
    sigil.play('genshin_sigil_1');
    objects.push(sigil);
  }
  if (scene.textures.exists('vfx_magic_portal') && scene.anims.exists('vfx_magic_portal')) {
    const portal = scene.add
      .sprite(px, py - 10, 'vfx_magic_portal')
      .setScale(0.95)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 1);
    portal.play({ key: 'vfx_magic_portal', repeat: -1 });
    objects.push(portal);
  }

  // Central Reception Counter & Quest Master NPC
  place(13.5, 6.2, GUILD_TEX.counter, 0.1);
  if (scene.textures.exists(TEXTURE_KEYS.npcSmith)) {
    const npc = scene.add
      .image(13.5 * TILE_SIZE, 5.2 * TILE_SIZE, TEXTURE_KEYS.npcSmith)
      .setOrigin(0.5, 1)
      .setTint(0xbae6fd)
      .setDepth(computeYDepth(5.2 * TILE_SIZE, worldH));
    objects.push(npc);
  }

  // West Wing: Quest Bulletin Board + adventurer tavern tables & benches
  place(5.0, 9.0, GUILD_TEX.questBoard, 0.05);
  place(5.0, 14.5, GUILD_TEX.table, 0.1);
  place(5.0, 13.0, GUILD_TEX.bench, 0.05);
  place(5.0, 16.0, GUILD_TEX.bench, 0.05);

  // East Wing: Guild Armory Weapon Racks, barrels & supply crates
  place(22.0, 9.6, GUILD_TEX.weaponRack, 0.05);
  place(24.6, 9.6, GUILD_TEX.weaponRack, 0.05);
  place(22.0, 14.5, GUILD_TEX.table, 0.1);
  place(24.5, 15.6, GUILD_TEX.crate, 0.05);
  place(25.4, 15.8, GUILD_TEX.barrel, 0.05);
  place(24.5, 16.9, GUILD_TEX.barrel, 0.05);

  // Structural stone hall pillars lining the nave
  for (const [cx, cy] of [[10, 8], [17, 8], [10, 15], [17, 15]]) {
    place(cx, cy, GUILD_TEX.pillar, 0.2);
  }

  // Wall-mounted flickering iron torches
  for (const [tx, ty] of [[3, 2], [11.5, 2], [15.5, 2], [20, 2], [25, 2], [2, 12], [25, 12]]) {
    addWallTorch(scene, tx, ty, objects, glows);
  }

  // Subtle floating dust motes illuminated by torchlight
  for (let i = 0; i < 16; i += 1) {
    const dx = (3 + ((i * 11) % 22)) * TILE_SIZE;
    const dy = (4 + ((i * 7) % 13)) * TILE_SIZE;
    const mote = scene.add
      .circle(dx, dy, 2, 0xfef3c7, 0.55)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: mote,
      x: dx + (i % 2 === 0 ? 18 : -18),
      y: dy - 14,
      alpha: { from: 0.2, to: 0.7 },
      duration: 2800 + (i % 4) * 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(mote);
  }

  return { objects, renderTexture: rt, glowObjects: glows };
}
