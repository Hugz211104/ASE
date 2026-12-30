import { AudioManager } from '../audio/AudioManager';

export function getUiLayer(): HTMLElement {
  let el = document.getElementById('ui-layer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ui-layer';
    document.body.appendChild(el);
  }
  return el;
}

export function escHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function bindClick(el: HTMLElement | null, fn: () => void): void {
  if (!el) return;
  el.setAttribute('tabindex', '-1');
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    el.blur();
    AudioManager.unlock();
    AudioManager.playUiClick();
    fn();
  });
}
