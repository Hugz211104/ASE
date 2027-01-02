export type MpConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
export type MpTransportMode = 'supabase' | 'ws';
export const SUPABASE_REALTIME_URL = 'supabase://realtime';

export interface PeerState {
  peerId: string;
  userId: string;
  displayName: string;
  heroClass: string;
  level: number;
  x: number;
  y: number;
  flipX: boolean;
  anim: string;
  zone: string;
  floor: number;
  hp: number;
  maxHp: number;
  isHost?: boolean;
}

export interface MpClockSyncMessage {
  peerId: string;
  totalGameMinutes: number;
  force?: boolean;
  ts: number;
}

export interface MpChatMessage {
  peerId: string;
  displayName: string;
  text: string;
  ts: number;
}

export interface ActiveRoomRecord {
  room_code: string;
  host_name: string;
  room_name: string;
  ws_url: string;
  player_count: number;
  max_players: number;
  last_heartbeat: string;
}

export type MpServerMsg =
  | { type: 'welcome'; peerId: string; roomCode: string; peers: PeerState[]; maxPlayers: number }
  | { type: 'peer_join'; peer: PeerState }
  | { type: 'peer_state'; peer: PeerState }
  | { type: 'peer_leave'; peerId: string }
  | { type: 'chat'; peerId: string; displayName: string; text: string; ts: number }
  | { type: 'clock'; peerId: string; totalGameMinutes: number; force?: boolean; ts: number }
  | { type: 'pong'; ts: number }
  | { type: 'error'; message: string };

/**
 * Checks whether two players share the same playable map instance.
 * Havenfall Town is shared across tower floors 1..100; only floor 99 is the indoor Guild Hall.
 */
export function isSameMultiplayerMap(
  zoneA: string,
  floorA: number,
  zoneB: string,
  floorB: number,
): boolean {
  if (zoneA !== zoneB) return false;
  if (zoneA === 'TOWN') {
    return (floorA === 99) === (floorB === 99);
  }
  return floorA === floorB;
}

const MP_HOST_STORAGE_KEY = 'aether_spire_mp_host_url';

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SPIRE-${suffix}`;
}

export function getDefaultMpWsUrl(): string {
  if (typeof window === 'undefined') return 'ws://127.0.0.1:3001';
  try {
    const saved = window.localStorage.getItem(MP_HOST_STORAGE_KEY);
    if (saved && /^wss?:\/\//.test(saved)) return saved;
  } catch {
    // Ignore storage error
  }
  const host = window.location.hostname || '127.0.0.1';
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${host}:3001`;
}

export function saveMpWsUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = url.trim();
    if (/^wss?:\/\//.test(clean)) window.localStorage.setItem(MP_HOST_STORAGE_KEY, clean);
  } catch {
    // Ignore storage error
  }
}

export function parseServerMessage(raw: string): MpServerMsg | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    const t = obj.type;
    if (t === 'welcome' && typeof obj.peerId === 'string' && typeof obj.roomCode === 'string' && Array.isArray(obj.peers)) {
      return {
        type: 'welcome',
        peerId: obj.peerId,
        roomCode: obj.roomCode,
        peers: obj.peers as PeerState[],
        maxPlayers: Number(obj.maxPlayers) || 8,
      };
    }
    if ((t === 'peer_join' || t === 'peer_state') && obj.peer && typeof obj.peer === 'object') {
      return { type: t, peer: obj.peer as PeerState };
    }
    if (t === 'peer_leave' && typeof obj.peerId === 'string') {
      return { type: 'peer_leave', peerId: obj.peerId };
    }
    if (t === 'chat' && typeof obj.peerId === 'string' && typeof obj.text === 'string') {
      return {
        type: 'chat',
        peerId: obj.peerId,
        displayName: typeof obj.displayName === 'string' ? obj.displayName : 'Adventurer',
        text: obj.text,
        ts: Number(obj.ts) || Date.now(),
      };
    }
    if (t === 'clock' && typeof obj.peerId === 'string' && typeof obj.totalGameMinutes === 'number' && Number.isFinite(obj.totalGameMinutes) && obj.totalGameMinutes >= 0) {
      return {
        type: 'clock',
        peerId: obj.peerId,
        totalGameMinutes: Math.floor(obj.totalGameMinutes),
        force: Boolean(obj.force),
        ts: Number(obj.ts) || Date.now(),
      };
    }
    if (t === 'pong') return { type: 'pong', ts: Number(obj.ts) || Date.now() };
    if (t === 'error' && typeof obj.message === 'string') return { type: 'error', message: obj.message };
    return null;
  } catch {
    return null;
  }
}
