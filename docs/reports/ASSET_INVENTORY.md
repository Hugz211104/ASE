# AETHER SPIRE — Asset Inventory (`ASSET_INVENTORY.md`)

Date: 2027-01-02 | Total scanned assets in `public/assets/`: **548 files**

## 1. Asset Directory Summary
| Category | Path | Files | Visual Role | Current Quality | Status |
| :--- | :--- | :---: | :--- | :--- | :--- |
| Havenfall / Deepwood Atlases | `public/assets/external/` | 50 | Hyptosis, Cainos, ansimuz, Stealthix, Hearth & Hollow buildings/trees/props | High (minor style mixing) | Keep; standardize usage & tints |
| Generated Pixel Assets | `public/assets/generated/` | 28 | Fallback/core tiles, chest, portal, brazier, banner, enemies, bosses | Mixed (good icons; `banner_prop` redundant in town) | Keep; remove duplicate `banner_prop` from Havenfall |
| GUI Frames & Slots | `public/assets/gui/` | 50 | Dragon Regalia 9-slice frames, bars, buttons, cursors, portrait & gear slots | High | Keep |
| Item & Equipment Icons | `public/assets/icons/` | 144 | Weapons, armor, rings, amulets, potions, materials | Good | Keep |
| Skill Icons | `public/assets/skills/` | 18 | Active skill slot artwork | Good | Keep |
| UI Extras | `public/assets/ui/` | 16 | Misc UI badges & overlays | Good | Keep |
| VFX Spritesheets | `public/assets/vfx/` | 36 | Pixel fire, water splash, tornado, lightning, wind gust, sun pillar | High (`vfx_sun_pillar` overused in town) | Keep; gate `vfx_sun_pillar` to non-town |
| Genshin-style VFX | `public/assets/vfx_genshin/` | 4 | Animated arcane magic circles / sigils | High | Keep |
| Wave 4 Settlements/Classes/Mobs | `public/assets/wave4/` | 56 | Tiny Swords buildings, 12 hero class sheets, 10 mobs, 6 bosses, crystals, world-tree | Good (fractional scales on buildings) | Keep; audit scale in Phase 2 |
| Wave 5 Props | `public/assets/wave5/` | 24 | Houses, oaks, pines, anvil, furnace, bonfire, bridges | Good (underused in settlements!) | Keep; leverage in Phase 2 |
| World Map | `public/assets/worldmap/` | 8 | Illustrated isometric map + 7 crisp pins | High (edge crop/letterbox minor) | Keep |

## 2. Runtime Procedural Visual Textures (Current Implementation)
| Texture Key | Source File | Purpose | Quality Status |
| :--- | :--- | :--- | :--- |
| `__env_sun_soft_grad` | `WeatherSystem.ts` | Diagonal viewport sunlight wash | Good (smooth gradient) |
| `__env_dark_torch_mask` | `WeatherSystem.ts` | Radial torchlight darkness mask | Good |
| `__hf_soft_radial_glow` | `HavenfallRenderer.ts` | Lamp, brazier, campfire & portal additive glow | Good |
| `__env_soft_sunbeam` | `SoftLightTextures.ts` | Soft-feathered diagonal light shafts (all 4 edges → 0 alpha) | **Done** (replaced hard rect beams) |
| `__hf_garden_pond` | `HavenfallLifePass.ts` | Pixel-art dithered pond with mossy stones, reeds & lotus | **Done** |
| `__hf_plaza_medallion` | `HavenfallRenderer.ts` | Central Havenfall compass mosaic (`144×144`, `alpha: 0.56`) | **Done** |
| `__dw_crystal_creek_basin` | `CrystalCreekTextures.ts` | Layered organic creek basin + foaming plunge pool | **Done** (foam widened) |
| `__dw_unified_bridge` | `CrystalCreekTextures.ts` | Single-span timber-and-stone arched bridge | **Done** |
| `__tb_palisade_tile` | `SettlementTextures.ts` | Timberbrook sharpened log palisade wall (32×32) | **Done** (live-inspected) |
| `__tb_farm_bed` | `SettlementTextures.ts` | Timberbrook tilled loam crop bed with wheat & sprouts (96×64) | **Done** (live-inspected) |
| `__ih_royal_wall_tile` | `SettlementTextures.ts` | Ironhaven coursed ashlar battlement wall (32×32) | **Done** (live-inspected) |
| `__ih_royal_carpet_tile` | `SettlementTextures.ts` | Ironhaven woven blue-and-gold boulevard runner (32×32) | **Done** (live-inspected) |
