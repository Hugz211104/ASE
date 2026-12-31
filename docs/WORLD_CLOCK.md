# AETHER SPIRE — WORLD CLOCK SYSTEM (AS-008)

**Source of Truth:** [WorldClock.ts](file:///d:/projectSAO/src/world/WorldClock.ts), owned by [WorldManager.ts](file:///d:/projectSAO/src/world/WorldManager.ts)

## 1. Time Scale & Day Phases

- **Authoritative Singleton:** One `WorldClockController` instance lives inside `WorldManager`, completely independent of Phaser Scenes.
- **Integer Minute Arithmetic:** Tracks `totalGameMinutes` as an integer (`dayIndex = floor(total / 1440) + 1`, `minuteOfDay = total % 1440`), accumulating fractional real ms in `remainderRealMs` so zero floating-point drift occurs.
- **Default Time Scale:** `DEFAULT_TIME_SCALE = 5` (`1 real minute = 5 in-game minutes`, `12 real seconds = 1 in-game minute`; configurable via `setTimeScale()`).
- **Default Start Time:** Day `01`, `08:00` (`480` minutes).

| Phase | Time Range | Minute Range | Environment Mapping |
| :--- | :---: | :---: | :--- |
| **Dawn** | `05:00–07:00` | `300..419` | `timeOfDay: 'dawn'` |
| **Day** | `07:00–17:00` | `420..1019` | `timeOfDay: 'day'` |
| **Sunset** | `17:00–19:00` | `1020..1139` | `timeOfDay: 'dusk'` |
| **Night** | `19:00–05:00` | `1140..1439`, `0..299` | `timeOfDay: 'night'` |

## 2. Lifecycle & HUD Integration

- **Ticking:** `GameScene.update(dt)` calls `WorldManager.clock.tickRealMs(dt)` during active gameplay.
- **Pause/Resume:** `UIScene.setGamePaused(paused)` calls `WorldManager.clock.pause()` / `resume()`.
- **HUD Pill:** `#as-world-clock` in [UIScene.ts](file:///d:/projectSAO/src/scenes/UIScene.ts) displays `DAY 01 • 08:00 • DAY` at top-center, updates via `onMinuteTick`, and cleans up cleanly on Scene shutdown/Title return.
- **Atmosphere Sync:** `GameScene` subscribes to `WorldManager.clock.onPhaseChange` (unsubscribed in `cleanup()`) to smoothly update `WeatherSystem` and `AmbientVfxManager`.
