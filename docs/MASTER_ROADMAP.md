# AETHER SPIRE — MASTER ROADMAP

**Active Overhaul Branch:** `feature/gameplay-overhaul`  
**Source of Truth:** Current working repository

---

## Completed Gates
- [x] **Phase 0 (P0) — Foundation Stabilization** (`7bef813`, `a04fef8`): checkpoint, 6 Must-Fix bug fixes, 6 oversized modules refactored with preserved public APIs.
- [x] **AS-001 & AS-001-FIX-01** (`488f969`): Post-P0 Verification + Phaser `SHUTDOWN` teardown fix (8/8 browser smoke tests, 0 console errors).
- [x] **AS-002 & AS-002.1** (`488f969`): Master Free Asset Discovery, Dual-Gate Licensing Audit & Wave 1 Manifest.
- [x] **AS-003** (`9042f90`): Wave 1 Asset Acquisition, Processing & Integration (26 runtime assets, 2.44 MB runtime payload, `?preview=wave1`).
- [x] **AS-004 — Living Environment & Ambient Experience System** (`c9f9620`): `environmentProfiles.ts`, `AmbientVfxManager.ts`, crossfading `AmbientAudioController.ts`, unified Settings controls (`SaoOverlays.ts`), `AssetPreviewScene` label polish, **23/23 unit tests**, **6/6 production browser smoke tests** (0 console errors).
- [x] **AS-005 — Havenfall Art Pass & Town Environment Design** (`b7b50ac`): 7-district layout (`havenfallLayout.ts`), `?preview=havenfall`, BFS reachability tests (**26/26 unit tests**).
- [x] **AS-005.2 & AS-005.3 — Real Bitmap Pixel Art Overhaul (Havenfall V2)** (`6929b25`, `838c382`, `fca31f7`): 100% real pixel-art sprites replacing all primitive shapes, strict integer pixel scaling, `?preview=havenfall-v2`, 0 console errors.
- [x] **AS-006 — Emerald Deepwood (Open World Forest Environment & Exploration Design)** (`0bab50e`, `0b097e5`): 6 handcrafted areas & 3 reconnecting routes on `64×64` Field T1, `?preview=emerald-deepwood`, **29/29 unit tests**.
- [x] **AS-007 — Persistent World Foundation** (`84d49e8`): `RegionRegistry`, `WorldStateStore`, `WorldManager`, atomic `SaveSystem` v3, **43/43 unit tests** (11 suites), **8/8 production browser smoke tests**.
- [x] **AS-008 — World Clock & Living NPC Schedule System** (`f771d89`): `WorldClock.ts` (integer minutes, 12h bounded offline catch-up, `#as-world-clock` HUD), Save Schema v4 migration, 4 Havenfall NPC schedules & waypoint walker (`TownScheduleNpc.ts`), **53/53 unit tests**.
- [x] **AS-009 — Monster Ecology & Habitat Simulation** (`0acd337`): Phaser-free `HabitatSimulationManager.ts` (5 Emerald Deepwood habitats, deterministic hourly recovery), Save Schema v5 migration, `CampSpawner` population budget hooks, **61/61 unit tests**.
- [x] **AS-010 — Dynamic World Events System**: Phaser-free `WorldEventScheduler` (FNV-1a deterministic seeds) & `WorldEventManager` (`processUntil` multi-boundary catch-up), 4 event types (`monster_migration`, `resource_bloom`, `arcane_fog`, `elite_hunt`), Save Schema v6 migration (`v1..v5 → v6`), lightweight `WorldEventOverlay`, **68/68 unit tests** (21 suites), **7/7 production browser smoke tests** (0 console errors).

---

## Upcoming Phases (Awaiting Developer Review of AS-010)
- [ ] **AS-011 — Next Overhaul Milestone** *(awaiting developer review)*
- [ ] **Phase 1 — Combat & Gameplay Overhaul**
- [ ] **Phase 2 — World, Encounters & Boss Depth**
- [ ] **Phase 3 — Progression, Crafting & Endgame Loop**
- [ ] **Phase 4 — Polish, Automated Test Expansion & Mobile/PWA QA**
