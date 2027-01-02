import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseClient } from '../core/SupabaseClient';
import { PerformanceManager } from '../performance/PerformanceManager';
import type { MpChatMessage, MpClockSyncMessage, MpPartyMessage, MpXpShareMessage, PeerState } from './MultiplayerProtocol';

export interface RealtimeTransportHandlers {
  onPeersSync: (peers: PeerState[]) => void;
  onPeerState: (peer: PeerState) => void;
  onChat: (msg: MpChatMessage) => void;
  onClockSync: (msg: MpClockSyncMessage) => void;
  onParty: (msg: MpPartyMessage) => void;
  onXpShare: (msg: MpXpShareMessage) => void;
  onClose: () => void;
}

const IDLE_RESEND_MS = 1500;

/**
 * Serverless global multiplayer transport powered by Supabase Realtime (Presence + Broadcast).
 * Works across phones, laptops & PCs over HTTPS/WSS with zero setup, Tailscale, or port forwarding.
 */
export class SupabaseRealtimeTransport {
  private channel: RealtimeChannel | null = null;
  private peerId = '';
  private displayName = 'Adventurer';
  private userId = '';
  private isHost = false;
  private lastSendMs = 0;
  private lastStateSig = '';
  private lastTrackZoneKey = '';
  private connected = false;

  get isConnected(): boolean {
    return this.connected && this.channel !== null;
  }

  connect(
    roomCode: string,
    peerId: string,
    initialPeer: PeerState,
    handlers: RealtimeTransportHandlers,
  ): Promise<{ ok: boolean; error?: string }> {
    this.disconnect();
    const sb = getSupabaseClient();
    if (!sb) {
      return Promise.resolve({ ok: false, error: 'Supabase Realtime không khả dụng.' });
    }
    this.peerId = peerId;
    this.displayName = initialPeer.displayName;
    this.userId = initialPeer.userId;
    this.isHost = Boolean(initialPeer.isHost);
    this.lastTrackZoneKey = `${initialPeer.zone}|${initialPeer.floor}|${initialPeer.heroClass}`;

    const ch = sb.channel(`ase_room_${roomCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: peerId },
      },
    });
    this.channel = ch;

    return new Promise((resolve) => {
      let settled = false;
      const finish = (res: { ok: boolean; error?: string }): void => {
        if (settled) return;
        settled = true;
        resolve(res);
      };
      const timeout = setTimeout(() => {
        if (!settled) {
          this.disconnect();
          finish({ ok: false, error: 'Hết thời gian kết nối Supabase Realtime.' });
        }
      }, 9000);

      ch.on('presence', { event: 'sync' }, () => {
        const stateMap = ch.presenceState<PeerState>();
        const list: PeerState[] = [];
        for (const entries of Object.values(stateMap)) {
          const first = entries?.[0];
          if (first && first.peerId && first.peerId !== this.peerId) {
            list.push(first);
          }
        }
        handlers.onPeersSync(list);
      });

      ch.on('broadcast', { event: 'state' }, (payload) => {
        const data = payload?.payload as PeerState | undefined;
        if (data && typeof data.peerId === 'string' && data.peerId !== this.peerId) {
          handlers.onPeerState(data);
        }
      });

      ch.on('broadcast', { event: 'chat' }, (payload) => {
        const msg = payload?.payload as MpChatMessage | undefined;
        if (msg && typeof msg.text === 'string' && typeof msg.peerId === 'string') {
          handlers.onChat(msg);
        }
      });

      ch.on('broadcast', { event: 'clock' }, (payload) => {
        const msg = payload?.payload as MpClockSyncMessage | undefined;
        if (
          msg &&
          typeof msg.peerId === 'string' &&
          msg.peerId !== this.peerId &&
          typeof msg.totalGameMinutes === 'number' &&
          Number.isFinite(msg.totalGameMinutes) &&
          msg.totalGameMinutes >= 0
        ) {
          handlers.onClockSync(msg);
        }
      });

      ch.on('broadcast', { event: 'party' }, (payload) => {
        const msg = payload?.payload as MpPartyMessage | undefined;
        if (msg && typeof msg.partyId === 'string' && typeof msg.fromPeerId === 'string' && msg.fromPeerId !== this.peerId) {
          handlers.onParty(msg);
        }
      });

      ch.on('broadcast', { event: 'xp_share' }, (payload) => {
        const msg = payload?.payload as MpXpShareMessage | undefined;
        if (msg && typeof msg.eventId === 'string' && typeof msg.peerId === 'string' && msg.peerId !== this.peerId && msg.baseXp > 0) {
          handlers.onXpShare(msg);
        }
      });

      ch.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(timeout);
          this.connected = true;
          void ch.track(initialPeer);
          finish({ ok: true });
          return;
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          clearTimeout(timeout);
          this.connected = false;
          const errMsg = err?.message ?? 'Không thể kết nối phòng Supabase Realtime.';
          if (!settled) finish({ ok: false, error: errMsg });
          else handlers.onClose();
        }
      });
    });
  }

  forceResendNextState(): void {
    this.lastStateSig = '';
    this.lastSendMs = 0;
  }

  sendState(state: Omit<PeerState, 'peerId' | 'userId' | 'displayName'>): void {
    if (!this.isConnected || !this.channel) return;
    const now = performance.now();
    if (now - this.lastSendMs < PerformanceManager.getProfile().remoteSendIntervalMs) return;
    const sig = `${state.x}|${state.y}|${state.flipX ? 1 : 0}|${state.anim}|${state.zone}|${state.floor}|${state.hp}|${state.heroClass}`;
    if (sig === this.lastStateSig && now - this.lastSendMs < IDLE_RESEND_MS) return;
    this.lastSendMs = now;
    this.lastStateSig = sig;
    const peerPayload: PeerState = {
      peerId: this.peerId,
      userId: this.userId,
      displayName: this.displayName,
      isHost: this.isHost,
      ...state,
    };
    const trackKey = `${state.zone}|${state.floor}|${state.heroClass}`;
    if (trackKey !== this.lastTrackZoneKey) {
      this.lastTrackZoneKey = trackKey;
      void this.channel.track(peerPayload);
    }
    void this.channel.send({
      type: 'broadcast',
      event: 'state',
      payload: peerPayload,
    });
  }

  sendClock(totalGameMinutes: number, force = false): void {
    if (!this.isConnected || !this.channel) return;
    if (!Number.isFinite(totalGameMinutes) || totalGameMinutes < 0) return;
    void this.channel.send({
      type: 'broadcast',
      event: 'clock',
      payload: {
        peerId: this.peerId,
        totalGameMinutes: Math.floor(totalGameMinutes),
        force,
        ts: Date.now(),
      } satisfies MpClockSyncMessage,
    });
  }

  sendParty(msg: MpPartyMessage): void {
    if (!this.isConnected || !this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'party', payload: msg });
  }

  sendXpShare(msg: MpXpShareMessage): void {
    if (!this.isConnected || !this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'xp_share', payload: msg });
  }

  sendChat(text: string): MpChatMessage | null {
    if (!this.isConnected || !this.channel) return null;
    const clean = text.trim().slice(0, 140);
    if (!clean) return null;
    const msg: MpChatMessage = {
      peerId: this.peerId,
      displayName: this.displayName,
      text: clean,
      ts: Date.now(),
    };
    void this.channel.send({
      type: 'broadcast',
      event: 'chat',
      payload: msg,
    });
    return msg;
  }

  disconnect(): void {
    const ch = this.channel;
    this.channel = null;
    this.connected = false;
    this.lastStateSig = '';
    this.lastTrackZoneKey = '';
    this.isHost = false;
    if (!ch) return;
    try {
      void ch.untrack();
      const sb = getSupabaseClient();
      if (sb) void sb.removeChannel(ch);
    } catch {
      // Ignore cleanup error
    }
  }
}
