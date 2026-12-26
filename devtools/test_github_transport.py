import base64
import hashlib
import tempfile
import unittest
from pathlib import Path
from github_transport import CHUNK, MAX_BYTES, describe, read_chunk

class TransportTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.file = Path(self.tmp.name) / "画像 sample.webp"

    def check_roundtrip(self, size):
        raw = bytes(range(256)) * (size // 256) + bytes(range(size % 256))
        self.file.write_bytes(raw)
        meta = describe(self.file)
        self.assertEqual(meta["size"], size)
        pieces = [read_chunk(self.file, i) for i in range(meta["chunks"])]
        self.assertEqual(base64.b64decode("".join(p["payload"] for p in pieces), validate=True), raw)
        self.assertEqual(meta["sha256"], hashlib.sha256(raw).hexdigest())
        self.assertEqual(meta["gitSha"], hashlib.sha1(f"blob {size}\0".encode() + raw).hexdigest())

    def test_empty(self): self.check_roundtrip(0)
    def test_boundary(self): self.check_roundtrip(CHUNK)
    def test_padding_one(self): self.check_roundtrip(CHUNK + 1)
    def test_padding_two(self): self.check_roundtrip(CHUNK + 2)
    def test_practical_size(self): self.check_roundtrip(300000)
    def test_limit(self): self.check_roundtrip(MAX_BYTES)
    def test_too_large(self):
        self.file.write_bytes(b"x" * (MAX_BYTES + 1))
        with self.assertRaises(ValueError): describe(self.file)
    def test_invalid_index(self):
        self.file.write_bytes(b"x")
        for index in (-1, 1, 99999):
            with self.assertRaises(ValueError): read_chunk(self.file, index)
    def test_changed(self):
        self.file.write_bytes(b"hello")
        a = describe(self.file)
        self.file.write_bytes(b"world")
        self.assertNotEqual(a["gitSha"], describe(self.file)["gitSha"])

if __name__ == "__main__":
    unittest.main()
