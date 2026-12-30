---
name: nanobanana-pixel-pipeline
description: Workflow for generating static pixel-art assets with the image-generator (Nano Banana) subagent and cleaning them with tools/process_pixel.py.
---

# Nano Banana Pixel Pipeline

## Strict Rules
1. Only invoke the `image-generator` (Nano Banana) subagent for **static single objects**: floor tiles, walls, chests, sword/skill icons, SAO HUD frames, NPC/Boss portraits.
2. **Never** generate multi-frame animation sprite sheets (grids drift and break frame alignment).
3. Every generation prompt **must** include:
   `"flat 2D top-down pixel art, crisp pixel edges, no anti-aliasing, solid pure magenta background #FF00FF, centered, single object"`

## Processing Steps
1. Save the raw output image to `RawAssets/<asset_name>.png` (never commit `RawAssets/` or bundle it).
2. Run the Python cleanup script (`Pillow` + `numpy`) to key out `#FF00FF`, defringe pink halo pixels, crop tightly, and resize with `NEAREST` to `32x32` or `64x64`:
   ```powershell
   python tools/process_pixel.py RawAssets/<asset_name>.png public/assets/generated/<asset_name>.png --size 32
   ```
   For full seamless tiles that should not crop margins, pass `--no-crop`:
   ```powershell
   python tools/process_pixel.py RawAssets/floor_tile_01.png public/assets/generated/floor_tile_01.png --size 32 --no-crop
   ```
3. Reference the processed PNG in `BootScene.ts` via `assets/generated/<asset_name>.png` and keep a `loaderror` procedural fallback texture so gameplay never breaks if an asset is missing.
