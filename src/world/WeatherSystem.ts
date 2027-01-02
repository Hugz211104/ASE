import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { VfxManager } from '../combat/VfxManager';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, TILE_SIZE, type ZoneId } from '../config/constants';
import {
  BIOME_CONFIGS,
  TIME_CONFIGS,
  WEATHER_CONFIGS,
  type EnvironmentState,
} from '../config/environmentConfig';
import { DENSITY_MULTIPLIER } from '../config/environmentProfiles';
import type { EnemyBase } from '../entities/EnemyBase';
import type { Player } from '../entities/Player';
import { PerformanceManager } from '../performance/PerformanceManager';
import { combineParticleBudget } from '../performance/PerformanceModel';

interface DropParticle {
  rect: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  wobble: number;
}

interface RoamingTornado {
  sprite: Phaser.GameObjects.Sprite;
  dust: Phaser.GameObjects.Ellipse;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turnTimerMs: number;
  hitCooldownMs: number;
}

const TORCH_MASK_KEY = '__env_dark_torch_mask';
const SUN_GRADIENT_KEY = '__env_sun_soft_grad';

function ensureSunGradientTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(SUN_GRADIENT_KEY)) return;
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.85);
  grad.addColorStop(0, 'rgba(255, 250, 220, 0.28)');
  grad.addColorStop(0.38, 'rgba(255, 238, 175, 0.10)');
  grad.addColorStop(0.75, 'rgba(255, 230, 150, 0.02)');
  grad.addColorStop(1, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  scene.textures.addCanvas(SUN_GRADIENT_KEY, c);
}

function ensureTorchMaskTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(TORCH_MASK_KEY)) return;
  // 550x350 scaled 4x saves 16x texture memory (0.77 MB vs 12.3 MB) with smooth radial falloff
  const w = 550;
  const h = 350;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const cx = w / 2;
  const cy = h / 2;
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 65);
  grad.addColorStop(0, 'rgba(6, 10, 24, 0)');
  grad.addColorStop(0.45, 'rgba(6, 10, 24, 0.25)');
  grad.addColorStop(0.78, 'rgba(6, 10, 24, 0.78)');
  grad.addColorStop(1, 'rgba(5, 8, 20, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  scene.textures.addCanvas(TORCH_MASK_KEY, c);
}

/**
 * Drives dynamic Time-of-Day lighting (Dawn/Day/Dusk/Night + dynamic torchlight),
 * 6 Weather systems (Sunny/Rain/Thunderstorm/Tornado/Blizzard/Mist),
 * and biome-specific live VFX leveraging all 11 environmental free VFX spritesheets!
 */
export class WeatherSystem {
  private env: EnvironmentState = { biomeId: 'emerald_forest', timeOfDay: 'day', weather: 'clear_sun' };
  private zone: ZoneId = 'TOWN';
  private worldW = GAME_WIDTH;
  private worldH = GAME_HEIGHT;

  private readonly tintOverlay: Phaser.GameObjects.Rectangle;
  private readonly darkMask: Phaser.GameObjects.Image;
  private readonly sunRays: Phaser.GameObjects.Image;
  private readonly fogBands: Phaser.GameObjects.Rectangle[] = [];
  private readonly drops: DropParticle[] = [];
  private readonly tornadoes: RoamingTornado[] = [];

  private clock = 0;
  private lightningTimerMs = 3500;
  private splashTimerMs = 280;
  private gustTimerMs = 1400;
  private biomeFxTimerMs = 1600;
  private lastConfigSig = '';
  private unsubPerf?: () => void;
  private unsubSettings?: () => void;

  private readonly onResize = (): void => {
    const sw = this.scene.scale.width;
    const sh = this.scene.scale.height;
    this.tintOverlay.setPosition(sw / 2, sh / 2).setSize(sw * 2, sh * 2);
    this.sunRays.setPosition(sw / 2, sh / 2).setDisplaySize(sw, sh);
  };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly vfx: VfxManager,
  ) {
    ensureTorchMaskTexture(scene);
    ensureSunGradientTexture(scene);
    const sw = scene.scale.width;
    const sh = scene.scale.height;

    this.sunRays = scene.add
      .image(sw / 2, sh / 2, SUN_GRADIENT_KEY)
      .setDisplaySize(sw, sh)
      .setScrollFactor(0)
      .setDepth(DEPTH.vfx + 3)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0);

    this.tintOverlay = scene.add
      .rectangle(sw / 2, sh / 2, sw * 2, sh * 2, 0x000000, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.vfx + 4);

    // World-space radial torchlight centered directly on Kael (zero aspect/zoom drift!)
    this.darkMask = scene.add
      .image(sw / 2, sh / 2, TORCH_MASK_KEY)
      .setScale(4)
      .setDepth(DEPTH.vfx + 5)
      .setAlpha(0);

    scene.scale.on('resize', this.onResize);
    this.unsubPerf = PerformanceManager.onChange(() => {
      if (this.lastConfigSig) this.configure(this.env, this.zone, this.worldW, this.worldH);
    });
    this.unsubSettings = AudioManager.onSettingsChange(() => {
      if (this.lastConfigSig) this.configure(this.env, this.zone, this.worldW, this.worldH);
    });
  }

  configure(env: EnvironmentState, zone: ZoneId, worldW: number, worldH: number): void {
    const profile = PerformanceManager.getProfile();
    const userDensity = AudioManager.ambientVfxEnabled ? (DENSITY_MULTIPLIER[AudioManager.particleDensity] ?? 1) : 0;
    const nextSig = `${zone}|${env.biomeId}|${env.timeOfDay}|${env.weather}|${profile.tier}|${userDensity}`;
    if (nextSig === this.lastConfigSig && worldW === this.worldW && worldH === this.worldH) return;
    this.lastConfigSig = nextSig;

    this.clearDynamic();
    this.env = env;
    this.zone = zone;
    this.worldW = worldW;
    this.worldH = worldH;

    const biome = BIOME_CONFIGS[env.biomeId];
    const timeCfg = TIME_CONFIGS[env.timeOfDay];
    const weatherCfg = WEATHER_CONFIGS[env.weather];

    // Combine Time-of-Day + Weather screen tint cleanly
    const useWeatherTint = weatherCfg.tintAlpha > timeCfg.tintAlpha;
    this.tintOverlay.setFillStyle(
      useWeatherTint ? weatherCfg.tintColor : timeCfg.tintColor,
      Math.min(0.36, timeCfg.tintAlpha + weatherCfg.tintAlpha * 0.55),
    );

    // Subterranean caves & night get atmospheric darkness with radial torchlight around Kael!
    let darkAlpha = timeCfg.darknessAlpha;
    if (zone === 'FIELD' && biome.isUnderground) {
      darkAlpha = Math.max(darkAlpha, env.biomeId === 'shadow_cavern' ? 0.5 : 0.36);
    } else if (env.weather === 'thunderstorm') {
      darkAlpha = Math.max(darkAlpha, 0.32);
    }
    this.darkMask.setAlpha(darkAlpha);

    // Smooth diagonal sunlight wash (replaces hard polygon stripes)
    const sw = this.scene.scale.width;
    const sh = this.scene.scale.height;
    if (profile.enableSunRays && !biome.isUnderground && timeCfg.sunRays && env.weather === 'clear_sun') {
      const rayCol = env.timeOfDay === 'dawn' ? 0xfda4af : env.timeOfDay === 'dusk' ? 0xfb923c : 0xfef08a;
      this.sunRays.setTint(rayCol).setPosition(sw / 2, sh / 2).setDisplaySize(sw, sh).setVisible(true).setAlpha(0.55);
    } else {
      this.sunRays.setVisible(false).setAlpha(0);
    }

    // Spawn weather particles across dynamic expanded viewport respecting user + tier budgets
    if (env.weather === 'rain' || env.weather === 'thunderstorm') {
      const baseCount = env.weather === 'thunderstorm' ? 84 : 56;
      const count = combineParticleBudget(baseCount, userDensity, profile.weatherParticleMult, 0);
      for (let i = 0; i < count; i += 1) {
        const r = this.scene.add
          .rectangle(Phaser.Math.Between(0, sw), Phaser.Math.Between(0, sh), 1.5, env.weather === 'thunderstorm' ? 12 : 9, 0xbae6fd, 0.52)
          .setScrollFactor(0)
          .setRotation(0.24)
          .setDepth(DEPTH.vfx + 4);
        this.drops.push({
          rect: r,
          vx: env.weather === 'thunderstorm' ? -135 : -72,
          vy: env.weather === 'thunderstorm' ? 430 : 320,
          wobble: 0,
        });
      }
    } else if (env.weather === 'blizzard') {
      const count = combineParticleBudget(68, userDensity, profile.weatherParticleMult, 0);
      for (let i = 0; i < count; i += 1) {
        const sz = i % 3 === 0 ? 3 : 2;
        const r = this.scene.add
          .rectangle(Phaser.Math.Between(0, sw), Phaser.Math.Between(0, sh), sz, sz, i % 4 === 0 ? 0x7dd3fc : 0xffffff, 0.78)
          .setScrollFactor(0)
          .setDepth(DEPTH.vfx + 4);
        this.drops.push({
          rect: r,
          vx: Phaser.Math.FloatBetween(-130, -65),
          vy: Phaser.Math.FloatBetween(85, 160),
          wobble: Math.random() * Math.PI * 2,
        });
      }
    } else if (env.weather === 'tornado') {
      const count = combineParticleBudget(46, userDensity, profile.weatherParticleMult, 0);
      for (let i = 0; i < count; i += 1) {
        const col = i % 3 === 0 ? biome.ambientA : 0xe2e8f0;
        const r = this.scene.add
          .rectangle(Phaser.Math.Between(0, sw), Phaser.Math.Between(0, sh), Phaser.Math.Between(4, 9), 2, col, 0.65)
          .setScrollFactor(0)
          .setRotation(-0.18)
          .setDepth(DEPTH.vfx + 4);
        this.drops.push({
          rect: r,
          vx: Phaser.Math.FloatBetween(-360, -220),
          vy: Phaser.Math.FloatBetween(25, 85),
          wobble: Math.random() * Math.PI * 2,
        });
      }
      // Spawn 3 LIVE ROAMING ANIMATED PIXEL TORNADOES in the Field!
      if (zone === 'FIELD' && this.scene.textures.exists('vfx_tornado') && this.scene.anims.exists('vfx_tornado')) {
        for (let i = 0; i < 3; i += 1) {
          const tx = Phaser.Math.Between(12, 52) * TILE_SIZE;
          const ty = Phaser.Math.Between(12, 50) * TILE_SIZE;
          const dust = this.scene.add.ellipse(tx, ty + 20, 44, 14, 0xcbd5e1, 0.35).setDepth(DEPTH.entity);
          const sp = this.scene.add
            .sprite(tx, ty, 'vfx_tornado')
            .setScale(1.35)
            .setDepth(DEPTH.vfx + 2)
            .setAlpha(0.92);
          sp.play('vfx_tornado');
          const ang = Math.random() * Math.PI * 2;
          this.tornadoes.push({
            sprite: sp,
            dust,
            x: tx,
            y: ty,
            vx: Math.cos(ang) * 78,
            vy: Math.sin(ang) * 78,
            turnTimerMs: Phaser.Math.Between(1500, 3000),
            hitCooldownMs: 0,
          });
        }
      }
    } else if (env.weather === 'mystic_fog') {
      const fogCol = env.biomeId === 'crystal_grotto' ? 0xa855f7 : env.biomeId === 'ashen_ruins' ? 0xf97316 : 0x94a3b8;
      for (let i = 0; i < 5; i += 1) {
        const band = this.scene.add
          .rectangle(
            Phaser.Math.Between(0, sw),
            55 + i * 70,
            Phaser.Math.Between(240, 390),
            Phaser.Math.Between(42, 68),
            fogCol,
            0.12,
          )
          .setScrollFactor(0)
          .setDepth(DEPTH.vfx + 3);
        this.fogBands.push(band);
      }
    }

    this.lightningTimerMs = Phaser.Math.Between(2400, 4200);
    this.splashTimerMs = 260;
    this.gustTimerMs = 1100;
    this.biomeFxTimerMs = 1300;
  }

  update(deltaMs: number, player: Player, enemies: readonly EnemyBase[]): void {
    const dt = deltaMs / 1000;
    this.clock += dt;

    // 1. Keep radial torchlight darkness centered directly on Kael in world space!
    if (this.darkMask.alpha > 0.01) {
      this.darkMask.setPosition(player.hitboxCenterX, player.hitboxCenterY);
    }

    // 2. Gentle breathing sunlight gradient wash
    if (this.sunRays.visible) {
      this.sunRays.setAlpha(0.45 + Math.sin(this.clock * 0.9) * 0.14);
    }

    // 3. Move rain / snow / wind debris across dynamic expanded viewport
    const sw = this.scene.scale.width;
    const sh = this.scene.scale.height;
    for (const d of this.drops) {
      const wob = d.wobble ? Math.sin(this.clock * 3.5 + d.wobble) * 32 : 0;
      d.rect.x += (d.vx + wob) * dt;
      d.rect.y += d.vy * dt;
      if (d.rect.y > sh + 12) {
        d.rect.y = -12;
        d.rect.x = Phaser.Math.Between(0, sw + 90);
      }
      if (d.rect.x < -16) {
        d.rect.x = sw + 16;
        d.rect.y = Phaser.Math.Between(0, sh);
      }
    }

    // 4. Drifting ground fog bands
    for (let i = 0; i < this.fogBands.length; i += 1) {
      const b = this.fogBands[i];
      b.x += (16 + i * 5) * dt;
      if (b.x - b.width / 2 > sw + 20) b.x = -b.width / 2 - 20;
    }

    // 5. Rain splashes (`vfx_water_splash`)
    if (this.env.weather === 'rain' || this.env.weather === 'thunderstorm') {
      this.splashTimerMs -= deltaMs;
      if (this.splashTimerMs <= 0) {
        this.splashTimerMs = this.env.weather === 'thunderstorm' ? 240 : 420;
        const sx = player.hitboxCenterX + Phaser.Math.Between(-210, 210);
        const sy = player.hitboxCenterY + Phaser.Math.Between(-130, 130);
        this.vfx.playSprite({ key: 'vfx_water_splash', x: sx, y: sy, scale: 0.48, alpha: 0.65, depth: DEPTH.landmark + 1 });
      }
    }

    // 6. Wind gusts (`vfx_wind_gust`) for Thunderstorm & Tornado
    if (this.env.weather === 'thunderstorm' || this.env.weather === 'tornado') {
      this.gustTimerMs -= deltaMs;
      if (this.gustTimerMs <= 0) {
        this.gustTimerMs = this.env.weather === 'tornado' ? 950 : 1800;
        const gx = player.hitboxCenterX + Phaser.Math.Between(-180, 180);
        const gy = player.hitboxCenterY + Phaser.Math.Between(-110, 110);
        this.vfx.playSprite({ key: 'vfx_wind_gust', x: gx, y: gy, scale: 1.05, alpha: 0.72, additive: true });
        if (Math.random() < 0.45) AudioManager.playWindGust();
      }
    }

    // 7. Thunderstorm live SKY LIGHTNING strikes (`vfx_sky_lightning` + thunder rumble + zaps enemies!)
    if (this.env.weather === 'thunderstorm') {
      this.lightningTimerMs -= deltaMs;
      if (this.lightningTimerMs <= 0) {
        this.lightningTimerMs = Phaser.Math.Between(3200, 5800);
        this.triggerStormLightning(player, enemies);
      }
    }

    // 8. Live roaming Tornado funnels (`vfx_tornado`) pulling & damaging nearby monsters!
    for (const tor of this.tornadoes) {
      tor.turnTimerMs -= deltaMs;
      tor.hitCooldownMs = Math.max(0, tor.hitCooldownMs - deltaMs);
      if (tor.turnTimerMs <= 0) {
        tor.turnTimerMs = Phaser.Math.Between(1800, 3400);
        const ang = Math.atan2(tor.vy, tor.vx) + Phaser.Math.FloatBetween(-1.2, 1.2);
        tor.vx = Math.cos(ang) * 84;
        tor.vy = Math.sin(ang) * 84;
      }
      tor.x += tor.vx * dt;
      tor.y += tor.vy * dt;
      const pad = 120;
      if (tor.x < pad || tor.x > this.worldW - pad) tor.vx *= -1;
      if (tor.y < pad || tor.y > this.worldH - pad) tor.vy *= -1;
      tor.sprite.setPosition(tor.x, tor.y);
      tor.dust.setPosition(tor.x, tor.y + 22);

      if (tor.hitCooldownMs <= 0) {
        const hitR2 = 48 * 48;
        for (const e of enemies) {
          if (!e.alive) continue;
          const dx = e.hitboxCenterX - tor.x;
          const dy = e.hitboxCenterY - tor.y;
          const d2 = dx * dx + dy * dy;
          if (d2 <= hitR2) {
            tor.hitCooldownMs = 450;
            const dmg = Math.max(8, Math.round(player.getAttackDamage() * 0.65));
            const d = Math.sqrt(d2) || 1;
            e.takeHit(dmg, (dx / d) * 180, (dy / d) * 180, tor.x, tor.y, true, false);
            this.vfx.spawnDamagePopup(e.hitboxCenterX, e.y - 8, dmg, '#a7f3d0', '11px', false);
            this.vfx.playSprite({ key: 'vfx_wind_gust', x: tor.x, y: tor.y, scale: 0.9, additive: true });
            break;
          }
        }
      }
    }

    // 9. Biome-specific atmospheric VFX from our free packs (skipped on LOW tier)!
    if (PerformanceManager.getProfile().enableBiomeAmbientVfx) {
      this.biomeFxTimerMs -= deltaMs;
      if (this.biomeFxTimerMs <= 0) {
        this.biomeFxTimerMs = Phaser.Math.Between(1400, 2600);
        this.spawnBiomeAmbientVfx(player);
      }
    }
  }

  private triggerStormLightning(player: Player, enemies: readonly EnemyBase[]): void {
    // Prefer striking near an active enemy on screen without allocating a filtered array
    let sx = player.hitboxCenterX + Phaser.Math.Between(-170, 170);
    let sy = player.hitboxCenterY + Phaser.Math.Between(-100, 100);
    const px = player.hitboxCenterX;
    const py = player.hitboxCenterY;
    const range2 = 220 * 220;
    let pick: EnemyBase | undefined;
    let seen = 0;
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = e.hitboxCenterX - px;
      const dy = e.hitboxCenterY - py;
      if (dx * dx + dy * dy < range2) {
        seen += 1;
        if (Math.random() < 1 / seen) pick = e;
      }
    }
    if (pick && Math.random() < 0.65) {
      sx = pick.hitboxCenterX;
      sy = pick.hitboxCenterY;
    }

    this.vfx.flashScreen(0xbae6fd, 0.28, 190);
    this.vfx.shakeCamera(220, 0.0085);
    this.vfx.playSprite({ key: 'vfx_sky_lightning', x: sx, y: sy - 16, scale: 1.25, additive: true, depth: DEPTH.vfx + 3 });
    this.vfx.spawnGroundCrack(sx, sy + 6, 26, 0x38bdf8);
    AudioManager.playThunder();

    if (this.zone === 'FIELD' || this.zone === 'BOSS_ARENA') {
      const dmg = Math.max(18, Math.round(player.getAttackDamage() * 1.35));
      const zapR2 = 58 * 58;
      for (const e of enemies) {
        if (!e.alive) continue;
        const dx = e.hitboxCenterX - sx;
        const dy = e.hitboxCenterY - sy;
        if (dx * dx + dy * dy <= zapR2) {
          const res = e.takeHit(dmg, 0, 0, sx, sy, true, false);
          if (res.appliedDamage > 0) {
            this.vfx.spawnDamagePopup(e.hitboxCenterX, e.y - 6, res.appliedDamage, '#38bdf8', '13px', true);
          }
        }
      }
    }
  }

  private spawnBiomeAmbientVfx(player: Player): void {
    const px = player.hitboxCenterX + Phaser.Math.Between(-210, 210);
    const py = player.hitboxCenterY + Phaser.Math.Between(-120, 120);

    if (this.env.weather === 'blizzard') {
      this.vfx.playSprite({ key: 'vfx_frost_vortex', x: px, y: py, scale: 0.72, alpha: 0.65, additive: true });
      return;
    }
    if (this.env.weather === 'mystic_fog') {
      const tint = this.env.biomeId === 'crystal_grotto' ? 0xc084fc : this.env.biomeId === 'ashen_ruins' ? 0xf97316 : 0x94a3b8;
      this.vfx.playSprite({ key: 'vfx_mist_wisp', x: px, y: py, scale: 0.85, tint, alpha: 0.55, additive: true });
      return;
    }
    if (this.env.biomeId === 'azure_coast') {
      this.vfx.playSprite({ key: Math.random() < 0.45 ? 'vfx_water_geyser' : 'vfx_water_splash', x: px, y: py, scale: 0.75, alpha: 0.72, additive: true });
    } else if (this.env.biomeId === 'crystal_grotto') {
      this.vfx.playSprite({ key: 'vfx_constellation', x: px, y: py, scale: 0.85, tint: Math.random() < 0.5 ? 0x38bdf8 : 0xe879f9, alpha: 0.75, additive: true });
    } else if (this.env.biomeId === 'ashen_ruins') {
      this.vfx.playSprite({ key: 'vfx_lava_pillar', x: px, y: py, scale: 0.78, alpha: 0.78, additive: true });
    } else if (this.env.biomeId === 'frost_sanctum') {
      this.vfx.playSprite({ key: 'vfx_frost_vortex', x: px, y: py, scale: 0.68, alpha: 0.6, additive: true });
    } else if (this.zone !== 'TOWN' && this.env.weather === 'clear_sun' && (this.env.timeOfDay === 'dawn' || this.env.timeOfDay === 'day')) {
      this.vfx.playSprite({ key: 'vfx_sun_pillar', x: px, y: py, scale: 0.8, alpha: 0.32, additive: true });
    }
  }

  private clearDynamic(): void {
    for (const d of this.drops) d.rect.destroy();
    this.drops.length = 0;
    for (const f of this.fogBands) f.destroy();
    this.fogBands.length = 0;
    for (const t of this.tornadoes) {
      t.sprite.destroy();
      t.dust.destroy();
    }
    this.tornadoes.length = 0;
  }

  destroy(): void {
    this.scene.scale.off('resize', this.onResize);
    this.unsubPerf?.();
    this.unsubSettings?.();
    this.clearDynamic();
    this.sunRays.destroy();
    this.tintOverlay.destroy();
    this.darkMask.destroy();
  }
}
