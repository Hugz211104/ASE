# Aether Spire — World Map Implementation Report

## 1. Overview
Implemented an original pixel-art World Map background, transparent pixel-art marker icon pipeline, and a fully interactive, data-driven `WorldMapOverlay` integrated into `UIScene` and `EventBus`.

## 2. Generated Assets (`public/assets/worldmap/`)
- `world_map_background.png` (`2048×1152` PNG, nearest-neighbor upscaled from `1344×756` 16:9 generated pixel art — zero embedded text, UI, or watermarks). Depicts **Havenfall** (fortified coastal settlement with fountain plaza, red/blue-roofed cottages, smoking blacksmith, north gate, market stalls, and glowing cyan waystone arch) connected via stone bridges to **Emerald Deepwood** (waterfall cliff, crystal creek, ancient ruins altar, adventurer camp, and five dirt clearings) surrounded by uncharted clouds and mountain silhouettes.
- `marker_region.png`, `marker_player.png`, `marker_teleport.png`, `marker_camp.png`, `marker_treasure.png`, `marker_event.png`, `marker_dungeon.png` (`24×24` RGBA PNG transparent pixel icons generated via `tools/gen_worldmap_markers.py`).

## 3. Architecture & Data Integration
- **`src/ui/worldmap/WorldMapModel.ts`** *(pure, Phaser-free)*:
  - Reads dynamically from `RegionRegistry`, `RegionPersistentState`, and `WorldEventManager` active events (zero hardcoded fictional region names).
  - Computes discovery %, hidden vs discovered POIs, current player region marker, bidirectional neighbor road edges, active event badges, and travel eligibility (`canTravel`).
  - Clamps pan/zoom transforms safely (`[0.85, 2.4]`).
- **`src/ui/WorldMapOverlay.ts`** + **`src/ui/worldmap/worldmap.css`**:
  - Header with title, current region subtitle, live `WorldClock` day/time, player level, and close button.
  - Pannable/zoomable 16:9 viewport with `image-rendering: pixelated`, SVG connection lines, discovered POI markers, region markers, animated player pulse & event badges.
  - Right sidebar (collapses to bottom drawer `<= 900px`) showing selected region metadata, discovery progress, active AS-010 world events, discovered/hidden landmarks, and Travel button emitting `world:travel` into the existing `ZoneManager`.
  - Footer legend, `+`/`−`/Reset zoom controls, and Back button.

## 4. Controls & Lifecycle
- **Shortcut**: **`N`** (chosen because **`M`** is already bound to Mute in `UIScene.ts`) + clickable **`🗺 BẢN ĐỒ [N]`** HUD button under the world clock.
- **Navigation**: Click region marker to select, drag to pan, mouse wheel or `+`/`−` buttons to zoom, `Arrow` keys to cycle regions, `Enter` to travel when accessible, `Esc`/`N` to close.
- **Safety**: Pauses `GameScene`, `WorldClock`, and audio while open; restores cleanly on close; removes all DOM/keyboard/clock listeners on `SHUTDOWN`.

## 5. Verification
- `npm.cmd run check`: **Pass** (`typecheck` → `lint` 129 non-test `.ts` files → `test` **26/26 files, 78/78 tests** → `build`).
- Added unit tests in `src/ui/worldmap/WorldMapModel.test.ts`.
