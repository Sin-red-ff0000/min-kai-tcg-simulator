const CACHE_NAME='minkai-tcg-v51.63-dev07';
const APP_SHELL=['./index.html','./dev07-core.js','./dev07-board-motion.js','./assets/dev07-card-background.jpg','./manifest.webmanifest','./battle_effects.js','./presentation_effects.js?v=51.63','./presentation_engine.js?v=51.63','./presentation_online.js?v=51.63','./cutin_studio_clock_engine.js?v=59','./cutin_studio_effects.js?v=59','./cutin_sync.js?v=59','./cutin_board_editor.js?v=51.63','./cutin_studio_catalog.json?v=59','./cutins/attack.json','./cutins/battle_phase.json','./cutins/favorite_arrival.json','./cutins/turn_end.json','./cutins/registry.json','./cutins/motion_radiance.json','./cutins/motion_focus.json','./cutins/motion_shockwave.json','./cutins/motion_echo.json','./cutins/motion_shatter.json','./cutins/motion_swift.json','./cutins/motion_double.json','./cutins/motion_cross.json','./cutins/motion_clash.json','./cutins/motion_clamp.json','./cutins/effect_activation.json','./cutins/pain_counter.json','./stamps/ok.json','./stamps/registry.json','./stamps/surprise.json','./stamps/ratwin.json'];
self.addEventListener('install',event=>{event.waitUntil(
  caches.open(CACHE_NAME).then(c=>c.addAll(APP_SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())
)});
self.addEventListener('activate',event=>{event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME&&k.startsWith('minkai-tcg-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
)});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url);if(url.origin!==self.location.origin)return;
 if(req.mode==='navigate'){
   event.respondWith(fetch(new Request(req,{cache:'no-store'})).then(res=>{
     if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put('./index.html',copy)).catch(()=>{})}return res
   }).catch(()=>caches.match('./index.html')));return;
 }
 const isPresentation=/\/(cutins|stamps)\//.test(url.pathname)||/\/presentation_(online|effects|engine)\.js$/.test(url.pathname);
 event.respondWith(fetch(isPresentation?new Request(req,{cache:'no-store'}):req).then(res=>{
   if(res.ok&&(url.pathname.endsWith('/manifest.webmanifest')||/\/(cutins|stamps)\/[A-Za-z0-9_./-]+\.(json|webp|png|jpe?g)$/.test(url.pathname))){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy)).catch(()=>{})}return res
 }).catch(()=>caches.match(req).then(r=>r||Response.error())));
});
