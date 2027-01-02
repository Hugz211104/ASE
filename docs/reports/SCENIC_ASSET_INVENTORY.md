# AS-ART-006 — Scenic Asset Inventory (`SCENIC_ASSET_INVENTORY.md`)

## 1. Reused Existing High-Quality Assets (Verified in `public/assets/`)
| Asset Key / File | Used In | Role |
| :--- | :--- | :--- |
| `external/` (Cainos `oak_large_*`, `bush_*`, `pine_single`) | Emerald Deepwood, Sakura accents, Plains | Multi-tile shaded trees & shrubs |
| `external/` (Hyptosis `fountain`, `street_lamp`, `waterfall_tall`, `watchtower`) | Emerald Deepwood, Aetherfall, Plains | Landmarks, lamps, waterfalls |
| `wave4/sacred_world_tree.png`, `aether_crystal_spire.png`, `arcane_rune_obelisk.png` | Emerald Deepwood, Luminara, Aetherfall | Monumental fantasy focal points |
| `vfx/vfx_pixel_fire.png`, `vfx_heal_lotus.png`, `vfx_mist_wisp.png`, `vfx_frost_vortex.png`, `vfx_water_splash.png`, `vfx_constellation.png` | All 6 regions | Looping ambient pixel VFX |
| `vfx_genshin/genshin_sigil_*.png`, `genshin_healing_seal.png` | Luminara, Aetherfall, Sakura | Subtle landmark magic circles |
| `SoftLightTextures.ts` (`__env_soft_sunbeam`) | All 6 regions | Feathered diagonal sunlight shafts |
| `HavenfallRenderer.ts` (`__hf_soft_radial_glow`) | All 6 regions | Soft radial lamp/cabin/mushroom glow |

## 2. New Bespoke Handcrafted Pixel-Art Canvas Assets (Zero Palette Swaps)
| Module | Asset | Size | Region |
| :--- | :--- | :--- | :--- |
| `ScenicLandmarkTextures.ts` | `__sc_sakura_tree_a`, `__sc_sakura_tree_b` | `72×80` | Sakura Valley |
| `ScenicLandmarkTextures.ts` | `__sc_torii_gate` | `96×88` | Sakura Valley |
| `ScenicLandmarkTextures.ts` | `__sc_pagoda_teahouse` | `128×124` | Sakura Valley |
| `ScenicLandmarkTextures.ts` | `__sc_moon_bridge` | `128×52` | Sakura Valley |
| `ScenicLandmarkTextures.ts` | `__sc_paper_lantern` | `20×34` | Sakura Valley |
| `ScenicLandmarkTextures.ts` | `__sc_snow_pine_a`, `__sc_snow_pine_b` | `56×76` | Frostveil Highlands |
| `ScenicLandmarkTextures.ts` | `__sc_log_cabin` | `124×96` | Frostveil Highlands |
| `ScenicLandmarkTextures.ts` | `__sc_windmill_body`, `__sc_windmill_sails` | `84×104`, `112×112` | Goldenwind Plains |
| `ScenicLandmarkTextures.ts` | `__sc_wheat_patch` | `96×56` | Goldenwind Plains |
| `ScenicLandmarkTextures.ts` | `__sc_giant_shroom_teal`, `__sc_giant_shroom_violet` | `76×78` | Luminara Grove |
| `ScenicLandmarkTextures.ts` | `__sc_white_colonnade`, `__sc_sky_dome` | `136×88`, `128×116` | Aetherfall |
| `ScenicLandmarkTextures.ts` | `__sc_cloud_puff` | `160×64` | Aetherfall |
