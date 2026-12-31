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
- [x] **AS-005 — Havenfall Art Pass & Town Environment Design**
  - Created data-driven 7-district Town layout (`src/config/havenfallLayout.ts`) & layered architectural renderer (`src/world/HavenfallRenderer.ts`) covering Central Plaza, Adventurer Guild, Blacksmith District, Market Street, Residential District, Adventurer Inn, and Town Gate on the existing `30×24` grid with 1:1 collision footprints and Y-depth roof eaves.
  - Wired connecting district walkways, perimeter trees, and solid footprints into `WorldMapGenerator.ts` (`generateTown`) & `WorldRenderer.ts` (`renderHavenfallDistricts`) while preserving all existing NPC/portal/spawn coordinates.
  - Added development-only interactive Town preview route `?preview=havenfall` (`src/scenes/HavenfallPreviewScene.ts`) with FIT/1X pan, Day/Dusk/Night, Clear/Rain/Fog, Collision overlay, and District Labels — never modifying SaveSystem.
  - Added `src/config/havenfallLayout.test.ts` (7-district verification, non-overlapping footprints, BFS reachability from `spawnCenter` to all 7 districts & critical interaction points).
  - Verified: `typecheck` PASS, **26/26 unit tests PASS** (5 suites), `build` PASS, **live production browser verification PASS** (Part 1 `?preview=havenfall` 6/6 + Part 2 `/` gameplay 7/7; 0 console errors, 0 failed HTTP requests).
- [x] **AS-005.2 & AS-005.3 — Multi-Source Real Pixel Art Overhaul (Havenfall V2)**
  - Completed non-itch.io multi-source audit (`MULTI_SOURCE_ASSET_CATALOG.md`, `MULTI_SOURCE_LICENSES.md`, `MULTI_SOURCE_ASSET_REVIEW.md` — 29 verified `$0` candidates across CraftPix, Kenney, OpenGameArt, GameDev Market).
  - Acquired & verified CC0 / CC-BY real bitmap pixel-art sheets (`197 KB` total in `public/assets/external/havenfall/`: `hyptosis_castle_town.png`, `ansimuz_town_sprites.png`, `kenney_tiny_town.png`, `wildlife_chicken_walk.png`, `wildlife_fox.png`, `wildlife_deer.png`) + registered named sub-frames in `src/assets/Wave2HavenfallManifest.ts`.
  - Replaced 100% of primitive geometric buildings/walls/stalls/fountain in `HavenfallRenderer.ts` with real illustrated pixel-art sprites (Inn, Guild Hall, Forge Workshop, Cottages, 4 Market Stalls, Stone Battlements, Watchtowers, Portcullis Gate Arch, Stone Fountain, Cainos Oaks, Pines, Iron Lamps, Benches, Stone Well, and animated Wildlife).
  - Built Visual Approval Gate `?preview=havenfall-v2` (`HavenfallV2PreviewScene.ts`) with `FULL TOWN` + `SPRITE GALLERY` modes; verified 0 console errors, 0 failed HTTP requests (50/50 HTTP 200), 26/26 unit tests PASS, and live gameplay visual check PASS.
- [x] **AS-006 — Emerald Deepwood (Open World Forest Environment & Exploration Design)**
  - Created data-driven 6-area `64×64` layout & 3 reconnecting exploration routes (`src/config/emeraldDeepwoodLayout.ts`) + hybrid handcrafted/seeded generator (`src/world/EmeraldDeepwoodGenerator.ts`) for Field T1 while preserving `FieldMazeGenerator.ts` for Floor 2+.
  - Built 100% real pixel-art renderer (`src/world/EmeraldDeepwoodRenderer.ts`, `src/assets/EmeraldDeepwoodManifest.ts`) with strict integer scales (`1×`/`2×`, `NEAREST`), passable oak canopies, Crystal Creek waterfall + animated water + walkable stone bridge, Abandoned Camp live campfire, Ancient Ruins sanctuary, and patrolling Deer/Fox wildlife.
  - Built development-only preview `?preview=emerald-deepwood` (`EmeraldDeepwoodPreviewScene.ts`) with 6 POI quick-jump cameras + Day/Night/Rain/Fog/Collisions toggles.
  - Verified: `typecheck` PASS, **29/29 unit tests PASS** (6 suites, +3 new BFS/route/bridge tests), `build` PASS, **production browser verification PASS** (0 console errors, 0 failed HTTP requests, all 6 POIs + live Havenfall→Field→Save/Reload verified).
- [x] **AS-007 — Persistent World Foundation (WorldManager + WorldStateStore + RegionRegistry + Save v3)**
  - Created Phaser-free persistent world architecture: `RegionTypes.ts`, `RegionRegistry.ts` (stable `havenfall`/`emerald_deepwood` IDs, FNV-1a deterministic seed derivation, legacy aliases), `WorldStateStore.ts` (deep-cloned snapshots, deduplicated entity IDs), and `WorldManager.ts` (Scene-independent lifecycle).
  - Implemented `WorldSaveSchema.ts`, `WorldSaveValidator.ts`, `WorldSaveMigration.ts` (idempotent `v1/v2 → v3` migration preserving all player progression & `openedChests`), and upgraded `SaveSystem.ts` to atomic `_tmp` + `_backup` writes with backup recovery and no silent wipe on corrupt/future saves.
  - Integrated Region persistence into `TitleScene.ts`, `ZoneManager.ts` (deterministic `regionSeed`, container persistence, POI discovery), and `GameScene.ts` (containers, resources, unique enemies, unlocked paths).
  - Verified: `typecheck` PASS, **43/43 unit tests PASS** (11 suites, +5 new AS-007 suites), `build` PASS, **8/8 production browser smoke test checkpoints PASS** (0 console errors, 0 failed HTTP requests).
- [x] **AS-008 — World Clock & Living NPC Schedule System (Save Schema v4)**
  - Implemented Phaser-independent authoritative `WorldClock.ts` (integer minutes, `1 real min = 5 game min`, Dawn/Day/Sunset/Night, pause/resume, bounded 12h offline advancement) owned by `WorldManager.ts`, with HUD pill `#as-world-clock` in `UIScene.ts` and live day/night phase sync in `GameScene.ts` / `ZoneManager.ts`.
  - Upgraded persistence to Save Schema **v4** (`v1/v2/v3 → v4` migration, clock validation, corrupt clock rejection).
  - Created 4 authored, collision-validated 24h Havenfall NPC schedules (`NpcScheduleDefinitions.ts`, `NpcScheduleValidator.ts`, `NpcScheduleManager.ts`, `TownScheduleNpc.ts`) for Blacksmith, Guild Receptionist, Innkeeper, and Town Guard with waypoint walking, interaction pause/resume, and offline position reconciliation.
  - Verified: `typecheck` PASS, **53/53 unit tests PASS** (15 suites, +4 new AS-008 suites), `build` PASS, **8/8 production browser smoke test checkpoints PASS** (0 console errors, 0 failed HTTP requests).
- [ ] **AS-009 (Next)** — Awaiting developer approval of AS-008 before proceeding.
