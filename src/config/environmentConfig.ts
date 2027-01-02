import type { ZoneId } from './constants';

export type BiomeId =
  | 'emerald_forest'
  | 'azure_coast'
  | 'shadow_cavern'
  | 'crystal_grotto'
  | 'ashen_ruins'
  | 'frost_sanctum';

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export type WeatherType =
  | 'clear_sun'
  | 'rain'
  | 'thunderstorm'
  | 'tornado'
  | 'blizzard'
  | 'mystic_fog';

export interface EnvironmentState {
  biomeId: BiomeId;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
}

export interface BiomeConfig {
  readonly id: BiomeId;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly icon: string;
  readonly color: string;
  readonly isUnderground: boolean;
  readonly floorKey: string;
  readonly floorAltKey: string;
  readonly pathKey: string;
  readonly borderKey: string;
  readonly treeKey: string;
  readonly pillarKey: string;
  readonly minimapFloorColor: number;
  readonly minimapPathColor: number;
  readonly ambientA: number;
  readonly ambientB: number;
  readonly preferredWeathers: readonly WeatherType[];
  readonly preferredTimes: readonly TimeOfDay[];
}

export const ALL_BIOME_IDS: readonly BiomeId[] = [
  'emerald_forest',
  'azure_coast',
  'shadow_cavern',
  'crystal_grotto',
  'ashen_ruins',
  'frost_sanctum',
];

export const ALL_TIMES: readonly TimeOfDay[] = ['dawn', 'day', 'dusk', 'night'];

export const ALL_WEATHERS: readonly WeatherType[] = [
  'clear_sun',
  'rain',
  'thunderstorm',
  'tornado',
  'blizzard',
  'mystic_fog',
];

export const BIOME_CONFIGS: Record<BiomeId, BiomeConfig> = {
  emerald_forest: {
    id: 'emerald_forest',
    nameVi: 'Rừng Sâu Lục Bảo',
    nameEn: 'Emerald Deepwood',
    icon: '🌲',
    color: '#4ade80',
    isUnderground: false,
    floorKey: 'grass_tile_01',
    floorAltKey: 'grass_flower_01',
    pathKey: 'dirt_path_01',
    borderKey: 'tree_obstacle',
    treeKey: 'tree_obstacle',
    pillarKey: 'rock_pillar',
    minimapFloorColor: 0x1e3b25,
    minimapPathColor: 0x7a6248,
    ambientA: 0x86efac,
    ambientB: 0xfef08a,
    preferredWeathers: ['clear_sun', 'rain', 'thunderstorm', 'tornado', 'mystic_fog'],
    preferredTimes: ['dawn', 'day', 'dusk', 'night'],
  },
  azure_coast: {
    id: 'azure_coast',
    nameVi: 'Bờ Biển Xanh Ngọc',
    nameEn: 'Azure Coastline',
    icon: '🏖️',
    color: '#38bdf8',
    isUnderground: false,
    floorKey: 'env_sand_tile',
    floorAltKey: 'env_sand_shell',
    pathKey: 'env_boardwalk',
    borderKey: 'env_ocean_water',
    treeKey: 'env_palm_tree',
    pillarKey: 'env_sea_rock',
    minimapFloorColor: 0x6b5b36,
    minimapPathColor: 0xa6895b,
    ambientA: 0x7dd3fc,
    ambientB: 0xfef08a,
    preferredWeathers: ['clear_sun', 'rain', 'thunderstorm', 'tornado'],
    preferredTimes: ['dawn', 'day', 'dusk', 'night'],
  },
  shadow_cavern: {
    id: 'shadow_cavern',
    nameVi: 'Hang Tối Cổ Xưa',
    nameEn: 'Shadow Cavern',
    icon: '🕳️',
    color: '#94a3b8',
    isUnderground: true,
    floorKey: 'env_cave_floor',
    floorAltKey: 'env_cave_moss',
    pathKey: 'env_cave_path',
    borderKey: 'env_cave_wall',
    treeKey: 'env_stalagmite',
    pillarKey: 'rock_pillar',
    minimapFloorColor: 0x1f2430,
    minimapPathColor: 0x475569,
    ambientA: 0x94a3b8,
    ambientB: 0xf97316,
    preferredWeathers: ['mystic_fog', 'rain', 'thunderstorm'],
    preferredTimes: ['night', 'dusk'],
  },
  crystal_grotto: {
    id: 'crystal_grotto',
    nameVi: 'Hang Thạch Anh',
    nameEn: 'Quartz Crystal Grotto',
    icon: '💎',
    color: '#c084fc',
    isUnderground: true,
    floorKey: 'env_crystal_floor',
    floorAltKey: 'env_crystal_vein',
    pathKey: 'env_crystal_path',
    borderKey: 'env_crystal_wall',
    treeKey: 'env_quartz_spire',
    pillarKey: 'env_quartz_cluster',
    minimapFloorColor: 0x24193d,
    minimapPathColor: 0x5b3d8c,
    ambientA: 0x67e8f9,
    ambientB: 0xe879f9,
    preferredWeathers: ['mystic_fog', 'blizzard', 'clear_sun'],
    preferredTimes: ['night', 'dawn'],
  },
  ashen_ruins: {
    id: 'ashen_ruins',
    nameVi: 'Phế Tích Tro Tàn',
    nameEn: 'Ashen Volcanic Ruins',
    icon: '🌋',
    color: '#fb923c',
    isUnderground: false,
    floorKey: 'env_ash_floor',
    floorAltKey: 'env_lava_crack',
    pathKey: 'env_ash_path',
    borderKey: 'env_obsidian_wall',
    treeKey: 'env_charred_spire',
    pillarKey: 'env_lava_obelisk',
    minimapFloorColor: 0x2d1d1c,
    minimapPathColor: 0x5c3c34,
    ambientA: 0xfb923c,
    ambientB: 0xfef08a,
    preferredWeathers: ['mystic_fog', 'thunderstorm', 'tornado', 'clear_sun'],
    preferredTimes: ['dusk', 'night', 'dawn'],
  },
  frost_sanctum: {
    id: 'frost_sanctum',
    nameVi: 'Tuyết Lĩnh Cổ Thành',
    nameEn: 'Frostpeak Sanctum',
    icon: '❄️',
    color: '#67e8f9',
    isUnderground: false,
    floorKey: 'env_snow_floor',
    floorAltKey: 'env_ice_patch',
    pathKey: 'env_snow_path',
    borderKey: 'env_snow_pine',
    treeKey: 'env_snow_pine',
    pillarKey: 'env_ice_pillar',
    minimapFloorColor: 0x3b4f66,
    minimapPathColor: 0x7490ad,
    ambientA: 0xe0f2fe,
    ambientB: 0x67e8f9,
    preferredWeathers: ['blizzard', 'clear_sun', 'mystic_fog', 'tornado'],
    preferredTimes: ['dawn', 'day', 'night'],
  },
};

export interface TimeOfDayConfig {
  readonly id: TimeOfDay;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly icon: string;
  readonly color: string;
  readonly tintColor: number;
  readonly tintAlpha: number;
  readonly darknessAlpha: number;
  readonly torchRadiusPx: number;
  readonly sunRays: boolean;
}

export const TIME_CONFIGS: Record<TimeOfDay, TimeOfDayConfig> = {
  dawn: {
    id: 'dawn',
    nameVi: 'Bình Minh',
    nameEn: 'Dawn',
    icon: '🌅',
    color: '#fda4af',
    tintColor: 0xff9e7d,
    tintAlpha: 0.16,
    darknessAlpha: 0.14,
    torchRadiusPx: 140,
    sunRays: true,
  },
  day: {
    id: 'day',
    nameVi: 'Trời Sáng',
    nameEn: 'Daylight',
    icon: '☀️',
    color: '#fde047',
    tintColor: 0xfffbeb,
    tintAlpha: 0.04,
    darknessAlpha: 0,
    torchRadiusPx: 0,
    sunRays: true,
  },
  dusk: {
    id: 'dusk',
    nameVi: 'Hoàng Hôn',
    nameEn: 'Sunset',
    icon: '🌇',
    color: '#fb923c',
    tintColor: 0xea580c,
    tintAlpha: 0.22,
    darknessAlpha: 0.24,
    torchRadiusPx: 150,
    sunRays: true,
  },
  night: {
    id: 'night',
    nameVi: 'Trời Tối',
    nameEn: 'Night',
    icon: '🌙',
    color: '#818cf8',
    tintColor: 0x0f172a,
    tintAlpha: 0.24,
    darknessAlpha: 0.56,
    torchRadiusPx: 138,
    sunRays: false,
  },
};

export interface WeatherConfig {
  readonly id: WeatherType;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly icon: string;
  readonly color: string;
  readonly tintColor: number;
  readonly tintAlpha: number;
}

export const WEATHER_CONFIGS: Record<WeatherType, WeatherConfig> = {
  clear_sun: {
    id: 'clear_sun',
    nameVi: 'Quang Đãng',
    nameEn: 'Sunny Clear',
    icon: '☀️',
    color: '#fde047',
    tintColor: 0xfef08a,
    tintAlpha: 0.05,
  },
  rain: {
    id: 'rain',
    nameVi: 'Mưa Rào',
    nameEn: 'Rainfall',
    icon: '🌧️',
    color: '#38bdf8',
    tintColor: 0x1e3a5f,
    tintAlpha: 0.16,
  },
  thunderstorm: {
    id: 'thunderstorm',
    nameVi: 'Bão Sấm Sét',
    nameEn: 'Thunderstorm',
    icon: '⛈️',
    color: '#60a5fa',
    tintColor: 0x0f172a,
    tintAlpha: 0.26,
  },
  tornado: {
    id: 'tornado',
    nameVi: 'Lốc Xoáy',
    nameEn: 'Tornado Gale',
    icon: '🌪️',
    color: '#a7f3d0',
    tintColor: 0x1e293b,
    tintAlpha: 0.18,
  },
  blizzard: {
    id: 'blizzard',
    nameVi: 'Bão Tuyết',
    nameEn: 'Blizzard',
    icon: '❄️',
    color: '#bae6fd',
    tintColor: 0x93c5fd,
    tintAlpha: 0.15,
  },
  mystic_fog: {
    id: 'mystic_fog',
    nameVi: 'Sương Mù',
    nameEn: 'Mystic Fog',
    icon: '🌫️',
    color: '#cbd5e1',
    tintColor: 0x334155,
    tintAlpha: 0.2,
  },
};

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function rollRandomEnvironment(
  floor: number,
  zone: ZoneId,
  override?: Partial<EnvironmentState>,
): EnvironmentState {
  if (zone === 'TOWN') {
    return {
      biomeId: 'emerald_forest',
      timeOfDay: override?.timeOfDay ?? pick(['dawn', 'day', 'dusk', 'night'] as const),
      weather: override?.weather ?? pick(['clear_sun', 'clear_sun', 'rain', 'mystic_fog'] as const),
    };
  }
  const biomeId: BiomeId = override?.biomeId ?? ALL_BIOME_IDS[(Math.max(1, floor) - 1 + Math.floor(Math.random() * ALL_BIOME_IDS.length)) % ALL_BIOME_IDS.length];
  const bCfg = BIOME_CONFIGS[biomeId];
  const timeOfDay: TimeOfDay = override?.timeOfDay ?? pick(bCfg.preferredTimes);
  const weather: WeatherType = override?.weather ?? pick(bCfg.preferredWeathers);
  return { biomeId, timeOfDay, weather };
}
