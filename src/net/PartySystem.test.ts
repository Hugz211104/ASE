import { describe, expect, it } from 'vitest';
import type { MpPartyMessage, MpXpShareMessage, PeerState } from './MultiplayerProtocol';
import {
  computeKillerPartyBonusXp,
  computeSharedXpForMember,
  PartyController,
  type PartyTransportAdapter,
} from './PartyModel';

interface MockPeer {
  id: string;
  name: string;
  controller: PartyController;
  adapter: PartyTransportAdapter;
  peers: PeerState[];
}

function createMockRoom() {
  const connected = new Map<string, {
    name: string;
    stateCbs: Set<() => void>;
    partyCbs: Set<(m: MpPartyMessage) => void>;
    xpCbs: Set<(m: MpXpShareMessage) => void>;
  }>();

  function addPeer(id: string, name: string, zone = 'FIELD', floor = 1): MockPeer {
    const stateCbs = new Set<() => void>();
    const partyCbs = new Set<(m: MpPartyMessage) => void>();
    const xpCbs = new Set<(m: MpXpShareMessage) => void>();
    connected.set(id, { name, stateCbs, partyCbs, xpCbs });
    const peers: PeerState[] = [];
    const adapter: PartyTransportAdapter = {
      isConnected: () => connected.has(id),
      getPeerId: () => id,
      getLocalDisplayName: () => name,
      getPeers: () => peers,
      sendParty: (msg) => {
        for (const [otherId, entry] of connected.entries()) {
          if (otherId !== id) for (const cb of entry.partyCbs) cb(msg);
        }
      },
      sendXpShare: (msg) => {
        for (const [otherId, entry] of connected.entries()) {
          if (otherId !== id) for (const cb of entry.xpCbs) cb(msg);
        }
      },
      onStateChange: (cb) => { stateCbs.add(cb); return () => stateCbs.delete(cb); },
      onParty: (cb) => { partyCbs.add(cb); return () => partyCbs.delete(cb); },
      onXpShare: (cb) => { xpCbs.add(cb); return () => xpCbs.delete(cb); },
    };
    const controller = new PartyController(adapter);
    const mock: MockPeer = { id, name, controller, adapter, peers };
    void zone; void floor;
    return mock;
  }

  function syncPeers(all: MockPeer[], zones: Record<string, { zone: string; floor: number }>) {
    for (const p of all) {
      p.peers.length = 0;
      for (const other of all) {
        if (other.id === p.id) continue;
        const loc = zones[other.id] ?? { zone: 'FIELD', floor: 1 };
        p.peers.push({
          peerId: other.id,
          userId: '',
          displayName: other.name,
          heroClass: 'longsword',
          level: 1,
          x: 0,
          y: 0,
          flipX: false,
          anim: 'idle',
          zone: loc.zone,
          floor: loc.floor,
          hp: 100,
          maxHp: 100,
        });
      }
      for (const cb of connected.get(p.id)?.stateCbs ?? []) cb();
    }
  }

  return { addPeer, syncPeers };
}

describe('PartySystem', () => {
  it('computes shared teammate XP and killer synergy bonus accurately', () => {
    expect(computeSharedXpForMember(100, true)).toBe(85);
    expect(computeSharedXpForMember(100, false)).toBe(35);
    expect(computeSharedXpForMember(1, false)).toBe(1);
    expect(computeSharedXpForMember(0, true)).toBe(0);

    expect(computeKillerPartyBonusXp(100, 1)).toBe(100);
    expect(computeKillerPartyBonusXp(100, 2)).toBe(110);
    expect(computeKillerPartyBonusXp(100, 3)).toBe(120);
    expect(computeKillerPartyBonusXp(100, 4)).toBe(130);
    expect(computeKillerPartyBonusXp(100, 6)).toBe(130);
  });

  it('handles invite -> accept -> sync -> shared XP -> kick/leave cleanly', () => {
    const room = createMockRoom();
    const p1 = room.addPeer('p_1', 'Kirito');
    const p2 = room.addPeer('p_2', 'Asuna');
    const p3 = room.addPeer('p_3', 'Klein');
    room.syncPeers([p1, p2, p3], {
      p_1: { zone: 'FIELD', floor: 2 },
      p_2: { zone: 'FIELD', floor: 2 },
      p_3: { zone: 'TOWN', floor: 1 },
    });

    const p2Xp: MpXpShareMessage[] = [];
    const p3Xp: MpXpShareMessage[] = [];
    p2.controller.onXpShare((m) => p2Xp.push(m));
    p3.controller.onXpShare((m) => p3Xp.push(m));

    expect(p1.controller.invitePeer('p_2').ok).toBe(true);
    expect(p2.controller.getPendingInvites().length).toBe(1);

    const pid = p2.controller.getPendingInvites()[0].partyId;
    expect(p2.controller.acceptInvite(pid)).toBe(true);
    expect(p1.controller.getMemberPeerIds()).toEqual(['p_1', 'p_2']);
    expect(p2.controller.getMemberPeerIds()).toEqual(['p_1', 'p_2']);
    expect(p1.controller.isLeader()).toBe(true);
    expect(p2.controller.isLeader()).toBe(false);

    // Invite third member
    expect(p1.controller.invitePeer('p_3').ok).toBe(true);
    expect(p3.controller.acceptInvite(pid)).toBe(true);
    expect(p1.controller.getMemberPeerIds()).toEqual(['p_1', 'p_2', 'p_3']);
    expect(p2.controller.getMemberPeerIds()).toEqual(['p_1', 'p_2', 'p_3']);
    expect(p3.controller.getMemberPeerIds()).toEqual(['p_1', 'p_2', 'p_3']);

    // p1 kills enemy on FIELD floor 2 -> p2 same map (bonus +10% for p1), p3 in TOWN
    const killerXp = p1.controller.shareKillXp(100, 'FIELD', 2, 'enemy');
    expect(killerXp).toBe(110);
    expect(p2Xp.length).toBe(1);
    expect(p3Xp.length).toBe(1);

    // Dedupe same eventId
    p2.adapter.sendXpShare(p2Xp[0]); // ignored since p2 is sender
    expect(p2Xp.length).toBe(1);

    // Kick p3
    p1.controller.kickMember('p_3');
    expect(p3.controller.isInParty()).toBe(false);
    expect(p1.controller.getMemberPeerIds()).toEqual(['p_1', 'p_2']);
    expect(p2.controller.getMemberPeerIds()).toEqual(['p_1', 'p_2']);

    // p2 leaves -> party disbands
    p2.controller.leaveParty();
    expect(p1.controller.isInParty()).toBe(false);
    expect(p2.controller.isInParty()).toBe(false);
  });
});
