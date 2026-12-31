# AETHER SPIRE — HAVENFALL ART DIRECTION (AS-005)

## 1. Visual Identity & Mood

Havenfall is the warm, welcoming medieval-fantasy sanctuary at the foot of the Aether Spire — contrasting peaceful timber-and-stone craftsmanship against the mysterious wilds beyond the North Town Gate.

- **Grid & Rendering:** Native `32 × 32 px` base tile grid, crisp nearest-neighbor (`pixelArt: true`, `roundPixels: true`, `antialias: false`), zero blurry upscaling.
- **Architectural Palette:**
  - **Adventurer Inn:** Deep terracotta roof (`#7c2d12`), golden trim (`#f59e0b`), cream plaster walls (`#d6c7b2`), warm amber windows (`#fef08a`).
  - **Adventurer Guild:** Royal slate-blue roof (`#1e3a5f`), sky trim (`#38bdf8`), cool stone walls (`#cbd5e1`), gold crest accent (`#facc15`).
  - **Blacksmith Forge:** Charcoal slate roof (`#334155`), ember-orange trim (`#f97316`), dark masonry walls (`#64748b`), warm hearth glow.
  - **Residential Cottages:** Distinct terracotta-orange (West) and cool slate-grey (East) silhouettes to prevent visual repetition.
  - **Market Street Stalls:** Alternating hand-painted canvas stripes (crimson/cream, cobalt/cream, emerald/cream, amber/cream) with produce/goods trays.

## 2. Depth Sorting & Layering Conventions

Implemented in [HavenfallRenderer.ts](file:///d:/projectSAO/src/world/HavenfallRenderer.ts):

| Layer | Phaser Depth | Elements |
| :--- | :--- | :--- |
| Ground & Plaza Curbs | `DEPTH.floor` (`0`) to `DEPTH.landmark` (`5`) | Base terrain `RenderTexture`, plaza stone borders & central ring |
| Props & Building Walls | `DEPTH.landmark + 1..2` (`6..7`) & `DEPTH.wall + 1` (`11`) | Flower beds, benches, fences, quest board, crates, building wall bases, gate towers |
| Entities | `DEPTH.entity` (`20`) | Player, Blacksmith NPC, ambient actors |
| Overhead Eaves & Arch | `DEPTH.entity + 3..4` (`23..24`) | Pitched building roofs/chimneys & Town Gate overhead wooden arch (player walks cleanly under/behind) |
| Warm Illumination | `DEPTH.entity + 2` (`22`, `ADD` blend) | 8 street lamp warm light pools & hearth glow that pop naturally during Dusk/Night |
| Weather & Ambient VFX | `DEPTH.vfx` (`30+`) | Managed by `WeatherSystem` + `AmbientVfxManager` (`havenfall` profile) |

## 3. Asset Provenance & Licensing Compliance

- Uses only approved runtime assets already present in `public/assets/generated/` and `public/assets/external/` (AS-003 Wave 1) plus clean procedural pixel-aligned Phaser primitives.
- Zero new external packs downloaded; zero AI upscaling or recoloring applied to `aamatniekss` assets; `RawAssets/` remains excluded from Git.

## 4. Visual Verification & Remaining Polish Notes

Verified via `?preview=havenfall` ([HavenfallPreviewScene.ts](file:///d:/projectSAO/src/scenes/HavenfallPreviewScene.ts)) and live production build (`vite preview`):
- All 7 districts, Day/Dusk/Night lighting, Rain/Fog overlays, and Collision boundaries verified with 0 console errors and 0 failed requests.
- **Minor non-blocking polish items noted for future pass:**
  1. Preview `FIT` mode currently centers inside `setBounds`, leaving right/bottom margin on wide viewports when zoomed out.
  2. Roof sign text (`INN`, `GUILD`, `FORGE`) is small when zoomed out to full-town overview (readable at `1X` gameplay zoom).
  3. At default Town spawn, the top-left HUD status panel slightly overlaps the `THỢ RÈN` world label behind it until the player moves.
