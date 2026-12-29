async function auditFiles(tools,{ref="main",paths=[],max=30}={}) {
 const repository_full_name="Sin-red-ff0000/min-kai-tcg-simulator";
 if(!Number.isInteger(max)||max<1||max>50||!Array.isArray(paths)||paths.length>max)throw Error("invalid scope");
 const fetch=async(path,encoding="utf-8")=>(await tools.mcp__GitHub__fetch_file({repository_full_name,path,ref,encoding})).result;
 const index=JSON.parse((await fetch(".ai-dev/FILE_INDEX.json")).content);
 const names=[...new Set([...index.files.map(f=>f.path),...paths])].slice(0,max);
 const rows=[],texts=[],errors=[];
 for(const path of names){try{
 const binary=/\.(png|jpe?g|webp|gif|zip|mp4|woff2?)$/i.test(path);
 const f=await fetch(path,binary?"base64":"utf-8");
 const s=f.content;const size=binary?Math.floor(s.replace(/\s/g,"").length*3/4)-(s.trim().endsWith("==")?2:s.trim().endsWith("=")?1:0):s.length;
 rows.push({path,sha:f.sha,size,unit:binary?"bytes":"chars"});
 if(!binary)texts.push({path,s});
 }catch(e){errors.push({path,error:String(e).slice(0,120)})}}
 const groups=new Map();for(const r of rows){if(!groups.has(r.sha))groups.set(r.sha,[]);groups.get(r.sha).push(r.path)}
 const duplicates=[...groups.values()].filter(g=>g.length>1);
 const candidates=rows.filter(r=>r.path!=="index.html"&&!r.path.startsWith(".ai-dev/")&&!texts.some(t=>t.path!==r.path&&(t.s.includes(r.path)||t.s.includes(r.path.split("/").pop())))).map(r=>r.path);
 const embedded=[];for(const t of texts){for(const m of t.s.matchAll(/data:([\w/+.-]+);base64,([A-Za-z0-9+/=]{1000,})/g)){embedded.push({path:t.path,mime:m[1],chars:m[2].length})}}
 return {ref,coverage:"known paths only; not recursive",scanned:rows.length,errors,duplicates,unreferencedCandidates:candidates,embedded:embedded.sort((a,b)=>b.chars-a.chars).slice(0,15),large:rows.sort((a,b)=>b.size-a.size).slice(0,10),deletionAllowed:false};
}
