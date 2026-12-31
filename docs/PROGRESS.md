# Aether Spire (SAO Semi-Open World Action RPG) — Progress

## Completed Milestones (Pre-Overhaul Baseline)
- [x] Milestone 1 — Semi-Open World (`TOWN` ↔ `FIELD 64x64` ↔ `BOSS_ARENA` + `WorldMinimap`)
- [x] Milestone 2 — Shield Enemy & Boss Floor 2 (`The Gleam Eyes`)
- [x] Milestone 3 — Equipment, Loot Drops, Inventory & `StatCalculator`
- [x] Milestone 4 — Blacksmith, Alchemy, Floor Select, Teleport Crystal, SaveSystem & `TitleScene`
- [x] Milestone 5 — Static Pixel Assets (22/22 PNGs in `public/assets/generated/`), Mobile Touch Controls & PWA Fullscreen Support

## Gameplay Overhaul (`feature/gameplay-overhaul`)
- [x] **Phase 0 (P0)** — Safe checkpoint (`7bef813`), 6 Must-Fix bug fixes, 6 oversized modules refactored (`a04fef8`).
- [x] **AS-001 & AS-001-FIX-01** — Post-P0 Verification & GameScene Cleanup Lifecycle Fix (8/8 browser smoke tests, 18/18 unit tests).
- [x] **AS-002 & AS-002.1** — Free Asset Discovery, Licensing Audit & Wave 1 Manifest (`488f969`).
- [x] **AS-003** — Wave 1 Asset Acquisition, Processing & Integration (`9042f90`, 26 runtime assets, 2.44 MB payload).
- [x] **AS-004 — Living Environment & Ambient Experience System**
  - Created data-driven `environmentProfiles.ts` (`havenfall`, `emerald_deepwood`, `dungeon_arena`) & reusable `AmbientVfxManager.ts` (pooled ambient particles, Wave 1 weather overlays with fade-in, `disabled/low/medium/high` density, idempotent cleanup).
  - Upgraded `AmbientAudioController.ts` (450ms crossfade, separate BGM & Ambient volume channels, duplicate guard, `BgmSynth` fallback).
  - Extended existing `AudioManager` settings store (`aether_spire_settings_v1`) + Pause Settings UI (`SaoOverlays.ts`) for Ambient Volume & Ambient VFX Density.
  - Fixed `AssetPreviewScene.ts` label spacing overlap.
  - Verified: `typecheck` PASS, **23/23 unit tests PASS** (4 suites), `build` PASS, **6/6 production browser smoke tests PASS** (0 console errors, 0 failed local requests).
- [ ] **AS-005 (Next)** — Awaiting developer review before proceeding.
