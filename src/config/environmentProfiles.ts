import type { ZoneId } from './constants';
import type { BiomeId, WeatherType } from './environmentConfig';

export type ParticleDensityLevel = 'disabled' | 'low' | 'medium' | 'high';

export const DENSITY_MULTIPLIER: Record<ParticleDensityLevel, number> = {
  disabled: 0,
  low: 0.5,
  medium: 1.0,
  high: 1.6,
};

export interface EnvironmentProfile {
  readonly id: 'havenfall' | 'emerald_deepwood' | 'dungeon_arena';
  readonly label: string;
  readonly ambientVfx: readonly string[];
  readonly nightAmbientVfx: readonly string[];
  readonly weatherEffects: Partial<Record<WeatherType, string>>;
  readonly allowAuroraAtNight?: boolean;
  readonly musicTrack?: string;
  readonly ambienceTrack?: string;
  readonly particleDensity: number;
  readonly environmentTint?: number;
}

export const ENVIRONMENT_PROFILES: Record<EnvironmentProfile['id'], EnvironmentProfile> = {
  havenfall: {
    id: 'havenfall',
    label: 'Havenfall Sanctuary',
    ambientVfx: ['w1_env_light_motes', 'w1_env_pollen'],
    nightAmbientVfx: ['w1_env_fireflies', 'w1_env_light_motes'],
    weatherEffects: {
      rain: 'w1_wx_rain',
      thunderstorm: 'w1_wx_heavy_rain',
      mystic_fog: 'w1_wx_fog',
    },
    musicTrack: 'w1_bgm_havenfall',
    ambienceTrack: 'w1_amb_hearth',
    particleDensity: 0.85,
    environmentTint: 0xffe8c2,
  },
  emerald_deepwood: {
    id: 'emerald_deepwood',
    label: 'Emerald Deepwood',
    ambientVfx: ['w1_env_leaves', 'w1_env_pollen', 'w1_env_light_motes'],
    nightAmbientVfx: ['w1_env_fireflies', 'w1_env_pollen', 'w1_env_leaves'],
    weatherEffects: {
      rain: 'w1_wx_rain',
      thunderstorm: 'w1_wx_heavy_rain',
      mystic_fog: 'w1_wx_fog',
      blizzard: 'w1_wx_snow',
    },
    allowAuroraAtNight: true,
    musicTrack: 'w1_bgm_deepwood',
    ambienceTrack: undefined,
    particleDensity: 1.0,
    environmentTint: 0xd9f99d,
  },
  dungeon_arena: {
    id: 'dungeon_arena',
    label: 'Ancient Dungeon & Boss Sanctum',
    ambientVfx: ['w1_env_light_motes'],
    nightAmbientVfx: ['w1_env_light_motes'],
    weatherEffects: {
      mystic_fog: 'w1_wx_fog',
      blizzard: 'w1_wx_snow',
    },
    musicTrack: undefined, // Uses procedural BgmSynth (BOSS / DUNGEON) for crisp boss combat
    ambienceTrack: undefined,
    particleDensity: 0.45,
    environmentTint: 0xcbd5e1,
  },
};

export function resolveEnvironmentProfile(zone: ZoneId, biomeId: BiomeId): EnvironmentProfile {
  if (zone === 'TOWN') return ENVIRONMENT_PROFILES.havenfall;
  if (zone === 'BOSS_ARENA') return ENVIRONMENT_PROFILES.dungeon_arena;
  if (biomeId === 'shadow_cavern' || biomeId === 'crystal_grotto') {
    return ENVIRONMENT_PROFILES.dungeon_arena;
  }
  return ENVIRONMENT_PROFILES.emerald_deepwood;
}
