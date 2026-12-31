import Phaser from 'phaser';
import { AudioManager } from '../../audio/AudioManager';
import { BALANCE } from '../../config/balance';
import { DEPTH, TEXTURE_KEYS } from '../../config/constants';
import { getSkillRankDamageMult } from '../../config/skillsConfig';
import { WEAPON_ARCHETYPES } from '../../config/weaponsConfig';
import { InventorySystem } from '../../items/InventorySystem';
import type { PlayerActionHost } from '../PlayerActions';
import { placeSkillBlade, skillLabelFor, withSkillAffinity, type SkillContext } from './SkillContext';

export function enterSlotQ(ctx: SkillContext, host: PlayerActionHost): void {
  const id = InventorySystem.equippedSkills.q;
  ctx.activeSkillId = id;
  ctx.activeRankMult = getSkillRankDamageMult(InventorySystem.getSkillRank(id));
  ctx.phase = 'WINDUP';
  ctx.stepIdx = 0;
  ctx.hitIds.clear();
  ctx.lockedAngle = host.getAimAngle();
  host.visual.setFlipX(Math.cos(ctx.lockedAngle) < 0);
  host.body.setVelocity(0, 0);

  if (id === 'thunder_blink') {
    ctx.stateTimerMs = 95;
    host.visual.setTint(0x38bdf8);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x38bdf8);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `⚡ ${skillLabelFor(id)}!`, '#38bdf8');
    AudioManager.playSonicLeapWindup();
    return;
  }

  if (id === 'whirlwind_tempest') {
    ctx.stateTimerMs = 110;
    host.visual.setTint(0x34d399);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x34d399);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `🌪️ ${skillLabelFor(id)}!`, '#34d399');
    AudioManager.playWindGust();
    return;
  }

  if (id === 'fireball_volley') {
    ctx.stateTimerMs = 100;
    host.visual.setTint(0xfb923c);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xfb923c);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `🔥 ${skillLabelFor(id)}!`, '#fb923c');
    AudioManager.playSonicLeapWindup();
    return;
  }

  if (id === 'molten_spear') {
    ctx.stateTimerMs = 120;
    host.visual.setTint(0xf97316);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xf97316);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `☄️ ${skillLabelFor(id)}!`, '#f97316');
    AudioManager.playSonicLeapWindup();
    return;
  }

  if (id === 'arrow_barrage') {
    ctx.stateTimerMs = 85;
    host.visual.setTint(0x4ade80);
    ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x4ade80);
    ctx.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `🏹 ${skillLabelFor(id)}!`, '#4ade80');
    AudioManager.playWindGust();
    return;
  }

  // Default: Gale Dash
  const cfg = BALANCE.swordSkill;
  const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
  ctx.stateTimerMs = cfg.windupMs;
  host.animator.setActionPose(Math.cos(ctx.lockedAngle) < 0 ? -12 : 12, 1.08);
  host.visual.setTint(arch.colors.slash);
  host.sword.setTint(arch.colors.core);
  placeSkillBlade(host.sword, host.visual.flipX ? -4 : 4, 2, ctx.lockedAngle, 7, host.getMainBaseScale(), 1.25);
  ctx.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, arch.colors.slash);
  AudioManager.playSonicLeapWindup();
}

export function updateSlotQ(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  if (ctx.activeSkillId === 'thunder_blink') { updateThunderBlink(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'whirlwind_tempest') { updateWhirlwindTempest(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'fireball_volley') { updateFireballVolley(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'molten_spear') { updateMoltenSpear(ctx, host, dt); return; }
  if (ctx.activeSkillId === 'arrow_barrage') { updateArrowBarrage(ctx, host, dt); return; }

  const cfg = BALANCE.swordSkill;
  const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.stateTimerMs = cfg.dashMs;
      ctx.startX = host.body.center.x;
      ctx.startY = host.body.center.y;
      host.body.setVelocity(Math.cos(ctx.lockedAngle) * cfg.dashSpeed, Math.sin(ctx.lockedAngle) * cfg.dashSpeed);
      ctx.vfx.shakeCamera(BALANCE.vfx.skillShakeMs + 50, BALANCE.vfx.skillShakeIntensity * 1.35);
      ctx.vfx.spawnDustPuff(ctx.startX, ctx.startY + 4, 7);
      ctx.vfx.spawnWeaponSlash({
        weaponType: host.getMainWeaponType(),
        evoStage: host.getMainEvoStage(),
        x: ctx.startX,
        y: ctx.startY - 4,
        angleRad: ctx.lockedAngle,
        range: 56 * arch.rangeMult,
        arcDeg: 140,
        flip: false,
        isFinisher: false,
        isSkill: true,
      });
      AudioManager.playSonicLeapDash();
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    placeSkillBlade(host.sword, host.visual.flipX ? -4 : 4, 2, ctx.lockedAngle, 8, host.getMainBaseScale(), 1.28);
    ctx.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, arch.colors.slash);
    ctx.vfx.spawnWeaponGhost(
      host.x + host.sword.x, host.y + host.sword.y, host.sword.texture.key,
      host.getMainOriginX(), host.sword.rotation, host.sword.flipY, host.sword.scaleX, host.sword.scaleY, arch.colors.core,
    );
    ctx.combat.performCircleHit(
      host.body.center.x, host.body.center.y, cfg.hitboxRadius + 4,
      host.getAttackDamage() * cfg.damageMult * ctx.activeRankMult, cfg.knockback, true, ctx.hitIds, host.getEnemies(), true, true,
      withSkillAffinity(ctx, { isHeavy: true, impactColor: arch.colors.slash, impactCss: arch.colors.css, hitstopMs: 62 }),
    );
    if (ctx.stateTimerMs <= 0) {
      ctx.vfx.spawnSonicLeapTrail(ctx.startX, ctx.startY, host.body.center.x, host.body.center.y, arch.colors.slash);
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

function updateThunderBlink(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.startX = host.body.center.x;
      ctx.startY = host.body.center.y;
      const wb = host.body.world.bounds;
      const destX = Phaser.Math.Clamp(ctx.startX + Math.cos(ctx.lockedAngle) * 145, wb.left + 40, wb.right - 40);
      const destY = Phaser.Math.Clamp(ctx.startY + Math.sin(ctx.lockedAngle) * 145, wb.top + 40, wb.bottom - 40);
      ctx.vfx.playSprite({ key: 'vfx_magic_blink', x: ctx.startX, y: ctx.startY, scale: 1.15, additive: true });
      ctx.vfx.playSprite({ key: 'vfx_sky_lightning', x: ctx.startX, y: ctx.startY - 12, scale: 1.05, additive: true });
      ctx.combat.drawLightningBolt(ctx.startX, ctx.startY, destX, destY, 0x38bdf8);

      host.body.reset(destX, destY);
      host.x = destX;
      host.y = destY;
      ctx.vfx.playSprite({ key: 'vfx_magic_blink', x: destX, y: destY, scale: 1.25, additive: true });
      ctx.vfx.playSprite({ key: 'vfx_sky_lightning', x: destX, y: destY - 12, scale: 1.25, additive: true });
      ctx.vfx.spawnGroundCrack(destX, destY + 6, 34, 0x38bdf8);
      ctx.vfx.flashScreen(0x38bdf8, 0.22, 160);
      ctx.vfx.shakeCamera(180, 0.009);
      ctx.vfx.punchZoom(1.06, 220);
      AudioManager.playThunder();
      AudioManager.playLightningZap();

      const dmg = host.getAttackDamage() * 1.85 * ctx.activeRankMult;
      ctx.combat.performCircleHit(destX, destY, 68, dmg, 240, true, ctx.hitIds, host.getEnemies(), true, true, withSkillAffinity(ctx, {
        isHeavy: true, impactColor: 0x38bdf8, impactCss: '#38bdf8', hitstopMs: 65,
      }));
      ctx.combat.triggerConduitBolt(destX, destY, host.getAttackDamage() * 0.75 * ctx.activeRankMult, host.getEnemies());
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = 110;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateWhirlwindTempest(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.stateTimerMs = 0;
      ctx.vfx.playSprite({ key: 'vfx_tornado', x: host.body.center.x, y: host.body.center.y, scale: 1.35, additive: true, loop: false });
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    const ang = host.getAimAngle();
    host.body.setVelocity(Math.cos(ang) * 185, Math.sin(ang) * 185);
    const spin = ctx.stepIdx * 1.45 + (1 - Math.max(0, ctx.stateTimerMs) / 130) * 3.1;
    placeSkillBlade(host.sword, 0, 2, spin, 8, host.getMainBaseScale(), 1.28);
    if (ctx.stateTimerMs <= 0) {
      const cx = host.body.center.x;
      const cy = host.body.center.y;
      ctx.hitIds.clear();
      ctx.vfx.spawnSlashArc(cx, cy, spin, 58, 340, ctx.stepIdx % 2 === 1, true, 0x34d399, 2);
      ctx.vfx.playSprite({ key: 'vfx_wind_gust', x: cx, y: cy, scale: 1.0, tint: 0x6ee7b7, additive: true });
      ctx.vfx.shakeCamera(70, 0.005);
      AudioManager.playWeaponSlash('battleaxe', ctx.stepIdx, ctx.stepIdx === 4);
      ctx.combat.performCircleHit(
        cx, cy, 62,
        host.getAttackDamage() * 0.48 * ctx.activeRankMult, 120, true, ctx.hitIds, host.getEnemies(), true, ctx.stepIdx === 4,
        withSkillAffinity(ctx, { isHeavy: ctx.stepIdx === 4, impactColor: 0x34d399, impactCss: '#34d399', hitstopMs: 32 }),
      );
      ctx.stepIdx += 1;
      if (ctx.stepIdx >= 5) {
        host.body.setVelocity(0, 0);
        ctx.phase = 'RECOVER';
        ctx.stateTimerMs = 110;
      } else {
        ctx.stateTimerMs = 125;
      }
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) {
    const s = host.getMainBaseScale();
    host.sword.setScale(s, s).clearTint();
    host.finishAction();
  }
}

function updateFireballVolley(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      ctx.phase = 'ACTIVE';
      ctx.startX = host.body.center.x;
      ctx.startY = host.body.center.y;
      ctx.stateTimerMs = 0;
      AudioManager.playSonicLeapDash();
    }
    return;
  }
  if (ctx.phase === 'ACTIVE') {
    if (ctx.stateTimerMs <= 0) {
      const dist = 56 + ctx.stepIdx * 48;
      const angles = [ctx.lockedAngle - 0.3, ctx.lockedAngle, ctx.lockedAngle + 0.3];
      const isExplode = ctx.stepIdx === 2;
      ctx.hitIds.clear();
      for (const a of angles) {
        const fx = ctx.startX + Math.cos(a) * dist;
        const fy = ctx.startY + Math.sin(a) * dist;
        ctx.vfx.playSprite({
          key: isExplode ? 'vfx_magic_explosion' : 'vfx_magic_fireball',
          x: fx,
          y: fy,
          scale: isExplode ? 1.2 : 1.05,
          rotation: isExplode ? 0 : a,
          additive: true,
          depth: DEPTH.vfx + 3,
        });
        ctx.combat.performCircleHit(
          fx, fy, isExplode ? 44 : 34,
          host.getAttackDamage() * 0.68 * ctx.activeRankMult, 150, true, ctx.hitIds, host.getEnemies(), true, isExplode,
          withSkillAffinity(ctx, { isHeavy: isExplode, impactColor: 0xfb923c, impactCss: '#fb923c', hitstopMs: isExplode ? 52 : 20 }),
        );
      }
      if (isExplode) {
        ctx.vfx.shakeCamera(160, 0.0085);
        AudioManager.playHeavySlam();
        ctx.phase = 'RECOVER';
        ctx.stateTimerMs = 110;
      } else {
        ctx.stepIdx += 1;
        ctx.stateTimerMs = 80;
      }
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateMoltenSpear(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      const ox = host.body.center.x;
      const oy = host.body.center.y;
      const dmg = host.getAttackDamage() * 1.95 * ctx.activeRankMult;
      ctx.vfx.shakeCamera(210, 0.01);
      ctx.vfx.flashScreen(0xf97316, 0.18, 160);
      AudioManager.playVorpalThrust();
      AudioManager.playHeavySlam();

      for (let i = 1; i <= 5; i += 1) {
        const dist = i * 42;
        const px = ox + Math.cos(ctx.lockedAngle) * dist;
        const py = oy + Math.sin(ctx.lockedAngle) * dist;
        ctx.vfx.playSprite({
          key: 'vfx_magic_molten_spear',
          x: px,
          y: py,
          scale: 1.15,
          rotation: ctx.lockedAngle + Math.PI / 2,
          additive: true,
          depth: DEPTH.vfx + 3,
        });
        if (i === 5) {
          ctx.vfx.playSprite({ key: 'vfx_magic_explosion', x: px, y: py, scale: 1.35, additive: true, depth: DEPTH.vfx + 4 });
          ctx.vfx.spawnGroundCrack(px, py + 4, 38, 0xf97316);
        }
        ctx.combat.performCircleHit(
          px, py, 38,
          dmg, 230, true, ctx.hitIds, host.getEnemies(), true, true,
          withSkillAffinity(ctx, { isHeavy: true, impactColor: 0xf97316, impactCss: '#fb923c', hitstopMs: 65 }),
        );
      }
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = 130;
    }
    return;
  }
  if (ctx.stateTimerMs <= 0) host.finishAction();
}

function updateArrowBarrage(ctx: SkillContext, host: PlayerActionHost, dt: number): void {
  ctx.stateTimerMs -= dt;
  if (ctx.phase === 'WINDUP') {
    if (ctx.stateTimerMs <= 0) {
      const cx = host.body.center.x;
      const cy = host.body.center.y - 4;
      const dmg = host.getAttackDamage() * 0.58 * ctx.activeRankMult;
      const style = withSkillAffinity(ctx, { isHeavy: false, impactColor: 0x4ade80, impactCss: '#4ade80', hitstopMs: 26 });
      for (const off of [-0.24, -0.12, 0, 0.12, 0.24]) {
        ctx.combat.spawnPlayerProjectile({
          x: cx + Math.cos(ctx.lockedAngle) * 14,
          y: cy + Math.sin(ctx.lockedAngle) * 14,
          angleRad: ctx.lockedAngle + off,
          speed: 540,
          damage: dmg,
          textureKey: 'player_arrow',
          tint: 0x4ade80,
          lifetimeMs: 950,
          knockback: 115,
          pierceCount: 2,
          piercesShield: true,
          style,
        });
      }
      // Evasive backstep away from aim direction
      host.body.setVelocity(-Math.cos(ctx.lockedAngle) * 280, -Math.sin(ctx.lockedAngle) * 280);
      ctx.vfx.spawnDustPuff(cx, cy + 8, 6);
      ctx.vfx.shakeCamera(90, 0.004);
      AudioManager.playSlash(1);
      ctx.phase = 'RECOVER';
      ctx.stateTimerMs = 150;
    }
    return;
  }
  host.body.setVelocity(host.body.velocity.x * 0.85, host.body.velocity.y * 0.85);
  if (ctx.stateTimerMs <= 0) { host.body.setVelocity(0, 0); host.finishAction(); }
}
