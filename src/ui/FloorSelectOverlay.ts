import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import {
  ALL_BIOME_IDS,
  ALL_TIMES,
  ALL_WEATHERS,
  BIOME_CONFIGS,
  TIME_CONFIGS,
  WEATHER_CONFIGS,
  type BiomeId,
  type EnvironmentState,
  type TimeOfDay,
  type WeatherType,
} from '../config/environmentConfig';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class FloorSelectOverlay {
  private readonly root: HTMLDivElement;
  private open = false;
  private chosenBiome: BiomeId | 'random' = 'random';
  private chosenTime: TimeOfDay | 'random' = 'random';
  private chosenWeather: WeatherType | 'random' = 'random';

  constructor(_scene: Phaser.Scene, private readonly onClose: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'as-backdrop';
    this.root.style.display = 'none';
    getUiLayer().appendChild(this.root);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.style.display = 'flex'; this.render(); }
  hide(): void { this.open = false; this.root.style.display = 'none'; }
  refreshIfOpen(): void { if (this.open) this.render(); }

  private buildEnvOverride(): Partial<EnvironmentState> | undefined {
    const out: Partial<EnvironmentState> = {};
    if (this.chosenBiome !== 'random') out.biomeId = this.chosenBiome;
    if (this.chosenTime !== 'random') out.timeOfDay = this.chosenTime;
    if (this.chosenWeather !== 'random') out.weather = this.chosenWeather;
    return Object.keys(out).length > 0 ? out : undefined;
  }

  private render(): void {
    const isVi = I18n.getLang() === 'vi';
    const maxF = Math.max(1, InventorySystem.maxUnlockedFloor);
    const startF = Math.max(1, maxF - 4);
    const floors: number[] = [];
    for (let f = startF; f <= maxF; f += 1) floors.push(f);

    const biomePills = [
      `<button class="as-pill-btn${this.chosenBiome === 'random' ? ' active' : ''}" data-biome="random">${isVi ? 'Ngẫu Nhiên' : 'Random'}</button>`,
      ...ALL_BIOME_IDS.map((id) => {
        const b = BIOME_CONFIGS[id];
        return `<button class="as-pill-btn${this.chosenBiome === id ? ' active' : ''}" data-biome="${id}" style="border-color:${this.chosenBiome === id ? b.color : '#62508a'}">${escHtml(isVi ? b.nameVi : b.nameEn)}</button>`;
      }),
    ].join('');

    const timePills = [
      `<button class="as-pill-btn${this.chosenTime === 'random' ? ' active' : ''}" data-time="random">${isVi ? 'Ngẫu Nhiên' : 'Random'}</button>`,
      ...ALL_TIMES.map((id) => {
        const c = TIME_CONFIGS[id];
        return `<button class="as-pill-btn${this.chosenTime === id ? ' active' : ''}" data-time="${id}" style="border-color:${this.chosenTime === id ? c.color : '#62508a'}">${escHtml(isVi ? c.nameVi : c.nameEn)}</button>`;
      }),
    ].join('');

    const weatherPills = [
      `<button class="as-pill-btn${this.chosenWeather === 'random' ? ' active' : ''}" data-weather="random">${isVi ? 'Ngẫu Nhiên' : 'Random'}</button>`,
      ...ALL_WEATHERS.map((id) => {
        const c = WEATHER_CONFIGS[id];
        return `<button class="as-pill-btn${this.chosenWeather === id ? ' active' : ''}" data-weather="${id}" style="border-color:${this.chosenWeather === id ? c.color : '#62508a'}">${escHtml(isVi ? c.nameVi : c.nameEn)}</button>`;
      }),
    ].join('');

    const rows = floors.map((floor) => {
      const defB = BIOME_CONFIGS[ALL_BIOME_IDS[(floor - 1) % ALL_BIOME_IDS.length]];
      const biomeLabel = this.chosenBiome === 'random'
        ? (isVi ? `Ngẫu Nhiên (${defB.nameVi})` : `Random (${defB.nameEn})`)
        : (isVi ? BIOME_CONFIGS[this.chosenBiome].nameVi : BIOME_CONFIGS[this.chosenBiome].nameEn);
      const boss = floor % 2 === 1 ? ENEMY_BALANCE.bossFloor1.name : ENEMY_BALANCE.bossFloor2.name;
      const cls = floor % 2 === 1 ? 'as-btn' : 'as-btn gold';
      return `<button class="${cls}" style="width:100%;justify-content:flex-start" data-floor="${floor}"><img class="as-inline-px" src="assets/icons/raven/portal.png" alt="" />TẦNG ${floor} • ${escHtml(biomeLabel)} • Boss: ${escHtml(boss)}</button>`;
    }).join('');

    this.root.innerHTML = `
      <div class="as-modal" style="width:700px;max-width:94vw">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(isVi ? 'THÁP HẦM NGỤC (100 TẦNG)' : '100-FLOOR DUNGEON SPIRE')}</div>
          <button class="as-close-x" data-act="close" title="${escHtml(t('inv.close'))}"></button>
        </div>
        <div class="as-card" style="margin-bottom:10px">
          <div class="as-sub" style="color:#fde68a;margin-bottom:5px">${isVi ? 'ĐỊA ĐIỂM (MÔI TRƯỜNG)' : 'LOCATION BIOME'}</div>
          <div class="as-filter-pills" style="margin-bottom:9px">${biomePills}</div>
          <div class="as-sub" style="color:#fde047;margin-bottom:5px">${isVi ? 'THỜI GIAN TRONG NGÀY' : 'TIME OF DAY'}</div>
          <div class="as-filter-pills" style="margin-bottom:9px">${timePills}</div>
          <div class="as-sub" style="color:#bbf7d0;margin-bottom:5px">${isVi ? 'THỜI TIẾT ĐỘNG' : 'DYNAMIC WEATHER'}</div>
          <div class="as-filter-pills">${weatherPills}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">${rows}</div>
      </div>`;

    bindClick(this.root.querySelector('[data-act="close"]'), () => this.onClose());
    this.root.querySelectorAll<HTMLElement>('[data-biome]').forEach((el) => {
      bindClick(el, () => { this.chosenBiome = el.dataset.biome as BiomeId | 'random'; this.render(); });
    });
    this.root.querySelectorAll<HTMLElement>('[data-time]').forEach((el) => {
      bindClick(el, () => { this.chosenTime = el.dataset.time as TimeOfDay | 'random'; this.render(); });
    });
    this.root.querySelectorAll<HTMLElement>('[data-weather]').forEach((el) => {
      bindClick(el, () => { this.chosenWeather = el.dataset.weather as WeatherType | 'random'; this.render(); });
    });
    this.root.querySelectorAll<HTMLElement>('[data-floor]').forEach((el) => {
      bindClick(el, () => {
        const floor = Number(el.dataset.floor) || 1;
        AudioManager.playPortalEnter();
        this.onClose();
        EventBus.emit('world:travel', {
          zone: 'FIELD',
          floor,
          spawnKey: 'south',
          layer: 'dungeon',
          envOverride: this.buildEnvOverride(),
        });
      });
    });
  }

  destroy(): void { this.root.remove(); }
}
