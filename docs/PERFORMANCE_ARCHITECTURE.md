# Aether Spire — Performance Architecture (`AS-PERF-001`)

## 1. Adaptive Quality System

Located in `src/performance/`:

- **`PerformanceModel.ts`** (pure, Phaser-free):
  - Defines `QualityTier` (`'high' | 'balanced' | 'low'`) and `QualityMode` (`'auto' | QualityTier`).
  - Defines `QUALITY_PROFILES`:

| Parameter | `HIGH` | `BALANCED` | `LOW` |
|---|---:|---:|---:|
| `weatherParticleMult` | `1.00` | `0.55` | `0.20` |
| `ambientVfxMult` | `1.00` | `0.60` | `0.25` |
| `scenicDecoMult` | `1.00` | `0.60` | `0.25` |
| `enableSunRays` | `true` | `true` | `false` |
| `enableWeatherOverlayTiles` | `true` | `true` | `false` |
| `enableBiomeAmbientVfx` | `true` | `true` | `false` |
| `remoteSendIntervalMs` | `65 ms` | `85 ms` | `115 ms` |
| `ambientUpdateSkipMod` | `1` (every tick) | `1` (every tick) | `2` (half rate) |

  - **`estimateInitialQualityTier(hints)`** uses `hardwareConcurrency`, `deviceMemory`, `devicePixelRatio`, `isTouch`, and viewport dimensions — never UA sniffing alone.
  - **`AdaptiveQualityController`** uses a 60-sample sliding frame-time window with hysteresis:
    - Downgrade `HIGH → BALANCED`: avg `> 22 ms` (`< 45 FPS`) sustained for `4,000 ms`.
    - Downgrade `BALANCED → LOW`: avg `> 30 ms` (`< 33 FPS`) sustained for `4,000 ms`.
    - Upgrade `LOW → BALANCED`: avg `< 19 ms` (`> 52 FPS`) sustained for `10,000 ms`.
    - Upgrade `BALANCED → HIGH`: avg `< 17.5 ms` (`> 57 FPS`) sustained for `12,000 ms`.
    - Switch cooldown: `6,000 ms` between tier transitions.
  - **`combineParticleBudget(base, userDensityMult, tierMult, min)`** ensures `AudioManager.particleDensity` is always preserved and combined multiplicatively with the active quality tier.

- **`PerformanceManager.ts`** (browser singleton):
  - Persists user override in `localStorage` (`aether_spire_quality_mode_v1`).
  - Handles `document.visibilitychange`: pauses adaptive sampling and non-essential visual updates in `GameScene.update()` when backgrounded, while keeping `WorldClock` ticking cleanly and resetting the sampling window upon foreground resume.
  - Exposes `window.__ASE_PERF__` **only** when `?perf=1` is present in the URL query (zero production overhead otherwise).

## 2. Lazy Scene Code-Splitting

`src/scenes/LazySceneLoader.ts` dynamically imports and registers the 8 non-core scenes on demand:
- `AssetPreviewScene`, `HavenfallPreviewScene`, `HavenfallV2PreviewScene`, `EmeraldDeepwoodPreviewScene`, `GuildHallPreviewScene`, `ScenicRegionsPreviewScene`, `ThemedMapsPreviewScene`, `MapEditorScene`.
- `BootScene` only registers/starts them when `?preview=...` or `?editor=map` is requested.
- `vite.config.ts` splits `node_modules/phaser` and `node_modules/@supabase` into separate cacheable vendor chunks.

## 3. Rendering, VFX & Game-Loop Separation

- **Gameplay-critical effects** (combat hit bursts, slash arcs, boss telegraphs, damage popups, lightning/tornado hitboxes) are **never downgraded below readable thresholds**.
- **Decorative effects** (ambient motes, drifting petals/snow/leaves, sunbeams, cloud-puff tweens, weather overlay tiles, non-combat biome FX) scale smoothly across `HIGH`/`BALANCED`/`LOW` and respect off-screen camera culling.
- **Static terrain** continues to use `ScenicTerrainBaker` single NEAREST-filtered baked canvas textures.
- **Torchlight mask** uses a `550×350` canvas scaled `4×` (saving 16× RGBA memory over `2200×1400`).

## 4. Multiplayer Performance Design

- `RemotePlayerManager` caches `lastLabelText`, `lastHpWidth`, `lastInParty`, and `lastFlipX` to eliminate per-frame Canvas text re-rasterization and redundant Phaser property mutations.
- Both `SupabaseRealtimeTransport` and the WebSocket path in `MultiplayerClient` share:
  - Tier-aware `remoteSendIntervalMs` (`65 / 85 / 115 ms`).
  - State-signature deduplication (`1500 ms` idle heartbeat, immediate force-resend on `peer_join`).
- Simulation speed, `WorldClock` sync, Party membership, and Shared XP remain 100% independent of local FPS or quality tier.
