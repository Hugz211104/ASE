import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ART } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import { AudioManager } from '../audio/AudioManager';
import { EventBus } from '../core/EventBus';
import type { WorldInteractable } from '../entities/NpcEntity';
import type { Player } from '../entities/Player';
import { InventorySystem } from '../items/InventorySystem';
import { UI_FONT } from '../ui/UiHelpers';
import { ensureLampGlowTexture, LAMP_GLOW_KEY } from './HavenfallRenderer';
import { SCENIC_GRID_ROWS, type ScenicRegionKey } from './ScenicTilemapLayout';

const WORLD_H = SCENIC_GRID_ROWS * TILE_SIZE;

interface ScenicNpcSpec {
  readonly tx: number;
  readonly ty: number;
  readonly name: string;
  readonly role: string;
  readonly texKey: string;
  readonly animKey?: string;
  readonly tintColor: string;
  readonly greetMsg: string;
  readonly hintMsg: string;
}

interface ScenicPuzzleSpec {
  readonly nodeLabel: string;
  readonly nodeTexKey: string;
  readonly nodeFrame?: string;
  readonly glowTint: number;
  readonly nodes: ReadonlyArray<readonly [number, number]>;
  readonly chestTx: number;
  readonly chestTy: number;
  readonly chestTitle: string;
  readonly goldReward: number;
  readonly unlockMsg: string;
}

interface ScenicWildlifeSpec {
  readonly texKey: string;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly scale: number;
  readonly duration: number;
}

interface ScenicLivingSpec {
  readonly npc: ScenicNpcSpec;
  readonly puzzle: ScenicPuzzleSpec;
  readonly wildlife: readonly ScenicWildlifeSpec[];
}

const LIVING_SPECS: Readonly<Record<ScenicRegionKey, ScenicLivingSpec>> = {
  sakura_valley: {
    npc: {
      tx: 34, ty: 10,
      name: 'Trà Sư Hanami',
      role: 'Chủ Trà Quán',
      texKey: HAVENFALL_ATLAS_KEYS.lnPriestess,
      animKey: 'ln_priestess_idle',
      tintColor: '#f9a8d4',
      greetMsg: '🌸 Trà Sư Hanami mời bạn chén trà Anh Đào — Hồi đầy HP & Nội lực!',
      hintMsg: '💡 Gợi ý: Hãy thắp sáng 3 Đèn Lồng Cổ ở Đền Tây Bắc, Trà Quán và Làng Trà Đông Bắc để mở Rương!',
    },
    puzzle: {
      nodeLabel: 'Thắp Đèn Lồng Cổ',
      nodeTexKey: SCENIC_ART.lantern,
      glowTint: 0xfb923c,
      nodes: [[11, 9], [31, 9], [52, 10]],
      chestTx: 11, chestTy: 7,
      chestTitle: 'Rương Kho Báu Anh Đào',
      goldReward: 250,
      unlockMsg: '✨ Cả 3 Đèn Lồng Cổ đã tỏa sáng! Rương Kho Báu tại Đền Tây Bắc đã mở khóa!',
    },
    wildlife: [
      { texKey: HAVENFALL_ATLAS_KEYS.deer, x: 420, y: 1020, dx: 95, scale: 0.72, duration: 5200 },
      { texKey: HAVENFALL_ATLAS_KEYS.fox, x: 1460, y: 1040, dx: -85, scale: 0.62, duration: 4400 },
    ],
  },
  frostveil_highlands: {
    npc: {
      tx: 19, ty: 13,
      name: 'Thợ Săn Tuyết Bjorn',
      role: 'Người Gác Lò Sưởi',
      texKey: HAVENFALL_ATLAS_KEYS.lnCaptain,
      animKey: 'ln_captain_idle',
      tintColor: '#7dd3fc',
      greetMsg: '🔥 Bjorn chia sẻ hơi ấm lửa trại — Hồi đầy HP giữa cao nguyên băng!',
      hintMsg: '💡 Gợi ý: Kích hoạt 3 Trụ Băng Tinh ở Cabin, Tháp Canh Đông Bắc và Bờ Hồ Nam để mở Rương!',
    },
    puzzle: {
      nodeLabel: 'Kích Hoạt Trụ Băng Tinh',
      nodeTexKey: WAVE4_ASSET_KEYS.aetherCrystal,
      glowTint: 0x38bdf8,
      nodes: [[12, 13], [46, 13], [32, 35]],
      chestTx: 49, chestTy: 13,
      chestTitle: 'Rương Cổ Vật Băng Giá',
      goldReward: 300,
      unlockMsg: '❄️ 3 Trụ Băng Tinh đồng vang! Rương Cổ Vật cạnh Tháp Canh Đông Bắc đã mở khóa!',
    },
    wildlife: [
      { texKey: HAVENFALL_ATLAS_KEYS.fox, x: 340, y: 780, dx: 90, scale: 0.64, duration: 4200 },
      { texKey: HAVENFALL_ATLAS_KEYS.deer, x: 1740, y: 760, dx: -95, scale: 0.72, duration: 5400 },
    ],
  },
  goldenwind_plains: {
    npc: {
      tx: 44, ty: 12,
      name: 'Bác Nông Dân Miller',
      role: 'Trưởng Trại Mùa Thu',
      texKey: HAVENFALL_ATLAS_KEYS.lnBlacksmith,
      animKey: 'ln_blacksmith_idle',
      tintColor: '#fde047',
      greetMsg: '🌾 Bác Miller tặng Bánh Mì Lúa Mì nóng hổi — Hồi đầy HP & Nội lực!',
      hintMsg: '💡 Gợi ý: Rung 3 Cổ Biểu Mùa Gặt tại Đồi Cối Xay, Nông Trại và Đồi Tượng Tây Nam để mở Rương!',
    },
    puzzle: {
      nodeLabel: 'Kích Hoạt Cổ Biểu Mùa Gặt',
      nodeTexKey: DEEPWOOD_ATLAS_KEYS.cainosProps,
      nodeFrame: 'rune_stone',
      glowTint: 0xfacc15,
      nodes: [[13, 11], [48, 11], [12, 32]],
      chestTx: 12, chestTy: 30,
      chestTitle: 'Rương Mùa Gặt Vàng',
      goldReward: 320,
      unlockMsg: '🌻 Gió mùa thu nổi lên! Rương Mùa Gặt Vàng trên Đồi Tượng Tây Nam đã mở khóa!',
    },
    wildlife: [
      { texKey: HAVENFALL_ATLAS_KEYS.chicken, x: 1380, y: 390, dx: 55, scale: 0.9, duration: 3100 },
      { texKey: HAVENFALL_ATLAS_KEYS.chicken, x: 1520, y: 405, dx: -48, scale: 0.9, duration: 3400 },
      { texKey: HAVENFALL_ATLAS_KEYS.deer, x: 1680, y: 1080, dx: -90, scale: 0.72, duration: 5100 },
    ],
  },
  luminara_grove: {
    npc: {
      tx: 34, ty: 22,
      name: 'Hiền Giả Lyra',
      role: 'Người Giữ Linh Mộc',
      texKey: HAVENFALL_ATLAS_KEYS.lnBarmaid,
      animKey: 'ln_barmaid_idle',
      tintColor: '#5eead4',
      greetMsg: '🌿 Hiền Giả Lyra truyền hơi thở Linh Mộc — Hồi đầy sinh lực!',
      hintMsg: '💡 Gợi ý: Thức tỉnh 3 Trụ Tinh Thể Rừng ở Phế Tích Tây Bắc, Giếng Cổ Đông Bắc và Đảo Trung Tâm!',
    },
    puzzle: {
      nodeLabel: 'Thức Tỉnh Tinh Thể Rừng',
      nodeTexKey: WAVE4_ASSET_KEYS.aetherCrystal,
      glowTint: 0x2dd4bf,
      nodes: [[11, 8], [52, 8], [32, 10]],
      chestTx: 32, chestTy: 24,
      chestTitle: 'Rương Linh Mộc Cổ Đại',
      goldReward: 380,
      unlockMsg: '✨ Rừng Linh Mộc bừng sáng! Rương Kho Báu dưới tán Cổ Thụ đã mở khóa!',
    },
    wildlife: [
      { texKey: HAVENFALL_ATLAS_KEYS.deer, x: 380, y: 780, dx: 85, scale: 0.72, duration: 5200 },
      { texKey: HAVENFALL_ATLAS_KEYS.fox, x: 1640, y: 800, dx: -80, scale: 0.62, duration: 4500 },
    ],
  },
  aetherfall: {
    npc: {
      tx: 35, ty: 20,
      name: 'Người Gác Caelum',
      role: 'Kỵ Sĩ Đảo Trời',
      texKey: HAVENFALL_ATLAS_KEYS.ansimuzNpc,
      tintColor: '#38bdf8',
      greetMsg: '☁️ Caelum ban Phước Lành Mây Trời — Hồi đầy HP & Nội lực!',
      hintMsg: '💡 Gợi ý: Khai mở 3 Ấn Ký Thiên Thanh trên Đảo Tây, Quảng Trường Trung Tâm và Đảo Đông!',
    },
    puzzle: {
      nodeLabel: 'Khai Mở Ấn Ký Thiên Thanh',
      nodeTexKey: DEEPWOOD_ATLAS_KEYS.cainosProps,
      nodeFrame: 'rune_pillar_tall',
      glowTint: 0x38bdf8,
      nodes: [[9, 20], [32, 16], [54, 20]],
      chestTx: 32, chestTy: 22,
      chestTitle: 'Rương Thánh Điện Mây Trời',
      goldReward: 450,
      unlockMsg: '🌟 Ấn Ký Thiên Thanh hội tụ! Rương Thánh Điện tại Đài Phun Nước đã mở khóa!',
    },
    wildlife: [
      { texKey: HAVENFALL_ATLAS_KEYS.deer, x: 640, y: 630, dx: 65, scale: 0.68, duration: 5000 },
    ],
  },
};

function createHintText(scene: Phaser.Scene, x: number, y: number, color = '#f8fafc'): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, '', {
      fontFamily: UI_FONT,
      fontSize: '9px',
      fontStyle: 'bold',
      color,
      stroke: '#050811',
      strokeThickness: 2,
      backgroundColor: '#0b1224e6',
      padding: { x: 5, y: 2 },
    })
    .setResolution(2)
    .setOrigin(0.5)
    .setDepth(DEPTH.popup)
    .setVisible(false);
}

class ScenicNpcActor implements WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius = 58;
  readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly prompt: Phaser.GameObjects.Text;
  private talkedCount = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly spec: ScenicNpcSpec) {
    this.x = (spec.tx + 0.5) * TILE_SIZE;
    this.y = (spec.ty + 0.5) * TILE_SIZE;
    const shadow = scene.add.ellipse(this.x, this.y + 8, 22, 8, 0x050811, 0.42).setDepth(DEPTH.floor + 2);
    const sp = scene.add
      .sprite(this.x, this.y + 8, spec.texKey)
      .setOrigin(0.5, 1)
      .setScale(spec.texKey === HAVENFALL_ATLAS_KEYS.ansimuzNpc ? 1.85 : 1.18)
      .setDepth(computeYDepth(this.y + 8, WORLD_H, 0.2));
    if (spec.animKey && scene.anims.exists(spec.animKey)) sp.play(spec.animKey);
    const badge = scene.add
      .text(this.x, this.y - 30, spec.name, {
        fontFamily: UI_FONT, fontSize: '8px', fontStyle: 'bold', color: spec.tintColor,
        stroke: '#050811', strokeThickness: 2, backgroundColor: '#090d1acc', padding: { x: 4, y: 1 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup - 1);
    this.prompt = createHintText(scene, this.x, this.y - 44, '#fef08a');
    this.prompt.setText(`[F] Trò chuyện: ${spec.name}`);
    this.objects.push(shadow, sp, badge, this.prompt);
  }

  update(_deltaMs: number, player: Player): void {
    const near = !player.isDead && Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near);
  }

  tryInteract(player: Player): boolean {
    if (player.isDead || Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    AudioManager.playUiClick();
    player.healFlat(player.currentMaxHp);
    player.refillGuardFull();
    const msg = this.talkedCount % 2 === 0 ? this.spec.greetMsg : this.spec.hintMsg;
    this.talkedCount += 1;
    EventBus.emit('ui:toast', { message: msg, color: this.spec.tintColor });
    this.scene.cameras.main.flash(120, 255, 248, 220, false);
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
    return Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius
      ? `Trò chuyện: ${this.spec.name}`
      : null;
  }

  destroy(): void {
    for (const o of this.objects) o.destroy();
  }
}

interface PuzzleState {
  litCount: number;
  readonly total: number;
  onUnlocked: () => void;
}

class ScenicPuzzleNode implements WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius = 56;
  readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly glow: Phaser.GameObjects.Image;
  private readonly prompt: Phaser.GameObjects.Text;
  private activated = false;

  constructor(
    private readonly scene: Phaser.Scene,
    tx: number,
    ty: number,
    private readonly spec: ScenicPuzzleSpec,
    private readonly state: PuzzleState,
  ) {
    this.x = (tx + 0.5) * TILE_SIZE;
    this.y = (ty + 0.5) * TILE_SIZE;
    ensureLampGlowTexture(scene);
    this.glow = scene.add
      .image(this.x, this.y - 10, LAMP_GLOW_KEY)
      .setDisplaySize(64, 64)
      .setTint(spec.glowTint)
      .setAlpha(0.28)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 1);
    scene.tweens.add({ targets: this.glow, alpha: { from: 0.2, to: 0.48 }, duration: 1300, yoyo: true, repeat: -1 });
    const img = scene.add
      .image(this.x, this.y + 10, spec.nodeTexKey, spec.nodeFrame)
      .setOrigin(0.5, 1)
      .setScale(0.95)
      .setDepth(computeYDepth(this.y + 10, WORLD_H, 0.22));
    this.prompt = createHintText(scene, this.x, this.y - 34, '#7dd3fc');
    this.objects.push(this.glow, img, this.prompt);
  }

  update(_deltaMs: number, player: Player): void {
    const near = !this.activated && !player.isDead && Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near);
    if (near) this.prompt.setText(`[F] ${this.spec.nodeLabel} (${this.state.litCount}/${this.state.total})`);
  }

  tryInteract(player: Player): boolean {
    if (this.activated || player.isDead || Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    this.activated = true;
    this.state.litCount += 1;
    this.prompt.setVisible(false);
    AudioManager.playUiClick();
    this.glow.setDisplaySize(128, 128).setAlpha(0.85);
    if (this.state.litCount >= this.state.total) {
      this.state.onUnlocked();
      EventBus.emit('ui:toast', { message: this.spec.unlockMsg, color: '#facc15' });
    } else {
      EventBus.emit('ui:toast', {
        message: `✨ Đã giải ${this.state.litCount}/${this.state.total} điểm bí ẩn — tiếp tục khám phá bản đồ!`,
        color: '#7dd3fc',
      });
    }
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (this.activated || player.isDead) return null;
    return Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius
      ? `${this.spec.nodeLabel} (${this.state.litCount}/${this.state.total})`
      : null;
  }

  destroy(): void {
    for (const o of this.objects) {
      this.scene.tweens.killTweensOf(o);
      o.destroy();
    }
  }
}

class ScenicPuzzleChest implements WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius = 56;
  readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly prompt: Phaser.GameObjects.Text;
  private unlocked = false;
  private opened = false;

  constructor(private readonly scene: Phaser.Scene, private readonly spec: ScenicPuzzleSpec, private readonly state: PuzzleState) {
    this.x = (spec.chestTx + 0.5) * TILE_SIZE;
    this.y = (spec.chestTy + 0.5) * TILE_SIZE;
    ensureLampGlowTexture(scene);
    this.glow = scene.add
      .image(this.x, this.y, LAMP_GLOW_KEY)
      .setDisplaySize(96, 96)
      .setTint(0xfacc15)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 1);
    this.sprite = scene.add
      .image(this.x, this.y + 8, TEXTURE_KEYS.chest)
      .setOrigin(0.5, 1)
      .setScale(1.25)
      .setTint(0x94a3b8)
      .setDepth(computeYDepth(this.y + 8, WORLD_H, 0.24));
    this.prompt = createHintText(scene, this.x, this.y - 30, '#facc15');
    this.objects.push(this.glow, this.sprite, this.prompt);
  }

  unlock(): void {
    this.unlocked = true;
    this.sprite.clearTint();
    this.glow.setAlpha(0.75);
    this.scene.tweens.add({ targets: this.glow, scale: { from: 0.9, to: 1.25 }, duration: 900, yoyo: true, repeat: -1 });
  }

  update(_deltaMs: number, player: Player): void {
    const near = !this.opened && !player.isDead && Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near);
    if (near) {
      this.prompt.setText(
        this.unlocked
          ? `[F] Mở ${this.spec.chestTitle}`
          : `🔒 ${this.spec.chestTitle} (${this.state.litCount}/${this.state.total})`,
      );
    }
  }

  tryInteract(player: Player): boolean {
    if (this.opened || player.isDead || Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    if (!this.unlocked) {
      EventBus.emit('ui:toast', {
        message: `🔒 Cần kích hoạt đủ ${this.state.total} điểm giải đố trên bản đồ (${this.state.litCount}/${this.state.total})!`,
        color: '#fbbf24',
      });
      return true;
    }
    this.opened = true;
    this.prompt.setVisible(false);
    this.glow.setAlpha(0.18);
    this.sprite.setTexture(TEXTURE_KEYS.chestOpen);
    AudioManager.playUiClick();
    InventorySystem.addXp(this.spec.goldReward);
    player.healFlat(player.currentMaxHp);
    EventBus.emit('ui:toast', {
      message: `🎁 Mở ${this.spec.chestTitle}! Nhận +${this.spec.goldReward} EXP & Hồi đầy sinh lực!`,
      color: '#fde047',
    });
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (this.opened || player.isDead) return null;
    if (Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return null;
    return this.unlocked ? `Mở ${this.spec.chestTitle}` : `Rương khóa (${this.state.litCount}/${this.state.total})`;
  }

  destroy(): void {
    for (const o of this.objects) {
      this.scene.tweens.killTweensOf(o);
      o.destroy();
    }
  }
}

class ScenicAmbientWildlife implements WorldInteractable {
  readonly x = 0;
  readonly y = 0;
  readonly radius = 0;
  readonly objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private readonly scene: Phaser.Scene, list: readonly ScenicWildlifeSpec[]) {
    for (const w of list) {
      if (!scene.textures.exists(w.texKey)) continue;
      const sp = scene.add
        .sprite(w.x, w.y, w.texKey, 0)
        .setOrigin(0.5, 1)
        .setScale(w.scale)
        .setFlipX(w.dx < 0)
        .setDepth(computeYDepth(w.y, WORLD_H, 0.15));
      scene.tweens.add({
        targets: sp,
        x: w.x + w.dx,
        duration: w.duration,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
        onYoyo: () => sp.setFlipX(!sp.flipX),
        onRepeat: () => sp.setFlipX(!sp.flipX),
      });
      this.objects.push(sp);
    }
  }

  update(): void { /* handled by Phaser tweens */ }
  tryInteract(): boolean { return false; }
  destroy(): void {
    for (const o of this.objects) {
      this.scene.tweens.killTweensOf(o);
      o.destroy();
    }
  }
}

export function spawnScenicLivingContent(scene: Phaser.Scene, regionId: ScenicRegionKey): WorldInteractable[] {
  const spec = LIVING_SPECS[regionId];
  const state: PuzzleState = {
    litCount: 0,
    total: spec.puzzle.nodes.length,
    onUnlocked: () => chest.unlock(),
  };
  const chest = new ScenicPuzzleChest(scene, spec.puzzle, state);
  const nodes = spec.puzzle.nodes.map(([tx, ty]) => new ScenicPuzzleNode(scene, tx, ty, spec.puzzle, state));
  return [
    new ScenicNpcActor(scene, spec.npc),
    ...nodes,
    chest,
    new ScenicAmbientWildlife(scene, spec.wildlife),
  ];
}
