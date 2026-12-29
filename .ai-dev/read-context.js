async function readContext(tools, request) {
  const repository_full_name = "Sin-red-ff0000/min-kai-tcg-simulator";
  const fetch = async (path, range={}) => (await tools.mcp__GitHub__fetch_file({repository_full_name,path,ref:"main",...range})).result;
  const {path="index.html", query, start, end, budget=12000, limit=12}=request;
  if(!Number.isInteger(budget)||budget<512||budget>12000) throw Error("invalid budget");
  const inventory=JSON.parse((await fetch(".ai-dev/FILE_INDEX.json")).content);
  const f=inventory.files.find(x=>x.path===path);
  if(!f) throw Error("path not indexed");
  const probe=await fetch(path,{start_line:1,end_line:1});
  if(probe.sha!==f.sha) return {status:"stale_index",path,expected:f.sha,actual:probe.sha};
  if(query!==undefined){
    if(typeof query!=="string"||!query.trim()||query.length>200||!Number.isInteger(limit)||limit<1||limit>50) throw Error("invalid search");
    if(!f.indexPath)return {status:"no_symbol_index",path};
    const idx=JSON.parse((await fetch(f.indexPath)).content);
    if(idx.sha!==probe.sha)return {status:"stale_index",path};
    const q=query.toLowerCase();
    const matches=Object.values(idx.groups).flat().filter(x=>x[0].toLowerCase().includes(q)).sort((a,b)=>Number(b[0].toLowerCase()===q)-Number(a[0].toLowerCase()===q)||a[1]-b[1]);
    const result={status:"ok",path,sha:probe.sha,total:matches.length,matches:matches.slice(0,limit)};
    while(JSON.stringify(result).length>budget&&result.matches.length)result.matches.pop();
    return result;
  }
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>f.lines||end-start>=300)throw Error("invalid range; max 300 lines");
  const r=await fetch(path,{start_line:start,end_line:end});
  if(r.sha!==probe.sha)return {status:"changed_during_read",path};
  const lines=r.content.split("\n");
  const result={status:"ok",path,sha:r.sha,start,end,receivedChars:r.content.length,lines:[],nextLine:null,omitted:0};
  for(let i=0;i<lines.length;i++){
    if(start+i>end)break;
    const l=lines[i];
    const safe=l.length>2000||/data:[^,]{0,100};base64,/i.test(l)? "[omitted long/data line: "+l.length+" chars]":l;
    const row=[start+i,safe];
    result.lines.push(row);
    if(JSON.stringify(result).length>budget-100){result.lines.pop();result.nextLine=start+i;break;}
    if(safe!==l)result.omitted++;
  }
  return result;
}
