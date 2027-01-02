import {
  isSameMultiplayerMap,
  type MpPartyMessage,
  type MpXpShareMessage,
  type MpXpSourceKind,
  type PeerState,
} from './MultiplayerProtocol';

export const MAX_PARTY_SIZE = 4;
const MAX_PROCESSED_XP_EVENTS = 120;

export interface PartyInvite {
  partyId: string;
  fromPeerId: string;
  fromName: string;
  receivedAtMs: number;
}

export interface PartyNotice {
  message: string;
  color: string;
}

export interface PartyTransportAdapter {
  isConnected(): boolean;
  getPeerId(): string;
  getLocalDisplayName(): string;
  getPeers(): PeerState[];
  sendParty(msg: MpPartyMessage): void;
  sendXpShare(msg: MpXpShareMessage): void;
  onStateChange(cb: () => void): () => void;
  onParty(cb: (msg: MpPartyMessage) => void): () => void;
  onXpShare(cb: (msg: MpXpShareMessage) => void): () => void;
}

/** XP earned by a party teammate when another member kills an enemy. */
export function computeSharedXpForMember(baseXp: number, sameMap: boolean): number {
  if (!Number.isFinite(baseXp) || baseXp <= 0) return 0;
  return Math.max(1, Math.round(baseXp * (sameMap ? 0.85 : 0.35)));
}

/** Synergy bonus applied to the killer's own XP based on same-map party size (+10%/ally, cap +30%). */
export function computeKillerPartyBonusXp(baseXp: number, sameMapPartyCount: number): number {
  if (!Number.isFinite(baseXp) || baseXp <= 0) return 0;
  if (sameMapPartyCount <= 1) return Math.round(baseXp);
  const bonusMult = 1 + Math.min(0.3, (sameMapPartyCount - 1) * 0.1);
  return Math.max(1, Math.round(baseXp * bonusMult));
}

/**
 * Phaser-free multiplayer Party & Shared XP controller.
 * Works identically over Supabase Realtime and Laptop WebSocket Host.
 */
export class PartyController {
  private partyId: string | null = null;
  private leaderPeerId = '';
  private memberPeerIds: string[] = [];
  private pendingInvites: PartyInvite[] = [];
  private readonly processedXpIds = new Set<string>();
  private readonly xpIdQueue: string[] = [];
  private xpSeq = 1;

  private readonly changeListeners = new Set<() => void>();
  private readonly xpListeners = new Set<(msg: MpXpShareMessage) => void>();
  private readonly noticeListeners = new Set<(notice: PartyNotice) => void>();
  private readonly unsubs: Array<() => void> = [];

  constructor(private readonly transport: PartyTransportAdapter) {
    this.unsubs.push(
      this.transport.onStateChange(() => this.pruneDisconnectedPeers()),
      this.transport.onParty((msg) => this.handlePartyMessage(msg)),
      this.transport.onXpShare((msg) => this.handleXpShareMessage(msg)),
    );
  }

  isInParty(): boolean { return this.partyId !== null && this.memberPeerIds.length >= 1; }
  getPartyId(): string | null { return this.partyId; }
  getLeaderPeerId(): string { return this.leaderPeerId; }
  getMemberPeerIds(): readonly string[] { return this.memberPeerIds; }
  isPartyMember(peerId: string): boolean { return this.partyId !== null && this.memberPeerIds.includes(peerId); }
  isLeader(): boolean { return this.partyId !== null && this.leaderPeerId === this.transport.getPeerId(); }
  getPendingInvites(): readonly PartyInvite[] { return this.pendingInvites; }

  onChange(cb: () => void): () => void {
    this.changeListeners.add(cb);
    return () => { this.changeListeners.delete(cb); };
  }

  onXpShare(cb: (msg: MpXpShareMessage) => void): () => void {
    this.xpListeners.add(cb);
    return () => { this.xpListeners.delete(cb); };
  }

  onNotice(cb: (notice: PartyNotice) => void): () => void {
    this.noticeListeners.add(cb);
    return () => { this.noticeListeners.delete(cb); };
  }

  private emitChange(): void {
    for (const cb of this.changeListeners) cb();
  }

  private emitNotice(message: string, color: string): void {
    for (const cb of this.noticeListeners) cb({ message, color });
  }

  private clearParty(emit = true): void {
    if (this.partyId === null && this.memberPeerIds.length === 0) return;
    this.partyId = null;
    this.leaderPeerId = '';
    this.memberPeerIds = [];
    if (emit) this.emitChange();
  }

  invitePeer(targetPeerId: string): { ok: boolean; error?: string } {
    if (!this.transport.isConnected()) return { ok: false, error: 'Chưa vào phòng Multiplayer.' };
    const selfId = this.transport.getPeerId();
    if (!targetPeerId || targetPeerId === selfId) return { ok: false, error: 'Không thể tự mời chính mình.' };
    if (this.isInParty() && !this.isLeader()) {
      return { ok: false, error: 'Chỉ trưởng nhóm mới có thể mời thành viên.' };
    }
    if (this.memberPeerIds.length >= MAX_PARTY_SIZE) {
      return { ok: false, error: `Tổ đội đã đầy (${MAX_PARTY_SIZE}/${MAX_PARTY_SIZE}).` };
    }
    if (this.memberPeerIds.includes(targetPeerId)) {
      return { ok: false, error: 'Người chơi đã ở trong tổ đội.' };
    }
    if (!this.partyId) {
      this.partyId = `PTY-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      this.leaderPeerId = selfId;
      this.memberPeerIds = [selfId];
    }
    this.transport.sendParty({
      action: 'invite',
      partyId: this.partyId,
      fromPeerId: selfId,
      fromName: this.transport.getLocalDisplayName(),
      toPeerId: targetPeerId,
      leaderPeerId: this.leaderPeerId,
      memberPeerIds: [...this.memberPeerIds],
      ts: Date.now(),
    });
    this.emitNotice('📨 Đã gửi lời mời vào Tổ Đội!', '#7dd3fc');
    this.emitChange();
    return { ok: true };
  }

  acceptInvite(partyId: string): boolean {
    if (!this.transport.isConnected()) return false;
    const idx = this.pendingInvites.findIndex((i) => i.partyId === partyId);
    if (idx < 0) return false;
    const invite = this.pendingInvites[idx];
    this.pendingInvites = this.pendingInvites.filter((i) => i.partyId !== partyId);
    const selfId = this.transport.getPeerId();
    this.partyId = invite.partyId;
    this.leaderPeerId = invite.fromPeerId;
    this.memberPeerIds = [invite.fromPeerId, selfId];
    this.transport.sendParty({
      action: 'accept',
      partyId: invite.partyId,
      fromPeerId: selfId,
      fromName: this.transport.getLocalDisplayName(),
      toPeerId: invite.fromPeerId,
      ts: Date.now(),
    });
    this.emitNotice(`🤝 Đã gia nhập Tổ Đội của ${invite.fromName}!`, '#4ade80');
    this.emitChange();
    return true;
  }

  declineInvite(partyId: string): void {
    const invite = this.pendingInvites.find((i) => i.partyId === partyId);
    this.pendingInvites = this.pendingInvites.filter((i) => i.partyId !== partyId);
    if (invite && this.transport.isConnected()) {
      this.transport.sendParty({
        action: 'decline',
        partyId,
        fromPeerId: this.transport.getPeerId(),
        fromName: this.transport.getLocalDisplayName(),
        toPeerId: invite.fromPeerId,
        ts: Date.now(),
      });
    }
    this.emitChange();
  }

  leaveParty(): void {
    if (!this.partyId) return;
    const pid = this.partyId;
    this.clearParty(false);
    if (this.transport.isConnected()) {
      this.transport.sendParty({
        action: 'leave',
        partyId: pid,
        fromPeerId: this.transport.getPeerId(),
        fromName: this.transport.getLocalDisplayName(),
        ts: Date.now(),
      });
    }
    this.emitNotice('🚪 Bạn đã rời Tổ Đội.', '#cbd5e1');
    this.emitChange();
  }

  kickMember(targetPeerId: string): void {
    if (!this.partyId || !this.isLeader()) return;
    const selfId = this.transport.getPeerId();
    if (!targetPeerId || targetPeerId === selfId || !this.memberPeerIds.includes(targetPeerId)) return;
    const pid = this.partyId;
    this.memberPeerIds = this.memberPeerIds.filter((id) => id !== targetPeerId);
    this.transport.sendParty({
      action: 'kick',
      partyId: pid,
      fromPeerId: selfId,
      fromName: this.transport.getLocalDisplayName(),
      toPeerId: targetPeerId,
      ts: Date.now(),
    });
    if (this.memberPeerIds.length < 2) {
      this.broadcastSync(pid, this.leaderPeerId, []);
      this.clearParty(false);
    } else {
      this.broadcastSync(pid, this.leaderPeerId, this.memberPeerIds);
    }
    this.emitChange();
  }

  shareKillXp(baseXp: number, zone: string, floor: number, sourceKind: MpXpSourceKind): number {
    if (!Number.isFinite(baseXp) || baseXp <= 0) return 0;
    if (!this.transport.isConnected() || !this.partyId || this.memberPeerIds.length < 2) {
      return Math.round(baseXp);
    }
    const selfId = this.transport.getPeerId();
    const peersById = new Map(this.transport.getPeers().map((p) => [p.peerId, p]));
    let sameMapCount = 1;
    for (const mid of this.memberPeerIds) {
      if (mid === selfId) continue;
      const peer = peersById.get(mid);
      if (peer && isSameMultiplayerMap(peer.zone, peer.floor, zone, floor)) {
        sameMapCount += 1;
      }
    }
    this.transport.sendXpShare({
      eventId: `${selfId}_${Date.now()}_${this.xpSeq++}`,
      partyId: this.partyId,
      peerId: selfId,
      killerName: this.transport.getLocalDisplayName(),
      baseXp: Math.round(baseXp),
      zone,
      floor,
      sourceKind,
      ts: Date.now(),
    });
    return computeKillerPartyBonusXp(baseXp, sameMapCount);
  }

  private broadcastSync(partyId: string, leaderPeerId: string, memberPeerIds: string[]): void {
    this.transport.sendParty({
      action: 'sync',
      partyId,
      fromPeerId: this.transport.getPeerId(),
      fromName: this.transport.getLocalDisplayName(),
      leaderPeerId,
      memberPeerIds: [...memberPeerIds],
      ts: Date.now(),
    });
  }

  private handlePartyMessage(msg: MpPartyMessage): void {
    const selfId = this.transport.getPeerId();
    if (!selfId || msg.fromPeerId === selfId) return;

    if (msg.action === 'invite' && msg.toPeerId === selfId) {
      this.pendingInvites = this.pendingInvites.filter((i) => i.partyId !== msg.partyId);
      this.pendingInvites.push({
        partyId: msg.partyId,
        fromPeerId: msg.fromPeerId,
        fromName: msg.fromName || 'Adventurer',
        receivedAtMs: Date.now(),
      });
      this.emitNotice(`⚔ ${msg.fromName} mời bạn vào Tổ Đội!`, '#fde047');
      this.emitChange();
      return;
    }

    if (msg.action === 'decline' && this.partyId === msg.partyId && this.isLeader()) {
      this.emitNotice(`${msg.fromName} đã từ chối lời mời Tổ Đội.`, '#94a3b8');
      if (this.memberPeerIds.length < 2) this.clearParty(false);
      this.emitChange();
      return;
    }

    if (msg.action === 'accept' && this.partyId === msg.partyId && this.isLeader()) {
      if (!this.memberPeerIds.includes(msg.fromPeerId) && this.memberPeerIds.length < MAX_PARTY_SIZE) {
        this.memberPeerIds = [...this.memberPeerIds, msg.fromPeerId];
        this.emitNotice(`🤝 ${msg.fromName} đã vào Tổ Đội!`, '#4ade80');
      }
      this.broadcastSync(this.partyId, this.leaderPeerId, this.memberPeerIds);
      this.emitChange();
      return;
    }

    if (msg.action === 'sync' && Array.isArray(msg.memberPeerIds)) {
      const includesSelf = msg.memberPeerIds.includes(selfId);
      if (includesSelf && msg.memberPeerIds.length >= 2) {
        this.partyId = msg.partyId;
        this.leaderPeerId = msg.leaderPeerId || msg.memberPeerIds[0];
        this.memberPeerIds = msg.memberPeerIds.slice(0, MAX_PARTY_SIZE);
        this.pendingInvites = this.pendingInvites.filter((i) => i.partyId !== msg.partyId);
        this.emitChange();
      } else if (this.partyId === msg.partyId && !includesSelf) {
        this.clearParty();
      }
      return;
    }

    if (msg.action === 'leave' && this.partyId === msg.partyId) {
      this.memberPeerIds = this.memberPeerIds.filter((id) => id !== msg.fromPeerId);
      this.emitNotice(`${msg.fromName} đã rời Tổ Đội.`, '#cbd5e1');
      if (this.memberPeerIds.length < 2) {
        this.clearParty();
      } else {
        if (this.leaderPeerId === msg.fromPeerId) this.leaderPeerId = this.memberPeerIds[0];
        this.emitChange();
      }
      return;
    }

    if (msg.action === 'kick' && this.partyId === msg.partyId && msg.toPeerId === selfId) {
      this.clearParty(false);
      this.emitNotice('Bạn đã bị mời rời khỏi Tổ Đội.', '#f87171');
      this.emitChange();
    }
  }

  private handleXpShareMessage(msg: MpXpShareMessage): void {
    const selfId = this.transport.getPeerId();
    if (!selfId || !this.partyId || this.partyId !== msg.partyId) return;
    if (msg.peerId === selfId || msg.baseXp <= 0) return;
    if (this.processedXpIds.has(msg.eventId)) return;

    this.processedXpIds.add(msg.eventId);
    this.xpIdQueue.push(msg.eventId);
    if (this.xpIdQueue.length > MAX_PROCESSED_XP_EVENTS) {
      const oldest = this.xpIdQueue.shift();
      if (oldest) this.processedXpIds.delete(oldest);
    }
    for (const cb of this.xpListeners) cb(msg);
  }

  private pruneDisconnectedPeers(): void {
    if (!this.transport.isConnected()) {
      const hadAnything = this.partyId !== null || this.pendingInvites.length > 0;
      this.partyId = null;
      this.leaderPeerId = '';
      this.memberPeerIds = [];
      this.pendingInvites = [];
      if (hadAnything) this.emitChange();
      return;
    }
    const selfId = this.transport.getPeerId();
    const aliveIds = new Set(this.transport.getPeers().map((p) => p.peerId));
    aliveIds.add(selfId);

    const prevInvCount = this.pendingInvites.length;
    this.pendingInvites = this.pendingInvites.filter((i) => aliveIds.has(i.fromPeerId));
    let changed = this.pendingInvites.length !== prevInvCount;

    if (this.partyId && this.memberPeerIds.length >= 2) {
      const nextMembers = this.memberPeerIds.filter((id) => aliveIds.has(id));
      if (nextMembers.length !== this.memberPeerIds.length) {
        this.memberPeerIds = nextMembers;
        if (nextMembers.length < 2) {
          this.clearParty(false);
        } else if (!nextMembers.includes(this.leaderPeerId)) {
          this.leaderPeerId = nextMembers[0];
        }
        changed = true;
      }
    }
    if (changed) this.emitChange();
  }

  destroy(): void {
    for (const unsub of this.unsubs) unsub();
    this.unsubs.length = 0;
  }
}
