# Aether Spire — Cross-Device QA Report (`AS-PERF-001`)

> **Date:** 2027-01-02  
> **Branch:** `perf/cross-device-optimization`

## 1. Automated Regression Verification

| Command | Result | Details |
|---|---|---|
| `npm run typecheck` | **PASS** | `tsc --noEmit` — 0 errors |
| `npm run lint` | **PASS** | `tools/check_hygiene.mjs` — `208` non-test `.ts` files passed (≤550 lines, 0 `any`, 0 `console.log`) |
| `npm test` | **PASS** | `50/50` test files, `153/153` tests passed (includes new `PerformanceModel.test.ts`) |
| `npm run build` | **PASS** | Vite 8 production build succeeded cleanly with split vendor + lazy scene chunks |
| `npm run check` | **PASS** | Full pipeline green |

> Note: `src/world/ZoneManager.ts` briefly reached 551 lines during edits and was trimmed back to 549 lines so the hygiene limit (≤550) remains green.

## 2. Simulated Browser QA Matrix

| Environment | Type | Viewport / DPR | Status | Notes |
|---|---|---|---|---|
| Brave 159 headless (Linux x86_64) | Desktop simulation (software Canvas) | `1280×720@1x`, CPU `1×` | **PASS** | 0 console/page errors; Town Move `+36.5%` FPS, Scenic `+86.0%` FPS, Heap `−26.5%` |
| Brave 159 headless (Linux x86_64) | Mobile simulation (software Canvas) | `844×390@2x`, Touch, CPU `4×` | **PASS** | 0 console/page errors; Town Load `−65.3%`, Town Move `3.0×` faster, Heap `−26.7%` |
| Real iOS / Android phones | Physical hardware | Native Safari / Chrome | **NOT TESTED** | No physical phones attached to this environment |
| Real integrated-GPU laptop | Physical hardware | Hardware WebGL | **NOT TESTED** | Requires user laptop check |

## 3. Visual Regression Check

- Compared `baseline_havenfall.png` vs `after_havenfall.png`: pixel-art sharpness, NEAREST filtering, town layout, stalls, lamps, minimap, HUD, and fountain match identically.
- Compared `baseline_scenic.png` vs `after_scenic.png` (`?preview=scenic-regions`): Sakura Valley composition, pagoda, bridge, waterfall, glowing lanterns, and portals match cleanly with no missing assets or layout shifts.

## 4. Real-Device Validation Checklist

Use this checklist when testing on physical phones and laptops:

- [ ] **Android Chrome (mid-range):** Open live game, verify `QUALITY: AUTO` picks `BALANCED` or `LOW` automatically, touch joystick + attack/skill multitouch remain responsive, no page zoom/scroll.
- [ ] **iOS Safari (iPhone):** Test portrait/landscape rotation, verify fullscreen guide modal & Add to Home Screen launch, verify audio resumes cleanly after switching apps.
- [ ] **Integrated-GPU Laptop:** Verify steady 60 FPS in Havenfall Town and combat, verify `QUALITY: HIGH` / `BALANCED` / `LOW` override persists across reloads.
- [ ] **Heavy Weather & Combat:** Trigger rain, thunderstorm, blizzard, tornado, and boss fights; verify critical telegraphs and hit VFX stay crisp on `LOW`.
- [ ] **Multiplayer 2–4 Players:** Verify room join, avatar visibility across Town floors, WorldClock sync, Party invite/accept, and Shared XP with `LOW` + `HIGH` mixed clients.
- [ ] **20-Minute Stability Soak:** Play continuously across multiple regions and menu toggles while monitoring memory and battery temperature.
