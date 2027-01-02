import { CloudAuthService } from '../core/CloudAuthService';
import { getSupabaseClient } from '../core/SupabaseClient';
import {
  normalizeRoomCode,
  parseServerMessage,
  saveMpWsUrl,
  type ActiveRoomRecord,
  type MpChatMessage,
  type MpConnectionStatus,
  type PeerState,
} from './MultiplayerProtocol';

export interface MpJoinIdentity {
  userId: string;
  displayName: string;
  heroClass: string;
  level: number;
  zone?: string;
  floor?: number;
}

const SEND_INTERVAL_MS = 55;
const HEARTBEAT_INTERVAL_MS = 20_000;
const MAX_CHAT_LOG = 30;

class MultiplayerController {
  private ws: WebSocket | null = null;
  private status: MpConnectionStatus = 'disconnected';
  private lastError = '';
  private peerId = '';
  private roomCode = '';
  private roomName = '';
  private wsUrl = '';
  private isHost = false;
  private lastSendMs = 0;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private readonly peers = new Map<string, PeerState>();
  private readonly chatLog: MpChatMessage[] = [];
  private readonly stateListeners = new Set<() => void>();
  private readonly chatListeners = new Set<(msg: MpChatMessage) => void>();

  getStatus(): MpConnectionStatus { return this.status; }
  getLastError(): string { return this.lastError; }
  getPeerId(): string { return this.peerId; }
  getRoomCode(): string { return this.roomCode; }
  getWsUrl(): string { return this.wsUrl; }
  isConnected(): boolean { return this.status === 'connected' && this.ws !== null; }
  getPeers(): PeerState[] { return [...this.peers.values()]; }
  getPlayerCount(): number { return this.peers.size + (this.isConnected() ? 1 : 0); }
  getChatLog(): readonly MpChatMessage[] { return this.chatLog; }

  onStateChange(cb: () => void): () => void {
    this.stateListeners.add(cb);
    return () => { this.stateListeners.delete(cb); };
  }

  onChat(cb: (msg: MpChatMessage) => void): () => void {
    this.chatListeners.add(cb);
    return () => { this.chatListeners.delete(cb); };
  }

  private emitState(): void {
    for (const cb of this.stateListeners) cb();
  }

  private emitChat(msg: MpChatMessage): void {
    this.chatLog.push(msg);
    if (this.chatLog.length > MAX_CHAT_LOG) this.chatLog.shift();
    for (const cb of this.chatListeners) cb(msg);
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
    this.status = 'connecting';
    this.lastError = '';
    this.roomCode = code;
    this.roomName = opts?.roomName?.trim() || code;
    this.wsUrl = cleanUrl;
    this.isHost = Boolean(opts?.isHost);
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
            this.emitState();
          }
          return;
        }
        if (msg.type === 'peer_leave') {
          if (this.peers.delete(msg.peerId)) this.emitState();
          return;
        }
        if (msg.type === 'chat') {
          this.emitChat({ peerId: msg.peerId, displayName: msg.displayName, text: msg.text, ts: msg.ts });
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
    if (!this.isConnected() || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSendMs < SEND_INTERVAL_MS) return;
    this.lastSendMs = now;
    this.ws.send(JSON.stringify({ type: 'state', ...state }));
  }

  sendChat(text: string): void {
    if (!this.isConnected() || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const clean = text.trim().slice(0, 140);
    if (!clean) return;
    this.ws.send(JSON.stringify({ type: 'chat', text: clean }));
  }

  disconnect(): void {
    this.stopHeartbeat();
    if (this.isHost && this.roomCode) {
      void this.unpublishHostedRoom(this.roomCode);
    }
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
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
      if (this.isHost && this.roomCode) {
        void this.publishHostedRoom(this.roomCode, this.roomName, this.wsUrl, CloudAuthService.getUser()?.displayName ?? 'Host');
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
    if (!sb || !CloudAuthService.isAuthenticated()) return [];
    const { data, error } = await sb
      .from('ase_rooms')
      .select('room_code, host_name, room_name, ws_url, player_count, max_players, last_heartbeat')
      .eq('is_active', true)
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
