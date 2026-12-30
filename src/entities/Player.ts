import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { PlayerActionController, type PlayerActionHost } from '../combat/PlayerActions';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { BALANCE } from '../config/balance';
import { DEPTH, TEXTURE_KEYS, type PlayerState, type ZoneId } from '../config/constants';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META, type WeaponEvoStage } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { StateMachine } from '../core/StateMachine';
import type { GearItem, WeaponType } from '../items/ItemTypes';
import { getItemWeaponType } from '../items/StatCalculator';
import { ensureWeaponTexture } from '../items/WeaponSpriteRenderer';
import type { EnemyBase } from './EnemyBase';
import { EntityAnimator } from './EntityAnimator';
import { PlayerDefense } from './PlayerDefense';

export interface PlayerStatSource {
  atk: number;
  maxHp: number;
  critChance: number;
  maxGuard: number;
  cdr: number;
  parryWindowMs: number;
  dualBladesActive: boolean;
  upgradeGlowTier: number;
  mainWeaponType: WeaponType;
  offWeaponType: WeaponType | null;
  mainEvoStage: WeaponEvoStage;
  offEvoStage: WeaponEvoStage;
}

export interface PlayerHooks {
  onInteract: () => void;
  onDrinkPotion: () => boolean;
  onTeleportRequest: () => void;
  onDeathLoss: () => string;
}

export class Player extends Phaser.GameObjects.Container implements PlayerActionHost {
  declare body: Phaser.Physics.Arcade.Body;
  readonly visual: Phaser.GameObjects.Sprite;
  readonly sword: Phaser.GameObjects.Sprite;
  readonly offSword: Phaser.GameObjects.Sprite;
  readonly animator: EntityAnimator;

  private readonly fsm: StateMachine<PlayerState, Player>;
  private readonly actions: PlayerActionController;
  private readonly defense = new PlayerDefense();
  private readonly cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly keys?: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly moveVec = new Phaser.Math.Vector2();

  private hp: number = BALANCE.player.maxHp; private maxHp: number = BALANCE.player.maxHp;
  private atk: number = BALANCE.player.baseDamage; private critChance: number = BALANCE.player.baseCritChance;
  private cdr = 0; private parryWindowMs: number = BALANCE.parry.windowMs;
  private dualBlades = false; private upgradeGlowTier = 0;
  private mainWeaponType: WeaponType = 'longsword';
  private mainEvoStage: WeaponEvoStage = 0;
  private offEvoStage: WeaponEvoStage = 0;
  private mainBaseScale = 1;
  private offBaseScale = 1;
  private mainOriginX = 0.14;
  private offOriginX = 0.14;
  private auraMoteTimerMs = 0;

  private potions: number = BALANCE.potion.startCount; private potionCooldownMs = 0;
  private stateTimerMs = 0; private invulnMs = 0; private dashCooldownMs = 0;
  private parryCooldownMs = 0; private skillCooldownMs = 0; private skill2CooldownMs = 0;
  private ultCooldownMs = 0; private mouse4Down = false; private kbVx = 0; private kbVy = 0;
  private lastStatsEmitMs = 0;
  private currentZone: ZoneId = 'TOWN'; private currentFloor = 1; private totalKills = 0;
  private hooks?: PlayerHooks;

  private onPointerDown = (p: Phaser.Input.Pointer): void => {
    if (!this.scene?.sys.isActive()) return;
    if (p.button === 2) this.tryStartParry();
    else if (p.button === 0) this.tryStartAttack();
  };
  private onWinMouseDown = (e: MouseEvent): void => { if (e.button === 3) { e.preventDefault(); this.mouse4Down = true; } };
  private onWinMouseUp = (e: MouseEvent): void => { if (e.button === 3) { e.preventDefault(); this.mouse4Down = false; } };

  constructor(
    scene: Phaser.Scene, x: number, y: number, combat: CombatSystem,
    private readonly vfx: VfxManager, private readonly getEnemiesFn: () => readonly EnemyBase[],
  ) {
    super(scene, x, y);
    this.actions = new PlayerActionController(combat, vfx);
    this.visual = scene.add.sprite(0, 0, TEXTURE_KEYS.player);
    this.sword = scene.add.sprite(4, 2, TEXTURE_KEYS.swordBlade).setOrigin(0.14, 0.5);
    this.offSword = scene.add.sprite(-4, 3, TEXTURE_KEYS.darkRepulser).setOrigin(0.14, 0.5).setVisible(false);
    this.animator = new EntityAnimator(this.visual, 1);
    this.add([this.offSword, this.visual, this.sword]);
    scene.add.existing(this); scene.physics.add.existing(this); this.setDepth(DEPTH.entity);
    const { hitboxWidth, hitboxHeight, hitboxOffsetX, hitboxOffsetY } = BALANCE.player;
    this.body.setSize(hitboxWidth, hitboxHeight).setOffset(hitboxOffsetX, hitboxOffsetY).setCollideWorldBounds(true);
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      const c = Phaser.Input.Keyboard.KeyCodes;
      this.keys = { w: scene.input.keyboard.addKey(c.W), s: scene.input.keyboard.addKey(c.S), a: scene.input.keyboard.addKey(c.A), d: scene.input.keyboard.addKey(c.D), j: scene.input.keyboard.addKey(c.J), q: scene.input.keyboard.addKey(c.Q), e: scene.input.keyboard.addKey(c.E), r: scene.input.keyboard.addKey(c.R), c: scene.input.keyboard.addKey(c.C), f: scene.input.keyboard.addKey(c.F), t: scene.input.keyboard.addKey(c.T), one: scene.input.keyboard.addKey(c.ONE), space: scene.input.keyboard.addKey(c.SPACE), shift: scene.input.keyboard.addKey(c.SHIFT) };
    }
    scene.input.on('pointerdown', this.onPointerDown);
    window.addEventListener('mousedown', this.onWinMouseDown);
    window.addEventListener('mouseup', this.onWinMouseUp);
    this.fsm = new StateMachine<PlayerState, Player>(this);
    this.setupStates(); this.fsm.transition('IDLE'); this.emitStats(true);
  }

  setHooks(hooks: PlayerHooks): void { this.hooks = hooks; }
  setZoneMeta(zone: ZoneId, floor: number, totalKills: number, potions: number): void {
    this.currentZone = zone; this.currentFloor = floor; this.totalKills = totalKills; this.potions = potions;
    this.emitStats(true);
  }

  syncWeaponVisuals(mainHand: GearItem | null, offHand: GearItem | null): void {
    if (mainHand) {
      const wt = getItemWeaponType(mainHand);
      const arch = WEAPON_ARCHETYPES[wt];
      const stage = getWeaponEvoStage(mainHand.upgradeLevel);
      const texKey = ensureWeaponTexture(this.scene, mainHand);
      this.mainWeaponType = wt;
      this.mainEvoStage = stage;
      this.mainOriginX = arch.holdOriginX;
      this.mainBaseScale = arch.spriteScale * WEAPON_EVO_META[stage].scaleBoost * 0.85;
      this.sword.setTexture(texKey).setOrigin(this.mainOriginX, 0.5).setScale(this.mainBaseScale);
    }
    if (offHand) {
      const wt = getItemWeaponType(offHand);
      const arch = WEAPON_ARCHETYPES[wt];
      const stage = getWeaponEvoStage(offHand.upgradeLevel);
      const texKey = ensureWeaponTexture(this.scene, offHand);
      this.offEvoStage = stage;
      this.offOriginX = arch.holdOriginX;
      this.offBaseScale = arch.spriteScale * WEAPON_EVO_META[stage].scaleBoost * 0.82;
      this.offSword.setTexture(texKey).setOrigin(this.offOriginX, 0.5).setScale(this.offBaseScale);
    }
  }

  applyStatSnapshot(snap: PlayerStatSource, healToFull = false): void {
    const prevMax = this.maxHp;
    this.atk = snap.atk; this.maxHp = Math.max(20, Math.round(snap.maxHp));
    if (healToFull) this.hp = this.maxHp;
    else if (this.maxHp > prevMax) this.hp += this.maxHp - prevMax;
    this.hp = Math.min(this.hp, this.maxHp);
    this.critChance = snap.critChance; this.cdr = Math.max(0, Math.min(0.45, snap.cdr));
    this.parryWindowMs = snap.parryWindowMs; this.dualBlades = snap.dualBladesActive;
    this.upgradeGlowTier = snap.upgradeGlowTier;
    this.mainWeaponType = snap.mainWeaponType;
    this.mainEvoStage = snap.mainEvoStage;
    this.offEvoStage = snap.offEvoStage;
    this.defense.setMaxGuard(snap.maxGuard);
    this.offSword.setVisible(this.dualBlades && !this.isDead);
    this.emitStats(true);
  }

  reviveFull(): void {
    this.hp = this.maxHp; this.defense.refillFull();
    this.visual.setVisible(true).setAlpha(1).clearTint();
    this.sword.setVisible(true).clearTint().setScale(this.mainBaseScale);
    this.offSword.setVisible(this.dualBlades).clearTint().setScale(this.offBaseScale);
    this.invulnMs = 400; this.fsm.transition('IDLE', true); this.emitStats(true);
  }

  get hitboxCenterX(): number { return this.body ? this.body.center.x : this.x; }
  get hitboxCenterY(): number { return this.body ? this.body.center.y : this.y; }
  get isDead(): boolean { return this.fsm.state === 'DEAD'; }
  get currentHp(): number { return this.hp; }
  get currentMaxHp(): number { return this.maxHp; }
  getAttackDamage(): number { return this.atk; }
  getCritChance(): number { return this.critChance; }
  getParryWindowMs(): number { return this.parryWindowMs; }
  getUpgradeGlowTier(): number { return this.upgradeGlowTier; }
  getMainWeaponType(): WeaponType { return this.mainWeaponType; }
  getMainEvoStage(): WeaponEvoStage { return this.mainEvoStage; }
  getOffEvoStage(): WeaponEvoStage { return this.offEvoStage; }
  getMainBaseScale(): number { return this.mainBaseScale; }
  getOffBaseScale(): number { return this.offBaseScale; }
  getMainOriginX(): number { return this.mainOriginX; }
  getOffOriginX(): number { return this.offOriginX; }
  hasDualBlades(): boolean { return this.dualBlades; }
  getEnemies(): readonly EnemyBase[] { return this.getEnemiesFn(); }
  refillGuardFull(): void { this.defense.refillFull(); }
  finishAction(): void { this.fsm.transition('IDLE'); }
  forceEmitStats(): void { this.emitStats(true); }
  getAimAngle(): number {
    const wp = this.scene.input.activePointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
    return Math.atan2(wp.y - (this.hitboxCenterY - 4), wp.x - this.hitboxCenterX);
  }
  getMoveAngle(): number {
    const dir = this.getMoveDirection();
    return dir.lengthSq() > 0 ? Math.atan2(dir.y, dir.x) : this.visual.flipX ? Math.PI : 0;
  }
  private cdMult(): number { return 1 - this.cdr; }

  private setupStates(): void {
    const k = (s: PlayerState) => s;
    this.fsm
      .addState(k('IDLE'), { onEnter: () => this.body.setVelocity(0, 0) })
      .addState(k('MOVE'), {})
      .addState(k('BLOCK'), { onExit: () => { this.sword.clearTint(); this.offSword.clearTint(); } })
      .addState(k('ATTACK'), { onEnter: () => this.actions.enterAttack(this), onUpdate: (_c, dt) => { if (this.actions.updateAttack(this, dt)) this.fsm.transition('ATTACK', true); } })
      .addState(k('DASH'), { onEnter: () => { this.invulnMs = Math.max(this.invulnMs, BALANCE.dash.iframeMs); this.dashCooldownMs = BALANCE.dash.cooldownMs; this.actions.enterDash(this); }, onExit: () => this.visual.setAlpha(1), onUpdate: (_c, dt) => this.actions.updateDash(this, dt) })
      .addState(k('PARRY'), { onEnter: () => { this.parryCooldownMs = BALANCE.parry.cooldownMs; this.actions.enterParry(this); this.emitStats(true); }, onExit: () => this.sword.clearTint(), onUpdate: (_c, dt) => this.actions.updateParry(this, dt) })
      .addState(k('SWORD_SKILL'), { onEnter: () => { this.skillCooldownMs = BALANCE.swordSkill.cooldownMs * this.cdMult(); this.invulnMs = Math.max(this.invulnMs, BALANCE.swordSkill.windupMs + BALANCE.swordSkill.dashMs); this.actions.skills.enterSonicLeap(this); this.emitStats(true); }, onExit: () => this.visual.clearTint(), onUpdate: (_c, dt) => this.actions.skills.updateSonicLeap(this, dt) })
      .addState(k('SKILL2'), { onEnter: () => { this.skill2CooldownMs = BALANCE.swordSkill2.cooldownMs * this.cdMult(); this.invulnMs = Math.max(this.invulnMs, BALANCE.swordSkill2.windupMs + 160); this.actions.skills.enterHorizontalSquare(this); this.emitStats(true); }, onExit: () => this.visual.clearTint(), onUpdate: (_c, dt) => this.actions.skills.updateHorizontalSquare(this, dt) })
      .addState(k('ULTIMATE'), { onEnter: () => { this.ultCooldownMs = BALANCE.ultimate.cooldownMs * this.cdMult(); if (!this.dualBlades) this.invulnMs = Math.max(this.invulnMs, BALANCE.ultimate.vorpal.windupMs + BALANCE.ultimate.vorpal.dashMs); this.actions.skills.enterUltimate(this); this.emitStats(true); }, onExit: () => { this.visual.clearTint(); this.sword.setScale(this.mainBaseScale).clearTint(); this.offSword.setScale(this.offBaseScale).clearTint(); }, onUpdate: (_c, dt) => this.actions.skills.updateUltimate(this, dt) })
      .addState(k('GUARD_BREAK'), { onEnter: () => { this.stateTimerMs = BALANCE.block.breakStunMs; this.animator.setBaseTint(0xf4c542); this.body.setVelocity(this.kbVx, this.kbVy); }, onExit: () => this.animator.setBaseTint(undefined), onUpdate: (_c, dt) => { if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('IDLE'); } })
      .addState(k('HURT'), { onEnter: () => { this.stateTimerMs = BALANCE.player.hurtDurationMs; this.animator.triggerFlash(80); this.body.setVelocity(this.kbVx, this.kbVy); }, onExit: () => this.visual.clearTint(), onUpdate: (_c, dt) => { if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('IDLE'); } })
      .addState(k('DEAD'), { onEnter: () => { this.body.setVelocity(0, 0); this.visual.setVisible(false); this.sword.setVisible(false); this.offSword.setVisible(false); this.vfx.spawnShatter(this.hitboxCenterX, this.hitboxCenterY, 24); AudioManager.playShatter(true); const lostSummary = this.hooks?.onDeathLoss() ?? ''; EventBus.emit('player:died', { floor: this.currentFloor, zone: this.currentZone, totalKills: this.totalKills, lostSummary }); this.emitStats(true); } });
  }

  update(deltaMs: number): void {
    if (this.isDead) return;
    this.invulnMs = Math.max(0, this.invulnMs - deltaMs); this.dashCooldownMs = Math.max(0, this.dashCooldownMs - deltaMs);
    this.parryCooldownMs = Math.max(0, this.parryCooldownMs - deltaMs); this.skillCooldownMs = Math.max(0, this.skillCooldownMs - deltaMs);
    this.skill2CooldownMs = Math.max(0, this.skill2CooldownMs - deltaMs); this.ultCooldownMs = Math.max(0, this.ultCooldownMs - deltaMs);
    this.potionCooldownMs = Math.max(0, this.potionCooldownMs - deltaMs);
    this.actions.tickComboWindow(deltaMs); this.animator.tickFlash(deltaMs);

    // Live weapon evolution aura particles for Stage 2 (+6..8) and Stage 3 (+9..10)!
    if (this.mainEvoStage >= 2) {
      this.auraMoteTimerMs -= deltaMs;
      if (this.auraMoteTimerMs <= 0) {
        this.auraMoteTimerMs = this.mainEvoStage >= 3 ? 75 : 155;
        const ang = this.sword.rotation;
        const dist = Phaser.Math.FloatBetween(12, 28) * this.mainBaseScale;
        const mx = this.x + this.sword.x + Math.cos(ang) * dist;
        const my = this.y + this.sword.y + Math.sin(ang) * dist;
        this.vfx.spawnBladeAuraMote(mx, my, WEAPON_ARCHETYPES[this.mainWeaponType].colors.slash, this.mainEvoStage >= 3);
      }
    }

    const blockHeld = (this.mouse4Down || !!this.keys?.c?.isDown) && this.defense.canBlock();
    this.defense.tick(deltaMs, blockHeld);
    const blink = this.invulnMs > 0 && !['DASH', 'SWORD_SKILL', 'SKILL2', 'ULTIMATE'].includes(this.fsm.state ?? '');
    this.visual.setAlpha(blink ? (Math.floor(this.invulnMs / 60) % 2 === 0 ? 0.45 : 1) : this.fsm.state === 'DASH' ? 0.75 : 1);

    const kd = Phaser.Input.Keyboard.JustDown;
    if (this.keys?.f && kd(this.keys.f)) this.hooks?.onInteract();
    if (this.keys?.t && kd(this.keys.t)) this.hooks?.onTeleportRequest();
    if (this.keys?.j && kd(this.keys.j)) this.tryStartAttack();
    if (this.keys?.q && kd(this.keys.q)) this.tryStartSkill1();
    if (this.keys?.e && kd(this.keys.e)) this.tryStartSkill2();
    if (this.keys?.r && kd(this.keys.r)) this.tryStartUlt();
    if (this.keys?.one && kd(this.keys.one)) this.tryDrinkPotion();
    if ((this.keys?.space && kd(this.keys.space)) || (this.keys?.shift && kd(this.keys.shift))) this.tryStartDash();

    const st = this.fsm.state;
    if (st === 'IDLE' || st === 'MOVE' || st === 'BLOCK') {
      const dir = this.getMoveDirection();
      const mult = blockHeld ? BALANCE.block.moveSpeedMult : 1;
      if (dir.lengthSq() > 0) {
        dir.normalize().scale(BALANCE.player.speed * mult); this.body.setVelocity(dir.x, dir.y);
        if (!blockHeld && dir.x !== 0) this.visual.setFlipX(dir.x < 0);
        this.animator.updateLocomotion(deltaMs, true, dir.x < 0 ? -4 : dir.x > 0 ? 4 : 0);
      } else { this.body.setVelocity(0, 0); this.animator.updateLocomotion(deltaMs, false, 0); }
      if (blockHeld) { this.fsm.transition('BLOCK'); this.actions.updateBlockSword(this); }
      else { this.fsm.transition(dir.lengthSq() > 0 ? 'MOVE' : 'IDLE'); this.actions.updateIdleSword(this); }
    }
    this.fsm.update(deltaMs);
    if ((this.lastStatsEmitMs += deltaMs) >= 80) this.emitStats(false);
  }

  private busy(): boolean { const s = this.fsm.state; return this.isDead || s === 'SWORD_SKILL' || s === 'SKILL2' || s === 'ULTIMATE' || s === 'HURT' || s === 'GUARD_BREAK'; }
  private tryStartAttack(): void { if (!this.busy()) { if (this.fsm.state === 'ATTACK') { this.actions.tryBufferAttack(); return; } this.actions.prepareNextComboStep(this); this.fsm.transition('ATTACK', true); } }
  private tryStartDash(): void { if (!this.busy() && this.dashCooldownMs <= 0) this.fsm.transition('DASH', true); }
  private tryStartParry(): void { if (!this.busy() && this.parryCooldownMs <= 0) this.fsm.transition('PARRY', true); }
  private tryStartSkill1(): void { if (!this.busy() && this.skillCooldownMs <= 0) this.fsm.transition('SWORD_SKILL', true); }
  private tryStartSkill2(): void { if (!this.busy() && this.skill2CooldownMs <= 0) this.fsm.transition('SKILL2', true); }
  private tryStartUlt(): void { if (!this.busy() && this.ultCooldownMs <= 0) this.fsm.transition('ULTIMATE', true); }

  private tryDrinkPotion(): void {
    if (this.potionCooldownMs > 0 || this.hp >= this.maxHp || this.potions <= 0) return;
    if (this.hooks && !this.hooks.onDrinkPotion()) return;
    this.potionCooldownMs = BALANCE.potion.cooldownMs;
    const healed = this.healFlat(Math.round(this.maxHp * BALANCE.potion.healPercent));
    this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 20, `+${healed} HP`, '#52b788');
    AudioManager.playPotionDrink(); this.emitStats(true);
  }

  private handleBlockHit(amount: number, fromX: number, fromY: number, guardCost: number): void {
    const res = this.defense.applyBlockImpact(amount, guardCost, this.hitboxCenterX, this.hitboxCenterY, this.y, fromX, fromY, this.vfx);
    this.hp = Math.max(0, this.hp - res.reducedDamage);
    if (this.hp <= 0) { this.fsm.transition('DEAD', true); this.emitStats(true); return; }
    if (res.broke) { this.kbVx = res.kbX; this.kbVy = res.kbY; this.fsm.transition('GUARD_BREAK', true); }
    this.emitStats(true);
  }

  tryParryProjectile(bx: number, by: number): boolean { if (this.fsm.state !== 'PARRY') return false; this.defense.triggerParrySuccess(this.y, this.hitboxCenterX, bx, by, this.vfx); this.invulnMs = Math.max(this.invulnMs, 260); return true; }
  tryBlockProjectile(bx: number, by: number, damage: number): boolean { if (this.fsm.state !== 'BLOCK') return false; this.handleBlockHit(damage, bx, by, BALANCE.block.bulletGuardCost); return true; }

  takeDamage(amount: number, fromX: number, fromY: number, attacker?: EnemyBase): boolean {
    if (this.isDead || this.currentZone === 'TOWN') return false;
    if (this.fsm.state === 'PARRY') { this.defense.triggerParrySuccess(this.y, this.hitboxCenterX, (this.hitboxCenterX + fromX) / 2, (this.hitboxCenterY + fromY) / 2, this.vfx, attacker); this.invulnMs = Math.max(this.invulnMs, 260); return false; }
    if (this.fsm.state === 'BLOCK') { this.handleBlockHit(amount, fromX, fromY, amount * BALANCE.block.guardCostMult); return true; }
    if (this.invulnMs > 0) return false;
    if (this.fsm.state === 'ULTIMATE' && this.dualBlades) {
      const chip = Math.max(1, Math.round(amount * BALANCE.ultimate.starburst.superArmorDamageMult));
      this.hp = Math.max(0, this.hp - chip); this.animator.triggerFlash(60); this.vfx.spawnDamagePopup(this.hitboxCenterX, this.y, chip, '#90e0ef');
      if (this.hp <= 0) this.fsm.transition('DEAD', true); this.emitStats(true); return true;
    }
    this.hp = Math.max(0, this.hp - amount); this.invulnMs = BALANCE.player.hurtInvulnMs;
    this.vfx.spawnDamagePopup(this.hitboxCenterX, this.y, amount, '#ff6b6b');
    this.vfx.flashScreen(0xef4444, 0.2, 160);
    this.vfx.shakeCamera(BALANCE.vfx.hurtShakeMs, BALANCE.vfx.hurtShakeIntensity);
    const dx = this.hitboxCenterX - fromX; const dy = this.hitboxCenterY - fromY; const d = Math.hypot(dx, dy) || 1;
    this.kbVx = (dx / d) * BALANCE.player.knockbackSpeed; this.kbVy = (dy / d) * BALANCE.player.knockbackSpeed;
    this.emitStats(true); this.fsm.transition(this.hp <= 0 ? 'DEAD' : 'HURT', true); return true;
  }

  healFlat(amount: number): number {
    const b = this.hp; this.hp = Math.min(this.maxHp, this.hp + amount);
    if (this.hp > b) this.vfx.spawnHealParticles(this.hitboxCenterX, this.hitboxCenterY);
    this.emitStats(true); return this.hp - b;
  }

  private getMoveDirection(): Phaser.Math.Vector2 {
    let dx = 0; let dy = 0;
    if (this.cursors?.left.isDown || this.keys?.a.isDown) dx -= 1; if (this.cursors?.right.isDown || this.keys?.d.isDown) dx += 1;
    if (this.cursors?.up.isDown || this.keys?.w.isDown) dy -= 1; if (this.cursors?.down.isDown || this.keys?.s.isDown) dy += 1;
    return this.moveVec.set(dx, dy);
  }

  private emitStats(force: boolean): void {
    if (!force && this.lastStatsEmitMs < 50) return;
    this.lastStatsEmitMs = 0; const cm = this.cdMult();
    EventBus.emit('player:stats', {
      hp: this.hp, maxHp: this.maxHp, atk: this.atk, critChance: this.critChance, cdr: this.cdr,
      potions: this.potions, maxPotions: BALANCE.potion.maxCount,
      potionCooldownRatio: Math.min(1, this.potionCooldownMs / BALANCE.potion.cooldownMs), potionReady: this.potionCooldownMs <= 0 && this.potions > 0,
      guard: Math.round(this.defense.guard), maxGuard: this.defense.maxGuard, guardBroken: this.defense.isBroken,
      skillCooldownRatio: Math.min(1, this.skillCooldownMs / (BALANCE.swordSkill.cooldownMs * cm)), skillReady: this.skillCooldownMs <= 0,
      skill2CooldownRatio: Math.min(1, this.skill2CooldownMs / (BALANCE.swordSkill2.cooldownMs * cm)), skill2Ready: this.skill2CooldownMs <= 0,
      ultCooldownRatio: Math.min(1, this.ultCooldownMs / (BALANCE.ultimate.cooldownMs * cm)), ultReady: this.ultCooldownMs <= 0,
      parryReady: this.parryCooldownMs <= 0, dualBlades: this.dualBlades, dead: this.isDead,
      zone: this.currentZone, floor: this.currentFloor, playerName: BALANCE.player.name, totalKills: this.totalKills,
    });
  }

  destroy(fromScene?: boolean): void {
    this.scene?.input.off('pointerdown', this.onPointerDown);
    window.removeEventListener('mousedown', this.onWinMouseDown);
    window.removeEventListener('mouseup', this.onWinMouseUp);
    super.destroy(fromScene);
  }
}
