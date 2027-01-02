import { describe, expect, it } from 'vitest';
import { normalizeRoomCode, parseServerMessage } from './MultiplayerProtocol';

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
  });
});
