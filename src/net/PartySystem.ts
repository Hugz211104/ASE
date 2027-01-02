import { MultiplayerClient } from './MultiplayerClient';
import {
  computeKillerPartyBonusXp,
  computeSharedXpForMember,
  MAX_PARTY_SIZE,
  PartyController,
  type PartyInvite,
  type PartyNotice,
  type PartyTransportAdapter,
} from './PartyModel';

export {
  computeKillerPartyBonusXp,
  computeSharedXpForMember,
  MAX_PARTY_SIZE,
  PartyController,
  type PartyInvite,
  type PartyNotice,
  type PartyTransportAdapter,
};

export const PartySystem = new PartyController(MultiplayerClient);
