import { AudioManager } from '../../audio/AudioManager';
import { BALANCE } from '../../config/balance';
import { DEPTH, TEXTURE_KEYS } from '../../config/constants';
import { getSkillRankDamageMult } from '../../config/skillsConfig';
import { WEAPON_ARCHETYPES } from '../../config/weaponsConfig';
import { t } from '../../core/I18n';
import { InventorySystem } from '../../items/InventorySystem';
import type { PlayerActionHost } from '../PlayerActions';
import { placeSkillBlade, skillLabelFor, withSkillAffinity, type SkillContext } from './SkillContext';

export function enterSlotR(ctx: SkillContext, host: PlayerActionHost): void {
  const id = InventorySystem.equippedSkills.r;
  ctx.activeSkillId = id;
  ctx.activeRankMult = getSkillRankDamageMult(InventorySystem.getSkillRank(id));
  ctx.phase = 'WINDUP';
  ctx.stepIdx = 0;
  ctx.hitIds.clear();
  ctx.lockedAngle = host.getAimAngle();
  host.visual.setFlipX(Math.cos(ctx.lockedAngle) < 0);
  host.body.setVelocity(0, 0);

  if (id === 'judgement_of_heaven') {
    ctx.stateTimerMs = 200;
    host.visual.setTint(0xfacc15);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xfacc15);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 26, `⚔️ ${skillLabelFor(id)}!`, '#facc15');
    ctx.vfx.flashScreen(0xfacc15, 0.22, 220);
    ctx.vfx.punchZoom(1.06, 240);
    AudioManager.playUltimateCharge(true);
    return;
  }

  if (id === 'abyssal_void_slash') {
    ctx.stateTimerMs = 190;
    host.visual.setTint(0xc084fc);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xc084fc);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 26, `🌀 ${skillLabelFor(id)}!`, '#c084fc');
    ctx.vfx.flashScreen(0xc084fc, 0.22, 220);
    ctx.vfx.punchZoom(1.065, 240);
    AudioManager.playUltimateCharge(true);
    return;
  }

  if (id === 'solar_laser_beam') {
    ctx.stateTimerMs = 190;
    host.visual.setTint(0xfef08a);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xfef08a);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 26, `☀️ ${skillLabelFor(id)}!`, '#fef08a');
    ctx.vfx.flashScreen(0xfef08a, 0.22, 200);
    ctx.vfx.punchZoom(1.06, 220);
    AudioManager.playUltimateCharge(false);
    return;
  }

  if (id === 'tidal_cataclysm') {
    ctx.stateTimerMs = 180;
    host.visual.setTint(0x38bdf8);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x38bdf8);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 26, `🌊 ${skillLabelFor(id)}!`, '#38bdf8');
    ctx.vfx.flashScreen(0x38bdf8, 0.2, 200);
    ctx.vfx.punchZoom(1.06, 220);
    AudioManager.playUltimateCharge(true);
    return;
  }

  if (id === 'piercing_gale_shot') {
    ctx.stateTimerMs = 170;
    host.visual.setTint(0x34d399);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x34d399);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 26, `🏹 ${skillLabelFor(id)}!`, '#34d399');
    ctx.vfx.flashScreen(0x34d399, 0.18, 190);
    ctx.vfx.punchZoom(1.06, 220);
    AudioManager.playUltimateCharge(false);
    return;
  }

  // Default: Crimson Pierce / Tempest Flurry
  ctx.ultIsStarburst = host.hasDualBlades();
  if (ctx.ultIsStarburst) {
    ctx.stateTimerMs = BALANCE.ultimate.starburst.windupMs;
    host.visual.setTint(0x90e0ef);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xe0fbfc);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, t('combat.flurry'), '#4cc9f0');
    ctx.vfx.flashScreen(0x38bdf8, 0.16, 180);
  } else {
    ctx.stateTimerMs = BALANCE.ultimate.vorpal.windupMs;
    host.visual.setTint(0xff4d6d);
    host.sword.setTint(0xffccd5);
    placeSkillBlade(host.sword, host.visual.flipX ? -4 : 4, 2, ctx.lockedAngle, 8, host.getMainBaseScale(), 1.42);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xe63946);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, t('combat.pierce'), '#ff4d6d');
    ctx.vfx.flashScreen(0xe63946, 0.18, 200);
  }
  ctx.vfx.punchZoom(1.05, 220);
  AudioManager.playUltimateCharge(ctx.ultIsStarburst);
}

export function updateSlotR(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  if (ctx.activeSkillId === 'judgement_of_heaven') { updateJudgement(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'abyssal_void_slash') { updateAbyssalVoid(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'solar_laser_beam') { updateSolarLaser(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'tidal_cataclysm') { updateTidalCataclysm(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'piercing_gale_shot') { updatePiercingGaleShot(ctx, host, dt); return; }
  if (ctx.ultIsStarburst) updateStarburst(ctx, host, dt);
  else updateVorpal(ctx, host, dt);
}

function updateJudgement(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.stateTimerMs = 0;
      const healAmt = Math.round(host.getMaxHp() * 0.18);
      host.healFlat(healAmt);
      ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 22, `+${healAmt} HP`, '#86efac');
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      const enemies = host.getEnemies().filter((e) => e.alive && Math.hypot(e.hitboxCenterX - host.body.center.x, e.hitboxCenterY - host.body.center.y) < 220);
      let px: number;
      let py: number;
      if (enemies.length > 0) {
        const tgt = enemies[ctx.stepIdx % enemies.length];
        px = tgt.hitboxCenterX;
        py = tgt.hitboxCenterY;
      } else {
        const ang = (Math.PI * 2 * ctx.stepIdx) / 5;
        px = host.body.center.x + Math.cos(ang) * 72;
        py = host.body.center.y + Math.sin(ang) * 72;
      }
      ctx.hitIds.clear();
      ctx.vfx.playSprite({ key: 'vfx_magic_starfall', x: px, y: py - 24, scale: 1.5, additive: true, depth: DEPTH.vfx + 4 });
      ctx.vfx.playSprite({ key: 'vfx_magic_starfall_hit', x: px, y: py, scale: 1.55, additive: true, depth: DEPTH.vfx + 4 });
      ctx.vfx.playSprite({ key: 'vfx_sun_pillar', x: px, y: py - 18, scale: 1.3, additive: true, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_golden_quake', x: px, y: py + 6, scale: 1.0, depth: DEPTH.vfx + 1 });
      ctx.vfx.shakeCamera(160, 0.009);
      AudioManager.playThunder();
      ctx.combat.performCircleHit(
        px, py, 68,
        host.getAttackDamage() * 0.72 * ctx.activeRankMult, 160, true, ctx.hitIds, host.getEnemies(), true, true,
        withSkillAffinity(ctx, { isHeavy: true, impactColor: 0xfacc15, impactCss: '#fde047', hitstopMs: 42 }),
      );
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 5) {
        ctx.phase = 'RECOVER';
        ctx.stateTimerMs = 160;
      } else {
        ctx.stateTimerMs = 145;
      }
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateAbyssalVoid(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.stateTimerMs = 0;
      ctx.vfx.playSprite({ key: 'vfx_magic_portal', x: host.body.center.x, y: host.body.center.y, scale: 2.1, additive: true, depth: DEPTH.vfx + 2 });
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      const cx = host.body.center.x;
      const cy = host.body.center.y;
      const ang = (Math.PI * ctx.stepIdx) / 3;
      const ox = cx + Math.cos(ang) * 48;
      const oy = cy + Math.sin(ang) * 48;
      ctx.hitIds.clear();
      ctx.vfx.playSprite({ key: 'vfx_void_claw', x: ox, y: oy, scale: 1.4, tint: ctx.stepIdx % 2 === 0 ? 0xc084fc : 0xe879f9, additive: true, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_crit_star', x: ox, y: oy, scale: 0.9, tint: 0xf0abfc, additive: true });
      ctx.vfx.shakeCamera(95, 0.007);
      AudioManager.playWeaponSlash('katana', ctx.stepIdx, ctx.stepIdx === 5);

      const dmg = host.getAttackDamage() * 0.68 * 1.25 * ctx.activeRankMult;
      ctx.combat.performCircleHit(
        cx, cy, 165,
        dmg, 120, true, ctx.hitIds, host.getEnemies(), true, true,
        withSkillAffinity(ctx, { isHeavy: ctx.stepIdx === 5, impactColor: 0xc084fc, impactCss: '#e879f9', hitstopMs: ctx.stepIdx === 5 ? 85 : 28 }),
      );
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 6) {
        ctx.vfx.playSprite({ key: 'vfx_boss_explosion', x: cx, y: cy, scale: 1.5, tint: 0xc084fc, additive: true });
        ctx.vfx.flashScreen(0xc084fc, 0.25, 220);
        const drain = Math.round(host.getMaxHp() * 0.1);
        host.healFlat(drain, true);
        ctx.vfx.spawnTextPopup(cx, host.y - 22, `+${drain} HP`, '#e879f9');
        AudioManager.playHeavySlam();
        ctx.phase = 'RECOVER';
        ctx.stateTimerMs = 170;
      } else {
        ctx.stateTimerMs = 115;
      }
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateSolarLaser(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.stateTimerMs = 0;
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      ctx.lockedAngle = host.getAimAngle();
      host.visual.setFlipX(Math.cos(ctx.lockedAngle) < 0);
      const ox = host.body.center.x;
      const oy = host.body.center.y - 2;
      const isLast = ctx.stepIdx === 3;
      ctx.hitIds.clear();
      ctx.vfx.shakeCamera(145, isLast ? 0.012 : 0.008);
      if (isLast) ctx.vfx.flashScreen(0xfef08a, 0.24, 190);
      AudioManager.playLightningZap();
      if (isLast) AudioManager.playHeavySlam();

      for (let seg = 1; seg <= 5; seg += 1) {
        const d = seg * 56 - 20;
        const bx = ox + Math.cos(ctx.lockedAngle) * d;
        const by = oy + Math.sin(ctx.lockedAngle) * d;
        ctx.vfx.playSprite({
          key: 'vfx_magic_laser',
          x: bx,
          y: by,
          scaleX: 1.15,
          scaleY: isLast ? 1.45 : 1.15,
          rotation: ctx.lockedAngle,
          tint: isLast ? 0xfacc15 : 0xfef08a,
          additive: true,
          depth: DEPTH.vfx + 4,
        });
        ctx.combat.performCircleHit(
          bx, by, 42,
          host.getAttackDamage() * 0.82 * ctx.activeRankMult, isLast ? 260 : 120, true, ctx.hitIds, host.getEnemies(), true, true,
          withSkillAffinity(ctx, { isHeavy: isLast, impactColor: 0xfef08a, impactCss: '#fef08a', hitstopMs: isLast ? 75 : 22 }),
        );
      }
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 4) { ctx.phase = 'RECOVER'; ctx.stateTimerMs = 170; }
      else ctx.stateTimerMs = 155;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateTidalCataclysm(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.stateTimerMs = 0;
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      const enemies = host.getEnemies().filter((e) => e.alive && Math.hypot(e.hitboxCenterX - host.body.center.x, e.hitboxCenterY - host.body.center.y) < 230);
      let px: number;
      let py: number;
      if (enemies.length > 0) {
        const tgt = enemies[ctx.stepIdx % enemies.length];
        px = tgt.hitboxCenterX;
        py = tgt.hitboxCenterY;
      } else {
        const ang = (Math.PI * 2 * ctx.stepIdx) / 6;
        px = host.body.center.x + Math.cos(ang) * 78;
        py = host.body.center.y + Math.sin(ang) * 78;
      }
      ctx.hitIds.clear();
      ctx.vfx.playSprite({ key: 'vfx_water_geyser', x: px, y: py - 12, scale: 1.55, additive: true, depth: DEPTH.vfx + 4 });
      ctx.vfx.playSprite({ key: 'vfx_water_splash', x: px, y: py + 4, scale: 1.35, additive: true, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_magic_rocks', x: px, y: py + 6, scale: 1.15, depth: DEPTH.vfx + 2 });
      ctx.vfx.shakeCamera(140, 0.0085);
      AudioManager.playHeavySlam();

      const allEnemies = host.getEnemies();
      ctx.combat.performCircleHit(
        px, py, 66,
        host.getAttackDamage() * 0.62 * ctx.activeRankMult, 175, true, ctx.hitIds, allEnemies, true, true,
        withSkillAffinity(ctx, { isHeavy: ctx.stepIdx === 5, impactColor: 0x38bdf8, impactCss: '#38bdf8', hitstopMs: 36 }),
      );
      for (const e of allEnemies) {
        if (e.alive && ctx.hitIds.has(e.enemyId)) e.applyStagger(1400);
      }
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 6) { ctx.phase = 'RECOVER'; ctx.stateTimerMs = 160; }
      else ctx.stateTimerMs = 120;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateVorpal(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  const cfg = BALANCE.ultimate.vorpal;
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.stateTimerMs = cfg.dashMs;
      ctx.startX = host.body.center.x;
      ctx.startY = host.body.center.y;
      host.body.setVelocity(Math.cos(ctx.lockedAngle) * cfg.dashSpeed, Math.sin(ctx.lockedAngle) * cfg.dashSpeed);
      ctx.vfx.shakeCamera(300, 0.013);
      AudioManager.playVorpalThrust();
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    placeSkillBlade(host.sword, host.visual.flipX ? -4 : 4, 2, ctx.lockedAngle, 10, host.getMainBaseScale(), 1.46);
    ctx.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, 0xe63946);
    ctx.vfx.spawnWeaponGhost(
      host.x + host.sword.x, host.y + host.sword.y, host.sword.texture.key,
      host.getMainOriginX(), host.sword.rotation, host.sword.flipY, host.sword.scaleX, host.sword.scaleY, 0xff4d6d,
    );
    ctx.combat.performCircleHit(
      host.body.center.x, host.body.center.y, cfg.hitboxRadius + 6,
      host.getAttackDamage() * cfg.damageMult * ctx.activeRankMult, cfg.knockback, true, ctx.hitIds, host.getEnemies(), true, true,
      withSkillAffinity(ctx, {
        isHeavy: true,
        impactColor: 0xff4d6d,
        impactCss: '#ff4d6d',
        hitstopMs: 85,
        hitCadenceMs: cfg.windupMs + cfg.dashMs + cfg.recoverMs,
      }),
    );
    if (ctx.stateTimerMs <= 0) {
      ctx.vfx.spawnCrimsonBeam(ctx.startX, ctx.startY, host.body.center.x, host.body.center.y);
      AudioManager.playHeavySlam();
      host.body.setVelocity(0, 0);
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = cfg.recoverMs;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) {
    const s = host.getMainBaseScale();
    host.sword.setScale(s, s).clearTint();
    host.finishAction();
  }
}

function updateStarburst(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  const cfg = BALANCE.ultimate.starburst;
  const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) { ctx.phase = 'ACTIVE'; ctx.stateTimerMs = 0; }
    return;
  }
  const cx = host.body.center.x;
  const cy = host.body.center.y - 4;
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      ctx.lockedAngle = host.getAimAngle();
      host.visual.setFlipX(Math.cos(ctx.lockedAngle) < 0);
      const flip = ctx.stepIdx % 2 === 1;
      const hx = host.visual.flipX ? -4 : 4;
      const off = flip ? -0.45 : 0.45;
      placeSkillBlade(host.sword, hx, 2, ctx.lockedAngle + off, 8, host.getMainBaseScale(), 1.28);
      placeSkillBlade(host.offSword, -hx, 3, ctx.lockedAngle - off, 8, host.getOffBaseScale(), 1.28);
      const col = flip ? 0x2ec4b6 : arch.colors.slash;
      ctx.vfx.spawnSlashArc(cx, cy, ctx.lockedAngle, cfg.range + 6, cfg.arcDeg, flip, true, col, Math.max(1, host.getUpgradeGlowTier()));
      ctx.vfx.shakeCamera(75, 0.006);
      AudioManager.playWeaponSlash(host.getMainWeaponType(), ctx.stepIdx, false);
      ctx.hitIds.clear();
      ctx.combat.performSlashHit(
        cx, cy, ctx.lockedAngle, cfg.range + 6, cfg.arcDeg,
        host.getAttackDamage() * cfg.hitDamageMult * ctx.activeRankMult, cfg.knockback * 0.6, true, ctx.hitIds, host.getEnemies(), true, true,
        { isHeavy: false, impactColor: col, impactCss: flip ? '#2dd4bf' : arch.colors.css, hitstopMs: 36 },
      );
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= cfg.hits) { ctx.phase = 'FINISHER'; ctx.stateTimerMs = cfg.finisherDelayMs; }
      else ctx.stateTimerMs = cfg.hitIntervalMs;
    }
    return;
  }
  if (ctx.phase === 'FINISHER') {
    if (ctx.stateTimerMs <= 0) {
      ctx.vfx.spawnCrossSlash(cx + Math.cos(ctx.lockedAngle) * 28, cy + Math.sin(ctx.lockedAngle) * 28, ctx.lockedAngle, cfg.finisherRange + 8, 0x2ec4b6, arch.colors.slash);
      ctx.vfx.shakeCamera(300, 0.014);
      AudioManager.playSonicLeapDash();
      AudioManager.playHeavySlam();
      ctx.hitIds.clear();
      ctx.combat.performSlashHit(
        cx, cy, ctx.lockedAngle, cfg.finisherRange + 8, 185,
        host.getAttackDamage() * cfg.finisherDamageMult * ctx.activeRankMult, cfg.knockback, true, ctx.hitIds, host.getEnemies(), true, true,
        { isHeavy: true, impactColor: 0xfacc15, impactCss: '#facc15', hitstopMs: 95, delayedPhantom: host.getMainWeaponType() === 'katana' },
      );
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = cfg.recoverMs;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) {
    const ms = host.getMainBaseScale();
    const os = host.getOffBaseScale();
    host.sword.setScale(ms, ms).clearTint();
    host.offSword.setScale(os, os).clearTint();
    host.finishAction();
  }
}

function updatePiercingGaleShot(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) { ctx.phase = 'ACTIVE'; ctx.stateTimerMs = 0; }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      const ang = host.getAimAngle();
      ctx.lockedAngle = ang;
      host.visual.setFlipX(Math.cos(ang) < 0);
      const cx = host.body.center.x;
      const cy = host.body.center.y - 4;
      const dmg = host.getAttackDamage() * 0.65 * ctx.activeRankMult;
      const style = withSkillAffinity(ctx, { isHeavy: true, impactColor: 0x34d399, impactCss: '#34d399', hitstopMs: 42 });
      for (const off of [-0.14, 0, 0.14]) {
        ctx.combat.spawnPlayerProjectile({
          x: cx + Math.cos(ang) * 16,
          y: cy + Math.sin(ang) * 16,
          angleRad: ang + off,
          speed: 670,
          damage: dmg,
          textureKey: 'player_arrow',
          tint: 0x34d399,
          lifetimeMs: 1350,
          knockback: 185,
          pierceCount: 6,
          aoeRadius: 56,
          piercesShield: true,
          breaksShield: true,
          style,
        });
      }
      ctx.vfx.spawnShockwave(cx, cy, 2.2, 0x34d399, 200, 10);
      ctx.vfx.shakeCamera(130, 0.007);
      AudioManager.playHeavySlam();
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 3) { ctx.phase = 'RECOVER'; ctx.stateTimerMs = 150; }
      else ctx.stateTimerMs = 175;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}
