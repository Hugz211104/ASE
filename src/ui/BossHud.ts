import type Phaser from 'phaser';
import { formatWeaknessHint } from '../config/elementConfig';
import type { BossStatsPayload } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { escHtml, getUiLayer } from './UiDom';

export class BossHud {
  private readonly barEl: HTMLDivElement;
  private readonly bannerEl: HTMLDivElement;
  private bannerTimer?: number;
  private lastBoss?: BossStatsPayload;

  constructor(_scene: Phaser.Scene) {
    const layer = getUiLayer();
    this.barEl = document.createElement('div');
    this.barEl.className = 'as-boss-hud';
    this.barEl.style.display = 'none';

    this.bannerEl = document.createElement('div');
    this.bannerEl.className = 'as-banner';
    this.bannerEl.style.display = 'none';

    layer.append(this.barEl, this.bannerEl);
  }

  refreshLang(): void {
    if (this.lastBoss) this.drawBossHud(this.lastBoss);
  }

  drawBossHud(boss: BossStatsPayload): void {
    this.lastBoss = boss;
    if (!boss.visible) {
      this.barEl.style.display = 'none';
      return;
    }
    this.barEl.style.display = 'block';
    this.barEl.className = `as-boss-hud${boss.phase2 ? ' phase2' : ''}`;

    const hpPct = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));
    const layerTag = hpPct > 0.5 ? 'x2' : 'x1';
    const layerCol = hpPct > 0.5 ? '#2ec4b6' : '#ff4d6d';
    const bgBar = hpPct > 0.5 ? '#f4c542' : '#1f2937';
    const fgBar = hpPct > 0.5 ? '#2ec4b6' : hpPct <= 0.25 ? '#ef4444' : '#f4c542';
    const fgWidth = Math.round((hpPct > 0.5 ? (hpPct - 0.5) * 2 : hpPct * 2) * 100);
    const suffix = boss.phase2 ? ` ${t('boss.phase2')}` : '';
    const weakTxt = boss.monsterTag ? formatWeaknessHint(boss.monsterTag, I18n.getLang()) : '';

    this.barEl.innerHTML = `
      <div class="as-boss-head">
        <span style="display:inline-flex;align-items:center;gap:6px;color:${boss.phase2 ? '#fda4af' : '#fef08a'}">
          <img class="as-inline-px" src="assets/icons/raven/boss_skull.png" alt="" />
          ${escHtml(boss.name)}${escHtml(suffix)}
        </span>
        <span style="display:inline-flex;align-items:center;gap:8px">
          ${weakTxt ? `<span style="font-size:10.5px;color:#7dd3fc;font-weight:700">${escHtml(weakTxt)}</span>` : ''}
          <span style="color:${layerCol}">${layerTag}</span>
        </span>
      </div>
      <div class="as-bar-track" style="background:${bgBar};height:14px">
        <div class="as-bar-fill" style="width:${fgWidth}%;background:${fgBar}"></div>
      </div>`;
  }

  showFloorCleared(floor: number): void {
    if (this.bannerTimer) window.clearTimeout(this.bannerTimer);
    this.bannerEl.innerHTML = `<h2>${escHtml(t('boss.congrats'))}</h2><p>${escHtml(t('boss.cleared', { floor }))}</p>`;
    this.bannerEl.style.display = 'block';
    this.bannerTimer = window.setTimeout(() => {
      this.bannerEl.style.display = 'none';
    }, 3200);
  }

  destroy(): void {
    if (this.bannerTimer) window.clearTimeout(this.bannerTimer);
    this.barEl.remove();
    this.bannerEl.remove();
  }
}
