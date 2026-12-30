import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { DEPTH, TEXTURE_KEYS } from '../config/constants';
import {
  getSkillRankDamageMult,
  SKILLS_BY_ID,
  type ActiveSkillId,
} from '../config/skillsConfig';
import { WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import type { CombatSystem } from './CombatSystem';
import type { PlayerActionHost } from './PlayerActions';
import type { VfxManager } from './VfxManager';

export class PlayerSkillController {
  private readonly hitIds = new Set<number>();
  private stateTimerMs = 0;
  private lockedAngle = 0;
  private phase: 'WINDUP' | 'ACTIVE' | 'FINISHER' | 'RECOVER' = 'WINDUP';
  private startX = 0;
  private startY = 0;
  private targetX = 0;
  private targetY = 0;
  private stepIdx = 0;
  private sqCenterX = 0;
  private sqCenterY = 0;
  private ultIsStarburst = false;
  private activeSkillId: ActiveSkillId = 'gale_dash';
  private activeRankMult = 1;

  constructor(
    private readonly combat: CombatSystem,
    private readonly vfx: VfxManager,
  ) {}

  private placeBlade(
    s: Phaser.GameObjects.Sprite,
    hx: number,
    hy: number,
    ang: number,
    reach: number,
    baseScale: number,
    sx = 1,
  ): void {
    s.setPosition(hx + Math.cos(ang) * reach, hy + Math.sin(ang) * reach)
      .setRotation(ang)
      .setFlipY(Math.cos(ang) < 0)
      .setScale(baseScale * sx, baseScale * (sx > 1.1 ? 1.1 : 1));
  }

  private labelFor(id: ActiveSkillId): string {
    const c = SKILLS_BY_ID[id];
    return I18n.getLang() === 'vi' ? c.nameVi : c.nameEn;
  }

  // ==================== SLOT Q (Gale Dash / Thunder Blink / Cyclone Tempest) ====================
  enterSonicLeap(host: PlayerActionHost): void {
    const id = InventorySystem.equippedSkills.q;
    this.activeSkillId = id;
    this.activeRankMult = getSkillRankDamageMult(InventorySystem.getSkillRank(id));
    this.phase = 'WINDUP';
    this.stepIdx = 0;
    this.hitIds.clear();
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.body.setVelocity(0, 0);

    if (id === 'thunder_blink') {
      this.stateTimerMs = 95;
      host.visual.setTint(0x38bdf8);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x38bdf8);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `⚡ ${this.labelFor(id)}!`, '#38bdf8');
      AudioManager.playSonicLeapWindup();
      return;
    }

    if (id === 'whirlwind_tempest') {
      this.stateTimerMs = 110;
      host.visual.setTint(0x34d399);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x34d399);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `🌪️ ${this.labelFor(id)}!`, '#34d399');
      AudioManager.playWindGust();
      return;
    }

    // Default: Gale Dash
    const cfg = BALANCE.swordSkill;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs = cfg.windupMs;
    host.animator.setActionPose(Math.cos(this.lockedAngle) < 0 ? -12 : 12, 1.08);
    host.visual.setTint(arch.colors.slash);
    host.sword.setTint(arch.colors.core);
    this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 7, host.getMainBaseScale(), 1.25);
    this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, arch.colors.slash);
    AudioManager.playSonicLeapWindup();
  }

  updateSonicLeap(host: PlayerActionHost, dt: number): void {
    if (this.activeSkillId === 'thunder_blink') { this.updateThunderBlink(host, dt); return; }
    if (this.activeSkillId === 'whirlwind_tempest') { this.updateWhirlwindTempest(host, dt); return; }

    const cfg = BALANCE.swordSkill;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = cfg.dashMs;
        this.startX = host.body.center.x;
        this.startY = host.body.center.y;
        host.body.setVelocity(Math.cos(this.lockedAngle) * cfg.dashSpeed, Math.sin(this.lockedAngle) * cfg.dashSpeed);
        this.vfx.shakeCamera(BALANCE.vfx.skillShakeMs + 50, BALANCE.vfx.skillShakeIntensity * 1.35);
        this.vfx.spawnDustPuff(this.startX, this.startY + 4, 7);
        this.vfx.spawnWeaponSlash({
          weaponType: host.getMainWeaponType(),
          evoStage: host.getMainEvoStage(),
          x: this.startX,
          y: this.startY - 4,
          angleRad: this.lockedAngle,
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
    if (this.phase === 'ACTIVE') {
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 8, host.getMainBaseScale(), 1.28);
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, arch.colors.slash);
      this.vfx.spawnWeaponGhost(
        host.x + host.sword.x, host.y + host.sword.y, host.sword.texture.key,
        host.getMainOriginX(), host.sword.rotation, host.sword.flipY, host.sword.scaleX, host.sword.scaleY, arch.colors.core,
      );
      this.combat.performCircleHit(
        host.body.center.x, host.body.center.y, cfg.hitboxRadius + 4,
        host.getAttackDamage() * cfg.damageMult * this.activeRankMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
        { isHeavy: true, impactColor: arch.colors.slash, impactCss: arch.colors.css, hitstopMs: 62 },
      );
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnSonicLeapTrail(this.startX, this.startY, host.body.center.x, host.body.center.y, arch.colors.slash);
        AudioManager.playHeavySlam();
        host.body.setVelocity(0, 0);
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      const s = host.getMainBaseScale();
      host.sword.setScale(s, s).clearTint();
      host.finishAction();
    }
  }

  private updateThunderBlink(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.startX = host.body.center.x;
        this.startY = host.body.center.y;
        const wb = host.body.world.bounds;
        const destX = Phaser.Math.Clamp(this.startX + Math.cos(this.lockedAngle) * 145, wb.left + 40, wb.right - 40);
        const destY = Phaser.Math.Clamp(this.startY + Math.sin(this.lockedAngle) * 145, wb.top + 40, wb.bottom - 40);
        this.vfx.playSprite({ key: 'vfx_sky_lightning', x: this.startX, y: this.startY - 12, scale: 1.05, additive: true });
        this.combat.drawLightningBolt(this.startX, this.startY, destX, destY, 0x38bdf8);

        // Instant thunder blink!
        host.body.reset(destX, destY);
        host.x = destX;
        host.y = destY;
        this.vfx.playSprite({ key: 'vfx_sky_lightning', x: destX, y: destY - 12, scale: 1.25, additive: true });
        this.vfx.spawnGroundCrack(destX, destY + 6, 34, 0x38bdf8);
        this.vfx.flashScreen(0x38bdf8, 0.22, 160);
        this.vfx.shakeCamera(180, 0.009);
        this.vfx.punchZoom(1.06, 220);
        AudioManager.playThunder();
        AudioManager.playLightningZap();

        const dmg = host.getAttackDamage() * 2.8 * this.activeRankMult;
        this.combat.performCircleHit(destX, destY, 68, dmg, 240, true, this.hitIds, host.getEnemies(), true, true, {
          isHeavy: true, impactColor: 0x38bdf8, impactCss: '#38bdf8', hitstopMs: 65,
        });
        this.combat.triggerConduitBolt(destX, destY, host.getAttackDamage() * 1.2 * this.activeRankMult, host.getEnemies());
        this.phase = 'RECOVER';
        this.stateTimerMs = 110;
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  private updateWhirlwindTempest(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = 0;
        this.vfx.playSprite({ key: 'vfx_tornado', x: host.body.center.x, y: host.body.center.y, scale: 1.35, additive: true, loop: false });
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      const ang = host.getAimAngle();
      host.body.setVelocity(Math.cos(ang) * 185, Math.sin(ang) * 185);
      const spin = this.stepIdx * 1.45 + (1 - Math.max(0, this.stateTimerMs) / 130) * 3.1;
      this.placeBlade(host.sword, 0, 2, spin, 8, host.getMainBaseScale(), 1.28);
      if (this.stateTimerMs <= 0) {
        const cx = host.body.center.x;
        const cy = host.body.center.y;
        this.hitIds.clear();
        this.vfx.spawnSlashArc(cx, cy, spin, 58, 340, this.stepIdx % 2 === 1, true, 0x34d399, 2);
        this.vfx.playSprite({ key: 'vfx_wind_gust', x: cx, y: cy, scale: 1.0, tint: 0x6ee7b7, additive: true });
        this.vfx.shakeCamera(70, 0.005);
        AudioManager.playWeaponSlash('battleaxe', this.stepIdx, this.stepIdx === 4);
        this.combat.performCircleHit(
          cx, cy, 62,
          host.getAttackDamage() * 0.95 * this.activeRankMult, 120, true, this.hitIds, host.getEnemies(), true, this.stepIdx === 4,
          { isHeavy: this.stepIdx === 4, impactColor: 0x34d399, impactCss: '#34d399', hitstopMs: 32 },
        );
        this.stepIdx += 1;
        if (this.stepIdx >= 5) {
          host.body.setVelocity(0, 0);
          this.phase = 'RECOVER';
          this.stateTimerMs = 110;
        } else {
          this.stateTimerMs = 125;
        }
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      const s = host.getMainBaseScale();
      host.sword.setScale(s, s).clearTint();
      host.finishAction();
    }
  }

  // ==================== SLOT E (Quad Nova / Inferno Cataclysm / Glacial Lotus) ====================
  enterHorizontalSquare(host: PlayerActionHost): void {
    const id = InventorySystem.equippedSkills.e;
    this.activeSkillId = id;
    this.activeRankMult = getSkillRankDamageMult(InventorySystem.getSkillRank(id));
    this.phase = 'WINDUP';
    this.stepIdx = 0;
    this.hitIds.clear();
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.body.setVelocity(0, 0);

    if (id === 'meteor_cataclysm') {
      const cur = host.getCursorWorldPos();
      const dx = cur.x - host.body.center.x;
      const dy = cur.y - host.body.center.y;
      const d = Math.hypot(dx, dy);
      const clamp = Math.min(d, 155);
      const ang = Math.atan2(dy, dx);
      this.targetX = host.body.center.x + Math.cos(ang) * clamp;
      this.targetY = host.body.center.y + Math.sin(ang) * clamp;
      this.stateTimerMs = 200;
      host.visual.setTint(0xf97316);
      this.vfx.spawnGroundTelegraph(this.targetX, this.targetY, 72, 210, 0xf97316);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `☄️ ${this.labelFor(id)}!`, '#f97316');
      AudioManager.playUltimateCharge(false);
      return;
    }

    if (id === 'glacial_lotus') {
      this.stateTimerMs = 135;
      host.visual.setTint(0x67e8f9);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x67e8f9);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, `❄️ ${this.labelFor(id)}!`, '#67e8f9');
      AudioManager.playSonicLeapWindup();
      return;
    }

    // Default: Quad Nova
    const cfg = BALANCE.swordSkill2;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs = cfg.windupMs;
    this.sqCenterX = host.body.center.x + Math.cos(this.lockedAngle) * cfg.reach;
    this.sqCenterY = host.body.center.y + Math.sin(this.lockedAngle) * cfg.reach;
    host.visual.setTint(arch.colors.slash);
    this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, arch.colors.slash);
    AudioManager.playSonicLeapWindup();
  }

  updateHorizontalSquare(host: PlayerActionHost, dt: number): void {
    if (this.activeSkillId === 'meteor_cataclysm') { this.updateMeteorCataclysm(host, dt); return; }
    if (this.activeSkillId === 'glacial_lotus') { this.updateGlacialLotus(host, dt); return; }

    const cfg = BALANCE.swordSkill2;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) { this.phase = 'ACTIVE'; this.stateTimerMs = 0; }
      return;
    }
    if (this.phase === 'ACTIVE') {
      if (this.stateTimerMs <= 0) {
        this.hitIds.clear();
        const isLast = this.stepIdx === 3;
        this.vfx.spawnSquareEdge(this.sqCenterX, this.sqCenterY, this.lockedAngle, cfg.squareSize, this.stepIdx, arch.colors.slash);
        this.vfx.shakeCamera(isLast ? 170 : 75, isLast ? 0.0085 : 0.0045);
        AudioManager.playWeaponSlash(host.getMainWeaponType(), this.stepIdx, isLast);
        if (isLast) AudioManager.playHeavySlam();
        this.combat.performCircleHit(
          this.sqCenterX, this.sqCenterY, cfg.hitRadius + (isLast ? 8 : 0),
          host.getAttackDamage() * cfg.damagePerHitMult * (isLast ? 1.35 : 1) * this.activeRankMult, cfg.knockback, true, this.hitIds, host.getEnemies(), isLast, isLast,
          { isHeavy: isLast, impactColor: arch.colors.slash, impactCss: arch.colors.css, delayedPhantom: host.getMainWeaponType() === 'katana' && isLast },
        );
        this.stepIdx += 1;
        if (this.stepIdx >= 4) { this.phase = 'RECOVER'; this.stateTimerMs = cfg.recoverMs; }
        else this.stateTimerMs = cfg.slashIntervalMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  private updateMeteorCataclysm(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        const tx = this.targetX;
        const ty = this.targetY;
        this.vfx.playSprite({ key: 'vfx_lava_pillar', x: tx, y: ty - 14, scale: 1.4, additive: true, depth: DEPTH.vfx + 3 });
        this.vfx.playSprite({ key: 'vfx_boss_explosion', x: tx, y: ty, scale: 1.35, tint: 0xf97316, additive: true, depth: DEPTH.vfx + 2 });
        this.vfx.playSprite({ key: 'vfx_golden_quake', x: tx, y: ty + 6, scale: 1.25, depth: DEPTH.vfx + 1 });
        this.vfx.spawnGroundCrack(tx, ty + 6, 54, 0xf97316);
        this.vfx.spawnHeavyDebris(tx, ty, 0, 16, 0xfde047);
        this.vfx.flashScreen(0xf97316, 0.24, 200);
        this.vfx.shakeCamera(260, 0.012);
        this.vfx.punchZoom(1.075, 260);
        AudioManager.playHeavySlam();
        AudioManager.playShatter(true);
        this.combat.performCircleHit(
          tx, ty, 78,
          host.getAttackDamage() * 3.6 * this.activeRankMult, 280, true, this.hitIds, host.getEnemies(), true, true,
          { isHeavy: true, impactColor: 0xf97316, impactCss: '#fb923c', hitstopMs: 80 },
        );
        this.phase = 'RECOVER';
        this.stateTimerMs = 150;
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  private updateGlacialLotus(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        const cx = host.body.center.x;
        const cy = host.body.center.y;
        this.vfx.playSprite({ key: 'vfx_frost_vortex', x: cx, y: cy, scale: 1.55, additive: true, depth: DEPTH.vfx + 2 });
        this.vfx.playSprite({ key: 'vfx_constellation', x: cx, y: cy, scale: 1.35, tint: 0x67e8f9, additive: true, depth: DEPTH.vfx + 3 });
        this.vfx.spawnShockwave(cx, cy, 4.4, 0x67e8f9, 340, 16);
        this.vfx.flashScreen(0x67e8f9, 0.2, 180);
        this.vfx.shakeCamera(180, 0.008);
        this.vfx.punchZoom(1.055, 220);
        AudioManager.playShatter(false);
        AudioManager.playParrySuccess();
        host.refillGuardFull();

        const enemies = host.getEnemies();
        this.combat.performCircleHit(
          cx, cy, 88,
          host.getAttackDamage() * 2.9 * this.activeRankMult, 180, true, this.hitIds, enemies, true, true,
          { isHeavy: true, impactColor: 0x67e8f9, impactCss: '#67e8f9', hitstopMs: 65 },
        );
        for (const e of enemies) {
          if (e.alive && this.hitIds.has(e.enemyId)) {
            e.applyStagger(1800);
            this.vfx.spawnTextPopup(e.hitboxCenterX, e.y - 26, '❄️ ĐÓNG BĂNG!', '#67e8f9');
          }
        }
        this.phase = 'RECOVER';
        this.stateTimerMs = 130;
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  // ==================== SLOT R (Crimson/Flurry / Judgement of Heaven / Abyssal Cut) ====================
  enterUltimate(host: PlayerActionHost): void {
    const id = InventorySystem.equippedSkills.r;
    this.activeSkillId = id;
    this.activeRankMult = getSkillRankDamageMult(InventorySystem.getSkillRank(id));
    this.phase = 'WINDUP';
    this.stepIdx = 0;
    this.hitIds.clear();
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.body.setVelocity(0, 0);

    if (id === 'judgement_of_heaven') {
      this.stateTimerMs = 200;
      host.visual.setTint(0xfacc15);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xfacc15);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 26, `⚔️ ${this.labelFor(id)}!`, '#facc15');
      this.vfx.flashScreen(0xfacc15, 0.22, 220);
      this.vfx.punchZoom(1.06, 240);
      AudioManager.playUltimateCharge(true);
      return;
    }

    if (id === 'abyssal_void_slash') {
      this.stateTimerMs = 190;
      host.visual.setTint(0xc084fc);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xc084fc);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 26, `🌀 ${this.labelFor(id)}!`, '#c084fc');
      this.vfx.flashScreen(0xc084fc, 0.22, 220);
      this.vfx.punchZoom(1.065, 240);
      AudioManager.playUltimateCharge(true);
      return;
    }

    // Default: Crimson Pierce / Tempest Flurry
    this.ultIsStarburst = host.hasDualBlades();
    if (this.ultIsStarburst) {
      this.stateTimerMs = BALANCE.ultimate.starburst.windupMs;
      host.visual.setTint(0x90e0ef);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xe0fbfc);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, t('combat.flurry'), '#4cc9f0');
      this.vfx.flashScreen(0x38bdf8, 0.16, 180);
    } else {
      this.stateTimerMs = BALANCE.ultimate.vorpal.windupMs;
      host.visual.setTint(0xff4d6d);
      host.sword.setTint(0xffccd5);
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 8, host.getMainBaseScale(), 1.42);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xe63946);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, t('combat.pierce'), '#ff4d6d');
      this.vfx.flashScreen(0xe63946, 0.18, 200);
    }
    this.vfx.punchZoom(1.05, 220);
    AudioManager.playUltimateCharge(this.ultIsStarburst);
  }

  updateUltimate(host: PlayerActionHost, dt: number): void {
    if (this.activeSkillId === 'judgement_of_heaven') { this.updateJudgement(host, dt); return; }
    if (this.activeSkillId === 'abyssal_void_slash') { this.updateAbyssalVoid(host, dt); return; }
    if (this.ultIsStarburst) this.updateStarburst(host, dt);
    else this.updateVorpal(host, dt);
  }

  private updateJudgement(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = 0;
        const healAmt = Math.round(host.getMaxHp() * 0.22);
        host.healFlat(healAmt);
        this.vfx.spawnTextPopup(host.body.center.x, host.y - 22, `+${healAmt} HP`, '#86efac');
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      if (this.stateTimerMs <= 0) {
        const enemies = host.getEnemies().filter((e) => e.alive && Math.hypot(e.hitboxCenterX - host.body.center.x, e.hitboxCenterY - host.body.center.y) < 220);
        let px: number;
        let py: number;
        if (enemies.length > 0) {
          const tgt = enemies[this.stepIdx % enemies.length];
          px = tgt.hitboxCenterX;
          py = tgt.hitboxCenterY;
        } else {
          const ang = (Math.PI * 2 * this.stepIdx) / 5;
          px = host.body.center.x + Math.cos(ang) * 72;
          py = host.body.center.y + Math.sin(ang) * 72;
        }
        this.hitIds.clear();
        this.vfx.playSprite({ key: 'vfx_sun_pillar', x: px, y: py - 18, scale: 1.35, additive: true, depth: DEPTH.vfx + 3 });
        this.vfx.playSprite({ key: 'vfx_sky_lightning', x: px, y: py - 14, scale: 1.15, tint: 0xfacc15, additive: true, depth: DEPTH.vfx + 3 });
        this.vfx.playSprite({ key: 'vfx_golden_quake', x: px, y: py + 6, scale: 1.0, depth: DEPTH.vfx + 1 });
        this.vfx.shakeCamera(160, 0.009);
        AudioManager.playThunder();
        this.combat.performCircleHit(
          px, py, 68,
          host.getAttackDamage() * 1.2 * this.activeRankMult, 160, true, this.hitIds, host.getEnemies(), true, true,
          { isHeavy: true, impactColor: 0xfacc15, impactCss: '#fde047', hitstopMs: 42 },
        );
        this.stepIdx += 1;
        if (this.stepIdx >= 5) {
          this.phase = 'RECOVER';
          this.stateTimerMs = 160;
        } else {
          this.stateTimerMs = 145;
        }
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  private updateAbyssalVoid(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = 0;
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      if (this.stateTimerMs <= 0) {
        const cx = host.body.center.x;
        const cy = host.body.center.y;
        const ang = (Math.PI * this.stepIdx) / 3;
        const ox = cx + Math.cos(ang) * 48;
        const oy = cy + Math.sin(ang) * 48;
        this.hitIds.clear();
        this.vfx.playSprite({ key: 'vfx_void_claw', x: ox, y: oy, scale: 1.4, tint: this.stepIdx % 2 === 0 ? 0xc084fc : 0xe879f9, additive: true, depth: DEPTH.vfx + 3 });
        this.vfx.playSprite({ key: 'vfx_crit_star', x: ox, y: oy, scale: 0.9, tint: 0xf0abfc, additive: true });
        this.vfx.shakeCamera(95, 0.007);
        AudioManager.playWeaponSlash('katana', this.stepIdx, this.stepIdx === 5);

        const dmg = host.getAttackDamage() * 1.15 * 1.5 * this.activeRankMult; // guaranteed crit-tier burst!
        this.combat.performCircleHit(
          cx, cy, 165,
          dmg, 120, true, this.hitIds, host.getEnemies(), true, true,
          { isHeavy: this.stepIdx === 5, impactColor: 0xc084fc, impactCss: '#e879f9', hitstopMs: this.stepIdx === 5 ? 85 : 28 },
        );
        this.stepIdx += 1;
        if (this.stepIdx >= 6) {
          this.vfx.playSprite({ key: 'vfx_boss_explosion', x: cx, y: cy, scale: 1.5, tint: 0xc084fc, additive: true });
          this.vfx.flashScreen(0xc084fc, 0.25, 220);
          const drain = Math.round(host.getMaxHp() * 0.12);
          host.healFlat(drain, true);
          this.vfx.spawnTextPopup(cx, host.y - 22, `+${drain} HP`, '#e879f9');
          AudioManager.playHeavySlam();
          this.phase = 'RECOVER';
          this.stateTimerMs = 170;
        } else {
          this.stateTimerMs = 115;
        }
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  private updateVorpal(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.ultimate.vorpal;
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = cfg.dashMs;
        this.startX = host.body.center.x;
        this.startY = host.body.center.y;
        host.body.setVelocity(Math.cos(this.lockedAngle) * cfg.dashSpeed, Math.sin(this.lockedAngle) * cfg.dashSpeed);
        this.vfx.shakeCamera(300, 0.013);
        AudioManager.playVorpalThrust();
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 10, host.getMainBaseScale(), 1.46);
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, 0xe63946);
      this.vfx.spawnWeaponGhost(
        host.x + host.sword.x, host.y + host.sword.y, host.sword.texture.key,
        host.getMainOriginX(), host.sword.rotation, host.sword.flipY, host.sword.scaleX, host.sword.scaleY, 0xff4d6d,
      );
      this.combat.performCircleHit(
        host.body.center.x, host.body.center.y, cfg.hitboxRadius + 6,
        host.getAttackDamage() * cfg.damageMult * this.activeRankMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
        { isHeavy: true, impactColor: 0xff4d6d, impactCss: '#ff4d6d', hitstopMs: 85 },
      );
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnCrimsonBeam(this.startX, this.startY, host.body.center.x, host.body.center.y);
        AudioManager.playHeavySlam();
        host.body.setVelocity(0, 0);
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      const s = host.getMainBaseScale();
      host.sword.setScale(s, s).clearTint();
      host.finishAction();
    }
  }

  private updateStarburst(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.ultimate.starburst;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) { this.phase = 'ACTIVE'; this.stateTimerMs = 0; }
      return;
    }
    const cx = host.body.center.x;
    const cy = host.body.center.y - 4;
    if (this.phase === 'ACTIVE') {
      if (this.stateTimerMs <= 0) {
        this.lockedAngle = host.getAimAngle();
        host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
        const flip = this.stepIdx % 2 === 1;
        const hx = host.visual.flipX ? -4 : 4;
        const off = flip ? -0.45 : 0.45;
        this.placeBlade(host.sword, hx, 2, this.lockedAngle + off, 8, host.getMainBaseScale(), 1.28);
        this.placeBlade(host.offSword, -hx, 3, this.lockedAngle - off, 8, host.getOffBaseScale(), 1.28);
        const col = flip ? 0x2ec4b6 : arch.colors.slash;
        this.vfx.spawnSlashArc(cx, cy, this.lockedAngle, cfg.range + 6, cfg.arcDeg, flip, true, col, Math.max(1, host.getUpgradeGlowTier()));
        this.vfx.shakeCamera(75, 0.006);
        AudioManager.playWeaponSlash(host.getMainWeaponType(), this.stepIdx, false);
        this.hitIds.clear();
        this.combat.performSlashHit(
          cx, cy, this.lockedAngle, cfg.range + 6, cfg.arcDeg,
          host.getAttackDamage() * cfg.hitDamageMult * this.activeRankMult, cfg.knockback * 0.6, true, this.hitIds, host.getEnemies(), true, true,
          { isHeavy: false, impactColor: col, impactCss: flip ? '#2dd4bf' : arch.colors.css, hitstopMs: 36 },
        );
        this.stepIdx += 1;
        if (this.stepIdx >= cfg.hits) { this.phase = 'FINISHER'; this.stateTimerMs = cfg.finisherDelayMs; }
        else this.stateTimerMs = cfg.hitIntervalMs;
      }
      return;
    }
    if (this.phase === 'FINISHER') {
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnCrossSlash(cx + Math.cos(this.lockedAngle) * 28, cy + Math.sin(this.lockedAngle) * 28, this.lockedAngle, cfg.finisherRange + 8, 0x2ec4b6, arch.colors.slash);
        this.vfx.shakeCamera(300, 0.014);
        AudioManager.playSonicLeapDash();
        AudioManager.playHeavySlam();
        this.hitIds.clear();
        this.combat.performSlashHit(
          cx, cy, this.lockedAngle, cfg.finisherRange + 8, 185,
          host.getAttackDamage() * cfg.finisherDamageMult * this.activeRankMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
          { isHeavy: true, impactColor: 0xfacc15, impactCss: '#facc15', hitstopMs: 95, delayedPhantom: host.getMainWeaponType() === 'katana' },
        );
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      const ms = host.getMainBaseScale();
      const os = host.getOffBaseScale();
      host.sword.setScale(ms, ms).clearTint();
      host.offSword.setScale(os, os).clearTint();
      host.finishAction();
    }
  }
}
