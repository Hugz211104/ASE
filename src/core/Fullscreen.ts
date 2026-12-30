import { I18n } from './I18n';

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type IosNavigator = Navigator & {
  standalone?: boolean;
};

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    Boolean((window.navigator as IosNavigator).standalone) ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches
  );
}

export function canUseNativeFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as FullscreenEl;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

export function isFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  if (isStandalonePwa()) return true;
  const d = document as FullscreenDoc;
  return Boolean(d.fullscreenElement || d.webkitFullscreenElement);
}

function showIosFullscreenGuide(): void {
  const existing = document.getElementById('as-ios-fs-guide');
  if (existing) {
    existing.remove();
    return;
  }
  const isVi = I18n.getLang() === 'vi';
  const wrap = document.createElement('div');
  wrap.id = 'as-ios-fs-guide';
  wrap.className = 'as-backdrop';
  wrap.style.zIndex = '90';
  wrap.innerHTML = `
    <div class="as-modal" style="max-width:440px;width:90vw;text-align:left">
      <div class="as-modal-hdr">
        <div class="as-modal-title">${isVi ? 'FULL MÀN HÌNH TRÊN IPHONE' : 'IPHONE FULLSCREEN GUIDE'}</div>
        <button class="as-close-x" data-close="1" type="button"></button>
      </div>
      <div style="font-size:12.5px;line-height:1.55;color:#f3e8ff;display:flex;flex-direction:column;gap:8px;padding:4px 2px">
        <div>${isVi
          ? 'Safari trên iPhone khóa nút toàn màn hình web, nhưng bạn có thể chơi <b>100% full tràn viền như app thật</b> bằng 1 trong 2 cách:'
          : 'iOS Safari blocks web Fullscreen API, but you can play <b>100% edge-to-edge fullscreen</b> in 2 ways:'}</div>
        <div style="background:#1c1332;border:2px solid #f4b41b;padding:7px 9px">
          <b style="color:#fde047">${isVi ? '★ Cách 1 (Đẹp nhất — mất hẳn thanh Safari):' : '★ Option 1 (Best — hides Safari bars completely):'}</b><br/>
          ${isVi
            ? '1. Bấm nút <b>Chia sẻ (↑)</b> ở thanh dưới Safari.<br/>2. Chọn <b>"Thêm vào MH chính"</b> (Add to Home Screen).<br/>3. Mở icon <b>Aether Spire</b> ngoài màn hình chính!'
            : '1. Tap the <b>Share (↑)</b> button in Safari.<br/>2. Tap <b>"Add to Home Screen"</b>.<br/>3. Launch <b>Aether Spire</b> from your Home Screen!'}
        </div>
        <div style="background:#18112b;border:2px solid #6b5694;padding:7px 9px">
          <b style="color:#7dd3fc">${isVi ? 'Cách 2 (Nhanh ngay trong Safari):' : 'Option 2 (Quick inside Safari):'}</b><br/>
          ${isVi
            ? 'Bấm biểu tượng <b>aA / thanh địa chỉ</b> → chọn <b>"Ẩn thanh công cụ"</b> (Hide Toolbar).'
            : 'Tap <b>aA / address bar menu</b> → choose <b>"Hide Toolbar"</b>.'}
        </div>
        <button class="as-btn gold" data-close="1" type="button" style="align-self:center;margin-top:4px">${isVi ? 'ĐÃ HIỂU' : 'GOT IT'}</button>
      </div>
    </div>`;

  const close = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    wrap.remove();
  };
  wrap.querySelectorAll('[data-close="1"]').forEach((el) => {
    el.addEventListener('pointerdown', close);
    el.addEventListener('click', close);
  });
  document.body.appendChild(wrap);
}

export async function toggleFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (isStandalonePwa()) return true;

  const d = document as FullscreenDoc;
  const el = document.documentElement as FullscreenEl;

  // iPhone Safari does not expose requestFullscreen on documentElement -> show quick native guide
  if (!canUseNativeFullscreen() || (isIosDevice() && !d.fullscreenEnabled)) {
    showIosFullscreenGuide();
    return false;
  }

  try {
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      if (d.exitFullscreen) await d.exitFullscreen();
      else if (d.webkitExitFullscreen) await d.webkitExitFullscreen();
      return false;
    }
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
    else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    else {
      showIosFullscreenGuide();
      return false;
    }
    const orient = screen?.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
    if (orient?.lock && window.matchMedia?.('(pointer: coarse)').matches) {
      await orient.lock('landscape').catch(() => {});
    }
    return true;
  } catch {
    if (isIosDevice()) showIosFullscreenGuide();
    return isFullscreen();
  }
}

export function onFullscreenChange(cb: (active: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const handler = () => cb(isFullscreen());
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
  };
}

/**
 * Installs strict iOS Safari anti-zoom & anti-overscroll guards so rapid tapping
 * or multi-touch (joystick + attack) NEVER zooms the page on iPhone!
 */
export function installMobileViewportGuards(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // 1. Block Safari WebKit pinch/scale gesture events completely
  const preventGesture = (e: Event) => e.preventDefault();
  document.addEventListener('gesturestart', preventGesture, { passive: false });
  document.addEventListener('gesturechange', preventGesture, { passive: false });
  document.addEventListener('gestureend', preventGesture, { passive: false });

  // 2. Block double-tap zoom on rapid taps outside scrollable modal content
  let lastTouchEnd = 0;
  document.addEventListener(
    'touchend',
    (e: TouchEvent) => {
      const now = Date.now();
      const target = e.target as HTMLElement | null;
      const inModal = Boolean(target?.closest('.as-modal'));
      if (now - lastTouchEnd <= 320 && !inModal) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    },
    { passive: false },
  );

  // 3. Block 2-finger pinch-move zoom while keeping independent multi-touch controls responsive
  document.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    },
    { passive: false },
  );

  // 4. Block native dblclick zoom & keep viewport pinned cleanly on iOS bar show/hide
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  const syncViewport = () => {
    window.scrollTo(0, 0);
  };
  window.visualViewport?.addEventListener('resize', syncViewport);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(syncViewport, 120);
  });
}
