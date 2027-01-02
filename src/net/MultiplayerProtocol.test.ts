import { describe, expect, it } from 'vitest';
import { isSameMultiplayerMap, normalizeRoomCode, parseServerMessage } from './MultiplayerProtocol';

describe('MultiplayerProtocol', () => {
  it('normalizes room codes safely', () => {
    expect(normalizeRoomCode(' spire-ab12! ')).toBe('SPIRE-AB12');
    expect(normalizeRoomCode('a@b#c$d')).toBe('ABCD');
    expect(normalizeRoomCode('x'.repeat(40)).length).toBe(24);
  });

  it('parses valid welcome, peer_state, chat, and error messages', () => {
    const w = parseServerMessage(
      JSON.stringify({ type: 'welcome', peerId: 'p_1', roomCode: 'SPIRE-1234', peers: [], maxPlayers: 8 }),
    );
    expect(w).toEqual({
      type: 'welcome',
      peerId: 'p_1',
      roomCode: 'SPIRE-1234',
      peers: [],
      maxPlayers: 8,
    });

    const c = parseServerMessage(
      JSON.stringify({ type: 'chat', peerId: 'p_2', displayName: 'Lyra', text: 'Hello!', ts: 100 }),
    );
    expect(c).toEqual({ type: 'chat', peerId: 'p_2', displayName: 'Lyra', text: 'Hello!', ts: 100 });

    expect(parseServerMessage('not json')).toBeNull();
    expect(parseServerMessage(JSON.stringify({ type: 'unknown' }))).toBeNull();

    const clk = parseServerMessage(
      JSON.stringify({ type: 'clock', peerId: 'p_1', totalGameMinutes: 900, force: true, ts: 200 }),
    );
    expect(clk).toEqual({ type: 'clock', peerId: 'p_1', totalGameMinutes: 900, force: true, ts: 200 });
    expect(parseServerMessage(JSON.stringify({ type: 'clock', peerId: 'p_1', totalGameMinutes: -1 }))).toBeNull();
  });

  it('matches TOWN across outdoor floors while separating Guild Hall (99) and FIELD floors', () => {
    expect(isSameMultiplayerMap('TOWN', 1, 'TOWN', 3)).toBe(true);
    expect(isSameMultiplayerMap('TOWN', 1, 'TOWN', 99)).toBe(false);
    expect(isSameMultiplayerMap('TOWN', 99, 'TOWN', 99)).toBe(true);
    expect(isSameMultiplayerMap('FIELD', 1, 'FIELD', 2)).toBe(false);
    expect(isSameMultiplayerMap('FIELD', 2, 'FIELD', 2)).toBe(true);
    expect(isSameMultiplayerMap('TOWN', 1, 'FIELD', 1)).toBe(false);
  });

  it('parses party and xp_share messages safely', () => {
    const partyMsg = parseServerMessage(
      JSON.stringify({
        type: 'party',
        party: {
          action: 'sync',
          partyId: 'PTY-1234',
          fromPeerId: 'p_1',
          fromName: 'Kirito',
          leaderPeerId: 'p_1',
          memberPeerIds: ['p_1', 'p_2'],
          ts: 500,
        },
      }),
    );
    expect(partyMsg).toEqual({
      type: 'party',
      party: {
        action: 'sync',
        partyId: 'PTY-1234',
        fromPeerId: 'p_1',
        fromName: 'Kirito',
        toPeerId: undefined,
        leaderPeerId: 'p_1',
        memberPeerIds: ['p_1', 'p_2'],
        ts: 500,
      },
    });
    expect(parseServerMessage(JSON.stringify({ type: 'party', party: { action: 'invalid', partyId: 'X', fromPeerId: 'p_1' } }))).toBeNull();

    const xpMsg = parseServerMessage(
      JSON.stringify({
        type: 'xp_share',
        xp: {
          eventId: 'ev_1',
          partyId: 'PTY-1234',
          peerId: 'p_1',
          killerName: 'Kirito',
          baseXp: 120,
          zone: 'FIELD',
          floor: 2,
          sourceKind: 'elite',
          ts: 900,
        },
      }),
    );
    expect(xpMsg).toEqual({
      type: 'xp_share',
      xp: {
        eventId: 'ev_1',
        partyId: 'PTY-1234',
        peerId: 'p_1',
        killerName: 'Kirito',
        baseXp: 120,
        zone: 'FIELD',
        floor: 2,
        sourceKind: 'elite',
        ts: 900,
      },
    });
    expect(parseServerMessage(JSON.stringify({ type: 'xp_share', xp: { eventId: 'e', partyId: 'p', peerId: 'a', baseXp: 0, zone: 'FIELD', floor: 1 } }))).toBeNull();
  });
});
