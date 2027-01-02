import { CloudAuthService } from '../core/CloudAuthService';
import { getSupabaseClient } from '../core/SupabaseClient';
import { PerformanceManager } from '../performance/PerformanceManager';
import {
  normalizeRoomCode,
  parseServerMessage,
  saveMpWsUrl,
  SUPABASE_REALTIME_URL,
  type ActiveRoomRecord,
  type MpChatMessage,
  type MpClockSyncMessage,
  type MpConnectionStatus,
  type MpPartyMessage,
  type MpTransportMode,
  type MpXpShareMessage,
  type PeerState,
} from './MultiplayerProtocol';
import { SupabaseRealtimeTransport } from './SupabaseRealtimeTransport';

export interface MpJoinIdentity {
  userId: string;
  displayName: string;
  heroClass: string;
  level: number;
  zone?: string;
  floor?: number;
}

const HEARTBEAT_INTERVAL_MS = 20_000;
const WS_IDLE_RESEND_MS = 1500;
const MAX_CHAT_LOG = 30;
const ACTIVE_ROOM_TTL_MS = 10 * 60 * 1000;

class MultiplayerController {
  private ws: WebSocket | null = null;
  private readonly realtime = new SupabaseRealtimeTransport();
  private mode: MpTransportMode = 'supabase';
  private status: MpConnectionStatus = 'disconnected';
  private lastError = '';
  private peerId = '';
  private displayName = 'Adventurer';
  private roomCode = '';
  private roomName = '';
  private wsUrl = '';
  private isHost = false;
  private lastSendMs = 0; private lastWsStateSig = '';
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private readonly peers = new Map<string, PeerState>();
  private readonly chatLog: MpChatMessage[] = [];
  private readonly stateListeners = new Set<() => void>();
  private readonly chatListeners = new Set<(msg: MpChatMessage) => void>();
  private readonly clockListeners = new Set<(msg: MpClockSyncMessage) => void>();
  private readonly partyListeners = new Set<(msg: MpPartyMessage) => void>();
  private readonly xpShareListeners = new Set<(msg: MpXpShareMessage) => void>();
  private readonly peerJoinListeners = new Set<() => void>();

  getStatus(): MpConnectionStatus { return this.status; }
  getTransportMode(): MpTransportMode { return this.mode; }
  getLastError(): string { return this.lastError; }
  getPeerId(): string { return this.peerId; }
  getLocalDisplayName(): string { return CloudAuthService.getUser()?.displayName ?? this.displayName; }
  getRoomCode(): string { return this.roomCode; }
  getWsUrl(): string { return this.wsUrl; }
  isConnected(): boolean {
    if (this.status !== 'connected') return false;
    return this.mode === 'supabase' ? this.realtime.isConnected : this.ws !== null;
  }
  getPeers(): PeerState[] { return [...this.peers.values()]; }
  getPlayerCount(): number { return this.peers.size + (this.isConnected() ? 1 : 0); }
  getChatLog(): readonly MpChatMessage[] { return this.chatLog; }

  isClockLeader(): boolean {
    if (!this.isConnected()) return false;
    if (this.isHost) return true;
    for (const p of this.peers.values()) {
      if (p.isHost) return false;
    }
    for (const pid of this.peers.keys()) {
      if (pid < this.peerId) return false;
    }
    return true;
  }

  onStateChange(cb: () => void): () => void {
    this.stateListeners.add(cb);
    return () => { this.stateListeners.delete(cb); };
  }

  onChat(cb: (msg: MpChatMessage) => void): () => void {
    this.chatListeners.add(cb);
    return () => { this.chatListeners.delete(cb); };
  }

  onClockSync(cb: (msg: MpClockSyncMessage) => void): () => void {
    this.clockListeners.add(cb);
    return () => { this.clockListeners.delete(cb); };
  }

  onParty(cb: (msg: MpPartyMessage) => void): () => void {
    this.partyListeners.add(cb);
    return () => { this.partyListeners.delete(cb); };
  }

  onXpShare(cb: (msg: MpXpShareMessage) => void): () => void {
    this.xpShareListeners.add(cb);
    return () => { this.xpShareListeners.delete(cb); };
  }

  onPeerJoined(cb: () => void): () => void {
    this.peerJoinListeners.add(cb);
    return () => { this.peerJoinListeners.delete(cb); };
  }

  private emitState(): void {
    for (const cb of this.stateListeners) cb();
  }

  private emitClock(msg: MpClockSyncMessage): void {
    for (const cb of this.clockListeners) cb(msg);
  }

  private emitPeerJoined(): void {
    for (const cb of this.peerJoinListeners) cb();
  }

  private emitChat(msg: MpChatMessage): void {
    this.chatLog.push(msg);
    if (this.chatLog.length > MAX_CHAT_LOG) this.chatLog.shift();
    for (const cb of this.chatListeners) cb(msg);
  }

  async connectRealtime(
    rawRoomCode: string,
    identity: MpJoinIdentity,
    opts?: { isHost?: boolean; roomName?: string },
  ): Promise<{ ok: boolean; error?: string }> {
    this.disconnect();
    const code = normalizeRoomCode(rawRoomCode);
    if (code.length < 3) return { ok: false, error: 'Mã phòng tối thiểu 3 ký tự.' };

    this.mode = 'supabase';
    this.status = 'connecting';
    this.lastError = '';
    this.roomCode = code;
    this.roomName = opts?.roomName?.trim() || code;
    this.wsUrl = SUPABASE_REALTIME_URL;
    this.isHost = Boolean(opts?.isHost);
    this.displayName = identity.displayName || 'Adventurer';
    this.peerId = `rt_${Math.random().toString(36).slice(2, 10)}`;
    this.peers.clear();
    this.chatLog.length = 0;
    this.emitState();

    const initialPeer: PeerState = {
      peerId: this.peerId,
      userId: identity.userId,
      displayName: identity.displayName || 'Adventurer',
      heroClass: identity.heroClass || 'longsword',
      level: Math.max(1, identity.level || 1),
      x: 480,
      y: 384,
      flipX: false,
      anim: 'idle',
      zone: identity.zone ?? 'TOWN',
      floor: identity.floor ?? 1,
      hp: 120,
      maxHp: 120,
      isHost: this.isHost,
    };

    const res = await this.realtime.connect(code, this.peerId, initialPeer, {
      onPeersSync: (list) => {
        const nextIds = new Set(list.map((p) => p.peerId));
        for (const id of [...this.peers.keys()]) {
          if (!nextIds.has(id)) this.peers.delete(id);
        }
        let hasNewPeer = false;
        for (const p of list) {
          const prev = this.peers.get(p.peerId);
          if (!prev) {
            hasNewPeer = true;
            this.peers.set(p.peerId, p);
          } else if (prev.displayName !== p.displayName || prev.isHost !== p.isHost) {
            this.peers.set(p.peerId, { ...prev, displayName: p.displayName, isHost: p.isHost });
          }
        }
        if (hasNewPeer) {
          this.realtime.forceResendNextState();
          this.emitPeerJoined();
        }
        this.emitState();
      },
      onPeerState: (peer) => {
        this.peers.set(peer.peerId, peer);
        this.emitState();
      },
      onChat: (msg) => this.emitChat(msg),
      onClockSync: (msg) => this.emitClock(msg),
      onParty: (msg) => { for (const cb of this.partyListeners) cb(msg); },
      onXpShare: (msg) => { for (const cb of this.xpShareListeners) cb(msg); },
      onClose: () => {
        if (this.mode === 'supabase') {
          this.status = 'disconnected';
          this.peers.clear();
          this.emitState();
        }
      },
    });

    if (!res.ok) {
      this.status = 'error';
      this.lastError = res.error ?? 'Kết nối Supabase Realtime thất bại.';
      this.emitState();
      return res;
    }

    this.status = 'connected';
    this.startHeartbeat();
    if (this.isHost) {
      void this.publishHostedRoom(this.roomCode, this.roomName, SUPABASE_REALTIME_URL, identity.displayName);
    }
    this.emitState();
    return { ok: true };
  }

  connect(
    wsUrl: string,
    rawRoomCode: string,
    identity: MpJoinIdentity,
    opts?: { isHost?: boolean; roomName?: string },
  ): Promise<{ ok: boolean; error?: string }> {
    this.disconnect();
    const code = normalizeRoomCode(rawRoomCode);
    const cleanUrl = wsUrl.trim();
    if (code.length < 3) return Promise.resolve({ ok: false, error: 'Mã phòng tối thiểu 3 ký tự.' });
    if (!/^wss?:\/\//.test(cleanUrl)) {
      return Promise.resolve({ ok: false, error: 'URL host phải bắt đầu bằng ws:// hoặc wss://' });
    }

    saveMpWsUrl(cleanUrl);
    this.mode = 'ws';
    this.status = 'connecting';
    this.lastError = '';
    this.roomCode = code;
    this.roomName = opts?.roomName?.trim() || code;
    this.wsUrl = cleanUrl;
    this.isHost = Boolean(opts?.isHost);
    this.displayName = identity.displayName || 'Adventurer';
    this.peers.clear();
    this.chatLog.length = 0;
    this.emitState();

    return new Promise((resolve) => {
      let settled = false;
      const finish = (res: { ok: boolean; error?: string }): void => {
        if (settled) return;
        settled = true;
        resolve(res);
      };
      const timeout = setTimeout(() => {
        if (!settled) {
          this.status = 'error';
          this.lastError = `Không thể kết nối tới host ${cleanUrl}. Hãy chạy: npm run host:mp`;
          this.ws?.close();
          this.ws = null;
          this.emitState();
          finish({ ok: false, error: this.lastError });
        }
      }, 6500);

      let socket: WebSocket;
      try {
        socket = new WebSocket(cleanUrl);
      } catch (err) {
        clearTimeout(timeout);
        this.status = 'error';
        this.lastError = err instanceof Error ? err.message : 'WebSocket error';
        this.emitState();
        finish({ ok: false, error: this.lastError });
        return;
      }
      this.ws = socket;

      socket.addEventListener('open', () => {
        socket.send(
          JSON.stringify({
            type: 'join',
            roomCode: code,
            userId: identity.userId,
            displayName: identity.displayName,
            heroClass: identity.heroClass,
            level: identity.level,
            zone: identity.zone ?? 'TOWN',
            floor: identity.floor ?? 1,
          }),
        );
      });

      socket.addEventListener('message', (ev) => {
        const msg = parseServerMessage(String(ev.data));
        if (!msg) return;
        if (msg.type === 'welcome') {
          clearTimeout(timeout);
          this.peerId = msg.peerId;
          this.roomCode = msg.roomCode;
          this.status = 'connected';
          this.peers.clear();
          for (const p of msg.peers) {
            if (p.peerId !== this.peerId) this.peers.set(p.peerId, p);
          }
          this.startHeartbeat();
          if (this.isHost) {
            void this.publishHostedRoom(this.roomCode, this.roomName, this.wsUrl, identity.displayName);
          }
          this.emitState();
          finish({ ok: true });
          return;
        }
        if (msg.type === 'peer_join' || msg.type === 'peer_state') {
          if (msg.peer.peerId !== this.peerId) {
            this.peers.set(msg.peer.peerId, msg.peer);
            if (msg.type === 'peer_join') { this.lastWsStateSig = ''; this.lastSendMs = 0; this.emitPeerJoined(); }
            this.emitState();
          }
          return;
        }
        if (msg.type === 'peer_leave') {
          if (this.peers.delete(msg.peerId)) this.emitState();
          return;
        }
        if (msg.type === 'clock') {
          if (msg.peerId !== this.peerId) {
            this.emitClock({ peerId: msg.peerId, totalGameMinutes: msg.totalGameMinutes, force: msg.force, ts: msg.ts });
          }
          return;
        }
        if (msg.type === 'chat') {
          this.emitChat({ peerId: msg.peerId, displayName: msg.displayName, text: msg.text, ts: msg.ts });
          return;
        }
        if (msg.type === 'party' && msg.party.fromPeerId !== this.peerId) {
          for (const cb of this.partyListeners) cb(msg.party);
          return;
        }
        if (msg.type === 'xp_share' && msg.xp.peerId !== this.peerId) {
          for (const cb of this.xpShareListeners) cb(msg.xp);
          return;
        }
        if (msg.type === 'error') {
          clearTimeout(timeout);
          this.lastError = msg.message;
          if (!settled) {
            this.status = 'error';
            this.emitState();
            finish({ ok: false, error: msg.message });
          }
        }
      });

      socket.addEventListener('error', () => {
        clearTimeout(timeout);
        if (!settled) {
          this.status = 'error';
          this.lastError = `Không kết nối được ${cleanUrl}. Kiểm tra đã chạy npm run host:mp chưa.`;
          this.emitState();
          finish({ ok: false, error: this.lastError });
        }
      });

      socket.addEventListener('close', () => {
        clearTimeout(timeout);
        this.stopHeartbeat();
        if (this.ws === socket) {
          this.ws = null;
          this.peers.clear();
          if (this.status === 'connected') this.status = 'disconnected';
          this.emitState();
        }
        if (!settled) {
          this.status = 'error';
          this.lastError = `Mất kết nối tới ${cleanUrl}.`;
          this.emitState();
          finish({ ok: false, error: this.lastError });
        }
      });
    });
  }

  sendState(state: Omit<PeerState, 'peerId' | 'userId' | 'displayName'>): void {
    if (!this.isConnected()) return;
    if (this.mode === 'supabase') {
      this.realtime.sendState(state);
      return;
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSendMs < PerformanceManager.getProfile().remoteSendIntervalMs) return;
    const sig = `${state.x}|${state.y}|${state.flipX ? 1 : 0}|${state.anim}|${state.zone}|${state.floor}|${state.hp}|${state.heroClass}`;
    if (sig === this.lastWsStateSig && now - this.lastSendMs < WS_IDLE_RESEND_MS) return;
    this.lastSendMs = now; this.lastWsStateSig = sig;
    this.ws.send(JSON.stringify({ type: 'state', ...state }));
  }

  sendClock(totalGameMinutes: number, force = false): void {
    if (!this.isConnected()) return;
    if (!Number.isFinite(totalGameMinutes) || totalGameMinutes < 0) return;
    const whole = Math.floor(totalGameMinutes);
    if (this.mode === 'supabase') {
      this.realtime.sendClock(whole, force);
      return;
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'clock', totalGameMinutes: whole, force }));
  }

  sendParty(msg: MpPartyMessage): void {
    if (!this.isConnected()) return;
    if (this.mode === 'supabase') this.realtime.sendParty(msg);
    else if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: 'party', party: msg }));
  }

  sendXpShare(msg: MpXpShareMessage): void {
    if (!this.isConnected()) return;
    if (this.mode === 'supabase') this.realtime.sendXpShare(msg);
    else if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: 'xp_share', xp: msg }));
  }

  sendChat(text: string): void {
    if (!this.isConnected()) return;
    if (this.mode === 'supabase') {
      const sent = this.realtime.sendChat(text);
      if (sent) this.emitChat(sent);
      return;
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const clean = text.trim().slice(0, 140);
    if (!clean) return;
    this.ws.send(JSON.stringify({ type: 'chat', text: clean }));
  }

  disconnect(): void {
    this.stopHeartbeat();
    if (this.isHost && this.roomCode) {
      void this.unpublishHostedRoom(this.roomCode);
    }
    this.realtime.disconnect();
    const sock = this.ws;
    this.ws = null;
    this.peers.clear();
    this.status = 'disconnected';
    this.peerId = '';
    this.isHost = false;
    try {
      sock?.close();
    } catch {
      // Ignore close failure
    }
    this.emitState();
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.mode === 'ws' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
      if (this.isHost && this.roomCode) {
        void this.publishHostedRoom(
          this.roomCode,
          this.roomName,
          this.wsUrl,
          CloudAuthService.getUser()?.displayName ?? 'Host',
        );
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  async listActiveRooms(): Promise<ActiveRoomRecord[]> {
    const sb = getSupabaseClient();
    if (!sb) return [];
    const cutoff = new Date(Date.now() - ACTIVE_ROOM_TTL_MS).toISOString();
    const { data, error } = await sb
      .from('ase_rooms')
      .select('room_code, host_name, room_name, ws_url, player_count, max_players, last_heartbeat')
      .eq('is_active', true)
      .gte('last_heartbeat', cutoff)
      .order('last_heartbeat', { ascending: false })
      .limit(20);
    if (error || !data) return [];
    return data as ActiveRoomRecord[];
  }

  async publishHostedRoom(roomCode: string, roomName: string, wsUrl: string, hostName: string): Promise<void> {
    const sb = getSupabaseClient();
    const user = CloudAuthService.getUser();
    if (!sb || !user) return;
    await sb.from('ase_rooms').upsert(
      {
        room_code: normalizeRoomCode(roomCode),
        host_user_id: user.id,
        host_name: hostName.slice(0, 40) || 'Host',
        room_name: roomName.slice(0, 48) || roomCode,
        ws_url: wsUrl.slice(0, 200),
        player_count: Math.max(1, this.getPlayerCount()),
        max_players: 8,
        is_active: true,
        last_heartbeat: new Date().toISOString(),
      },
      { onConflict: 'room_code' },
    );
  }

  async unpublishHostedRoom(roomCode: string): Promise<void> {
    const sb = getSupabaseClient();
    const user = CloudAuthService.getUser();
    if (!sb || !user) return;
    await sb
      .from('ase_rooms')
      .delete()
      .eq('room_code', normalizeRoomCode(roomCode))
      .eq('host_user_id', user.id);
  }
}

export const MultiplayerClient = new MultiplayerController();
