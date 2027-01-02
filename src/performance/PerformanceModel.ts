export type QualityTier = 'high' | 'balanced' | 'low';
export type QualityMode = 'auto' | QualityTier;

export interface QualityProfile {
  readonly tier: QualityTier;
  readonly weatherParticleMult: number;
  readonly ambientVfxMult: number;
  readonly scenicDecoMult: number;
  readonly enableSunRays: boolean;
  readonly enableWeatherOverlayTiles: boolean;
  readonly enableBiomeAmbientVfx: boolean;
  readonly remoteSendIntervalMs: number;
  readonly ambientUpdateSkipMod: number;
}

export const QUALITY_PROFILES: Readonly<Record<QualityTier, QualityProfile>> = {
  high: {
    tier: 'high',
    weatherParticleMult: 1.0,
    ambientVfxMult: 1.0,
    scenicDecoMult: 1.0,
    enableSunRays: true,
    enableWeatherOverlayTiles: true,
    enableBiomeAmbientVfx: true,
    remoteSendIntervalMs: 65,
    ambientUpdateSkipMod: 1,
  },
  balanced: {
    tier: 'balanced',
    weatherParticleMult: 0.55,
    ambientVfxMult: 0.6,
    scenicDecoMult: 0.6,
    enableSunRays: true,
    enableWeatherOverlayTiles: true,
    enableBiomeAmbientVfx: true,
    remoteSendIntervalMs: 85,
    ambientUpdateSkipMod: 1,
  },
  low: {
    tier: 'low',
    weatherParticleMult: 0.2,
    ambientVfxMult: 0.25,
    scenicDecoMult: 0.25,
    enableSunRays: false,
    enableWeatherOverlayTiles: false,
    enableBiomeAmbientVfx: false,
    remoteSendIntervalMs: 115,
    ambientUpdateSkipMod: 2,
  },
};

export interface DeviceCapabilityHints {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  devicePixelRatio?: number;
  isTouch?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
}

/**
 * Estimates an initial quality tier using hardware capability signals rather than UA sniffing alone.
 */
export function estimateInitialQualityTier(hints: DeviceCapabilityHints): QualityTier {
  const cores = typeof hints.hardwareConcurrency === 'number' && hints.hardwareConcurrency > 0
    ? hints.hardwareConcurrency
    : 4;
  const mem = typeof hints.deviceMemory === 'number' && hints.deviceMemory > 0
    ? hints.deviceMemory
    : 4;
  const dpr = typeof hints.devicePixelRatio === 'number' && hints.devicePixelRatio > 0
    ? hints.devicePixelRatio
    : 1;
  const isTouch = Boolean(hints.isTouch);
  const minDim = Math.min(hints.viewportWidth ?? 1280, hints.viewportHeight ?? 720);
  const mobileSized = isTouch || minDim <= 520;

  if (mem <= 3 || (mobileSized && cores <= 4)) return 'low';
  if (cores <= 2) return 'low';
  if (mobileSized || dpr >= 2.5 || cores <= 6 || mem <= 4) return 'balanced';
  return 'high';
}

/**
 * Combines the user's explicit AudioManager particle density preference with the active
 * adaptive quality tier multiplier without ever overwriting user preferences.
 */
export function combineParticleBudget(
  baseCount: number,
  userDensityMult: number,
  tierMult: number,
  minCount = 0,
): number {
  if (baseCount <= 0 || userDensityMult <= 0 || tierMult <= 0) return 0;
  return Math.max(minCount, Math.round(baseCount * userDensityMult * tierMult));
}

export function normalizeQualityMode(raw: unknown): QualityMode {
  if (raw === 'high' || raw === 'balanced' || raw === 'low' || raw === 'auto') return raw;
  return 'auto';
}

export const DOWNGRADE_HIGH_MS = 22;     // < ~45 FPS
export const DOWNGRADE_BALANCED_MS = 30; // < ~33 FPS
export const UPGRADE_LOW_MS = 19;        // > ~52 FPS
export const UPGRADE_BALANCED_MS = 17.5; // > ~57 FPS
export const DOWNGRADE_HOLD_MS = 4_000;
export const UPGRADE_TO_BALANCED_HOLD_MS = 10_000;
export const UPGRADE_TO_HIGH_HOLD_MS = 12_000;
export const SWITCH_COOLDOWN_MS = 6_000;

/**
 * Phaser-free adaptive quality controller with sliding-window averaging and hysteresis.
 */
export class AdaptiveQualityController {
  private mode: QualityMode = 'auto';
  private tier: QualityTier;
  private readonly samples: number[] = [];
  private readonly maxSamples = 60;
  private dropAccumMs = 0;
  private goodAccumMs = 0;
  private cooldownMs = 0;
  private avgFrameMs = 16.7;

  constructor(initialTier: QualityTier = 'high', initialMode: QualityMode = 'auto') {
    this.mode = initialMode;
    this.tier = initialMode === 'auto' ? initialTier : initialMode;
  }

  getMode(): QualityMode { return this.mode; }
  getTier(): QualityTier { return this.mode === 'auto' ? this.tier : this.mode; }
  getProfile(): QualityProfile { return QUALITY_PROFILES[this.getTier()]; }
  getAverageFrameMs(): number { return this.avgFrameMs; }
  getAverageFps(): number { return this.avgFrameMs > 0 ? Math.min(120, Math.round(1000 / this.avgFrameMs)) : 60; }

  setMode(mode: QualityMode): boolean {
    const prevTier = this.getTier();
    const prevMode = this.mode;
    this.mode = mode;
    if (mode !== 'auto') this.tier = mode;
    this.dropAccumMs = 0;
    this.goodAccumMs = 0;
    this.cooldownMs = 0;
    return prevMode !== this.mode || prevTier !== this.getTier();
  }

  resetWindow(): void {
    this.samples.length = 0;
    this.dropAccumMs = 0;
    this.goodAccumMs = 0;
  }

  /**
   * Records a raw frame delta (ms). Returns true if the active quality tier changed.
   */
  recordFrame(deltaMs: number): boolean {
    if (!Number.isFinite(deltaMs) || deltaMs < 4 || deltaMs > 250) return false;
    this.samples.push(deltaMs);
    if (this.samples.length > this.maxSamples) this.samples.shift();
    let sum = 0;
    for (let i = 0; i < this.samples.length; i += 1) sum += this.samples[i];
    this.avgFrameMs = sum / this.samples.length;

    if (this.mode !== 'auto') return false;
    if (this.cooldownMs > 0) {
      this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
      return false;
    }
    if (this.samples.length < 15) return false;

    const avg = this.avgFrameMs;
    if (this.tier === 'high') {
      if (avg > DOWNGRADE_HIGH_MS) {
        this.dropAccumMs += deltaMs;
        this.goodAccumMs = 0;
        if (this.dropAccumMs >= DOWNGRADE_HOLD_MS) {
          this.tier = 'balanced';
          this.dropAccumMs = 0;
          this.cooldownMs = SWITCH_COOLDOWN_MS;
          return true;
        }
      } else {
        this.dropAccumMs = Math.max(0, this.dropAccumMs - deltaMs * 0.5);
      }
      return false;
    }

    if (this.tier === 'balanced') {
      if (avg > DOWNGRADE_BALANCED_MS) {
        this.dropAccumMs += deltaMs;
        this.goodAccumMs = 0;
        if (this.dropAccumMs >= DOWNGRADE_HOLD_MS) {
          this.tier = 'low';
          this.dropAccumMs = 0;
          this.cooldownMs = SWITCH_COOLDOWN_MS;
          return true;
        }
      } else if (avg < UPGRADE_BALANCED_MS) {
        this.goodAccumMs += deltaMs;
        this.dropAccumMs = 0;
        if (this.goodAccumMs >= UPGRADE_TO_HIGH_HOLD_MS) {
          this.tier = 'high';
          this.goodAccumMs = 0;
          this.cooldownMs = SWITCH_COOLDOWN_MS;
          return true;
        }
      } else {
        this.dropAccumMs = Math.max(0, this.dropAccumMs - deltaMs * 0.5);
        this.goodAccumMs = Math.max(0, this.goodAccumMs - deltaMs * 0.5);
      }
      return false;
    }

    // tier === 'low'
    if (avg < UPGRADE_LOW_MS) {
      this.goodAccumMs += deltaMs;
      if (this.goodAccumMs >= UPGRADE_TO_BALANCED_HOLD_MS) {
        this.tier = 'balanced';
        this.goodAccumMs = 0;
        this.cooldownMs = SWITCH_COOLDOWN_MS;
        return true;
      }
    } else {
      this.goodAccumMs = Math.max(0, this.goodAccumMs - deltaMs * 0.5);
    }
    return false;
  }
}
