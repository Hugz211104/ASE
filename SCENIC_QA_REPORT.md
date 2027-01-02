# Aether Spire — Scenic World QA Report (`SCENIC_QA_REPORT.md`)

Date: 2027-01-02 | Environment: Headless Brave (`--use-angle=swiftshader`) + `puppeteer-core` @ `1280×800` | Target: `http://127.0.0.1:5173/`

## 1. Automated Runtime Health (Round 2 Final)
- **Console errors**: `0`
- **Page errors**: `0`
- **Network requests**: `2708` total (`0` failed, `0` HTTP >= 400 / 404)
- **Cross-scene navigation**: `EmeraldDeepwoodPreviewScene` → `← ALL 6 SCENIC` verified (`hasBack: true`)
- **Performance**: `7.4 FPS` under headless CPU-only SwiftShader software rasterizer compositing full `1280×800` WebGL canvas (baseline Round 1 was `7.3 FPS` — zero regression; typical hardware GPU targets `60 FPS`). Static terrain per 64×40 map was reduced from ~3,500 individual floor sprites to **1 baked `NEAREST` canvas texture**.

## 2. Iterative Visual Fixes Verified Across QA Rounds
| Issue Found in Round 1 Screenshots | Root Cause | Fix Applied & Verified in Round 2 |
| :--- | :--- | :--- |
| Dotted lines of pink petals / green leaves / snowflakes floating across maps & outside borders | `ninja_leaf_pink.png` (`72×7`), `ninja_leaf_green.png` (`72×7`), and `ninja_snow_flake.png` (`56×8`) were multi-frame horizontal strips loaded as single images | Cropped each to a single crisp frame (`12×7`, `12×7`, `8×8`) |
| Small opaque cyan boxes floating on dark water | `ninja_water_ripples_16x16_4f.png` contained solid RGB `(113,221,238)` background | Stripped background to alpha `0` and softened ripple highlights |
| Mis-indexed brown/blue tile appearing as lily pads in lakes & Crystal Creek | `ninja_water.png` frame offset `(160, 48)` hit an edge tile | Created crisp transparent `lily_lotus_16x16.png` with emerald pad & pink lotus |
| Cloud silhouettes peeking outside Aetherfall map bounds | Parallax cloud image scaled `1.16×` beyond `2048×1280` | Replaced with `tileSprite` clipped strictly to `[0..2048, 0..1280]` scrolling smoothly via `tilePositionX` |
| Dark `4×2` dash pattern across white Aetherfall marble plaza | `paintPathOrStone` drew mortar speckle dots on alternate stone tiles | Replaced with subtle stone highlight/shadow tint variation |
| Night glows dimmed by dark mood overlay | `addUnifiedGlow` sat at `DEPTH.vfx + 3`, underneath `moodOverlay` (`DEPTH.vfx + 5`) | Raised additive glows to `DEPTH.vfx + 6` so lanterns, crystals, mushrooms & World-Tree shine brilliantly at night |
| Flat blob sakura cluster trees contrasting with hero sakura sprites | `cluster_sakura`/`tree_sakura_sm` style mismatch | Focused Sakura Valley tree pool on cohesive varied-scale `scenic_sakura_tree` + bamboo stands |
| Chunky black-outlined daisies distracting from soft terrain | `ninja_plant_sway` rendered at `scale 1.75` | Softened to `scale <= 1.18` and `alpha 0.82` |

## 3. Verified Final Screenshots (`docs/screenshots/scenic-final/`)
- **Luminara Grove**: `luminara_night.png`, `luminara_crisp.png`
- **Aetherfall**: `aetherfall_day.png`, `aetherfall_sunset.png`, `aetherfall_night.png`, `aetherfall_crisp.png`
- **Sakura Valley**: `sakura_sunset.png`, `sakura_crisp.png`
- **Frostveil Highlands**: `frostveil_twilight.png`
- **Goldenwind Plains**: `goldenwind_sunset.png`
- **Emerald Deepwood**: `emerald_deepwood_creek.png`
- **Live Game**: `live_title.png`, `live_gameplay.png`

## 4. Gameplay Integrity Check
- Zero changes to player classes (12 classes verified visible on `live_title.png`), combat formulas, enemy AI, bosses, inventory, equipment, skills, save/load, NPC scripts, or puzzle coordinates.
- Collision maps remain driven strictly by `ScenicTilemapLayout.ts` and `ScenicPlayableMaps.ts` (`ScenicPlayableMaps.test.ts` verified passing).
