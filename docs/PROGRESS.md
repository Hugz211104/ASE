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
- [x] **AS-003 — Wave 1 Asset Acquisition, Processing & Integration**
  - Acquired 6/6 official Wave 1 packages into gitignored `RawAssets/itchio/`, verified SHA-256 & `B-01` `LICENSE.txt`.
  - Selectively imported 26 runtime assets (**2.44 MB** total, ≤ 6.5 MB budget) into `public/assets/external/` with full provenance (`wave1_provenance.json`).
  - Integrated `Wave1AssetManifest.ts` (runtime codec detection), `AmbientAudioController.ts` (graceful `BgmSynth` fallback), subtle Town/Field ambient VFX, and isolated `?preview=wave1` (`AssetPreviewScene.ts`).
  - Verified: `typecheck` PASS, `test` 20/20 PASS, `build` PASS (`dist/` 4.77 MB), production preview smoke tests PASS (0 console errors, 0 failed local requests).
- [ ] **AS-004 (Next)** — Awaiting developer review of `docs/ASSET_IMPORT_REPORT.md` & `?preview=wave1` visual preview.
