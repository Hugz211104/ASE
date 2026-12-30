import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import type { BossStatsPayload, PlayerStatsPayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { BossHud } from './BossHud';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class SaoHud {
  private readonly hudEl: HTMLDivElement;
  private readonly zoneEl: HTMLDivElement;
  private readonly bossHud: BossHud;

  private readonly nameSpan: HTMLElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly hpTrail: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly guardFill: HTMLElement;
  private readonly hpSpan: HTMLElement;
  private readonly atkSpan: HTMLElement;
  private readonly skEls: Array<{ lbl: HTMLElement; fill: HTMLElement }> = [];
  private lastStats?: PlayerStatsPayload;

  constructor(scene: Phaser.Scene) {
    this.bossHud = new BossHud(scene);
    const layer = getUiLayer();

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'as-hud';
    this.hudEl.innerHTML = `
      <div class="as-hud-top">
        <span data-el="name">KAEL • T1</span>
        <button class="as-mute-btn" data-el="mute" tabindex="-1">ÂM</button>
      </div>
      <div class="as-bar-track">
        <div class="as-bar-trail" data-el="trail" style="width:100%"></div>
        <div class="as-bar-fill" data-el="hpfill" style="width:100%"></div>
      </div>
      <div class="as-guard-track"><div class="as-guard-fill" data-el="guard" style="width:100%"></div></div>
      <div class="as-hud-stats">
        <span data-el="hptxt">100 / 100</span>
        <span class="as-hud-atk" data-el="atktxt"></span>
      </div>
      <div class="as-skills">
        <div class="as-skill"><div class="as-skill-lbl" data-sk="0"></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="0"></div></div></div>
        <div class="as-skill"><div class="as-skill-lbl" data-sk="1"></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="1"></div></div></div>
        <div class="as-skill"><div class="as-skill-lbl" data-sk="2"></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="2"></div></div></div>
        <div class="as-skill"><div class="as-skill-lbl" data-sk="3"></div><div class="as-skill-bar"><div class="as-skill-fill" data-sf="3"></div></div></div>
      </div>`;

    this.zoneEl = document.createElement('div');
    this.zoneEl.className = 'as-zone-tag';
    layer.append(this.hudEl, this.zoneEl);

    this.nameSpan = this.hudEl.querySelector('[data-el="name"]')!;
    this.muteBtn = this.hudEl.querySelector('[data-el="mute"]')!;
    this.hpTrail = this.hudEl.querySelector('[data-el="trail"]')!;
    this.hpFill = this.hudEl.querySelector('[data-el="hpfill"]')!;
    this.guardFill = this.hudEl.querySelector('[data-el="guard"]')!;
    this.hpSpan = this.hudEl.querySelector('[data-el="hptxt"]')!;
    this.atkSpan = this.hudEl.querySelector('[data-el="atktxt"]')!;
    for (let i = 0; i < 4; i += 1) {
      this.skEls.push({
        lbl: this.hudEl.querySelector(`[data-sk="${i}"]`)!,
        fill: this.hudEl.querySelector(`[data-sf="${i}"]`)!,
      });
    }

    bindClick(this.muteBtn, () => {
      AudioManager.toggleMute();
      this.refreshMuteBadge();
    });
    this.refreshMuteBadge();
  }

  refreshMuteBadge(): void {
    const muted = AudioManager.isMuted;
    this.muteBtn.textContent = muted ? t('hud.mute') : t('hud.sfx');
    this.muteBtn.className = `as-mute-btn${muted ? ' muted' : ''}`;
  }

  refreshLang(): void {
    this.refreshMuteBadge();
    if (this.lastStats) this.drawPlayerHud(this.lastStats);
    this.bossHud.refreshLang();
  }

  update(_deltaMs: number): void {
    // CSS transitions handle smooth HP damage trail & low-HP pulse natively
  }

  setZoneLabel(text: string): void {
    this.zoneEl.textContent = text;
  }

  drawPlayerHud(s: PlayerStatsPayload): void {
    this.lastStats = s;
    const dualTag = s.dualBlades ? ` ${t('hud.dual')}` : '';
    this.nameSpan.textContent = `${s.playerName} • T${s.floor}${dualTag}`;

    const hpPct = Math.max(0, Math.min(100, (s.hp / Math.max(1, s.maxHp)) * 100));
    this.hpFill.style.width = `${hpPct}%`;
    this.hpTrail.style.width = `${hpPct}%`;
    this.hpFill.className = `as-bar-fill${hpPct / 100 < BALANCE.hud.hpLowPct ? ' low' : hpPct / 100 <= BALANCE.hud.hpHighPct ? ' warn' : ''}`;

    const gPct = Math.max(0, Math.min(100, (s.guard / Math.max(1, s.maxGuard)) * 100));
    this.guardFill.style.width = `${gPct}%`;
    this.guardFill.className = `as-guard-fill${s.guardBroken ? ' broken' : ''}`;

    const guardNote = s.guardBroken ? ` ${t('hud.break')}` : '';
    this.hpSpan.textContent = `${s.hp} / ${s.maxHp}${guardNote}`;
    this.hpSpan.style.color = s.guardBroken ? '#ff6b6b' : '#f1f5f9';
    this.atkSpan.innerHTML = `${escHtml(t('hud.atk'))}:${s.atk} &nbsp; ${escHtml(t('hud.crit'))}:${Math.round(s.critChance * 100)}%`;

    const setSlot = (idx: number, ready: boolean, ratio: number, readyLbl: string, cdSec: number, color: string): void => {
      const el = this.skEls[idx];
      el.lbl.textContent = ready ? readyLbl : `${readyLbl.split(':')[0]} ${cdSec.toFixed(1)}s`;
      el.lbl.style.color = ready ? color : '#94a3b8';
      el.fill.style.width = `${Math.round((1 - ratio) * 100)}%`;
      el.fill.style.background = ready ? color : '#475569';
    };

    setSlot(0, s.skillReady, s.skillCooldownRatio, t('hud.q'), (s.skillCooldownRatio * BALANCE.swordSkill.cooldownMs) / 1000, '#4cc9f0');
    setSlot(1, s.skill2Ready, s.skill2CooldownRatio, t('hud.e'), (s.skill2CooldownRatio * BALANCE.swordSkill2.cooldownMs) / 1000, '#2ec4b6');
    setSlot(
      2, s.ultReady, s.ultCooldownRatio,
      s.dualBlades ? t('hud.r_dual') : t('hud.r_single'),
      (s.ultCooldownRatio * BALANCE.ultimate.cooldownMs) / 1000,
      s.dualBlades ? '#90e0ef' : '#ff4d6d',
    );
    const potEl = this.skEls[3];
    potEl.lbl.textContent = t('hud.pot', { n: s.potions });
    potEl.lbl.style.color = s.potionReady ? '#86efac' : '#94a3b8';
    potEl.fill.style.width = `${Math.round((1 - s.potionCooldownRatio) * 100)}%`;
    potEl.fill.style.background = s.potionReady ? '#22c55e' : '#475569';
  }

  drawBossHud(boss: BossStatsPayload): void { this.bossHud.drawBossHud(boss); }
  showFloorCleared(floor: number): void { this.bossHud.showFloorCleared(floor); }

  destroy(): void {
    this.hudEl.remove();
    this.zoneEl.remove();
    this.bossHud.destroy();
  }
}
