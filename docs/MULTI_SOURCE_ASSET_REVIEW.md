# AETHER SPIRE — MULTI-SOURCE ASSET REVIEW & STYLE COMPATIBILITY (AS-005.2)

> **Goal:** Select a **single cohesive, illustrated Pixel Art visual family** to completely replace the primitive geometric Havenfall structures — without mixing clashing art styles.

---

## 1. Art Style Compatibility Matrix

Criteria evaluated against Aether Spire's target atmosphere (**rich medieval fantasy, 3/4 top-down pixel art, cohesive shading & outlines, nearest-neighbor `32×32` world grid**):

| Style Family | Perspective | Pixel Density & Detail | Palette & Shading | Outline Consistency | Havenfall + Deepwood Fit | Grade | Recommendation |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **CraftPix Top-Down Medieval Series** (`MS-A01..A04`, `MS-B01..B02`, `MS-C01..C04`, `MS-D01..D02`) | 3/4 Top-Down | High detail, rich hand-shaded pixel sprites | Warm medieval fantasy earth/wood/stone + lush emerald greens | Consistent dark warm-brown outlines across all packs | **Covers all 7 Havenfall districts, Guild Hall, Inn, Market Stalls, Fortress Gate, 48 Trees, and 4-dir Wildlife in ONE studio style** | **A** | **PRIMARY SELECTION (Recommended)** |
| **Existing Wave 1 Ground/Nature** (`Cainos A-01`, `Stealthix A-02`, `aamatniekss A-03` — already imported) | 3/4 Top-Down | `32×32` (Cainos) / `16×16 @ 2×` | Crisp fantasy grass, cobble, stone | Medium dark outlines | Harmonizes cleanly as base ground/cobble layer beneath CraftPix buildings | **A-** | **KEEP & PAIR WITH CRAFTPIX** |
| **OpenGameArt CC-BY 3.0/4.0** (`MS-C05` Castle Tiles, `MS-D03..D05` Wildlife) | 3/4 Top-Down | Native `32×32` RPG scale | Classic JRPG shaded palette | Medium outlines | Good supplemental wildlife or castle stonework; avoid mixing with CraftPix buildings on the same tile | **B+** | **BACKUP / SUPPLEMENT** |
| **GameDev Market Free** (`MS-C06` StesProject `32×32` Fantasy World) | 3/4 Top-Down | Native `32×32` autotiles | Rich fantasy stone & forest | Crisp pixel outlines | Strong backup for modular castle walls & forest cliffs | **B+** | **BACKUP** |
| **Kenney CC0 Micro-Pixel** (`MS-A05..A06`, `MS-C07`, `MS-D07`) | Top-Down / 3/4 | `16×16` minimalist micro-pixel | Bright flat saturated colors | Thin/minimal outlines | Cleanest CC0 license, but visually too minimalist/flat next to detailed medieval-fantasy sprites | **B-** | **DO NOT MIX WITH CRAFTPIX** (Reserve for prototyping/UI) |
| **OpenGameArt LPC CC-BY-SA / GPL** (`MS-A08..A09`, `MS-B04..B05`) | 3/4 Top-Down | Native `32×32` | Good classic RPG style | Consistent LPC outlines | Strong art, but **Share-Alike / GPL copyleft** creates legal friction for commercial game builds | **B** *(License Risk)* | **DEFER / AVOID** |

---

## 2. Recommended Unified Acquisition Wave (Zero Style Mixing)

To make Havenfall look like **one handcrafted fantasy RPG** (matching the SAO / Shangri-La Frontier / Overlord moodboard), acquire **only the unified CraftPix Top-Down Medieval Fantasy Suite (8 core packs)**:

| Priority | ID | Pack | Exact Role in Havenfall & Deepwood |
| :---: | :--- | :--- | :--- |
| **P0** | **MS-A01** | Free Village Pixel Tileset for Top-Down Defense | **Market Street** (vendor stalls, crates, barrels, carts), **Residential Houses**, street lamps, animated doors, village fences |
| **P0** | **MS-A02** | Free Top-Down Pixel Art Guild Hall Asset Pack | **Adventurer Guild** (real medieval Guild Hall building, signage, banners, quest bulletin board) |
| **P0** | **MS-A03** | Main Character's Home – Free Top-Down Pixel Art Asset | **Adventurer Inn / Residential Cottage** (warm red-roofed house, garden plots, woodpile, well, bushes) |
| **P0** | **MS-C01** | Free Medieval Fortress Top-Down Pixel Minigame Kit | **Town Gate & Perimeter Fortifications** (stone fortress walls & corners, stone arch doorway, animated wooden double-door gate, torches, boulders, pine & round trees) |
| **P1** | **MS-A04** | Free Chapel Pixel Art Top-Down Asset Pack | **Central Plaza & Blacksmith Accent** (stone sanctuary architecture, statues, iron fences, plaza flowers) |
| **P1** | **MS-B01** | Free Top-Down Trees Pixel Art | **Rich Vegetation Diversity** (48 layered trees — oaks, pines, sakura, birches, logs, shrubs — eliminating repetitive identical trees) |
| **P1** | **MS-B02** | Free Forest Objects Top Down Pixel Art | **Emerald Deepwood & Town Outskirts** (ancient vine arches, mushrooms, mossy trees, willows) |
| **P2** | **MS-D01** | Free Top-Down Hunt Animals Pixel Sprite Pack | **Living Wildlife** (4-dir animated rabbits, foxes, deer, grouse for forest/outskirts ambience) |

*(Optional P2 backup if any CraftPix pack has unexpected pixel scale after extraction: **MS-C06** `Top-down Tileset 32x32 - Fantasy World` on GameDev Market and **MS-C05** `Castle Tiles for RPG's` on OpenGameArt.)*

---

## 3. Contact Sheet & Visual Comparison Board Plan (Post-Approval Gate)

Because AS-005.2 strictly prohibits downloading files or editing production code before developer approval, the visual verification pipeline will execute immediately upon your approval in **AS-005.3**:

1. **Acquire & Extract** the approved CraftPix packs into gitignored `RawAssets/craftpix/original-downloads/` & `extracted-staging/`, verify exact native pixel dimensions and `LICENSE.txt` inside each ZIP.
2. **Generate Contact Sheets** (`?preview=havenfall-v2`) displaying side-by-side:
   - Sheet 1: **Buildings Gallery** (Guild Hall, Inn, Blacksmith Workshop, Residential Houses, Market Stalls).
   - Sheet 2: **Nature Gallery** (Oak, Pine, Birch, Willow, Bushes, Flowers, Rocks, Logs).
   - Sheet 3: **Architecture Gallery** (Modular Fortress Stone Walls, Corners, Gate Arch, Double Doors, Fences).
   - Sheet 4: **Ambient Wildlife Gallery** (Deer, Fox, Rabbit, Grouse — live looping sprites).
   - Sheet 5: **Before vs. After Composed Havenfall (`30×24`)** — Day, Night, Rain, Fog, and Collision Overlay.
3. **Approval Gate:** Replace default `HavenfallRenderer.ts` production visuals **only** after the composed `?preview=havenfall-v2` demonstrates crisp nearest-neighbor pixel art with zero primitive rectangle buildings.

---

## 4. Approval Status Summary

- **Total Verified Free (`$0`) Candidates Catalogued:** **29** (24 in main tables + 5 additional inspected)
- **Recommended Primary Suite (Grade A, Zero Copyleft, Zero itch.io):** **8 CraftPix packs** (`MS-A01`, `MS-A02`, `MS-A03`, `MS-A04`, `MS-B01`, `MS-B02`, `MS-C01`, `MS-D01`)
- **Deferred / Avoided Due to Share-Alike License Risk:** **4 OGA LPC packs** (`MS-A08`, `MS-A09`, `MS-B04`, `MS-B05`)
- **Rejected (Non-Pixel Art):** **1** (`Kenney RPG Base`)
- **Production Code Modified:** **NONE**
- **Files Downloaded:** **NONE**
