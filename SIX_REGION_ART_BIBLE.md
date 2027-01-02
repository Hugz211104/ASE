# AS-ART-006 — Six Beautiful Scenic Regions Art Bible (`SIX_REGION_ART_BIBLE.md`)

Version: 1.0 | Role: Principal Pixel Art Art Director & Environment Design Specialist

## 1. Core Vision
**Visual beauty, serenity, and environmental storytelling first.**
Aether Spire's six scenic regions must feel like *handcrafted fantasy dioramas players want to pause and admire* — never palette-swapped boxes or flat tile grids.

## 2. Shared Technical & Aesthetic Standards
- **Grid & Filter**: `32×32 px` logical tile grid, `pixelArt: true`, `roundPixels: true`, `NEAREST` texture filtering everywhere.
- **Depth & Layering** (every region renders 6 cohesive visual strata):
  1. **Sky / Void Backdrop** (aurora, sunset haze, drifting cloud sea, distant hills/horizons)
  2. **Organic Sculpted Terrain** (curved rivers, terraced hills, rounded islands, mossy/snowy/sandy shorelines — zero straight 90° edges)
  3. **Ground Micro-Detail** (clover, wildflowers, fallen petals, pebbles, wheat rows, snowdrifts, glowing moss)
  4. **Y-Sorted Structures & Unique Vegetation** (contact shadows `rgba(11,7,20,0.28)` under every tree, cabin, bridge, lantern, and mushroom)
  5. **Soft Atmospheric Lighting** (feathered `SOFT_SUNBEAM_KEY` rays, warm window/lantern/mushroom halos, time-of-day mood tint)
  6. **Subtle Living Ambient Motion** (swaying canopies/wheat, water glints, waterfall mist, falling petals/snow, fireflies, moving clouds, distant soaring birds)

## 3. Lighting Moods (Supported Live in Preview)
| Mood | Time | Mood Intent |
| :--- | :--- | :--- |
| **Morning** | Dawn | Crisp pastel rose/gold light, calm mist, early birds |
| **Afternoon** | Day | Rich natural saturation, gentle diagonal sunlit shafts |
| **Sunset** | Dusk | Deep golden-amber horizon warmth, glowing lanterns & windows |
| **Twilight** | Night | Peaceful indigo/violet twilight, aurora/fireflies/lanterns shine |

## 4. Six Distinct Region Identities (Zero Palette Swapping)
1. **Emerald Deepwood** — Lush ancient forest, meandering Crystal Creek waterfall, unified timber bridge, woodland deer, moss ruins, sunlit forest glades. *(Reuses existing handcrafted generator + renderer.)*
2. **Sakura Valley** — Spring hillside valley, curved vermilion **Torii gate**, traditional **Pagoda tea house**, arched red **moon bridge** over koi/lotus river, layered blossom canopies, hanging stone/paper lanterns, falling sakura petals.
3. **Frostveil Highlands** — Twilight snowy alpine valley, **aurora borealis ribbons**, cozy **timber log cabin** with glowing amber windows & chimney smoke, **frozen mirror lake** with cracked-ice highlights, snow-laden layered conifers, gentle snowfall.
4. **Goldenwind Plains** — Wide sunset countryside, **animated turning wooden windmill**, **swaying golden wheat terraces**, rolling wildflower hills, rustic stone farmhouse & split-rail fences, meandering brook, distant birds.
5. **Luminara Grove** — Enchanted twilight forest, **giant bioluminescent multi-cap mushrooms**, spirit-lit hanging-vine trees, **luminous mirror lake**, raised timber boardwalk, floating fireflies & soft teal/violet spore mist.
6. **Aetherfall** — Sunlit sky archipelago, **floating stone islands** with rocky cliff undersides, **twin sky waterfalls** pouring into drifting clouds below, **white marble citadel colonnade**, golden-domed shrine, glowing crystal spires, skybirds.

## 5. Forbidden Shortcuts
- No flat solid-color `fillRect` tree lollipops.
- No palette-swapping one single layout into six maps.
- No razor-sharp rotated rectangle "god-rays".
- No modifying combat, classes, bosses, equipment, skills, or save progression.
