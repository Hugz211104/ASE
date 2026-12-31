# AETHER SPIRE — REGION REGISTRY (AS-007)

**Source of Truth:** [RegionRegistry.ts](file:///d:/projectSAO/src/world/RegionRegistry.ts), [RegionTypes.ts](file:///d:/projectSAO/src/world/RegionTypes.ts)

## 1. Registered Regions

| Stable ID | Display Name | Zone / Floor | Dimensions | Generator | Neighbors | Entry Points | POIs |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| `havenfall` | Havenfall | `TOWN` / `1` | `30×24` | `handcrafted_town` | `emerald_deepwood` | `center (15,14)`, `north_gate (15,3)` | 7 districts |
| `emerald_deepwood` | Emerald Deepwood | `FIELD` / `1` | `64×64` | `hybrid_emerald_deepwood` | `havenfall` | `south_gate (32,60)`, `north_boss_gate (32,4)` | 6 areas |

## 2. Deterministic Seed Derivation

- **Algorithm:** 32-bit **FNV-1a** (`deriveRegionSeed(worldSeed, regionId)`), hashing `"${worldSeed >>> 0}::${regionId}"` with offset basis `0x811c9dc5` and prime `0x01000193` (clamped to `1` if zero).
- **Guarantee:** Identical `(worldSeed, regionId)` always produces the identical `regionSeed`. Once initialized, `regionSeed` is persisted in `RegionPersistentState` and reused on every revisit & reload.

## 3. Validation & Legacy Aliases

- Rejects duplicate IDs, non-`snake_case` IDs, non-positive dimensions, empty/out-of-bounds entry points, and unknown neighbor/target references.
- **Explicit Legacy Aliases:** `TOWN` / `town` / `havenfall_town` → `havenfall`; `FIELD_1` / `field_1` / `emerald_forest` → `emerald_deepwood`.
- Renaming a Region's display `name` never alters its stable `id` or invalidates saves.
