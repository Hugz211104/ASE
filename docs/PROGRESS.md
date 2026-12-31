# Aether Spire (SAO Semi-Open World Action RPG) — Progress

## Completed Milestones (Pre-Overhaul Baseline)
- [x] Milestone 1 — Semi-Open World (`TOWN` ↔ `FIELD 64x64` ↔ `BOSS_ARENA` + `WorldMinimap`)
- [x] Milestone 2 — Shield Enemy & Boss Floor 2 (`The Gleam Eyes`)
- [x] Milestone 3 — Equipment, Loot Drops, Inventory & `StatCalculator`
- [x] Milestone 4 — Blacksmith, Alchemy, Floor Select, Teleport Crystal, SaveSystem & `TitleScene`
- [x] Milestone 5 — Static Pixel Assets (22/22 PNGs present in `public/assets/generated/`), Mobile Touch Controls & PWA Fullscreen Support

## Gameplay Overhaul (`feature/gameplay-overhaul`)
- [x] **Phase 0 (P0) — Foundation Stabilization**
  - [x] 0.1 Safe checkpoint branch (`feature/gameplay-overhaul`, commit `7bef813`) + 6 Must-Fix bug fixes.
  - [x] 0.2 Baseline quality verification (`npm ci`, `typecheck`, `test`, `build`).
  - [x] 0.3 Refactored 6 oversized modules (`PlayerSkills`, `InventoryOverlay`, `InventorySystem`, `CombatSystem`, `WorldMapGenerator`, `VfxManager`) into focused submodules with preserved public APIs (commit `a04fef8`).
- [x] **AS-001 — Post-P0 Verification & Handover**
  - Verified all 6 refactored modules, 0 runtime circular dependencies, and ran live browser smoke tests (found `GameScene.cleanup()` teardown crash).
- [x] **AS-001-FIX-01 — GameScene Cleanup Lifecycle Fix**
  - Fixed Phaser `SHUTDOWN` teardown crash (`physics.world` null & destroyed Arcade `Group.children` in `GameScene.ts`, `CombatSystem.ts`, `CampSpawner.ts`, `ZoneManager.ts`), made `cleanup()` idempotent, guarded `onSaveAndTitle` re-entrancy, and added `GameScene.cleanup.test.ts`.
  - Re-verified **8/8 browser smoke tests PASS** (including 2 consecutive Save & Return to Title cycles) with **0 console errors**, **18/18 unit tests PASS**, `typecheck` & `build` PASS.
- [ ] **Phase 1 (Next)** — Ready to begin Gameplay Overhaul.
