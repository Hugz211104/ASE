# AETHER SPIRE — EMERALD DEEPWOOD ASSET MAPPING (AS-006)

> **Zero New External Downloads Required:** AS-006 reuses 100% previously verified, licensed runtime sheets already imported in `public/assets/external/` (Wave 1 & Wave 2). `RawAssets/` remains excluded from Git.

| Area / Prop | Runtime Sheet | Frame Name(s) | Native Scale | Source & License |
| :--- | :--- | :--- | :---: | :--- |
| Entrance & Ruin Arches, Stone Bridge | `assets/external/environment/cainos_struct.png` | `arch_stone`, `arch_mossy`, `bridge_stone` | `1×` | Cainos (A-01, Commercial OK) |
| Signposts, Rune Altar, Goddess Statue, Ruin Pillars, Well, Boulders, Crates, Barrels | `assets/external/environment/cainos_props.png` | `sign_east`, `sign_west`, `rune_altar`, `goddess_statue`, `pillar_intact`, `pillar_ruined`, `ruined_well`, `stone_bench`, `rune_pillar_tall`, `rune_stone`, `boulder_large`, `rock_med`, `crate_tall`, `crate_small`, `barrel_wood` | `1×` | Cainos (A-01, Commercial OK) |
| Large Oak Trees & Bushes | `assets/external/environment/cainos_plants.png` | `oak_large_1`, `oak_large_2`, `oak_med_3`, `bush_1`, `bush_2`, `bush_3` | `1×` | Cainos (A-01, Commercial OK) |
| Mushrooms, Fallen Logs, Notice Board, Water Tiles | `assets/external/environment/stealthix_nature_spring.png` | `mushroom_red`, `fallen_log`, `sign_board`, `water_tile` | `1×` | Stealthix (A-02, **CC0 1.0**) |
| Tall Pine Trees | `assets/external/havenfall/ansimuz_town_sprites.png` | `pine_single` | `2×` | Luis Zuno / ansimuz (MS-A07, **CC0 1.0**) |
| Tall Waterfall & Camp Shelter Canopy | `assets/external/havenfall/hyptosis_castle_town.png` | `waterfall_tall`, `market_stall` | `1×` | Hyptosis, Zabin, Daniel Cook (MS-C05, **CC-BY 3.0**) |
| Animated Creek Surface, Ripples, Fireflies, Pollen, Weather | `assets/external/ambient/` & `weather/` | `w1_env_river`, `w1_env_ripples`, `w1_env_fireflies`, `w1_env_pollen`, `w1_wx_rain`, `w1_wx_fog` | `1×` | Michelclauwaert (B-01/C-01, Verified `LICENSE.txt`) |
| Woodland Deer & Fox Wildlife | `assets/external/havenfall/wildlife_deer.png`, `wildlife_fox.png` | `hf_deer_walk`, `hf_fox_walk` (right-facing row `4..7`) | `1×` | tapatilorenzo & Sevarihk (MS-D03, **CC-BY 4.0**) |

## Remaining Limitations Noted
- In `?preview=emerald-deepwood` `OVERVIEW` zoom at `1280×800`, the far-south `FOREST ENTRANCE` label sits slightly near the bottom viewport edge (fully centered when clicking `ENTRANCE`).
- F-01 nature FLAC recordings remain unconverted (no `ffmpeg` installed); ambient audio uses existing F-02 OGG tracks + `BgmSynth` fallback.
