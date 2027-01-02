import {
  AdaptiveQualityController,
  estimateInitialQualityTier,
  normalizeQualityMode,
  type QualityMode,
  type QualityProfile,
  type QualityTier,
} from './PerformanceModel';

const QUALITY_MODE_KEY = 'aether_spire_quality_mode_v1';

interface PerfWindow extends Window {
  __ASE_PERF__?: {
    mode: QualityMode;
    tier: QualityTier;
    avgFrameMs: number;
    avgFps: number;
    tabHidden: boolean;
  };
}

function readPersistedMode(): QualityMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    return normalizeQualityMode(window.localStorage.getItem(QUALITY_MODE_KEY));
  } catch {
    return 'auto';
  }
}

function writePersistedMode(mode: QualityMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUALITY_MODE_KEY, mode);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function readDeviceHints() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { hardwareConcurrency: 4, deviceMemory: 4, devicePixelRatio: 1, isTouch: false, viewportWidth: 1280, viewportHeight: 720 };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const isTouch = Boolean(window.matchMedia?.('(pointer: coarse)').matches || nav.maxTouchPoints > 0);
  return {
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    devicePixelRatio: window.devicePixelRatio || 1,
    isTouch,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
  };
}

class PerformanceService {
  private readonly controller: AdaptiveQualityController;
  private readonly changeListeners = new Set<(profile: QualityProfile) => void>();
  private readonly visListeners = new Set<(hidden: boolean) => void>();
  private tabHidden = false;
  private debugEnabled = false;
  private frameCounter = 0;

  constructor() {
    const initialTier = estimateInitialQualityTier(readDeviceHints());
    const initialMode = readPersistedMode();
    this.controller = new AdaptiveQualityController(initialTier, initialMode);
    if (typeof window !== 'undefined') {
      this.debugEnabled = window.location.search.includes('perf=1');
      if (typeof document !== 'undefined') {
        this.tabHidden = document.hidden;
        document.addEventListener('visibilitychange', () => {
          const next = document.hidden;
          if (next === this.tabHidden) return;
          this.tabHidden = next;
          if (!next) this.controller.resetWindow();
          for (const cb of this.visListeners) cb(next);
          this.syncDebugSnapshot();
        });
      }
      this.syncDebugSnapshot();
    }
  }

  getMode(): QualityMode { return this.controller.getMode(); }
  getTier(): QualityTier { return this.controller.getTier(); }
  getProfile(): QualityProfile { return this.controller.getProfile(); }
  getAverageFps(): number { return this.controller.getAverageFps(); }
  getAverageFrameMs(): number { return this.controller.getAverageFrameMs(); }
  isTabHidden(): boolean { return this.tabHidden; }

  setMode(mode: QualityMode): void {
    const changed = this.controller.setMode(mode);
    writePersistedMode(mode);
    if (changed) {
      const profile = this.controller.getProfile();
      for (const cb of this.changeListeners) cb(profile);
    }
    this.syncDebugSnapshot();
  }

  cycleMode(): QualityMode {
    const order: readonly QualityMode[] = ['auto', 'high', 'balanced', 'low'];
    const idx = order.indexOf(this.controller.getMode());
    const next = order[(idx + 1) % order.length];
    this.setMode(next);
    return next;
  }

  recordFrame(deltaMs: number): void {
    if (this.tabHidden) return;
    this.frameCounter += 1;
    const changed = this.controller.recordFrame(deltaMs);
    if (changed) {
      const profile = this.controller.getProfile();
      for (const cb of this.changeListeners) cb(profile);
    }
    if (this.debugEnabled && this.frameCounter % 15 === 0) {
      this.syncDebugSnapshot();
    }
  }

  onChange(cb: (profile: QualityProfile) => void): () => void {
    this.changeListeners.add(cb);
    return () => { this.changeListeners.delete(cb); };
  }

  onVisibilityChange(cb: (hidden: boolean) => void): () => void {
    this.visListeners.add(cb);
    return () => { this.visListeners.delete(cb); };
  }

  private syncDebugSnapshot(): void {
    if (!this.debugEnabled || typeof window === 'undefined') return;
    (window as PerfWindow).__ASE_PERF__ = {
      mode: this.controller.getMode(),
      tier: this.controller.getTier(),
      avgFrameMs: Number(this.controller.getAverageFrameMs().toFixed(2)),
      avgFps: this.controller.getAverageFps(),
      tabHidden: this.tabHidden,
    };
  }
}

export const PerformanceManager = new PerformanceService();
