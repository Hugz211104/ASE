# Aether Spire — Scenic World Audit (`SCENIC_WORLD_AUDIT.md`)

Date: 2027-01-02  
Base Commit: `96d9609` (`main`) → Branch: `feature/scenic-world-final-polish`  
Baseline Verification: `npm run check` PASS (`tsc --noEmit`, hygiene lint, Vitest, Vite build) using Node 22.

## 1. Methodology
Inspected live rendered screenshots of all six scenic regions at `http://127.0.0.1:5173/?preview=scenic-regions` (headless Brave + SwiftShader, `1280×800`), audited all scenic rendering modules (`ScenicTilemapLayout.ts`, `ScenicTilemapRenderer.ts`, `ScenicRegionsRendererA.ts`, `ScenicRegionsRendererB.ts`, `ScenicGoldenwindRenderer.ts`, `EmeraldDeepwoodRenderer.ts`, `ScenicTilesetManifest.ts`, `ScenicLivingEvents.ts`), and verified lighting integration against `ZoneManager.ts` and `HavenfallRenderer.ts`.

Baseline console/network health: `0` console errors, `0` failed requests.

## 2. Systemic Technical & Visual Issues Identified

1. **Subpixel WebGL texture bleeding on `stealthix` tiles**
   - Adjacent `dirt` and `water` tiles in `stealthix_nature_*.png` bleed 1px cyan/blue vertical seams onto dirt roads in **Goldenwind Plains** and **Frostveil Highlands**.
2. **`cainos_stone_ground.png` mis-indexed frame slicing**
   - `ScenicTilesetManifest.ts` registered `st_0..7` at naive 32×32 offsets from `(0,0)`, sampling beveled borders and alpha cutouts from the atlas.
   - Result: visible sky/background holes and dotted seam artifacts across **Aetherfall's royal plaza** and **Luminara Grove's stone avenues**.
3. **Blocky 90° flat-blue shorelines & excessive floor GameObjects**
   - `ScenicTilemapRenderer.ts` draws water edges using `scene.add.rectangle` cyan strips around raw 32×32 grid tiles instead of rounded organic multi-tone pixel shorelines.
   - Every 64×40 scenic map emits ~3,500 individual floor/detail Phaser GameObjects. Baking the static terrain layer to a single `NEAREST`-filtered canvas texture eliminates all tile seams and drastically reduces draw overhead.
4. **Harsh dungeon-wall rims on natural plateaus**
   - `wall_top_edge` (`cainos_wall_tiles.png`) draws thin grey architectural wireframes around organic dirt/grass plateaus in Sakura, Frostveil, Goldenwind, and Luminara.
   - **Frostveil Highlands** north ridge renders as a flat grey concrete retaining wall instead of a sculpted alpine mountain ledge.
5. **Broken live-gameplay WorldClock lighting sync**
   - `ScenicRegionsRendererA.ts` (`addScenicGlow`) stores only `scDayAlpha`/`scNightAlpha`.
   - In live gameplay (`GameScene` → `ZoneManager.ts` → `updateHavenfallLighting()`), the renderer reads `hfGlowDayAlpha`/`hfGlowNightAlpha`. Consequently, glowing lanterns, crystals, mushrooms, and hearths inside playable scenic zones do not dynamically respond to the `WorldClock` day/night cycle.

## 3. Per-Region Baseline Findings

| Region | Key Shortcomings Observed in Baseline Screenshots |
| :--- | :--- |
| **Luminara Grove** | Muddy olive-green daytime grass tint; small `sacred_world_tree` perched on a bare stone strip; only 4 isolated glowing mushrooms; sparse empty NW & NE plateaus; weak lagoon glow contrast and sparse fireflies; broken stone slab seams. |
| **Aetherfall** | Flat grey brick cliff bases lacking tapered rocky undersides or hanging vines; sparse duplicated cloud sprites over a plain linear gradient sky; exposed bottom edges on waterfalls; broken alpha holes across the stone plaza; bare satellite crystal islands. |
| **Sakura Valley** | Uniform single-scale polka-dot sakura trees lacking canopy clusters or depth variety; misaligned stone block protruding left of the Moon Bridge; bare pagoda terrace lacking shrine detail and foreground life; blocky river corners. |
| **Frostveil Highlands** | Blinding flat-white snow ground lacking sculpted blue-white contour shading; excessive dark brown `rock_cairn` pebble spam across snow; harsh vertical seam across the Frozen Mirror Lake; missing ambient falling snowflakes; flat grey north wall. |
| **Goldenwind Plains** | Static windmill sails; isolated haystack wheat patches instead of rich golden wheat fields; visible vertical cyan seam bleeds along dirt roads; blocky pond/brook shoreline. |
| **Emerald Deepwood** | Static Hyptosis waterfall tiles above Crystal Creek with a hard cliff lip; lacks animated surface ripples, gentle wildflowers, and dynamic night glow wiring; `EmeraldDeepwoodPreviewScene` lacks a return button to the unified 6-region showcase. |

## 4. Planned Remediation
1. Integrate verified free pixel-art packs (Ninja Adventure CC0, Heosphorus Animated Waterfalls, CraftPix Free Sky with Clouds) with full provenance in `EXTERNAL_ASSET_MANIFEST.md`.
2. Build `ScenicTerrainBaker.ts` to bake each 64×40 map's static ground, rounded multi-tone shorelines, natural cliff lips, alpine snow ridges, and Aetherfall's tapered craggy island undersides into a single crisp `NEAREST` canvas texture.
3. Build `ScenicAtmosphere.ts` unifying `scDayAlpha`/`scNightAlpha` and `hfGlowDayAlpha`/`hfGlowNightAlpha`, animated 8-frame waterfalls, drifting particle ribbons, swaying flora, fluttering banners, and Aetherfall's parallax sky layers.
4. Rebuild **Luminara Grove** and **Aetherfall** first as the visual benchmarks, then bring **Sakura Valley**, **Frostveil Highlands**, **Goldenwind Plains**, and **Emerald Deepwood** up to the same cohesive quality bar.
5. Verify every region in headless Brave (overview, night/twilight, 1X crisp close-ups, and live gameplay) and run `npm run check`.
