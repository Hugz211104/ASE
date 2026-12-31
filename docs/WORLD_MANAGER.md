# AETHER SPIRE — WORLD MANAGER (AS-007)

**Source of Truth:** [WorldManager.ts](file:///d:/projectSAO/src/world/WorldManager.ts), [WorldStateStore.ts](file:///d:/projectSAO/src/world/WorldStateStore.ts)

## 1. Responsibilities & Boundaries

- **Owns:** `WorldStateStore` lifecycle (`UNINITIALIZED → INITIALIZING → READY → SAVING → READY → DISPOSED`), active `regionId`, dirty tracking, and snapshot export for `SaveSystem`.
- **Does NOT Own:** Phaser rendering (`WorldRenderer`), map generation (`WorldMapGenerator`), or audio/VFX (`AmbientVfxManager`).
- **Scene Shutdown Safety:** `GameScene.cleanup()` and `ZoneManager.clearZone()` never destroy or reset `WorldManager`. Persistent world state survives all Scene transitions, Pause/Return to Title, and restarts.

## 2. Key Public API

- `initializeNewWorld(seed?)` — Creates fresh persistent world state.
- `hydrateFromSave(worldData?)` — Restores validated `WorldSaveData` from `SaveSystem`.
- `ensureInitialized(seed?)` — Idempotent guard; never overwrites an already-hydrated world.
- `enterRegion(regionIdOrAlias)` / `enterZone(zone, floor)` — Marks Region discovered and returns `{ definition, state }` including its persisted deterministic `regionSeed`.
- `recordDiscovery`, `recordOpenedContainer`, `recordDepletedResource`, `recordUniqueEnemyDefeat`, `recordClearedEncounter`, `recordUnlockedPath`, `updatePlayerLocation`.
- `exportWorldSave()` — Returns deep-cloned serializable `WorldSaveData` and clears dirty flag.

## 3. Future Extension Points (Unimplemented by Design)

Clean hooks for upcoming milestones without speculative abstractions:
- **AS-008 (WorldClock / NPC Schedule / Offline Sim):** Extend `WorldSaveData.metadata` or add optional `clock` block in schema v4.
- **AS-009 (Monster Ecology):** Store per-habitat population records under `RegionPersistentState`.
- **AS-010 (Dynamic World Events):** Track active/completed event IDs via `world.worldFlags` or dedicated `events` field.
