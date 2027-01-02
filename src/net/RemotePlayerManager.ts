import Phaser from 'phaser';
import { getHeroAnimKey, getHeroSheetKey } from '../assets/Wave4ClassManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { getHeroClass } from '../config/heroClasses';
import type { Player } from '../entities/Player';
import { InventorySystem } from '../items/InventorySystem';
import type { WeaponType } from '../items/ItemTypes';
import { MultiplayerClient } from './MultiplayerClient';
import type { MpChatMessage, PeerState } from './MultiplayerProtocol';

interface RemoteAvatar {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
  hpBg: Phaser.GameObjects.Rectangle;
  hpFill: Phaser.GameObjects.Rectangle;
  bubble?: Phaser.GameObjects.Text;
  bubbleExpireMs: number;
  heroClass: string;
  targetX: number;
  targetY: number;
  lastAnim: string;
}

const VALID_CLASSES = new Set<string>([
  'longsword', 'greatsword', 'katana', 'axe', 'spear', 'dual',
  'hammer', 'scythe', 'rapier', 'bow', 'staff', 'gauntlets',
]);

function safeClass(raw: string): WeaponType {
  return (VALID_CLASSES.has(raw) ? raw : 'longsword') as WeaponType;
}

/**
 * Renders live remote multiplayer peers inside GameScene using Aether Spire's
 * authentic 12-class sprites, smooth position interpolation, nameplates, HP bars,
 * and floating chat bubbles.
 */
export class RemotePlayerManager {
  private readonly avatars = new Map<string, RemoteAvatar>();
  private unsubState?: () => void;
  private unsubChat?: () => void;

  constructor(private readonly scene: Phaser.Scene) {
    this.unsubState = MultiplayerClient.onStateChange(() => this.syncAvatarList());
    this.unsubChat = MultiplayerClient.onChat((msg) => this.handleChatBubble(msg));
    this.syncAvatarList();
  }

  private handleChatBubble(msg: MpChatMessage): void {
    const av = this.avatars.get(msg.peerId);
    if (!av || !this.scene.sys.isActive()) return;
    av.bubble?.destroy();
    const text = msg.text.length > 36 ? `${msg.text.slice(0, 35)}…` : msg.text;
    const bubble = this.scene.add
      .text(0, -68, text, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fef3c7',
        backgroundColor: 'rgba(15, 23, 42, 0.92)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setResolution(2);
    av.container.add(bubble);
    av.bubble = bubble;
    av.bubbleExpireMs = performance.now() + 5000;
  }

  private createAvatar(peer: PeerState): RemoteAvatar {
    const cls = safeClass(peer.heroClass);
    const meta = getHeroClass(cls);
    const sheetKey = getHeroSheetKey(cls);
    const container = this.scene.add.container(peer.x, peer.y).setDepth(DEPTH.entity);

    const shadow = this.scene.add.ellipse(0, 8, 28, 10, 0x050814, 0.38);
    const sprite = this.scene.add.sprite(0, -14, sheetKey).setOrigin(0.5, 0.5);
    const idleKey = getHeroAnimKey(cls, 'idle');
    if (this.scene.anims.exists(idleKey)) sprite.play(idleKey);

    const hpBg = this.scene.add.rectangle(0, -40, 38, 5, 0x0f172a, 0.85).setStrokeStyle(1, 0x475569, 0.9);
    const hpFill = this.scene.add.rectangle(-18, -40, 36, 3, 0x38bdf8, 1).setOrigin(0, 0.5);

    const label = this.scene.add
      .text(0, -46, `Lv.${peer.level} ${peer.displayName}`, {
        fontFamily: 'monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: meta.accentCss || '#e2e8f0',
        backgroundColor: 'rgba(9, 13, 28, 0.8)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setResolution(2);

    container.add([shadow, sprite, hpBg, hpFill, label]);
    return {
      container,
      sprite,
      label,
      hpBg,
      hpFill,
      bubbleExpireMs: 0,
      heroClass: cls,
      targetX: peer.x,
      targetY: peer.y,
      lastAnim: 'idle',
    };
  }

  private syncAvatarList(): void {
    if (!this.scene.sys.isActive()) return;
    const peers = MultiplayerClient.getPeers();
    const activeIds = new Set(peers.map((p) => p.peerId));

    for (const [pid, av] of this.avatars.entries()) {
      if (!activeIds.has(pid)) {
        av.container.destroy(true);
        this.avatars.delete(pid);
      }
    }
    for (const peer of peers) {
      if (!this.avatars.has(peer.peerId)) {
        this.avatars.set(peer.peerId, this.createAvatar(peer));
      }
    }
  }

  update(dt: number, localPlayer: Player, zone: string, floor: number, worldH: number): void {
    if (!MultiplayerClient.isConnected()) return;

    const moving = Math.hypot(localPlayer.body.velocity.x, localPlayer.body.velocity.y) > 8;
    MultiplayerClient.sendState({
      heroClass: InventorySystem.heroClass,
      level: InventorySystem.level,
      x: Math.round(localPlayer.x),
      y: Math.round(localPlayer.y),
      flipX: localPlayer.visual.flipX,
      anim: moving ? 'run' : 'idle',
      zone,
      floor,
      hp: Math.round(localPlayer.currentHp),
      maxHp: Math.max(1, Math.round(localPlayer.currentMaxHp)),
    });

    const lerp = Math.min(1, dt * 12);
    const now = performance.now();
    for (const peer of MultiplayerClient.getPeers()) {
      const av = this.avatars.get(peer.peerId);
      if (!av) continue;
      const sameMap = peer.zone === zone && peer.floor === floor;
      av.container.setVisible(sameMap);
      if (!sameMap) continue;

      av.targetX = peer.x;
      av.targetY = peer.y;
      av.container.x += (av.targetX - av.container.x) * lerp;
      av.container.y += (av.targetY - av.container.y) * lerp;
      av.container.setDepth(computeYDepth(av.container.y, Math.max(128, worldH), 0.1));
      av.sprite.setFlipX(Boolean(peer.flipX));

      const nextCls = safeClass(peer.heroClass);
      const nextAnim = peer.anim === 'run' ? 'run' : 'idle';
      if (av.heroClass !== nextCls) {
        av.heroClass = nextCls;
        const sheetKey = getHeroSheetKey(nextCls);
        if (this.scene.textures.exists(sheetKey)) av.sprite.setTexture(sheetKey);
        av.lastAnim = '';
      }
      if (av.lastAnim !== nextAnim) {
        av.lastAnim = nextAnim;
        const animKey = getHeroAnimKey(nextCls, nextAnim);
        if (this.scene.anims.exists(animKey)) av.sprite.play(animKey, true);
      }

      const ratio = Math.max(0, Math.min(1, peer.hp / Math.max(1, peer.maxHp)));
      av.hpFill.width = Math.round(36 * ratio);
      av.label.setText(`Lv.${peer.level} ${peer.displayName}`);

      if (av.bubble && now > av.bubbleExpireMs) {
        av.bubble.destroy();
        av.bubble = undefined;
      }
    }
  }

  destroy(): void {
    this.unsubState?.();
    this.unsubChat?.();
    for (const av of this.avatars.values()) av.container.destroy(true);
    this.avatars.clear();
  }
}
