# AETHER SPIRE — Art Direction Roadmap (`ART_DIRECTION_ROADMAP.md`)

Date: 2027-01-02 | Branch: `art/visual-overhaul`

## Phase 1 — High-Impact Environment, Lighting & HUD Polish *(Implementing Now)*
1. **Lighting Overhaul**: Replace every hard-edged rotated rectangle god-ray in `HavenfallLifePass.ts`, `EmeraldDeepwoodRenderer.ts`, and `OverworldScenicRenderer.ts` with a shared soft-feathered diagonal canvas sunbeam texture. Disable random blinding `vfx_sun_pillar` spawns inside `TOWN` (`WeatherSystem.ts`).
2. **Emerald Deepwood Terrain Overhaul**: Fix `EmeraldDeepwoodGenerator.ts` two-pass trail carving so dirt paths are continuous, connected, and never sliced into dashed segments.
3. **Crystal Creek Redesign**: Replace the flat cornflower-blue rectangle, harsh waterfall box seam, and double-railing bridge in `EmeraldDeepwoodRenderer.ts` with a rich pixel-art layered creek canvas (shallow turquoise banks → deep cerulean core, animated glints, shoreline pebbles, lily pads, cattails, foaming waterfall splash pool, and unified timber-stone bridge).
4. **Forest Canopy Variety**: Add deterministic foliage hue/value tint variation across `emerald_forest` trees in `WorldRenderer.ts` to eliminate the uniform olive-green clone wall.
5. **Havenfall Craft Pass**: Remove duplicate generated `bannerProp` inside Havenfall; add a handcrafted central plaza compass medallion & weathered moss accents around the fountain (`HavenfallRenderer.ts`); upgrade the SE garden pond with dithered pixel shading, reeds, and mossy boulders (`HavenfallLifePass.ts`).
6. **Scenic Overworld River**: Replace flat per-column `fillRect` bands in `OverworldScenicRenderer.ts` with softer layered riverbank shading and depth ripples.
7. **HUD & World Map Micro-Polish**: Fix top-left `.as-zone-tag` truncation, improve minimap `🗺 [N]` button spacing, localize biome names in `WorldMapOverlay.ts` (`emerald_forest` → `Rừng Ngọc Lục Bảo`), and separate stacked floating labels around Havenfall's fountain.

## Phase 2 — Settlement Architecture Cohesion *(Closed & Live-Inspected)*
- Upgraded `Timberbrook` log palisades and plowed farm beds in `SettlementTextures.ts` / `SettlementRenderer.ts` with crisp `NEAREST`-filtered pixel-art canvas tiles, gate entrance lanterns (tucked inside north wall), perimeter oaks/pines/bushes, campfire glow, benches, barrels, and crates. Live-inspected in `step_63_shot_1..3.png`.
- Upgraded `Ironhaven Citadel` stone walls with coursed ashlar battlements, a woven royal blue-and-gold boulevard carpet runner, central plaza fountain with flanking benches, outer courtyard trees, street lamps, market wing stalls, and flanking banners. Live-inspected in `step_69_shot_1..3.png`.
- Removed stray Havenfall north-gate braziers from Timberbrook and Ironhaven (`WorldRenderer.ts`).

## Phase 3 — Character, Settlement Polish & UI Proposal *(Proposed)*
1. Give Ironhaven's 4 plaza hanging banners freestanding pole bases so they don't look wall-mounted on cobblestone.
2. Add subtle crop variety between Timberbrook's two plowed farm beds and give Timberbrook its own life pass (skip Havenfall's empty-air chimney smoke).
3. Refine dual-wield Main Hand / Off Hand weapon visual offsets across all 12 hero classes.
4. Tighten World Map overlay background edge blending on ultrawide/tall viewports.
5. Complete a fresh Emerald Deepwood Overview + Crystal Creek visual spot-check after the server restart Hub reattachment.

## Phase 4 — Future Biome Concepts *(Design Only — Do Not Alter Progression)*
- **Yar Fields**: Golden wheat countryside, windmills, split-rail fences, quiet farmsteads.
- **Oakwood Forest**: Dense multi-layered old-growth oak canopy, narrow winding trails, cave mouths.
