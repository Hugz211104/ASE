# AS-ART-007 — External Asset Manifest (`EXTERNAL_ASSET_MANIFEST.md`)

All bitmap assets integrated into AS-ART-007 come from the repository's **already-audited, locally archived free asset packs** in `public/assets/` (verified in `docs/ASSET_LICENSES.md`). No unverified external zips or paid packs were downloaded or bypassed.

| Pack | Author | Source | License | Attribution | Files Integrated | Modification | Region |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Pixel Art Top Down - Basic | Cainos | https://cainos.itch.io/pixel-art-top-down-basic | Custom Permissive Commercial (no standalone redistribution) | Optional | `oak_large_1/2`, `oak_med_3`, `bush_1/2/3`, `pillar_intact/ruined`, `rune_altar`, `rune_stone`, `goddess_statue`, `arch_mossy`, `ruined_well`, `boulder_large` | Runtime hue tinting (`setTint`) & `NEAREST` scaling | Emerald Deepwood, Sakura, Luminara, Aetherfall, Goldenwind |
| RPG Nature Tileset - Seasons | Stealthix | https://stealthix.itch.io/rpg-nature-tileset | CC0 1.0 Universal | Optional | `mushroom_red`, `fallen_log`, `rock_moss`, `sign_board` | Runtime placement & contact shadows | Emerald Deepwood, Luminara |
| Wave 4 Settlement Pack (Tiny Swords / Castle / Villages) | Archived in `public/assets/wave4/` | See `docs/MULTI_SOURCE_LICENSES.md` | Verified local repo license | See `docs/ASSET_CREDITS.md` | `ts_blue_castle`, `ts_blue_monastery`, `ts_blue_tower`, `ts_blue_house1/2`, `ts_yellow_house1/2/3`, `ts_yellow_archery`, `ts_yellow_tower` | `NEAREST` scaling & contact shadows | Aetherfall, Goldenwind, Ironhaven, Timberbrook |
| Wave 5 Props Pack | Archived in `public/assets/wave5/` | See `docs/MULTI_SOURCE_LICENSES.md` | Verified local repo license | See `docs/ASSET_CREDITS.md` | `w5_tree_oak_1/2`, `w5_tree_pine_1/2`, `w5_house_2/3`, `w5_bridge_1/2`, `w5_bonfire_1` | Runtime tinting for winter/autumn/bioluminescent biomes | Frostveil, Goldenwind, Luminara, Aetherfall, Sakura |
| Free VFX & Magic Circle Archive | Archived in `public/assets/vfx/` & `vfx_genshin/` | See `public/assets/vfx/CREDITS.md` | Verified local repo license | Preserved in `CREDITS.md` | `vfx_pixel_fire`, `vfx_water_splash`, `vfx_mist_wisp`, `vfx_magic_roots`, `vfx_frost_vortex`, `vfx_heal_lotus`, `genshin_sigil_1/2`, `genshin_healing_seal` | Additive blending & tinting | All 6 regions |
| Generated Project Landmarks | Project pipeline (`tools/process_pixel.py`) | Local repo `public/assets/generated/` | Project-owned | N/A | `sacred_world_tree`, `aether_crystal_spire`, `arcane_rune_obelisk`, `gate_archway`, `lantern_post` | None | Emerald Deepwood, Luminara, Aetherfall, Frostveil |

## Curated Free itch.io Upgrade Candidates (Ready for Manual Download → `public/assets/`)
| Pack | Author | License | Target Region | Status |
| :--- | :--- | :--- | :--- | :--- |
| Wafu Town 16x16 Tileset | keimori-lab | CC0 (Public Domain) | Sakura Valley | Candidate (download from itch.io) |
| Feudal Japan Props (Vol. 1 & 2) | PixelKensei | CC0 (Public Domain) | Sakura Valley | Candidate |
| Cozy Winter - FREE 32x32 Top-Down Tileset | SproutG | Free (verify page terms) | Frostveil Highlands | Candidate |
| Cosy Winter Village Tileset – Free Sampler | Leckie Pixel Studio | Free Sampler (verify page terms) | Frostveil Highlands | Candidate |
| 32x32 Pixel art winter collection | Hylsy | CC0 (Public Domain) | Frostveil Highlands | Candidate |
| MILLSTEAD — Free Medieval Farm Mini Pack | mmorwynn | Free (verify page terms) | Goldenwind Plains | Candidate |
| Cozy Village Tileset - 16x16 | cookomn | CC0 (Public Domain) | Goldenwind Plains | Candidate |
| The Lost Tomb - 24x24 Dungeon Asset Pack | FlyingSausage | Free / check page | Hội Mạo Hiểm Giả | Candidate |
