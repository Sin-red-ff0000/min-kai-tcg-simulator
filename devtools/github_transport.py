"""Read a file for the ChatGPT GitHub connector, without network or credentials."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

CHUNK = 6144  # multiple of 3: only the final base64 chunk has padding
MAX_BYTES = 2 * 1024 * 1024

def describe(path):
    with Path(path).open("rb") as f:
        raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("File exceeds 2 MiB")
    return {"version": 1, "size": len(raw), "chunkSize": CHUNK,
            "chunks": (len(raw) + CHUNK - 1) // CHUNK,
            "sha256": hashlib.sha256(raw).hexdigest(),
            "gitSha": hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()}

def read_chunk(path, index):
    if not 0 <= index < (MAX_BYTES + CHUNK - 1) // CHUNK:
        raise ValueError("Invalid chunk index")
    with Path(path).open("rb") as f:
        f.seek(index * CHUNK)
        raw = f.read(CHUNK)
    if not raw:
        raise ValueError("Missing chunk")
    return {"index": index, "size": len(raw), "payload": base64.b64encode(raw).decode("ascii")}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("path", type=Path)
    p.add_argument("--chunk", type=int)
    a = p.parse_args()
    value = describe(a.path) if a.chunk is None else read_chunk(a.path, a.chunk)
    print(json.dumps(value, separators=(",", ":")))

if __name__ == "__main__":
    main()
