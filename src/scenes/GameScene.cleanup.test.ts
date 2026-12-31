import { beforeEach, describe, expect, it, vi } from 'vitest';

const eventBusMock = vi.hoisted(() => ({
  on: vi.fn(),
  off: vi.fn(),
  emit: vi.fn(),
}));

const saveMock = vi.hoisted(() => ({
  saveSnapshot: vi.fn(),
}));

const bgmMock = vi.hoisted(() => ({
  stop: vi.fn(),
}));

vi.mock('phaser', () => ({
  default: {
    Scene: class {
      scene = {
        isPaused: vi.fn(() => false),
        resume: vi.fn(),
        stop: vi.fn(),
        start: vi.fn(),
      };
      physics: { world: { resume: ReturnType<typeof vi.fn> } | null } | undefined = {
        world: { resume: vi.fn() },
      };
      events = { once: vi.fn() };
      constructor(_key?: string) {}
    },
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Math: { Between: () => 1 },
  },
}));

vi.mock('../audio/AudioManager', () => ({ AudioManager: {} }));
vi.mock('../audio/AmbientAudioController', () => ({ AmbientAudioController: class { stopAll = vi.fn(); destroy = vi.fn(); } }));
vi.mock('../audio/BgmSynth', () => ({ BgmSynth: bgmMock }));
vi.mock('../combat/CombatSystem', () => ({ CombatSystem: class {} }));
vi.mock('../combat/TeleportChannel', () => ({ TeleportChannel: class {} }));
vi.mock('../combat/VfxEffects', () => ({ AmbientAtmosphere: class {} }));
vi.mock('../combat/VfxManager', () => ({ VfxManager: class {} }));
vi.mock('../core/EventBus', () => ({ EventBus: eventBusMock }));
vi.mock('../core/I18n', () => ({ t: (k: string) => k }));
vi.mock('../core/SaveSystem', () => ({ SaveSystem: saveMock, SAVE_VERSION: 2 }));
vi.mock('../entities/Player', () => ({ Player: class {} }));
vi.mock('../items/InventorySystem', () => ({
  InventorySystem: {
    toSnapshot: vi.fn(() => ({ version: 2 })),
  },
}));
vi.mock('../items/ItemGenerator', () => ({ rollEnemyDrops: vi.fn(), rollGearItem: vi.fn() }));
vi.mock('../items/LootDropManager', () => ({ LootDropManager: class {} }));
vi.mock('../world/AmbientVfxManager', () => ({ AmbientVfxManager: class { destroy = vi.fn(); clearAmbientActors = vi.fn(); clearWeatherOverlay = vi.fn(); } }));
vi.mock('../world/WeatherSystem', () => ({ WeatherSystem: class {} }));
vi.mock('../world/ZoneManager', () => ({ ZoneManager: class {} }));

import { SCENE_KEYS } from '../config/constants';
import { GameScene } from './GameScene';

interface TestableGameScene {
  physics: { world: { resume: ReturnType<typeof vi.fn> } | null } | undefined;
  scene: {
    isPaused: ReturnType<typeof vi.fn>;
    resume: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
  };
  weather: { destroy: ReturnType<typeof vi.fn> };
  atmosphere: { destroy: ReturnType<typeof vi.fn> };
  teleport: { destroy: ReturnType<typeof vi.fn> };
  loot: { destroy: ReturnType<typeof vi.fn> };
  zones: { destroy: ReturnType<typeof vi.fn> };
  vfx: { destroy: ReturnType<typeof vi.fn> };
  combat: { destroy: ReturnType<typeof vi.fn> };
  player: { destroy: ReturnType<typeof vi.fn> };
  cleanedUp: boolean;
  leavingToTitle: boolean;
  onSaveAndTitle: () => void;
  cleanup: () => void;
}

function makeScene(): TestableGameScene {
  const gs = new GameScene() as unknown as TestableGameScene;
  gs.weather = { destroy: vi.fn() };
  gs.atmosphere = { destroy: vi.fn() };
  gs.teleport = { destroy: vi.fn() };
  gs.loot = { destroy: vi.fn() };
  gs.zones = { destroy: vi.fn() };
  gs.vfx = { destroy: vi.fn() };
  gs.combat = { destroy: vi.fn() };
  gs.player = { destroy: vi.fn() };
  return gs;
}

describe('GameScene cleanup & Save-and-Title lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('cleans up safely even when Phaser has already nulled physics.world during SHUTDOWN', () => {
    const gs = makeScene();
    gs.physics = { world: null };

    expect(() => gs.cleanup()).not.toThrow();
    expect(eventBusMock.off).toHaveBeenCalledTimes(4);
    expect(bgmMock.stop).toHaveBeenCalledTimes(1);
    expect(gs.weather.destroy).toHaveBeenCalledTimes(1);
    expect(gs.atmosphere.destroy).toHaveBeenCalledTimes(1);
    expect(gs.teleport.destroy).toHaveBeenCalledTimes(1);
    expect(gs.loot.destroy).toHaveBeenCalledTimes(1);
    expect(gs.zones.destroy).toHaveBeenCalledTimes(1);
    expect(gs.vfx.destroy).toHaveBeenCalledTimes(1);
    expect(gs.combat.destroy).toHaveBeenCalledTimes(1);
    expect(gs.player.destroy).toHaveBeenCalledTimes(1);
  });

  it('resumes physics.world on normal shutdown and is idempotent when invoked multiple times', () => {
    const gs = makeScene();
    const resumeSpy = gs.physics!.world!.resume;

    gs.cleanup();
    gs.cleanup();

    expect(resumeSpy).toHaveBeenCalledTimes(1);
    expect(eventBusMock.off).toHaveBeenCalledTimes(4);
    expect(gs.player.destroy).toHaveBeenCalledTimes(1);
    expect(gs.zones.destroy).toHaveBeenCalledTimes(1);
  });

  it('guards onSaveAndTitle against duplicate transitions and resumes paused scene before starting TitleScene', () => {
    const gs = makeScene();
    gs.scene.isPaused.mockReturnValue(true);

    gs.onSaveAndTitle();
    gs.onSaveAndTitle();

    expect(saveMock.saveSnapshot).toHaveBeenCalledTimes(1);
    expect(bgmMock.stop).toHaveBeenCalledTimes(1);
    expect(gs.scene.resume).toHaveBeenCalledTimes(1);
    expect(gs.scene.stop).toHaveBeenCalledWith(SCENE_KEYS.ui);
    expect(gs.scene.start).toHaveBeenCalledWith(SCENE_KEYS.title);
    expect(gs.scene.start).toHaveBeenCalledTimes(1);
  });
});
