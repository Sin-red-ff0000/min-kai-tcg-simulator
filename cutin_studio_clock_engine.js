/* E01: standalone presentation engine, no simulator dependencies. */
(function(root){'use strict';
const presets={slide_right_to_left:[{offset:0,transform:'translateX(120%)',opacity:0,easing:'cubic-bezier(.12,.8,.2,1)'},{offset:.22,transform:'translateX(3%)',opacity:1},{offset:.78,transform:'translateX(-3%)',opacity:1,easing:'ease-in'},{offset:1,transform:'translateX(-120%)',opacity:0}],pop:[{offset:0,transform:'scale(.65)',opacity:0},{offset:.2,transform:'scale(1.05)',opacity:1},{offset:.8,transform:'scale(1)',opacity:1},{offset:1,transform:'scale(.95)',opacity:0}],static:[{opacity:1},{opacity:1}]};
Object.assign(presets,root.PresentationEffects?.frames||{});
const finite=(v,d,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
// E04: independent layer timelines; legacy presets remain the default.
const blends=new Set(['normal','multiply','screen','overlay','lighten','darken','soft-light','hard-light','difference','exclusion']);
function timeline(l,data){
 const source=l.keyframes??presets[l.preset||data.preset||(data.type==='cutin'?'slide_right_to_left':'pop')];
 if(!Array.isArray(source)||source.length<2||source.length>64)throw Error('Invalid keyframes');
 let previous=-1;
 const frames=source.map(f=>{
  if(!f||typeof f!=='object')throw Error('Invalid keyframe');
  if(f.offset!==undefined){if(!Number.isFinite(f.offset)||f.offset<0||f.offset>1||f.offset<previous)throw Error('Invalid offset');previous=f.offset;}
  const out={opacity:finite(f.opacity,1,0,1)*finite(l.opacity,1,0,1)};
  for(const k of ['offset','transform','easing'])if(f[k]!==undefined)out[k]=f[k];
  return out;
 });
 const delay=finite(l.startMs??l.delay,0,0,data.durationMs-1);
 const end=finite(l.endMs,data.durationMs,delay+1,data.durationMs);
 const duration=finite(l.durationMs,end-delay,1,end-delay);
 const fill=['none','forwards','backwards','both'].includes(l.fill)?l.fill:(l.startMs!==undefined||l.endMs!==undefined||l.durationMs!==undefined?'none':'both');
 return {frames,options:{duration,delay,fill,easing:typeof l.easing==='string'?l.easing:'linear'}};
}
class StudioPresentationEngine {
 constructor(){this.active=new Map();this.images=new Map();this.quality='high';this.qualityMode='auto';this.lowUntil=0;}
 setQuality(mode='auto'){if(!['auto','high','low'].includes(mode))throw Error('Invalid quality');this.qualityMode=mode;this.quality=mode==='low'?'low':'high';this.lowUntil=0;}

 preload(src){if(!this.images.has(src)){const p=new Promise((resolve,reject)=>{const im=new Image();const timer=setTimeout(()=>reject(Error('Image load timeout: '+src)),5000);im.onload=()=>{clearTimeout(timer);resolve(im);};im.onerror=()=>{clearTimeout(timer);reject(Error('Image load failed: '+src));};im.src=src;});this.images.set(src,p);p.catch(()=>this.images.delete(src));}return this.images.get(src);}
 async play(host,data,{channel=data?.type||'cutin',rotation=0,rate=1,frame=null}={}){
 if(!(host instanceof HTMLElement))throw Error('Host required');
 if(!data||!['cutin','stamp','board','ui'].includes(data.type)||!Number.isInteger(data.durationMs)||data.durationMs<( ['board','ui'].includes(data.type)?80:1000)||data.durationMs>(['board','ui'].includes(data.type)?5000:2000))throw Error('Invalid presentation');
 const layers=data.layers|| (data.type==='cutin'?[{type:'band',color:data.color||'#173d80'},{type:'text',text:data.name}]:[data.image?{type:'image',src:data.image}:{type:'text',text:data.name}]);
 if(!Array.isArray(layers)||!layers.length||layers.length>32)throw Error('Invalid layers');
 for(const l of layers){if(!['band','text','image','effect','shape'].includes(l.type)||(l.keyframes===undefined&&!Object.hasOwn(presets,l.preset||data.preset||(data.type==='cutin'?'slide_right_to_left':'pop'))))throw Error('Invalid layer');if(l.type==='image'&&typeof l.src!=='string')throw Error('Missing image');}
 if(this.qualityMode==='auto'&&performance.now()>=this.lowUntil)this.quality='high';
 const timelines=layers.map(l=>timeline(l,data));
 let channels=this.active.get(host);if(!channels){channels=new Map();this.active.set(host,channels);}if(channels.has(channel))return {status:'busy'};
 rate=finite(rate,1,.25,2);const token={cancelled:false,animations:[],rate,time:frame===null?0:finite(frame,0,0,data.durationMs-1),paused:frame!==null};channels.set(channel,token);
 const cleanup=()=>{token.cancelled=true;clearTimeout(token.timer);cancelAnimationFrame(token.raf);for(const a of token.animations)a.cancel();token.overlay?.remove();if(channels.get(channel)===token)channels.delete(channel);if(!channels.size&&this.active.get(host)===channels)this.active.delete(host);};token.cleanup=cleanup;
 try{
 await Promise.all(layers.filter(l=>l.type==='image').map(l=>this.preload(l.src)));if(token.cancelled)return {status:'cancelled'};
 if(!host.isConnected)throw Error('Host disconnected');if(getComputedStyle(host).position==='static')throw Error('Host must be positioned');
 const overlay=document.createElement('div');token.overlay=overlay;Object.assign(overlay.style,{position:'absolute',inset:'0',overflow:'hidden',pointerEvents:'none',zIndex:'100',isolation:'isolate'});overlay.setAttribute('aria-hidden','true');host.append(overlay);
 const stage=document.createElement('div');Object.assign(stage.style,{position:'absolute',inset:'0',transform:`rotate(${rotation}deg)`,containerType:'size'});overlay.append(stage);
if(data.type==='cutin'){Object.assign(stage.style,{inset:'auto 0',top:'50%',height:'min(100%, '+Math.round(host.getBoundingClientRect().width*.40)+'px)',transform:'translateY(-50%) rotate('+rotation+'deg)',overflow:'hidden'});overlay.style.containerType='size';}

 for(const [index,l] of layers.entries()){if(this.quality==='low'&&l.optional===true)continue;const el=document.createElement(l.type==='image'?'img':'div');const height=finite(l.height,data.type==='cutin'?44:65,1,100);Object.assign(el.style,{position:'absolute',left:`${finite(l.x,50,0,100)-finite(l.width,100,1,100)/2}%`,width:`${finite(l.width,100,1,100)}%`,top:`${finite(l.y,50,0,100)-height/2}%`,height:`${height}%`,display:'flex',alignItems:'center',justifyContent:'center',opacity:'0',boxSizing:'border-box'});
 if(l.type==='shape'){el.style.background=l.color||'#ffffff';el.style.borderRadius=l.shape==='circle'?'50%':`${finite(l.radius,4,0,100)}px`;}
 if(l.type==='band'){el.style.background=`linear-gradient(90deg,transparent,${l.color||'#173d80'} 12%,${l.color||'#173d80'} 88%,transparent),linear-gradient(0deg,#0009,transparent 42%,#ffffff22 50%,transparent 60%,#0008)`;el.style.borderBlock='1px solid #ffffff99';}
 if(l.type==='effect'){el.dataset.effect=l.effect;el.style.overflow='hidden';const draw=l.studioDraw||root.PresentationEffects?.effects?.[l.effect];el.__studioClock=()=>token.time;if(typeof draw==='function')draw(el,l.color||'#fff');else{console.warn('Unknown presentation effect',l.effect);el.style.background='transparent';}}
 if(l.type==='text'){el.textContent=String(l.text||'');Object.assign(el.style,{color:l.color||'white',fontWeight:'900',fontFamily:l.font==='sans'?'system-ui,sans-serif':'Noto Serif CJK JP,Yu Mincho,serif',letterSpacing:l.spacing==='wide'?'.12em':'.025em',fontSize:`min(${finite(l.fontSize,12,1,30)}cqh, ${Math.min(12,82/Math.max(1,[...el.textContent].length))}cqw)`,whiteSpace:'nowrap',webkitTextStroke:l.outline?'0.025em #121019':'0',paintOrder:'stroke fill',textShadow:this.quality==='high'?`0 2px 3px #000,0 0 10px ${l.light||'#ffffff66'}`:'0 1px 2px #000'});}
 if(l.type==='text'&&data.type==='cutin'){const main=l.role!=='echo'&&l.role!=='subtitle';Object.assign(el.style,{fontFamily:'system-ui,"Hiragino Kaku Gothic ProN",Meiryo,sans-serif',fontWeight:'900',color:main?(l.customTextColor||'#fff9ed'):(l.color||'#fff'),webkitTextStroke:main?'0.035em #101018':'0.045em #101018',paintOrder:'stroke fill',textShadow:'0 1px 2px #000,0 2px 4px #000',mixBlendMode:'normal'});if(main&&!l.customTextColor){el.style.fontSize='min('+finite(l.fontSize,22,1,30)+'cqh, '+Math.min(12,86/Math.max(1,[...el.textContent].length))+'cqw)';}if(l.role==='echo'){el.style.color='transparent';el.style.webkitTextStroke='0.035em '+(l.color||'#fff');el.style.textShadow='none';}}
 if(l.type==='image'){el.src=l.src;el.style.objectFit='contain';}
 Object.assign(el.style,{zIndex:String(Math.trunc(finite(l.zIndex,index,-100,100))),mixBlendMode:l.type==='text'&&data.type==='cutin'?'normal':blends.has(l.blend)?l.blend:'normal',transformOrigin:typeof l.origin==='string'?l.origin:'center',overflow:l.clip===true?'hidden':el.style.overflow});
 el.dataset.optional=l.optional===true?'1':'0';stage.append(el);if(l.type==='text'&&l.customTextColor&&el.textContent){const style=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d');let px=Math.min(stage.clientHeight*finite(l.fontSize,23,1,30)/100,stage.clientWidth*.12);ctx.font=style.fontWeight+' '+px+'px '+style.fontFamily;const count=[...el.textContent].length,spacing=l.spacing==='wide'?.12:.025;const width=ctx.measureText(el.textContent).width+count*px*spacing;const available=Math.min(el.clientWidth,2*Math.min(finite(l.x,50,0,100),100-finite(l.x,50,0,100))*stage.clientWidth/100)*.92;px=Math.max(.5,Math.min(px,px*available/Math.max(1,width),el.clientHeight*.8));el.style.fontSize=px+'px';el.dataset.studioText=l.role||'main';}if(this.quality==='low'){el.style.boxShadow='none';if(['shine','streaks','flash'].includes(el.dataset.effect))el.style.visibility='hidden';}const {frames,options}=timelines[index];const a=el.animate(frames,options);a.pause();a.currentTime=token.time;token.animations.push(a);}
 for(const img of stage.querySelectorAll('[data-effect] img')){const url=new URL(img.src,location.href);if(url.origin!==location.origin||!url.pathname.endsWith('.svg'))continue;try{const response=await fetch(url);if(!response.ok)throw Error('SVG '+response.status);const doc=new DOMParser().parseFromString(await response.text(),'image/svg+xml');if(doc.querySelector('parsererror'))throw Error('SVG parse');if(token.cancelled)return {status:'cancelled'};const svg=document.importNode(doc.documentElement,true);svg.style.cssText=img.style.cssText;if(img.style.objectFit==='fill')svg.setAttribute('preserveAspectRatio','none');img.replaceWith(svg)}catch(e){if(token.cancelled)return {status:'cancelled'};throw e}}if(token.cancelled)return {status:'cancelled'};let last=performance.now(),slow=0;const tick=now=>{if(token.cancelled)return;if(!overlay.isConnected){cleanup();token.resolve?.({status:'cancelled'});return;}if(!token.paused)token.time=Math.min(data.durationMs,token.time+Math.max(0,now-last)*token.rate);for(const a of token.animations)a.currentTime=token.time;for(const svg of stage.querySelectorAll('svg')){if(svg.pauseAnimations&&svg.setCurrentTime){svg.pauseAnimations();svg.setCurrentTime(token.time/1000)}}if(token.time>=data.durationMs){cleanup();token.resolve?.({status:'finished'});return;}if(!document.hidden){slow=now-last>40?slow+1:Math.max(0,slow-1);}else slow=0;last=now;if(slow>=5&&this.qualityMode==='auto'&&this.quality!=='low'){this.quality='low';this.lowUntil=now+15000;for(const el of stage.children){el.style.textShadow=el.textContent?'0 1px 2px #000':'none';el.style.boxShadow='none';if(el.dataset.optional==='1'||['shine','streaks','flash'].includes(el.dataset.effect))el.style.visibility='hidden';}}token.raf=requestAnimationFrame(tick);};token.raf=requestAnimationFrame(tick);
 return await new Promise(resolve=>{token.resolve=resolve;});
 }catch(e){if(token.cancelled)return {status:'cancelled'};cleanup();throw e;}
 }
 control(host,paused,rate){const t=this.active.get(host)?.get('cutin');if(t){t.paused=paused;if(Number.isFinite(rate))t.rate=finite(rate,1,.25,2);}}
 stopAll(){for(const [host,channels] of [...this.active])for(const channel of [...channels.keys()])this.stop(host,channel);}
 stop(host,channel='cutin'){const t=this.active.get(host)?.get(channel);if(t){t.cleanup();t.resolve?.({status:'cancelled'});}}
}
root.StudioPresentationEngine=StudioPresentationEngine;
})(globalThis);
