import Phaser from 'phaser';

export const GUILD_TEX = {
  floor: '__gh_stone_floor',
  floorAlt: '__gh_stone_floor_alt',
  wallTop: '__gh_wall_top',
  wallFace: '__gh_wall_face',
  carpetV: '__gh_carpet_v',
  carpetH: '__gh_carpet_h',
  doorDouble: '__gh_door_double',
  counter: '__gh_oak_counter',
  questBoard: '__gh_quest_board',
  bookshelf: '__gh_bookshelf',
  weaponRack: '__gh_weapon_rack',
  table: '__gh_oak_table',
  bench: '__gh_oak_bench',
  hearth: '__gh_stone_hearth',
  crate: '__gh_supply_crate',
  barrel: '__gh_oak_barrel',
  banner: '__gh_guild_banner',
  pillar: '__gh_stone_pillar',
} as const;

function makeNearest(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  const tex = scene.textures.addCanvas(key, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/**
 * Generates warm, atmospheric top-down dungeon-RPG pixel-art textures (32x32 grid, NEAREST)
 * inspired by classic 24x24 dungeon hall aesthetics for the Aether Spire Adventurer's Guild.
 */
export function ensureGuildHallTextures(scene: Phaser.Scene): void {
  // Weathered warm dungeon flagstone floor (2 variants)
  makeNearest(scene, GUILD_TEX.floor, 32, 32, (ctx) => {
    ctx.fillStyle = '#1f1b24';
    ctx.fillRect(0, 0, 32, 32);
    const stones: ReadonlyArray<readonly [number, number, number, number, string]> = [
      [1, 1, 14, 14, '#473f47'],
      [17, 1, 14, 14, '#3f3840'],
      [1, 17, 10, 14, '#3d363e'],
      [13, 17, 18, 14, '#4b434b'],
    ];
    for (const [x, y, w, h, col] of stones) {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,244,224,0.09)';
      ctx.fillRect(x, y, w, 2);
      ctx.fillStyle = 'rgba(10,6,14,0.22)';
      ctx.fillRect(x, y + h - 2, w, 2);
    }
  });

  makeNearest(scene, GUILD_TEX.floorAlt, 32, 32, (ctx) => {
    ctx.fillStyle = '#1f1b24';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#423a42';
    ctx.fillRect(1, 1, 18, 14);
    ctx.fillStyle = '#4a4249';
    ctx.fillRect(21, 1, 10, 14);
    ctx.fillStyle = '#3c353d';
    ctx.fillRect(1, 17, 14, 14);
    ctx.fillStyle = '#443c44';
    ctx.fillRect(17, 17, 14, 14);
    // Subtle hairline crack
    ctx.fillStyle = '#251f29';
    ctx.fillRect(7, 4, 2, 5);
    ctx.fillRect(9, 8, 3, 2);
    ctx.fillStyle = 'rgba(255,244,224,0.08)';
    ctx.fillRect(1, 1, 18, 2);
    ctx.fillRect(17, 17, 14, 2);
  });

  // Top-down masonry wall cap & shadowed vertical face
  makeNearest(scene, GUILD_TEX.wallTop, 32, 32, (ctx) => {
    ctx.fillStyle = '#19141d';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#352e3a';
    ctx.fillRect(0, 0, 32, 26);
    ctx.fillStyle = '#4c4352';
    ctx.fillRect(1, 2, 14, 10);
    ctx.fillRect(17, 2, 14, 10);
    ctx.fillRect(1, 14, 30, 10);
    ctx.fillStyle = 'rgba(254,240,199,0.12)';
    ctx.fillRect(1, 2, 14, 2);
    ctx.fillRect(17, 2, 14, 2);
  });

  makeNearest(scene, GUILD_TEX.wallFace, 32, 32, (ctx) => {
    ctx.fillStyle = '#17121b';
    ctx.fillRect(0, 0, 32, 32);
    const drawBrick = (x: number, y: number, w: number, h: number, col: string): void => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(254,240,199,0.09)';
      ctx.fillRect(x, y, w, 2);
      ctx.fillStyle = 'rgba(8,5,12,0.38)';
      ctx.fillRect(x, y + h - 2, w, 2);
    };
    drawBrick(1, 1, 14, 9, '#524957');
    drawBrick(17, 1, 14, 9, '#49414e');
    drawBrick(1, 12, 9, 8, '#463d4a');
    drawBrick(12, 12, 11, 8, '#554b5a');
    drawBrick(25, 12, 6, 8, '#443b48');
    drawBrick(1, 22, 14, 8, '#3d3540');
    drawBrick(17, 22, 14, 8, '#463d4a');
    // Dark baseboard molding
    ctx.fillStyle = '#120d16';
    ctx.fillRect(0, 29, 32, 3);
  });

  // Crimson & gold woven guild carpet (vertical & horizontal)
  makeNearest(scene, GUILD_TEX.carpetV, 32, 32, (ctx) => {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(4, 0, 24, 32);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(2, 0, 2, 32);
    ctx.fillRect(28, 0, 2, 32);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 0, 1, 32);
    ctx.fillRect(26, 0, 1, 32);
    ctx.fillStyle = 'rgba(250,204,21,0.18)';
    ctx.fillRect(15, 6, 2, 20);
    ctx.fillRect(10, 15, 12, 2);
  });

  makeNearest(scene, GUILD_TEX.carpetH, 32, 32, (ctx) => {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 4, 32, 24);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 2, 32, 2);
    ctx.fillRect(0, 28, 32, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 5, 32, 1);
    ctx.fillRect(0, 26, 32, 1);
  });

  // Grand double oak entrance door (64x48)
  makeNearest(scene, GUILD_TEX.doorDouble, 64, 48, (ctx) => {
    ctx.fillStyle = '#2c2530';
    ctx.fillRect(0, 0, 64, 48);
    ctx.fillStyle = '#4c4352';
    ctx.fillRect(2, 2, 60, 44);
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(8, 8, 48, 38);
    ctx.fillStyle = '#6b3a19';
    ctx.fillRect(10, 10, 21, 34);
    ctx.fillRect(33, 10, 21, 34);
    ctx.fillStyle = '#8a4d22';
    ctx.fillRect(12, 12, 17, 13);
    ctx.fillRect(35, 12, 17, 13);
    ctx.fillRect(12, 28, 17, 13);
    ctx.fillRect(35, 28, 17, 13);
    // Brass ring handles
    ctx.fillStyle = '#facc15';
    ctx.fillRect(26, 26, 4, 4);
    ctx.fillRect(34, 26, 4, 4);
  });

  // Handcrafted Oak Reception Counter (160x38)
  makeNearest(scene, GUILD_TEX.counter, 160, 38, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.38)';
    ctx.fillRect(2, 32, 156, 6);
    ctx.fillStyle = '#361a09';
    ctx.fillRect(0, 4, 160, 30);
    ctx.fillStyle = '#783f1a';
    ctx.fillRect(2, 6, 156, 10);
    ctx.fillStyle = '#a05a2c';
    ctx.fillRect(2, 6, 156, 3);
    // Front paneled oak skirt
    for (let x = 6; x < 154; x += 26) {
      ctx.fillStyle = '#52290f';
      ctx.fillRect(x, 18, 22, 14);
      ctx.fillStyle = '#6e3816';
      ctx.fillRect(x + 2, 20, 18, 10);
    }
    // Parchment quest ledger, inkwell & gold bell on counter
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(24, 4, 18, 10);
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(28, 6, 10, 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(46, 7, 5, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(116, 6, 8, 6);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(128, 5, 16, 9);
  });

  // Quest Bulletin Board pinned with color-coded scrolls (96x44)
  makeNearest(scene, GUILD_TEX.questBoard, 96, 44, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.4)';
    ctx.fillRect(4, 38, 88, 6);
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(4, 2, 88, 36);
    ctx.fillStyle = '#6b3e1e';
    ctx.fillRect(8, 6, 80, 28);
    // Cork backdrop
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(11, 9, 74, 22);
    // Color-coded bounty & quest sheets
    const sheets: ReadonlyArray<readonly [number, number, string, string]> = [
      [14, 11, '#fef3c7', '#dc2626'],
      [29, 12, '#fde68a', '#b45309'],
      [44, 11, '#fee2e2', '#991b1b'],
      [59, 12, '#e0f2fe', '#0369a1'],
      [72, 11, '#fef3c7', '#16a34a'],
      [22, 22, '#fef9c3', '#dc2626'],
      [50, 21, '#f1f5f9', '#6b21a8'],
    ];
    for (const [sx, sy, paper, pin] of sheets) {
      ctx.fillStyle = paper;
      ctx.fillRect(sx, sy, 11, 9);
      ctx.fillStyle = pin;
      ctx.fillRect(sx + 4, sy - 1, 3, 2);
      ctx.fillStyle = 'rgba(30,20,10,0.45)';
      ctx.fillRect(sx + 2, sy + 3, 7, 1);
      ctx.fillRect(sx + 2, sy + 5, 5, 1);
    }
  });

  // Tall Mahogany Archive Bookshelf (64x48)
  makeNearest(scene, GUILD_TEX.bookshelf, 64, 48, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.4)';
    ctx.fillRect(2, 42, 60, 6);
    ctx.fillStyle = '#2d1508';
    ctx.fillRect(2, 2, 60, 42);
    ctx.fillStyle = '#5c2d12';
    ctx.fillRect(4, 4, 56, 38);
    const colors = ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#e2e8f0'];
    for (let sy = 8; sy <= 30; sy += 11) {
      ctx.fillStyle = '#1f0e05';
      ctx.fillRect(6, sy, 52, 8);
      let bx = 8;
      for (let i = 0; bx < 54; i += 1) {
        const bw = 3 + ((i + sy) % 3);
        ctx.fillStyle = colors[(i + sy) % colors.length];
        ctx.fillRect(bx, sy + 1, bw, 7);
        bx += bw + 1;
      }
    }
  });

  // Armory Weapon Rack (56x40)
  makeNearest(scene, GUILD_TEX.weaponRack, 56, 40, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.36)';
    ctx.fillRect(2, 34, 52, 6);
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(4, 6, 48, 28);
    ctx.fillStyle = '#6b3e1e';
    ctx.fillRect(6, 8, 44, 4);
    ctx.fillRect(6, 26, 44, 4);
    // Steel swords & spear
    for (const sx of [12, 22, 32, 42]) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx, 2, 3, 28);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(sx, 2, 1, 26);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(sx - 2, 16, 7, 2);
    }
  });

  // Tavern Oak Table with mugs & candle (56x36)
  makeNearest(scene, GUILD_TEX.table, 56, 36, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.36)';
    ctx.fillRect(2, 28, 52, 7);
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(4, 6, 48, 24);
    ctx.fillStyle = '#784420';
    ctx.fillRect(6, 8, 44, 14);
    ctx.fillStyle = '#9a5b2e';
    ctx.fillRect(6, 8, 44, 3);
    // Mug & glowing candle
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(14, 10, 5, 6);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(36, 9, 4, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(37, 6, 2, 3);
  });

  makeNearest(scene, GUILD_TEX.bench, 48, 16, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.3)';
    ctx.fillRect(2, 12, 44, 4);
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(2, 2, 44, 10);
    ctx.fillStyle = '#854d27';
    ctx.fillRect(4, 4, 40, 6);
  });

  // Recessed Stone Fireplace Hearth (64x48)
  makeNearest(scene, GUILD_TEX.hearth, 64, 48, (ctx) => {
    ctx.fillStyle = '#25202b';
    ctx.fillRect(0, 0, 64, 48);
    ctx.fillStyle = '#524957';
    ctx.fillRect(2, 2, 60, 42);
    ctx.fillStyle = '#71677a';
    ctx.fillRect(4, 4, 56, 8);
    ctx.fillStyle = '#0f0b12';
    ctx.fillRect(12, 16, 40, 26);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(18, 36, 28, 5);
  });

  makeNearest(scene, GUILD_TEX.crate, 26, 26, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.34)';
    ctx.fillRect(1, 22, 24, 4);
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(2, 2, 22, 22);
    ctx.fillStyle = '#7c4720';
    ctx.fillRect(4, 4, 18, 18);
    ctx.fillStyle = '#5a3114';
    ctx.fillRect(4, 12, 18, 2);
  });

  makeNearest(scene, GUILD_TEX.barrel, 24, 28, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.34)';
    ctx.fillRect(2, 23, 20, 5);
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(3, 2, 18, 24);
    ctx.fillStyle = '#854d27';
    ctx.fillRect(5, 4, 14, 20);
    ctx.fillStyle = '#334155';
    ctx.fillRect(4, 7, 16, 2);
    ctx.fillRect(4, 19, 16, 2);
  });

  makeNearest(scene, GUILD_TEX.banner, 24, 44, (ctx) => {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(1, 2, 22, 3);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(3, 5, 18, 30);
    ctx.fillRect(6, 35, 12, 4);
    ctx.fillRect(10, 39, 4, 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, 12, 4, 12);
    ctx.fillRect(7, 16, 10, 4);
  });

  makeNearest(scene, GUILD_TEX.pillar, 28, 56, (ctx) => {
    ctx.fillStyle = 'rgba(10,6,14,0.36)';
    ctx.fillRect(2, 49, 24, 7);
    ctx.fillStyle = '#2d2633';
    ctx.fillRect(4, 2, 20, 50);
    ctx.fillStyle = '#524957';
    ctx.fillRect(6, 4, 16, 46);
    ctx.fillStyle = '#7e7386';
    ctx.fillRect(4, 2, 20, 6);
    ctx.fillRect(4, 44, 20, 6);
  });
}
