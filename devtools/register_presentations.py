"""Stage fixed stamps and cut-ins together without editing the source checkout."""
import argparse
import hashlib
import io
import json
import os
import re
import shutil
import tempfile
import unicodedata
from pathlib import Path

from PIL import Image, ImageOps
from github_transport import describe

KINDS = {"stamp": "stamps", "cutin": "cutins"}
THEMES = {
    "effect": ("phase", "#103D70", "#8FDDFF", 46, 1280, ["circuit", "frame", "rings"]),
    "attack": ("swift", "#881D27", "#FFAD83", 44, 1000, ["slash", "frame", "streaks"]),
    "pain": ("heavy", "#55235D", "#EBA3FF", 48, 1500, ["fracture", "frame"]),
    "arrival": ("regal", "#66400F", "#FFE4A3", 55, 1820, ["radiance", "frame", "ornament"]),
    "battle": ("phase", "#214E38", "#A5FFD0", 46, 1400, ["chevron", "frame"]),
    "end": ("calm", "#234B53", "#B7E5DF", 38, 1050, ["horizon", "frame"]),
}
EFFECTS = {"frame", "streaks", "shine", "flash", "ornament", "rings",
           "circuit", "slash", "fracture", "radiance", "chevron", "horizon"}
STAMP_PRESETS = {"pop", "stamp_shake"}
SLIDE_PRESETS = {"slide_right_to_left", "swift", "heavy", "regal", "calm", "phase"}


def canonical_name(value):
    if not isinstance(value, str):
        raise ValueError("Name must be text")
    name = unicodedata.normalize("NFC", value.strip())
    if not 1 <= len(name) <= 80 or any(unicodedata.category(c) in {"Cc", "Cs"} for c in name):
        raise ValueError("Invalid name")
    return name


def number(value, lo, hi, label, integer=False):
    if type(value) not in (int, float) or not lo <= value <= hi or (integer and type(value) is not int):
        raise ValueError("Invalid " + label)
    return value


def color(value):
    if not isinstance(value, str) or not re.fullmatch(r"#[0-9A-Fa-f]{6}", value):
        raise ValueError("Expected #RRGGBB color")
    return value


def json_bytes(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2, allow_nan=False) + "\n").encode("utf-8")


def image_data(path, kind):
    if path.stat().st_size > 30 * 1024 * 1024:
        raise ValueError("Image exceeds 30 MiB")
    with Image.open(path) as im:
        if im.format not in {"PNG", "JPEG", "WEBP"} or getattr(im, "n_frames", 1) != 1 or im.width * im.height > 25000000:
            raise ValueError("Expected static PNG/JPEG/WebP up to 25 megapixels")
        im = ImageOps.exif_transpose(im).convert("RGBA")
        im.thumbnail((512, 512) if kind == "stamp" else (1024, 512), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="WEBP", quality=85, method=6)
        raw = buf.getvalue()
    if len(raw) > 1024 * 1024:
        raise ValueError("Encoded image exceeds 1 MiB")
    return raw


def registry_snapshot(root, kind):
    folder = KINDS[kind]
    registry = root / folder / "registry.json"
    reg = json.loads(registry.read_bytes())
    if reg.get("formatVersion") != 1 or not isinstance(reg.get("items"), list):
        raise ValueError("Invalid registry: " + folder)
    inputs = {folder + "/registry.json": describe(registry)["gitSha"]}
    ids, names, paths = set(), set(), set()
    for item in reg["items"]:
        path = item.get("path")
        if not isinstance(path, str) or not re.fullmatch(r"[A-Za-z0-9_-]+\.json", path) or path == "registry.json":
            raise ValueError("Unsafe registry path")
        f = root / folder / path
        data = json.loads(f.read_bytes())
        name = canonical_name(data.get("name"))
        ident = item.get("id")
        if not isinstance(ident, str) or not ident.startswith(kind + "_") or data.get("id") != ident or data.get("type") != kind:
            raise ValueError("Registry mismatch: " + path)
        if "name" in item and canonical_name(item["name"]) != name:
            raise ValueError("Registry name mismatch")
        if ident in ids or name in names or path in paths:
            raise ValueError("Duplicate existing registry entry")
        ids.add(ident)
        names.add(name)
        paths.add(path)
        inputs[folder + "/" + path] = describe(f)["gitSha"]
    return reg, ids, names, inputs


def make_definition(item, ident, name, src):
    kind = item["type"]
    common = {"type", "name", "image", "durationMs", "preset"}
    allowed = common | ({"height"} if kind == "stamp" else
                        {"theme", "text", "color", "light", "opacity", "height", "effects", "imageOpacity", "imageHeight", "showText"})
    if set(item) - allowed:
        raise ValueError("Unknown fields: " + ", ".join(sorted(set(item) - allowed)))
    data = dict(formatVersion=1, id=ident, revision=1, type=kind, name=name)
    if kind == "stamp":
        if not src:
            raise ValueError("Stamp requires an image")
        preset = item.get("preset", "pop")
        if preset not in STAMP_PRESETS:
            raise ValueError("Unknown stamp preset")
        duration = number(item.get("durationMs", 1500), 1000, 2000, "durationMs", True)
        height = number(item.get("height", 78), 1, 100, "height")
        data.update(durationMs=duration, preset=preset, image=src,
                    layers=[dict(type="image", src=src, height=height, y=48, preset=preset)])
        return data
    theme = item.get("theme", "effect")
    if theme not in THEMES:
        raise ValueError("Unknown cut-in theme")
    preset, bg, light, height, duration, effects = THEMES[theme]
    preset = item.get("preset", preset)
    if preset not in SLIDE_PRESETS:
        raise ValueError("Unknown slide preset")
    duration = number(item.get("durationMs", duration), 1000, 2000, "durationMs", True)
    bg, light = color(item.get("color", bg)), color(item.get("light", light))
    height = number(item.get("height", height), 1, 100, "height")
    opacity = number(item.get("opacity", .9), 0, 1, "opacity")
    effects = item.get("effects", effects)
    if not isinstance(effects, list) or len(effects) > 8 or any(not isinstance(e, str) or e not in EFFECTS for e in effects) or len(set(effects)) != len(effects):
        raise ValueError("Invalid effects")
    show_text = item.get("showText", True)
    if type(show_text) is not bool:
        raise ValueError("showText must be boolean")
    if not show_text and "text" in item:
        raise ValueError("text requires showText")
    if not show_text and not src:
        raise ValueError("Textless cut-in requires an image")
    text = canonical_name(item.get("text", name)) if show_text else None
    layers = [dict(type="band", color=bg, opacity=opacity, height=height, preset=preset)]
    for effect in effects:
        layers.append(dict(type="effect", effect=effect, color=light, height=height, opacity=.7, preset=preset))
    if src:
        layers.append(dict(type="image", src=src, height=number(item.get("imageHeight", height), 1, 100, "imageHeight"),
                           opacity=number(item.get("imageOpacity", .65), 0, 1, "imageOpacity"), preset=preset))
    elif "imageOpacity" in item or "imageHeight" in item:
        raise ValueError("Image options require image")
    if show_text:
        layers.append(dict(type="text", text=text, color="#FFFFFF", light=light, height=height,
                           font="serif" if theme == "arrival" else "sans", fontSize=30, spacing="wide", outline=True, preset=preset))
    if "shine" not in effects:
        layers.append(dict(type="effect", effect="shine", color=light, height=height, opacity=.28, preset="sweep", delay=int(duration*.16)))
    data.update(durationMs=duration, preset=preset, layers=layers)
    return data


def stage(root, items, out, base_commit, source_dir=None):
    root, out = Path(root), Path(out)
    source_dir = Path(source_dir or ".")
    if not re.fullmatch(r"[a-f0-9]{40}", base_commit or ""):
        raise ValueError("Expected pinned Git commit SHA")
    if not isinstance(items, list) or not 1 <= len(items) <= 20:
        raise ValueError("Expected 1 to 20 entries")
    if out.exists():
        raise FileExistsError(out)
    snapshots = {}
    files, inputs, entries = {}, {}, []
    for item in items:
        if not isinstance(item, dict) or item.get("type") not in KINDS:
            raise ValueError("Expected stamp or cutin")
        kind, name = item["type"], canonical_name(item.get("name"))
        folder = KINDS[kind]
        if kind not in snapshots:
            snapshots[kind] = registry_snapshot(root, kind)
        reg, ids, names, original = snapshots[kind]
        inputs.update(original)
        ident = kind + "_" + hashlib.sha256(name.encode("utf-8")).hexdigest()[:20]
        if ident in ids or name in names:
            raise ValueError("Duplicate " + kind + " name or ID: " + name)
        json_path, img_path = folder + "/" + ident + ".json", folder + "/" + ident + ".webp"
        if (root / json_path).exists() or (root / img_path).exists():
            raise ValueError("Destination already exists")
        src = None
        if "image" in item:
            if not isinstance(item["image"], str) or not item["image"]:
                raise ValueError("Invalid image path")
            files[img_path] = image_data(source_dir / item["image"], kind)
            src = ident + ".webp"
        data = make_definition(item, ident, name, src)
        files[json_path] = json_bytes(data)
        record = dict(id=ident, path=ident + ".json")
        if kind == "cutin":
            record["name"] = name
        reg["items"].append(record)
        ids.add(ident)
        names.add(name)
        entries.append(dict(type=kind, id=ident, name=name))
    for kind, (reg, *_) in snapshots.items():
        files[KINDS[kind] + "/registry.json"] = json_bytes(reg)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix=".presentation-", dir=out.parent))
    try:
        output_files = []
        for path, raw in sorted(files.items()):
            f = tmp / path
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(raw)
            meta = describe(f)
            output_files.append(dict(path=path, gitSha=meta["gitSha"], size=meta["size"]))
        manifest = dict(version=1, baseCommit=base_commit, inputs=inputs, files=output_files, entries=entries)
        (tmp / "manifest.json").write_bytes(json_bytes(manifest))
        if out.exists():
            raise FileExistsError(out)
        os.rename(tmp, out)
        return manifest
    finally:
        if tmp.exists():
            shutil.rmtree(tmp)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root", type=Path, required=True)
    p.add_argument("--spec", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--base-commit", required=True)
    a = p.parse_args()
    result = stage(a.root, json.loads(a.spec.read_bytes()), a.out, a.base_commit, a.spec.parent)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
