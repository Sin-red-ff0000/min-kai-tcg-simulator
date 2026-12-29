async function runChecks(tools, options={}) {
 const repository_full_name="Sin-red-ff0000/min-kai-tcg-simulator";
 const ref=options.ref||"main";
 const checks=[], cache=new Map();
 const add=(name,status,detail="")=>checks.push({name,status,detail:String(detail).slice(0,240)});
 const fetch=async path=>{if(!cache.has(path))cache.set(path,(await tools.mcp__GitHub__fetch_file({repository_full_name,path,ref})).result);return cache.get(path)};
 const syntax=(name,s)=>{try{new Function(s);add(name,"pass")}catch(e){add(name,"fail",e.message)}};
 const html=(await fetch("index.html")).content;
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
 add("script tag count",scripts.length&&scripts.length===(html.match(/<script\b[^>]*>/gi)||[]).length?"pass":"fail",scripts.length);
 for(let i=0;i<scripts.length;i++){
  const [,attrs,body]=scripts[i];const src=attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  if(src){const path=src[1].split(/[?#]/)[0].replace(/^\.\//,"");if(/^(?:https?:|\/\/|\/)/.test(path)){add("external "+path,"not_run");continue}try{syntax(path,(await fetch(path)).content)}catch(e){add(path,"fail",e.message)}}
  else if(/\btype\s*=\s*["'](?:module|application\/json|importmap)/i.test(attrs))add("inline "+i,"not_run","unsupported script type");
  else syntax("inline "+i,body);
 }
 try{const m=JSON.parse((await fetch("manifest.webmanifest")).content);add("manifest JSON","pass");for(const icon of m.icons||[]){const path=icon.src.split(/[?#]/)[0].replace(/^\.\//,"");try{await fetch(path);add("manifest icon "+path,"pass")}catch(e){add("manifest icon "+path,"fail",e.message)}}}catch(e){add("manifest JSON","fail",e.message)}
 try{syntax("sw.js",(await fetch("sw.js")).content)}catch(e){add("sw.js","fail",e.message)}
 for(const path of ["ROADMAP.json","FILE_INDEX.json","ISSUES.json","TEST_RESULTS.json"]){try{JSON.parse((await fetch(".ai-dev/"+path)).content);add(path,"pass")}catch(e){add(path,"fail",e.message)}}
 for(const name of ["browser runtime","multiplayer synchronization","mobile UI","offline cache runtime","card processing regression"])add(name,"not_run");
 const counts={pass:0,fail:0,not_run:0};for(const c of checks)counts[c.status]++;
 return {ref,counts,status:counts.fail?"fail":"static_pass",failures:checks.filter(c=>c.status==="fail").slice(0,20),skipped:checks.filter(c=>c.status==="not_run").map(c=>c.name).slice(0,20),files:[...cache].map(([path,f])=>({path,sha:f.sha})),checks:options.details?checks:undefined};
}
