# AETHER SPIRE — HAVENFALL LEVEL DESIGN (AS-005)

## 1. Map Dimensions & Architectural Decision

- **Dimensions:** Kept the existing `30 × 24` tile grid (`960 × 768 px` at `32 × 32 px` native tile size).
- **Justification:** An evaluation of the existing `30 × 24` layout confirmed all seven distinct districts fit comfortably with generous navigable corridors (`2–3` tiles wide) while preserving 100% of existing gameplay interaction coordinates (`fountain`, `blacksmith`, `teleportGate`, `spawnCenter`, `spawnFromNorth`, `northExit`) without enlarging map memory or breaking save/spawn compatibility.

## 2. Seven Handcrafted Districts

Source of truth: [havenfallLayout.ts](file:///d:/projectSAO/src/config/havenfallLayout.ts)

| # | District | Landmark / Footprint (Tile Rect) | Access Tile (BFS-Verified) | Role & Atmosphere |
| :--- | :--- | :--- | :--- | :--- |
| A | **Central Plaza** | `x: 10..20, y: 8..16` (Fountain at `15, 12`) | `(15, 14)` | Primary visual hub; concentric stone curbs, benches, flower beds, 4 corner street lamps |
| B | **Adventurer Guild** | `guild_hall` at `x: 21..26, y: 2..4` (`6×3`) | `(23, 6)` | NE sapphire-roofed Guild Hall, exterior Quest Board, banners, outdoor seating |
| C | **Blacksmith District** | `blacksmith_forge` at `x: 2..5, y: 8..10` (`4×3`) | `(8, 10)` | West wing slate forge with glowing hearth, storage crates, wood/ore piles behind existing Blacksmith NPC `(8, 10)` & anvil `(9, 10)` |
| D | **Market Street** | 4 striped stalls at `x: 10..11` & `18..19`, `y: 18, 20` | `(15, 19)` | South cobblestone promenade with colorful striped awnings (crimson, cobalt, emerald, amber), barrels & crates |
| E | **Residential District** | `cottage_sw` (`3..6, 18..20`) & `cottage_se` (`23..26, 18..20`) | `(8, 19)` | SW terracotta cottage & SE slate-blue cottage with distinct roof palettes, wooden garden fences, and flower beds |
| F | **Adventurer Inn** | `inn_hall` at `x: 3..7, y: 2..4` (`5×3`) | `(5, 6)` | NW warm amber-lit tavern/inn with stone chimney, swinging sign, and outdoor bench seating |
| G | **Town Gate** | Watchtowers at `(12..13, 1)` & `(17..18, 1)` + overhead arch | `(15, 3)` | North stone fortification framing the `x: 14..16` road into Emerald Deepwood |

## 3. Pathways & Navigation Guarantees

- **Primary North–South Avenue:** `x: 14..16` from Town Gate `(y: 0)` through Central Plaza `(y: 8..16)` down Market Street `(y: 17..22)`.
- **East–West Wings:** Paved stone courtyards and dirt connectors linking Central Plaza to Blacksmith District `(8, 10)` and Teleport Gate `(22, 10)`.
- **Secondary District Walkways:** Dedicated dirt paths connecting Adventurer Inn `(4..13, 5..6)`, Adventurer Guild `(17..25, 5..6)`, and SW/SE Residential Cottages (`y: 16..20`).
- **Collision & Reachability:** `collectHavenfallSolidTiles()` stamps all 5 building footprints, 4 market stalls, and 4 gate tower tiles into `map.solidGrid`. Automated BFS tests in [havenfallLayout.test.ts](file:///d:/projectSAO/src/config/havenfallLayout.test.ts) prove 100% reachability from `spawnCenter (15, 14)` to every critical interaction coordinate and all 7 district entrances.
