# AETHER SPIRE — PERSISTENT REGION SYSTEM (AS-007)

**Integrated Modules:** [ZoneManager.ts](file:///d:/projectSAO/src/world/ZoneManager.ts), [GameScene.ts](file:///d:/projectSAO/src/scenes/GameScene.ts), [TitleScene.ts](file:///d:/projectSAO/src/scenes/TitleScene.ts), [WorldManager.ts](file:///d:/projectSAO/src/world/WorldManager.ts)

## 1. Persistent Entity Rules

| Action | Stable Entity ID Format | Persisted Field | Restored on Re-entry / Reload? |
| :--- | :--- | :--- | :---: |
| Region Visit | `havenfall`, `emerald_deepwood` | `discovered`, `discoveredRegionIds` | Yes + deterministic `regionSeed` |
| Landmark / POI Discovery | `deepwood:forest_entrance`, `deepwood:ancient_ruins`, etc. | `discoveredPOIs` | Yes (no duplicate toast) |
| Treasure Container | `chest:${tx},${ty}` | `openedContainers` | Yes (stays visually open & non-lootable) |
| Harvested Resource | `ore:${tx},${ty}`, `herb:${tx},${ty}` | `depletedResourceNodes` | Recorded in persistent state (normal respawn kept unchanged for now) |
| Unique Enemy / Boss | `elite:f${floor}:${kind}`, `boss:floor_${floor}` | `defeatedUniqueEnemies` | Yes (normal mob camps still respawn) |
| Cleared Elite Encounter | `elite_camp:f${floor}` | `clearedEncounters` | Yes |
| Unlocked Floor / Path | `floor_${floor + 1}` | `unlockedPaths` | Yes |

## 2. Region Load Flow

1. `ZoneManager.buildZoneNow()` calls `WorldManager.enterZone(zone, floor)` → resolves stable `regionId`, marks Region discovered, returns persisted `regionSeed`.
2. `generateWorldMap(zone, floor, biomeId, regionCtx?.state.regionSeed)` regenerates the exact same map layout using the saved deterministic seed.
3. `HarvestManager` checks `WorldManager.isContainerOpened(regionId, 'chest:tx,ty')` alongside legacy `InventorySystem.isChestOpened()` so opened chests remain open across region visits and browser reloads.
4. `ZoneManager.checkPoiDiscoveries(player)` detects proximity to `RegionDefinition.pois` and records discoveries idempotently.
