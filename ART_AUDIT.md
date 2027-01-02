# AETHER SPIRE — Visual Art Audit (`ART_AUDIT.md`)

Date: 2027-01-02 | Auditor: Chief Art Director | Branch: `art/visual-overhaul`

## 1. Scope & Live Verification
Evaluated **live rendered gameplay** at `http://localhost:5173/` (Vite dev server, `0` console errors, `0` failed network requests) across:
- Title Screen (12-class grid, primary/secondary buttons, save stats)
- Havenfall Town (`TOWN` T1 — central plaza & north gate camera positions)
- World Map Overlay (`BẢN ĐỒ THẾ GIỚI` — 10-region illustrated map + right info panel)
- Emerald Deepwood Preview (`?preview=emerald-deepwood` — Overview, Ancient Ruins, Crystal Creek)
- Havenfall v2 Preview (`?preview=havenfall-v2` — Central Plaza, Blacksmith, Market, Residential)

Plus source audit of `WorldRenderer.ts`, `HavenfallRenderer.ts`, `HavenfallLifePass.ts`, `EmeraldDeepwoodGenerator.ts`, `EmeraldDeepwoodRenderer.ts`, `OverworldScenicRenderer.ts`, `SettlementRenderer.ts`, `GroundEdgeBlender.ts`, `WeatherSystem.ts`, `WorldMapOverlay.ts`, `UIScene.ts`, and `hd-ui.css`.

## 2. Executive Summary
Aether Spire already has a **strong indie RPG foundation**: charming `Hearth & Hollow` town buildings, cohesive `Hyptosis` gate/fountain/stall props, scalloped `GroundEdgeBlender` overhangs, crisp Dragon Regalia 16-bit HUD frames, smooth dynamic weather particles, and an illustrated World Map.

However, **five critical visual flaws** currently break immersion and make key areas feel prototype-grade rather than handcrafted:

1. **Hard-edged rotated rectangle "god-rays"** (`HavenfallLifePass.ts`, `EmeraldDeepwoodRenderer.ts`, `OverworldScenicRenderer.ts`)
   - Translucent yellow strips created with `scene.add.rectangle(...).setAngle(24..28)` appear as razor-sharp diagonal bars pasted over town buildings, NPCs, blacksmith anvil, stone gate, and Ancient Ruins.
   - Additionally, `WeatherSystem.ts` spawns `vfx_sun_pillar` blasts randomly inside `TOWN`, washing out the Havenfall statue and NPCs.
2. **Broken / disconnected dirt trails in Emerald Deepwood** (`EmeraldDeepwoodGenerator.ts`)
   - In `step_19_shot_1.png`, the north-south avenue and west trail to Abandoned Camp are **fragmented into floating dashed segments**.
   - Root cause: loop #3 calls `carveLine(..., radius=2, Grass)` and `carveLine(..., radius=0, Dirt)` per route inside the *same* loop, so subsequent routes overwrite earlier dirt tiles with grass, while `jitter()` creates 1-tile disconnected kinks.
3. **Flat, artificial `Crystal Creek` & double-seam bridge** (`EmeraldDeepwoodRenderer.ts`, `step_21_shot_2.png`)
   - Water is a straight vertical rectangle of flat cornflower blue with zero depth gradient, shoreline pebbles, reeds, or lily pads.
   - The `waterfall_tall` sprite ends in a harsh **dark-navy rectangular box** on top of flat blue water.
   - Two `bridge_stone` sprites are placed side-by-side vertically, creating a glaring **double-railing seam** straight down the middle.
   - Adjacent dirt roads terminate against hard square curb walls right before the bridge.
4. **Repetitive uniform surfaces & style clashes**
   - Emerald Deepwood's forest walls repeat the exact same olive-green `oak_large_1`/`oak_large_2` tint everywhere (`step_19_shot_1.png`).
   - Havenfall's central plaza is a large uniform grey brick rectangle with no focal medallion/mosaic or worn-stone variation (`step_9_shot_1.png`).
   - Havenfall's SE garden pond uses flat `Graphics` ellipses and square rect stones instead of pixel-crisp layered water, reeds, and mossy edges.
   - Duplicate generated `bannerProp` at `(13, 7)` clashes next to Hyptosis's higher-quality `banner_blue` on the north gate tower.
   - `SettlementRenderer.ts` draws Timberbrook palisades and Ironhaven walls with flat `fillRect` boxes alongside fractionally scaled Tiny Swords buildings.
5. **UI / HUD label overlaps & truncation**
   - At Havenfall's fountain (`step_9_shot_1.png`), `[F] Trò chuyện`, `Nhạc Sĩ Lyra - Người lạ`, and `ĐÀI HỒI PHỤC` stack directly on top of each other, obscuring the fountain.
   - Top-left zone tag truncates to `THỊ TRẤN T1 • KHU AN TOÀN • Trời Sáng...`
   - World Map panel displays raw unlocalized biome key `emerald forest` instead of `Rừng Ngọc Lục Bảo`.
   - Top-right `🗺 [N]` minimap button is cramped against the minimap frame.
   - Title screen secondary slate buttons have low text contrast; tutorial modal `ESC` close button renders tiny.

## 3. Priority Matrix (Updated After Phase 2 Closure)
| Priority | Area | Root Cause | Visual Impact | Status |
| :--- | :--- | :--- | :--- | :--- |
| **P0** | Soft feathered sunbeams (replace hard rect beams) | `SoftLightTextures.ts`, `HavenfallLifePass.ts`, `EmeraldDeepwoodRenderer.ts`, `OverworldScenicRenderer.ts`, `WeatherSystem.ts` | Very High | **Done & Verified** |
| **P0** | Emerald Deepwood continuous 3-tile-wide trails | `EmeraldDeepwoodGenerator.ts` (`route_main_trail` + two-pass carving) | Very High | **Done & Verified (Crystal Creek east road)** |
| **P0** | Crystal Creek organic basin, foam splash & unified bridge | `CrystalCreekTextures.ts`, `EmeraldDeepwoodRenderer.ts` | Very High | **Done (foam widened to cover 2px corners)** |
| **P1** | Emerald Deepwood tree foliage tint & canopy depth variety | `WorldRenderer.ts` (`batchDrawFrame` tint variation) | High | **Done & Verified** |
| **P1** | Havenfall plaza medallion mosaic, garden pond upgrade & remove duplicate banner | `HavenfallRenderer.ts`, `HavenfallLifePass.ts`, `WorldRenderer.ts` | High | **Done & Verified** |
| **P1** | HUD polish: zone tag truncation, minimap button, World Map biome localization, fountain label offset | `hd-ui.css`, `UIScene.ts`, `WorldMapOverlay.ts`, `NpcEntity.ts` | High | **Done & Verified** |
| **P2** | Settlement walls/palisades pixel-art overhaul (Timberbrook & Ironhaven) | `SettlementTextures.ts`, `SettlementRenderer.ts`, `WorldRenderer.ts` | High | **Done & Live-Inspected** (`step_63`, `step_69`); stray braziers & outer lawn trees fixed |
| **P2** | Title screen contrast & tutorial modal close button polish | `TutorialGuideOverlay.ts` (`.as-close-x`), `hd-ui.css` | Medium-High | **Done & Verified** (`step_44`, `step_46`) |
| **P3** | Dual-wield weapon alignment, Ironhaven banner poles & World Map edge blending | `Player.ts`, `SettlementRenderer.ts`, `worldmap.css` | Medium | **Proposed for Phase 3** |
