import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { AudioManager } from '../audio/AudioManager';
import { computeYDepth, DEPTH, TILE_SIZE } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { WorldPortal, type WorldInteractable } from '../entities/NpcEntity';
import type { Player } from '../entities/Player';
import { openGuildQuestBoardModal, openSevenApexBountyModal } from '../ui/GuildBoardOverlay';
import { UI_FONT } from '../ui/UiHelpers';
import {
  GUILD_INTERIOR_COLS,
  GUILD_INTERIOR_ROWS,
  GUILD_TAVERN_TABLES,
  SEVEN_APEX_BOUNTIES,
} from './GuildHallInteriorData';
import { ensureGuildHallTextures, GUILD_TEX } from './GuildHallTextures';
import { ensureLampGlowTexture, LAMP_GLOW_KEY } from './HavenfallRenderer';

const WORLD_W = GUILD_INTERIOR_COLS * TILE_SIZE;
const WORLD_H = GUILD_INTERIOR_ROWS * TILE_SIZE;

function makePrompt(scene: Phaser.Scene, x: number, y: number, label: string, color = '#fef08a'): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, label, {
      fontFamily: UI_FONT, fontSize: '9px', fontStyle: 'bold', color,
      stroke: '#050811', strokeThickness: 2, backgroundColor: '#0b1224e6', padding: { x: 5, y: 2 },
    })
    .setResolution(2)
    .setOrigin(0.5)
    .setDepth(DEPTH.popup)
    .setVisible(false);
}

class GuildStationInteractable implements WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly prompt: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    tx: number,
    ty: number,
    private readonly hintLabel: string,
    private readonly onTrigger: (player: Player) => void,
    radius = 68,
    color = '#fef08a',
  ) {
    this.x = (tx + 0.5) * TILE_SIZE;
    this.y = (ty + 0.5) * TILE_SIZE;
    this.radius = radius;
    this.prompt = makePrompt(scene, this.x, this.y - 26, `[F] ${hintLabel}`, color);
    this.objects.push(this.prompt);
  }

  update(_deltaMs: number, player: Player): void {
    const near = !player.isDead && Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near);
  }

  tryInteract(player: Player): boolean {
    if (player.isDead || Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    AudioManager.playUiClick();
    this.onTrigger(player);
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
    return Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius ? this.hintLabel : null;
  }

  destroy(): void {
    for (const o of this.objects) o.destroy();
  }
}

interface SeatedNpcSpec {
  readonly tx: number;
  readonly ty: number;
  readonly name: string;
  readonly texKey: string;
  readonly animKey?: string;
  readonly line: string;
}

const SEATED_TAVERN_NPCS: readonly SeatedNpcSpec[] = [
  {
    tx: 5.5, ty: 11.2, name: 'Thợ Săn Kaelen',
    texKey: HAVENFALL_ATLAS_KEYS.lnCaptain, animKey: 'ln_captain_idle',
    line: '🍺 Kaelen: "Ta từng thấy đôi mắt lam của Lycaron trong sương mù... Nhanh đến mức chém hụt cả không khí!"',
  },
  {
    tx: 10.5, ty: 11.2, name: 'Học Giả Selene',
    texKey: HAVENFALL_ATLAS_KEYS.lnBarmaid, animKey: 'ln_barmaid_idle',
    line: '🍷 Selene: "Sáu cái tên kia trên sân khấu đều bị xóa khỏi tàng thư sau đêm Havenfall rơi xuống..."',
  },
  {
    tx: 5.5, ty: 15.2, name: 'Lão Garrick',
    texKey: HAVENFALL_ATLAS_KEYS.lnBlacksmith, animKey: 'ln_blacksmith_idle',
    line: '🍺 Garrick: "Cạn ly đi người anh em! Nếu nhận nhiệm vụ của Aria thì nhớ kiểm tra vũ khí trước nhé."',
  },
  {
    tx: 22.5, ty: 12.2, name: 'Lữ Khách Riven',
    texKey: HAVENFALL_ATLAS_KEYS.ansimuzNpc,
    line: '🥂 Riven: "Nghe nói ngoài cổng Tây Havenfall có cả 6 vùng đất bí ẩn — ta vừa uống xong chén này sẽ đi!"',
  },
];

/**
 * Renders the playable Adventurer's Guild Hall interior (32x22):
 * - Grand North Raised Bounty Stage displaying the 7 Mysterious Apex Species (Lycaron + 6 ???)
 * - West Quest Bulletin Board
 * - East Reception Counter with Lễ Tân Hội Aria
 * - 6 Tavern Drinking Tables with tankards, barrels, candles & seated adventurer NPCs
 */
export function renderGuildHallInterior(scene: Phaser.Scene): {
  renderTexture: Phaser.GameObjects.RenderTexture;
  objects: Phaser.GameObjects.GameObject[];
} {
  ensureGuildHallTextures(scene);
  ensureLampGlowTexture(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const rt = scene.add.renderTexture(0, 0, WORLD_W, WORLD_H).setOrigin(0, 0).setDepth(DEPTH.floor);

  rt.beginDraw();
  for (let row = 0; row < GUILD_INTERIOR_ROWS; row += 1) {
    for (let col = 0; col < GUILD_INTERIOR_COLS; col += 1) {
      const px = col * TILE_SIZE;
      const py = row * TILE_SIZE;
      const isBorder = row === 0 || col === 0 || col === GUILD_INTERIOR_COLS - 1 || row === GUILD_INTERIOR_ROWS - 1;
      if (isBorder) rt.batchDrawFrame(GUILD_TEX.wallTop, undefined, px, py);
      else if (row === 1 || row === 2) rt.batchDrawFrame(GUILD_TEX.wallFace, undefined, px, py);
      else rt.batchDrawFrame((row * 17 + col * 31) % 7 < 2 ? GUILD_TEX.floorAlt : GUILD_TEX.floor, undefined, px, py);
    }
  }
  // Royal crimson-and-gold runner carpets leading from entrance -> Grand Bounty Stage & Wings
  for (let r = 6; r < GUILD_INTERIOR_ROWS - 1; r += 1) {
    rt.batchDrawFrame(GUILD_TEX.carpetV, undefined, 15 * TILE_SIZE, r * TILE_SIZE);
    rt.batchDrawFrame(GUILD_TEX.carpetV, undefined, 16 * TILE_SIZE, r * TILE_SIZE);
  }
  for (let c = 4; c <= 27; c += 1) {
    rt.batchDrawFrame(GUILD_TEX.carpetH, undefined, c * TILE_SIZE, 9 * TILE_SIZE);
  }
  rt.endDraw();

  const place = (tx: number, ty: number, key: string, bias = 0.05): Phaser.GameObjects.Image => {
    const footY = Math.round((ty + 1) * TILE_SIZE);
    const img = scene.add.image(Math.round((tx + 0.5) * TILE_SIZE), footY, key).setOrigin(0.5, 1).setDepth(computeYDepth(footY, WORLD_H, bias));
    objects.push(img);
    return img;
  };

  // 1. GRAND BOUNTY STAGE (North-Center raised platform x=10..21, y=3..5)
  const stageBg = scene.add.rectangle(16 * TILE_SIZE, 4.5 * TILE_SIZE, 12 * TILE_SIZE, 3 * TILE_SIZE, 0x3b2316).setStrokeStyle(3, 0xd97706).setDepth(DEPTH.floor + 1.5);
  const stageCarpet = scene.add.rectangle(16 * TILE_SIZE, 4.5 * TILE_SIZE, 11.2 * TILE_SIZE, 2.3 * TILE_SIZE, 0x7f1d1d, 0.92).setDepth(DEPTH.floor + 1.6);
  const stageTitle = scene.add
    .text(16 * TILE_SIZE, 2.55 * TILE_SIZE, '★ SÂN KHẤU TREO THƯỞNG — THẤT CHỦNG ĐẶC BIỆT ★', {
      fontFamily: UI_FONT, fontSize: '10px', fontStyle: 'bold', color: '#fde047',
      stroke: '#090d1a', strokeThickness: 3, backgroundColor: '#1e1635ee', padding: { x: 8, y: 2 },
    })
    .setResolution(2)
    .setOrigin(0.5)
    .setDepth(DEPTH.wall + 4);
  objects.push(stageBg, stageCarpet, stageTitle);

  // Mount 7 physical Bounty Posters across the Grand Stage (Lycaron highlighted in cyan + 6 mysterious ???)
  SEVEN_APEX_BOUNTIES.forEach((b, idx) => {
    const bx = Math.round((10.9 + idx * 1.7) * TILE_SIZE);
    const by = Math.round(4.15 * TILE_SIZE);
    const frame = scene.add
      .rectangle(bx, by, 44, 52, b.known ? 0x0f2942 : 0x1e1b2e)
      .setStrokeStyle(2, b.known ? 0x38bdf8 : 0xd97706)
      .setDepth(DEPTH.floor + 2.2);
    const glyph = scene.add
      .text(bx, by - 6, b.known ? '🐺' : '?', {
        fontFamily: UI_FONT, fontSize: b.known ? '15px' : '18px', fontStyle: 'bold', color: b.known ? '#7dd3fc' : '#94a3b8',
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.floor + 2.3);
    const nameLbl = scene.add
      .text(bx, by + 16, b.name, {
        fontFamily: UI_FONT, fontSize: '6px', fontStyle: 'bold', color: b.known ? '#7dd3fc' : '#fde68a', stroke: '#050811', strokeThickness: 2,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.floor + 2.3);
    objects.push(frame, glyph, nameLbl);
  });
  const stageGlow = scene.add.image(16 * TILE_SIZE, 4.4 * TILE_SIZE, LAMP_GLOW_KEY).setDisplaySize(420, 160).setTint(0xfbbf24).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 3);
  objects.push(stageGlow);

  // 2. West Quest Bulletin Board + Fireplace Hearth + Archive Bookshelves
  place(4.0, 5.0, GUILD_TEX.questBoard, 0.1);
  place(7.5, 2.9, GUILD_TEX.hearth, 0.05);
  place(2.2, 2.9, GUILD_TEX.bookshelf, 0.05);
  place(29.2, 2.9, GUILD_TEX.bookshelf, 0.05);

  // 3. East Reception Counter & Lễ Tân Hội Aria behind counter
  place(26.0, 7.8, GUILD_TEX.counter, 0.12);
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.lnPriestess)) {
    const aria = scene.add.sprite(26.5 * TILE_SIZE, 7.1 * TILE_SIZE, HAVENFALL_ATLAS_KEYS.lnPriestess).setOrigin(0.5, 1).setScale(1.18).setDepth(computeYDepth(7.1 * TILE_SIZE, WORLD_H));
    if (scene.anims.exists('ln_priestess_idle')) aria.play('ln_priestess_idle');
    const ariaLbl = scene.add.text(26.5 * TILE_SIZE, 5.7 * TILE_SIZE, 'Lễ Tân Hội Aria', { fontFamily: UI_FONT, fontSize: '8px', fontStyle: 'bold', color: '#93c5fd', stroke: '#050811', strokeThickness: 2 }).setResolution(2).setOrigin(0.5).setDepth(DEPTH.popup - 1);
    objects.push(aria, ariaLbl);
  }

  // 4. Six Tavern Drinking Tables with Benches, Ale Barrels & Candles
  const H = HAVENFALL_ATLAS_KEYS.hyptosis;
  for (const tb of GUILD_TAVERN_TABLES) {
    place(tb.x + 0.5, tb.y + 0.2, GUILD_TEX.table, 0.12);
    place(tb.x + 0.5, tb.y - 0.85, GUILD_TEX.bench, 0.04);
    place(tb.x + 0.5, tb.y + 1.1, GUILD_TEX.bench, 0.04);
    if (scene.textures.exists(WAVE4_ASSET_KEYS.w5Candle)) {
      const cImg = scene.add.image((tb.x + 1.0) * TILE_SIZE, (tb.y + 0.35) * TILE_SIZE, WAVE4_ASSET_KEYS.w5Candle).setScale(0.9).setDepth(computeYDepth((tb.y + 0.5) * TILE_SIZE, WORLD_H, 0.2));
      objects.push(cImg);
    }
    const gl = scene.add.image((tb.x + 1.0) * TILE_SIZE, (tb.y + 0.3) * TILE_SIZE, LAMP_GLOW_KEY).setDisplaySize(96, 96).setTint(0xf59e0b).setAlpha(0.24).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 3);
    objects.push(gl);
  }
  if (scene.textures.exists(H)) {
    for (const [bx, by] of [[2.5, 13], [2.5, 17], [29.2, 14], [29.2, 15.2]]) {
      objects.push(scene.add.image(bx * TILE_SIZE, by * TILE_SIZE, H, 'barrel').setOrigin(0.5, 1).setDepth(computeYDepth(by * TILE_SIZE, WORLD_H)));
    }
  }

  // 5. Pillars, Banners, South Double Oak Door & Wall Torch Glows
  place(15.5, GUILD_INTERIOR_ROWS - 0.6, GUILD_TEX.doorDouble, 0.2);
  place(9.5, 2.5, GUILD_TEX.banner, 0.1);
  place(21.5, 2.5, GUILD_TEX.banner, 0.1);
  for (const [cx, cy] of [[13, 10], [18, 10], [13, 16], [18, 16]]) place(cx, cy, GUILD_TEX.pillar, 0.2);
  for (const [tx, ty] of [[4, 2], [11, 2], [20, 2], [27, 2]]) {
    const tGlow = scene.add.image((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, LAMP_GLOW_KEY).setDisplaySize(140, 140).setTint(0xf97316).setAlpha(0.32).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 3);
    objects.push(tGlow);
  }

  // 6. Seated Adventurer NPCs enjoying drinks at the tavern tables
  for (const npc of SEATED_TAVERN_NPCS) {
    if (!scene.textures.exists(npc.texKey)) continue;
    const sp = scene.add
      .sprite((npc.tx + 0.5) * TILE_SIZE, (npc.ty + 0.8) * TILE_SIZE, npc.texKey)
      .setOrigin(0.5, 1)
      .setScale(npc.texKey === HAVENFALL_ATLAS_KEYS.ansimuzNpc ? 1.85 : 1.15)
      .setDepth(computeYDepth((npc.ty + 0.8) * TILE_SIZE, WORLD_H, 0.18));
    if (npc.animKey && scene.anims.exists(npc.animKey)) sp.play(npc.animKey);
    const lbl = scene.add
      .text((npc.tx + 0.5) * TILE_SIZE, (npc.ty - 0.35) * TILE_SIZE, npc.name, {
        fontFamily: UI_FONT, fontSize: '7px', fontStyle: 'bold', color: '#fde68a', stroke: '#050811', strokeThickness: 2,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup - 1);
    objects.push(sp, lbl);
  }

  return { renderTexture: rt, objects };
}

export function spawnGuildHallInteriorInteractables(
  scene: Phaser.Scene,
  onExitToHavenfall: () => void,
): WorldInteractable[] {
  const list: WorldInteractable[] = [
    new GuildStationInteractable(scene, 15.5, 6.2, 'Sân Khấu Treo Thưởng (Thất Chủng)', () => openSevenApexBountyModal(), 96, '#fde047'),
    new GuildStationInteractable(scene, 4.5, 6.2, 'Bảng Nhiệm Vụ Hội Mạo Hiểm', () => openGuildQuestBoardModal(false), 74, '#7dd3fc'),
    new GuildStationInteractable(scene, 26.0, 9.2, 'Lễ Tân Aria — Nhận Nhiệm Vụ Đặc Biệt', (player) => {
      player.healFlat(player.currentMaxHp);
      openGuildQuestBoardModal(true);
    }, 76, '#93c5fd'),
    new WorldPortal(scene, 15.5, GUILD_INTERIOR_ROWS - 2, '← Ra Khỏi Hội Mạo Hiểm Giả', 0xfacc15, onExitToHavenfall, false, true),
  ];
  for (const npc of SEATED_TAVERN_NPCS) {
    list.push(
      new GuildStationInteractable(scene, npc.tx, npc.ty + 0.5, `Trò chuyện: ${npc.name}`, () => {
        EventBus.emit('ui:toast', { message: npc.line, color: '#fde68a' });
      }, 62, '#fde68a'),
    );
  }
  return list;
}
