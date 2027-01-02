# Aether Spire — Performance Baseline (`AS-PERF-001`)

> **Date:** 2027-01-02  
> **Git Branch:** `perf/cross-device-optimization`  
> **Base Commit:** `9ac273d5924b82aafd21cb8ea3a58b581afc7316`

## 1. Environment & Methodology

| Parameter | Value |
|---|---|
| Host CPU | 8 logical cores (Linux x86_64) |
| Host RAM | 7.0 GiB total (~2.3 GiB available during run) |
| Browser | Brave Browser `159.1.101.66` (headless, `--disable-gpu`, software Canvas renderer) |
| Server | Production build via `npx vite preview --port 4173 --strictPort --host 127.0.0.1` |
| Desktop Profile | `1280×720`, DPR `1`, CPU throttle `1×` |
| Simulated Mobile Profile | `844×390`, DPR `2`, `hasTouch: true`, CDP CPU throttle `4×` |

> **Important Limitation:** All benchmarks in this environment run in headless Brave with `--disable-gpu` (software rasterizer) and CDP CPU throttling. Numbers measure **relative CPU/fill-rate cost, startup load, JS bundle size, and JS heap memory**, and **do NOT represent real physical mobile phones or hardware-accelerated GPUs**. Real-device validation checklist is provided in `docs/CROSS_DEVICE_QA_REPORT.md`.

## 2. Production Bundle & Startup Assets

| Metric | Baseline Value |
|---|---|
| `dist/assets/index-*.js` (raw / gzip) | `1,257.79 kB` / `357.34 kB` |
| `dist/assets/phaser-*.js` (raw / gzip) | `1,192.82 kB` / `317.86 kB` |
| `dist/assets/index-*.css` (raw / gzip) | `58.14 kB` / `11.76 kB` |
| JS chunks loaded at boot | `3` (`657.6 kB` transferred) |
| Total startup network requests | `250` requests (`4,851.6 kB` transferred) |
| Startup images loaded eagerly | `241` PNGs (`2,084.0 kB` transferred) |
| Startup audio loaded eagerly | `2,097.5 kB` transferred |
| Total `public/assets` on disk | `8.2 MB` |

## 3. Baseline Frame & Memory Measurements

### Desktop (`1280×720@1x`, CPU `1×`)

| Scenario | Avg FPS | 1% Low FPS | Avg Frame (ms) | P95 (ms) | Max (ms) | Frames >33ms | Frames >50ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Title Screen Idle | 57.4 | 29.9 | 17.41 | 16.80 | 83.3 | 3 / 202 | 2 |
| Havenfall Town Idle | 18.1 | 10.0 | 55.25 | 66.70 | 100.0 | 72 / 73 | 25 |
| Havenfall Town Move | 18.1 | 8.6 | 55.22 | 66.70 | 116.7 | 64 / 67 | 29 |
| Scenic Regions (`?preview=scenic-regions`) | 5.0 | 1.0 | 199.30 | 466.70 | 983.2 | 22 / 24 | 21 |

- **Startup → Title:** `13,911 ms`
- **Title → Havenfall:** `3,782 ms`
- **Scenic Preview Load:** `5,842 ms`
- **JS Heap (`performance.memory`):** Title `11.8 MB` → Town `36.2 MB` → After 3× Menu Toggle `38.2 MB` → Scenic `50.8 MB`
- **Console / Page Errors:** `0`

### Simulated Mobile (`844×390@2x`, Touch, CPU `4×`)

| Scenario | Avg FPS | 1% Low FPS | Avg Frame (ms) | P95 (ms) | Max (ms) | Frames >33ms | Frames >50ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Title Screen Idle | 19.3 | 1.9 | 51.69 | 100.10 | 533.4 | 40 / 69 | 8 |
| Havenfall Town Idle | 3.1 | 2.7 | 319.22 | 366.70 | 366.7 | 13 / 13 | 13 |
| Havenfall Town Move | 3.2 | 3.0 | 309.70 | 333.30 | 333.3 | 12 / 12 | 12 |
| Scenic Regions (`?preview=scenic-regions`) | 2.9 | 0.7 | 344.78 | 1,383.20 | 1,383.2 | 16 / 16 | 16 |

- **Startup → Title:** `32,805 ms`
- **Title → Havenfall:** `12,615 ms`
- **Scenic Preview Load:** `13,322 ms`
- **JS Heap (`performance.memory`):** Title `11.0 MB` → Town `35.6 MB` → After 3× Menu Toggle `36.5 MB` → Scenic `38.2 MB`
- **Console / Page Errors:** `0`

## 4. Measured Root-Cause Bottlenecks

1. **Oversized `TORCH_MASK_KEY` canvas (`2200×1400`, ~12.3 MB RGBA):** Generated once in `WeatherSystem.ts` and composited over the full viewport every frame when `darkMask.alpha > 0`.
2. **Eager bundling of 8 preview/editor scenes in `src/main.ts`:** `AssetPreviewScene`, `HavenfallPreviewScene`, `HavenfallV2PreviewScene`, `EmeraldDeepwoodPreviewScene`, `GuildHallPreviewScene`, `ScenicRegionsPreviewScene`, `ThemedMapsPreviewScene`, and `MapEditorScene` are all statically imported into the main `1.26 MB` bundle even for normal players.
3. **No adaptive quality system or tab-visibility pause:** Devices with limited CPU/GPU receive the exact same particle, additive glow, sunbeam, and ambient tween budget as high-end desktops.
4. **Heavy additive overlays & looping decorative tweens:** `ScenicAtmosphere.ts` spawns dozens of glowing firefly halos, drifting sprites, waterfall puff tweens, and rotated `190×440` additive sunbeams unconditionally. `AmbientVfxManager.ts` updates all actors every frame including off-screen sprites.
5. **Unthrottled UI/interaction scans & redundant object mutations:**
   - `ZoneManager.syncInteractHint()` scans loot/interactables/harvest every single frame.
   - `ZoneManager.checkPoiDiscoveries()` and `WeatherSystem` enemy loops use `Math.hypot` and `enemies.filter(...)` allocations.
   - `RemotePlayerManager.update()` calls `av.label.setText(...)` (expensive Canvas text re-rasterization), `av.hpFill.setFillStyle(...)`, and `av.sprite.setFlipX(...)` every frame even when unchanged.
6. **WebSocket multiplayer path lacks state deduplication:** Unlike `SupabaseRealtimeTransport`, the WebSocket send path in `MultiplayerClient.ts` resends identical state every `55 ms` even when the player stands still.
