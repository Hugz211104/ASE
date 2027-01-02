import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { SHRINE_CONFIG, xpRequiredForLevel } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { getHeroClass } from '../config/heroClasses';
import { SKILLS_BY_ID, getSkillRankCdMult, type SkillSlotKey } from '../config/skillsConfig';
import { EventBus, type BossStatsPayload, type ComboHitPayload, type PlayerStatsPayload, type WeaponStrikePayload } from '../core/EventBus';
import { isFullscreen, onFullscreenChange, toggleFullscreen } from '../core/Fullscreen';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { BossHud } from './BossHud';
import { bindClick, escHtml, getUiLayer } from './UiDom';

interface SkillSlotDom {
  readonly box: HTMLElement;
  readonly icon: HTMLImageElement;
  readonly cdOverlay: HTMLElement;
  readonly rankEl: HTMLElement;
}

export class SaoHud {
  private readonly charHudEl: HTMLDivElement;
  private readonly hudEl: HTMLDivElement;
  private readonly zoneEl: HTMLDivElement;
  private readonly shrineEl: HTMLDivElement;
  private readonly comboEl: HTMLDivElement;
  private readonly lowHpEl: HTMLDivElement;
  private readonly bossHud: BossHud;

  private readonly nameSpan: HTMLElement;
  private readonly avatarImg: HTMLImageElement;
  private readonly lvBadge: HTMLElement;
  private readonly statusSpan: HTMLElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly fsBtn: HTMLButtonElement;
  private readonly helpBtn: HTMLButtonElement;
  private readonly unsubFs: () => void;
  private readonly hpTrail: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly hpNum: HTMLElement;
  private readonly guardFill: HTMLElement;
  private readonly guardNum: HTMLElement;
  private readonly xpRow: HTMLElement;
  private readonly skillSlots: SkillSlotDom[] = [];
  private readonly potQtyEl: HTMLElement;
  private readonly potCdEl: HTMLElement;
  private readonly potBoxEl: HTMLElement;
  private readonly atkBoxEl: HTMLElement;
  private readonly atkQtyEl: HTMLElement;
  private readonly defBoxEl: HTMLElement;
  private readonly defQtyEl: HTMLElement;

  private lastStats?: PlayerStatsPayload;
  private hudDockedTop = false;
  private lastKnownLevel = InventorySystem.level;
  private comboPopTimer?: number;

  constructor(scene: Phaser.Scene) {
    this.bossHud = new BossHud(scene);
    const layer = getUiLayer();

    this.lowHpEl = document.createElement('div');
    this.lowHpEl.className = 'as-low-hp-vignette';

    // CLUSTER 01 (DETACHED TOP-LEFT): Compact Hero Siege-style Character Unit Frame
    this.charHudEl = document.createElement('div');
    this.charHudEl.className = 'as-char-unit';
    this.charHudEl.setAttribute('aria-label', 'Character Status');
    this.charHudEl.innerHTML = `
      <div class="as-char-portrait-col">
        <div class="as-char-avatar">
          <img class="as-char-avatar-img" src="assets/generated/player_idle.png" alt="Kael" />
        </div>
        <span class="as-char-lv-ribbon" data-el="lvbadge">1</span>
      </div>
      <div class="as-char-bars-col">
        <div class="as-hud-top">
          <span class="as-hud-identity" data-el="name">KAEL</span>
          <span class="as-hud-actions">
            <button class="as-help-btn" data-el="help" tabindex="-1" title="Hướng dẫn & Phím tắt [H]">?</button>
            <button class="as-fs-btn" data-el="fs" tabindex="-1" title="Fullscreen">⛶</button>
            <button class="as-mute-btn" data-el="mute" tabindex="-1"><img class="as-inline-px" src="assets/icons/raven/sound_note.png" alt="" /><span data-el="mutetxt">ÂM</span></button>
          </span>
        </div>
        <div class="as-bar-track as-unit-hp">
          <div class="as-bar-trail" data-el="trail" style="width:100%"></div>
          <div class="as-bar-fill" data-el="hpfill" style="width:100%"></div>
          <span class="as-bar-num" data-el="hpnum">100 / 100</span>
        </div>
        <div class="as-guard-track as-unit-mp">
          <div class="as-guard-fill" data-el="guard" style="width:100%"></div>
          <span class="as-bar-num" data-el="guardnum">100 / 100</span>
        </div>
        <div class="as-xp-row as-unit-xp" data-el="xprow"></div>
        <div class="as-char-status" data-el="status"></div>
      </div>`;

    // FLOATING 6 SQUARE SLOTS (3 Skills Q/E/R + 3 Items 1/2/3 — no outer box, no weapon panel)
    this.hudEl = document.createElement('div');
    this.hudEl.className = 'as-hud as-bottom-hotbar as-floating-slots';
    this.hudEl.setAttribute('aria-label', 'Skills and Consumables');
    this.hudEl.innerHTML = `
      <div class="as-float-group">
        <div class="as-act-slot as-act-skill" data-skbox="0"><img data-si="0" alt="Q" /><span class="as-act-key">Q</span><span class="as-act-rank" data-sr="0"></span><div class="as-act-cd" data-scd="0"></div></div>
        <div class="as-act-slot as-act-skill" data-skbox="1"><img data-si="1" alt="E" /><span class="as-act-key">E</span><span class="as-act-rank" data-sr="1"></span><div class="as-act-cd" data-scd="1"></div></div>
        <div class="as-act-slot as-act-skill" data-skbox="2"><img data-si="2" alt="R" /><span class="as-act-key">R</span><span class="as-act-rank" data-sr="2"></span><div class="as-act-cd" data-scd="2"></div></div>
      </div>
      <div class="as-float-group">
        <div class="as-act-slot as-act-cons" data-el="potbox"><img src="assets/icons/raven/potion.png" alt="HP Potion" /><span class="as-act-key">1</span><span class="as-act-qty" data-el="potqty">3</span><div class="as-act-cd" data-el="potcd"></div></div>
        <div class="as-act-slot as-act-cons" data-el="atkbox" title="Thuốc Cuồng Chiến [2]: +30% CÔNG (15s)"><img src="assets/icons/raven/potion.png" style="filter:hue-rotate(-38deg) saturate(1.8)" alt="ATK Elixir" /><span class="as-act-key">2</span><span class="as-act-qty" data-el="atkqty">0</span></div>
        <div class="as-act-slot as-act-cons" data-el="defbox" title="Thuốc Hộ Thể [3]: -35% Dmg & +35% Hồi Mana (15s)"><img src="assets/icons/raven/shield.png" alt="DEF Elixir" /><span class="as-act-key">3</span><span class="as-act-qty" data-el="defqty">0</span></div>
      </div>`;

    this.zoneEl = document.createElement('div');
    this.zoneEl.className = 'as-zone-tag';

    this.shrineEl = document.createElement('div');
    this.shrineEl.className = 'as-shrine-pill';

    this.comboEl = document.createElement('div');
    this.comboEl.className = 'as-combo-hud';

    layer.append(this.lowHpEl, this.charHudEl, this.hudEl, this.zoneEl, this.shrineEl, this.comboEl);

    this.nameSpan = this.charHudEl.querySelector('[data-el="name"]')!;
    this.avatarImg = this.charHudEl.querySelector<HTMLImageElement>('.as-char-avatar-img')!;
    this.lvBadge = this.charHudEl.querySelector('[data-el="lvbadge"]')!;
    this.statusSpan = this.charHudEl.querySelector('[data-el="status"]')!;
    this.muteBtn = this.charHudEl.querySelector('[data-el="mute"]')!;
    this.fsBtn = this.charHudEl.querySelector('[data-el="fs"]')!;
    this.helpBtn = this.charHudEl.querySelector('[data-el="help"]')!;
    this.hpTrail = this.charHudEl.querySelector('[data-el="trail"]')!;
    this.hpFill = this.charHudEl.querySelector('[data-el="hpfill"]')!;
    this.hpNum = this.charHudEl.querySelector('[data-el="hpnum"]')!;
    this.guardFill = this.charHudEl.querySelector('[data-el="guard"]')!;
    this.guardNum = this.charHudEl.querySelector('[data-el="guardnum"]')!;
    this.xpRow = this.charHudEl.querySelector('[data-el="xprow"]')!;
    this.potBoxEl = this.hudEl.querySelector('[data-el="potbox"]')!;
    this.potQtyEl = this.hudEl.querySelector('[data-el="potqty"]')!;
    this.potCdEl = this.hudEl.querySelector('[data-el="potcd"]')!;
    this.atkBoxEl = this.hudEl.querySelector('[data-el="atkbox"]')!;
    this.atkQtyEl = this.hudEl.querySelector('[data-el="atkqty"]')!;
    this.defBoxEl = this.hudEl.querySelector('[data-el="defbox"]')!;
    this.defQtyEl = this.hudEl.querySelector('[data-el="defqty"]')!;

    for (let i = 0; i < 3; i += 1) {
      this.skillSlots.push({
        box: this.hudEl.querySelector(`[data-skbox="${i}"]`)!,
        icon: this.hudEl.querySelector<HTMLImageElement>(`[data-si="${i}"]`)!,
        rankEl: this.hudEl.querySelector(`[data-sr="${i}"]`)!,
        cdOverlay: this.hudEl.querySelector(`[data-scd="${i}"]`)!,
      });
    }

    bindClick(this.muteBtn, () => { AudioManager.toggleMute(); this.refreshMuteBadge(); });
    bindClick(this.fsBtn, () => { void toggleFullscreen(); });
    bindClick(this.helpBtn, () => EventBus.emit('ui:open_help', {}));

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
    const req = xpRequiredForLevel(InventorySystem.level);
    const pct = Math.min(100, Math.round((InventorySystem.xp / Math.max(1, req)) * 100));
    const leveledUp = InventorySystem.level > this.lastKnownLevel;
    this.lastKnownLevel = InventorySystem.level;
    const tp = InventorySystem.talentPoints;
    const scrolls = InventorySystem.getTotalScrollCount();
    const lvlUpHtml = leveledUp ? `<span class="as-lvlup-pill">★ UP!</span>` : '';
    const tpHtml = tp > 0 ? `<span class="as-talent-pill">+${tp}TP</span>` : '';
    const scrollHtml = scrolls > 0 ? `<span class="as-scroll-pill">+${scrolls}K</span>` : '';
    this.xpRow.innerHTML = `
      <span class="as-unit-lv-txt">LV.${InventorySystem.level}</span>
      <div class="as-xp-track"><div class="as-xp-fill" style="width:${pct}%"></div></div>
      <span class="as-unit-xp-num">${InventorySystem.xp}/${req}</span>
      ${lvlUpHtml}${scrollHtml}${tpHtml}`;
    if (this.lastStats) this.drawPlayerHud(this.lastStats);
  }

  triggerWeaponStrike(_p: WeaponStrikePayload): void {
    // Weapon slots intentionally omitted from minimal 6-slot floating HUD
  }

  showCombo(p: ComboHitPayload): void {
    if (p.count <= 1) { this.comboEl.classList.remove('show', 'pop'); return; }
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
    // CSS transitions handle HP trail, strike flashes & low-HP pulse
  }

  setZoneLabel(text: string): void { this.zoneEl.textContent = text; }

  drawPlayerHud(s: PlayerStatsPayload): void {
    this.lastStats = s;
    if (s.playerScreenY !== undefined) {
      if (!this.hudDockedTop && s.playerScreenY >= 0.72) {
        this.hudDockedTop = true;
        this.hudEl.classList.add('is-top-dock');
      } else if (this.hudDockedTop && s.playerScreenY <= 0.60) {
        this.hudDockedTop = false;
        this.hudEl.classList.remove('is-top-dock');
      }
    }
    const cls = getHeroClass(InventorySystem.heroClass);
    if (this.avatarImg.getAttribute('src') !== cls.portraitUrl) this.avatarImg.setAttribute('src', cls.portraitUrl);
    this.nameSpan.textContent = cls.nameVi.toUpperCase();
    this.lvBadge.textContent = String(InventorySystem.level);

    const hpRatio = Math.max(0, Math.min(1, s.hp / Math.max(1, s.maxHp)));
    const hpPct = hpRatio * 100;
    this.hpFill.style.width = `${hpPct}%`;
    this.hpTrail.style.width = `${hpPct}%`;
    this.hpFill.className = `as-bar-fill${hpRatio < BALANCE.hud.hpLowPct ? ' low' : hpRatio <= BALANCE.hud.hpHighPct ? ' warn' : ''}`;
    this.hpNum.textContent = `${s.hp} / ${s.maxHp}`;
    this.lowHpEl.classList.toggle('active', !s.dead && hpRatio > 0 && hpRatio <= 0.28);

    const gPct = Math.max(0, Math.min(100, (s.guard / Math.max(1, s.maxGuard)) * 100));
    this.guardFill.style.width = `${gPct}%`;
    this.guardFill.className = `as-guard-fill${s.guardBroken ? ' broken' : ''}`;
    this.guardNum.textContent = `${s.guard} / ${s.maxGuard}`;

    const isVi = I18n.getLang() === 'vi';
    if (s.guardBroken) {
      this.statusSpan.textContent = `⚠ ${t('hud.break')}`;
      this.statusSpan.style.color = '#ff6b6b';
    } else if (s.shrineKind && (s.shrineSecLeft ?? 0) > 0) {
      const sc = SHRINE_CONFIG[s.shrineKind];
      this.statusSpan.textContent = `✦ ${isVi ? sc.nameVi : sc.nameEn} ${s.shrineSecLeft}s`;
      this.statusSpan.style.color = sc.color;
    } else {
      this.statusSpan.textContent = s.zone === 'TOWN' ? (isVi ? 'An toàn' : 'Safe') : `T${s.floor}`;
      this.statusSpan.style.color = '#94a3b8';
    }
    this.shrineEl.style.display = 'none';

    const cdrMult = 1 - Math.max(0, Math.min(0.55, InventorySystem.getComputedStats().cdr));
    const updateSkill = (idx: number, slot: SkillSlotKey, ready: boolean, ratio: number): void => {
      const sid = InventorySystem.equippedSkills[slot];
      const cfg = SKILLS_BY_ID[sid];
      const rank = InventorySystem.getSkillRank(sid);
      const maxCdSec = (cfg.cooldownMs * getSkillRankCdMult(rank) * cdrMult) / 1000;
      const cdSec = ratio * maxCdSec;
      const color = sid === 'crimson_tempest' && s.dualBlades ? '#90e0ef' : cfg.color;
      const dom = this.skillSlots[idx];
      if (dom.icon.getAttribute('src') !== cfg.iconUrl) dom.icon.setAttribute('src', cfg.iconUrl);
      dom.box.style.borderColor = ready ? color : '#475569';
      dom.box.classList.toggle('is-cd', !ready);
      dom.box.title = `${isVi ? cfg.nameVi : cfg.nameEn} [${slot.toUpperCase()}]`;
      dom.rankEl.textContent = rank > 1 ? `★${rank}` : '';
      dom.cdOverlay.style.height = ready ? '0%' : `${Math.round(ratio * 100)}%`;
      dom.cdOverlay.textContent = ready ? '' : `${cdSec.toFixed(1)}`;
    };

    updateSkill(0, 'q', s.skillReady, s.skillCooldownRatio);
    updateSkill(1, 'e', s.skill2Ready, s.skill2CooldownRatio);
    updateSkill(2, 'r', s.ultReady, s.ultCooldownRatio);

    this.potQtyEl.textContent = String(s.potions);
    this.potBoxEl.classList.toggle('is-cd', !s.potionReady || s.potions <= 0);
    this.potCdEl.style.height = s.potionReady ? '0%' : `${Math.round(s.potionCooldownRatio * 100)}%`;
    this.potCdEl.textContent = '';

    const atkQ = s.atkPotions ?? 0;
    const defQ = s.defPotions ?? 0;
    this.atkQtyEl.textContent = (s.atkBuffSec ?? 0) > 0 ? `${s.atkBuffSec}s` : String(atkQ);
    this.atkBoxEl.classList.toggle('is-cd', atkQ <= 0 && (s.atkBuffSec ?? 0) <= 0);
    this.atkBoxEl.style.borderColor = (s.atkBuffSec ?? 0) > 0 ? '#fb923c' : '';
    this.defQtyEl.textContent = (s.defBuffSec ?? 0) > 0 ? `${s.defBuffSec}s` : String(defQ);
    this.defBoxEl.classList.toggle('is-cd', defQ <= 0 && (s.defBuffSec ?? 0) <= 0);
    this.defBoxEl.style.borderColor = (s.defBuffSec ?? 0) > 0 ? '#38bdf8' : '';
  }

  drawBossHud(boss: BossStatsPayload): void { this.bossHud.drawBossHud(boss); }
  showFloorCleared(floor: number): void { this.bossHud.showFloorCleared(floor); }

  destroy(): void {
    if (this.comboPopTimer) window.clearTimeout(this.comboPopTimer);
    this.unsubFs();
    this.lowHpEl.remove();
    this.charHudEl.remove();
    this.hudEl.remove();
    this.zoneEl.remove();
    this.shrineEl.remove();
    this.comboEl.remove();
    this.bossHud.destroy();
  }
}
