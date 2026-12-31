# AETHER SPIRE — SYSTEM ARCHITECTURE OVERVIEW

## Layer Separation

1. **Persistent Domain Layer (Phaser-Free, Deterministic, Unit-Tested in Node):**
   - `src/world/RegionTypes.ts` & `src/world/RegionRegistry.ts` — Immutable Region definitions & FNV-1a seed derivation.
   - `src/world/WorldStateStore.ts`, `src/world/WorldClock.ts`, `src/world/npc/`, `src/world/ecology/`, `src/world/events/` & `src/world/WorldManager.ts` — Authoritative in-memory world state, integer-minute WorldClock (with bounded 12h offline catch-up), Havenfall NPC schedule simulator, Monster Ecology & Habitat Simulation, and deterministic Dynamic World Events independent of Phaser Scene lifecycles.
   - `src/world/persistence/` (`WorldSaveSchema`, `WorldSaveValidator`, `WorldSaveMigration`) & `src/core/SaveSystem.ts` — Versioned v6 atomic `localStorage` persistence with automatic v1/v2/v3/v4/v5 → v6 migration & backup recovery.
   - `src/items/InventorySystem.ts` & `InventorySerializer.ts` — Player progression, gear, runes, skills, talents & materials.
2. **World Generation & Presentation Layer (Phaser 3.90):**
   - `src/world/WorldMapGenerator.ts`, `EmeraldDeepwoodGenerator.ts`, `FieldMazeGenerator.ts` — Pure grid generation.
   - `src/world/WorldRenderer.ts`, `HavenfallRenderer.ts`, `EmeraldDeepwoodRenderer.ts` — Crisp integer-scale pixel-art rendering.
   - `src/world/WeatherSystem.ts`, `AmbientVfxManager.ts`, `src/audio/AmbientAudioController.ts` — Environment profiles, weather & crossfading audio.
3. **Scene & Gameplay Orchestration Layer:**
   - `BootScene` → `TitleScene` → `GameScene` + `UIScene`, coordinated via `EventBus` and `ZoneManager`.
   - Development previews (`?preview=wave1`, `?preview=havenfall-v2`, `?preview=emerald-deepwood`) isolated from `SaveSystem`.
