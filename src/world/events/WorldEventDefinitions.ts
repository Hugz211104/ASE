import { REGION_IDS } from '../RegionTypes';
import type { WorldEventDefinition } from './WorldEventTypes';

const ED = REGION_IDS.emeraldDeepwood;

export const DEFAULT_WORLD_EVENT_DEFINITIONS: readonly WorldEventDefinition[] = [
  {
    id: 'evt_deepwood_migration',
    name: 'Di Cư Quái Rừng',
    description: 'Một phần đàn quái đang di chuyển giữa các sinh cảnh trong Rừng Sâu Lục Bảo.',
    type: 'monster_migration',
    regionId: ED,
    allowedBiomes: ['emerald_forest', 'azure_coast', 'shadow_cavern', 'ashen_ruins'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['dawn', 'day', 'sunset'],
      durationMinutes: 120,
      cooldownMinutes: 240,
      minWeight: 30,
    },
    effect: {
      kind: 'monster_migration',
      migrationPairs: [
        ['camp_sw', 'camp_se'],
        ['camp_em', 'camp_sw'],
        ['camp_se', 'camp_em'],
      ],
    },
  },
  {
    id: 'evt_deepwood_bloom',
    name: 'Bùng Nổ Tài Nguyên',
    description: 'Mạch quặng và thảo dược quý mọc rộ dọc thung lũng Rừng Sâu.',
    type: 'resource_bloom',
    regionId: ED,
    allowedBiomes: ['emerald_forest', 'azure_coast', 'crystal_grotto'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['dawn', 'day'],
      durationMinutes: 180,
      cooldownMinutes: 300,
      minWeight: 30,
    },
    effect: {
      kind: 'resource_bloom',
      bloomNodes: [
        { nodeId: 'bloom_ore_meadow', kind: 'ore', tx: 30, ty: 44 },
        { nodeId: 'bloom_herb_meadow', kind: 'herb', tx: 34, ty: 42 },
        { nodeId: 'bloom_ore_creek', kind: 'ore', tx: 46, ty: 34 },
      ],
    },
  },
  {
    id: 'evt_deepwood_arcane_fog',
    name: 'Sương Mù Cổ Ngữ',
    description: 'Màn sương ma thuật bao phủ Rừng Sâu Lục Bảo trong thời gian ngắn.',
    type: 'arcane_fog',
    regionId: ED,
    allowedBiomes: ['emerald_forest', 'shadow_cavern', 'crystal_grotto', 'ashen_ruins', 'frost_sanctum'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['dawn', 'sunset', 'night'],
      durationMinutes: 120,
      cooldownMinutes: 240,
      minWeight: 25,
    },
    effect: {
      kind: 'arcane_fog',
      weatherOverride: 'mystic_fog',
    },
  },
  {
    id: 'evt_deepwood_elite_hunt',
    name: 'Săn Tinh Anh Cổ Thụ',
    description: 'Thủ lĩnh tinh Anh xuất hiện tại Rừng Cổ Thụ — hạ gục trước khi sự kiện kết thúc!',
    type: 'elite_hunt',
    regionId: ED,
    allowedBiomes: ['emerald_forest', 'shadow_cavern', 'ashen_ruins', 'frost_sanctum'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['day', 'sunset', 'night'],
      durationMinutes: 180,
      cooldownMinutes: 360,
      minWeight: 20,
    },
    effect: {
      kind: 'elite_hunt',
      eliteCampId: 'camp_elite',
    },
  },
  {
    id: 'evt_meadow_slime_swarm',
    name: 'Đàn Slime Tràn Đồng',
    description: 'Một đợt Slime Lục Bảo tràn ra cánh đồng ngoài cổng thành Havenfall.',
    type: 'monster_migration',
    regionId: ED,
    allowedBiomes: ['emerald_forest'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['dawn', 'day'],
      durationMinutes: 120,
      cooldownMinutes: 240,
      minWeight: 25,
    },
    effect: {
      kind: 'monster_migration',
      migrationPairs: [['camp_sw', 'camp_em']],
    },
  },
  {
    id: 'evt_wolf_pack_hunt',
    name: 'Sói Hoang Săn Đêm',
    description: 'Bầy Sói Hoang tụ tập tuần tra dọc đường nối Havenfall – Ironhaven.',
    type: 'elite_hunt',
    regionId: REGION_IDS.wolfHollow,
    allowedBiomes: ['emerald_forest'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['sunset', 'night'],
      durationMinutes: 150,
      cooldownMinutes: 300,
      minWeight: 25,
    },
    effect: {
      kind: 'elite_hunt',
      eliteCampId: 'camp_elite',
    },
  },
  {
    id: 'evt_snake_nest_awakening',
    name: 'Ổ Rắn Độc Thức Tỉnh',
    description: 'Độc chướng lan quanh đầm lầy, rắn và rết bò ra gần các mỏ tài nguyên.',
    type: 'arcane_fog',
    regionId: REGION_IDS.wolfHollow,
    allowedBiomes: ['emerald_forest', 'shadow_cavern'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['dawn', 'sunset', 'night'],
      durationMinutes: 140,
      cooldownMinutes: 260,
      minWeight: 22,
    },
    effect: {
      kind: 'arcane_fog',
      weatherOverride: 'mystic_fog',
    },
  },
  {
    id: 'evt_orc_raiding_party',
    name: 'Đoàn Đột Kích Orc',
    description: 'Chiến binh Orc hành quân qua Thảo Nguyên hướng về làng Ironhaven!',
    type: 'monster_migration',
    regionId: REGION_IDS.orcSteppes,
    allowedBiomes: ['ashen_ruins', 'emerald_forest'],
    requiresDiscoveredRegion: false,
    schedule: {
      allowedPhases: ['day', 'sunset'],
      durationMinutes: 180,
      cooldownMinutes: 320,
      minWeight: 24,
    },
    effect: {
      kind: 'monster_migration',
      migrationPairs: [['camp_sw', 'camp_se']],
    },
  },
];
