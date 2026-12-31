# AETHER SPIRE — EMERALD DEEPWOOD ART DIRECTION (AS-006)

## 1. Visual Standard & Pixel Hygiene

- **100% Real Bitmap Pixel Art:** Every visible landmark, tree, rock, mushroom, log, waterfall, river tile, bridge, camp shelter, crate, barrel, ruin pillar, statue, arch, and wildlife actor is rendered from verified transparent PNG spritesheets — **zero geometric placeholder scenery**.
- **Strict Integer Scaling:** All `32×32` native sheets (`Cainos`, `Hyptosis`, `Stealthix 32px slices`, `LPC Wildlife`) render strictly at `scale = 1`; `16×16` native sheets (`ansimuz`) render strictly at `scale = 2`, with `FilterMode.NEAREST` and `Math.round()` world coordinates.

## 2. Visual Layer & Depth Architecture

Implemented in [EmeraldDeepwoodRenderer.ts](file:///d:/projectSAO/src/world/EmeraldDeepwoodRenderer.ts):

| Layer | Phaser Depth | Visual Elements |
| :--- | :--- | :--- |
| Base Terrain & Water | `DEPTH.floor` (`0`) to `DEPTH.floor + 3` (`3`) | Grass/dirt/stone `RenderTexture`, Stealthix water channel tiles, animated `w1_env_river` surface strips |
| Ground Props & Bridge | `DEPTH.landmark` (`5`) to `DEPTH.landmark + 3` (`8`) | Stone bridge, rune altar, boulders, logs, mushrooms, signposts, crates/barrels, waterfall & animated ripples, campfire flame |
| Solid Vertical Props | `DEPTH.wall + 2` (`12`) | Ruin pillars, goddess statue, rune monolith, camp shelter canopy |
| Actors & Wildlife | `DEPTH.entity - 1` (`19`) & `DEPTH.entity` (`20`) | Patrolling Deer & Fox, Player, existing Monster Camps |
| Overhead Canopy & Arches | `DEPTH.entity + 3..4` (`23..24`) | Large oak & pine canopies, mossy stone entrance & ruin archways (player walks cleanly behind/under) |
| Atmosphere & Weather | `DEPTH.vfx` (`30+`) | Existing `WeatherSystem` + `AmbientVfxManager` using `environmentProfiles.emerald_deepwood` (Day pollen, Dusk/Night fireflies, Rain, Fog) |

## 3. Collision vs. Visual Separation

- **Large Trees:** Only a single `1×1` trunk tile (`DEEPWOOD_LANDMARK_SOLIDS`) is solid; the entire upper canopy at `DEPTH.entity + 3` is passable.
- **Ancient Ruins:** Only the 4 pillar bases and statue plinth are solid; North/South archways (`x: 31..33`) remain wide open.
- **Crystal Creek:** Water channel tiles (`x: 49..52, y: 26..46`) are solid, while the bridge tiles (`y: 35..37`) are explicitly walkable.
