import { AudioManager } from '../audio/AudioManager';
import { SKILLS_BY_ID, getSkillRankCdMult, type SkillSlotKey } from '../config/skillsConfig';
import type { PlayerStatsPayload } from '../core/EventBus';
import { isFullscreen, isStandalonePwa, onFullscreenChange, toggleFullscreen } from '../core/Fullscreen';
import { t } from '../core/I18n';
import { MobileInput, type MobileAction } from '../core/MobileInput';
import { InventorySystem } from '../items/InventorySystem';
import { getUiLayer } from './UiDom';

const FS_ICON_EXPAND = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg>`;
const FS_ICON_EXIT = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M6 2v4H2M10 2v4h4M14 10h-4v4M2 10h4v4"/></svg>`;

export interface MobileControlCallbacks {
  onOpenInventory: () => void;
  onOpenSkills: () => void;
  onOpenMenu: () => void;
}

/**
 * Ultra-Minimalist Mobile Touch UI:
 * - Slim top-right 3-icon strip (Bag, Skills, Menu) leaving center & top clear
 * - Ghostly translucent left floating analog joystick
 * - Compact 6-button right cluster: Attack, Dash, Smart Shield (Tap = Parry, Hold >=160ms = Block!), Q/E/R icons
 * - Tiny translucent Potion + Use (+ Town in FIELD) icon chips
 */
export class MobileControls {
  private readonly root: HTMLDivElement;
  private readonly joyZone: HTMLDivElement;
  private readonly joyBase: HTMLDivElement;
  private readonly joyKnob: HTMLDivElement;
  private readonly rotateBanner: HTMLDivElement;
  private readonly skillsBadge: HTMLSpanElement;
  private readonly potCountEl: HTMLSpanElement;
  private readonly tpBtn: HTMLButtonElement;
  private readonly useBtn: HTMLButtonElement;
  private readonly useLbl: HTMLSpanElement;
  private readonly fsBtn: HTMLButtonElement;
  private readonly guardBtn: HTMLButtonElement;
  private readonly atkBtn: HTMLButtonElement;
  private readonly skillBtns: Record<SkillSlotKey, {
    btn: HTMLButtonElement;
    img: HTMLImageElement;
    cd: HTMLDivElement;
  }>;

  private joyPointerId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private guardHoldTimer?: number;
  private guardWasHeld = false;
  private modalHidden = false;
  private rotateDismissed = false;
  private readonly unsubMobile: () => void;
  private readonly unsubFs: () => void;

  constructor(private readonly cbs: MobileControlCallbacks) {
    this.root = document.createElement('div');
    this.root.className = 'as-mob-root';
    this.root.innerHTML = `
      <div class="as-rotate-hint" data-el="rotate">
        <span data-el="rotate-txt"></span>
        <button class="as-rotate-close" data-el="rotate-close" type="button">✕</button>
      </div>
      <div class="as-mob-topbar">
        <button class="as-mob-mini-btn" data-menu="inv" type="button" title="Bag"><img class="as-inline-px" src="assets/icons/raven/bag.png" alt="" /></button>
        <button class="as-mob-mini-btn purple" data-menu="skills" type="button" title="Skills"><img class="as-inline-px" src="assets/icons/raven/grimoire.png" alt="" /><span class="as-mob-badge" data-el="sk-badge" style="display:none"></span></button>
        <button class="as-mob-mini-btn" data-menu="pause" type="button" title="Menu"><img class="as-inline-px" src="assets/gui/opt_norm.png" alt="" /></button>
        <button class="as-mob-mini-btn fs" data-el="fs" type="button" title="Fullscreen">${FS_ICON_EXPAND}</button>
      </div>
      <div class="as-mob-joy-zone" data-el="joy-zone">
        <div class="as-mob-joy-base" data-el="joy-base">
          <div class="as-mob-joy-knob" data-el="joy-knob"></div>
        </div>
      </div>
      <div class="as-mob-right">
        <div class="as-mob-util-row">
          <button class="as-mob-chip" data-act="teleport" data-el="tp" type="button" title="Town"><img class="as-inline-px" src="assets/icons/raven/portal.png" alt="" /></button>
          <button class="as-mob-chip green" data-act="potion" type="button" title="Potion"><img class="as-inline-px" src="assets/icons/raven/potion.png" alt="" /><span data-el="pot-n">3</span></button>
          <button class="as-mob-chip gold as-mob-interact" data-act="interact" data-el="use-btn" type="button" style="display:none"><img class="as-inline-px" src="assets/icons/raven/chest.png" alt="" /><span data-el="use-lbl">DÙNG</span></button>
        </div>
        <div class="as-mob-cluster">
          <button class="as-mob-sk sk-q" data-act="skill1" data-sk="q" type="button"><img alt="" /><div class="sk-cd"></div></button>
          <button class="as-mob-sk sk-e" data-act="skill2" data-sk="e" type="button"><img alt="" /><div class="sk-cd"></div></button>
          <button class="as-mob-sk sk-r" data-act="ult" data-sk="r" type="button"><img alt="" /><div class="sk-cd"></div></button>
          <button class="as-mob-sub act-guard" data-el="guard" type="button" title="Tap: Parry / Hold: Block"><img class="as-mob-px" src="assets/icons/raven/shield.png" alt="" /></button>
          <button class="as-mob-sub act-dash" data-act="dash" type="button" title="Dash"><img class="as-mob-px" src="assets/icons/raven/dash_boot.png" alt="" /></button>
          <button class="as-mob-atk" data-el="atk" type="button" title="Attack"><img class="as-mob-atk-px" src="assets/icons/raven/swords.png" alt="" /></button>
        </div>
      </div>`;

    getUiLayer().appendChild(this.root);

    this.rotateBanner = this.root.querySelector('[data-el="rotate"]')!;
    this.joyZone = this.root.querySelector('[data-el="joy-zone"]')!;
    this.joyBase = this.root.querySelector('[data-el="joy-base"]')!;
    this.joyKnob = this.root.querySelector('[data-el="joy-knob"]')!;
    this.skillsBadge = this.root.querySelector('[data-el="sk-badge"]')!;
    this.potCountEl = this.root.querySelector('[data-el="pot-n"]')!;
    this.tpBtn = this.root.querySelector('[data-el="tp"]')!;
    this.useBtn = this.root.querySelector('[data-el="use-btn"]')!;
    this.useLbl = this.root.querySelector('[data-el="use-lbl"]')!;
    this.fsBtn = this.root.querySelector('[data-el="fs"]')!;
    this.guardBtn = this.root.querySelector('[data-el="guard"]')!;
    this.atkBtn = this.root.querySelector('[data-el="atk"]')!;

    const makeSk = (slot: SkillSlotKey) => {
      const btn = this.root.querySelector<HTMLButtonElement>(`[data-sk="${slot}"]`)!;
      return {
        btn,
        img: btn.querySelector('img')!,
        cd: btn.querySelector<HTMLDivElement>('.sk-cd')!,
      };
    };
    this.skillBtns = { q: makeSk('q'), e: makeSk('e'), r: makeSk('r') };

    this.bindEvents();
    this.refreshLang();
    this.refreshSkills();
    this.refreshFsIcon();
    this.syncVisibility();
    this.unsubMobile = MobileInput.onChange(() => this.syncVisibility());
    this.unsubFs = onFullscreenChange(() => this.refreshFsIcon());
  }

  private refreshFsIcon(): void {
    if (isStandalonePwa()) {
      this.fsBtn.style.display = 'none';
      return;
    }
    const active = isFullscreen();
    this.fsBtn.innerHTML = active ? FS_ICON_EXIT : FS_ICON_EXPAND;
    this.fsBtn.classList.toggle('active', active);
  }

  private bindEvents(): void {
    const closeRot = this.root.querySelector('[data-el="rotate-close"]');
    closeRot?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.rotateDismissed = true;
      this.rotateBanner.style.display = 'none';
    });

    const bindMenu = (sel: string, fn: () => void) => {
      const el = this.root.querySelector(sel);
      el?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        AudioManager.unlock();
        MobileInput.resetInputs();
        fn();
      });
    };
    bindMenu('[data-menu="inv"]', this.cbs.onOpenInventory);
    bindMenu('[data-menu="skills"]', this.cbs.onOpenSkills);
    bindMenu('[data-menu="pause"]', this.cbs.onOpenMenu);

    this.fsBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      AudioManager.unlock();
      void toggleFullscreen();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((btn) => {
      const act = btn.dataset.act as MobileAction;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        AudioManager.unlock();
        btn.classList.add('pressed');
        MobileInput.queueAction(act);
      });
      const release = () => btn.classList.remove('pressed');
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    });

    // Hold-to-combo Attack button
    this.atkBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      AudioManager.unlock();
      this.atkBtn.setPointerCapture?.(e.pointerId);
      this.atkBtn.classList.add('pressed');
      MobileInput.attackHeld = true;
      MobileInput.queueAction('attack');
    });
    const endAtk = () => {
      this.atkBtn.classList.remove('pressed');
      MobileInput.attackHeld = false;
    };
    this.atkBtn.addEventListener('pointerup', endAtk);
    this.atkBtn.addEventListener('pointercancel', endAtk);
    this.atkBtn.addEventListener('lostpointercapture', endAtk);

    // Smart Merged Shield button: quick tap (<160ms) = Parry, hold (>=160ms) = Block!
    this.guardBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      AudioManager.unlock();
      this.guardBtn.setPointerCapture?.(e.pointerId);
      this.guardBtn.classList.add('pressed');
      this.guardWasHeld = false;
      if (this.guardHoldTimer) window.clearTimeout(this.guardHoldTimer);
      this.guardHoldTimer = window.setTimeout(() => {
        this.guardWasHeld = true;
        MobileInput.blockHeld = true;
        this.guardBtn.classList.add('blocking');
      }, 160);
    });
    const endGuard = () => {
      if (this.guardHoldTimer) {
        window.clearTimeout(this.guardHoldTimer);
        this.guardHoldTimer = undefined;
      }
      this.guardBtn.classList.remove('pressed', 'blocking');
      if (this.guardWasHeld) {
        MobileInput.blockHeld = false;
      } else {
        MobileInput.queueAction('parry');
      }
      this.guardWasHeld = false;
    };
    this.guardBtn.addEventListener('pointerup', endGuard);
    this.guardBtn.addEventListener('pointercancel', endGuard);
    this.guardBtn.addEventListener('lostpointercapture', endGuard);

    // Translucent Left Virtual Analog Joystick
    const maxRadius = 38;
    this.joyZone.addEventListener('pointerdown', (e) => {
      if (this.joyPointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      AudioManager.unlock();
      this.joyPointerId = e.pointerId;
      this.joyZone.setPointerCapture?.(e.pointerId);
      const baseRect = this.joyBase.getBoundingClientRect();
      this.joyOriginX = baseRect.left + baseRect.width / 2;
      this.joyOriginY = baseRect.top + baseRect.height / 2;
      this.joyBase.classList.add('active');
      this.updateJoystickPoint(e.clientX, e.clientY, maxRadius);
    });

    this.joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      this.updateJoystickPoint(e.clientX, e.clientY, maxRadius);
    });

    const endJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.joyPointerId) return;
      this.resetJoystickVisual();
    };
    this.joyZone.addEventListener('pointerup', endJoy);
    this.joyZone.addEventListener('pointercancel', endJoy);
    this.joyZone.addEventListener('lostpointercapture', endJoy);
  }

  private updateJoystickPoint(clientX: number, clientY: number, maxR: number): void {
    const dx = clientX - this.joyOriginX;
    const dy = clientY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0 ? Math.sin(ang) * clamped : 0;
    this.joyKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    MobileInput.setJoystick(kx / maxR, ky / maxR);
  }

  private resetJoystickVisual(): void {
    this.joyPointerId = null;
    this.joyBase.classList.remove('active');
    this.joyKnob.style.transform = 'translate(0px, 0px)';
    MobileInput.setJoystick(0, 0);
  }

  setModalHidden(hidden: boolean): void {
    this.modalHidden = hidden;
    if (hidden) {
      this.resetJoystickVisual();
      MobileInput.resetInputs();
    }
    this.syncVisibility();
  }

  private syncVisibility(): void {
    const show = MobileInput.enabled && !this.modalHidden;
    this.root.style.display = show ? 'block' : 'none';
    if (this.rotateDismissed) this.rotateBanner.style.display = 'none';
    document.body.classList.toggle('as-touch-mode', MobileInput.enabled);
  }

  setInteractHint(label: string | null): void {
    if (label) {
      this.useLbl.textContent = label.toUpperCase();
      this.useBtn.style.display = 'inline-flex';
    } else {
      this.useBtn.style.display = 'none';
    }
  }

  refreshLang(): void {
    const rotTxt = this.root.querySelector('[data-el="rotate-txt"]');
    if (rotTxt) rotTxt.textContent = t('mob.rotate');
  }

  refreshSkills(): void {
    const scrolls = InventorySystem.getTotalScrollCount();
    if (scrolls > 0) {
      this.skillsBadge.style.display = 'inline-block';
      this.skillsBadge.textContent = `+${scrolls}`;
    } else {
      this.skillsBadge.style.display = 'none';
    }
    for (const slot of ['q', 'e', 'r'] as SkillSlotKey[]) {
      const cfg = SKILLS_BY_ID[InventorySystem.equippedSkills[slot]];
      const ui = this.skillBtns[slot];
      if (ui.img.getAttribute('src') !== cfg.iconUrl) ui.img.setAttribute('src', cfg.iconUrl);
      ui.btn.style.borderColor = cfg.color;
    }
  }

  updateStats(s: PlayerStatsPayload): void {
    if (!MobileInput.enabled) return;
    this.potCountEl.textContent = String(s.potions);
    this.tpBtn.style.display = s.zone === 'FIELD' ? 'inline-flex' : 'none';

    const cdrMult = 1 - Math.max(0, Math.min(0.55, s.cdr));
    const updSk = (slot: SkillSlotKey, ready: boolean, ratio: number) => {
      const ui = this.skillBtns[slot];
      const sid = InventorySystem.equippedSkills[slot];
      const cfg = SKILLS_BY_ID[sid];
      const maxCdSec = (cfg.cooldownMs * getSkillRankCdMult(InventorySystem.getSkillRank(sid)) * cdrMult) / 1000;
      ui.btn.classList.toggle('on-cd', !ready);
      if (ready || ratio <= 0.01) {
        ui.cd.style.display = 'none';
      } else {
        ui.cd.style.display = 'flex';
        ui.cd.textContent = (ratio * maxCdSec).toFixed(1);
      }
    };
    updSk('q', s.skillReady, s.skillCooldownRatio);
    updSk('e', s.skill2Ready, s.skill2CooldownRatio);
    updSk('r', s.ultReady, s.ultCooldownRatio);
  }

  destroy(): void {
    if (this.guardHoldTimer) window.clearTimeout(this.guardHoldTimer);
    this.unsubMobile();
    this.unsubFs();
    this.root.remove();
  }
}
