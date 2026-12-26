/* Load after github_connector_bridge.js in the ChatGPT tool execution environment. */
async function publishPresentationBatch({repo,reader,stageDir,publish=false,message="Register presentations"}) {
  if(typeof publish!=="boolean") throw Error("publish must be boolean");
  const quote=s=>"'"+s.replace(/'/g,"'\\''")+"'";
  const res=await tools.exec_command({cmd:"cat "+quote(stageDir+"/manifest.json"),max_output_tokens:20000});
  if(res.exit_code!==0||res.session_id)throw Error("Cannot read stage manifest");
  const m=JSON.parse(res.output), shaOk=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
  if(m.version!==1||!shaOk(m.baseCommit)||!Array.isArray(m.entries)||!m.entries.length||m.entries.length>20||!Array.isArray(m.files)||!m.inputs||typeof m.inputs!=="object"||Array.isArray(m.inputs))throw Error("Invalid batch manifest");
  const required=new Set(), allowed=new Set(), registries=new Set();
  for(const entry of m.entries){
    if(!["stamp","cutin"].includes(entry.type)||typeof entry.id!=="string"||!new RegExp("^"+entry.type+"_[a-f0-9]{20}$").test(entry.id))throw Error("Invalid batch entry");
    const folder=entry.type==="stamp"?"stamps":"cutins", base=folder+"/"+entry.id;
    if(required.has(base+".json"))throw Error("Duplicate batch entry");
    required.add(base+".json");
    if(entry.type==="stamp")required.add(base+".webp");
    allowed.add(base+".json");allowed.add(base+".webp");
    registries.add(folder+"/registry.json");
  }
  for(const p of registries){required.add(p);allowed.add(p);if(!shaOk(m.inputs[p]))throw Error("Missing original registry hash");}
  const seen=new Set();
  for(const f of m.files){
    if(!allowed.has(f.path)||seen.has(f.path)||!shaOk(f.gitSha)||!Number.isSafeInteger(f.size)||f.size<1||f.size>2097152)throw Error("Invalid staged file");
    seen.add(f.path);
  }
  for(const p of required)if(!seen.has(p))throw Error("Missing staged file: "+p);
  const head=async()=>{
    const r=await tools.mcp__codex_apps__github_compare_commits({repo_full_name:repo,base:"main",head:"main"});
    const s=r.structuredContent?.base_commit?.sha;
    if(r.isError||!shaOk(s))throw Error("Cannot read main");
    return s;
  };
  const fetch=async(path,ref)=>tools.mcp__codex_apps__github_fetch_file({repository_full_name:repo,path,ref,encoding:"base64"});
  if(await head()!==m.baseCommit)throw Error("main changed; rebuild from latest registry");
  for(const [path,sha] of Object.entries(m.inputs)){
    if(!/^(stamps|cutins)\/[A-Za-z0-9_-]+\.json$/.test(path)||!shaOk(sha))throw Error("Invalid original file");
    const r=await fetch(path,m.baseCommit);
    if(r.isError||r.structuredContent?.sha!==sha)throw Error("Snapshot differs: "+path);
  }
  const treeElements=[];
  for(const f of m.files){
    if(!registries.has(f.path)){
      const r=await fetch(f.path,m.baseCommit);
      if(!r.isError||r.structuredContent?.error_code!=="NOT_FOUND")throw Error("New destination exists or cannot be checked: "+f.path);
    }
    const r=await uploadFile({repo,reader,path:stageDir+"/"+f.path});
    if(r.sha!==f.gitSha||r.size!==f.size)throw Error("Staged file changed: "+f.path);
    treeElements.push({path:f.path,mode:"100644",type:"blob",sha:r.sha});
  }
  if(await head()!==m.baseCommit)throw Error("main changed during upload; rebuild batch");
  const t=await tools.mcp__codex_apps__github_create_tree({repository_full_name:repo,base_tree_sha:m.baseCommit,tree_elements:treeElements});
  if(t.isError||!shaOk(t.structuredContent?.sha))throw Error("Tree creation failed");
  const c=await tools.mcp__codex_apps__github_create_commit({repository_full_name:repo,parent_sha:m.baseCommit,tree_sha:t.structuredContent.sha,message});
  const commit=c.structuredContent?.sha;
  if(c.isError||!shaOk(commit))throw Error("Commit creation failed");
  for(const f of m.files){
    const r=await fetch(f.path,commit);
    if(r.isError||r.structuredContent?.sha!==f.gitSha)throw Error("Commit readback mismatch: "+f.path);
  }
  if(publish){
    if(await head()!==m.baseCommit)throw Error("main changed before publish; rebuild batch");
    const r=await tools.mcp__codex_apps__github_update_ref({repository_full_name:repo,branch_name:"main",sha:commit,expected_sha:m.baseCommit,force:false});
    if(r.isError||r.structuredContent?.success!==true)throw Error("Main update rejected; inspect head");
  }
  return {commit,published:publish,entries:m.entries,files:m.files.length,verified:true};
}
