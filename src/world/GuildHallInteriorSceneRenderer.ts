import Phaser from 'phaser';
import { SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_COMBAT_KEYS } from '../assets/Wave4CombatManifest';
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
    line: 'Kaelen: "Ta từng thấy đôi mắt lam của Lycaron trong sương mù... Nhanh đến mức chém hụt cả không khí!"',
  },
  {
    tx: 10.5, ty: 11.2, name: 'Học Giả Selene',
    texKey: HAVENFALL_ATLAS_KEYS.lnBarmaid, animKey: 'ln_barmaid_idle',
    line: 'Selene: "Sáu cái tên kia trên sân khấu đều bị xóa khỏi tàng thư sau đêm Havenfall rơi xuống..."',
  },
  {
    tx: 5.5, ty: 15.2, name: 'Lão Garrick',
    texKey: HAVENFALL_ATLAS_KEYS.lnBlacksmith, animKey: 'ln_blacksmith_idle',
    line: 'Garrick: "Cạn ly đi người anh em! Nếu nhận nhiệm vụ của Aria thì nhớ kiểm tra vũ khí trước nhé."',
  },
  {
    tx: 22.5, ty: 12.2, name: 'Lữ Khách Riven',
    texKey: HAVENFALL_ATLAS_KEYS.ansimuzNpc,
    line: 'Riven: "Nghe nói ngoài cổng Tây Havenfall có cả 6 vùng đất bí ẩn — ta vừa uống xong chén này sẽ đi!"',
  },
];

/**
 * Renders the playable Adventurer's Guild Hall interior (32x22) using 100% real pixel-art sprites:
 * - Cainos Stone flagstones & Hyptosis Castle stone walls
 * - Raised 2.5D Grand Bounty Stage with 7 real pixel-art portrait plaques (Lycaron boss sprite + 6 ???)
 * - Real Wave 5 medieval hearth/fireplace, wooden tavern tables, candles, torches & Hyptosis benches/barrels
 */
export function renderGuildHallInterior(scene: Phaser.Scene): {
  renderTexture: Phaser.GameObjects.RenderTexture;
  objects: Phaser.GameObjects.GameObject[];
} {
  ensureLampGlowTexture(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const rt = scene.add.renderTexture(0, 0, WORLD_W, WORLD_H).setOrigin(0, 0).setDepth(DEPTH.floor);

  const stoneKey = SCENIC_ATLAS.cainosStone;
  const wallKey = SCENIC_ATLAS.cainosWall;
  const H = HAVENFALL_ATLAS_KEYS.hyptosis;
  const hasStone = scene.textures.exists(stoneKey);
  const hasWall = scene.textures.exists(wallKey);
  const hasHyp = scene.textures.exists(H);

  rt.beginDraw();
  for (let row = 0; row < GUILD_INTERIOR_ROWS; row += 1) {
    for (let col = 0; col < GUILD_INTERIOR_COLS; col += 1) {
      const px = col * TILE_SIZE;
      const py = row * TILE_SIZE;
      const isBorder = row === 0 || col === 0 || col === GUILD_INTERIOR_COLS - 1 || row === GUILD_INTERIOR_ROWS - 1;
      if (isBorder && hasHyp) {
        rt.batchDrawFrame(H, 'wall_top_dark', px, py);
      } else if ((row === 1 || row === 2) && hasHyp) {
        if (row === 1) rt.batchDrawFrame(H, 'wall_body_strip', px, py);
      } else if (hasStone) {
        const stFrame = `st_${(row * 7 + col * 13) % 8}`;
        rt.batchDrawFrame(stoneKey, stFrame, px, py);
      }
    }
  }
  // Royal crimson stone runner carpets (tinted real Cainos stone tiles)
  if (hasStone) {
    for (let r = 6; r < GUILD_INTERIOR_ROWS - 1; r += 1) {
      rt.batchDrawFrame(stoneKey, 'st_0', 15 * TILE_SIZE, r * TILE_SIZE, 1, 0x991b1b);
      rt.batchDrawFrame(stoneKey, 'st_1', 16 * TILE_SIZE, r * TILE_SIZE, 1, 0x991b1b);
    }
    for (let c = 4; c <= 27; c += 1) {
      rt.batchDrawFrame(stoneKey, 'st_2', c * TILE_SIZE, 9 * TILE_SIZE, 1, 0x991b1b);
    }
    // Raised Grand Bounty Stage stone dais (x=10..21, y=3..5) with crisp stone texture
    for (let r = 3; r <= 5; r += 1) {
      for (let c = 10; c <= 21; c += 1) {
        rt.batchDrawFrame(stoneKey, `st_${(r + c) % 8}`, c * TILE_SIZE, r * TILE_SIZE, 1, r === 4 ? 0xe7d3b0 : 0xcbb692);
      }
    }
  }
  if (hasWall) {
    for (let c = 10; c <= 21; c += 1) {
      rt.batchDrawFrame(wallKey, 'wall_top_edge', c * TILE_SIZE, 3 * TILE_SIZE);
      rt.batchDrawFrame(wallKey, 'wall_top_edge', c * TILE_SIZE, 6 * TILE_SIZE - 10);
    }
  }
  rt.endDraw();
  rt.setTint(0xd8ccb8);

  const addProp = (x: number, y: number, key: string, frame?: string, scale = 1, bias = 0.08): Phaser.GameObjects.Image | null => {
    if (!scene.textures.exists(key)) return null;
    const img = scene.add.image(Math.round(x), Math.round(y), key, frame).setOrigin(0.5, 1).setScale(scale).setDepth(computeYDepth(y, WORLD_H, bias));
    objects.push(img);
    return img;
  };

  // 1. GRAND BOUNTY STAGE (7 real pixel-art portrait plaques + Lycaron boss sprite)
  const stageTitle = scene.add
    .text(16 * TILE_SIZE, 2.55 * TILE_SIZE, '★ SÂN KHẤU TREO THƯỞNG — THẤT CHỦNG ĐẶC BIỆT ★', {
      fontFamily: UI_FONT, fontSize: '10px', fontStyle: 'bold', color: '#fde047',
      stroke: '#090d1a', strokeThickness: 3, backgroundColor: '#1e1635ee', padding: { x: 8, y: 2 },
    })
    .setResolution(2)
    .setOrigin(0.5)
    .setDepth(DEPTH.wall + 4);
  objects.push(stageTitle);

  SEVEN_APEX_BOUNTIES.forEach((b, idx) => {
    const bx = Math.round((10.9 + idx * 1.7) * TILE_SIZE);
    const by = Math.round(4.35 * TILE_SIZE);
    const frameKey = b.known ? WAVE4_ASSET_KEYS.guiPanelGold : WAVE4_ASSET_KEYS.guiPanelCrimson;
    if (scene.textures.exists(frameKey)) {
      const plaque = scene.add.image(bx, by, frameKey).setDisplaySize(48, 56).setDepth(DEPTH.floor + 2.2);
      objects.push(plaque);
    }
    if (b.known && scene.textures.exists(WAVE4_COMBAT_KEYS.bossAlphaWolf)) {
      const wolf = scene.add.image(bx, by - 5, WAVE4_COMBAT_KEYS.bossAlphaWolf).setDisplaySize(32, 32).setDepth(DEPTH.floor + 2.3);
      objects.push(wolf);
    } else {
      const q = scene.add.text(bx, by - 6, '?', {
        fontFamily: UI_FONT, fontSize: '16px', fontStyle: 'bold', color: '#fde68a', stroke: '#090d1a', strokeThickness: 2,
      }).setResolution(2).setOrigin(0.5).setDepth(DEPTH.floor + 2.3);
      objects.push(q);
    }
    const nameLbl = scene.add.text(bx, by + 18, b.name, {
      fontFamily: UI_FONT, fontSize: '6px', fontStyle: 'bold', color: b.known ? '#7dd3fc' : '#fde68a', stroke: '#050811', strokeThickness: 2,
    }).setResolution(2).setOrigin(0.5).setDepth(DEPTH.floor + 2.4);
    objects.push(nameLbl);
  });
  objects.push(
    scene.add.image(16 * TILE_SIZE, 4.4 * TILE_SIZE, LAMP_GLOW_KEY).setDisplaySize(420, 160).setTint(0xfbbf24).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 3),
  );

  // 2. West Quest Board (real gilded UI panel sprite + banners + hearth fireplace)
  if (scene.textures.exists(WAVE4_ASSET_KEYS.guiPanelGold)) {
    const board = scene.add.image(4.5 * TILE_SIZE, 4.8 * TILE_SIZE, WAVE4_ASSET_KEYS.guiPanelGold).setDisplaySize(90, 56).setDepth(computeYDepth(5.4 * TILE_SIZE, WORLD_H, 0.1));
    const boardLbl = scene.add.text(4.5 * TILE_SIZE, 4.75 * TILE_SIZE, 'BẢNG\nNHIỆM VỤ', {
      fontFamily: UI_FONT, fontSize: '7px', fontStyle: 'bold', color: '#fef08a', align: 'center', stroke: '#090d1a', strokeThickness: 2,
    }).setResolution(2).setOrigin(0.5).setDepth(computeYDepth(5.5 * TILE_SIZE, WORLD_H, 0.12));
    objects.push(board, boardLbl);
  }
  addProp(7.6 * TILE_SIZE, 3.6 * TILE_SIZE, WAVE4_ASSET_KEYS.w5Furnace1, undefined, 1.35, 0.06);
  addProp(7.6 * TILE_SIZE, 3.9 * TILE_SIZE, WAVE4_ASSET_KEYS.w5Bonfire1, undefined, 0.85, 0.1);
  if (hasHyp) {
    addProp(2.2 * TILE_SIZE, 3.8 * TILE_SIZE, H, 'crate_stack', 0.9, 0.06);
    addProp(29.0 * TILE_SIZE, 3.8 * TILE_SIZE, H, 'crate_2stack', 0.95, 0.06);
    addProp(9.5 * TILE_SIZE, 3.4 * TILE_SIZE, H, 'banner_red', 1.1, 0.06);
    addProp(22.5 * TILE_SIZE, 3.4 * TILE_SIZE, H, 'banner_red', 1.1, 0.06);
    addProp(2.8 * TILE_SIZE, 5.2 * TILE_SIZE, H, 'banner_blue', 1.0, 0.08);
    addProp(6.2 * TILE_SIZE, 5.2 * TILE_SIZE, H, 'banner_blue', 1.0, 0.08);
  }

  // 3. East Reception Counter (waist-high oak guild counters + candle + Lễ Tân Hội Aria clearly visible behind)
  const A = HAVENFALL_ATLAS_KEYS.ansimuz;
  const hasAnsimuz = scene.textures.exists(A);
  if (hasHyp) {
    addProp(25.3 * TILE_SIZE, 8.5 * TILE_SIZE, H, 'bench', 1.0, 0.14);
    addProp(27.5 * TILE_SIZE, 8.5 * TILE_SIZE, H, 'bench', 1.0, 0.14);
    addProp(29.2 * TILE_SIZE, 8.5 * TILE_SIZE, H, 'gold_bin', 1.0, 0.1);
  }
  addProp(25.3 * TILE_SIZE, 7.95 * TILE_SIZE, WAVE4_ASSET_KEYS.w5Candle, undefined, 0.9, 0.2);
  addProp(27.5 * TILE_SIZE, 7.95 * TILE_SIZE, WAVE4_ASSET_KEYS.w5Candle, undefined, 0.9, 0.2);
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.lnPriestess)) {
    const aria = scene.add.sprite(26.4 * TILE_SIZE, 7.75 * TILE_SIZE, HAVENFALL_ATLAS_KEYS.lnPriestess).setOrigin(0.5, 1).setScale(1.22).setDepth(computeYDepth(7.75 * TILE_SIZE, WORLD_H, 0.05));
    if (scene.anims.exists('ln_priestess_idle')) aria.play('ln_priestess_idle');
    const ariaLbl = scene.add.text(26.4 * TILE_SIZE, 6.2 * TILE_SIZE, 'Lễ Tân Hội Aria', { fontFamily: UI_FONT, fontSize: '8px', fontStyle: 'bold', color: '#93c5fd', stroke: '#050811', strokeThickness: 2 }).setResolution(2).setOrigin(0.5).setDepth(DEPTH.popup - 1);
    objects.push(aria, ariaLbl);
  }

  // 4. Six Tavern Drinking Tables (low-profile wooden tables + candles + ale barrels so seated NPCs remain 100% visible)
  for (const tb of GUILD_TAVERN_TABLES) {
    const cx = (tb.x + 1.0) * TILE_SIZE;
    const cy = (tb.y + 0.95) * TILE_SIZE;
    if (hasHyp) {
      const tbl = addProp(cx, cy, H, 'bench', 1.05, 0.12);
      tbl?.setTint(0xe8c39e);
    }
    if (hasAnsimuz) {
      addProp(cx - 26, cy - 4, A, 'wood_barrel', 1.45, 0.14);
    }
    addProp(cx + 4, (tb.y + 0.45) * TILE_SIZE, WAVE4_ASSET_KEYS.w5Candle, undefined, 0.9, 0.22);
    objects.push(
      scene.add.image(cx, (tb.y + 0.4) * TILE_SIZE, LAMP_GLOW_KEY).setDisplaySize(96, 96).setTint(0xf59e0b).setAlpha(0.24).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 3),
    );
  }
  if (hasAnsimuz) {
    for (const [bx, by] of [[2.5, 13], [2.5, 17], [29.2, 14], [29.2, 15.2]]) {
      addProp(bx * TILE_SIZE, by * TILE_SIZE, A, 'wood_barrel', 1.85, 0.1);
    }
  }
  if (hasHyp) {
    addProp(2.5 * TILE_SIZE, 14.3 * TILE_SIZE, H, 'apple_bin', 1.0, 0.1);
    addProp(29.2 * TILE_SIZE, 16.5 * TILE_SIZE, H, 'crate_single', 1.0, 0.1);
  }

  // 5. Grand Hall Pillars (real Hyptosis statues), Torches & South Exit Archway
  if (hasHyp) {
    addProp(16.0 * TILE_SIZE, (GUILD_INTERIOR_ROWS - 0.1) * TILE_SIZE, H, 'gate_arch', 0.95, 0.2);
    for (const [cx, cy] of [[13.5, 10.9], [18.5, 10.9], [13.5, 16.9], [18.5, 16.9]]) {
      addProp(cx * TILE_SIZE, cy * TILE_SIZE, H, 'statue', 0.95, 0.2);
    }
  }
  for (const [tx, ty] of [[4, 2.8], [10.2, 3.0], [21.8, 3.0], [27.5, 2.8]]) {
    addProp(tx * TILE_SIZE, ty * TILE_SIZE, WAVE4_ASSET_KEYS.w5Torch, undefined, 1.15, 0.15);
    objects.push(
      scene.add.image(tx * TILE_SIZE, (ty - 0.4) * TILE_SIZE, LAMP_GLOW_KEY).setDisplaySize(140, 140).setTint(0xf97316).setAlpha(0.32).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 3),
    );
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
