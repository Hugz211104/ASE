# AETHER SPIRE — WORLD STATE SCHEMA (AS-007)

**Schema Version:** `WORLD_SCHEMA_VERSION = 3` (`SAVE_VERSION = 3`)  
**Source of Truth:** [WorldSaveSchema.ts](file:///d:/projectSAO/src/world/persistence/WorldSaveSchema.ts), [RegionTypes.ts](file:///d:/projectSAO/src/world/RegionTypes.ts)

## 1. Architecture Diagram & Ownership Rules

```mermaid
flowchart TD
  SS["SaveSystem (Atomic localStorage + _tmp + _backup)"]
  WM["WorldManager (Lifecycle Coordinator, Scene-Independent)"]
  WSS["WorldStateStore (Authoritative In-Memory State, Deep-Cloned Snapshots)"]
  RR["RegionRegistry (Immutable RegionDefinitions + FNV-1a Seed Derivation)"]
  ZM["ZoneManager & GameScene (Phaser Runtime Renderer / Gameplay)"]

  SS <-->|"SaveSnapshot v3 (player + worldState)"| WM
  WM --> WSS
  WM --> RR
  ZM -->|"enterZone / recordDiscovery / recordOpenedContainer"| WM
```

### Ownership Rules
1. **Phaser Isolation:** `WorldSaveData` and `RegionPersistentState` contain **only JSON-serializable primitives, arrays, and plain records** — never Phaser `Scene`, `GameObject`, `Body`, `Texture`, `Timer`, callbacks, or DOM references.
2. **Immutable vs. Mutable Split:** Static map metadata (`RegionDefinition`) lives in `RegionRegistry`; mutable per-save progress (`RegionPersistentState`) lives in `WorldStateStore`.
3. **No Duplication of Player/Inventory Data:** `SaveSnapshot.worldState` stores persistent world/region state alongside existing `InventorySystem` fields (`equipped`, `bag`, `stashedMaterials`, `tripMaterials`, `runes`, `talents`, `learnedSkills`, `stats`).

## 2. Schema Contracts

```ts
export interface WorldSaveData {
  schemaVersion: number; // 3
  metadata: {
    saveId: string;
    worldSeed: number;
    createdAt: number;
    updatedAt: number;
    lastPlayedAt: number;
  };
  world: {
    discoveredRegionIds: string[];
    unlockedRegionConnections: string[];
    worldFlags: Record<string, boolean>;
  };
  playerLocation: {
    regionId: string;
    x: number;
    y: number;
  };
  regions: Record<string, RegionPersistentState>;
  progression: {
    maxUnlockedFloor: number;
    totalDiscoveries: number;
    totalUniqueDefeats: number;
  };
}

export interface RegionPersistentState {
  regionId: string;
  regionSeed: number;
  discovered: boolean;
  discoveredPOIs: string[];
  openedContainers: string[];
  depletedResourceNodes: string[];
  defeatedUniqueEnemies: string[];
  clearedEncounters: string[];
  unlockedPaths: string[];
  worldFlags: Record<string, boolean>;
}
```
