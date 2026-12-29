/* E01: standalone presentation engine, no simulator dependencies. */
(function(root){'use strict';
const presets={slide_right_to_left:[{offset:0,transform:'translateX(120%)',opacity:0,easing:'cubic-bezier(.12,.8,.2,1)'},{offset:.22,transform:'translateX(3%)',opacity:1},{offset:.78,transform:'translateX(-3%)',opacity:1,easing:'ease-in'},{offset:1,transform:'translateX(-120%)',opacity:0}],pop:[{offset:0,transform:'scale(.65)',opacity:0},{offset:.2,transform:'scale(1.05)',opacity:1},{offset:.8,transform:'scale(1)',opacity:1},{offset:1,transform:'scale(.95)',opacity:0}],static:[{opacity:1},{opacity:1}]};
Object.assign(presets,root.PresentationEffects?.frames||{});
const finite=(v,d,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
class PresentationEngine {
 constructor(){this.active=new Map();this.images=new Map();this.quality='high';}
 preload(src){if(!this.images.has(src)){const p=new Promise((resolve,reject)=>{const im=new Image();const timer=setTimeout(()=>reject(Error('Image load timeout: '+src)),5000);im.onload=()=>{clearTimeout(timer);resolve(im);};im.onerror=()=>{clearTimeout(timer);reject(Error('Image load failed: '+src));};im.src=src;});this.images.set(src,p);p.catch(()=>this.images.delete(src));}return this.images.get(src);}
 async play(host,data,{channel=data?.type||'cutin',rotation=0}={}){
 if(!(host instanceof HTMLElement))throw Error('Host required');
 if(!data||!['cutin','stamp','board','ui'].includes(data.type)||!Number.isInteger(data.durationMs)||data.durationMs<( ['board','ui'].includes(data.type)?80:1000)||data.durationMs>(['board','ui'].includes(data.type)?5000:2000))throw Error('Invalid presentation');
 const layers=data.layers|| (data.type==='cutin'?[{type:'band',color:data.color||'#173d80'},{type:'text',text:data.name}]:[data.image?{type:'image',src:data.image}:{type:'text',text:data.name}]);
 if(!Array.isArray(layers)||!layers.length||layers.length>32)throw Error('Invalid layers');
 for(const l of layers){if(!['band','text','image','effect','shape'].includes(l.type)||!presets[l.preset||data.preset||(data.type==='cutin'?'slide_right_to_left':'pop')])throw Error('Invalid layer');if(l.type==='effect'&&!Object.hasOwn(root.PresentationEffects?.effects||{},l.effect))throw Error('Invalid effect');if(l.type==='image'&&typeof l.src!=='string')throw Error('Missing image');}
 let channels=this.active.get(host);if(!channels){channels=new Map();this.active.set(host,channels);}if(channels.has(channel))return {status:'busy'};
 const token={cancelled:false,animations:[]};channels.set(channel,token);
 const cleanup=()=>{token.cancelled=true;clearTimeout(token.timer);cancelAnimationFrame(token.raf);for(const a of token.animations)a.cancel();token.overlay?.remove();if(channels.get(channel)===token)channels.delete(channel);if(!channels.size&&this.active.get(host)===channels)this.active.delete(host);};token.cleanup=cleanup;
 try{
 await Promise.all(layers.filter(l=>l.type==='image').map(l=>this.preload(l.src)));if(token.cancelled)return {status:'cancelled'};
 if(!host.isConnected)throw Error('Host disconnected');if(getComputedStyle(host).position==='static')throw Error('Host must be positioned');
 const overlay=document.createElement('div');token.overlay=overlay;Object.assign(overlay.style,{position:'absolute',inset:'0',overflow:'hidden',pointerEvents:'none',zIndex:'100',isolation:'isolate'});overlay.setAttribute('aria-hidden','true');host.append(overlay);
 const stage=document.createElement('div');Object.assign(stage.style,{position:'absolute',inset:'0',transform:`rotate(${rotation}deg)`,containerType:'size'});overlay.append(stage);
 for(const l of layers){const el=document.createElement(l.type==='image'?'img':'div');const height=finite(l.height,data.type==='cutin'?44:65,1,100);Object.assign(el.style,{position:'absolute',left:`${finite(l.x,50,0,100)-finite(l.width,100,1,100)/2}%`,width:`${finite(l.width,100,1,100)}%`,top:`${finite(l.y,50,0,100)-height/2}%`,height:`${height}%`,display:'flex',alignItems:'center',justifyContent:'center',opacity:'0',boxSizing:'border-box'});
 if(l.type==='shape'){el.style.background=l.color||'#ffffff';el.style.borderRadius=l.shape==='circle'?'50%':`${finite(l.radius,4,0,100)}px`;}
 if(l.type==='band'){el.style.background=`linear-gradient(90deg,transparent,${l.color||'#173d80'} 12%,${l.color||'#173d80'} 88%,transparent),linear-gradient(0deg,#0009,transparent 42%,#ffffff22 50%,transparent 60%,#0008)`;el.style.borderBlock='1px solid #ffffff99';}
 if(l.type==='effect'){el.dataset.effect=l.effect;el.style.overflow='hidden';root.PresentationEffects.effects[l.effect](el,l.color||'#fff');}
 if(l.type==='text'){el.textContent=String(l.text||'');Object.assign(el.style,{color:l.color||'white',fontWeight:'900',fontFamily:l.font==='sans'?'system-ui,sans-serif':'Noto Serif CJK JP,Yu Mincho,serif',letterSpacing:l.spacing==='wide'?'.12em':'.025em',fontSize:`min(${finite(l.fontSize,12,1,30)}cqh, ${Math.min(12,82/Math.max(1,[...el.textContent].length))}cqw)`,whiteSpace:'nowrap',webkitTextStroke:l.outline?'0.025em #121019':'0',paintOrder:'stroke fill',textShadow:this.quality==='high'?`0 2px 3px #000,0 0 10px ${l.light||'#ffffff66'}`:'0 1px 2px #000'});}
 if(l.type==='image'){el.src=l.src;el.style.objectFit='contain';}
 stage.append(el);if(this.quality==='low'){el.style.boxShadow='none';if(['shine','streaks','flash'].includes(el.dataset.effect))el.style.visibility='hidden';}const frames=presets[l.preset||data.preset||(data.type==='cutin'?'slide_right_to_left':'pop')].map(f=>({...f,opacity:(f.opacity??1)*finite(l.opacity,1,0,1)}));const delay=finite(l.delay,0,0,data.durationMs-1);token.animations.push(el.animate(frames,{duration:data.durationMs-delay,delay,fill:'both'}));}
 let last=performance.now(),slow=0;const tick=now=>{if(token.cancelled)return;if(!overlay.isConnected){cleanup();token.resolve?.({status:'cancelled'});return;}if(now-last>28)slow++;last=now;if(slow>=5){this.quality='low';for(const el of stage.children){el.style.textShadow=el.textContent?'0 1px 2px #000':'none';el.style.boxShadow='none';if(['shine','streaks','flash'].includes(el.dataset.effect))el.style.visibility='hidden';}}token.raf=requestAnimationFrame(tick);};token.raf=requestAnimationFrame(tick);
 return await new Promise(resolve=>{token.resolve=resolve;token.timer=setTimeout(()=>{cleanup();resolve({status:'finished'});},data.durationMs);});
 }catch(e){if(token.cancelled)return {status:'cancelled'};cleanup();throw e;}
 }
 stopAll(){for(const [host,channels] of [...this.active])for(const channel of [...channels.keys()])this.stop(host,channel);}
 stop(host,channel='cutin'){const t=this.active.get(host)?.get(channel);if(t){t.cleanup();t.resolve?.({status:'cancelled'});}}
}
root.PresentationEngine=PresentationEngine;
})(globalThis);
