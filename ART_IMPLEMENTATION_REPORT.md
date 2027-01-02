# AETHER SPIRE — Art Implementation Report (`ART_IMPLEMENTATION_REPORT.md`)

Date: 2027-01-02 | Branch: `art/visual-overhaul`

## 1. Visual Problems Discovered (Live Audit)
Inspected the running game at `http://localhost:5173/` (`0` console errors, `0` failed requests) across Title Screen, Havenfall (Plaza & North Gate), World Map, Emerald Deepwood Preview (`Overview`, `Ancient Ruins`, `Crystal Creek`), and Havenfall v2 Preview.

1. **Hard-edged rotated rectangle "god-rays"** across Havenfall, Emerald Deepwood, and Overworld Scenic maps, plus blinding random `vfx_sun_pillar` spawns inside `TOWN`.
2. **Broken dashed dirt trails in Emerald Deepwood**: per-route grass corridors overwrote previous route dirt paths inside the same loop.
3. **Flat artificial Crystal Creek & double-seam bridge**: straight cornflower-blue rectangle, dark hard-edged waterfall bottom border, and two vertical `bridge_stone` sprites pasted side-by-side.
4. **Monotonous surfaces & redundant props**: uniform olive-green tree wall in Emerald Deepwood, flat ellipse/rect SE pond in Havenfall, duplicate generated `bannerProp` next to Hyptosis tower banners, unanchored Havenfall plaza fountain.
5. **HUD/UI polish gaps**: overlapping `ĐÀI HỒI PHỤC` / `Nhạc Sĩ Lyra` / `[F] Trò chuyện` labels at the fountain, truncated `.as-zone-tag` (`Trời Sáng...`), cramped `🗺 [N]` minimap badge, and raw unlocalized `emerald forest` biome label in the World Map sidebar.

## 2. Design Decisions & Files Changed
### New Modules
- `src/world/SoftLightTextures.ts` — shared soft-feathered diagonal sunbeam canvas (`alpha → 0` on all 4 sides, zero hard rectangular edges).
- `src/world/CrystalCreekTextures.ts` — crisp `NEAREST`-filtered layered pixel-art creek basin canvas (4-stop depth shading, organic meandering shoreline, foam plunge pool, lily pads, lotus) + unified single-span timber-and-stone bridge canvas (no double-railing seam).

### Modified Files
- `src/world/EmeraldDeepwoodGenerator.ts` — converted route carving to **two-pass** (Pass A: all grass corridors; Pass B: all dirt trails, `halfWidth=1` on main trail).
- `src/world/EmeraldDeepwoodRenderer.ts` — replaced flat creek tiles and side-by-side bridges with `CrystalCreekTextures`, added foaming mist seam overlay, removed duplicate `oak_large_1` behind `sacredWorldTree`, and switched god-rays to `SOFT_SUNBEAM_KEY`.
- `src/world/WorldRenderer.ts` — removed duplicate generated `bannerProp` inside Havenfall; added deterministic foliage tint variation across `emerald_forest` trees/bushes (`propsRt.batchDrawFrame(..., 1, foliageTint)`).
- `src/world/HavenfallRenderer.ts` — added a subtle handcrafted central plaza compass medallion (`__hf_plaza_medallion`, `144×144`, `alpha: 0.56`) anchoring the Healing Fountain.
- `src/world/HavenfallLifePass.ts` — replaced hard-edged rectangle sunbeams with `SOFT_SUNBEAM_KEY`; upgraded SE garden pond from flat `Graphics` ellipses to a pixel-crisp canvas pond (`__hf_garden_pond`) with mossy rim stones, cattail reeds, lily pads, and pink lotus.
- `src/world/OverworldScenicRenderer.ts` — replaced hard-edged rectangle god-rays with `SOFT_SUNBEAM_KEY`.
- `src/world/WeatherSystem.ts` — prevented random `vfx_sun_pillar` spawns inside `TOWN`.
- `src/entities/NpcEntity.ts` — moved `ĐÀI HỒI PHỤC` label cleanly above the fountain (`this.y - 36`).
- `src/ui/hd-ui.css` — widened `.as-zone-tag` (`max-width: 340px`) and refined `.as-wmap-minimap-btn` padding/spacing.
- `src/ui/WorldMapOverlay.ts` — localized biome IDs via `BIOME_CONFIGS` (`emerald_forest` → `Rừng Sâu Lục Bảo`).

### Documentation Deliverables
- `ART_AUDIT.md`
- `ART_BIBLE.md`
- `ASSET_INVENTORY.md`
- `ART_DIRECTION_ROADMAP.md`
- `ART_IMPLEMENTATION_REPORT.md`

## 3. Before / After Screenshot Verification
All screenshots were captured directly in the live browser at `http://localhost:5173/`:
- **Havenfall Central Plaza**: `step_9_shot_1.png` (before) → `step_30_shot_1.png` (after)
  - Hard diagonal yellow bars removed; `ĐÀI HỒI PHỤC` separated cleanly above fountain; SE garden pond upgraded; top-left zone pill displays full text without ellipsis.
- **Havenfall North Gate**: `step_11_shot_1.png` (before) → `step_32_shot_1.png` (after)
  - Duplicate standalone blue banner removed; golden statue glare box eliminated.
- **World Map Overlay**: `step_13_shot_1.png` (before) → `step_34_shot_1.png` (after)
  - `Quần xã` now shows localized `Rừng Sâu Lục Bảo`.
- **Emerald Deepwood Overview**: `step_19_shot_1.png` (before) → `step_36_shot_1.png` (after)
  - Foliage hue variety breaks up the uniform olive-green clone wall; east creek path continuous.
- **Crystal Creek (`CREEK`)**: `step_21_shot_2.png` (before) → `step_38_shot_1.png` (after)
  - Layered organic creek basin, ripples, lily pads, white foaming plunge pool, and unified timber-stone bridge replace the flat cornflower rectangle and double-seam staircase bridge.

## 4. Verification Results
- `npm.cmd run check` (`tsc --noEmit && node tools/check_hygiene.mjs && vitest run && vite build`):
  - **Typecheck**: PASS (`0` errors)
  - **Hygiene Lint**: PASS (`165` non-test `.ts` files)
  - **Tests**: PASS (`41` test files, `122` tests passed)
  - **Production Build**: PASS (`vite build` in ~880ms)
- **Browser Runtime**: `0` console errors, `0` failed network requests (`50` requests per load).

## 5. Phase 1 Closure & Phase 2 Updates
### Additional Code Changes
- `src/world/EmeraldDeepwoodGenerator.ts` — fixed `route.id === 'center'` bug (actual ID is `'route_main_trail'`); widened all routes to `hw = 1` (continuous 3-tile-wide trails with zero `halfWidth = 0` dashed breaks).
- `src/world/SettlementTextures.ts` *(new)* — crisp `NEAREST`-filtered pixel-art canvas tiles for Timberbrook (`__tb_palisade_tile`, `__tb_farm_bed`) and Ironhaven (`__ih_royal_wall_tile`, `__ih_royal_carpet_tile`).
- `src/world/SettlementRenderer.ts` — overhauled Timberbrook (log palisades, entrance gate lanterns, plowed wheat/sprout beds, perimeter oaks/pines/bushes, campfire halo, benches/crates/barrels) and Ironhaven (coursed ashlar battlements, blue-and-gold boulevard carpet runner, plaza fountain, street lamps, market stalls).
- `src/ui/TutorialGuideOverlay.ts` — fixed `.as-close-btn` → `.as-close-x` so the ornate Dragon Regalia `X` close button renders cleanly.
- `src/ui/hd-ui.css` — added crisp dark text-shadow & subtle contrast tune on `.as-btn`, and improved `.as-modal-title` vertical padding for Vietnamese diacritics.

### Live Visual Verification (Phase 1 Closure + Phase 2)
- `step_46_shot_1.png` (**Tutorial Modal**, directly inspected): ornate round gold/purple Dragon Regalia `X` close button renders crisply; crimson header bar and button contrast are clean.
- `final_step_55.png` (**Crystal Creek**, directly inspected): 3-tile-wide dirt road flushes cleanly into the unified timber-stone bridge; organic multi-tone creek basin and ripples look cohesive; waterfall plunge pool covers almost all of the waterfall bottom edge (only a tiny dark corner remains at the outer bottom edge).
- **Note**: `step_51_shot_1.png` (Havenfall) and `step_53_shot_1.png` (Deepwood Overview) were captured mid-fade/loading bar, so those two frames were not claimed as visually re-verified in this pass.

### Final Validation
- `npm.cmd run check`: PASS (`tsc --noEmit`, `166` non-test `.ts` files hygiene lint, `41` test files / `122` tests, `vite build` in `445ms`).
- Runtime network/console: `50/50` requests succeeded (`0` failed/404s), `0` console errors.

## 6. Phase 2 Final Live Verification & Closure
### Live Screenshots Inspected
- **Timberbrook** (`?preview=timberbrook`, `50/50` network OK, `0` console errors):
  - `step_63_shot_1.png` (FIT ALL Overview), `step_63_shot_2.png` (1X CRISP Day), `step_63_shot_3.png` (1X CRISP Night).
  - Verified sharpened log palisade walls, cottages, archery lodge, twin crop beds, campfire glow, and perimeter trees.
- **Ironhaven Citadel** (`?preview=ironhaven`, `50/50` network OK, `0` console errors):
  - `step_69_shot_1.png` (FIT ALL Overview), `step_69_shot_2.png` (1X CRISP Day), `step_69_shot_3.png` (1X CRISP Night).
  - Verified coursed royal ashlar battlements, castle keep, cathedral, barracks, watchtowers, blue-gold boulevard carpet runner, fountain, market stalls, and warm night boulevard street lamps.

### Targeted Phase 2 Polish Fixes Applied After Live Inspection
- `src/world/WorldRenderer.ts`: restricted north-gate military braziers strictly to Havenfall so stray braziers no longer appear inside Timberbrook or behind Ironhaven's Castle Keep.
- `src/world/SettlementRenderer.ts`: tucked Timberbrook's north gate street lamps cleanly inside the palisade wall (`ly = 2.8`); added 6 oak trees, 4 pines, and 2 plaza benches to ground Ironhaven's outer lawns and central fountain.
- `src/world/CrystalCreekTextures.ts` & `src/world/EmeraldDeepwoodRenderer.ts`: widened and lowered the waterfall foam plunge pool (`poolY = 66`, `mistFoam` `98×28` at `waterfallTy + 2.65`) to cover the last 2px dark corners.
- `src/scenes/BootScene.ts` & `src/scenes/HavenfallV2PreviewScene.ts`: added read-only `?preview=timberbrook` and `?preview=ironhaven` routes without modifying gameplay or saves.

### Remaining Items for Phase 3 Proposal
- Fresh post-restart screenshot of Emerald Deepwood Overview / Crystal Creek (blocked after Hub restart: `conversation is not open in any Hub window`).
- Ironhaven plaza banner poles, Timberbrook custom life pass (no inherited Havenfall chimney smoke), Timberbrook farm crop variety, dual-wield weapon offsets, and World Map edge blending.
