import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { DEPTH, type ZoneId } from '../config/constants';
import type { EnvironmentState } from '../config/environmentConfig';
import {
  DENSITY_MULTIPLIER,
  resolveEnvironmentProfile,
  type EnvironmentProfile,
  type ParticleDensityLevel,
} from '../config/environmentProfiles';
import { PerformanceManager } from '../performance/PerformanceManager';

interface AmbientActor {
  sprite: Phaser.GameObjects.Sprite;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

const MAX_AMBIENT_SPRITES = 14;
const MAX_WEATHER_TILES = 12;

/**
 * Reusable Wave 1 Ambient VFX & Weather Visual Overlay manager.
 * Driven by authoritative WeatherSystem state + EnvironmentProfile + user density settings.
 * Strictly preserves nearest-neighbor rendering, gameplay readability, and idempotent cleanup.
 */
export class AmbientVfxManager {
  private readonly actors: AmbientActor[] = [];
  private readonly weatherTiles: Phaser.GameObjects.Sprite[] = [];
  private activeWeatherKey = '';
  private activeProfile?: EnvironmentProfile;
  private activeEnv?: EnvironmentState;
  private activeZone: ZoneId = 'TOWN';
  private worldW = 960;
  private worldH = 768;
  private clock = 0;
  private updateTick = 0;
  private accumMs = 0;
  private destroyed = false;
  private unsubSettings?: () => void;
  private unsubPerf?: () => void;

  private readonly onResize = (): void => {
    if (this.destroyed || !this.activeEnv || !this.activeProfile) return;
    this.rebuildWeatherOverlay(this.activeProfile, this.activeEnv);
  };

  constructor(private readonly scene: Phaser.Scene) {
    this.scene.scale?.on?.('resize', this.onResize);
    this.unsubSettings = AudioManager.onSettingsChange(() => {
      if (this.destroyed || !this.activeEnv || !this.activeProfile) return;
      this.applySettingsRefresh();
    });
    this.unsubPerf = PerformanceManager.onChange(() => {
      if (this.destroyed || !this.activeEnv || !this.activeProfile) return;
      this.applySettingsRefresh();
    });
  }

  get activeAmbientCount(): number { return this.actors.length; }
  get activeWeatherOverlayKey(): string { return this.activeWeatherKey; }

  configure(zone: ZoneId, env: EnvironmentState, worldW: number, worldH: number): EnvironmentProfile {
    const profile = resolveEnvironmentProfile(zone, env.biomeId);
    this.activeZone = zone;
    this.activeProfile = profile;
    this.activeEnv = env;
    this.worldW = worldW;
    this.worldH = worldH;

    this.applySettingsRefresh();
    return profile;
  }

  private applySettingsRefresh(): void {
    if (!this.activeProfile || !this.activeEnv) return;
    this.clearAmbientActors();
    this.clearWeatherOverlay();

    const density = this.getEffectiveDensity();
    if (density <= 0) return;

    this.spawnAmbientActors(this.activeProfile, this.activeEnv, density);
    this.rebuildWeatherOverlay(this.activeProfile, this.activeEnv);
  }

  private getEffectiveDensity(): number {
    if (!AudioManager.ambientVfxEnabled) return 0;
    const lvl: ParticleDensityLevel = AudioManager.particleDensity;
    return (DENSITY_MULTIPLIER[lvl] ?? 1.0) * PerformanceManager.getProfile().ambientVfxMult;
  }

  private spawnAmbientActors(profile: EnvironmentProfile, env: EnvironmentState, densityMult: number): void {
    const isNightOrDusk = env.timeOfDay === 'night' || env.timeOfDay === 'dusk';
    const rawKeys = isNightOrDusk ? profile.nightAmbientVfx : profile.ambientVfx;
    const validKeys = rawKeys.filter((k) => this.scene.textures?.exists(k) && this.scene.anims?.exists(k));

    // Add subtle water ripples during rain in outdoor zones if loaded
    if (
      (env.weather === 'rain' || env.weather === 'thunderstorm') &&
      this.activeZone !== 'BOSS_ARENA' &&
      this.scene.textures?.exists('w1_env_ripples') &&
      this.scene.anims?.exists('w1_env_ripples')
    ) {
      validKeys.push('w1_env_ripples');
    }

    if (validKeys.length === 0) return;

    const baseCount = this.activeZone === 'TOWN' ? 6 : this.activeZone === 'FIELD' ? 10 : 3;
    const targetCount = Math.min(
      MAX_AMBIENT_SPRITES,
      Math.max(1, Math.round(baseCount * profile.particleDensity * densityMult)),
    );

    const pad = 96;
    const maxX = Math.max(pad + 64, this.worldW - pad);
    const maxY = Math.max(pad + 64, this.worldH - pad);

    for (let i = 0; i < targetCount; i += 1) {
      const key = validKeys[i % validKeys.length];
      const x = Phaser.Math.Between(pad, maxX);
      const y = Phaser.Math.Between(pad, maxY);
      const isRipples = key === 'w1_env_ripples';
      const isFirefly = key === 'w1_env_fireflies';
      const targetAlpha = isFirefly ? 0.72 : isRipples ? 0.42 : 0.48;

      const sp = this.scene.add
        .sprite(x, y, key)
        .setDepth(isRipples ? DEPTH.landmark + 1 : DEPTH.vfx - 2)
        .setAlpha(0);
      if (isFirefly) sp.setBlendMode(Phaser.BlendModes.ADD);
      sp.play(key);

      // Smooth fade-in
      this.scene.tweens?.add({
        targets: sp,
        alpha: targetAlpha,
        duration: 420,
        ease: 'Sine.Out',
      });

      this.actors.push({
        sprite: sp,
        vx: isRipples ? 0 : Phaser.Math.FloatBetween(-9, 9),
        vy: isRipples ? 0 : key === 'w1_env_leaves' ? Phaser.Math.FloatBetween(6, 14) : Phaser.Math.FloatBetween(-5, 5),
        baseAlpha: targetAlpha,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private rebuildWeatherOverlay(profile: EnvironmentProfile, env: EnvironmentState): void {
    this.clearWeatherOverlay();
    if (this.getEffectiveDensity() <= 0 || !PerformanceManager.getProfile().enableWeatherOverlayTiles) return;

    let key = profile.weatherEffects[env.weather] ?? '';
    // Snow only in snow-capable biomes (blizzard / frost_sanctum), never forced into sunny forest
    if (key === 'w1_wx_snow' && env.weather !== 'blizzard' && env.biomeId !== 'frost_sanctum') {
      key = '';
    }
    // Optional gentle aurora at night in clear sky for frost/emerald outdoor zones
    if (!key && profile.allowAuroraAtNight && env.timeOfDay === 'night' && env.weather === 'clear_sun') {
      key = 'w1_wx_aurora';
    }

    if (!key || !this.scene.textures?.exists(key) || !this.scene.anims?.exists(key)) return;
    this.activeWeatherKey = key;

    const sw = Math.max(320, this.scene.scale?.width ?? 640);
    const sh = Math.max(180, this.scene.scale?.height ?? 360);
    const isBand = key === 'w1_wx_fog' || key === 'w1_wx_aurora';
    const tileW = isBand ? 256 : 128;
    const tileH = isBand ? 64 : 128;
    const cols = Math.min(4, Math.ceil(sw / tileW) + 1);
    const rows = isBand ? (key === 'w1_wx_aurora' ? 1 : 2) : Math.min(3, Math.ceil(sh / tileH) + 1);
    const targetAlpha =
      key === 'w1_wx_heavy_rain' ? 0.34 : key === 'w1_wx_fog' ? 0.24 : key === 'w1_wx_aurora' ? 0.28 : 0.26;

    let count = 0;
    for (let r = 0; r < rows && count < MAX_WEATHER_TILES; r += 1) {
      for (let c = 0; c < cols && count < MAX_WEATHER_TILES; c += 1) {
        const sx = c * tileW + tileW / 2;
        const sy = key === 'w1_wx_aurora' ? 36 : r * tileH + tileH / 2;
        const sp = this.scene.add
          .sprite(sx, sy, key)
          .setScrollFactor(0)
          .setDepth(DEPTH.vfx + 2)
          .setAlpha(0);
        if (key === 'w1_wx_aurora') sp.setBlendMode(Phaser.BlendModes.ADD);
        sp.play(key);
        this.scene.tweens?.add({
          targets: sp,
          alpha: targetAlpha,
          duration: 480,
          ease: 'Sine.Out',
        });
        this.weatherTiles.push(sp);
        count += 1;
      }
    }
  }

  update(deltaMs: number): void {
    if (this.destroyed || this.actors.length === 0) return;
    this.accumMs += deltaMs;
    const skipMod = PerformanceManager.getProfile().ambientUpdateSkipMod;
    this.updateTick += 1;
    if (skipMod > 1 && this.updateTick % skipMod !== 0) return;
    const dt = this.accumMs / 1000;
    this.accumMs = 0;
    this.clock += dt;
    const cam = this.scene.cameras?.main?.worldView;
    const pad = 64;
    for (const a of this.actors) {
      if (!a.sprite.active) continue;
      if (a.vx !== 0 || a.vy !== 0) {
        a.sprite.x += (a.vx + Math.sin(this.clock * 1.3 + a.phase) * 5) * dt;
        a.sprite.y += a.vy * dt;
        if (a.sprite.x < pad) a.sprite.x = this.worldW - pad;
        else if (a.sprite.x > this.worldW - pad) a.sprite.x = pad;
        if (a.sprite.y < pad) a.sprite.y = this.worldH - pad;
        else if (a.sprite.y > this.worldH - pad) a.sprite.y = pad;
      }
      if (cam) {
        const visible =
          a.sprite.x >= cam.x - 96 &&
          a.sprite.x <= cam.right + 96 &&
          a.sprite.y >= cam.y - 96 &&
          a.sprite.y <= cam.bottom + 96;
        if (a.sprite.visible !== visible) a.sprite.setVisible(visible);
      }
    }
  }

  clearAmbientActors(): void {
    for (const a of this.actors) {
      this.scene.tweens?.killTweensOf(a.sprite);
      if (a.sprite.active) a.sprite.destroy();
    }
    this.actors.length = 0;
  }

  clearWeatherOverlay(): void {
    for (const sp of this.weatherTiles) {
      this.scene.tweens?.killTweensOf(sp);
      if (sp.active) sp.destroy();
    }
    this.weatherTiles.length = 0;
    this.activeWeatherKey = '';
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.scale?.off?.('resize', this.onResize);
    this.unsubSettings?.();
    this.unsubSettings = undefined;
    this.unsubPerf?.();
    this.unsubPerf = undefined;
    this.clearAmbientActors();
    this.clearWeatherOverlay();
  }
}
