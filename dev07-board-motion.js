
(function(){
'use strict';
const active=new Set(), snapshots=new WeakMap();
let enabled=true;
try{enabled=localStorage.getItem('mk-board-motion')!=='0'}catch(_){}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const rect=el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}};
const onScreen=r=>r&&r.w>0&&r.h>0&&r.x<innerWidth&&r.y<innerHeight&&r.x+r.w>0&&r.y+r.h>0;
function capture(host,context){
 const cards=new Map(),zones=new Map(),counts=new Map();
 if(!host||!host.getClientRects().length)return null;
 host.querySelectorAll('[data-zone]').forEach(el=>{const k=el.dataset.zone;if(!zones.has(k))zones.set(k,rect(el))});
 host.querySelectorAll('[data-zone-head]').forEach(el=>{const k=el.dataset.zoneHead;if(!zones.has(k))zones.set(k,rect(el));const n=parseInt(el.querySelector('.count')?.textContent,10);if(Number.isFinite(n))counts.set(k,n)});
 host.querySelectorAll('[data-pile][data-online-anchor]').forEach(el=>{const [p,z]=el.dataset.pile.split('|'),id=el.dataset.onlineAnchor;if(!id)return;const key=p+'|'+id;if(cards.has(key)){cards.set(key,null);return}cards.set(key,{el,z,p,r:rect(el),attack:!!el.querySelector(".card-temp-marker.marker-attack"),used:!!el.querySelector(".card-temp-marker.marker-used")})});
 const values=new Map();host.querySelectorAll('[data-zone-head] .count').forEach(el=>{const k=el.closest('[data-zone-head]').dataset.zoneHead;values.set('zone:'+k,{el,text:el.textContent.trim()})});for(const [id,c] of cards){if(!c)continue;const el=c.el.querySelector('.stats span:last-child');if(el)values.set('power:'+id,{el,text:el.textContent.trim()})}return {context,cards,zones,counts,values};
}
function fly(from,to,kind){
 if(!enabled||reduced()||!onScreen(from)||!onScreen(to)||active.size>=8||!document.body.animate)return;
 const el=document.createElement('div');
 el.setAttribute('aria-hidden','true');
 const w=Math.min(84,Math.max(24,to.w)),h=Math.min(112,Math.max(32,to.h));
 const x=from.x+from.w/2-w/2,y=from.y+from.h/2-h/2,dx=to.x+to.w/2-w/2-x,dy=to.y+to.h/2-h/2-y;
 Object.assign(el.style,{position:'fixed',left:x+'px',top:y+'px',width:w+'px',height:h+'px',pointerEvents:'none',zIndex:'9987',borderRadius:'6px',boxSizing:'border-box',border:'2px solid '+(kind==='summon'?'#ffe2a0':'#a9d8ff'),background:'linear-gradient(135deg,#203956e8,#7599b9c9,#203956e8)',boxShadow:'0 0 12px #8bcaff88'});
 document.body.append(el);
 const anim=el.animate([{transform:'translate(0,0) scale(.78)',opacity:.8},{transform:'translate('+dx*.55+'px,'+dy*.55+'px) scale(1)',opacity:.9,offset:.55},{transform:'translate('+dx+'px,'+dy+'px) scale(.95)',opacity:0}],{duration:kind==='summon'?340:260,easing:'cubic-bezier(.2,.7,.3,1)'});
 const entry={el,anim};active.add(entry);const done=()=>{active.delete(entry);el.remove()};anim.onfinish=done;anim.oncancel=done;
}
function pulse(r,kind){
 if(!enabled||reduced()||!onScreen(r)||active.size>=8||!document.body.animate)return;
 const el=document.createElement('div'),color={grave:'#ff8060',banish:'#c58aff',attack:'#ffbd63',glow:'#fff29a'}[kind]||'#a9d8ff';
 el.setAttribute('aria-hidden','true');
 Object.assign(el.style,{position:'fixed',left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px',boxSizing:'border-box',pointerEvents:'none',zIndex:'9987',borderRadius:'7px',border:'2px solid '+color,background:'radial-gradient(ellipse,'+color+'55,transparent 75%)',boxShadow:'0 0 18px '+color});
 document.body.append(el);
 const frames=kind==='grave'?[{transform:'scale(1)',opacity:1},{transform:'scale(1.12) rotate(-5deg)',opacity:.9},{transform:'scale(.45) rotate(9deg)',opacity:0}]:kind==='banish'?[{transform:'scale(1)',opacity:.9},{transform:'scale(.15,1.2)',opacity:.8},{transform:'scale(0,1.5)',opacity:0}]:kind==='attack'?[{transform:'translateX(0) skewX(0)',opacity:.8},{transform:'translateX(12px) skewX(-12deg)',opacity:1},{transform:'translateX(0) scale(1.25)',opacity:0}]:[{transform:'scale(.9)',opacity:.7},{transform:'scale(1.08)',opacity:1},{transform:'scale(1.2)',opacity:0}];
 const anim=el.animate(frames,{duration:kind==='banish'?420:kind==='glow'?450:320,easing:'ease-out'});
 const entry={el,anim};active.add(entry);const done=()=>{active.delete(entry);el.remove()};anim.onfinish=done;anim.oncancel=done;
}
function signal(anchor){
 const host=document.getElementById('online-duel-main');if(!host||!host.getClientRects().length)return;
 for(const el of host.querySelectorAll('[data-online-anchor]'))if(el.dataset.onlineAnchor===anchor)pulse(rect(el),'glow');
}
document.addEventListener('click',e=>{const el=e.target.closest?.('#online-duel-main [data-pile],#online-duel-main [data-zone-view],#online-duel-main [data-zone-toggle]');if(el)uiPulse(el,'select')},true);
const menuLayer=document.getElementById('modal-layer');if(menuLayer){let open=menuLayer.classList.contains('open');new MutationObserver(()=>{const next=menuLayer.classList.contains('open');if(next&&!open&&document.getElementById('online-duel-main')?.getClientRects().length)uiPulse(document.getElementById('modal'),'menu');open=next}).observe(menuLayer,{attributes:true,attributeFilter:['class']})}
function before(host,context){snapshots.set(host,capture(host,context))}
function motionPrefs(){try{return {...{move:true,draw:true,attack:true,stats:true,ui:true},...JSON.parse(localStorage.getItem('mk-motion-types')||'{}')}}catch(e){return {move:true,draw:true,attack:true,stats:true,ui:true}}}
function after(host,context){
 const prev=snapshots.get(host);snapshots.delete(host);
 if(!prev||prev.context!==context||!enabled||reduced())return;
 const next=capture(host,context);if(!next)return;
 let budget=6;const prefs=motionPrefs();
 for(const [k,v] of (prefs.stats?next.values:[])){if(budget<=0)break;const old=prev.values.get(k);if(!old||old.text===v.text)continue;const n=Number(v.text.match(/-?\d+/)?.[0]),o=Number(old.text.match(/-?\d+/)?.[0]);if(Number.isFinite(n)&&Number.isFinite(o)&&n!==o){uiPulse(v.el,n>o?'up':'down');budget--}}
 const drawn=new Set();
 for(const [id,c] of next.cards){
   if(!c||budget<=0)continue;
   const old=prev.cards.get(id);
   if(old&&old.z!==c.z&&prefs.move){
     if(['grave','banish'].includes(c.z)){pulse(old.r,c.z);budget--;continue;}
     fly(old.r,c.r,c.z==='character'?'summon':'move');budget--;
   }else if(prefs.attack&&old&&old.z===c.z&&((c.attack&&!old.attack)||(c.used&&!old.used))){
     pulse(c.r,c.attack&&!old.attack?'attack':'glow');budget--;
   }else if(prefs.draw&&!prev.cards.has(id)&&c.z==='hand'){
     const k=c.p+'|hand',n=next.counts.get(k),o=prev.counts.get(k);
     if(Number.isFinite(n)&&Number.isFinite(o)&&n>o&&!drawn.has(k)){fly(prev.zones.get(c.p+'|deck'),c.r,'draw');drawn.add(k);budget--}
   }
 }
 for(const [k,n] of (prefs.draw?next.counts:[])){
   if(budget<=0||!k.endsWith('|hand')||drawn.has(k)||!(n>prev.counts.get(k)))continue;
   const p=k.split('|')[0];
   if([...next.cards.values()].some(c=>c&&c.p===p&&c.z==='hand'))continue;
   fly(prev.zones.get(p+'|deck'),next.zones.get(k),'draw');budget--;
 }
}
function uiPulse(el,kind){if(!motionPrefs()[kind==='up'||kind==='down'?'stats':'ui']||!enabled||reduced()||!el?.isConnected||!onScreen(rect(el))||active.size>=8||!el.animate)return;const frames=kind==='menu'?[{opacity:.65},{opacity:1}]:kind==='up'?[{filter:'brightness(1.65)',textShadow:'0 0 9px #8dffad'},{filter:'none',textShadow:'none'}]:kind==='down'?[{filter:'brightness(1.5)',textShadow:'0 0 9px #ff977d'},{filter:'none',textShadow:'none'}]:[{filter:'brightness(1.4)'},{filter:'none'}];const anim=el.animate(frames,{duration:kind==='menu'?150:260,easing:'ease-out'});const entry={anim,el:null};active.add(entry);const done=()=>active.delete(entry);anim.onfinish=done;anim.oncancel=done;}
function stop(){for(const a of [...active]){a.anim.cancel();a.el?.remove()}active.clear()}
window.MKBoardMotion={before,after,stop,signal,get enabled(){return enabled},setEnabled(v){enabled=!!v;if(!enabled)stop();try{localStorage.setItem('mk-board-motion',enabled?'1':'0')}catch(_){}}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
