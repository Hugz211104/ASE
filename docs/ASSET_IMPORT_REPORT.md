# AETHER SPIRE — AS-003: WAVE 1 ASSET IMPORT REPORT

**Date:** 2026-12-31  
**Branch:** `feature/gameplay-overhaul`  
**Scope:** Wave 1 Acquisition, License Verification, Selective Runtime Integration & Visual Preview (`?preview=wave1`)

---

## 1. Downloaded Packages, Archive Sizes & SHA-256 Hashes

All 6 official Wave 1 packages (8 files total) were acquired via official `$0` itch.io download flows into `RawAssets/itchio/original-downloads/` (excluded from Git via `.gitignore`).

| ID | Package / File | Creator | Size (Bytes) | SHA-256 |
| :--- | :--- | :--- | ---: | :--- |
| A-01 | `Pixel_Art_Top_Down_-_Basic_v1.2.3.zip` | Cainos | 2,622,004 | `1307DDF193B5D6B1F0FF93C78DCE2D793B4FA471D805EAA2164D072CE449AFDE` |
| A-02 | `RPG_Nature_Tileset.png` | Stealthix | 34,018 | `D20D775908895BF27F0AADEC21A71CD78F9B31E610DFE1BB77574721DAB69543` |
| A-02 | `IceTileset.png` | Stealthix | 34,196 | `24D98418AC9EAF1C3764471BC7FF001B20D8DE04EB0BE31D202337F483A8AB5C` |
| A-02 | `RPG_Nature_Tileset_Autumn.png` | Stealthix | 15,640 | `1DFAD4E11F677455552ECC92749EF9BC762BE82632200F9056F502F75D0B8ADC` |
| A-03 | `TopDownFantasy_Forest_v1.zip` | aamatniekss | 79,553 | `CFD6EE48B84DBA73FA915CAA6E17B99067F5C3A6AD65CBEE00DDDA45934C7970` |
| B-01/C-01 | `PixelWeatherFX_v1.0.zip` | michelclauwaert | 3,011,122 | `65843145AC3FBE557226A4CA1D8B7E0754674804401C8A28B7FFD83AEF15ED3D` |
| F-01 | `AustralWaves_CC0_Starter_Pack_v1.zip` | yörgen (`yorgenmusic`) | 66,253,972 | `875868E56A3551EFFEB224047EB536B16C3A04B89CB7E0A487598345CE36F56B` |
| F-02 | `Soft-Rooms-BGM-Loops-OGG.zip` | Sheetwise Studio | 3,047,538 | `B3C526D9DEE1524EE57CECD50A915C17E57533F6EFDAA4E968C1360E3064E522` |

---

## 2. Extracted Assets vs. Selectively Imported Runtime Assets

| Package | Extracted in Staging | Imported into `public/assets/external/` | Runtime Size |
| :--- | :--- | :--- | ---: |
| A-01 (Cainos) | 15 files (2.51 MB; skipped `.unitypackage` & overview PNG) | 6 core `32×32` PNG sheets (`cainos_grass/stone/wall/plants/props/struct`) | 223.8 KB |
| A-02 (Stealthix) | 3 PNGs (84 KB) | 3 seasonal `16×16` PNG sheets (`spring`, `autumn`, `snow`) | 81.9 KB |
| A-03 (aamatniekss) | 6 PNGs (74 KB; skipped 3 mockups) | 2 untouched `16×16` PNG sheets (`tiles`, `decorations`; **no AI edits**) | 13.6 KB |
| B-01 / C-01 (michelclauwaert) | 132 files (3.13 MB) | 6 ambient strips + 5 weather strips (11 PNG strips) | 79.6 KB |
| F-01 (AustralWaves) | 11 files (63 MB; 6 FLAC + 4 MP3 + README) | 1 ready MP3 (`amb_hearth_fire.mp3` — hearth/brazier ambience) | 898.7 KB |
| F-02 (Sheetwise Soft Rooms) | 10 files (3.0 MB; 8 OGG + README + LICENSE) | 3 selected OGG loops (`bgm_havenfall_village`, `bgm_title_sanctuary`, `bgm_deepwood_explore`) | 1,197.6 KB |
| Provenance Metadata | — | `metadata/wave1_provenance.json` | 3.1 KB |
| **TOTAL** | **177 staged files** | **26 runtime assets + 1 metadata JSON** | **2.44 MB (2,555,012 B)** |

---

## 3. B-01 / C-01 (`PixelWeatherFX`) License Inspection Result

- **Result:** **VERIFIED & APPROVED** after reading `RawAssets/itchio/extracted-staging/B01_michelclauwaert/PixelWeatherFX/LICENSE.txt`.
- **Permitted:** Unlimited personal & commercial projects; modify, recolor, cut, combine, edit; sell games including the assets as part of a larger work.
- **Prohibited:** Reselling, sharing, or redistributing original or modified files as standalone assets/packs; claiming as original art; NFTs or AI-training datasets.
- **AI Disclosure Preserved:** *"Made with AI assistance - programmatically generated pixel art (Python + Pillow), reviewed and curated."*

---

## 4. Audio Conversion Results & OGG/MP3 Compatibility Strategy

- **FFmpeg Limitation Reported Explicitly:** `ffmpeg` and `ffprobe` are **not installed** on this workstation (`Get-Command ffmpeg` → `NOT FOUND`). Per AS-003 rules, no unauthorized dependency was installed and no silent tool substitution was performed.
- **Impact:**
  - `F-01` (*AustralWaves*): The 3 master nature beds (`rain`, `wind`, `stream`) are 3.6–7.5 MB lossless **FLAC** files and were **not** imported raw into `public/assets/`. Only `08_FIRE_fire-crackling-01-f06ff5.mp3` (898.7 KB) was imported directly for Havenfall hearth ambience.
  - `F-02` (*Soft Rooms*): 3 seamless **OGG** loops (1.20 MB total) were imported directly. Generating companion MP3 fallbacks for older iOS Safari requires FFmpeg.
- **Runtime Strategy Implemented:** `Wave1AssetManifest.ts` performs runtime `canPlayType()` codec detection (`oggVorbis` / `mp3`) and loads only supported formats. `AmbientAudioController.ts` plays external OGG/MP3 loops when decoded and gracefully falls back to procedural `BgmSynth` on browsers without OGG support (e.g., iOS Safari).

---

## 5. Runtime Payload & Production Build Size

- **Wave 1 Runtime Additions:** **2.44 MB** (budget limit: **≤ 6.5 MB** → **37.5% of budget used**).
  - Environment PNGs: **0.32 MB** (budget ≤ 2.65 MB)
  - Ambient + Weather PNGs: **0.08 MB**
  - Audio (3 OGG + 1 MP3): **2.09 MB** (budget ≤ 3.50 MB)
- **Production Build (`npm run build`):**
  - `dist/assets/index-*.js`: `436.47 kB` (`123.53 kB` gzip)
  - `dist/assets/phaser-*.js`: `1,192.82 kB` (`317.86 kB` gzip)
  - **Total `dist/` size:** **4.77 MB**

---

## 6. Test & Browser Verification Results

- **`npm run typecheck`:** **PASS** (0 errors)
- **`npm run test`:** **PASS** (**20/20 tests** across 3 suites: `InventorySystem.test.ts` 15, `GameScene.cleanup.test.ts` 3, `Wave1AssetManifest.test.ts` 2)
- **`npm run build`:** **PASS** (386ms, 91 modules)
- **Production Preview Smoke Tests (`http://localhost:4173/`):**
  - **Wave 1 Visual Preview (`?preview=wave1`):** **PASS** — `Loaded Env:11 FX:11`, all **26/26** `assets/external/...` requests returned **HTTP 200**, 0 console errors.
  - **Full Production Gameplay (`/`):** **PASS** — Title → Town → Movement (`A`/`D`) → Mute Toggle (`M`) → Field → Pause → Save & Return to Title → Reload & Continue. All **15/15** lazy-loaded ambient/weather/audio requests returned **HTTP 200**, **0 console errors**, **0 uncaught exceptions**, **0 failed local requests**.

---

## 7. Remaining Issues & Next Steps

1. **FFmpeg unavailable locally:** Converting `F-01` FLAC nature beds (rain, wind, stream) to 96–112 kbps OGG + MP3 fallbacks (and creating MP3 fallbacks for `F-02` OGG loops for iOS Safari) awaits FFmpeg installation or offline conversion.
2. **Physical iOS Safari audio verification:** Remains unverified on real iOS hardware (desktop Chromium verified; graceful `BgmSynth` fallback is active when OGG is unsupported).
3. **Minor preview label overlap:** In `AssetPreviewScene.ts`, the label `A-03 aamatniekss Forest (16px 2x)` slightly overlaps `A-03 Forest Props` at `640×360` logical width (cosmetic preview board only).
4. **World Map Visual Swap:** Existing world map art (`public/assets/generated/`) is preserved untouched until you review `?preview=wave1` and approve proceeding to **AS-004**.
