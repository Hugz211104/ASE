import Phaser from 'phaser';
import { I18n } from '../core/I18n';
import { MobileInput } from '../core/MobileInput';
import {
  KEYBOARD_GROUPS,
  TUTORIAL_STEPS,
  clampTutorialStep,
  markTutorialSeen,
  type GuideTab,
} from './TutorialGuideModel';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class TutorialGuideOverlay {
  private readonly backdrop: HTMLDivElement;
  private open = false;
  private tab: GuideTab = 'tutorial';
  private stepIdx = 0;

  constructor(
    _scene: Phaser.Scene,
    private readonly onRequestClose: () => void,
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'as-backdrop';
    this.backdrop.style.display = 'none';
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) {
        markTutorialSeen();
        this.onRequestClose();
      }
    });
    getUiLayer().appendChild(this.backdrop);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(tab?: GuideTab, stepIndex?: number): void {
    if (tab) this.tab = tab;
    if (stepIndex !== undefined) this.stepIdx = clampTutorialStep(stepIndex);
    this.open = true;
    this.backdrop.style.display = 'flex';
    this.render();
  }

  hide(): void {
    this.open = false;
    this.backdrop.style.display = 'none';
  }

  refreshIfOpen(): void {
    if (this.open) this.render();
  }

  private render(): void {
    const isVi = I18n.getLang() === 'vi';
    const title = isVi ? 'HƯỚNG DẪN & BẢNG PHÍM' : 'GUIDE & KEYBOARD';
    const bodyHtml = this.tab === 'tutorial' ? this.renderTutorialTab(isVi) : this.renderKeyboardTab(isVi);

    this.backdrop.innerHTML = `
      <div class="as-modal gold as-guide-modal" role="dialog" aria-label="${escHtml(title)}">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(title)}</div>
          <div class="as-tabs">
            <button class="as-btn ${this.tab === 'tutorial' ? 'active' : ''}" data-tab="tutorial">
              📖 ${isVi ? 'HƯỚNG DẪN TÂN THỦ' : 'TUTORIAL'}
            </button>
            <button class="as-btn ${this.tab === 'keyboard' ? 'active' : ''}" data-tab="keyboard">
              ⌨ ${isVi ? 'BẢNG PHÍM TẮT' : 'KEYBOARD'}
            </button>
          </div>
          <button class="as-close-x" data-act="close" title="ESC" aria-label="Close"></button>
        </div>
        ${bodyHtml}
      </div>
    `;

    this.backdrop.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => {
      bindClick(el, () => {
        const nextTab = el.dataset.tab === 'keyboard' ? 'keyboard' : 'tutorial';
        if (nextTab !== this.tab) {
          this.tab = nextTab;
          this.render();
        }
      });
    });

    bindClick(this.backdrop.querySelector('[data-act="close"]'), () => {
      markTutorialSeen();
      this.onRequestClose();
    });
    bindClick(this.backdrop.querySelector('[data-act="prev"]'), () => {
      this.stepIdx = clampTutorialStep(this.stepIdx - 1);
      this.render();
    });
    bindClick(this.backdrop.querySelector('[data-act="next"]'), () => {
      this.stepIdx = clampTutorialStep(this.stepIdx + 1);
      this.render();
    });
    bindClick(this.backdrop.querySelector('[data-act="finish"]'), () => {
      markTutorialSeen();
      this.onRequestClose();
    });
    bindClick(this.backdrop.querySelector('[data-act="goto-kbd"]'), () => {
      this.tab = 'keyboard';
      this.render();
    });

    this.backdrop.querySelectorAll<HTMLElement>('[data-step]').forEach((dot) => {
      bindClick(dot, () => {
        const parsed = Number(dot.dataset.step);
        if (!Number.isNaN(parsed)) {
          this.stepIdx = clampTutorialStep(parsed);
          this.render();
        }
      });
    });
  }

  private renderTutorialTab(isVi: boolean): string {
    const step = TUTORIAL_STEPS[this.stepIdx];
    const isFirst = this.stepIdx === 0;
    const isLast = this.stepIdx === TUTORIAL_STEPS.length - 1;
    const bullets = isVi ? step.bulletsVi : step.bulletsEn;

    const dotsHtml = TUTORIAL_STEPS.map(
      (s, i) => `
        <button
          class="as-tut-dot${i === this.stepIdx ? ' active' : i < this.stepIdx ? ' done' : ''}"
          data-step="${i}"
          title="${escHtml(isVi ? s.titleVi : s.titleEn)}"
        >${i + 1}</button>
      `,
    ).join('');

    return `
      <div class="as-tut-shell">
        <div class="as-tut-card">
          <div class="as-tut-head">
            <div class="as-tut-icon">${step.icon}</div>
            <div>
              <div class="as-tut-badge">${escHtml(isVi ? step.badgeVi : step.badgeEn)}</div>
              <div class="as-tut-title">${escHtml(isVi ? step.titleVi : step.titleEn)}</div>
            </div>
          </div>
          <p class="as-tut-summary">${escHtml(isVi ? step.summaryVi : step.summaryEn)}</p>
          <ul class="as-tut-list">
            ${bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}
          </ul>
          <div class="as-tut-tip">✦ ${escHtml(isVi ? step.tipVi : step.tipEn)}</div>
        </div>
        <div class="as-tut-footer">
          <div class="as-tut-dots">${dotsHtml}</div>
          <div class="as-tut-actions">
            <button class="as-btn" data-act="goto-kbd">⌨ ${isVi ? 'XEM BẢNG PHÍM' : 'KEYBINDS'}</button>
            <button class="as-btn${isFirst ? ' disabled' : ''}" data-act="prev" ${isFirst ? 'disabled' : ''}>
              ◀ ${isVi ? 'TRƯỚC' : 'PREV'}
            </button>
            ${
              isLast
                ? `<button class="as-btn gold" data-act="finish">★ ${isVi ? 'BẮT ĐẦU PHIÊU LƯU' : 'START ADVENTURE'}</button>`
                : `<button class="as-btn gold" data-act="next">${isVi ? 'TIẾP THEO' : 'NEXT'} ▶</button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderKeyboardTab(isVi: boolean): string {
    const colsHtml = KEYBOARD_GROUPS.map(
      (grp) => `
        <div class="as-kbd-group" style="border-top-color:${grp.accent}">
          <div class="as-kbd-group-title" style="color:${grp.accent}">
            ${escHtml(isVi ? grp.titleVi : grp.titleEn)}
          </div>
          <div class="as-kbd-rows">
            ${grp.rows
              .map(
                (r) => `
                  <div class="as-kbd-row">
                    <div class="as-kbd-keys">
                      ${r.keys.map((k) => `<kbd class="as-keycap">${escHtml(k)}</kbd>`).join('<span class="as-kbd-sep">/</span>')}
                    </div>
                    <div class="as-kbd-desc">
                      <div class="as-kbd-act">${escHtml(isVi ? r.actionVi : r.actionEn)}</div>
                      ${
                        (isVi ? r.detailVi : r.detailEn)
                          ? `<div class="as-kbd-sub">${escHtml((isVi ? r.detailVi : r.detailEn) ?? '')}</div>`
                          : ''
                      }
                    </div>
                  </div>
                `,
              )
              .join('')}
          </div>
        </div>
      `,
    ).join('');

    const touchBanner = MobileInput.enabled
      ? `<div class="as-tut-tip">📱 ${
          isVi
            ? 'Đang dùng chế độ cảm ứng: dùng Joystick trái để di chuyển, cụm nút phải để đánh / đỡ đòn / tung chiêu.'
            : 'Touch mode active: use the left joystick to move and the right cluster to attack, deflect, and cast.'
        }</div>`
      : '';

    return `
      <div class="as-kbd-shell">
        ${touchBanner}
        <div class="as-kbd-grid">${colsHtml}</div>
        <div class="as-tut-footer">
          <div class="as-kbd-hint">
            ${isVi ? 'Nhấn [H] hoặc nút [?] góc trên trái để mở lại bất cứ lúc nào.' : 'Press [H] or click [?] at top-left to reopen anytime.'}
          </div>
          <button class="as-btn gold" data-act="finish">${isVi ? 'ĐÃ HIỂU [ESC]' : 'GOT IT [ESC]'}</button>
        </div>
      </div>
    `;
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
