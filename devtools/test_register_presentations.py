import json
import tempfile
import unittest
from pathlib import Path

from PIL import Image
from register_presentations import stage
from github_transport import describe

class BatchTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.output = self.root / "out"
        for folder in ("stamps", "cutins"):
            (self.root/folder).mkdir()
            (self.root/folder/"registry.json").write_text('{"formatVersion":1,"items":[]}')
        self.image = self.root/"image.png"
        Image.new("RGBA",(1200,600),(10,30,70,90)).save(self.image)

    def run_stage(self, items):
        return stage(self.root, items, self.output, "a"*40, self.root)

    def test_mixed(self):
        m = self.run_stage([{"type":"stamp","name":"同名","image":"image.png"},
                            {"type":"cutin","name":"同名","image":"image.png","theme":"arrival"},
                            {"type":"cutin","name":"文字のみ"}])
        self.assertEqual(len(m["entries"]),3)
        self.assertEqual(len(m["files"]),7)
        for f in m["files"]:
            self.assertEqual(describe(self.output/f["path"])["gitSha"],f["gitSha"])
        for folder,count in (("stamps",1),("cutins",2)):
            self.assertEqual(len(json.loads((self.output/folder/"registry.json").read_bytes())["items"]),count)
            self.assertFalse(json.loads((self.root/folder/"registry.json").read_bytes())["items"])
        for entry in m["entries"]:
            folder = entry["type"]+"s"
            d = json.loads((self.output/folder/(entry["id"]+".json")).read_bytes())
            self.assertEqual(d["revision"],1)
            for l in d["layers"]:
                if l["type"]=="image":
                    with Image.open(self.output/folder/l["src"]) as im:
                        self.assertLessEqual(max(im.size),512 if entry["type"]=="stamp" else 1024)
                        self.assertEqual(im.convert("RGBA").getpixel((0,0))[3],90)

    def test_image_only(self):
        m = self.run_stage([{"type":"cutin","name":"画像演出","image":"image.png","showText":False,"imageHeight":90}])
        d = json.loads((self.output/"cutins"/(m["entries"][0]["id"]+".json")).read_bytes())
        self.assertFalse(any(l["type"]=="text" for l in d["layers"]))
        self.assertEqual(next(l["height"] for l in d["layers"] if l["type"]=="image"),90)

    def test_defaults(self):
        m = self.run_stage([{"type":"cutin","name":"効果発動"}])
        d = json.loads((self.output/"cutins"/(m["entries"][0]["id"]+".json")).read_bytes())
        self.assertEqual(d["preset"],"phase")
        self.assertEqual(d["durationMs"],1280)
        self.assertEqual([l["text"] for l in d["layers"] if l["type"]=="text"],["効果発動"])

    def test_duplicate_batch(self):
        with self.assertRaises(ValueError):
            self.run_stage([{"type":"cutin","name":"e\u0301"},{"type":"cutin","name":"é"}])
        self.assertFalse(self.output.exists())

    def test_duplicate_existing(self):
        (self.root/"cutins/registry.json").write_text('{"formatVersion":1,"items":[{"id":"cutin_demo","name":"攻撃","path":"demo.json"}]}')
        (self.root/"cutins/demo.json").write_text('{"type":"cutin","id":"cutin_demo","name":"攻撃"}')
        with self.assertRaises(ValueError): self.run_stage([{"type":"cutin","name":"攻撃"}])

    def test_invalid_options(self):
        for option in ({"durationMs":999},{"durationMs":2001},{"opacity":float("nan")},
                       {"effects":["bad"]},{"preset":"pop"},{"color":"url(evil)"},{"unknown":1},
                       {"imageOpacity":.5},{"imageHeight":80},{"showText":False},{"showText":"false"}):
            with self.subTest(option=option),self.assertRaises(ValueError):
                self.run_stage([{"type":"cutin","name":"test",**option}])
        self.assertFalse(self.output.exists())

    def test_invalid_image_rolls_back(self):
        self.image.write_bytes(b"bad")
        with self.assertRaises(Exception):
            self.run_stage([{"type":"cutin","name":"first"},{"type":"stamp","name":"second","image":"image.png"}])
        self.assertFalse(self.output.exists())

    def test_missing_image(self):
        with self.assertRaises(ValueError): self.run_stage([{"type":"stamp","name":"test"}])

    def test_invalid_registry_path(self):
        (self.root/"cutins/registry.json").write_text('{"formatVersion":1,"items":[{"id":"cutin_demo","path":"../escape.json"}]}')
        with self.assertRaises(ValueError): self.run_stage([{"type":"cutin","name":"test"}])

    def test_output_exists(self):
        self.output.mkdir()
        with self.assertRaises(FileExistsError): self.run_stage([{"type":"cutin","name":"test"}])

    def test_invalid_commit(self):
        with self.assertRaises(ValueError): stage(self.root,[{"type":"cutin","name":"test"}],self.output,"main")

if __name__=="__main__": unittest.main()
