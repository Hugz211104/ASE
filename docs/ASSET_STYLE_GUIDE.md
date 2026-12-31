# AETHER SPIRE — ASSET STYLE GUIDE

**Document ID:** AS-002 / Style Guide  
**Engine Baseline:** Phaser 3 (`3.90.0`), TypeScript, Vite, HTML5 Canvas  
**Rendering Mode:** `pixelArt: true`, `roundPixels: true`, `antialias: false`, CSS `image-rendering: pixelated`

---

## 1. Creative Vision & Target Atmosphere

Aether Spire is an original **Magical Medieval Fantasy** 2D top-down pixel-art Open World Action RPG inspired by the sense of wonder, layered floor-world exploration, and atmospheric discovery of classic fantasy RPG worlds (without reproducing any copyrighted characters, maps, or artwork).

**Core Mood Pillars:**
- **Emerald Deepwood (P0):** Sun-dappled enchanted woodlands, mossy paths, glowing fireflies, gentle leaf fall, clear streams, and ancient stone markers.
- **Havenfall Village (P1):** Warm timber-and-stone medieval sanctuary with cobblestone plazas, flickering braziers, market/smith props, and welcoming acoustic ambience.
- **Biome Diversity (P2):** Distinct, readable palettes across `azure_coast`, `shadow_cavern`, `crystal_grotto`, `ashen_ruins`, and `frost_sanctum`.

---

## 2. Technical Pixel Art Standards (Verified from Codebase)

| Parameter | Aether Spire Baseline | Rule for Imported Assets |
| :--- | :--- | :--- |
| Logical Base Viewport | `640×360` (`Phaser.Scale.EXPAND`) | Design for crisp nearest-neighbor scaling |
| World Tile Grid | `32×32 px` (`TILE_SIZE = 32`) | Prefer native `32×32 px`; `16×16 px` permitted **only** at exact `2×` integer scale (never fractional scaling) |
| Props & Interactables | `32×32 px` (chests, braziers, banners, ore) | `32×32` or `32×64` (tall trees/ruins) anchored to tile base |
| Character / Wildlife Scale | Player/NPC `32×32`, Bosses `48×48` | Non-combat wildlife must stay `16×16` to `32×32` so fauna never competes visually with enemies |
| Ambient / Weather VFX Sheets | Horizontal PNG strips (`64×64`, `72×72`, `96×96`), 4–14 frames, 14–28 fps | Transparent PNG sprite sheets (`scene.load.spritesheet`); seamless tiling preferred for weather overlays |
| World Baking Architecture | `WorldRenderer.ts` bakes static terrain into `RenderTexture` + `overlayProps` | Static ground/wall tiles bake into 1 draw call; animated water/trees/lights spawn selectively as lightweight sprites |
| Audio Pipeline | Currently 100% Web Audio API synth (`AudioManager.ts`, `BgmSynth.ts`) | Import **OGG** (primary) + **MP3/WAV** fallback; seamless loop points; normalized to `-14 LUFS` (BGM) / `-18 LUFS` (ambient beds) |

---

## 3. Visual Cohesion & Style Rules

1. **Perspective:** Strictly **3/4 top-down RPG** (front-facing roofs/walls with visible top faces). Side-view platformer art (`Style C`) and isometric art are rejected.
2. **Pixel Density:** Uniform texel size across the viewport. Never mix high-res vector/HD painted sprites with `16×16`/`32×32` pixel art.
3. **Outlines:** Soft colored dark outlines (deep indigo/charcoal/forest-shadow `#120a24`–`#1e293b`), avoiding harsh pure `#000000` outer strokes on soft natural foliage.
4. **Lighting Direction:** Top-left key light with subtle warm highlights and cool ambient shadows so sprites harmonize with `WeatherSystem.ts` day/dawn/dusk/night tinting.
5. **Color Palette Anchors (from `src/config/environmentConfig.ts`):**
   - **Emerald Deepwood:** Deep canopy `#1e3b25`, dirt path `#7a6248`, ambient accents `#86efac` / `#fef08a`
   - **Azure Coastline:** Warm sand `#6b5b36`, boardwalk `#a6895b`, ocean/sky `#38bdf8` / `#7dd3fc`
   - **Shadow Cavern:** Slate stone `#1f2430`, path `#475569`, torch accents `#f97316`
   - **Quartz Crystal Grotto:** Violet stone `#24193d`, crystal vein `#5b3d8c`, glow `#67e8f9` / `#e879f9`
   - **Ashen Ruins:** Volcanic ash + ember `#fb923c`
   - **Frostpeak Sanctum:** Glacial blue/white + aurora cyan
6. **UI Consistency:** Aether Spire already has a cohesive dark-violet/gold pixel GUI (`src/assets/gui/` + `hd-ui.css`). External UI packs should only supplement missing non-weapon icons, quest/discovery ornaments, or bitmap fonts — never replace the existing HUD wholesale.

---

## 4. Style Compatibility Rating Rubric

- **Rating A (Excellent Match):** Native `32×32` or crisp `16×16` (`2×`) top-down pixel art; matching outline weight, fantasy palette, and nearest-neighbor clarity. Ready to use as-is.
- **Rating B (Usable After Modification):** Correct perspective and pixel-art medium, but requires minor palette grading, `2×` integer scaling, or selective cherry-picking of frames/tiles (allowed only when license permits modification).
- **Rating C (Poor Visual Match — Reject):** Wrong perspective (side-view/isometric), non-pixel vector/3D billboard style, incompatible modern/sci-fi theme, or severe pixel-density clash.
