import http from 'node:http';
import os from 'node:os';
import { WebSocketServer } from 'ws';

const HOST = process.env.MP_HOST || '0.0.0.0';
const PORT = Number(process.env.MP_PORT || 3001);
const MAX_ROOM_PLAYERS = Math.max(2, Math.min(32, Number(process.env.MP_MAX_PLAYERS || 8)));
const HEARTBEAT_TIMEOUT_MS = 35_000;

/** @type {Map<string, Map<string, { ws: import('ws').WebSocket, state: object, lastSeen: number }>>} */
const rooms = new Map();
let peerSeq = 1;
const startedAt = Date.now();

function normalizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
}

function safeStr(raw, maxLen, fallback) {
  const s = String(raw || '').trim().slice(0, maxLen);
  return s || fallback;
}

function safeNum(raw, fallback, min, max) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sendJson(ws, payload) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(roomCode, payload, excludePeerId = null) {
  const room = rooms.get(roomCode);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const [pid, entry] of room.entries()) {
    if (excludePeerId && pid === excludePeerId) continue;
    if (entry.ws.readyState === 1) entry.ws.send(serialized);
  }
}

function getTotalPlayers() {
  let count = 0;
  for (const room of rooms.values()) count += room.size;
  return count;
}

function removePeer(roomCode, peerId) {
  if (!roomCode || !peerId) return;
  const room = rooms.get(roomCode);
  if (!room) return;
  const existed = room.delete(peerId);
  if (!existed) return;
  broadcast(roomCode, { type: 'peer_leave', peerId });
  if (room.size === 0) {
    rooms.delete(roomCode);
    console.log(`[MP] Room ${roomCode} closed (empty)`);
  }
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.url === '/health' || req.url === '/') {
    const roomSummary = [];
    for (const [code, members] of rooms.entries()) {
      roomSummary.push({ roomCode: code, players: members.size, maxPlayers: MAX_ROOM_PLAYERS });
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        rooms: rooms.size,
        players: getTotalPlayers(),
        uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
        roomList: roomSummary,
      }),
    );
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  let peerId = '';
  let roomCode = '';

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      sendJson(ws, { type: 'error', message: 'Invalid JSON message' });
      return;
    }
    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

    if (msg.type === 'ping') {
      if (roomCode && peerId) {
        const entry = rooms.get(roomCode)?.get(peerId);
        if (entry) entry.lastSeen = Date.now();
      }
      sendJson(ws, { type: 'pong', ts: Date.now() });
      return;
    }

    if (msg.type === 'join') {
      const nextCode = normalizeRoomCode(msg.roomCode);
      if (nextCode.length < 3) {
        sendJson(ws, { type: 'error', message: 'Mã phòng phải có tối thiểu 3 ký tự.' });
        return;
      }
      if (roomCode && peerId) {
        removePeer(roomCode, peerId);
      }
      let room = rooms.get(nextCode);
      if (!room) {
        room = new Map();
        rooms.set(nextCode, room);
      }
      if (room.size >= MAX_ROOM_PLAYERS) {
        sendJson(ws, { type: 'error', message: `Phòng ${nextCode} đã đầy (${MAX_ROOM_PLAYERS}/${MAX_ROOM_PLAYERS}).` });
        return;
      }

      roomCode = nextCode;
      peerId = `p_${peerSeq++}_${Math.random().toString(36).slice(2, 6)}`;
      const initialState = {
        peerId,
        userId: safeStr(msg.userId, 64, ''),
        displayName: safeStr(msg.displayName, 32, 'Adventurer'),
        heroClass: safeStr(msg.heroClass, 24, 'longsword'),
        level: safeNum(msg.level, 1, 1, 999),
        x: safeNum(msg.x, 480, -2000, 10000),
        y: safeNum(msg.y, 384, -2000, 10000),
        flipX: Boolean(msg.flipX),
        anim: safeStr(msg.anim, 16, 'idle'),
        zone: safeStr(msg.zone, 24, 'TOWN'),
        floor: safeNum(msg.floor, 1, 1, 999),
        hp: safeNum(msg.hp, 120, 0, 999999),
        maxHp: safeNum(msg.maxHp, 120, 1, 999999),
      };

      const existingPeers = [];
      for (const entry of room.values()) existingPeers.push(entry.state);

      room.set(peerId, { ws, state: initialState, lastSeen: Date.now() });
      sendJson(ws, {
        type: 'welcome',
        peerId,
        roomCode,
        peers: existingPeers,
        maxPlayers: MAX_ROOM_PLAYERS,
      });
      broadcast(roomCode, { type: 'peer_join', peer: initialState }, peerId);
      console.log(`[MP] + ${initialState.displayName} (${peerId}) joined ${roomCode} (${room.size}/${MAX_ROOM_PLAYERS})`);
      return;
    }

    if (!roomCode || !peerId) return;
    const entry = rooms.get(roomCode)?.get(peerId);
    if (!entry) return;
    entry.lastSeen = Date.now();

    if (msg.type === 'state') {
      const s = entry.state;
      s.x = safeNum(msg.x, s.x, -2000, 10000);
      s.y = safeNum(msg.y, s.y, -2000, 10000);
      s.flipX = Boolean(msg.flipX);
      s.anim = safeStr(msg.anim, 16, s.anim);
      s.zone = safeStr(msg.zone, 24, s.zone);
      s.floor = safeNum(msg.floor, s.floor, 1, 999);
      s.hp = safeNum(msg.hp, s.hp, 0, 999999);
      s.maxHp = safeNum(msg.maxHp, s.maxHp, 1, 999999);
      s.level = safeNum(msg.level, s.level, 1, 999);
      s.heroClass = safeStr(msg.heroClass, 24, s.heroClass);
      broadcast(roomCode, { type: 'peer_state', peer: s }, peerId);
      return;
    }

    if (msg.type === 'chat') {
      const text = safeStr(msg.text, 140, '');
      if (!text) return;
      broadcast(roomCode, {
        type: 'chat',
        peerId,
        displayName: entry.state.displayName,
        text,
        ts: Date.now(),
      });
      return;
    }

    if (msg.type === 'clock') {
      const totalGameMinutes = Math.floor(safeNum(msg.totalGameMinutes, 480, 0, 10_000_000));
      broadcast(
        roomCode,
        {
          type: 'clock',
          peerId,
          totalGameMinutes,
          force: Boolean(msg.force),
          ts: Date.now(),
        },
        peerId,
      );
      return;
    }

    if (msg.type === 'party' && msg.party && typeof msg.party === 'object') {
      const p = msg.party;
      const validActions = new Set(['invite', 'accept', 'decline', 'leave', 'kick', 'sync']);
      if (!validActions.has(p.action)) return;
      const party = {
        action: p.action,
        partyId: safeStr(p.partyId, 32, ''),
        fromPeerId: peerId,
        fromName: entry.state.displayName,
        toPeerId: p.toPeerId ? safeStr(p.toPeerId, 48, '') : undefined,
        leaderPeerId: p.leaderPeerId ? safeStr(p.leaderPeerId, 48, '') : undefined,
        memberPeerIds: Array.isArray(p.memberPeerIds)
          ? p.memberPeerIds.slice(0, 8).map((id) => safeStr(id, 48, '')).filter(Boolean)
          : undefined,
        ts: Date.now(),
      };
      if (!party.partyId) return;
      broadcast(roomCode, { type: 'party', party }, peerId);
      return;
    }

    if (msg.type === 'xp_share' && msg.xp && typeof msg.xp === 'object') {
      const x = msg.xp;
      const validSrc = new Set(['enemy', 'elite', 'goblin', 'boss']);
      const xp = {
        eventId: safeStr(x.eventId, 48, ''),
        partyId: safeStr(x.partyId, 32, ''),
        peerId,
        killerName: entry.state.displayName,
        baseXp: Math.floor(safeNum(x.baseXp, 0, 1, 100_000)),
        zone: safeStr(x.zone, 24, 'FIELD'),
        floor: Math.floor(safeNum(x.floor, 1, 1, 999)),
        sourceKind: validSrc.has(x.sourceKind) ? x.sourceKind : 'enemy',
        ts: Date.now(),
      };
      if (!xp.eventId || !xp.partyId || xp.baseXp <= 0) return;
      broadcast(roomCode, { type: 'xp_share', xp }, peerId);
    }
  });

  ws.on('close', () => {
    if (roomCode && peerId) {
      console.log(`[MP] - ${peerId} left ${roomCode}`);
      removePeer(roomCode, peerId);
    }
  });

  ws.on('error', () => {
    if (roomCode && peerId) removePeer(roomCode, peerId);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    for (const [pid, entry] of room.entries()) {
      if (now - entry.lastSeen > HEARTBEAT_TIMEOUT_MS) {
        try {
          entry.ws.terminate();
        } catch {
          // ignore
        }
        removePeer(code, pid);
      }
    }
  }
}, 10_000).unref();

server.listen(PORT, HOST, () => {
  console.log(`\n=== Aether Spire Multiplayer Host listening on ${HOST}:${PORT} ===`);
  console.log(`  Local WS   : ws://127.0.0.1:${PORT}`);
  console.log(`  Health API : http://127.0.0.1:${PORT}/health`);
  const nets = os.networkInterfaces();
  for (const [name, addrs] of Object.entries(nets)) {
    for (const addr of addrs || []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        console.log(`  ${name.padEnd(10)} : ws://${addr.address}:${PORT}   (Game: http://${addr.address}:5173)`);
      }
    }
  }
  console.log('==============================================================\n');
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    console.log(`[MP] Shutting down (${sig})...`);
    wss.close(() => {
      server.close(() => process.exit(0));
    });
  });
}
