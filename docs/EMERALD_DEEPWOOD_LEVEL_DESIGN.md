# AETHER SPIRE — EMERALD DEEPWOOD LEVEL DESIGN (AS-006)

## 1. Region Dimensions & Hybrid Architecture

- **Dimensions:** Kept the existing `64 × 64` tile grid (`2048 × 2048 px` at `32 × 32 px` native tiles), providing generous `14×14` to `18×18` tile clearings for each of the 6 areas with zero performance or save-schema regression.
- **Hybrid Generation ([EmeraldDeepwoodGenerator.ts](file:///d:/projectSAO/src/world/EmeraldDeepwoodGenerator.ts)):**
  - Active for **Field T1 (`floor === 1 && biomeId === 'emerald_forest'`)**.
  - **Preserves [FieldMazeGenerator.ts](file:///d:/projectSAO/src/world/FieldMazeGenerator.ts)** untouched for Floor 2+ dungeons and other biomes.
  - **Handcrafted:** All 6 major areas, 3 reconnecting exploration routes, Crystal Creek water channel & bridge, Ancient Ruins stone terrace, Abandoned Camp, and South/North gates.
  - **Deterministic Seeded Procedural Details (`customSeed`):** Organic secondary dirt footpaths, resource spots (6 ore, 5 herbs, 2 chests, 2 shrines), and 5 habitat-placed existing monster camps — guaranteed never to block routes or alter POI positions.

## 2. Six Handcrafted Areas

Source of truth: [emeraldDeepwoodLayout.ts](file:///d:/projectSAO/src/config/emeraldDeepwoodLayout.ts)

| # | Area | Center Tile | Access Tile (BFS) | Key Landmarks & Role |
| :---: | :--- | :---: | :---: | :--- |
| **A** | **Forest Entrance** | `(32, 56)` | `(32, 58)` | Mossy stone entrance archway, East/West wooden signposts, wooden notice board, framing oaks right north of Havenfall South Gate `(32, 60)` |
| **B** | **Green Meadow** | `(32, 42)` | `(32, 44)` | Sunlit open clearing, Giant Central Meadow Oak (trunk solid at `36,40`, canopy passable), boulders, fallen log, patrolling Woodland Deer |
| **C** | **Ancient Woods** | `(14, 20)` | `(16, 22)` | Dense oak & tall pine canopy, red forest mushrooms, ancient rune monoliths, patrolling Woodland Fox, Elite Grove camp |
| **D** | **Crystal Creek** | `(50, 35)` | `(47, 36)` | Tall cascading waterfall at `(50, 25)`, animated river channel (`x: 49..52, y: 26..46`), explicitly traversable stone bridge (`y: 35..37`), riverbank boulders |
| **E** | **Abandoned Camp** | `(14, 43)` | `(16, 45)` | Weathered camp shelter canopy, live flickering campfire flame, wooden crates, barrels, fallen logs, forgotten chest |
| **F** | **Ancient Ruins** | `(32, 15)` | `(32, 18)` | Stone sanctuary terrace (`x: 26..38, y: 11..19`), central rune altar, ancient goddess statue, 4 intact/ruined stone pillars, mossy North/South archways leading to North Boss Gate `(32, 4)` |

## 3. Three Reconnecting Exploration Routes

All 3 routes are verified 100% connected and BFS-reachable from South Gate `(32, 60)` in [emeraldDeepwoodLayout.test.ts](file:///d:/projectSAO/src/config/emeraldDeepwoodLayout.test.ts):

1. **Main Forest Trail:** `(32, 60) → (32, 54) → (32, 43) → (32, 30) → (32, 16) → (32, 4)`
2. **Western Camp & Ancient Woods Route:** `(32, 55) → (22, 52) → (14, 44) → (13, 32) → (14, 20) → (23, 16) → (32, 15)`
3. **Eastern Crystal Creek & Ruins Route:** `(32, 43) → (43, 43) → (47, 36) → [Bridge] → (54, 36) → (53, 24) → (43, 16) → (32, 15)`
