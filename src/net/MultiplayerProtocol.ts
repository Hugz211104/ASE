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

export type MpPartyAction = 'invite' | 'accept' | 'decline' | 'leave' | 'kick' | 'sync';

export interface MpPartyMessage {
  action: MpPartyAction;
  partyId: string;
  fromPeerId: string;
  fromName: string;
  toPeerId?: string;
  leaderPeerId?: string;
  memberPeerIds?: string[];
  ts: number;
}

export type MpXpSourceKind = 'enemy' | 'elite' | 'goblin' | 'boss';

export interface MpXpShareMessage {
  eventId: string;
  partyId: string;
  peerId: string;
  killerName: string;
  baseXp: number;
  zone: string;
  floor: number;
  sourceKind: MpXpSourceKind;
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
  | { type: 'party'; party: MpPartyMessage }
  | { type: 'xp_share'; xp: MpXpShareMessage }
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
    if (t === 'party' && obj.party && typeof obj.party === 'object') {
      const p = obj.party as Record<string, unknown>;
      const validActions = new Set<string>(['invite', 'accept', 'decline', 'leave', 'kick', 'sync']);
      if (typeof p.action === 'string' && validActions.has(p.action) && typeof p.partyId === 'string' && typeof p.fromPeerId === 'string') {
        const members = Array.isArray(p.memberPeerIds) ? p.memberPeerIds.filter((x): x is string => typeof x === 'string') : undefined;
        return {
          type: 'party',
          party: {
            action: p.action as MpPartyAction,
            partyId: p.partyId,
            fromPeerId: p.fromPeerId,
            fromName: typeof p.fromName === 'string' ? p.fromName : 'Adventurer',
            toPeerId: typeof p.toPeerId === 'string' ? p.toPeerId : undefined,
            leaderPeerId: typeof p.leaderPeerId === 'string' ? p.leaderPeerId : undefined,
            memberPeerIds: members,
            ts: Number(p.ts) || Date.now(),
          },
        };
      }
    }
    if (t === 'xp_share' && obj.xp && typeof obj.xp === 'object') {
      const x = obj.xp as Record<string, unknown>;
      const validSrc = new Set<string>(['enemy', 'elite', 'goblin', 'boss']);
      if (
        typeof x.eventId === 'string' &&
        typeof x.partyId === 'string' &&
        typeof x.peerId === 'string' &&
        typeof x.baseXp === 'number' &&
        Number.isFinite(x.baseXp) &&
        x.baseXp > 0 &&
        typeof x.zone === 'string' &&
        typeof x.floor === 'number'
      ) {
        return {
          type: 'xp_share',
          xp: {
            eventId: x.eventId,
            partyId: x.partyId,
            peerId: x.peerId,
            killerName: typeof x.killerName === 'string' ? x.killerName : 'Adventurer',
            baseXp: Math.floor(x.baseXp),
            zone: x.zone,
            floor: Math.floor(x.floor),
            sourceKind: (typeof x.sourceKind === 'string' && validSrc.has(x.sourceKind) ? x.sourceKind : 'enemy') as MpXpSourceKind,
            ts: Number(x.ts) || Date.now(),
          },
        };
      }
    }
    if (t === 'pong') return { type: 'pong', ts: Number(obj.ts) || Date.now() };
    if (t === 'error' && typeof obj.message === 'string') return { type: 'error', message: obj.message };
    return null;
  } catch {
    return null;
  }
}
