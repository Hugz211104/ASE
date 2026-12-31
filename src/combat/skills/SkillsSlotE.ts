import { AudioManager } from '../../audio/AudioManager';
import { BALANCE } from '../../config/balance';
import { DEPTH } from '../../config/constants';
import { getSkillRankDamageMult } from '../../config/skillsConfig';
import { WEAPON_ARCHETYPES } from '../../config/weaponsConfig';
import { InventorySystem } from '../../items/InventorySystem';
import type { PlayerActionHost } from '../PlayerActions';
import { skillLabelFor, withSkillAffinity, type SkillContext } from './SkillContext';

export function enterSlotE(ctx: SkillContext, host: PlayerActionHost): void {
  const id = InventorySystem.equippedSkills.e;
  ctx.activeSkillId = id;
  ctx.activeRankMult = getSkillRankDamageMult(InventorySystem.getSkillRank(id));
  ctx.phase = 'WINDUP';
  ctx.stepIdx = 0;
  ctx.hitIds.clear();
  ctx.lockedAngle = host.getAimAngle();
  host.visual.setFlipX(Math.cos(ctx.lockedAngle) < 0);
  host.body.setVelocity(0, 0);

  if (id === 'meteor_cataclysm') {
    const cur = host.getCursorWorldPos();
    const dx = cur.x - host.body.center.x;
    const dy = cur.y - host.body.center.y;
    const d = Math.hypot(dx, dy);
    const clamp = Math.min(d, 155);
    const ang = Math.atan2(dy, dx);
    ctx.targetX = host.body.center.x + Math.cos(ang) * clamp;
    ctx.targetY = host.body.center.y + Math.sin(ang) * clamp;
    ctx.stateTimerMs = 200;
    host.visual.setTint(0xf97316);
    ctx.vfx.spawnGroundTelegraph(ctx.targetX, ctx.targetY, 72, 210, 0xf97316);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `☄️ ${skillLabelFor(id)}!`, '#f97316');
    AudioManager.playUltimateCharge(false);
    return;
  }

  if (id === 'glacial_lotus') {
    ctx.stateTimerMs = 135;
    host.visual.setTint(0x67e8f9);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x67e8f9);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `❄️ ${skillLabelFor(id)}!`, '#67e8f9');
    AudioManager.playSonicLeapWindup();
    return;
  }

  if (id === 'earth_spikes') {
    const cur = host.getCursorWorldPos();
    const dx = cur.x - host.body.center.x;
    const dy = cur.y - host.body.center.y;
    ctx.lockedAngle = Math.atan2(dy, dx);
    ctx.startX = host.body.center.x;
    ctx.startY = host.body.center.y;
    ctx.stateTimerMs = 120;
    host.visual.setTint(0xd97706);
    ctx.vfx.spawnSonicLeapAura(ctx.startX, ctx.startY, 0xd97706);
    ctx.vfx.spawnTextPopup(ctx.startX, host.y - 24, `🪨 ${skillLabelFor(id)}!`, '#f59e0b');
    AudioManager.playSonicLeapWindup();
    return;
  }

  if (id === 'healing_sanctuary') {
    ctx.stateTimerMs = 125;
    host.visual.setTint(0x4ade80);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x4ade80);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `💚 ${skillLabelFor(id)}!`, '#4ade80');
    AudioManager.playParrySuccess();
    return;
  }

  if (id === 'rain_of_arrows') {
    const cur = host.getCursorWorldPos();
    const dx = cur.x - host.body.center.x;
    const dy = cur.y - host.body.center.y;
    const clamp = Math.min(Math.hypot(dx, dy), 185);
    const ang = Math.atan2(dy, dx);
    ctx.targetX = host.body.center.x + Math.cos(ang) * clamp;
    ctx.targetY = host.body.center.y + Math.sin(ang) * clamp;
    ctx.stateTimerMs = 140;
    host.visual.setTint(0xfacc15);
    ctx.vfx.spawnGroundTelegraph(ctx.targetX, ctx.targetY, 82, 200, 0x4ade80);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `🏹 ${skillLabelFor(id)}!`, '#fde047');
    AudioManager.playWindGust();
    return;
  }

  // Default: Quad Nova
  const cfg = BALANCE.swordSkill2;
  const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
  ctx.stateTimerMs = cfg.windupMs;
  ctx.sqCenterX = host.body.center.x + Math.cos(ctx.lockedAngle) * cfg.reach;
  ctx.sqCenterY = host.body.center.y + Math.sin(ctx.lockedAngle) * cfg.reach;
  host.visual.setTint(arch.colors.slash);
  ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, arch.colors.slash);
  AudioManager.playSonicLeapWindup();
}

export function updateSlotE(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  if (ctx.activeSkillId === 'meteor_cataclysm') { updateMeteorCataclysm(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'glacial_lotus') { updateGlacialLotus(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'earth_spikes') { updateEarthSpikes(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'healing_sanctuary') { updateHealingSanctuary(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'rain_of_arrows') { updateRainOfArrows(ctx, host, dt); return; }

  const cfg = BALANCE.swordSkill2;
  const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) { ctx.phase = 'ACTIVE'; ctx.stateTimerMs = 0; }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      ctx.hitIds.clear();
      const isLast = ctx.stepIdx === 3;
      ctx.vfx.spawnSquareEdge(ctx.sqCenterX, ctx.sqCenterY, ctx.lockedAngle, cfg.squareSize, ctx.stepIdx, arch.colors.slash);
      ctx.vfx.shakeCamera(isLast ? 170 : 75, isLast ? 0.0085 : 0.0045);
      AudioManager.playWeaponSlash(host.getMainWeaponType(), ctx.stepIdx, isLast);
      if (isLast) {
        ctx.vfx.playSprite({ key: 'vfx_magic_aura_ring', x: ctx.sqCenterX, y: ctx.sqCenterY, scale: 1.35, additive: true, depth: DEPTH.vfx + 3 });
        AudioManager.playHeavySlam();
      }
      ctx.combat.performCircleHit(
        ctx.sqCenterX, ctx.sqCenterY, cfg.hitRadius + (isLast ? 8 : 0),
        host.getAttackDamage() * cfg.damagePerHitMult * (isLast ? 1.35 : 1) * ctx.activeRankMult, cfg.knockback, true, ctx.hitIds, host.getEnemies(), isLast, isLast,
        withSkillAffinity(ctx, { isHeavy: isLast, impactColor: arch.colors.slash, impactCss: arch.colors.css, delayedPhantom: host.getMainWeaponType() === 'katana' && isLast }),
      );
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 4) { ctx.phase = 'RECOVER'; ctx.stateTimerMs = cfg.recoverMs; }
      else ctx.stateTimerMs = cfg.slashIntervalMs;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateMeteorCataclysm(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      const tx = ctx.targetX;
      const ty = ctx.targetY;
      ctx.vfx.playSprite({ key: 'vfx_lava_pillar', x: tx, y: ty - 14, scale: 1.4, additive: true, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_magic_explosion', x: tx, y: ty, scale: 1.65, additive: true, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_magic_rocks', x: tx, y: ty + 4, scale: 1.35, depth: DEPTH.vfx + 2 });
      ctx.vfx.playSprite({ key: 'vfx_golden_quake', x: tx, y: ty + 6, scale: 1.25, depth: DEPTH.vfx + 1 });
      ctx.vfx.spawnGroundCrack(tx, ty + 6, 54, 0xf97316);
      ctx.vfx.spawnHeavyDebris(tx, ty, 0, 16, 0xfde047);
      ctx.vfx.flashScreen(0xf97316, 0.24, 200);
      ctx.vfx.shakeCamera(260, 0.012);
      ctx.vfx.punchZoom(1.075, 260);
      AudioManager.playHeavySlam();
      AudioManager.playShatter(true);
      ctx.combat.performCircleHit(
        tx, ty, 78,
        host.getAttackDamage() * 2.3 * ctx.activeRankMult, 280, true, ctx.hitIds, host.getEnemies(), true, true,
        withSkillAffinity(ctx, { isHeavy: true, impactColor: 0xf97316, impactCss: '#fb923c', hitstopMs: 80 }),
      );
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = 150;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateGlacialLotus(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      const cx = host.body.center.x;
      const cy = host.body.center.y;
      ctx.vfx.playSprite({ key: 'vfx_frost_vortex', x: cx, y: cy, scale: 1.55, additive: true, depth: DEPTH.vfx + 2 });
      ctx.vfx.playSprite({ key: 'vfx_magic_petrify', x: cx, y: cy, scale: 1.65, tint: 0x67e8f9, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_constellation', x: cx, y: cy, scale: 1.35, tint: 0x67e8f9, additive: true, depth: DEPTH.vfx + 3 });
      ctx.vfx.spawnShockwave(cx, cy, 4.4, 0x67e8f9, 340, 16);
      ctx.vfx.flashScreen(0x67e8f9, 0.2, 180);
      ctx.vfx.shakeCamera(180, 0.008);
      ctx.vfx.punchZoom(1.055, 220);
      AudioManager.playShatter(false);
      AudioManager.playParrySuccess();
      host.refillGuardFull();

      const enemies = host.getEnemies();
      ctx.combat.performCircleHit(
        cx, cy, 88,
        host.getAttackDamage() * 1.9 * ctx.activeRankMult, 180, true, ctx.hitIds, enemies, true, true,
        withSkillAffinity(ctx, { isHeavy: true, impactColor: 0x67e8f9, impactCss: '#67e8f9', hitstopMs: 65 }),
      );
      for (const e of enemies) {
        if (e.alive && ctx.hitIds.has(e.enemyId)) {
          e.applyStagger(1800);
          ctx.vfx.spawnTextPopup(e.hitboxCenterX, e.y - 26, '❄️ ĐÓNG BĂNG!', '#67e8f9');
        }
      }
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = 130;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateEarthSpikes(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) { ctx.phase = 'ACTIVE'; ctx.stateTimerMs = 0; }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      const dist = 36 + ctx.stepIdx * 36;
      const px = ctx.startX + Math.cos(ctx.lockedAngle) * dist;
      const py = ctx.startY + Math.sin(ctx.lockedAngle) * dist;
      ctx.vfx.playSprite({ key: 'vfx_magic_earth_spike', x: px, y: py, scale: 1.25, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_magic_roots', x: px, y: py + 4, scale: 1.1, depth: DEPTH.vfx + 2 });
      ctx.vfx.spawnGroundCrack(px, py + 6, 26, 0xd97706);
      ctx.vfx.shakeCamera(110, 0.007);
      AudioManager.playHeavySlam();

      const enemies = host.getEnemies();
      const prevCount = ctx.hitIds.size;
      ctx.combat.performCircleHit(
        px, py, 44,
        host.getAttackDamage() * 1.95 * ctx.activeRankMult, 140, true, ctx.hitIds, enemies, true, true,
        withSkillAffinity(ctx, { isHeavy: true, impactColor: 0xd97706, impactCss: '#f59e0b', hitstopMs: 42 }),
      );
      if (ctx.hitIds.size > prevCount) {
        for (const e of enemies) {
          if (e.alive && ctx.hitIds.has(e.enemyId)) {
            e.applyStagger(1500);
            ctx.vfx.spawnTextPopup(e.hitboxCenterX, e.y - 24, '🌿 TRÓI CHÂN!', '#f59e0b');
          }
        }
      }
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 5) { ctx.phase = 'RECOVER'; ctx.stateTimerMs = 130; }
      else ctx.stateTimerMs = 70;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateHealingSanctuary(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      const cx = host.body.center.x;
      const cy = host.body.center.y;
      const healAmt = Math.round(host.getMaxHp() * 0.25);
      host.healFlat(healAmt);
      host.refillGuardFull();
      ctx.vfx.playSprite({ key: 'vfx_magic_heal', x: cx, y: cy - 4, scale: 1.55, additive: true, depth: DEPTH.vfx + 3 });
      ctx.vfx.playSprite({ key: 'vfx_water_geyser', x: cx, y: cy - 8, scale: 1.25, tint: 0x86efac, additive: true, depth: DEPTH.vfx + 2 });
      ctx.vfx.spawnShockwave(cx, cy, 3.8, 0x4ade80, 320, 14);
      ctx.vfx.flashScreen(0x4ade80, 0.16, 170);
      ctx.vfx.spawnTextPopup(cx, host.y - 26, `+${healAmt} HP & ĐẦY THỦ!`, '#4ade80');
      AudioManager.playLevelUp();

      ctx.combat.performCircleHit(
        cx, cy, 86,
        host.getAttackDamage() * 1.5 * ctx.activeRankMult, 310, true, ctx.hitIds, host.getEnemies(), true, true,
        withSkillAffinity(ctx, { isHeavy: true, impactColor: 0x4ade80, impactCss: '#4ade80', hitstopMs: 45 }),
      );
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = 120;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateRainOfArrows(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) { ctx.phase = 'ACTIVE'; ctx.stateTimerMs = 0; }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      ctx.hitIds.clear();
      const tx = ctx.targetX;
      const ty = ctx.targetY;
      ctx.vfx.spawnShockwave(tx, ty, 3.4, 0x4ade80, 240, 12);
      ctx.vfx.spawnDeflectSparks(tx + (ctx.stepIdx - 1) * 22, ty - 6, 10);
      ctx.vfx.spawnDustPuff(tx, ty + 4, 8);
      ctx.vfx.shakeCamera(110, 0.005);
      AudioManager.playSlash(ctx.stepIdx % 3);
      ctx.combat.performCircleHit(
        tx, ty, 82,
        host.getAttackDamage() * 0.78 * ctx.activeRankMult, 120, true, ctx.hitIds, host.getEnemies(), true, true,
        withSkillAffinity(ctx, { isHeavy: ctx.stepIdx === 2, impactColor: 0xfacc15, impactCss: '#fde047', hitstopMs: 36 }),
      );
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 3) { ctx.phase = 'RECOVER'; ctx.stateTimerMs = 120; }
      else ctx.stateTimerMs = 180;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}
