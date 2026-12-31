# AETHER SPIRE — WAVE 1 ASSET IMPORT MANIFEST (AS-002.1)

**Target Scope:** Havenfall (`TOWN`) & Emerald Deepwood (`FIELD` — Biome 1)  
**Target Engine:** Phaser 3.90 / TypeScript / Vite (`32×32` base grid, nearest-neighbor `pixelArt: true`)  
**Total Unique Packages in Wave 1:** **6** (`5 READY_TO_IMPORT`, `1 PENDING_FILE_INSPECTION`)  
**Execution Status:** **PREPARED — AWAITING EXPLICIT DEVELOPER APPROVAL BEFORE DOWNLOAD (AS-003)**

---

## 1. Selected Wave 1 Packages

### Package 1 — `A-01`: Pixel Art Top Down - Basic
- **Creator:** Cainos
- **Product URL:** https://cainos.itch.io/pixel-art-top-down-basic
- **Price:** Free ($0)
- **License:** Custom Permissive Commercial (commercial use & modification permitted; **no** independent redistribution of original or modified asset files)
- **Attribution:** Optional (appreciated: *"Environment tiles & props by Cainos"*)
- **Source Dimensions:** `32×32 px` base tile grid (PNG sprite sheets)
- **Technical Compatibility:** `APPROVED` (1:1 native match to `TILE_SIZE = 32`, nearest-neighbor ready, bakes directly into `WorldRenderer` `RenderTexture`)
- **License Status:** `VERIFIED` → **READY_TO_IMPORT**
- **Intended Use:** Stone plazas, stairways, ancient walls, mossy ruins, pillars, and town/ruin architectural props
- **Target Region:** Havenfall (`TOWN`) & Emerald Deepwood landmarks (`FIELD`)
- **Runtime Priority:** P0 (Core static environment)
- **Estimated Download / Extracted Size:** ~1–3 MB zip / ~3–5 MB extracted (runtime subset: **< 0.5 MB** PNG)
- **Required Conversion:** None (select needed `32×32` tiles/props only; preserve original files untouched)
- **Licensing Restrictions:** Do not redistribute original or modified source files outside compiled game build
- **Verification Evidence:** Product page license terms verified in AS-002 & AS-002.1

---

### Package 2 — `A-02`: RPG Nature Tileset - Seasons
- **Creator:** Stealthix
- **Product URL:** https://stealthix.itch.io/rpg-nature-tileset
- **Price:** Free ($0)
- **License:** **CC0 1.0 Universal** (Public Domain)
- **Attribution:** Optional (appreciated: *"Seasonal nature tileset by Stealthix (CC0)"*)
- **Source Dimensions:** `16×16 px` tiles (PNG) with 4 seasonal variants (Spring, Summer, Autumn, Winter)
- **Technical Compatibility:** `APPROVED` (exact integer `2×` scale = `32×32 px`; zero fractional distortion)
- **License Status:** `VERIFIED` → **READY_TO_IMPORT**
- **Intended Use:** Forest ground grass variants, dirt/moss paths, seasonal trees, shrubs, bushes, water edges
- **Target Region:** Emerald Deepwood (`FIELD`, with seasonal/weather tinting)
- **Runtime Priority:** P0 (Core forest terrain & vegetation)
- **Estimated Download / Extracted Size:** ~0.5–1.5 MB zip / ~1–2 MB extracted (runtime subset: **< 0.4 MB** PNG)
- **Required Conversion:** Render at exact `2×` integer scale in Phaser (or offline `2×` nearest-neighbor bake into a runtime atlas while preserving originals)
- **Licensing Restrictions:** None (CC0 1.0)
- **Verification Evidence:** CC0 1.0 Universal license verified on itch.io product page

---

### Package 3 — `A-03`: Free Topdown Fantasy - Forest
- **Creator:** aamatniekss
- **Product URL:** https://aamatniekss.itch.io/topdown-fantasy-forest
- **Price:** Free ($0)
- **License:** Custom Permissive Commercial (commercial use & modification permitted; no standalone redistribution; **no AI-generated creations or AI training**)
- **Attribution:** Optional (appreciated: *"Forest environment art by aamatniekss"*)
- **Source Dimensions:** `16×16 px` tiles & forest props (PNG)
- **Technical Compatibility:** `APPROVED` (exact integer `2×` scale = `32×32 px`)
- **License Status:** `VERIFIED` → **READY_TO_IMPORT**
- **Intended Use:** Forest floor scatter props — mushrooms, fallen logs, reeds, ferns, small shrubs
- **Target Region:** Emerald Deepwood (`FIELD`)
- **Runtime Priority:** P0 (Forest micro-details & environmental storytelling)
- **Estimated Download / Extracted Size:** ~0.3–1 MB zip / ~1 MB extracted (runtime subset: **< 0.25 MB** PNG)
- **Required Conversion:** Exact `2×` integer scale only (**NEVER** run through any AI upscaler or AI recolor tool)
- **Licensing Restrictions:** No standalone redistribution; strictly prohibited from AI-generated creations or AI training
- **Verification Evidence:** Creator commercial license & AI prohibition verified in AS-002 & AS-002.1

---

### Package 4 — `B-01 / C-01`: Pixel Weather & Environment FX (Pixel FX Series Pack 7 Free)
- **Creator:** michelclauwaert
- **Product URL:** https://michelclauwaertgmailcom.itch.io/pixel-weather-environment-fx-pixel-fx-series-pack-7-free
- **Price:** Free ($0)
- **License:** Custom Permissive Commercial *(NOT CC0)* — commercial & personal game use allowed, no resale/standalone redistribution
- **Attribution:** Optional (verify exact wording in bundled `LICENSE.txt`)
- **Source Dimensions:** PNG sprite sheets — **37 animated weather & environment FX** (rain, heavy rain, snow, fog, lightning, falling leaves, fireflies, aurora; seamless tiling)
- **Technical Compatibility:** `APPROVED` (Phaser `scene.load.spritesheet` + `WeatherSystem.ts` / `VfxSprites.ts`)
- **License Status:** `PENDING_FILE_INSPECTION` → **CONDITIONAL GATE (Inspect bundled `LICENSE.txt` immediately after extraction before importing any PNG into `public/assets/`)**
- **Intended Use:** Emerald Deepwood fireflies, falling leaves, light/heavy rain, mystic fog, and storm ambience *(1 shared package covering both B-01 and C-01)*
- **Target Region:** Emerald Deepwood (`FIELD`) & Havenfall (`TOWN`)
- **Runtime Priority:** P0 (Atmosphere & weather loops)
- **Estimated Download / Extracted Size:** ~3–8 MB zip / ~8–15 MB extracted (runtime subset: **< 1.5 MB** PNG strips for P0 weather/ambient only)
- **Required Conversion:** Cherry-pick only P0 loops (fireflies, leaves, rain, fog); verify frame width/height & strip layout before registering in `VfxSprites.ts`
- **Licensing Restrictions:** No raw redistribution/resale; **AI-assisted graphics disclosure** recorded (programmatically generated & curated by creator)
- **Verification Evidence:** Product page terms & AI disclosure verified; final approval gated on inspecting `LICENSE.txt` post-extraction

---

### Package 5 — `F-01`: AustralWaves CC0 Starter Pack
- **Creator:** yörgen (`yorgenmusic`)
- **Product URL:** https://yorgenmusic.itch.io/australwaves-cc0-field-recordings
- **Price:** Free ($0)
- **License:** **CC0 1.0 Universal** (Public Domain)
- **Attribution:** Not required (optional: *"Nature field recordings by yörgen / AustralWaves (CC0)"*)
- **Source Dimensions / Formats:** Master stereo **FLAC / MP3 / WAV** field recordings (~238 MB archive for v2, 86 min total; **does NOT ship ready-to-use OGG**)
- **Technical Compatibility:** `APPROVED` (after offline selection & OGG conversion)
- **License Status:** `VERIFIED` → **READY_TO_IMPORT** *(with offline clip trimming & OGG conversion)*
- **Intended Use:** 3–4 short seamless ambient beds (20–30s each): gentle forest wind, light rain, heavy rain, stream/water ambience
- **Target Region:** Emerald Deepwood (`FIELD`) & Havenfall (`TOWN`)
- **Runtime Priority:** P0 (Environmental audio immersion)
- **Estimated Download / Extracted Size:** ~238 MB download archive → **< 2.0 MB runtime** (3–4 trimmed 20–30s loops encoded at 96–112 kbps OGG Vorbis, mono/stereo normalized to `-18 LUFS`)
- **Required Conversion:** **YES** — extract offline, select only 3–4 clips, trim clean loop points, convert FLAC/WAV → OGG (+ optional lightweight MP3 fallback for Safari if needed)
- **Licensing Restrictions:** None (CC0 1.0)
- **Verification Evidence:** CC0 1.0 license & FLAC/MP3 archive details verified in AS-002.1

---

### Package 6 — `F-02`: Soft Rooms
- **Creator:** Sheetwise
- **Product URL:** https://sheetwise.itch.io/soft-rooms-bgm-loops
- **Price:** Free ($0)
- **License:** **CC0 1.0 Universal** (original 8 free tracks)
- **Attribution:** Not required (optional: *"Music ('Soft Rooms') by Sheetwise (CC0)"*)
- **Source Dimensions / Formats:** **~3 MB OGG package** (prioritized) + 16-bit WAV option; 8 seamless 8-bar calm BGM loops
- **Technical Compatibility:** `APPROVED` (game-engine ready OGG loops for Phaser `scene.load.audio`)
- **License Status:** `VERIFIED` → **READY_TO_IMPORT**
- **Intended Use:** Calm Havenfall Village (`TOWN`) BGM & Title/Menu peaceful loop (select 2–3 best tracks)
- **Target Region:** Havenfall (`TOWN`) & Title Screen
- **Runtime Priority:** P0 / P1 (Village atmosphere)
- **Estimated Download / Extracted Size:** **~3 MB OGG zip** → **~1.0–1.5 MB runtime** (2–3 selected OGG loops)
- **Required Conversion:** None for OGG (download the ~3 MB OGG package directly; optional MP3 fallback only if iOS Safari OGG playback requires it)
- **Licensing Restrictions:** None (CC0 1.0 on original 8 tracks)
- **Verification Evidence:** CC0 1.0 license & ~3 MB OGG package verified in AS-002.1

---

## 2. Proposed Import Order (AS-003 Execution Sequence)

1. **Gate 0 (License File Check):** Extract `B-01 / C-01` in a temporary staging folder outside `public/` and inspect `LICENSE.txt`. Confirm commercial web embedding + modification permissions before moving any files.
2. **Stage 1 — Static Terrain & Props (`A-01`, `A-02`, `A-03`):** Import selected PNG sheets for Havenfall (`A-01`) and Emerald Deepwood (`A-02`, `A-03`) into `public/assets/env/` (preserving original filenames in a manifest).
3. **Stage 2 — Ambient & Weather Loops (`B-01 / C-01`):** Import only P0 seamless strips (fireflies, falling leaves, light/heavy rain, mystic fog) into `public/assets/vfx/env/`.
4. **Stage 3 — Audio Ambience & Village BGM (`F-02`, `F-01`):** Import 2–3 OGG loops from `F-02` (`Soft Rooms`) directly, and 3–4 trimmed/converted OGG ambient beds from `F-01` (`AustralWaves`) into `public/assets/audio/`.

---

## 3. Duplicate Detection Plan

- **Shared Pack Deduplication:** `B-01` and `C-01` map to 1 single download (`pixel-weather-environment-fx`). Never download twice.
- **Overlap Audit Against Existing `public/assets/`:** Before adding any file, compare against existing `public/assets/generated/` (22 PNGs) and `public/assets/vfx/` (35 sheets). Do **not** import rain/lightning/mist strips that duplicate existing `vfx_sky_lightning.png` or `vfx_mist_wisp.png` unless replacing a lower-quality strip with explicit approval.
- **SHA-256 Checksum Check:** Record file hash + source package ID for every imported file in a Wave 1 import log during AS-003 to prevent redundant copies.

---

## 4. Runtime Budgets (Web Browser Deployment)

| Budget Category | Target Limit (Wave 1 Runtime Subset) | Notes |
| :--- | :--- | :--- |
| **Total Wave 1 Runtime Footprint** | **≤ 6.5 MB** compressed | Keeps initial web load snappy alongside `phaser.js` (318 kB gzip) + `index.js` (120 kB gzip) |
| **Texture Budget (Env + Weather PNGs)** | **≤ 2.65 MB** disk / **≤ 16 MB** GPU VRAM | `A-01` (<0.5 MB) + `A-02` (<0.4 MB) + `A-03` (<0.25 MB) + `B-01/C-01` (<1.5 MB); static tiles baked into 1 `RenderTexture` |
| **Audio Budget (Ambient + Village BGM)** | **≤ 3.5 MB** compressed | `F-02` (1.0–1.5 MB, 2–3 loops) + `F-01` (≤ 2.0 MB, 3–4 converted OGG loops); lazy-load audio after `BootScene` or stream on zone enter |
| **Performance Budget** | **60 FPS** desktop / **≥ 45–60 FPS** mobile | Static terrain = 1 draw call (`RenderTexture`); cap concurrent animated ambient sprites (fireflies/leaves) to ≤ 24 active sprites; reuse pooled sprites |
