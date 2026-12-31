# AETHER SPIRE — ASSET LICENSES & USAGE TERMS (AS-002.1 Corrected)

**Dual-Gate Approval Policy:**
Every asset requires **both** independent statuses to be clear before becoming `READY_TO_IMPORT`:
- `TECHNICAL_STATUS`: `APPROVED` | `NEEDS_REVIEW` | `REJECTED`
- `LICENSE_STATUS`: `VERIFIED` | `PENDING_FILE_INSPECTION` | `REJECTED`

No asset is labeled `CC0` without explicit evidence. Assets prohibiting standalone redistribution must only be embedded inside the compiled game application and never redistributed as raw asset packs.

---

## 1. Wave 1 Selected Packages — License Verification (6 Unique Packages)

| ID | Asset & Creator | Product URL | Price | Exact License | Commercial | Modify | Redistribution | Attribution | AI Restrictions / Notes | File Inspection Required? | `LICENSE_STATUS` |
| :--- | :--- | :--- | :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **A-01** | Pixel Art Top Down - Basic (*Cainos*) | https://cainos.itch.io/pixel-art-top-down-basic | Free | Custom Permissive Commercial | **YES** | **YES** | **NO** independent redistribution of original or modified files | Optional (appreciated) | Preserve original source files; do not redistribute raw/modified files | No (terms verified on product page) | **VERIFIED** |
| **A-02** | RPG Nature Tileset - Seasons (*Stealthix*) | https://stealthix.itch.io/rpg-nature-tileset | Free | **CC0 1.0 Universal** | **YES** | **YES** | Unrestricted (CC0) | Optional (appreciated) | None (Public Domain); includes seasonal variants (spring/summer/autumn/winter) | No (CC0 1.0 verified) | **VERIFIED** |
| **A-03** | Free Topdown Fantasy - Forest (*aamatniekss*) | https://aamatniekss.itch.io/topdown-fantasy-forest | Free | Custom Permissive Commercial | **YES** | **YES** | **NO** standalone redistribution or resale | Optional (appreciated) | **STRICT: Do NOT use these assets in AI-generated creations or AI training** | No (terms verified on product page) | **VERIFIED** |
| **B-01 / C-01** | Pixel Weather & Environment FX Pack 7 Free (*michelclauwaert*) | https://michelclauwaertgmailcom.itch.io/pixel-weather-environment-fx-pixel-fx-series-pack-7-free | Free | Custom Permissive Commercial *(NOT CC0)* | **YES** *(pending file check)* | **YES** *(pending file check)* | **NO** standalone redistribution or resale | Optional (appreciated) | **AI-Assisted Graphics Disclosure:** Pack uses programmatically/AI-assisted pixel art curated by creator | **YES — Must inspect bundled `LICENSE.txt` after extraction before runtime import** | **PENDING_FILE_INSPECTION** |
| **F-01** | AustralWaves CC0 Starter Pack (*yörgen*) | https://yorgenmusic.itch.io/australwaves-cc0-field-recordings | Free | **CC0 1.0 Universal** | **YES** | **YES** | Unrestricted (CC0) | **NO** (Public Domain) | None; select only needed clips and convert FLAC/WAV/MP3 → OGG offline | No (CC0 1.0 verified) | **VERIFIED** |
| **F-02** | Soft Rooms (*Sheetwise*) | https://sheetwise.itch.io/soft-rooms-bgm-loops | Free | **CC0 1.0 Universal** *(original 8 free tracks)* | **YES** | **YES** | Unrestricted (CC0) | **NO** (Public Domain) | None; prioritize the ~3 MB OGG package | No (CC0 1.0 verified) | **VERIFIED** |

---

## 2. Non-Wave-1 Verified / Deferred Packages — Corrected Records

| ID | Asset & Creator | Product URL | Exact License | Key Restrictions & Notes | `LICENSE_STATUS` |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **A-04** | Pipoya RPG Tileset 32x32 (*Pipoya*) | https://pipoya.itch.io/pipoya-rpg-tileset-32x32 | Custom Permissive Commercial | Commercial & personal game use allowed; **no** independent redistribution of original assets. | **VERIFIED** |
| **A-05** | Basic Caves & Dungeons Tileset 32x32 (*schwarnhild*) | https://schwarnhild.itch.io/basic-caves-and-dungeons-tileset-32x32-pixels | Custom Permissive Commercial | Commercial & edit allowed; **no** redistribution/resale; **STRICT: no AI/ML training or AI-based modification/upscaling**. | **VERIFIED** |
| **E-01** | Shikashi's Fantasy Icons Pack (*Matt Firth / shikashipx*) | https://shikashipx.itch.io/shikashis-fantasy-icons-pack | **CC BY 4.0** | Commercial & edit allowed; **Mandatory attribution:** `Matt Firth (shikashipx)` and `game-icons.net`. Use **non-weapon subset only**. | **VERIFIED** |
| **E-02** | Kenney UI Pack (*Kenney*) | https://kenney.itch.io/ | **CC0 1.0 Universal** | Public Domain; fallback UI reference only. | **VERIFIED** |
| **F-03** | Free 25 Fantasy RPG Game Tracks Vol.3 (*alkakrab*) | https://alkakrab.itch.io/ | Custom Permissive Commercial (`License.pdf`) | Commercial OK; **864 MB archive** — deferred from Wave 1; inspect `License.pdf` upon download. | **PENDING_FILE_INSPECTION** |
| **F-04** | 8-Bit Fantasy & Adventure (*xDeviruchi*) | https://xdeviruchi.itch.io/ | **CC BY-SA 4.0** | **Share-Alike (SA) copyleft obligation** requires legal review before embedding in a commercial/closed-source web build; deferred. | **PENDING_FILE_INSPECTION** |
| **F-05** | RPG Essentials SFX – Free! (*Leohpaz*) | https://leohpaz.itch.io/ | Custom Permissive Commercial | Commercial OK; no redistribution; no AI training. **Approved non-combat UI/environmental/foley subset ONLY** (exclude attack/hit/slash/impact/enemy death). | **VERIFIED** |
| **A-06, A-07, B-02, D-03** | Mines & Caves, reodesuxz, Foozle Magic, Pipoya Animated Water | See `ASSET_CATALOG.md` | Unverified exact product page / `LICENSE.txt` | Held back from approval until exact product URLs, technical specs, and license files are verified. | **PENDING_FILE_INSPECTION** |

---

## 3. Rejected Packages (6 Total)

| ID | Asset & Creator | Reason for `REJECTED` |
| :--- | :--- | :--- |
| **A-12** | Mystic Woods (Free Basic) — *Game Endeavor* | `LICENSE_STATUS: REJECTED` — Free tier is strictly non-commercial only. |
| **A-13** | Sprout Lands (Free Basic) — *Cup Nooble* | `LICENSE_STATUS: REJECTED` — Free tier is strictly non-commercial only. |
| **E-06** | BDragon1727 Pixel UI Packs (Free Tier) — *BDragon1727* | `LICENSE_STATUS: REJECTED` — Commercial use requires paid donation. |
| **B-05** | Kenney Foliage Sprites — *Kenney* | `TECHNICAL_STATUS: REJECTED` — 3D billboard style (Style C). |
| **D-04** | SunnyLand / Forest Environments — *Ansimuz* | `TECHNICAL_STATUS: REJECTED` — Side-view platformer perspective (Style C). |
| **G-04** | Kenney RPG Urban Kit — *Kenney* | `TECHNICAL_STATUS: REJECTED` — Modern urban theme (Style C). |
