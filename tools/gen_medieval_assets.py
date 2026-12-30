#!/usr/bin/env python3
"""Generate crisp medieval fantasy 2D pixel-art PNGs (32x32 / 48x48) for Aether Spire."""

from __future__ import annotations

import math
from pathlib import Path
import numpy as np
from PIL import Image

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "generated"


def hex_rgba(h: str, a: int = 255) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def make_canvas(w: int, h: int, fill: tuple[int, int, int, int] = (0, 0, 0, 0)) -> np.ndarray:
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    arr[:, :] = fill
    return arr


def put(arr: np.ndarray, x: int, y: int, col: tuple[int, int, int, int]) -> None:
    h, w = arr.shape[:2]
    if 0 <= x < w and 0 <= y < h:
        arr[y, x] = col


def rect(arr: np.ndarray, x: int, y: int, w: int, h: int, col: tuple[int, int, int, int]) -> None:
    hh, ww = arr.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(ww, x + w), min(hh, y + h)
    if x0 < x1 and y0 < y1:
        arr[y0:y1, x0:x1] = col


def disk(arr: np.ndarray, cx: float, cy: float, rx: float, ry: float, col: tuple[int, int, int, int]) -> None:
    hh, ww = arr.shape[:2]
    for y in range(max(0, int(cy - ry - 1)), min(hh, int(cy + ry + 2))):
        for x in range(max(0, int(cx - rx - 1)), min(ww, int(cx + rx + 2))):
            dx = (x - cx) / max(0.1, rx)
            dy = (y - cy) / max(0.1, ry)
            if dx * dx + dy * dy <= 1.0:
                arr[y, x] = col


def add_outline(arr: np.ndarray, outline_col: tuple[int, int, int, int]) -> np.ndarray:
    out = arr.copy()
    opaque = arr[:, :, 3] > 0
    h, w = opaque.shape
    for y in range(h):
        for x in range(w):
            if opaque[y, x]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and opaque[ny, nx]:
                    out[y, x] = outline_col
                    break
    return out


def save(arr: np.ndarray, name: str) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    Image.fromarray(arr, mode="RGBA").save(OUT_DIR / name, format="PNG")


def gen_grass(with_flowers: bool) -> np.ndarray:
    c = make_canvas(32, 32, hex_rgba("#386c36"))
    rng = np.random.default_rng(42 if not with_flowers else 108)
    shades = [hex_rgba("#2f5e2e"), hex_rgba("#386c36"), hex_rgba("#427b3c"), hex_rgba("#4d8c45")]
    # Soft organic noise patches
    for y in range(32):
        for x in range(32):
            v = math.sin(x * 0.45) * math.cos(y * 0.45) + rng.uniform(-0.6, 0.6)
            if v < -0.55:
                c[y, x] = shades[0]
            elif v > 0.55:
                c[y, x] = shades[2]
            elif v > 0.95:
                c[y, x] = shades[3]
    # Crisp 16-bit curved grass blade tufts
    tufts = [(4, 6), (17, 4), (26, 11), (9, 17), (21, 21), (5, 27), (27, 26), (14, 12)]
    blade_dark = hex_rgba("#264d26")
    blade_hi = hex_rgba("#64a852")
    for tx, ty in tufts:
        put(c, tx, ty, blade_dark)
        put(c, tx + 1, ty, blade_dark)
        put(c, tx - 1, ty - 1, shades[3])
        put(c, tx, ty - 1, blade_hi)
        put(c, tx + 2, ty - 1, shades[3])
        put(c, tx, ty - 2, blade_hi)
    if with_flowers:
        flowers = [
            (7, 9, hex_rgba("#fffbeb"), hex_rgba("#facc15")),
            (22, 7, hex_rgba("#fde047"), hex_rgba("#f97316")),
            (15, 23, hex_rgba("#e0f2fe"), hex_rgba("#38bdf8")),
            (26, 19, hex_rgba("#fffbeb"), hex_rgba("#facc15")),
        ]
        for fx, fy, petal, center in flowers:
            put(c, fx, fy - 1, petal)
            put(c, fx, fy + 1, petal)
            put(c, fx - 1, fy, petal)
            put(c, fx + 1, fy, petal)
            put(c, fx, fy, center)
            put(c, fx, fy + 2, blade_dark)
    return c


def gen_dirt_path() -> np.ndarray:
    c = make_canvas(32, 32, hex_rgba("#8a6a47"))
    rng = np.random.default_rng(77)
    tones = [hex_rgba("#765839"), hex_rgba("#8a6a47"), hex_rgba("#9c7a54"), hex_rgba("#ad8a62")]
    for y in range(32):
        for x in range(32):
            v = rng.uniform(0, 1)
            if v < 0.22:
                c[y, x] = tones[0]
            elif v > 0.78:
                c[y, x] = tones[2]
            elif v > 0.94:
                c[y, x] = tones[3]
    # Worn medieval road pebbles & flat flagstones
    stones = [(3, 4, 5, 3), (15, 3, 6, 4), (24, 9, 5, 3), (7, 14, 6, 4), (19, 17, 5, 3), (4, 24, 5, 4), (21, 25, 6, 4), (12, 26, 4, 3)]
    for sx, sy, sw, sh in stones:
        rect(c, sx, sy, sw, sh, hex_rgba("#6c665d"))
        rect(c, sx, sy, sw - 1, sh - 1, hex_rgba("#8c867c"))
        rect(c, sx, sy, sw - 2, 1, hex_rgba("#aba498"))
        put(c, sx + sw - 1, sy + sh - 1, hex_rgba("#544332"))
    return c


def gen_plaza_cobble() -> np.ndarray:
    c = make_canvas(32, 32, hex_rgba("#46423c"))  # dark mortar
    # Staggered warm medieval limestone courtyard blocks
    rows = [
        (0, 8, [(0, 10), (11, 10), (22, 10)]),
        (8, 8, [(0, 6), (7, 11), (19, 13)]),
        (16, 8, [(0, 12), (13, 9), (23, 9)]),
        (24, 8, [(0, 8), (9, 12), (22, 10)]),
    ]
    base_cols = [hex_rgba("#878074"), hex_rgba("#928b7e"), hex_rgba("#7d776b"), hex_rgba("#8b8478")]
    hi_col = hex_rgba("#b0a99b")
    sh_col = hex_rgba("#635d53")
    moss = hex_rgba("#4a7741")
    idx = 0
    for y0, rh, segs in rows:
        for x0, sw in segs:
            col = base_cols[idx % len(base_cols)]
            idx += 1
            rect(c, x0 + 1, y0 + 1, sw - 1, rh - 1, col)
            rect(c, x0 + 1, y0 + 1, sw - 2, 1, hi_col)  # sunlit top bevel
            rect(c, x0 + 1, y0 + 1, 1, rh - 2, hi_col)  # sunlit left bevel
            rect(c, x0 + 1, y0 + rh - 1, sw - 1, 1, sh_col)  # bottom shadow
            rect(c, x0 + sw - 1, y0 + 1, 1, rh - 1, sh_col)
    # Subtle medieval moss in mortar corners
    for mx, my in ((10, 8), (11, 8), (19, 16), (22, 24), (8, 24), (1, 16)):
        put(c, mx, my, moss)
    return c


def gen_tree() -> np.ndarray:
    c = make_canvas(32, 32)
    # Ground shadow
    disk(c, 16, 27.5, 11.5, 3.6, (10, 18, 12, 125))
    # Gnarled oak trunk + roots
    rect(c, 13, 18, 6, 10, hex_rgba("#4a2e1b"))
    rect(c, 14, 18, 2, 9, hex_rgba("#6b4428"))
    rect(c, 17, 19, 2, 8, hex_rgba("#362012"))
    rect(c, 11, 26, 3, 2, hex_rgba("#4a2e1b"))
    rect(c, 18, 26, 3, 2, hex_rgba("#362012"))
    # Multi-lobed lush medieval oak canopy
    foliage = make_canvas(32, 32)
    disk(foliage, 16, 14, 12.5, 10.5, hex_rgba("#183e25"))
    disk(foliage, 11, 16, 7.5, 6.5, hex_rgba("#183e25"))
    disk(foliage, 21, 16, 7.5, 6.5, hex_rgba("#183e25"))
    disk(foliage, 16, 12.5, 10.8, 8.8, hex_rgba("#275d34"))
    disk(foliage, 11, 13.5, 6.2, 5.2, hex_rgba("#275d34"))
    disk(foliage, 20.5, 14, 6.0, 5.0, hex_rgba("#275d34"))
    disk(foliage, 14.5, 10.5, 8.2, 6.4, hex_rgba("#388042"))
    disk(foliage, 20, 11.5, 4.8, 4.0, hex_rgba("#388042"))
    disk(foliage, 12.5, 8.5, 5.4, 3.8, hex_rgba("#54a34e"))
    disk(foliage, 17.5, 8.5, 3.8, 2.8, hex_rgba("#54a34e"))
    # Crisp pixel leaf highlights
    for hx, hy in ((10, 6), (12, 5), (14, 7), (17, 6), (9, 9), (15, 9), (20, 9), (11, 12)):
        put(foliage, hx, hy, hex_rgba("#7ec462"))
    foliage = add_outline(foliage, hex_rgba("#0d2315"))
    mask = foliage[:, :, 3] > 0
    c[mask] = foliage[mask]
    return c


def gen_rock_pillar() -> np.ndarray:
    c = make_canvas(32, 32)
    disk(c, 16, 27, 11, 3.5, (8, 12, 16, 125))
    body = make_canvas(32, 32)
    # Ancient mossy stone monolith / boulder
    rect(body, 7, 11, 18, 16, hex_rgba("#525866"))
    rect(body, 9, 7, 14, 6, hex_rgba("#646b7a"))
    rect(body, 11, 5, 10, 4, hex_rgba("#7b8394"))
    # Sunlit bevel & cracks
    rect(body, 9, 7, 12, 2, hex_rgba("#9ca3b0"))
    rect(body, 8, 11, 3, 13, hex_rgba("#737b8a"))
    rect(body, 21, 11, 4, 15, hex_rgba("#3c414d"))
    rect(body, 14, 13, 1, 8, hex_rgba("#2b2f3a"))
    rect(body, 15, 17, 4, 1, hex_rgba("#2b2f3a"))
    # Glowing faint ancient rune + emerald moss cap
    rect(body, 13, 15, 2, 2, hex_rgba("#38bdf8"))
    for mx, my in ((9, 7), (10, 6), (11, 6), (12, 7), (13, 8), (8, 11), (9, 12), (18, 7), (19, 8)):
        put(body, mx, my, hex_rgba("#4d8c45"))
    for mx, my in ((10, 5), (11, 5), (19, 7)):
        put(body, mx, my, hex_rgba("#73be59"))
    body = add_outline(body, hex_rgba("#161a24"))
    mask = body[:, :, 3] > 0
    c[mask] = body[mask]
    return c


def gen_brazier() -> np.ndarray:
    c = make_canvas(32, 32)
    disk(c, 16, 28, 8, 3, (8, 10, 14, 125))
    b = make_canvas(32, 32)
    # Stone plinth + wrought iron tripod bowl
    rect(b, 10, 23, 12, 5, hex_rgba("#646b7a"))
    rect(b, 11, 23, 10, 1, hex_rgba("#94a3b8"))
    rect(b, 14, 17, 4, 6, hex_rgba("#334155"))
    rect(b, 9, 13, 14, 5, hex_rgba("#1e293b"))
    rect(b, 8, 12, 16, 2, hex_rgba("#475569"))
    # Embers & crisp pixel flame
    rect(b, 11, 11, 10, 2, hex_rgba("#dc2626"))
    rect(b, 12, 8, 8, 4, hex_rgba("#f97316"))
    rect(b, 13, 6, 6, 5, hex_rgba("#facc15"))
    rect(b, 15, 4, 2, 5, hex_rgba("#fef9c3"))
    put(b, 13, 5, hex_rgba("#f97316"))
    put(b, 18, 6, hex_rgba("#f97316"))
    b = add_outline(b, hex_rgba("#0f172a"))
    mask = b[:, :, 3] > 0
    c[mask] = b[mask]
    return c


def gen_banner() -> np.ndarray:
    c = make_canvas(32, 32)
    disk(c, 16, 28, 6, 2.5, (8, 10, 14, 120))
    b = make_canvas(32, 32)
    # Oak pole + gold finial
    rect(b, 15, 4, 2, 24, hex_rgba("#5c3a21"))
    rect(b, 14, 2, 4, 3, hex_rgba("#facc15"))
    rect(b, 9, 6, 14, 2, hex_rgba("#784c2a"))
    # Royal blue medieval pennant with gold emblem
    rect(b, 10, 8, 12, 13, hex_rgba("#1d4ed8"))
    rect(b, 11, 8, 3, 12, hex_rgba("#2563eb"))
    rect(b, 11, 21, 10, 2, hex_rgba("#1e40af"))
    rect(b, 13, 23, 6, 2, hex_rgba("#1e3a8a"))
    rect(b, 10, 8, 12, 1, hex_rgba("#facc15"))
    rect(b, 15, 11, 2, 7, hex_rgba("#facc15"))
    rect(b, 13, 13, 6, 2, hex_rgba("#facc15"))
    b = add_outline(b, hex_rgba("#0f172a"))
    mask = b[:, :, 3] > 0
    c[mask] = b[mask]
    return c


def gen_npc_smith() -> np.ndarray:
    c = make_canvas(32, 32)
    disk(c, 16, 28, 8.5, 3, (8, 10, 14, 125))
    s = make_canvas(32, 32)
    # Boots
    rect(s, 11, 23, 4, 5, hex_rgba("#451a03"))
    rect(s, 17, 23, 4, 5, hex_rgba("#451a03"))
    # Cream blouse & stitched chestnut leather apron
    rect(s, 10, 13, 12, 11, hex_rgba("#f8fafc"))
    rect(s, 11, 15, 10, 9, hex_rgba("#92400e"))
    rect(s, 12, 16, 8, 7, hex_rgba("#b45309"))
    rect(s, 11, 15, 10, 1, hex_rgba("#78350f"))  # belt
    rect(s, 15, 15, 2, 2, hex_rgba("#facc15"))  # buckle
    # Face & rose-pink ponytail
    rect(s, 11, 6, 10, 8, hex_rgba("#f5cbb0"))
    rect(s, 12, 10, 2, 2, hex_rgba("#1e293b"))
    rect(s, 18, 10, 2, 2, hex_rgba("#1e293b"))
    rect(s, 10, 3, 12, 5, hex_rgba("#f472b6"))
    rect(s, 11, 4, 9, 2, hex_rgba("#f9a8d4"))
    rect(s, 9, 5, 3, 5, hex_rgba("#ec4899"))
    rect(s, 20, 5, 3, 5, hex_rgba("#ec4899"))
    rect(s, 22, 7, 3, 6, hex_rgba("#f472b6"))  # ponytail
    # Heavy forging hammer held in right hand
    rect(s, 24, 11, 2, 13, hex_rgba("#78350f"))
    rect(s, 21, 8, 7, 4, hex_rgba("#64748b"))
    rect(s, 22, 8, 5, 2, hex_rgba("#cbd5e1"))
    s = add_outline(s, hex_rgba("#111827"))
    mask = s[:, :, 3] > 0
    c[mask] = s[mask]
    return c


def gen_enemy_shield() -> np.ndarray:
    c = make_canvas(32, 32)
    disk(c, 16, 28, 9.5, 3.2, (8, 10, 14, 135))
    s = make_canvas(32, 32)
    # Dark steel greaves & cuirass
    rect(s, 10, 22, 5, 6, hex_rgba("#1f2937"))
    rect(s, 17, 22, 5, 6, hex_rgba("#1f2937"))
    rect(s, 9, 11, 14, 12, hex_rgba("#334155"))
    rect(s, 11, 12, 10, 9, hex_rgba("#475569"))
    # Medieval greathelm + crimson eye visor
    rect(s, 10, 4, 12, 8, hex_rgba("#475569"))
    rect(s, 11, 4, 10, 3, hex_rgba("#94a3b8"))
    rect(s, 11, 8, 10, 2, hex_rgba("#0f172a"))
    rect(s, 13, 8, 2, 2, hex_rgba("#ff2a54"))
    rect(s, 17, 8, 2, 2, hex_rgba("#ff2a54"))
    # Large medieval tower shield on front-left with gold emblem
    rect(s, 3, 9, 11, 17, hex_rgba("#1e293b"))
    rect(s, 4, 10, 9, 15, hex_rgba("#64748b"))
    rect(s, 5, 11, 7, 13, hex_rgba("#94a3b8"))
    rect(s, 8, 12, 2, 11, hex_rgba("#facc15"))
    rect(s, 6, 15, 6, 2, hex_rgba("#facc15"))
    # Steel battle axe on right
    rect(s, 24, 7, 2, 17, hex_rgba("#5c3a21"))
    rect(s, 25, 8, 4, 7, hex_rgba("#cbd5e1"))
    rect(s, 28, 9, 1, 5, hex_rgba("#ffffff"))
    s = add_outline(s, hex_rgba("#090d16"))
    mask = s[:, :, 3] > 0
    c[mask] = s[mask]
    return c


def gen_boss_abyssal() -> np.ndarray:
    c = make_canvas(48, 48)
    disk(c, 24, 42.5, 17, 5, (8, 10, 16, 145))
    b = make_canvas(48, 48)
    # Massive legs & royal crimson waist sash
    rect(b, 12, 33, 9, 10, hex_rgba("#1e3a8a"))
    rect(b, 27, 33, 9, 10, hex_rgba("#1e3a8a"))
    rect(b, 11, 29, 26, 6, hex_rgba("#991b1b"))
    rect(b, 13, 30, 22, 2, hex_rgba("#facc15"))
    # Broad muscular indigo-blue demon torso & shoulders
    rect(b, 8, 14, 32, 17, hex_rgba("#1d4ed8"))
    rect(b, 11, 16, 26, 12, hex_rgba("#2563eb"))
    rect(b, 14, 17, 8, 7, hex_rgba("#3b82f6"))
    rect(b, 26, 17, 8, 7, hex_rgba("#3b82f6"))
    # Horned head + glowing golden eyes
    rect(b, 15, 6, 18, 11, hex_rgba("#1e40af"))
    rect(b, 17, 7, 14, 6, hex_rgba("#2563eb"))
    rect(b, 9, 2, 6, 7, hex_rgba("#e2e8f0"))
    rect(b, 33, 2, 6, 7, hex_rgba("#e2e8f0"))
    rect(b, 11, 6, 4, 4, hex_rgba("#cbd5e1"))
    rect(b, 33, 6, 4, 4, hex_rgba("#cbd5e1"))
    rect(b, 18, 10, 4, 3, hex_rgba("#fde047"))
    rect(b, 26, 10, 4, 3, hex_rgba("#fde047"))
    put(b, 19, 11, hex_rgba("#ffffff"))
    put(b, 27, 11, hex_rgba("#ffffff"))
    # Massive rune-etched greatsword
    rect(b, 39, 4, 6, 32, hex_rgba("#334155"))
    rect(b, 41, 5, 2, 27, hex_rgba("#93c5fd"))
    rect(b, 42, 6, 1, 24, hex_rgba("#e0f2fe"))
    rect(b, 35, 31, 12, 3, hex_rgba("#facc15"))
    rect(b, 40, 34, 4, 6, hex_rgba("#5c3a21"))
    b = add_outline(b, hex_rgba("#090d16"))
    mask = b[:, :, 3] > 0
    c[mask] = b[mask]
    return c


def main() -> None:
    assets = {
        "grass_tile_01.png": gen_grass(False),
        "grass_flower_01.png": gen_grass(True),
        "dirt_path_01.png": gen_dirt_path(),
        "plaza_cobble.png": gen_plaza_cobble(),
        "tree_obstacle.png": gen_tree(),
        "rock_pillar.png": gen_rock_pillar(),
        "brazier_prop.png": gen_brazier(),
        "banner_prop.png": gen_banner(),
        "npc_smith.png": gen_npc_smith(),
        "enemy_shield.png": gen_enemy_shield(),
        "boss_gleameyes.png": gen_boss_abyssal(),
    }
    for name, arr in assets.items():
        save(arr, name)
        h, w = arr.shape[:2]
        opaque = float(np.mean(arr[:, :, 3] > 0))
        print(f"Generated {name}: {w}x{h} | opaque={opaque:.1%}")


if __name__ == "__main__":
    main()
