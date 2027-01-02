# Aether Spire — Performance Optimization Report (`AS-PERF-001`)

> **Date:** 2027-01-02  
> **Git Branch:** `perf/cross-device-optimization`  
> **Base Commit:** `9ac273d5924b82aafd21cb8ea3a58b581afc7316`

## 1. Summary of Optimizations Implemented

| Subsystem | Bottleneck Found | Optimization Implemented | Files Changed |
|---|---|---|---|
| **Adaptive Quality** | No automatic quality tiering or tab-visibility throttling | Added `AdaptiveQualityController` with capability-based initial tier, sliding-window FPS/frame-time hysteresis, cooldown, persisted `auto`/`high`/`balanced`/`low` override, and `visibilitychange` handling | `src/performance/PerformanceModel.ts`, `src/performance/PerformanceManager.ts`, `src/performance/PerformanceModel.test.ts`, `src/ui/SaoOverlays.ts` |
| **Bundle & Lazy Scenes** | All 8 preview/editor scenes statically bundled into `index.js` | Added dynamic `import()` scene loader (`LazySceneLoader.ts`), split `@supabase` vendor chunk in Vite config, kept all `?preview=...` and `?editor=map` URLs working | `src/scenes/LazySceneLoader.ts`, `vite.config.ts`, `src/main.ts`, `src/scenes/BootScene.ts`, `src/scenes/TitleScene.ts`, `src/ui/MapReviewOverlay.ts`, `src/scenes/EmeraldDeepwoodPreviewScene.ts`, `src/scenes/ScenicRegionsPreviewScene.ts` |
| **Weather & Torch VRAM** | `2200×1400` torchlight mask canvas (`12.3 MB` RGBA); unconditional particle counts; `Math.hypot` & `enemies.filter` allocations | Shrunk `TORCH_MASK_KEY` to `550×350` scaled `4×` (`0.77 MB`, **16× smaller**); combined `AudioManager.particleDensity` × tier multiplier; skipped unchanged `configure()`; gated `sunRays`/`biomeFx` on `LOW`; switched to squared-distance checks and reservoir pick | `src/world/WeatherSystem.ts` |
| **Ambient & Scenic VFX** | Uncapped drifting sprites/fireflies/sunbeams/cloud-puff tweens; off-screen ambient actors updated every tick | Combined density × tier multiplier; camera-view culling (`setVisible`) on ambient actors; half-rate tick scheduling on `LOW`; gated decorative sunbeams & cloud-puff tweens on `LOW` | `src/world/AmbientVfxManager.ts`, `src/world/ScenicAtmosphere.ts`, `src/combat/VfxEffects.ts` |
| **Game Loop CPU** | Per-frame interact-hint & POI discovery scans; full visual tick when tab hidden | Skipped gameplay visual updates when `PerformanceManager.isTabHidden()`; fed sampled `delta` into `PerformanceManager.recordFrame`; throttled `syncInteractHint` (`100 ms`) & `checkPoiDiscoveries` (`150 ms`) with squared distance | `src/scenes/GameScene.ts`, `src/world/ZoneManager.ts` |
| **Multiplayer** | 60×/sec `label.setText`, `hpFill.setFillStyle`, and `setFlipX` redraws; WebSocket path lacked state deduplication | Cached `lastLabelText`, `lastHpWidth`, `lastInParty`, `lastFlipX` per remote avatar; tier-scaled `remoteSendIntervalMs` (`65/85/115 ms`); added WS state-signature deduplication (`1500 ms` idle resend + reset on `peer_join`) | `src/net/RemotePlayerManager.ts`, `src/net/MultiplayerClient.ts`, `src/net/SupabaseRealtimeTransport.ts` |

## 2. Before / After Bundle Comparison

| Asset | Baseline (raw / gzip) | After (raw / gzip) | Delta |
|---|---:|---:|---:|
| Main entry `index-*.js` | `1,257.79 kB` / `357.34 kB` | `942.14 kB` / `272.53 kB` | **−315.65 kB (−25.1%) / −84.81 kB (−23.7%)** |
| Vendor `phaser-*.js` | `1,192.82 kB` / `317.86 kB` | `1,192.82 kB` / `317.86 kB` | `0` (unchanged) |
| Vendor `supabase-*.js` | bundled in `index.js` | `218.68 kB` / `56.64 kB` | Split into cacheable chunk |
| 8 lazy preview/editor chunks | bundled in `index.js` | `2.96 kB` – `25.85 kB` each | Loaded only on demand |
| `TORCH_MASK_KEY` canvas RGBA | `12.32 MB` (`2200×1400`) | `0.77 MB` (`550×350`, `scale 4`) | **−93.8% (16× smaller)** |

## 3. Before / After Benchmark Tables

> Same host, browser (`Brave 159.1.101.66` headless, `--disable-gpu`), viewport, and `vite preview` production server.

### Desktop (`1280×720@1x`, CPU `1×`)

| Metric | Baseline | After | Change |
|---|---:|---:|---:|
| Startup → Title | `13,911 ms` | `10,186 ms` | **−26.8%** |
| Title → Havenfall | `3,782 ms` | `2,299 ms` | **−39.2%** |
| Scenic Preview Load | `5,842 ms` | `5,294 ms` | **−9.4%** |
| Title Idle Avg FPS / ms | `57.4` / `17.41 ms` | `57.4` / `17.41 ms` | `0%` (capped) |
| Town Idle Avg FPS / ms | `18.1` / `55.25 ms` | `22.1` / `45.32 ms` | **+22.1% FPS** |
| Town Move Avg FPS / ms | `18.1` / `55.22 ms` | `24.7` / `40.47 ms` | **+36.5% FPS** |
| Town Move Spikes `>50ms` | `29 / 67` | `8 / 91` | **−72.4%** |
| Scenic Preview Avg FPS / ms | `5.0` / `199.30 ms` | `9.3` / `106.97 ms` | **+86.0% FPS** |
| JS Heap (Town) | `36.2 MB` | `26.6 MB` | **−26.5%** |
| JS Heap (After 3× Menu) | `38.2 MB` | `24.8 MB` | **−35.1%** |
| JS Heap (Scenic) | `50.8 MB` | `39.3 MB` | **−22.6%** |
| Errors | `0` | `0` | Clean |

### Simulated Mobile (`844×390@2x`, Touch, CDP CPU `4×`)

| Metric | Baseline | After | Change |
|---|---:|---:|---:|
| Startup → Title | `32,805 ms` | `28,788 ms` | **−12.2%** |
| Title → Havenfall | `12,615 ms` | `4,383 ms` | **−65.3% (2.9× faster)** |
| Scenic Preview Load | `13,322 ms` | `9,831 ms` | **−26.2%** |
| Title Idle Avg FPS / ms | `19.3` / `51.69 ms` | `37.4` / `26.77 ms` | **+93.8% FPS** |
| Town Idle Avg FPS / ms | `3.1` / `319.22 ms` | `4.4` / `227.77 ms` | **+41.9% FPS** |
| Town Move Avg FPS / ms | `3.2` / `309.70 ms` | `9.5` / `105.23 ms` | **+196.9% (3.0× faster)** |
| Scenic Preview Avg FPS / ms | `2.9` / `344.78 ms` | `4.1` / `242.98 ms` | **+41.4% FPS** |
| JS Heap (Town) | `35.6 MB` | `26.1 MB` | **−26.7%** |
| JS Heap (Scenic) | `38.2 MB` | `27.4 MB` | **−28.3%** |
| Errors | `0` | `0` | Clean |

## 4. Known Remaining Limitations

1. **Software rasterizer ceiling in headless QA:** Without a real GPU, Phaser Canvas rasterizes full zoomed viewports on the CPU. Real laptops/phones with hardware GPUs will run far faster than the absolute FPS values above.
2. **Audio/Image initial boot size:** `BootScene` still eagerly loads `~2.05 MB` of PNGs and `~2.10 MB` of audio (`public/assets/worldmap/world_map_background.png` alone is `2.4 MB`). Future follow-up can convert/compress `world_map_background.png` to WebP/smaller PNG and stage audio/region spritesheets on demand.
3. **20-minute endurance soak not executed in CI:** Only short transition + repeated menu toggle memory checks were executed in this session.
