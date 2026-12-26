"""Developer-side transport envelope for ChatGPT attachments.
Usage: python devtools/stamp_transport.py NAME IMAGE
Prints JSON for a connector that can accept the resulting text.
No network access or repository modifications are performed here.
"""
import argparse, base64, hashlib, io, json
from pathlib import Path
from PIL import Image, ImageOps

def pack(name, path):
    if path.stat().st_size > 30*1024*1024:
        raise ValueError("Input too large")
    with Image.open(path) as im:
        if im.format not in ("PNG","JPEG","WEBP") or getattr(im,"n_frames",1)!=1 or im.width*im.height>25000000:
            raise ValueError("Unsupported image")
        im=ImageOps.exif_transpose(im).convert("RGBA")
        im.thumbnail((512,512),Image.Resampling.LANCZOS)
        buf=io.BytesIO()
        im.save(buf,format="WEBP",quality=85,method=6)
        raw=buf.getvalue()
        width,height=im.size
    if len(raw)>1024*1024: raise ValueError("Encoded image too large")
    return dict(version=1,name=name,encoding="base64",mime="image/webp",width=width,height=height,size=len(raw),sha256=hashlib.sha256(raw).hexdigest(),payload=base64.b64encode(raw).decode("ascii"))

def unpack(envelope):
    if envelope["version"]!=1 or envelope["encoding"]!="base64" or envelope["mime"]!="image/webp":
        raise ValueError("Unsupported envelope")
    if len(envelope["payload"])>1400000: raise ValueError("Payload too large")
    raw=base64.b64decode(envelope["payload"],validate=True)
    if len(raw)!=envelope["size"] or hashlib.sha256(raw).hexdigest()!=envelope["sha256"]:
        raise ValueError("Transfer integrity mismatch")
    with Image.open(io.BytesIO(raw)) as im:
        if im.format!="WEBP" or im.size!=(envelope["width"],envelope["height"]) or max(im.size)>512 or getattr(im,"n_frames",1)!=1:
            raise ValueError("Image metadata mismatch")
        im.load()
    return raw

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("name")
    p.add_argument("image",type=Path)
    a=p.parse_args()
    print(json.dumps(pack(a.name,a.image),ensure_ascii=False))
