import { MAX_DUNGEON_FLOOR, type WorldLayer, type ZoneId } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';

export interface RoutePortalTarget {
  readonly label: string;
  readonly zone: ZoneId;
  readonly floor: number;
  readonly spawnKey: 'center' | 'north' | 'south';
  readonly layer: WorldLayer;
  readonly tint: number;
}

export interface OverworldPortalPair {
  readonly south: RoutePortalTarget;
  readonly north: RoutePortalTarget;
}

export type SettlementStyle = 'walled_town' | 'wood_village' | 'grand_city';

/** Smooth climate band index — adjacent Overworld regions may differ by at most 1 step (no desert<->snow whiplash). */
const BIOME_CLIMATE_BAND: Readonly<Record<BiomeId, number>> = {
  emerald_forest: 2,
  azure_coast: 2,
  ashen_ruins: 3,
  shadow_cavern: 3,
  crystal_grotto: 3,
  frost_sanctum: 5,
};

export function areClimatesCompatible(a: BiomeId, b: BiomeId): boolean {
  return Math.abs(BIOME_CLIMATE_BAND[a] - BIOME_CLIMATE_BAND[b]) <= 1;
}

export function getSettlementStyle(townFloor: number): SettlementStyle {
  if (townFloor >= 8) return 'grand_city';
  if (townFloor >= 4) return 'wood_village';
  return 'walled_town';
}

/**
 * Architectural boundary separating the two halves of Aether Spire:
 * - 'overworld': 3 distinct settlements + 7 unique wilderness maps
 *                (Havenfall <-> 3 maps <-> Timberbrook <-> 4 maps <-> Ironhaven Citadel).
 * - 'dungeon':   the 100-floor dungeon dedicated purely to loot/gold/upgrade grinding, traps & bosses.
 */
export function resolveWorldLayer(zone: ZoneId, floor: number, explicitLayer?: WorldLayer): WorldLayer {
  if (zone === 'TOWN') return 'overworld';
  if (zone === 'BOSS_ARENA') return 'dungeon';
  if (explicitLayer) return explicitLayer;
  if (zone === 'FIELD' && floor > 7) return 'dungeon';
  return 'overworld';
}

export function isOverworldZone(zone: ZoneId, floor: number, explicitLayer?: WorldLayer): boolean {
  return resolveWorldLayer(zone, floor, explicitLayer) === 'overworld';
}

export function isDungeonZone(zone: ZoneId, floor: number, explicitLayer?: WorldLayer): boolean {
  return resolveWorldLayer(zone, floor, explicitLayer) === 'dungeon';
}

export function clampDungeonFloor(floor: number): number {
  if (!Number.isFinite(floor)) return 1;
  return Math.max(1, Math.min(MAX_DUNGEON_FLOOR, Math.floor(floor)));
}

/** Walkable south/north portals across the 7 Overworld route maps (3 between villages, 4 to Grand City). */
export function getOverworldFieldPortals(floor: number): OverworldPortalPair {
  switch (floor) {
    case 1:
      return {
        south: { label: 'Về Làng Havenfall', zone: 'TOWN', floor: 1, spawnKey: 'north', layer: 'overworld', tint: 0x22d3ee },
        north: { label: 'Sang Thung Lũng Sương Sớm', zone: 'FIELD', floor: 2, spawnKey: 'south', layer: 'overworld', tint: 0x4ade80 },
      };
    case 2:
      return {
        south: { label: 'Về Rừng Sâu Lục Bảo', zone: 'FIELD', floor: 1, spawnKey: 'north', layer: 'overworld', tint: 0x4ade80 },
        north: { label: 'Sang Đồi Gai Cổ Thụ', zone: 'FIELD', floor: 3, spawnKey: 'south', layer: 'overworld', tint: 0x84cc16 },
      };
    case 3:
      return {
        south: { label: 'Về Thung Lũng Sương Sớm', zone: 'FIELD', floor: 2, spawnKey: 'north', layer: 'overworld', tint: 0x4ade80 },
        north: { label: 'Vào Làng Gỗ Timberbrook', zone: 'TOWN', floor: 4, spawnKey: 'south', layer: 'overworld', tint: 0xfacc15 },
      };
    case 4:
      return {
        south: { label: 'Về Làng Gỗ Timberbrook', zone: 'TOWN', floor: 4, spawnKey: 'north', layer: 'overworld', tint: 0xfacc15 },
        north: { label: 'Sang Bến Đá Sông Xanh', zone: 'FIELD', floor: 5, spawnKey: 'south', layer: 'overworld', tint: 0x38bdf8 },
      };
    case 5:
      return {
        south: { label: 'Về Đồng Cỏ Hổ Phách', zone: 'FIELD', floor: 4, spawnKey: 'north', layer: 'overworld', tint: 0xf59e0b },
        north: { label: 'Sang Chân Đồi Sắt', zone: 'FIELD', floor: 6, spawnKey: 'south', layer: 'overworld', tint: 0xf97316 },
      };
    case 6:
      return {
        south: { label: 'Về Bến Đá Sông Xanh', zone: 'FIELD', floor: 5, spawnKey: 'north', layer: 'overworld', tint: 0x38bdf8 },
        north: { label: 'Sang Đại Lộ Hoàng Gia', zone: 'FIELD', floor: 7, spawnKey: 'south', layer: 'overworld', tint: 0xeab308 },
      };
    default:
      return {
        south: { label: 'Về Chân Đồi Sắt', zone: 'FIELD', floor: 6, spawnKey: 'north', layer: 'overworld', tint: 0xf97316 },
        north: { label: 'Vào Thành Phố Ironhaven', zone: 'TOWN', floor: 8, spawnKey: 'south', layer: 'overworld', tint: 0xc084fc },
      };
  }
}

export function getTownRoadPortals(townFloor: number): { north?: RoutePortalTarget; south?: RoutePortalTarget } {
  const style = getSettlementStyle(townFloor);
  if (style === 'grand_city') {
    return {
      south: { label: 'Ra Đại Lộ Hoàng Gia', zone: 'FIELD', floor: 7, spawnKey: 'north', layer: 'overworld', tint: 0xeab308 },
    };
  }
  if (style === 'wood_village') {
    return {
      south: { label: 'Về Đồi Gai Cổ Thụ', zone: 'FIELD', floor: 3, spawnKey: 'north', layer: 'overworld', tint: 0x84cc16 },
      north: { label: 'Ra Đồng Cỏ Hổ Phách', zone: 'FIELD', floor: 4, spawnKey: 'south', layer: 'overworld', tint: 0xf59e0b },
    };
  }
  return {
    north: { label: 'Ra Rừng Sâu Lục Bảo', zone: 'FIELD', floor: 1, spawnKey: 'south', layer: 'overworld', tint: 0x86efac },
  };
}

export function getOverworldZoneTitle(zone: ZoneId, floor: number): string {
  if (zone === 'TOWN') {
    const style = getSettlementStyle(floor);
    if (style === 'grand_city') return 'Thành Phố Ironhaven';
    if (style === 'wood_village') return 'Làng Gỗ Timberbrook';
    return 'Làng Thành Havenfall';
  }
  const names: Readonly<Record<number, string>> = {
    1: 'Rừng Sâu Lục Bảo',
    2: 'Thung Lũng Sương Sớm',
    3: 'Đồi Gai Cổ Thụ',
    4: 'Đồng Cỏ Hổ Phách',
    5: 'Bến Đá Sông Xanh',
    6: 'Chân Đồi Sắt',
    7: 'Đại Lộ Hoàng Gia',
  };
  return names[floor] ?? `Vùng Hoang Dã ${floor}`;
}
