import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { EventBus, type PlayerStatsPayload } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { MobileInput } from '../core/MobileInput';
import { PerformanceManager } from '../performance/PerformanceManager';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class SaoOverlays {
  private readonly pauseEl: HTMLDivElement;
  private readonly overEl: HTMLDivElement;
  private pauseVisible = false;
  private sidePanel: 'none' | 'status' | 'settings' = 'none';
  private gameOverVisible = false;
  private lastOver = { floor: 1, zone: 'FIELD', totalKills: 0, lostSummary: '' };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onResumeClick: () => void,
    private readonly onInventoryClick: () => void,
    private readonly onSaveTitleClick: () => void,
    private readonly onRespawnTownClick: () => void,
  ) {
    const layer = getUiLayer();
    this.pauseEl = document.createElement('div');
    this.pauseEl.className = 'as-backdrop';
    this.pauseEl.style.display = 'none';
    this.overEl = document.createElement('div');
    this.overEl.className = 'as-backdrop';
    this.overEl.style.display = 'none';
    layer.append(this.pauseEl, this.overEl);
  }

  get isGameOver(): boolean { return this.gameOverVisible; }
  get isPaused(): boolean { return this.pauseVisible; }

  refreshLang(): void {
    if (this.pauseVisible) this.renderPause();
    if (this.gameOverVisible) this.renderGameOver();
  }

  showPause(): void {
    if (this.gameOverVisible) return;
    this.pauseVisible = true;
    this.sidePanel = 'none';
    this.pauseEl.style.display = 'flex';
    this.renderPause();
  }

  hidePause(): void {
    this.pauseVisible = false;
    this.sidePanel = 'none';
    this.pauseEl.style.display = 'none';
  }

  showGameOver(floor: number, zone: string, totalKills: number, lostSummary: string): void {
    this.hidePause();
    this.gameOverVisible = true;
    this.lastOver = { floor, zone, totalKills, lostSummary };
    this.overEl.style.display = 'flex';
    this.renderGameOver();
  }

  hideGameOver(): void {
    this.gameOverVisible = false;
    this.overEl.style.display = 'none';
  }

  private renderSide(): string {
    if (this.sidePanel === 'status') {
      const s: PlayerStatsPayload | undefined = EventBus.getLastPlayerStats();
      const body = !s
        ? '—'
        : `
          <div><b>${escHtml(s.playerName)}</b> • T${s.floor} (${escHtml(t(`zone.${s.zone}`))})</div>
          <div><b>HP:</b> ${s.hp} / ${s.maxHp}</div>
          <div><b>${escHtml(t('hud.atk'))}:</b> ${s.atk} &nbsp;•&nbsp; <b>${escHtml(t('hud.crit'))}:</b> ${Math.round(s.critChance * 100)}%</div>
          <div><b>GUARD:</b> ${s.maxGuard} &nbsp;•&nbsp; <b>CDR:</b> ${Math.round(s.cdr * 100)}%</div>
          <div><b>KILLS:</b> ${s.totalKills}</div>`;
      return `<div class="as-modal as-side-card"><div class="as-modal-hdr" style="padding-bottom:8px;margin-bottom:10px"><div class="as-modal-title" style="font-size:15px">${escHtml(t('menu.status'))}</div></div><div style="font-size:13.5px;line-height:1.8">${body}</div></div>`;
    }
    if (this.sidePanel === 'settings') {
      const sfx = Math.round(AudioManager.sfxVolume * 100);
      const bgm = Math.round(AudioManager.bgmVolume * 100);
      const amb = Math.round(AudioManager.ambientVolume * 100);
      const isVi = I18n.getLang() === 'vi';
      const densMap: Record<string, string> = isVi
        ? { disabled: 'TẮT', low: 'THẤP', medium: 'VỪA', high: 'CAO' }
        : { disabled: 'OFF', low: 'LOW', medium: 'MED', high: 'HIGH' };
      const densLbl = densMap[AudioManager.ambientVfxEnabled ? AudioManager.particleDensity : 'disabled'] ?? 'MED';
      const tierMap: Record<string, string> = isVi
        ? { high: 'CAO', balanced: 'CÂN BẰNG', low: 'THẤP' }
        : { high: 'HIGH', balanced: 'BALANCED', low: 'LOW' };
      const qMode = PerformanceManager.getMode();
      const qTierLbl = tierMap[PerformanceManager.getTier()] ?? 'HIGH';
      const qLbl = qMode === 'auto'
        ? (isVi ? `TỰ ĐỘNG (${qTierLbl})` : `AUTO (${qTierLbl})`)
        : (tierMap[qMode] ?? qTierLbl);
      const fsState = this.scene.scale.isFullscreen ? t('settings.on') : t('settings.off');
      const touchState = MobileInput.enabled ? t('settings.on') : t('settings.off');
      return `
        <div class="as-modal as-side-card">
          <div class="as-modal-hdr" style="padding-bottom:8px;margin-bottom:10px"><div class="as-modal-title" style="font-size:15px">${escHtml(t('settings.title'))}</div></div>
          <div class="as-set-row"><button class="as-btn" data-act="sfx-">-</button><span>${escHtml(t('settings.sfx', { pct: sfx }))}</span><button class="as-btn" data-act="sfx+">+</button></div>
          <div class="as-set-row"><button class="as-btn green" data-act="bgm-">-</button><span>${escHtml(t('settings.bgm', { pct: bgm }))}</span><button class="as-btn green" data-act="bgm+">+</button></div>
          <div class="as-set-row"><button class="as-btn purple" data-act="amb-">-</button><span>${isVi ? `MÔI TRƯỜNG: ${amb}%` : `AMBIENT: ${amb}%`}</span><button class="as-btn purple" data-act="amb+">+</button></div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
            <button class="as-btn gold" data-act="perf-quality">${isVi ? `CHẤT LƯỢNG: ${qLbl}` : `QUALITY: ${qLbl}`}</button>
            <button class="as-btn green" data-act="vfx-density">${isVi ? `HẠT MÔI TRƯỜNG: ${densLbl}` : `AMBIENT VFX: ${densLbl}`}</button>
            <button class="as-btn" data-act="touch">${escHtml(t('settings.touch', { state: touchState }))}</button>
            <button class="as-btn gold" data-act="fs">${escHtml(t('settings.fs', { state: fsState }))}</button>
            <button class="as-btn purple" data-act="lang">${escHtml(t('settings.lang'))}</button>
          </div>
        </div>`;
    }
    return '';
  }

  private renderPause(): void {
    this.pauseEl.innerHTML = `
      <div class="as-pause-wrap">
        <div class="as-modal">
          <div class="as-modal-hdr" style="padding-bottom:10px;margin-bottom:12px;justify-content:center"><div class="as-modal-title">${escHtml(t('menu.title'))}</div></div>
          <div class="as-pause-col">
            <button class="as-btn" data-act="resume">${escHtml(t('menu.resume'))}</button>
            <button class="as-btn green" data-act="inv">${escHtml(t('menu.inventory'))}</button>
            <button class="as-btn ${this.sidePanel === 'status' ? 'active' : ''}" data-act="status">${escHtml(t('menu.status'))}</button>
            <button class="as-btn ${this.sidePanel === 'settings' ? 'active' : ''}" data-act="settings">${escHtml(t('menu.settings'))}</button>
            <button class="as-btn gold" data-act="title">${escHtml(t('menu.save_title'))}</button>
          </div>
        </div>
        ${this.renderSide()}
      </div>`;

    bindClick(this.pauseEl.querySelector('[data-act="resume"]'), () => this.onResumeClick());
    bindClick(this.pauseEl.querySelector('[data-act="inv"]'), () => this.onInventoryClick());
    bindClick(this.pauseEl.querySelector('[data-act="status"]'), () => { this.sidePanel = this.sidePanel === 'status' ? 'none' : 'status'; this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="settings"]'), () => { this.sidePanel = this.sidePanel === 'settings' ? 'none' : 'settings'; this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="title"]'), () => this.onSaveTitleClick());
    bindClick(this.pauseEl.querySelector('[data-act="sfx-"]'), () => { AudioManager.setSfxVolume(AudioManager.sfxVolume - 0.1); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="sfx+"]'), () => { AudioManager.setSfxVolume(AudioManager.sfxVolume + 0.1); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="bgm-"]'), () => { AudioManager.setBgmVolume(AudioManager.bgmVolume - 0.1); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="bgm+"]'), () => { AudioManager.setBgmVolume(AudioManager.bgmVolume + 0.1); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="amb-"]'), () => { AudioManager.setAmbientVolume(AudioManager.ambientVolume - 0.1); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="amb+"]'), () => { AudioManager.setAmbientVolume(AudioManager.ambientVolume + 0.1); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="perf-quality"]'), () => { PerformanceManager.cycleMode(); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="vfx-density"]'), () => { AudioManager.cycleParticleDensity(); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="touch"]'), () => { MobileInput.toggle(); this.renderPause(); });
    bindClick(this.pauseEl.querySelector('[data-act="fs"]'), () => {
      this.scene.scale.toggleFullscreen();
      window.setTimeout(() => { if (this.pauseVisible) this.renderPause(); }, 150);
    });
    bindClick(this.pauseEl.querySelector('[data-act="lang"]'), () => { I18n.toggleLang(); this.renderPause(); });
  }

  private renderGameOver(): void {
    const o = this.lastOver;
    this.overEl.innerHTML = `
      <div class="as-modal red" style="width:440px;text-align:center;padding:26px">
        <div style="font-size:28px;font-weight:900;color:#ff4d6d;margin-bottom:12px">${escHtml(t('gameover.title'))}</div>
        <div style="font-size:14.5px;line-height:1.7;margin-bottom:20px;color:#e2e8f0">
          T${o.floor} (${escHtml(t(`zone.${o.zone}`))}) &nbsp;•&nbsp; KILLS: ${o.totalKills}<br>
          ${escHtml(o.lostSummary || t('gameover.safe'))}
        </div>
        <button class="as-btn" data-act="respawn" style="padding:10px 26px;font-size:15px">${escHtml(t('gameover.respawn'))}</button>
      </div>`;
    bindClick(this.overEl.querySelector('[data-act="respawn"]'), () => { this.hideGameOver(); this.onRespawnTownClick(); });
  }

  destroy(): void {
    this.pauseEl.remove();
    this.overEl.remove();
  }
}
