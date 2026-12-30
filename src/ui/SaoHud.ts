import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { SHRINE_CONFIG, xpRequiredForLevel } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { DAMAGE_CATEGORY_META, ELEMENT_META } from '../config/elementConfig';
import { RARITY_META } from '../config/itemsConfig';
import { SKILLS_BY_ID, getSkillRankCdMult, type SkillSlotKey } from '../config/skillsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META } from '../config/weaponsConfig';
import type { BossStatsPayload, ComboHitPayload, PlayerStatsPayload } from '../core/EventBus';
import { isFullscreen, onFullscreenChange, toggleFullscreen } from '../core/Fullscreen';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { getItemElement, getItemWeaponType } from '../items/StatCalculator';
import { getGearIconDataUrl } from '../items/WeaponSpriteRenderer';
import { BossHud } from './BossHud';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class SaoHud {
  private readonly hudEl: HTMLDivElement;
  private readonly zoneEl: HTMLDivElement;
  private readonly shrineEl: HTMLDivElement;
  private readonly comboEl: HTMLDivElement;
  private readonly lowHpEl: HTMLDivElement;
  private readonly bossHud: BossHud;

  private readonly nameSpan: HTMLElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly fsBtn: HTMLButtonElement;
  private readonly unsubFs: () => void;
  private readonly hpTrail: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly guardFill: HTMLElement;
  private readonly hpSpan: HTMLElement;
  private readonly atkSpan: HTMLElement;
  private readonly wpnBox: HTMLElement;
  private readonly xpRow: HTMLElement;
  private readonly skEls: Array<{ lbl: HTMLElement; fill: HTMLElement; icon?: HTMLImageElement }> = [];
  private lastStats?: PlayerStatsPayload;
  private comboPopTimer?: number;

  constructor(scene: Phaser.Scene) {
    this.bossHud = new BossHud(scene);
    const layer = getUiLayer();

    this.lowHpEl = document.createElement('div');
    this.lowHpEl.className = 'as-low-hp-vignette';

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'as-hud';
    this.hudEl.innerHTML = `
      <div class="as-hud-top">
        <span style="display:flex;align-items:center;gap:6px;min-width:0">
          <img class="as-hud-crest" src="assets/icons/raven/shield.png" alt="" />
          <span data-el="name">KAEL • T1</span>
        </span>
        <span style="display:inline-flex;align-items:center;gap:5px">
          <button class="as-fs-btn" data-el="fs" tabindex="-1" title="Fullscreen">⛶</button>
          <button class="as-mute-btn" data-el="mute" tabindex="-1"><img class="as-inline-px" src="assets/icons/raven/sound_note.png" alt="" /><span data-el="mutetxt">ÂM</span></button>
        </span>
      </div>
      <div class="as-bar-row">
        <img class="as-bar-icon" src="assets/gui/heart_red.png" alt="" />
        <div class="as-bar-track">
          <div class="as-bar-trail" data-el="trail" style="width:100%"></div>
          <div class="as-bar-fill" data-el="hpfill" style="width:100%"></div>
        </div>
      </div>
      <div class="as-bar-row" style="margin-top:4px">
        <img class="as-bar-icon" src="assets/gui/heart_blue.png" alt="" />
        <div class="as-guard-track"><div class="as-guard-fill" data-el="guard" style="width:100%"></div></div>
      </div>
      <div class="as-hud-stats">
        <span data-el="hptxt">100 / 100</span>
        <span class="as-hud-atk" data-el="atktxt"></span>
      </div>
      <div class="as-hud-weapon" data-el="wpn"></div>
      <div class="as-skills">
        <div class="as-skill"><div class="as-skill-top"><img class="as-hud-sk-icon" data-si="0" alt="" /><div class="as-skill-lbl" data-sk="0"></div></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="0"></div></div></div>
        <div class="as-skill"><div class="as-skill-top"><img class="as-hud-sk-icon" data-si="1" alt="" /><div class="as-skill-lbl" data-sk="1"></div></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="1"></div></div></div>
        <div class="as-skill"><div class="as-skill-top"><img class="as-hud-sk-icon" data-si="2" alt="" /><div class="as-skill-lbl" data-sk="2"></div></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="2"></div></div></div>
        <div class="as-skill"><div class="as-skill-top"><img class="as-hud-sk-icon" src="assets/icons/raven/potion.png" alt="" style="border-color:#4ade80" /><div class="as-skill-lbl" data-sk="3"></div></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="3"></div></div></div>
      </div>
      <div class="as-xp-row" data-el="xprow"></div>`;

    this.zoneEl = document.createElement('div');
    this.zoneEl.className = 'as-zone-tag';

    this.shrineEl = document.createElement('div');
    this.shrineEl.className = 'as-shrine-pill';

    this.comboEl = document.createElement('div');
    this.comboEl.className = 'as-combo-hud';

    layer.append(this.lowHpEl, this.hudEl, this.zoneEl, this.shrineEl, this.comboEl);

    this.nameSpan = this.hudEl.querySelector('[data-el="name"]')!;
    this.muteBtn = this.hudEl.querySelector('[data-el="mute"]')!;
    this.fsBtn = this.hudEl.querySelector('[data-el="fs"]')!;
    this.hpTrail = this.hudEl.querySelector('[data-el="trail"]')!;
    this.hpFill = this.hudEl.querySelector('[data-el="hpfill"]')!;
    this.guardFill = this.hudEl.querySelector('[data-el="guard"]')!;
    this.hpSpan = this.hudEl.querySelector('[data-el="hptxt"]')!;
    this.atkSpan = this.hudEl.querySelector('[data-el="atktxt"]')!;
    this.wpnBox = this.hudEl.querySelector('[data-el="wpn"]')!;
    this.xpRow = this.hudEl.querySelector('[data-el="xprow"]')!;
    for (let i = 0; i < 4; i += 1) {
      this.skEls.push({
        lbl: this.hudEl.querySelector(`[data-sk="${i}"]`)!,
        fill: this.hudEl.querySelector(`[data-sf="${i}"]`)!,
        icon: this.hudEl.querySelector<HTMLImageElement>(`[data-si="${i}"]`) ?? undefined,
      });
    }

    bindClick(this.muteBtn, () => {
      AudioManager.toggleMute();
      this.refreshMuteBadge();
    });
    bindClick(this.fsBtn, () => { void toggleFullscreen(); });
    this.unsubFs = onFullscreenChange(() => this.refreshFsBadge());
    this.refreshFsBadge();
    this.refreshMuteBadge();
    this.refreshWeaponBadge();
  }

  private refreshFsBadge(): void {
    const active = isFullscreen();
    this.fsBtn.classList.toggle('active', active);
    this.fsBtn.textContent = active ? '⤢' : '⛶';
  }

  refreshMuteBadge(): void {
    const muted = AudioManager.isMuted;
    const span = this.muteBtn.querySelector('[data-el="mutetxt"]');
    if (span) span.textContent = muted ? t('hud.mute') : t('hud.sfx');
    this.muteBtn.className = `as-mute-btn${muted ? ' muted' : ''}`;
  }

  refreshWeaponBadge(): void {
    const main = InventorySystem.equipped.mainHand;
    if (!main) {
      this.wpnBox.style.display = 'none';
    } else {
      this.wpnBox.style.display = 'flex';
      const wt = getItemWeaponType(main);
      const arch = WEAPON_ARCHETYPES[wt];
      const elem = getItemElement(main);
      const eMeta = ELEMENT_META[elem];
      const cMeta = DAMAGE_CATEGORY_META[arch.damageCategory];
      const isVi = I18n.getLang() === 'vi';
      const stage = getWeaponEvoStage(main.upgradeLevel);
      const evoMeta = WEAPON_EVO_META[stage];
      const rarCol = RARITY_META[main.rarity].color;
      const lvl = main.upgradeLevel > 0 ? ` +${main.upgradeLevel}` : '';
      const icon = getGearIconDataUrl(main);
      this.wpnBox.style.borderColor = `${arch.colors.css}66`;
      this.wpnBox.innerHTML = `
        <img class="as-wpn-thumb" src="${icon}" alt="" />
        <div class="as-hud-weapon-meta">
          <div style="font-weight:800;color:${rarCol};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(main.name)}${lvl}
            <span class="as-evo-badge" style="color:${evoMeta.badgeCss}">${escHtml(t(`evo.${stage}`))}</span>
          </div>
          <div style="color:${arch.colors.css};font-weight:700;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(t(`weapon.${wt}`))} • <span style="color:${eMeta.color}">${escHtml(isVi ? eMeta.nameVi : eMeta.nameEn)}</span> • <span style="color:${cMeta.color}">${escHtml(isVi ? cMeta.nameVi : cMeta.nameEn)}</span>
          </div>
        </div>`;
    }

    // Update XP, Level, Talent & Boss Skill Scroll row
    const req = xpRequiredForLevel(InventorySystem.level);
    const pct = Math.min(100, Math.round((InventorySystem.xp / Math.max(1, req)) * 100));
    const tp = InventorySystem.talentPoints;
    const scrolls = InventorySystem.getTotalScrollCount();
    const tpHtml = tp > 0 ? `<span class="as-talent-pill">+${tp} TP [I]</span>` : '';
    const scrollHtml = scrolls > 0
      ? `<span class="as-scroll-pill"><img class="as-inline-px" src="assets/icons/raven/scroll.png" alt="" />+${scrolls} [K]</span>`
      : '';
    this.xpRow.innerHTML = `
      <span style="color:#facc15">LV.${InventorySystem.level}</span>
      <div class="as-xp-track"><div class="as-xp-fill" style="width:${pct}%"></div></div>
      <span style="font-size:10px;color:#94a3b8">${InventorySystem.xp}/${req}</span>
      ${scrollHtml}${tpHtml}`;
    if (this.lastStats) this.drawPlayerHud(this.lastStats);
  }

  showCombo(p: ComboHitPayload): void {
    if (p.count <= 1) {
      this.comboEl.classList.remove('show', 'pop');
      return;
    }
    const rankKey = p.count >= 25 ? 'combo.rank.4' : p.count >= 15 ? 'combo.rank.3' : p.count >= 7 ? 'combo.rank.2' : 'combo.rank.1';
    const col = p.count >= 25 ? '#ff4d6d' : p.count >= 15 ? '#f97316' : p.count >= 7 ? '#facc15' : p.color || '#38bdf8';
    const bonusTxt = p.count >= 20 ? '+18% TĐC • +14% CM' : p.count >= 10 ? '+10% TĐC • +7% CM' : '';
    this.comboEl.style.color = col;
    this.comboEl.innerHTML = `
      <div class="as-combo-num">${p.count} HITS${p.isCrit ? ' ★' : '!'}</div>
      <div class="as-combo-rank">${escHtml(t(rankKey))}</div>
      ${bonusTxt ? `<div class="as-combo-bonus">${bonusTxt}</div>` : ''}`;
    this.comboEl.classList.add('show', 'pop');
    if (this.comboPopTimer) window.clearTimeout(this.comboPopTimer);
    this.comboPopTimer = window.setTimeout(() => this.comboEl.classList.remove('pop'), 110);
  }

  refreshLang(): void {
    this.refreshMuteBadge();
    this.refreshWeaponBadge();
    if (this.lastStats) this.drawPlayerHud(this.lastStats);
    this.bossHud.refreshLang();
  }

  update(_deltaMs: number): void {
    // CSS transitions handle smooth HP trail & low-HP heartbeat pulse natively
  }

  setZoneLabel(text: string): void {
    this.zoneEl.textContent = text;
  }

  drawPlayerHud(s: PlayerStatsPayload): void {
    this.lastStats = s;
    const dualTag = s.dualBlades ? ` ${t('hud.dual')}` : '';
    this.nameSpan.textContent = `${s.playerName} • LV.${InventorySystem.level} • T${s.floor}${dualTag}`;

    const hpRatio = Math.max(0, Math.min(1, s.hp / Math.max(1, s.maxHp)));
    const hpPct = hpRatio * 100;
    this.hpFill.style.width = `${hpPct}%`;
    this.hpTrail.style.width = `${hpPct}%`;
    this.hpFill.className = `as-bar-fill${hpRatio < BALANCE.hud.hpLowPct ? ' low' : hpRatio <= BALANCE.hud.hpHighPct ? ' warn' : ''}`;
    this.lowHpEl.classList.toggle('active', !s.dead && hpRatio > 0 && hpRatio <= 0.28);

    const gPct = Math.max(0, Math.min(100, (s.guard / Math.max(1, s.maxGuard)) * 100));
    this.guardFill.style.width = `${gPct}%`;
    this.guardFill.className = `as-guard-fill${s.guardBroken ? ' broken' : ''}`;

    const guardNote = s.guardBroken ? ` ${t('hud.break')}` : '';
    this.hpSpan.textContent = `${s.hp} / ${s.maxHp}${guardNote}`;
    this.hpSpan.style.color = s.guardBroken ? '#ff6b6b' : '#f1f5f9';
    this.atkSpan.innerHTML = `${escHtml(t('hud.atk'))}:${s.atk} &nbsp; ${escHtml(t('hud.crit'))}:${Math.round(s.critChance * 100)}%`;

    if (s.shrineKind && (s.shrineSecLeft ?? 0) > 0) {
      const sc = SHRINE_CONFIG[s.shrineKind];
      const name = I18n.getLang() === 'vi' ? sc.nameVi : sc.nameEn;
      this.shrineEl.style.display = 'block';
      this.shrineEl.style.borderColor = sc.color;
      this.shrineEl.style.color = sc.color;
      this.shrineEl.textContent = `✦ ${name} • ${s.shrineSecLeft}s`;
    } else {
      this.shrineEl.style.display = 'none';
    }

    const isVi = I18n.getLang() === 'vi';
    const cdrMult = 1 - Math.max(0, Math.min(0.55, InventorySystem.getComputedStats().cdr));
    const renderSkillSlot = (idx: number, slot: SkillSlotKey, ready: boolean, ratio: number): void => {
      const sid = InventorySystem.equippedSkills[slot];
      const cfg = SKILLS_BY_ID[sid];
      const rank = InventorySystem.getSkillRank(sid);
      const maxCdSec = (cfg.cooldownMs * getSkillRankCdMult(rank) * cdrMult) / 1000;
      const cdSec = ratio * maxCdSec;
      let readyLbl = isVi ? cfg.shortVi : cfg.shortEn;
      let color = cfg.color;
      if (sid === 'crimson_tempest') {
        readyLbl = s.dualBlades ? t('hud.r_dual') : t('hud.r_single');
        color = s.dualBlades ? '#90e0ef' : '#ff4d6d';
      }
      const rankTag = rank > 1 ? `★${rank}` : '';
      const el = this.skEls[idx];
      if (el.icon) {
        if (el.icon.getAttribute('src') !== cfg.iconUrl) el.icon.setAttribute('src', cfg.iconUrl);
        el.icon.style.borderColor = ready ? color : '#475569';
        el.icon.classList.toggle('cd', !ready);
      }
      el.lbl.textContent = ready ? `${readyLbl}${rankTag}` : `${slot.toUpperCase()} ${cdSec.toFixed(1)}s`;
      el.lbl.style.color = ready ? color : '#94a3b8';
      el.fill.style.width = `${Math.round((1 - ratio) * 100)}%`;
      el.fill.style.background = ready ? color : '#475569';
    };

    renderSkillSlot(0, 'q', s.skillReady, s.skillCooldownRatio);
    renderSkillSlot(1, 'e', s.skill2Ready, s.skill2CooldownRatio);
    renderSkillSlot(2, 'r', s.ultReady, s.ultCooldownRatio);
    const potEl = this.skEls[3];
    potEl.lbl.textContent = t('hud.pot', { n: s.potions });
    potEl.lbl.style.color = s.potionReady ? '#86efac' : '#94a3b8';
    potEl.fill.style.width = `${Math.round((1 - s.potionCooldownRatio) * 100)}%`;
    potEl.fill.style.background = s.potionReady ? '#22c55e' : '#475569';
  }

  drawBossHud(boss: BossStatsPayload): void { this.bossHud.drawBossHud(boss); }
  showFloorCleared(floor: number): void { this.bossHud.showFloorCleared(floor); }

  destroy(): void {
    if (this.comboPopTimer) window.clearTimeout(this.comboPopTimer);
    this.unsubFs();
    this.lowHpEl.remove();
    this.hudEl.remove();
    this.zoneEl.remove();
    this.shrineEl.remove();
    this.comboEl.remove();
    this.bossHud.destroy();
  }
}
