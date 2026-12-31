# AETHER SPIRE — MASTER ROADMAP

**Active Overhaul Branch:** `feature/gameplay-overhaul`  
**Source of Truth:** Current working repository

---

## Phase 0 — Foundation Stabilization (P0) — COMPLETED & VERIFIED
- [x] **0.1 Checkpoint & Must-Fix Stabilization** (`7bef813`): branch creation, save persistence hardening (`tripMaterials`, gear pickup, `SAVE_VERSION = 2` with v1 migration), Treasure Goblin collision & walkable spawn fixes, zone transition race-condition guard.
- [x] **0.2 Baseline Quality Audit**: `npm ci` (0 vulnerabilities), `typecheck` (0 errors), `test`, `build`.
- [x] **0.3 Core Module Refactoring** (`a04fef8`): split `PlayerSkills.ts`, `InventoryOverlay.ts`, `InventorySystem.ts`, `CombatSystem.ts`, `WorldMapGenerator.ts`, and `VfxManager.ts` into modular components with 0 runtime circular dependencies and full API compatibility.
- [x] **AS-001 Post-P0 Verification & Handover**: full static + live browser smoke audit (`docs/POST_P0_VERIFICATION.md`).
- [x] **AS-001-FIX-01 Cleanup Lifecycle Fix**: fixed Phaser `SHUTDOWN` teardown crashes (`physics.world` null + destroyed Arcade `Group.children`), added `GameScene.cleanup.test.ts` (18/18 unit tests), and verified **8/8 browser smoke tests PASS** (including repeated Save & Return to Title cycles with 0 console errors).

---

## Upcoming Phases (Ready to Start)
- [ ] **Phase 1 — Combat & Gameplay Overhaul** *(ready to start)*
- [ ] **Phase 2 — World, Encounters & Boss Depth**
- [ ] **Phase 3 — Progression, Crafting & Endgame Loop**
- [ ] **Phase 4 — Polish, Automated Test Expansion & Mobile/PWA QA**
