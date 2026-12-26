"""Register an illustration stamp from name and image. Python 3 + Pillow.
Run from a Git checkout: python devtools/add_stamp.py "ラトウィン" image.png
Commit the two printed paths together after reviewing git diff.
"""
import argparse, base64, hashlib, io, json, os, tempfile, sys, unicodedata, re
from pathlib import Path
from PIL import Image, ImageOps

def _register(root, name, source, dry_run=False):
    name = unicodedata.normalize('NFC', name.strip())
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
        if not re.fullmatch(r"[A-Za-z0-9_-]+\.json", path):
            raise ValueError("Invalid registry path")
        existing=json.loads((folder/path).read_text(encoding="utf-8"))
        if existing.get("id")!=e["id"] or existing.get("type")!="stamp":
            raise ValueError("Registry mismatch")
        if e["id"]==ident or unicodedata.normalize("NFC",existing.get("name","").strip())==name:
            raise ValueError("Duplicate stamp name or ID")
    dest=folder/(ident+".json")
    data=dict(formatVersion=1,id=ident,type="stamp",name=name,durationMs=1500,preset="pop",image=uri,layers=[dict(type="image",src=uri,height=78,y=48,preset="pop")])
    reg["items"].append(dict(id=ident,path=dest.name))
    def encode(x): return (json.dumps(x,ensure_ascii=False,indent=2)+"\n").encode("utf-8")
    if dest.exists(): raise ValueError("Destination already exists")
    if dry_run: return {"id":ident,"name":name,"image_bytes":len(raw),"width":im.width,"height":im.height,"files":[str(dest),str(registry)]}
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

def register(root, name, source, dry_run=False):
    lock=root/"stamps"/".add_stamp.lock"
    fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    try:
        os.close(fd)
        return _register(root,name,source,dry_run)
    finally:
        lock.unlink(missing_ok=True)

def register_base64(root,name,payload,dry_run=False):
    if len(payload)>42*1024*1024: raise ValueError("Base64 input too large")
    raw=base64.b64decode(payload,validate=True)
    with tempfile.TemporaryDirectory() as td:
        source=Path(td)/"attachment"
        source.write_bytes(raw)
        return register(root,name,source,dry_run)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("name")
    p.add_argument("image",type=Path,nargs="?")
    p.add_argument("--base64-stdin",action="store_true")
    p.add_argument("--dry-run",action="store_true")
    p.add_argument("--root",type=Path,default=Path(__file__).resolve().parent.parent)
    a=p.parse_args()
    try:
        if bool(a.image)==a.base64_stdin: raise ValueError("Specify image OR --base64-stdin")
        result=register_base64(a.root,a.name,sys.stdin.read(42*1024*1024+1).strip(),a.dry_run) if a.base64_stdin else register(a.root,a.name,a.image,a.dry_run)
        print(json.dumps(result,ensure_ascii=False,default=str))
    except Exception as e: p.exit(1,"ERROR: "+str(e)+"\n")
