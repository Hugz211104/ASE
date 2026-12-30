import io
import json
import os
import zipfile
from PIL import Image

ITCH = r"C:\Users\Hung Nguyen\.gemini\antigravity\brain\9d56e1e4-27f2-47df-a71e-b21493bff1b9\browser_sandbox\downloads"
OPEN = r"C:\Users\Hung Nguyen\.gemini\antigravity\brain\9d56e1e4-27f2-47df-a71e-b21493bff1b9\scratch\open_vfx"
OUT_DIR = r"d:\projectSAO\public\assets\vfx"
os.makedirs(OUT_DIR, exist_ok=True)


def opaque_count(im: Image.Image) -> int:
    alpha = im.getchannel("A")
    hist = alpha.histogram()
    return sum(hist[24:])


def trim_frames(frames: list[Image.Image], min_opaque: int = 20) -> list[Image.Image]:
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
    size_kb = os.path.getsize(out_path) / 1024
    return {
        "file": out_name,
        "frameWidth": cell_w,
        "frameHeight": cell_h,
        "frames": len(picked),
        "sizeKB": round(size_kb, 1),
    }


def load_oga_slash() -> list[Image.Image]:
    im = Image.open(os.path.join(OPEN, "oga_pixel_art_sword_slash_sprites.png")).convert("RGBA")
    out = []
    for r in range(3):
        for c in range(3):
            out.append(im.crop((c * 64, r * 47, (c + 1) * 64, (r + 1) * 47)))
    return out


manifest = {}
manifest["vfx_sword_slash"] = pack_strip("vfx_sword_slash.png", load_oga_slash(), 64, 48, 9, Image.Resampling.NEAREST)
manifest["vfx_seismic_slam"] = pack_strip(
    "vfx_seismic_slam.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "wasteland-juggernaut/VFX/Seismic_Fist_Impact/"),
    96, 96, 12, Image.Resampling.NEAREST,
)
manifest["vfx_golden_quake"] = pack_strip(
    "vfx_golden_quake.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "ivory-direwolf/VFX/Golden_Divine_Earthquake/"),
    96, 96, 14, Image.Resampling.NEAREST,
)
manifest["vfx_parry_cross"] = pack_strip(
    "vfx_parry_cross.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "holy-judiciar/VFX/Radiant_Cross_Burst/"),
    96, 96, 7, Image.Resampling.NEAREST,
)
manifest["vfx_crit_star"] = pack_strip(
    "vfx_crit_star.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "ivory-sun-priestess/VFX/Solar_Starburst/"),
    96, 96, 9, Image.Resampling.NEAREST,
)
manifest["vfx_void_claw"] = pack_strip(
    "vfx_void_claw.png",
    load_zip_frames("elie-studio-FREE-VFX-GIFT-COLLECTION.zip", "faceless-void-reaper/VFX/Void_Triple_Claw/"),
    96, 96, 14, Image.Resampling.NEAREST, trim_tail=2,
)
manifest["vfx_heal_lotus"] = pack_strip(
    "vfx_heal_lotus.png",
    load_zip_frames("free-support-spell-vfx-pack.zip", "Healing/VFX/Healing_Lotus/"),
    96, 96, 14, Image.Resampling.NEAREST, trim_tail=2,
)
manifest["vfx_electric_shield"] = pack_strip(
    "vfx_electric_shield.png",
    load_zip_frames("VFX_Free_Pack.zip", "Effect_ElectricShield/30fps/Frames/"),
    96, 96, 14, Image.Resampling.NEAREST,
)
manifest["vfx_boss_explosion"] = pack_strip(
    "vfx_boss_explosion.png",
    load_zip_frames("VFX_Free_Pack.zip", "Effect_Explosion2/30fps/Frames/"),
    96, 96, 14, Image.Resampling.LANCZOS, trim_tail=4,
)
manifest["vfx_pixel_explosion"] = pack_strip(
    "vfx_pixel_explosion.png",
    load_zip_frames("Foozle_2DE0001_Pixel_Magic_Effects.zip", "Foozle_2DE0001_Pixel_Magic_Effects/Explosion/"),
    64, 64, 7, Image.Resampling.NEAREST,
)

total_kb = round(sum(v["sizeKB"] for v in manifest.values()), 1)
print(json.dumps({"totalKB": total_kb, "sheets": manifest}, indent=2))
