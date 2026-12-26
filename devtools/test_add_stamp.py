import base64, io, json, tempfile, unittest
from pathlib import Path
from PIL import Image
from add_stamp import register, register_base64

class StampTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.folder=self.root/"stamps"
        self.folder.mkdir()
        self.reg=self.folder/"registry.json"
        self.reg.write_text('{"formatVersion":1,"items":[]}',encoding="utf-8")
        self.image=self.root/"input.png"
        Image.new("RGBA",(1000,500),(200,10,20,100)).save(self.image)
    def test_registration(self):
        dest,reg=register(self.root,"テスト",self.image)
        d=json.loads(dest.read_text(encoding="utf-8"))
        self.assertEqual(d["name"],"テスト")
        self.assertEqual(d["durationMs"],1500)
        self.assertEqual(json.loads(reg.read_text())["items"][0]["id"],d["id"])
        with Image.open(io.BytesIO(base64.b64decode(d["image"].split(",")[1]))) as im:
            self.assertEqual(im.size,(512,256))
            self.assertEqual(im.convert("RGBA").getpixel((0,0))[3],100)
    def test_base64_dry_run(self):
        old=self.reg.read_bytes()
        result=register_base64(self.root,"添付",base64.b64encode(self.image.read_bytes()).decode(),True)
        self.assertEqual(result["width"],512)
        self.assertEqual(self.reg.read_bytes(),old)
        self.assertEqual(list(self.folder.iterdir()),[self.reg])
    def test_base64_register(self):
        dest,_=register_base64(self.root,"添付",base64.b64encode(self.image.read_bytes()).decode())
        self.assertTrue(dest.is_file())
    def test_duplicate(self):
        register(self.root,"テスト",self.image)
        old=self.reg.read_bytes()
        with self.assertRaises(ValueError): register(self.root,"テスト",self.image)
        self.assertEqual(self.reg.read_bytes(),old)
    def test_bad_image(self):
        self.image.write_bytes(b"invalid")
        old=self.reg.read_bytes()
        with self.assertRaises(Exception): register(self.root,"bad",self.image)
        self.assertEqual(self.reg.read_bytes(),old)
        self.assertEqual(list(self.folder.iterdir()),[self.reg])
    def test_lock(self):
        lock=self.folder/".add_stamp.lock"
        lock.touch()
        with self.assertRaises(FileExistsError): register(self.root,"test",self.image)
        self.assertTrue(lock.exists())
    def test_bad_base64(self):
        with self.assertRaises(ValueError): register_base64(self.root,"test","!!!")
    def test_formats(self):
        for fmt in ("JPEG","WEBP"):
            p=self.root/fmt
            Image.new("RGB",(32,16)).save(p,format=fmt)
            self.assertEqual(register(self.root,fmt,p,True)["width"],32)
if __name__=="__main__": unittest.main()
