import type { TileCoord } from '../../config/constants';

export type NpcActivity =
  | 'sleep'
  | 'wake'
  | 'travel'
  | 'work'
  | 'rest'
  | 'socialize'
  | 'patrol'
  | 'return_home';

export interface NpcScheduleEntry {
  readonly id: string;
  /** Inclusive start minute of day (0..1439) */
  readonly startMinute: number;
  /** Exclusive end minute of day (1..1440); may wrap past midnight if endMinute <= startMinute */
  readonly endMinute: number;
  readonly activity: NpcActivity;
  readonly regionId: string;
  readonly destination: TileCoord;
  /** Authored collision-free waypoints from previous area to destination */
  readonly waypoints?: readonly TileCoord[];
  readonly isShopOpen?: boolean;
  readonly statusText: string;
}

export interface NpcScheduleDefinition {
  readonly npcId: string;
  readonly displayName: string;
  readonly role: 'blacksmith' | 'guild_receptionist' | 'innkeeper' | 'town_guard' | 'angler' | 'bard';
  readonly regionId: string;
  readonly homeLocation: TileCoord;
  readonly workplaceLocation: TileCoord;
  readonly tint: number;
  readonly moveSpeedPxPerSec: number;
  /** Only appears during active World Events or seasonal festival days. */
  readonly eventOnly?: boolean;
  readonly schedule: readonly NpcScheduleEntry[];
}

export interface NpcRuntimeState {
  readonly npcId: string;
  readonly regionId: string;
  x: number;
  y: number;
  currentEntryId: string;
  activity: NpcActivity;
  destination: TileCoord;
  waypointQueue: TileCoord[];
  moving: boolean;
  pausedByInteraction: boolean;
  isShopOpen: boolean;
  statusText: string;
}
