#!/usr/bin/env python3
"""Process Nano Banana raw pixel art into clean Phaser-ready sprites/tiles.

Usage:
    python tools/process_pixel.py <input> <output> [--size 32] [--no-crop]
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


def build_magenta_mask(rgb: np.ndarray) -> np.ndarray:
    """Detect solid or anti-aliased pure magenta (#FF00FF) background pixels."""
    r = rgb[:, :, 0].astype(np.int16)
    g = rgb[:, :, 1].astype(np.int16)
    b = rgb[:, :, 2].astype(np.int16)
    strict_magenta = (r >= 190) & (g <= 90) & (b >= 190)
    soft_magenta = ((r - g) > 85) & ((b - g) > 85) & (np.abs(r - b) < 75)
    return strict_magenta | soft_magenta


def defringe_pink_edges(rgba: np.ndarray) -> np.ndarray:
    """Remove residual magenta spill on 1px opaque borders touching transparency."""
    out = rgba.copy()
    alpha = out[:, :, 3]
    transparent = alpha == 0

    if not np.any(transparent):
        return out

    # Compute 4-connected + diagonal adjacency to transparent pixels
    pad = np.pad(transparent, 1, mode="constant", constant_values=False)
    touches_bg = (
        pad[:-2, 1:-1]
        | pad[2:, 1:-1]
        | pad[1:-1, :-2]
        | pad[1:-1, 2:]
        | pad[:-2, :-2]
        | pad[:-2, 2:]
        | pad[2:, :-2]
        | pad[2:, 2:]
    )

    r = out[:, :, 0].astype(np.int16)
    g = out[:, :, 1].astype(np.int16)
    b = out[:, :, 2].astype(np.int16)
    pink_spill = (~transparent) & touches_bg & ((r - g) > 35) & ((b - g) > 35)
    out[pink_spill, 3] = 0

    # Clamp milder magenta tint on remaining edge pixels
    remaining_edge = (~(out[:, :, 3] == 0)) & touches_bg & (r > g) & (b > g)
    if np.any(remaining_edge):
        r_e = out[:, :, 0].astype(np.int16)
        g_e = out[:, :, 1].astype(np.int16)
        b_e = out[:, :, 2].astype(np.int16)
        excess = np.minimum(r_e - g_e, b_e - g_e)
        mild = remaining_edge & (excess > 12)
        out[mild, 0] = np.clip(r_e[mild] - excess[mild], 0, 255).astype(np.uint8)
        out[mild, 2] = np.clip(b_e[mild] - excess[mild], 0, 255).astype(np.uint8)

    return out


def crop_and_square(img: Image.Image) -> Image.Image:
    """Crop tightly to non-transparent bounds and center in a square canvas."""
    bbox = img.getbbox()
    if bbox is None:
        return img
    cropped = img.crop(bbox)
    side = max(cropped.width, cropped.height)
    square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    offset_x = (side - cropped.width) // 2
    offset_y = (side - cropped.height) // 2
    square.paste(cropped, (offset_x, offset_y))
    return square


def process_pixel_art(
    input_path: Path,
    output_path: Path,
    size: int,
    no_crop: bool,
) -> tuple[tuple[int, int], float]:
    img = Image.open(input_path).convert("RGBA")
    rgba = np.array(img, dtype=np.uint8)

    magenta = build_magenta_mask(rgba[:, :, :3])
    rgba[magenta, 3] = 0
    rgba = defringe_pink_edges(rgba)

    clean = Image.fromarray(rgba, mode="RGBA")
    if not no_crop:
        clean = crop_and_square(clean)

    resized = clean.resize((size, size), Image.Resampling.NEAREST)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    resized.save(output_path, format="PNG")

    final_alpha = np.array(resized)[:, :, 3]
    opaque_ratio = float(np.mean(final_alpha > 0))
    return resized.size, opaque_ratio


def main() -> None:
    parser = argparse.ArgumentParser(description="Clean and resize pixel-art PNG assets.")
    parser.add_argument("input", type=Path, help="Input image path (e.g. RawAssets/tile.png)")
    parser.add_argument("output", type=Path, help="Output PNG path (e.g. public/assets/generated/tile.png)")
    parser.add_argument("--size", type=int, default=32, help="Square output dimension in pixels (default: 32)")
    parser.add_argument("--no-crop", action="store_true", help="Do not crop transparent margins before resizing")
    args = parser.parse_args()

    out_size, opaque_ratio = process_pixel_art(args.input, args.output, args.size, args.no_crop)
    print(f"Processed {args.input} -> {args.output} | size={out_size[0]}x{out_size[1]} | opaque={opaque_ratio:.1%}")


if __name__ == "__main__":
    main()
