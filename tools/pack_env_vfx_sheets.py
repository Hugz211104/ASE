import io
import json
import os
import zipfile
from PIL import Image

ITCH = r"C:\Users\Hung Nguyen\.gemini\antigravity\brain\9d56e1e4-27f2-47df-a71e-b21493bff1b9\browser_sandbox\downloads"
OUT_DIR = r"d:\projectSAO\public\assets\vfx"
os.makedirs(OUT_DIR, exist_ok=True)


def opaque_count(im: Image.Image) -> int:
    alpha = im.getchannel("A")
    return sum(alpha.histogram()[24:])


def trim_frames(frames: list[Image.Image], min_opaque: int = 18) -> list[Image.Image]:
    kept = [f for f in frames if opaque_count(f) >= min_opaque]
    return kept if kept else frames[:1]


def subsample(frames: list[Image.Image], max_frames: int) -> list[Image.Image]:
    if len(frames) <= max_frames:
        return frames
    idxs = [round(i * (len(frames) - 1) / (max_frames - 1)) for i in range(max_frames)]
    return [frames[i] for i in idxs]


def load_zip_frames(zip_name: str, prefix: str) -> list[Image.Image]:
    with zipfile.ZipFile(os.path.join(ITCH, zip_name)) as z:
        names = sorted(
            n for n in z.namelist()
            if n.startswith(prefix) and n.endswith(".png") and "sheet" not in n.lower()
        )
        return [Image.open(io.BytesIO(z.read(n))).convert("RGBA") for n in names]


def pack_strip(
    out_name: str,
    frames: list[Image.Image],
    cell_w: int,
    cell_h: int,
    max_frames: int,
    resample: Image.Resampling,
    trim_tail: int = 0,
) -> dict:
    cleaned = trim_frames(frames)
    if trim_tail > 0 and len(cleaned) > trim_tail + 4:
        cleaned = cleaned[:-trim_tail]
    picked = subsample(cleaned, max_frames)
    strip = Image.new("RGBA", (cell_w * len(picked), cell_h), (0, 0, 0, 0))
    for i, f in enumerate(picked):
        if f.size == (cell_w, cell_h):
            placed = f
        else:
            scale = min(cell_w / f.width, cell_h / f.height)
            nw = max(1, round(f.width * scale))
            nh = max(1, round(f.height * scale))
            resized = f.resize((nw, nh), resample)
            placed = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
            placed.paste(resized, ((cell_w - nw) // 2, (cell_h - nh) // 2))
        strip.paste(placed, (i * cell_w, 0))
    out_path = os.path.join(OUT_DIR, out_name)
    strip.save(out_path, optimize=True)
    return {
        "file": out_name,
        "frameWidth": cell_w,
        "frameHeight": cell_h,
        "frames": len(picked),
        "sizeKB": round(os.path.getsize(out_path) / 1024, 1),
    }


manifest = {}
manifest["vfx_tornado"] = pack_strip(
    "vfx_tornado.png",
    load_zip_frames("Foozle_2DE0001_Pixel_Magic_Effects.zip", "Foozle_2DE0001_Pixel_Magic_Effects/Tornado/"),
    64, 64, 9, Image.Resampling.NEAREST,
)
manifest["vfx_wind_gust"] = pack_strip(
    "vfx_wind_gust.png",
    load_zip_frames("Foozle_2DE0001_Pixel_Magic_Effects.zip", "Foozle_2DE0001_Pixel_Magic_Effects/Wind/"),
    64, 64, 10, Image.Resampling.NEAREST,
)
manifest["vfx_water_splash"] = pack_strip(
    "vfx_water_splash.png",
    load_zip_frames("Foozle_2DE0001_Pixel_Magic_Effects.zip", "Foozle_2DE0001_Pixel_Magic_Effects/Water/"),
    64, 64, 10, Image.Resampling.NEAREST,
)
manifest["vfx_water_geyser"] = pack_strip(
    "vfx_water_geyser.png",
    load_zip_frames("Foozle_2DE0001_Pixel_Magic_Effects.zip", "Foozle_2DE0001_Pixel_Magic_Effects/Water_Geyser/"),
    64, 64, 13, Image.Resampling.NEAREST,
)
manifest["vfx_sky_lightning"] = pack_strip(
    "vfx_sky_lightning.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "lightning-academy-magister/VFX/Distant_Target/"),
    96, 96, 14, Image.Resampling.NEAREST, trim_tail=2,
)
manifest["vfx_frost_vortex"] = pack_strip(
    "vfx_frost_vortex.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "ice-sorceress/VFX/Ice_Lotus/"),
    96, 96, 14, Image.Resampling.NEAREST, trim_tail=2,
)
manifest["vfx_lava_pillar"] = pack_strip(
    "vfx_lava_pillar.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "fire-witch/VFX/Inferno_Pillar/"),
    96, 96, 14, Image.Resampling.NEAREST, trim_tail=2,
)
manifest["vfx_mist_wisp"] = pack_strip(
    "vfx_mist_wisp.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "hooded-rogue-assassin/VFX/Venomshade_Miasma/"),
    96, 96, 14, Image.Resampling.NEAREST, trim_tail=2,
)
manifest["vfx_pixel_fire"] = pack_strip(
    "vfx_pixel_fire.png",
    load_zip_frames("VFX_Free_Pack.zip", "Effect_FastPixelFire/30fps/Frames/"),
    64, 64, 12, Image.Resampling.NEAREST,
)
manifest["vfx_constellation"] = pack_strip(
    "vfx_constellation.png",
    load_zip_frames("VFX_Free_Pack.zip", "Effect_Constellation/30fps/Frames/"),
    96, 96, 14, Image.Resampling.NEAREST,
)
manifest["vfx_sun_pillar"] = pack_strip(
    "vfx_sun_pillar.png",
    load_zip_frames("free-support-spell-vfx-pack.zip", "Holy/VFX/Halo_Light_Pillar/"),
    96, 96, 14, Image.Resampling.NEAREST, trim_tail=2,
)

total_kb = round(sum(v["sizeKB"] for v in manifest.values()), 1)
print(json.dumps({"addedKB": total_kb, "sheets": manifest}, indent=2))
