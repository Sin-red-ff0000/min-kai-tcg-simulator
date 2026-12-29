async function patchContext(tools, request) {
 const repository_full_name="Sin-red-ff0000/min-kai-tcg-simulator";
 const {path,expectedSha,edits,apply=false,message,branch="main"}=request;
 if(typeof path!=="string"||!path||path.startsWith("/")||path.split("/").some(x=>x===".."||!x))throw Error("invalid path");
 if(!/^[a-f0-9]{40}$/.test(expectedSha||""))throw Error("expected blob SHA required");
 if(!Array.isArray(edits)||!edits.length||edits.length>30||JSON.stringify(edits).length>24000)throw Error("invalid edits");
 if(apply&&(!message||typeof message!=="string"))throw Error("commit message required");
 const fetch=async()=> (await tools.mcp__GitHub__fetch_file({repository_full_name,path,ref:branch})).result;
 const original=await fetch();
 if(original.sha!==expectedSha)return {status:"stale",actual:original.sha};
 if(original.git_lfs_pointer||original.encoding!=="utf-8")throw Error("unsupported file");
 const s=original.content;
 const spans=edits.map(({before,after})=>{
  if(typeof before!=="string"||!before||typeof after!=="string"||before===after)throw Error("invalid replacement");
  const i=s.indexOf(before);
  if(i<0||s.indexOf(before,i+1)>=0)throw Error("anchor missing or ambiguous");
  return {i,end:i+before.length,after};
 }).sort((a,b)=>a.i-b.i);
 for(let i=1;i<spans.length;i++)if(spans[i].i<spans[i-1].end)throw Error("overlapping edits");
 let next=s;for(const p of spans.slice().reverse())next=next.slice(0,p.i)+p.after+next.slice(p.end);
 const result={status:"preview",path,expectedSha,edits:spans.length,beforeChars:s.length,afterChars:next.length,patchChars:JSON.stringify(edits).length};
 if(!apply)return result;
 const w=(await tools.mcp__GitHub__update_file({repository_full_name,path,sha:expectedSha,content:next,message,branch})).result;
 const verified=await fetch();
 return {...result,status:verified.sha===w.content_sha&&verified.content===next?"verified":"verification_failed",commit:w.commit_sha,blob:w.content_sha};
}
