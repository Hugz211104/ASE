# AS-ART-007 — Six Region Asset Audit (`SIX_REGION_ASSET_AUDIT.md`)

Date: 2027-01-02 | Total assets in `public/assets/`: **548 files**

## 1. Root Cause of Prior Visual Weakness
Live inspection of AS-ART-006 showed **Aetherfall** and **Luminara Grove** looked simplistic/placeholder-grade because `ScenicLandmarkTexturesB.ts` and `ScenicRegionsRendererB.ts` relied on hand-coded `ctx.fillRect` / `blob()` primitives instead of reusing the **44+ real, hand-drawn, licensed bitmap pixel-art assets** already preloaded in `BootScene.ts` (`Wave4SettlementManifest`, `Wave2HavenfallManifest`, `EmeraldDeepwoodManifest`, `VfxSprites`, `GenshinVfxManifest`).

## 2. Reusable Real Assets Assigned to Each Region
| Region | Real Preloaded Bitmap Assets Integrated | Real Animated VFX / Sigils |
| :--- | :--- | :--- |
| **01. Emerald Deepwood** | Cainos `oak_large_1/2`, `oak_med_3`, `bush_1/2/3`, `pillar_*`, `rune_altar`, `goddess_statue`, `ruined_well`, `arch_mossy`, `boulder_large`; Hyptosis `waterfall_tall`; Stealthix `mushroom_red`, `fallen_log`; `sacred_world_tree`, `aether_crystal_spire`, `arcane_rune_obelisk`; animated `deer` & `fox` | `vfx_pixel_fire`, `w1_env_ripples`, `genshin_sigil_1` |
| **02. Sakura Valley** | Bespoke Torii/Pagoda/Moon Bridge + real Cainos `oak_large_1/2` (blossom-tinted), `bush_1/2/3`, `boulder_large`, `stone_well`, `bench`, `flower_patch`, `daisy_pair`, `w5_house_3`, `lantern_post` | `vfx_heal_lotus`, drifting sakura petals, `SOFT_SUNBEAM_KEY` |
| **03. Frostveil Highlands** | Bespoke glowing cabin/aurora + real `w5_tree_pine_1/2`, ansimuz `pine_single` (frost-tinted), `boulder_large`, `lantern_post`, `w5_bonfire_1`, `w5_house_2`, `arcane_rune_obelisk` | `vfx_pixel_fire`, `vfx_frost_vortex`, twinkling stars, snowfall |
| **04. Goldenwind Plains** | Bespoke rotating windmill/wheat + real Tiny Swords `w4_ts_yellow_house1/2/3`, `w4_ts_yellow_archery`, `w4_ts_yellow_tower`, `w5_tree_oak_1/2` (autumn-tinted), `w5_bridge_1`, `bush_1/2/3`, `flower_patch`, `daisy_pair` | Swaying wheat, turning sails, soaring birds, warm sunbeams |
| **05. Luminara Grove** *(Rebuilt)* | Real `sacred_world_tree`, `aether_crystal_spire`, `arcane_rune_obelisk`, `pillar_intact/ruined`, `rune_altar`, `rune_stone`, `goddess_statue`, `arch_mossy`, `ruined_well`, `fallen_log`, `mushroom_red`, `boulder_large`, Cainos `oak_large_1/2` & `bush_1/2/3` (teal-tinted), `w5_tree_oak_1/2`, `w5_bridge_1`, `lantern_post` + bespoke giant bioluminescent mushrooms | `vfx_magic_roots`, `vfx_mist_wisp`, `genshin_healing_seal`, fireflies |
| **06. Aetherfall** *(Rebuilt)* | Real Tiny Swords `w4_ts_blue_castle`, `w4_ts_blue_monastery`, `w4_ts_blue_tower`, `w4_ts_blue_house1/2`, `w4_gate_archway`, `w4_aether_crystal`, `w4_arcane_obelisk`, Hyptosis `fountain`, `statue`, `waterfall_tall`, `street_lamp`, `bench`, Cainos `oak_large_1/2`, `bush_1/2/3`, `pillar_intact`, `w5_bridge_1/2` | `vfx_water_splash`, `genshin_sigil_2`, layered drifting clouds, birds |
