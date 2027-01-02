# AETHER SPIRE — Official Art Bible (`ART_BIBLE.md`)

Version: 1.0 | Effective: 2027-01-02 | Authority: Chief Art Director

## 1. Global Visual Identity
**High-Quality Fantasy Pixel Art Action RPG** — warm, atmospheric, readable, and handcrafted.
Design principles (original Aether Spire identity; zero copied assets):
- **Silhouette & readability first** (Hyper Light Drifter, CrossCode)
- **Cozy architectural storytelling & lived-in foliage** (Stardew Valley, Eastward)
- **Lush fantasy contrast & layered lighting** (Secret of Mana, classic Zelda)

## 2. Resolution, Grid & Scale Standards
- **Base virtual viewport**: `640 × 360` (`SCALE.EXPAND`, `roundPixels: true`, `pixelArt: true`, `antialias: false`).
- **Tile dimension**: `32 × 32 px` (`TILE_SIZE = 32`).
- **Scaling policy**: `NEAREST` filtering only. Prefer integer scales (`1x` for 32px native sets like Hyptosis/Cainos/Hearth & Hollow; `2x` for 16px native sets like ansimuz). Avoid fractional scales on pixel-art sprites whenever possible.
- **Depth sorting**: Continuous Y-sort via `computeYDepth(footY, worldH, bias)` inside the entity band so roofs, trees, NPCs, props, and Kael overlap naturally.

## 3. Lighting & Outline Conventions
- **Key light direction**: Soft upper-left (WNW, ~25° diagonal) casting grounded contact shadows (`rgba(11, 7, 20, 0.28)`) beneath characters, trees, props, and buildings.
- **Sunbeams / god-rays**: **NEVER** use raw `Phaser.GameObjects.Rectangle` rotated quads. All light shafts MUST use a soft-feathered canvas gradient texture (`alpha -> 0` on all 4 edges) with additive blend and restrained opacity (`0.12–0.22`).
- **Time-of-day mood**:
  - *Dawn*: Cool rose-peach tint, long soft rays, fading lanterns.
  - *Day*: Crisp neutral-warm daylight, clear shadows, zero blinding `vfx_sun_pillar` blasts inside safe towns.
  - *Dusk*: Golden amber warmth, street lamps & Hearth & Hollow windows begin glowing.
  - *Night*: Deep indigo wash (`darknessAlpha` + radial torchlight centered on Kael), warm flickering braziers, glowing windows, cool crystal luminescence.
- **Outlines**: Soft dark-colored outlines (`#0b0714`, `#1f2937`, `#2d1b12`) — avoid harsh pure-black `#000000` interior linework.

## 4. Material & Terrain Rules
- **No sharp 90° cuts** between terrain types: always blend Grass→Dirt with scalloped overhangs and Stone→Grass with beveled curbs + corner moss (`GroundEdgeBlender.ts`).
- **Roads & trails**: Must be **continuous, uninterrupted, and organic** (2–3 tiles wide for main routes; 1–2 tiles for side trails). Carve all grass/clearings **before** carving dirt trails so paths are never erased.
- **Water**: Never flat solid blue rectangles. Always layer shallow turquoise shoreline → mid cerulean → deep slate-blue core, plus rim pebbles, reeds/lily pads, and white-foam waterfall splash pools.
- **Plazas & architecture**: Break up large brick/stone expanses with central focal medallions/mosaics, worn stones, moss corners, planters, and meaningful props (crates beside merchant stalls, ore bins beside forge, benches facing fountain).

## 5. Biome Color Identities
| Biome / Region | Role | Core Palette | Signature Visual Motif |
| :--- | :--- | :--- | :--- |
| **Havenfall** (Implemented) | Medieval Stone Town | Warm slate `#64748b`, oak `#78350f`, terracotta `#9a3412`, sunlit grass `#4b9249`, lantern gold `#fbbf24` | Stone gate arch, medallion plaza fountain, forge smoke, garden pond |
| **Emerald Deepwood** (Implemented) | Enchanted Ancient Forest | Deep moss `#244a29`, emerald `#3f7d3e`, sunlit olive `#6db362`, deep creek `#1e4e79`, creek cyan `#38bdf8`, ruin marble `#94a3b8` | Layered multi-hue canopy, continuous winding dirt trails, natural creek + foam waterfall, rune sanctuary |
| **Timberbrook** (Implemented) | Woodland Farm Village | Warm timber `#92400e`, thatch gold `#eab308`, loam `#5c3a21`, crop green `#4ade80` | Log palisade, yellow timber cottages, plowed garden beds, central campfire |
| **Ironhaven Citadel** (Implemented) | Royal Stone Metropolis | Royal slate `#334155`, banner blue `#2563eb`, crimson `#dc2626`, gilded gold `#facc15` | Double-wide royal boulevard, grand castle keep, cathedral, barracks |
| **Yar Fields** *(Future Concept)* | Golden Countryside | Wheat gold `#eab308`, straw `#fef08a`, dry earth `#a16207`, sky blue `#7dd3fc` | Windmills, terraced wheat rows, wooden fences, small streams |
| **Oakwood Forest** *(Future Concept)* | Deep Old-Growth Woods | Bark umber `#451a03`, pine `#14532d`, fern `#22c55e`, mist `#94a3b8` | Narrow mossy trails, fallen giant logs, rocky cave mouths |

## 6. UI & HUD Visual Language
- **Preserved 3-cluster architecture**: `01 CHARACTER` (top-left unit frame), `02 EQUIPMENT` (dual-wield clarity), `03 ACTIONS` (floating 6-slot bottom-right bar).
- **Dragon Regalia framing**: Deep obsidian-violet fills (`rgba(12, 9, 22, 0.82)`), antique gold borders (`#7c6238` / `#d4a34a`), crisp `Pixelify Sans` typography.
- **Zero clipping or overlap**: Zone labels must never truncate awkwardly; world-space NPC/shrine/prompt labels must be spatially separated vertically so sprites remain visible.
- **Localized strings**: Never leak raw snake_case IDs (`emerald_forest` → `Rừng Ngọc Lục Bảo`).

## 7. Asset Naming Conventions
- Generated static objects: `public/assets/generated/<category>_<name>.png`
- Runtime procedural canvas textures: `__<module>_<name>` (e.g., `__env_soft_sunbeam`, `__hf_garden_pond`, `__dw_crystal_creek_basin`, `__dw_unified_bridge`, `__tb_palisade_tile`, `__tb_farm_bed`, `__ih_royal_wall_tile`, `__ih_royal_carpet_tile`).
- Always preserve `loaderror` fallbacks in `BootScene.ts`.
- Read-only settlement visual inspection previews: `?preview=havenfall-v2`, `?preview=timberbrook`, `?preview=ironhaven`, `?preview=emerald-deepwood`.
