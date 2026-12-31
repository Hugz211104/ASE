"""Generates crisp 24x24 transparent pixel-art marker icons for the Aether Spire World Map."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "worldmap"
OUT_DIR.mkdir(parents=True, exist_ok=True)
SIZE = 24


def new_img():
    return Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))


def save(img: Image.Image, name: str):
    path = OUT_DIR / name
    img.save(path, "PNG")
    print(f"Saved {path} ({img.width}x{img.height})")


def make_marker_region():
    im = new_img()
    d = ImageDraw.Draw(im)
    # Golden-navy shield crest / medieval town pin
    d.polygon([(12, 22), (4, 14), (4, 5), (12, 2), (20, 5), (20, 14)], fill=(15, 23, 42, 255))
    d.polygon([(12, 20), (6, 13), (6, 6), (12, 4), (18, 6), (18, 13)], fill=(250, 204, 21, 255))
    d.polygon([(12, 18), (8, 12), (8, 7), (12, 6), (16, 7), (16, 12)], fill=(30, 58, 138, 255))
    # Tiny white roof/spire emblem inside
    d.polygon([(12, 8), (9, 12), (15, 12)], fill=(254, 243, 199, 255))
    d.rectangle([10, 12, 14, 15], fill=(226, 232, 240, 255))
    save(im, "marker_region.png")


def make_marker_player():
    im = new_img()
    d = ImageDraw.Draw(im)
    # Bright cyan-white player diamond beacon with dark outline
    d.ellipse([3, 3, 20, 20], outline=(56, 189, 248, 180), width=2)
    d.polygon([(12, 4), (19, 12), (12, 20), (5, 12)], fill=(15, 23, 42, 255))
    d.polygon([(12, 6), (17, 12), (12, 18), (7, 12)], fill=(56, 189, 248, 255))
    d.polygon([(12, 9), (15, 12), (12, 15), (9, 12)], fill=(255, 255, 255, 255))
    save(im, "marker_player.png")


def make_marker_teleport():
    im = new_img()
    d = ImageDraw.Draw(im)
    # Stone plinth + glowing cyan Aether crystal
    d.rectangle([6, 17, 17, 21], fill=(51, 65, 85, 255), outline=(15, 23, 42, 255))
    d.rectangle([7, 17, 16, 18], fill=(148, 163, 184, 255))
    d.polygon([(12, 2), (17, 10), (14, 17), (10, 17), (7, 10)], fill=(15, 23, 42, 255))
    d.polygon([(12, 4), (15, 10), (13, 16), (11, 16), (9, 10)], fill=(56, 189, 248, 255))
    d.polygon([(12, 5), (13, 10), (12, 15), (11, 10)], fill=(224, 242, 254, 255))
    save(im, "marker_teleport.png")


def make_marker_camp():
    im = new_img()
    d = ImageDraw.Draw(im)
    # Weathered pixel tent + warm campfire dot
    d.polygon([(12, 4), (21, 19), (3, 19)], fill=(15, 23, 42, 255))
    d.polygon([(12, 6), (19, 18), (5, 18)], fill=(217, 119, 6, 255))
    d.polygon([(12, 6), (15, 18), (5, 18)], fill=(245, 158, 11, 255))
    d.polygon([(12, 11), (15, 18), (9, 18)], fill=(69, 26, 3, 255))
    # Tiny glowing ember inside doorway
    d.rectangle([11, 15, 13, 17], fill=(254, 240, 138, 255))
    save(im, "marker_camp.png")


def make_marker_treasure():
    im = new_img()
    d = ImageDraw.Draw(im)
    # Wooden & gold banded chest
    d.rectangle([3, 7, 20, 19], fill=(15, 23, 42, 255))
    d.rectangle([4, 8, 19, 18], fill=(146, 64, 14, 255))
    d.rectangle([4, 12, 19, 13], fill=(250, 204, 21, 255))
    d.rectangle([4, 8, 19, 9], fill=(250, 204, 21, 255))
    d.rectangle([10, 11, 13, 15], fill=(254, 240, 138, 255), outline=(15, 23, 42, 255))
    save(im, "marker_treasure.png")


def make_marker_event():
    im = new_img()
    d = ImageDraw.Draw(im)
    # Golden-amber diamond event exclamation badge
    d.polygon([(12, 2), (22, 12), (12, 22), (2, 12)], fill=(15, 23, 42, 255))
    d.polygon([(12, 4), (20, 12), (12, 20), (4, 12)], fill=(245, 158, 11, 255))
    d.polygon([(12, 6), (18, 12), (12, 18), (6, 12)], fill=(254, 240, 138, 255))
    d.rectangle([11, 7, 13, 13], fill=(120, 53, 15, 255))
    d.rectangle([11, 15, 13, 17], fill=(120, 53, 15, 255))
    save(im, "marker_event.png")


def make_marker_dungeon():
    im = new_img()
    d = ImageDraw.Draw(im)
    # Dark stone archway + violet-crimson dungeon core
    d.polygon([(4, 21), (4, 9), (8, 4), (16, 4), (20, 9), (20, 21)], fill=(15, 23, 42, 255))
    d.polygon([(6, 20), (6, 10), (9, 6), (15, 6), (18, 10), (18, 20)], fill=(100, 116, 139, 255))
    d.polygon([(8, 20), (8, 11), (10, 8), (14, 8), (16, 11), (16, 20)], fill=(30, 27, 75, 255))
    d.ellipse([9, 11, 14, 17], fill=(192, 132, 252, 255))
    d.rectangle([11, 12, 12, 15], fill=(250, 232, 255, 255))
    save(im, "marker_dungeon.png")


if __name__ == "__main__":
    make_marker_region()
    make_marker_player()
    make_marker_teleport()
    make_marker_camp()
    make_marker_treasure()
    make_marker_event()
    make_marker_dungeon()
