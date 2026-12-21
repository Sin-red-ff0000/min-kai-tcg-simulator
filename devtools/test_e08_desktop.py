from playwright.sync_api import sync_playwright
from pathlib import Path
import json
r=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1024,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<base href="https://example.test/"><div id="online-duel-main"><div data-player-background="1" style="height:250px"></div><div data-player-background="0" style="height:250px"></div></div>')
 files={str(f.relative_to(r)):json.loads(f.read_text()) for d in ['cutins','stamps'] for f in (r/d).glob('*.json')}
 page.evaluate('''files=>{window.__mkFxGetState=()=>({joinCode:'TEST',clientId:'a',playerSlot:1});window.fetch=async u=>({ok:true,json:async()=>files[new URL(u).pathname.slice(1)]})}''',files)
 for f in ['presentation_effects.js','presentation_engine.js','presentation_online.js']:page.add_script_tag(content=(r/f).read_text())
 page.evaluate('MKPresentation.ready');assert page.evaluate('MKPresentation.catalog.size')==8
 result=page.evaluate('''()=>{let a=MKPresentation;return [a.send('cutin_attack',()=>{}),a.send('cutin_attack',()=>{}),a.receive({code:'TEST',from:'b',slot:2,protocolVersion:1,eventId:'b1',id:'cutin_effect_activation',revision:1,startedAt:Date.now()}),a.receive({code:'TEST',from:'b',slot:2,protocolVersion:1,eventId:'b1',id:'cutin_effect_activation',revision:1,startedAt:Date.now()})]}''');assert result==[True,False,True,False],result
 page.wait_for_timeout(200);assert page.locator('div[aria-hidden=true][style*="isolate"]').count()==2
 page.evaluate('MKPresentation.setEnabled(false)');assert not page.evaluate("MKPresentation.play('cutin_attack',1)");assert page.locator('div[aria-hidden=true][style*="isolate"]').count()==0
 page.evaluate('MKPresentation.setEnabled(true)')
 assert not page.evaluate("MKPresentation.receive({code:'TEST',from:'b',slot:2,protocolVersion:1,eventId:'nan',id:'cutin_attack',revision:1,startedAt:NaN})")
 assert not page.evaluate("MKPresentation.send('cutin_attack',()=>{throw Error('test')})")
 assert page.evaluate("MKPresentation.play('cutin_attack',1)")
 page.wait_for_timeout(1250)
 assert page.locator('div[aria-hidden=true][style*="isolate"]').count()==0
 assert not errors,errors
 print('PASS: catalog 8, simultaneous, busy, duplicate, OFF cleanup; NaN rejected, send failure cleanup, timed cleanup; fixture 1024px; mocked fetch and receive, not live network')
 b.close()
