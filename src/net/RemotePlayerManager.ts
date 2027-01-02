import Phaser from 'phaser';
import { getHeroAnimKey, getHeroSheetKey } from '../assets/Wave4ClassManifest';
import { computeYDepth, DEPTH, TEXTURE_KEYS } from '../config/constants';
import { getHeroClass } from '../config/heroClasses';
import type { Player } from '../entities/Player';
import { InventorySystem } from '../items/InventorySystem';
import type { WeaponType } from '../items/ItemTypes';
import { WorldManager } from '../world/WorldManager';
import { MultiplayerClient } from './MultiplayerClient';
import { isSameMultiplayerMap, type MpChatMessage, type PeerState } from './MultiplayerProtocol';
import { PartySystem } from './PartySystem';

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
  lastFlipX: boolean;
  lastLabelText: string;
  lastHpWidth: number;
  lastInParty: boolean | null;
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
  private unsubClock?: () => void;
  private unsubPeerJoin?: () => void;
  private unsubMinuteTick?: () => void;
  private lastSyncedMinutes = WorldManager.clock.getCurrentTime().totalGameMinutes;
  private lastClockBroadcastMs = 0;
  private pendingClockPush = true;
  private applyingRemoteClock = false;

  constructor(private readonly scene: Phaser.Scene) {
    this.unsubState = MultiplayerClient.onStateChange(() => this.syncAvatarList());
    this.unsubChat = MultiplayerClient.onChat((msg) => this.handleChatBubble(msg));
    this.unsubPeerJoin = MultiplayerClient.onPeerJoined(() => {
      this.pendingClockPush = true;
    });
    this.unsubClock = MultiplayerClient.onClockSync((msg) => {
      const localMin = WorldManager.clock.getCurrentTime().totalGameMinutes;
      if (!msg.force && Math.abs(localMin - msg.totalGameMinutes) < 1) return;
      this.applyingRemoteClock = true;
      WorldManager.clock.syncTotalMinutes(msg.totalGameMinutes);
      this.lastSyncedMinutes = WorldManager.clock.getCurrentTime().totalGameMinutes;
      this.applyingRemoteClock = false;
    });
    this.unsubMinuteTick = WorldManager.clock.onMinuteTick((view) => {
      if (!this.applyingRemoteClock && MultiplayerClient.isConnected()) {
        if (Math.abs(view.totalGameMinutes - this.lastSyncedMinutes) >= 2) {
          MultiplayerClient.sendClock(view.totalGameMinutes, true);
          this.lastClockBroadcastMs = performance.now();
        }
      }
      this.lastSyncedMinutes = view.totalGameMinutes;
    });
    this.syncAvatarList();
  }

  private handleChatBubble(msg: MpChatMessage): void {
    const av = this.avatars.get(msg.peerId);
    if (!av || !this.scene.sys.isActive()) return;
    av.bubble?.destroy();
    const text = msg.text.length > 36 ? `${msg.text.slice(0, 35)}…` : msg.text;
    const bubble = this.scene.add
      .text(0, -48, text, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        color: '#fef3c7',
        backgroundColor: 'rgba(15, 23, 42, 0.92)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1);
    av.container.add(bubble);
    av.bubble = bubble;
    av.bubbleExpireMs = performance.now() + 5000;
  }

  private createAvatar(peer: PeerState): RemoteAvatar {
    const cls = safeClass(peer.heroClass);
    const meta = getHeroClass(cls);
    const sheetKey = getHeroSheetKey(cls);
    const heroTex = this.scene.textures.exists(sheetKey)
      ? sheetKey
      : (this.scene.textures.exists(meta.spriteKey) ? meta.spriteKey : TEXTURE_KEYS.player);
    const container = this.scene.add.container(peer.x, peer.y).setDepth(DEPTH.entity);

    const shadow = this.scene.add.ellipse(0, 14, 28, 10, 0x050814, 0.38);
    const sprite = this.scene.add.sprite(0, 0, heroTex).setOrigin(0.5, 0.5).setScale(1);
    const idleKey = getHeroAnimKey(cls, 'idle');
    if (this.scene.anims.exists(idleKey)) sprite.play(idleKey);

    const hpBg = this.scene.add.rectangle(0, -24, 34, 4, 0x0f172a, 0.85).setStrokeStyle(1, 0x475569, 0.9);
    const hpFill = this.scene.add.rectangle(-16, -24, 32, 2, 0x38bdf8, 1).setOrigin(0, 0.5);

    const label = this.scene.add
      .text(0, -29, `Lv.${peer.level} ${peer.displayName}`, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: meta.accentCss || '#e2e8f0',
        backgroundColor: 'rgba(9, 13, 28, 0.82)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1);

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
      lastFlipX: false,
      lastLabelText: `Lv.${peer.level} ${peer.displayName}`,
      lastHpWidth: 32,
      lastInParty: null,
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
    if (MultiplayerClient.isClockLeader() && (this.pendingClockPush || now - this.lastClockBroadcastMs >= 4000)) {
      this.pendingClockPush = false;
      this.lastClockBroadcastMs = now;
      MultiplayerClient.sendClock(WorldManager.clock.getCurrentTime().totalGameMinutes, false);
    }

    for (const peer of MultiplayerClient.getPeers()) {
      let av = this.avatars.get(peer.peerId);
      if (!av) {
        av = this.createAvatar(peer);
        this.avatars.set(peer.peerId, av);
      }
      const sameMap = isSameMultiplayerMap(peer.zone, peer.floor, zone, floor);
      const wasHidden = !av.container.visible;
      av.container.setVisible(sameMap);
      if (!sameMap) continue;

      av.targetX = peer.x;
      av.targetY = peer.y;
      const dist = Math.hypot(av.targetX - av.container.x, av.targetY - av.container.y);
      if (wasHidden || dist > 220) {
        av.container.setPosition(av.targetX, av.targetY);
      } else {
        av.container.x += (av.targetX - av.container.x) * lerp;
        av.container.y += (av.targetY - av.container.y) * lerp;
      }
      av.container.setDepth(computeYDepth(av.container.y, Math.max(128, worldH), 0.1));
      const flip = Boolean(peer.flipX);
      if (av.lastFlipX !== flip) { av.lastFlipX = flip; av.sprite.setFlipX(flip); }

      const nextCls = safeClass(peer.heroClass);
      const nextAnim = peer.anim === 'run' ? 'run' : 'idle';
      if (av.heroClass !== nextCls) {
        av.heroClass = nextCls;
        const meta = getHeroClass(nextCls);
        const sheetKey = getHeroSheetKey(nextCls);
        const heroTex = this.scene.textures.exists(sheetKey)
          ? sheetKey
          : (this.scene.textures.exists(meta.spriteKey) ? meta.spriteKey : TEXTURE_KEYS.player);
        av.sprite.setTexture(heroTex);
        av.lastAnim = '';
      }
      if (av.lastAnim !== nextAnim) {
        av.lastAnim = nextAnim;
        const animKey = getHeroAnimKey(nextCls, nextAnim);
        if (this.scene.anims.exists(animKey)) av.sprite.play(animKey, true);
      }

      const ratio = Math.max(0, Math.min(1, peer.hp / Math.max(1, peer.maxHp)));
      const inParty = PartySystem.isPartyMember(peer.peerId);
      const isPartyLeader = inParty && PartySystem.getLeaderPeerId() === peer.peerId;
      const hpW = Math.round(32 * ratio);
      if (av.lastHpWidth !== hpW) { av.lastHpWidth = hpW; av.hpFill.width = hpW; }
      if (av.lastInParty !== inParty) { av.lastInParty = inParty; av.hpFill.setFillStyle(inParty ? 0x4ade80 : 0x38bdf8, 1); }
      const prefix = isPartyLeader ? '👑 ' : inParty ? '★ ' : '';
      const nextLabel = `${prefix}Lv.${peer.level} ${peer.displayName}`;
      if (av.lastLabelText !== nextLabel) { av.lastLabelText = nextLabel; av.label.setText(nextLabel); }

      if (av.bubble && now > av.bubbleExpireMs) {
        av.bubble.destroy();
        av.bubble = undefined;
      }
    }
  }

  destroy(): void {
    this.unsubState?.();
    this.unsubChat?.();
    this.unsubClock?.();
    this.unsubPeerJoin?.();
    this.unsubMinuteTick?.();
    for (const av of this.avatars.values()) av.container.destroy(true);
    this.avatars.clear();
  }
}
