import Phaser from 'phaser';
import { DEF_ELIXIR_DMG_TAKEN_MULT, ELIXIR_BUFF_DURATION_MS, MANA_PER_BASIC_ATTACK, SKILL_DEBUFF_BY_ID, SKILL_MANA_COST, canSpendManaForSkill, computeEffectiveAttackDamage, getElixirRemainingSec } from '../combat/ElixirAndMana';
import { AudioManager } from '../audio/AudioManager';
import { getHeroAnimKey, getHeroSheetKey, type HeroAnimKind } from '../assets/Wave4ClassManifest';
import { PlayerActionController, type PlayerActionHost } from '../combat/PlayerActions';
import { RangedChargeController } from '../combat/RangedChargeController';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { SHRINE_CONFIG, type ShrineKind } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { getHeroClass } from '../config/heroClasses';
import { computeYDepth, DEPTH, TEXTURE_KEYS, type PlayerState, type ZoneId } from '../config/constants';
import type { ElementType } from '../config/elementConfig';
import { getSkillRankCdMult, SKILLS_BY_ID, type SkillSlotKey } from '../config/skillsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META, type WeaponEvoStage } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { MobileInput } from '../core/MobileInput';
import { StateMachine } from '../core/StateMachine';
import { InventorySystem } from '../items/InventorySystem';
import type { ComputedStats, GearItem, LegendaryAspectId, WeaponType } from '../items/ItemTypes';
import { getItemWeaponType } from '../items/StatCalculator';
import type { EnemyBase } from './EnemyBase';
import { EntityAnimator } from './EntityAnimator';
import { canForceDeflect } from './ParryPriority';
import { PlayerDefense } from './PlayerDefense';
import { PlayerVisualFx } from './PlayerVisualFx';

export type PlayerStatSource = ComputedStats;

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
  readonly weaponArmGfx: Phaser.GameObjects.Graphics;
  readonly animator: EntityAnimator;
  readonly visualFx: PlayerVisualFx;

  private readonly fsm: StateMachine<PlayerState, Player>;
  private readonly actions: PlayerActionController;
  private readonly rangedCharge: RangedChargeController;
  private readonly defense = new PlayerDefense();
  private readonly cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly keys?: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly moveVec = new Phaser.Math.Vector2();

  private hp: number = BALANCE.player.maxHp; private maxHp: number = BALANCE.player.maxHp;
  private atk: number = BALANCE.player.baseDamage; private critChance: number = BALANCE.player.baseCritChance;
  private critDamageMult: number = BALANCE.player.critDamageMult;
  private cdr = 0; private parryWindowMs: number = BALANCE.parry.windowMs;
  private lifesteal = 0; private moveSpeedPct = 0; private attackSpeedPct = 0; private thorns = 0;
  private chainLightningChance = 0;
  private readonly aspectSet = new Set<LegendaryAspectId>();

  private dualBlades = false; private upgradeGlowTier = 0;
  private mainWeaponType: WeaponType = 'longsword';
  private mainElement: ElementType = 'physical';
  private counterBonusPct = 0;
  private mainEvoStage: WeaponEvoStage = 0;
  private offEvoStage: WeaponEvoStage = 0;
  private mainBaseScale = 1;
  private offBaseScale = 1;
  private mainOriginX = 0.14;
  private offOriginX = 0.14;
  private auraMoteTimerMs = 0;

  // Diablo Shrine buffs & momentum streak!
  private activeShrine: ShrineKind | null = null;
  private shrineRemainingMs = 0;
  private conduitBoltTimerMs = 0;
  private momentumStreak = 0;

  private potions: number = BALANCE.potion.startCount; private potionCooldownMs = 0;
  private atkElixirMs = 0; private defElixirMs = 0;
  private stateTimerMs = 0; private invulnMs = 0; private attackCooldownMs = 0; private dashCooldownMs = 0;
  private parryCooldownMs = 0; private skillCooldownMs = 0; private skill2CooldownMs = 0;
  private ultCooldownMs = 0; private lmbDown = false; private mouse4Down = false; private kbVx = 0; private kbVy = 0;
  private lastStatsEmitMs = 0;
  private currentZone: ZoneId = 'TOWN'; private currentFloor = 1; private totalKills = 0;
  private hooks?: PlayerHooks;

  private onPointerDown = (p: Phaser.Input.Pointer): void => {
    if (!this.scene?.sys.isActive() || p.wasTouch || MobileInput.enabled) return;
    if (p.button === 2) this.tryStartParry();
    else if (p.button === 0) { this.lmbDown = true; this.tryStartAttack(); }
  };
  private onPointerUp = (p: Phaser.Input.Pointer): void => { if (p.button === 0) this.lmbDown = false; };
  private onWinMouseDown = (e: MouseEvent): void => { if (e.button === 3) { e.preventDefault(); this.mouse4Down = true; } };
  private onWinMouseUp = (e: MouseEvent): void => { if (e.button === 3) { this.mouse4Down = false; } };

  constructor(
    scene: Phaser.Scene, x: number, y: number, private readonly combat: CombatSystem,
    private readonly vfx: VfxManager, private readonly getEnemiesFn: () => readonly EnemyBase[],
  ) {
    super(scene, x, y);
    this.actions = new PlayerActionController(combat, vfx);
    this.rangedCharge = new RangedChargeController(scene, combat, vfx);
    this.visual = scene.add.sprite(0, 0, TEXTURE_KEYS.player);
    this.sword = scene.add.sprite(4, 2, TEXTURE_KEYS.swordBlade).setOrigin(0.14, 0.5).setVisible(false);
    this.offSword = scene.add.sprite(-4, 3, TEXTURE_KEYS.darkRepulser).setOrigin(0.14, 0.5).setVisible(false);
    this.weaponArmGfx = scene.add.graphics().setVisible(false);
    this.animator = new EntityAnimator(this.visual, 1);
    this.add([this.offSword, this.visual, this.sword, this.weaponArmGfx]);
    this.visualFx = new PlayerVisualFx(scene, this);

    scene.add.existing(this); scene.physics.add.existing(this); this.setDepth(DEPTH.entity);
    const { hitboxWidth, hitboxHeight, hitboxOffsetX, hitboxOffsetY } = BALANCE.player;
    this.body.setSize(hitboxWidth, hitboxHeight).setOffset(hitboxOffsetX, hitboxOffsetY).setCollideWorldBounds(true);
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      const c = Phaser.Input.Keyboard.KeyCodes;
      this.keys = { w: scene.input.keyboard.addKey(c.W), s: scene.input.keyboard.addKey(c.S), a: scene.input.keyboard.addKey(c.A), d: scene.input.keyboard.addKey(c.D), j: scene.input.keyboard.addKey(c.J), q: scene.input.keyboard.addKey(c.Q), e: scene.input.keyboard.addKey(c.E), r: scene.input.keyboard.addKey(c.R), c: scene.input.keyboard.addKey(c.C), f: scene.input.keyboard.addKey(c.F), t: scene.input.keyboard.addKey(c.T), one: scene.input.keyboard.addKey(c.ONE), two: scene.input.keyboard.addKey(c.TWO), three: scene.input.keyboard.addKey(c.THREE), space: scene.input.keyboard.addKey(c.SPACE), shift: scene.input.keyboard.addKey(c.SHIFT) };
    }
    scene.input.on('pointerdown', this.onPointerDown);
    scene.input.on('pointerup', this.onPointerUp);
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

  setMomentumStreak(count: number): void {
    this.momentumStreak = count;
  }

  activateShrine(kind: ShrineKind): void {
    const cfg = SHRINE_CONFIG[kind];
    this.activeShrine = kind;
    this.shrineRemainingMs = cfg.durationMs;
    this.conduitBoltTimerMs = 250;
    if (kind === 'aegis') {
      this.healFlat(this.maxHp);
      this.defense.refillFull();
    }
    this.vfx.playSprite({ key: 'vfx_golden_quake', x: this.hitboxCenterX, y: this.hitboxCenterY + 6, scale: 1.0, tint: cfg.tint, depth: DEPTH.vfx + 1 });
    this.vfx.flashScreen(cfg.tint, 0.22, 220);
    this.vfx.punchZoom(1.06, 260);
    this.emitStats(true);
  }

  private playHeroAnim(kind: HeroAnimKind, force = false): void {
    const animKey = getHeroAnimKey(InventorySystem.heroClass, kind);
    if (!this.scene?.anims.exists(animKey)) return;
    if (force || this.visual.anims.currentAnim?.key !== animKey) {
      this.visual.anims.play(animKey, !force);
    }
  }

  syncWeaponVisuals(mainHand: GearItem | null, offHand: GearItem | null): void {
    const cls = getHeroClass(InventorySystem.heroClass);
    const sheetKey = getHeroSheetKey(cls.id);
    const heroTex = this.scene.textures.exists(sheetKey) ? sheetKey : (this.scene.textures.exists(cls.spriteKey) ? cls.spriteKey : TEXTURE_KEYS.player);
    if (this.visual.texture.key !== heroTex) { this.visual.setTexture(heroTex); this.playHeroAnim('idle', true); }
    this.sword.setVisible(false); this.offSword.setVisible(false); this.weaponArmGfx.clear().setVisible(false);
    if (mainHand) {
      const wt = getItemWeaponType(mainHand); const arch = WEAPON_ARCHETYPES[wt]; const stage = getWeaponEvoStage(mainHand.upgradeLevel);
      this.mainWeaponType = wt; this.mainEvoStage = stage; this.mainOriginX = arch.holdOriginX;
      this.mainBaseScale = arch.spriteScale * WEAPON_EVO_META[stage].scaleBoost * 0.85;
    }
    if (offHand) {
      const arch = WEAPON_ARCHETYPES[getItemWeaponType(offHand)]; const stage = getWeaponEvoStage(offHand.upgradeLevel);
      this.offEvoStage = stage; this.offOriginX = arch.holdOriginX;
      this.offBaseScale = arch.spriteScale * WEAPON_EVO_META[stage].scaleBoost * 0.82;
    }
  }

  applyStatSnapshot(snap: PlayerStatSource, healToFull = false): void {
    const prevMax = this.maxHp;
    this.atk = snap.atk; this.maxHp = Math.max(20, Math.round(snap.maxHp));
    if (healToFull) this.hp = this.maxHp;
    else if (this.maxHp > prevMax) this.hp += this.maxHp - prevMax;
    this.hp = Math.min(this.hp, this.maxHp);
    this.critChance = snap.critChance;
    this.critDamageMult = snap.critDamageMult;
    this.cdr = Math.max(0, Math.min(0.55, snap.cdr));
    this.parryWindowMs = snap.parryWindowMs;
    this.lifesteal = snap.lifesteal;
    this.moveSpeedPct = snap.moveSpeedPct;
    this.attackSpeedPct = snap.attackSpeedPct;
    this.thorns = snap.thorns;
    this.chainLightningChance = snap.chainLightningChance;
    this.aspectSet.clear();
    for (const a of snap.activeAspects) this.aspectSet.add(a);

    this.dualBlades = snap.dualBladesActive;
    this.upgradeGlowTier = snap.upgradeGlowTier;
    this.mainWeaponType = snap.mainWeaponType;
    this.mainElement = snap.mainElement;
    this.counterBonusPct = snap.counterBonusPct;
    this.mainEvoStage = snap.mainEvoStage;
    this.offEvoStage = snap.offEvoStage;
    this.defense.setMaxGuard(snap.maxGuard);
    this.sword.setVisible(false);
    this.offSword.setVisible(false);
    this.emitStats(true);
  }

  reviveFull(): void {
    this.hp = this.maxHp; this.defense.refillFull();
    this.activeShrine = null; this.shrineRemainingMs = 0;
    this.visual.setVisible(true).setAlpha(1).clearTint();
    this.sword.setVisible(false).clearTint().setScale(this.mainBaseScale);
    this.offSword.setVisible(false).clearTint().setScale(this.offBaseScale);
    this.invulnMs = 400; this.fsm.transition('IDLE', true); this.emitStats(true);
  }

  get hitboxCenterX(): number { return this.body ? this.body.center.x : this.x; }
  get hitboxCenterY(): number { return this.body ? this.body.center.y : this.y; }
  get isDead(): boolean { return this.fsm.state === 'DEAD'; }
  get currentHp(): number { return this.hp; }
  get currentMaxHp(): number { return this.maxHp; }
  getAttackDamage(): number { return computeEffectiveAttackDamage(this.atk, this.atkElixirMs > 0); }
  getCritChance(): number {
    const shrineBonus = this.activeShrine === 'frenzy' ? 0.25 : 0;
    const momBonus = this.momentumStreak >= 20 ? 0.14 : this.momentumStreak >= 10 ? 0.07 : 0;
    return Math.min(0.95, this.critChance + shrineBonus + momBonus);
  }
  getCritDamageMult(): number { return this.critDamageMult; }
  getLifesteal(): number { return this.lifesteal; }
  getChainLightningChance(): number { return this.chainLightningChance; }
  getAttackSpeedMult(): number {
    const shrineBonus = this.activeShrine === 'frenzy' ? 0.4 : 0;
    return 1 + this.attackSpeedPct + shrineBonus;
  }
  getMoveSpeedMult(): number {
    const shrineBonus = this.activeShrine === 'frenzy' ? 0.25 : 0;
    const momBonus = this.momentumStreak >= 20 ? 0.18 : this.momentumStreak >= 10 ? 0.1 : 0;
    return 1 + this.moveSpeedPct + shrineBonus + momBonus;
  }
  getParryWindowMs(): number { return this.parryWindowMs; }
  getUpgradeGlowTier(): number { return this.upgradeGlowTier; }
  getMainWeaponType(): WeaponType { return this.mainWeaponType; }
  getMainElement(): ElementType { return this.mainElement; }
  getCounterBonusPct(): number { return this.counterBonusPct; }
  getMainEvoStage(): WeaponEvoStage { return this.mainEvoStage; }
  getOffEvoStage(): WeaponEvoStage { return this.offEvoStage; }
  getMainBaseScale(): number { return this.mainBaseScale; }
  getOffBaseScale(): number { return this.offBaseScale; }
  getMainOriginX(): number { return this.mainOriginX; }
  getOffOriginX(): number { return this.offOriginX; }
  hasDualBlades(): boolean { return this.dualBlades; }
  hasAspect(id: string): boolean { return this.aspectSet.has(id as LegendaryAspectId); }
  spawnAttackKick(angleRad: number, color: number): void {
    this.visualFx.spawnAttackKickDust(this.hitboxCenterX, this.hitboxCenterY, angleRad, color);
  }
  getEnemies(): readonly EnemyBase[] { return this.getEnemiesFn(); }
  getMaxHp(): number { return this.maxHp; }
  private findNearestAutoAimTarget(maxRange = 225): EnemyBase | null {
    let best: EnemyBase | null = null;
    let bestD = maxRange;
    const cx = this.hitboxCenterX;
    const cy = this.hitboxCenterY;
    for (const e of this.getEnemiesFn()) {
      if (!e.alive) continue;
      const d = Math.hypot(e.hitboxCenterX - cx, e.hitboxCenterY - cy);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }
  getCursorWorldPos(): { x: number; y: number } {
    if (MobileInput.enabled) {
      const target = this.findNearestAutoAimTarget(230);
      if (target) return { x: target.hitboxCenterX, y: target.hitboxCenterY };
      const ang = this.getAimAngle();
      return { x: this.hitboxCenterX + Math.cos(ang) * 115, y: this.hitboxCenterY + Math.sin(ang) * 115 };
    }
    const wp = this.scene.input.activePointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
    return { x: wp.x, y: wp.y };
  }
  refillGuardFull(): void { this.defense.refillFull(); }
  private getSlotCdMs(slot: SkillSlotKey): number {
    const sid = InventorySystem.equippedSkills[slot];
    const base = SKILLS_BY_ID[sid].cooldownMs;
    const rkMult = getSkillRankCdMult(InventorySystem.getSkillRank(sid));
    return base * rkMult * this.cdMult();
  }
  finishAction(): void { this.fsm.transition('IDLE'); }
  forceEmitStats(): void { this.emitStats(true); }
  getAimAngle(): number {
    if (MobileInput.enabled) {
      const target = this.findNearestAutoAimTarget(225);
      if (target) return Math.atan2(target.hitboxCenterY - (this.hitboxCenterY - 4), target.hitboxCenterX - this.hitboxCenterX);
      if (Math.hypot(MobileInput.moveX, MobileInput.moveY) > 0.1) return Math.atan2(MobileInput.moveY, MobileInput.moveX);
      return MobileInput.lastAimAngle;
    }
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
      .addState(k('ATTACK'), { onEnter: () => { this.playHeroAnim('attack', true); this.actions.enterAttack(this); }, onExit: () => { this.attackCooldownMs = BALANCE.combo.attackCooldownMs / Math.max(0.6, this.getAttackSpeedMult()); }, onUpdate: (_c, dt) => { if (this.actions.updateAttack(this, dt)) this.fsm.transition('ATTACK', true); } })
      .addState(k('DASH'), {
        onEnter: () => {
          this.invulnMs = Math.max(this.invulnMs, BALANCE.dash.iframeMs);
          this.dashCooldownMs = BALANCE.dash.cooldownMs * (this.hasAspect('tempest_dash') ? 0.8 : 1);
          this.actions.enterDash(this);
        },
        onExit: () => this.visual.setAlpha(1),
        onUpdate: (_c, dt) => this.actions.updateDash(this, dt),
      })
      .addState(k('PARRY'), { onEnter: () => { this.parryCooldownMs = BALANCE.parry.cooldownMs; this.actions.enterParry(this); this.emitStats(true); }, onExit: () => this.sword.clearTint(), onUpdate: (_c, dt) => this.actions.updateParry(this, dt) })
      .addState(k('SWORD_SKILL'), { onEnter: () => { this.skillCooldownMs = this.getSlotCdMs('q'); this.invulnMs = Math.max(this.invulnMs, BALANCE.swordSkill.windupMs + BALANCE.swordSkill.dashMs); this.actions.skills.enterSonicLeap(this); this.emitStats(true); }, onExit: () => this.visual.clearTint(), onUpdate: (_c, dt) => this.actions.skills.updateSonicLeap(this, dt) })
      .addState(k('SKILL2'), { onEnter: () => { this.skill2CooldownMs = this.getSlotCdMs('e'); this.invulnMs = Math.max(this.invulnMs, BALANCE.swordSkill2.windupMs + 160); this.actions.skills.enterHorizontalSquare(this); this.emitStats(true); }, onExit: () => this.visual.clearTint(), onUpdate: (_c, dt) => this.actions.skills.updateHorizontalSquare(this, dt) })
      .addState(k('ULTIMATE'), { onEnter: () => { this.ultCooldownMs = this.getSlotCdMs('r'); if (!this.dualBlades) this.invulnMs = Math.max(this.invulnMs, BALANCE.ultimate.vorpal.windupMs + BALANCE.ultimate.vorpal.dashMs); this.actions.skills.enterUltimate(this); this.emitStats(true); }, onExit: () => { this.visual.clearTint(); this.sword.setScale(this.mainBaseScale).clearTint(); this.offSword.setScale(this.offBaseScale).clearTint(); }, onUpdate: (_c, dt) => this.actions.skills.updateUltimate(this, dt) })
      .addState(k('GUARD_BREAK'), { onEnter: () => { this.stateTimerMs = BALANCE.block.breakStunMs; this.animator.setBaseTint(0xf4c542); this.animator.setStretchPose(0, 1.18, 0.84); this.visualFx.spawnGuardBreakShards(this.hitboxCenterX, this.hitboxCenterY); this.body.setVelocity(this.kbVx, this.kbVy); }, onExit: () => this.animator.setBaseTint(undefined), onUpdate: (_c, dt) => { this.body.setVelocity(this.body.velocity.x * 0.9, this.body.velocity.y * 0.9); if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('IDLE'); } })
      .addState(k('HURT'), { onEnter: () => { this.stateTimerMs = BALANCE.player.hurtDurationMs; this.animator.triggerFlash(110, 0xff4d6d); this.animator.setStretchPose(this.kbVx >= 0 ? 14 : -14, 1.2, 0.82); this.body.setVelocity(this.kbVx, this.kbVy); }, onExit: () => this.visual.clearTint(), onUpdate: (_c, dt) => { this.body.setVelocity(this.body.velocity.x * 0.88, this.body.velocity.y * 0.88); if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('IDLE'); } })
      .addState(k('DEAD'), { onEnter: () => { this.body.setVelocity(0, 0); this.visual.setVisible(false); this.sword.setVisible(false); this.offSword.setVisible(false); this.vfx.spawnShatter(this.hitboxCenterX, this.hitboxCenterY, 24); AudioManager.playShatter(true); const lostSummary = this.hooks?.onDeathLoss() ?? ''; EventBus.emit('player:died', { floor: this.currentFloor, zone: this.currentZone, totalKills: this.totalKills, lostSummary }); this.emitStats(true); } });
  }

  update(deltaMs: number): void {
    if (this.isDead) return;
    this.invulnMs = Math.max(0, this.invulnMs - deltaMs); this.attackCooldownMs = Math.max(0, this.attackCooldownMs - deltaMs); this.dashCooldownMs = Math.max(0, this.dashCooldownMs - deltaMs);
    this.parryCooldownMs = Math.max(0, this.parryCooldownMs - deltaMs); this.skillCooldownMs = Math.max(0, this.skillCooldownMs - deltaMs);
    this.skill2CooldownMs = Math.max(0, this.skill2CooldownMs - deltaMs); this.ultCooldownMs = Math.max(0, this.ultCooldownMs - deltaMs);
    this.potionCooldownMs = Math.max(0, this.potionCooldownMs - deltaMs);
    this.atkElixirMs = Math.max(0, this.atkElixirMs - deltaMs); this.defElixirMs = Math.max(0, this.defElixirMs - deltaMs);
    this.actions.tickComboWindow(deltaMs); this.animator.tickFlash(deltaMs);

    // Tick Diablo Shrine timer & Conduit auto-lightning bolts!
    if (this.activeShrine) {
      this.shrineRemainingMs -= deltaMs;
      if (this.activeShrine === 'conduit' && (this.conduitBoltTimerMs -= deltaMs) <= 0) { this.conduitBoltTimerMs = 680; this.combat.triggerConduitBolt(this.hitboxCenterX, this.hitboxCenterY, this.getAttackDamage() * 1.1, this.getEnemies()); }
      if (this.shrineRemainingMs <= 0) { this.activeShrine = null; this.shrineRemainingMs = 0; this.emitStats(true); }
    }

    // Live weapon evolution aura particles for Stage 2 (+6..8) and Stage 3 (+9..10)!
    if (this.mainEvoStage >= 2 && (this.auraMoteTimerMs -= deltaMs) <= 0) {
      this.auraMoteTimerMs = this.mainEvoStage >= 3 ? 75 : 155;
      const ang = this.sword.rotation; const dist = Phaser.Math.FloatBetween(12, 28) * this.mainBaseScale;
      this.vfx.spawnBladeAuraMote(this.x + this.sword.x + Math.cos(ang) * dist, this.y + this.sword.y + Math.sin(ang) * dist, WEAPON_ARCHETYPES[this.mainWeaponType].colors.slash, this.mainEvoStage >= 3);
    }

    const blockHeld = (this.mouse4Down || !!this.keys?.c?.isDown || MobileInput.blockHeld) && this.defense.canBlock();
    this.defense.tick(deltaMs, blockHeld, this.defElixirMs > 0 ? 1.35 : 1);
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
    if (this.keys?.two && kd(this.keys.two) && InventorySystem.atkPotions > 0 && this.atkElixirMs <= 0) { InventorySystem.atkPotions -= 1; InventorySystem.commitChange(true); this.atkElixirMs = ELIXIR_BUFF_DURATION_MS; AudioManager.playPotionDrink(); this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 24, '⚔ +30% CÔNG (15s)', '#fb923c'); this.emitStats(true); }
    if (this.keys?.three && kd(this.keys.three) && InventorySystem.defPotions > 0 && this.defElixirMs <= 0) { InventorySystem.defPotions -= 1; InventorySystem.commitChange(true); this.defElixirMs = ELIXIR_BUFF_DURATION_MS; AudioManager.playPotionDrink(); this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 24, '🛡 +THỦ & MANA (15s)', '#38bdf8'); this.emitStats(true); }
    if ((this.keys?.space && kd(this.keys.space)) || (this.keys?.shift && kd(this.keys.shift))) this.tryStartDash();

    // Drain mobile virtual touch actions & hold-to-combo attack
    for (const act of MobileInput.consumeActions()) {
      if (act === 'attack') this.tryStartAttack();
      else if (act === 'parry') this.tryStartParry();
      else if (act === 'dash') this.tryStartDash();
      else if (act === 'skill1') this.tryStartSkill1();
      else if (act === 'skill2') this.tryStartSkill2();
      else if (act === 'ult') this.tryStartUlt();
      else if (act === 'potion') this.tryDrinkPotion();
      else if (act === 'interact') this.hooks?.onInteract();
      else if (act === 'teleport') this.hooks?.onTeleportRequest();
    }
    const attackHeld = this.lmbDown || Boolean(this.keys?.j?.isDown) || MobileInput.attackHeld;
    if (this.rangedCharge.isCharging && this.rangedCharge.tick(this, deltaMs, attackHeld)) {
      this.defense.restoreMana(MANA_PER_BASIC_ATTACK); this.attackCooldownMs = BALANCE.combo.attackCooldownMs / Math.max(0.6, this.getAttackSpeedMult());
    }
    if (MobileInput.attackHeld && !this.rangedCharge.isCharging && (this.fsm.state === 'IDLE' || this.fsm.state === 'MOVE' || this.fsm.state === 'ATTACK')) {
      this.tryStartAttack();
    }

    const moveMult = this.getMoveSpeedMult() * (this.rangedCharge.isCharging ? 0.58 : 1);
    const st = this.fsm.state;
    if (st === 'IDLE' || st === 'MOVE' || st === 'BLOCK') {
      const dir = this.getMoveDirection();
      const mult = (blockHeld ? BALANCE.block.moveSpeedMult : 1) * moveMult;
      if (dir.lengthSq() > 0) {
        dir.normalize().scale(BALANCE.player.speed * mult); this.body.setVelocity(dir.x, dir.y);
        if (!blockHeld && dir.x !== 0) this.visual.setFlipX(dir.x < 0);
        this.animator.updateLocomotion(deltaMs, true, dir.x < 0 ? -5 : dir.x > 0 ? 5 : 0, moveMult);
      } else { this.body.setVelocity(0, 0); this.animator.updateLocomotion(deltaMs, false, 0, 1); }
      if (blockHeld) { this.fsm.transition('BLOCK'); this.playHeroAnim('idle'); this.actions.updateBlockSword(this); }
      else { const moving = dir.lengthSq() > 0; this.fsm.transition(moving ? 'MOVE' : 'IDLE'); this.playHeroAnim(moving ? 'run' : 'idle'); this.actions.updateIdleSword(this); }
    }
    this.fsm.update(deltaMs);
    const worldH = this.scene.physics?.world?.bounds?.height || 768;
    this.setDepth(computeYDepth(this.hitboxCenterY + 12, worldH));
    this.visualFx.update(deltaMs, this.hitboxCenterX, this.hitboxCenterY, this.body.velocity.x, this.body.velocity.y, this.getAimAngle(), this.fsm.state ?? 'IDLE', this.defense.guardRatio, this.currentZone, this.currentFloor, moveMult, this.activeShrine);
    if ((this.lastStatsEmitMs += deltaMs) >= 80) this.emitStats(false);
  }

  private busy(): boolean { const s = this.fsm.state; return this.isDead || s === 'SWORD_SKILL' || s === 'SKILL2' || s === 'ULTIMATE' || s === 'HURT' || s === 'GUARD_BREAK'; }
  private tryStartAttack(): void {
    if (this.busy()) return;
    if (this.fsm.state === 'ATTACK') { this.actions.tryBufferAttack(); return; }
    if (this.attackCooldownMs > 0 || this.rangedCharge.isCharging) return;
    if (this.rangedCharge.begin(this)) return;
    this.defense.restoreMana(MANA_PER_BASIC_ATTACK);
    this.actions.prepareNextComboStep(this); this.fsm.transition('ATTACK', true);
  }
  private tryStartDash(): void { if (!this.busy() && this.dashCooldownMs <= 0) { this.rangedCharge.cancel(); this.fsm.transition('DASH', true); } }
  private tryStartParry(): void {
    if (!canForceDeflect(this.fsm.state, this.isDead, this.parryCooldownMs)) return;
    this.rangedCharge.cancel();
    this.body.setVelocity(0, 0);
    this.visual.clearTint().setAlpha(1);
    this.sword.setScale(this.mainBaseScale).clearTint();
    this.offSword.setScale(this.offBaseScale).clearTint();
    this.fsm.transition('PARRY', true);
  }
  private tagSkillDebuff(slot: 'q' | 'e' | 'r', radius: number): void {
    const cfg = SKILL_DEBUFF_BY_ID[InventorySystem.equippedSkills[slot]];
    if (!cfg) return;
    for (const e of this.getEnemies()) {
      if (e.alive && e.active && e.body && Math.hypot(e.hitboxCenterX - this.hitboxCenterX, e.hitboxCenterY - this.hitboxCenterY) <= radius) { e.applyDebuff(cfg.kind, cfg.durationMs); this.vfx.spawnTextPopup(e.hitboxCenterX, e.y - 26, cfg.labelVi, cfg.color); }
    }
  }
  private tryStartSkill1(): void { if (!this.busy() && this.skillCooldownMs <= 0) { if (!canSpendManaForSkill(this.defense.guard, 'q')) { this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 20, `Thiếu Mana (${SKILL_MANA_COST.q})`, '#60a5fa'); return; } this.defense.spendMana(SKILL_MANA_COST.q); this.tagSkillDebuff('q', 135); this.rangedCharge.cancel(); this.fsm.transition('SWORD_SKILL', true); } }
  private tryStartSkill2(): void { if (!this.busy() && this.skill2CooldownMs <= 0) { if (!canSpendManaForSkill(this.defense.guard, 'e')) { this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 20, `Thiếu Mana (${SKILL_MANA_COST.e})`, '#60a5fa'); return; } this.defense.spendMana(SKILL_MANA_COST.e); this.tagSkillDebuff('e', 165); this.rangedCharge.cancel(); this.fsm.transition('SKILL2', true); } }
  private tryStartUlt(): void { if (!this.busy() && this.ultCooldownMs <= 0) { if (!canSpendManaForSkill(this.defense.guard, 'r')) { this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 20, `Thiếu Mana (${SKILL_MANA_COST.r})`, '#60a5fa'); return; } this.defense.spendMana(SKILL_MANA_COST.r); this.tagSkillDebuff('r', 195); this.rangedCharge.cancel(); this.fsm.transition('ULTIMATE', true); } }

  private tryDrinkPotion(): void {
    if (this.potionCooldownMs > 0 || this.hp >= this.maxHp || this.potions <= 0) return;
    if (this.hooks && !this.hooks.onDrinkPotion()) return;
    this.potionCooldownMs = BALANCE.potion.cooldownMs;
    const healed = this.healFlat(Math.round(this.maxHp * BALANCE.potion.healPercent));
    this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 20, `+${healed} HP`, '#52b788');
    AudioManager.playPotionDrink(); this.emitStats(true);
  }

  private applyThornsCounter(attacker: EnemyBase | undefined, incomingDamage: number): void {
    const totalThorns = this.thorns + (this.activeShrine === 'aegis' ? 0.8 : 0);
    if (!attacker || !attacker.alive || totalThorns <= 0) return;
    const dmg = Math.max(3, Math.round(incomingDamage * totalThorns));
    attacker.takeHit(dmg, 0, 0, this.hitboxCenterX, this.hitboxCenterY, true, false);
    this.vfx.spawnDamagePopup(attacker.hitboxCenterX, attacker.y - 8, dmg, '#facc15', '10px', false);
  }

  private handleBlockHit(amount: number, fromX: number, fromY: number, guardCost: number, attacker?: EnemyBase): void {
    const res = this.defense.applyBlockImpact(amount, guardCost, this.hitboxCenterX, this.hitboxCenterY, this.y, fromX, fromY, this.vfx);
    const finalDmg = this.activeShrine === 'aegis' ? Math.max(1, Math.round(res.reducedDamage * 0.55)) : res.reducedDamage;
    this.hp = Math.max(0, this.hp - finalDmg);
    this.animator.setStretchPose(fromX < this.hitboxCenterX ? 8 : -8, 1.12, 0.9);
    this.applyThornsCounter(attacker, amount);
    if (this.hp <= 0) { this.fsm.transition('DEAD', true); this.emitStats(true); return; }
    if (res.broke) { this.kbVx = res.kbX; this.kbVy = res.kbY; this.fsm.transition('GUARD_BREAK', true); }
    this.emitStats(true);
  }

  tryParryProjectile(bx: number, by: number): boolean { if (this.fsm.state !== 'PARRY') return false; this.defense.triggerParrySuccess(this.y, this.hitboxCenterX, bx, by, this.vfx); this.invulnMs = Math.max(this.invulnMs, 260); return true; }
  tryBlockProjectile(bx: number, by: number, damage: number): boolean { if (this.fsm.state !== 'BLOCK') return false; this.handleBlockHit(damage, bx, by, BALANCE.block.bulletGuardCost); return true; }

  takeDamage(amount: number, fromX: number, fromY: number, attacker?: EnemyBase, unparryable = false): boolean {
    if (this.isDead || this.currentZone === 'TOWN') return false;
    if (!unparryable) {
      if (this.fsm.state === 'PARRY') { this.defense.triggerParrySuccess(this.y, this.hitboxCenterX, (this.hitboxCenterX + fromX) / 2, (this.hitboxCenterY + fromY) / 2, this.vfx, attacker); this.applyThornsCounter(attacker, amount * 1.4); this.invulnMs = Math.max(this.invulnMs, 260); return false; }
      if (this.fsm.state === 'BLOCK') { this.handleBlockHit(amount, fromX, fromY, amount * BALANCE.block.guardCostMult, attacker); return true; }
    } else if (this.fsm.state === 'PARRY' || this.fsm.state === 'BLOCK') {
      this.vfx.spawnTextPopup(this.hitboxCenterX, this.y - 28, '⚠ KHÔNG THỂ ĐỠ!', '#facc15');
      this.vfx.flashScreen(0xfacc15, 0.24, 160);
    }
    if (this.invulnMs > 0) return false;
    const weakMult = attacker?.isWeakened ? 0.7 : 1;
    const effAmount = Math.max(1, Math.round(amount * weakMult * (this.activeShrine === 'aegis' ? 0.55 : 1) * (this.defElixirMs > 0 ? DEF_ELIXIR_DMG_TAKEN_MULT : 1)));
    if (this.fsm.state === 'ULTIMATE' && this.dualBlades) {
      const chip = Math.max(1, Math.round(effAmount * BALANCE.ultimate.starburst.superArmorDamageMult));
      this.hp = Math.max(0, this.hp - chip); this.animator.triggerFlash(60, 0xff4d6d); this.vfx.spawnDamagePopup(this.hitboxCenterX, this.y, chip, '#90e0ef');
      if (this.hp <= 0) this.fsm.transition('DEAD', true); this.emitStats(true); return true;
    }
    this.hp = Math.max(0, this.hp - effAmount); this.invulnMs = BALANCE.player.hurtInvulnMs;
    this.visualFx.spawnHurtBurst(this.hitboxCenterX, this.hitboxCenterY, fromX, fromY);
    this.applyThornsCounter(attacker, effAmount);
    this.vfx.spawnDamagePopup(this.hitboxCenterX, this.y, effAmount, '#ff6b6b');
    this.vfx.flashScreen(0xef4444, 0.22, 175);
    this.vfx.shakeCamera(BALANCE.vfx.hurtShakeMs, BALANCE.vfx.hurtShakeIntensity);
    const dx = this.hitboxCenterX - fromX; const dy = this.hitboxCenterY - fromY; const d = Math.hypot(dx, dy) || 1;
    this.kbVx = (dx / d) * BALANCE.player.knockbackSpeed; this.kbVy = (dy / d) * BALANCE.player.knockbackSpeed;
    this.rangedCharge.cancel(); this.emitStats(true); this.fsm.transition(this.hp <= 0 ? 'DEAD' : 'HURT', true); return true;
  }

  healFlat(amount: number, quiet = false): number {
    const b = this.hp; this.hp = Math.min(this.maxHp, this.hp + amount);
    if (this.hp > b && !quiet) this.vfx.spawnHealParticles(this.hitboxCenterX, this.hitboxCenterY);
    this.emitStats(true); return this.hp - b;
  }

  private getMoveDirection(): Phaser.Math.Vector2 {
    let dx = MobileInput.moveX;
    let dy = MobileInput.moveY;
    if (this.cursors?.left.isDown || this.keys?.a.isDown) dx -= 1;
    if (this.cursors?.right.isDown || this.keys?.d.isDown) dx += 1;
    if (this.cursors?.up.isDown || this.keys?.w.isDown) dy -= 1;
    if (this.cursors?.down.isDown || this.keys?.s.isDown) dy += 1;
    return this.moveVec.set(dx, dy);
  }

  private emitStats(force: boolean): void {
    if (!force && this.lastStatsEmitMs < 50) return;
    this.lastStatsEmitMs = 0;
    const cam = this.scene?.cameras?.main;
    const playerScreenY = cam && cam.height > 0 ? (this.hitboxCenterY - cam.scrollY) / cam.height : 0.5;
    EventBus.emit('player:stats', {
      hp: this.hp, maxHp: this.maxHp, atk: this.getAttackDamage(), critChance: this.getCritChance(), cdr: this.cdr,
      potions: this.potions, maxPotions: BALANCE.potion.maxCount,
      atkPotions: InventorySystem.atkPotions, defPotions: InventorySystem.defPotions,
      atkBuffSec: getElixirRemainingSec(this.atkElixirMs), defBuffSec: getElixirRemainingSec(this.defElixirMs),
      potionCooldownRatio: Math.min(1, this.potionCooldownMs / BALANCE.potion.cooldownMs), potionReady: this.potionCooldownMs <= 0 && this.potions > 0,
      guard: Math.round(this.defense.guard), maxGuard: this.defense.maxGuard, guardBroken: this.defense.isBroken,
      skillCooldownRatio: Math.min(1, this.skillCooldownMs / Math.max(1, this.getSlotCdMs('q'))), skillReady: this.skillCooldownMs <= 0,
      skill2CooldownRatio: Math.min(1, this.skill2CooldownMs / Math.max(1, this.getSlotCdMs('e'))), skill2Ready: this.skill2CooldownMs <= 0,
      ultCooldownRatio: Math.min(1, this.ultCooldownMs / Math.max(1, this.getSlotCdMs('r'))), ultReady: this.ultCooldownMs <= 0,
      parryReady: this.parryCooldownMs <= 0, dualBlades: this.dualBlades, dead: this.isDead,
      zone: this.currentZone, floor: this.currentFloor, playerName: BALANCE.player.name, totalKills: this.totalKills,
      shrineKind: this.activeShrine ?? undefined,
      shrineSecLeft: this.activeShrine ? Math.ceil(this.shrineRemainingMs / 1000) : 0,
      playerScreenY,
    });
  }

  destroy(fromScene?: boolean): void {
    this.scene?.input.off('pointerdown', this.onPointerDown);
    this.scene?.input.off('pointerup', this.onPointerUp);
    window.removeEventListener('mousedown', this.onWinMouseDown);
    window.removeEventListener('mouseup', this.onWinMouseUp);
    this.rangedCharge.destroy(); this.visualFx.destroy(); this.weaponArmGfx.destroy();
    super.destroy(fromScene);
  }
}
