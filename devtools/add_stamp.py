"""Register an illustration stamp from name and image. Python 3 + Pillow.
Run from a Git checkout: python devtools/add_stamp.py "ラトウィン" image.png
Commit the two printed paths together after reviewing git diff.
"""
import argparse, base64, hashlib, io, json, os, tempfile
from pathlib import Path
from PIL import Image, ImageOps

def register(root, name, source):
    name = name.strip()
    if not 1 <= len(name) <= 80 or any(ord(c)<32 for c in name):
        raise ValueError("Invalid stamp name")
    if source.stat().st_size > 30*1024*1024:
        raise ValueError("Input exceeds 30 MiB")
    with Image.open(source) as im:
        if im.format not in ("PNG","JPEG","WEBP") or getattr(im,"n_frames",1)!=1 or im.width*im.height>25000000:
            raise ValueError("Expected static PNG/JPEG/WebP up to 25 megapixels")
        im = ImageOps.exif_transpose(im).convert("RGBA")
        im.thumbnail((512,512), Image.Resampling.LANCZOS)
        buf=io.BytesIO()
        im.save(buf,format="WEBP",quality=85,method=6)
    raw=buf.getvalue()
    if len(raw)>1024*1024:
        raise ValueError("Encoded image exceeds 1 MiB")
    uri="data:image/webp;base64,"+base64.b64encode(raw).decode("ascii")
    ident="stamp_"+hashlib.sha256(name.encode("utf-8")).hexdigest()[:20]
    folder=root/"stamps"
    registry=folder/"registry.json"
    old=registry.read_bytes()
    reg=json.loads(old)
    if reg.get("formatVersion")!=1 or not isinstance(reg.get("items"),list):
        raise ValueError("Invalid registry")
    for e in reg["items"]:
        path=e["path"]
        if Path(path).name!=path or not path.endswith(".json"):
            raise ValueError("Invalid registry path")
        existing=json.loads((folder/path).read_text(encoding="utf-8"))
        if e["id"]==ident or existing.get("name")==name:
            raise ValueError("Duplicate stamp name or ID")
    dest=folder/(ident+".json")
    data=dict(formatVersion=1,id=ident,type="stamp",name=name,durationMs=1500,preset="pop",image=uri,layers=[dict(type="image",src=uri,height=78,y=48,preset="pop")])
    reg["items"].append(dict(id=ident,path=dest.name))
    def encode(x): return (json.dumps(x,ensure_ascii=False,indent=2)+"\n").encode("utf-8")
    fd,tmp=tempfile.mkstemp(dir=folder,prefix=".stamp-reg-")
    created=False
    try:
        with os.fdopen(fd,"wb") as f: f.write(encode(reg))
        with dest.open("xb") as f:
            created=True
            f.write(encode(data))
        if registry.read_bytes()!=old: raise RuntimeError("Registry changed; retry")
        os.replace(tmp,registry)
    except BaseException:
        if created: dest.unlink(missing_ok=True)
        raise
    finally:
        Path(tmp).unlink(missing_ok=True)
    return dest,registry

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("name")
    p.add_argument("image",type=Path)
    p.add_argument("--root",type=Path,default=Path(__file__).resolve().parent.parent)
    a=p.parse_args()
    try:
        for path in register(a.root,a.name,a.image): print(path)
    except Exception as e: p.exit(1,"ERROR: "+str(e)+"\n")
