"""Optional actual Chromium smoke test of staged cut-ins and stamps."""
import argparse
import json
import shutil
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

def verify(engine_dir, stage_dir, executable=None):
    m=json.loads((stage_dir/"manifest.json").read_bytes())
    with tempfile.TemporaryDirectory() as td:
        root=Path(td)
        for folder in ("cutins","stamps"):
            if (stage_dir/folder).exists():
                shutil.copytree(stage_dir/folder,root/folder)
        for name in ("presentation_effects.js","presentation_engine.js"):
            shutil.copyfile(engine_dir/name,root/name)
        (root/"index.html").write_text("""<!doctype html><meta charset=utf-8>
<style>.host{position:relative;width:420px;height:320px;border:1px solid}</style>
<div class=host id=a></div><div class=host id=b></div>
<script src=presentation_effects.js></script><script src=presentation_engine.js></script>""")
        server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=td))
        th=threading.Thread(target=server.serve_forever,daemon=True); th.start()
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=executable,args=["--no-sandbox"])
                page=browser.new_page()
                page.goto(f"http://127.0.0.1:{server.server_port}/index.html")
                result=page.evaluate("""async entries => {
                    const eng=new PresentationEngine(), results=[];
                    const data=await Promise.all(entries.map(async e=>{
                        const dir=new URL(e.type+'s/',location.href);
                        const d=await fetch(new URL(e.id+'.json',dir)).then(x=>x.json());
                        d.layers=d.layers.map(l=>l.type==='image'?{...l,src:new URL(l.src,dir).href}:l);
                        return d;
                    }));
                    for(let i=0;i<data.length;i+=2){
                        const batch=data.slice(i,i+2);
                        const hosts=[document.querySelector('#a'),document.querySelector('#b')];
                        const plays=batch.map((d,j)=>eng.play(hosts[j],d));
                        await new Promise(r=>setTimeout(r,350));
                        for(let j=0;j<batch.length;j++){
                            if(!hosts[j].querySelector('[aria-hidden=true]'))throw Error('overlay missing');
                            for(const im of hosts[j].querySelectorAll('img'))if(!im.complete||!im.naturalWidth)throw Error('asset missing');
                        }
                        results.push(...await Promise.all(plays));
                        for(const h of hosts)if(h.children.length)throw Error('overlay not cleaned');
                    }
                    return results;
                }""",m["entries"])
                assert len(result)==len(m["entries"]) and all(r["status"]=="finished" for r in result),result
                browser.close()
                return result
        finally:
            server.shutdown()
            server.server_close()
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--engine-dir",type=Path,required=True)
    p.add_argument("--stage-dir",type=Path)
    p.add_argument("--chromium")
    a=p.parse_args()
    if a.stage_dir:
        print(json.dumps(verify(a.engine_dir,a.stage_dir,a.chromium)))
    else:
        from PIL import Image
        from register_presentations import stage
        with tempfile.TemporaryDirectory() as td:
            fixture=Path(td)
            Image.new("RGBA",(1200,600),(40,90,160,180)).save(fixture/"image.png")
            stage(a.engine_dir, [
                {"type":"stamp","name":"__batch_smoke_stamp","image":"image.png"},
                {"type":"cutin","name":"__batch_smoke_image","image":"image.png","theme":"arrival","showText":False,"imageHeight":94},
                {"type":"cutin","name":"__batch_smoke_text","theme":"attack"},
            ],fixture/"staged","a"*40,fixture)
            print(json.dumps(verify(a.engine_dir,fixture/"staged",a.chromium)))
