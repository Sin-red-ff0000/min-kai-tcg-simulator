const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync(__dirname+"/presentation_batch_bridge.js","utf8");
const base="a".repeat(40), blob="b".repeat(40), commit="c".repeat(40);
const id="cutin_"+"d".repeat(20), path="cutins/"+id+".json", registry="cutins/registry.json";
async function run(mode) {
  const m={version:1,baseCommit:base,entries:[{type:"cutin",id,name:"test"}],inputs:{[registry]:blob},
    files:[{path,gitSha:blob,size:10},{path:registry,gitSha:blob,size:10}]};
  if(mode==="path")m.files[0].path="../unsafe.json";
  let updates=0,commitCalls=0,headCalls=0;
  const okay=(data)=>({structuredContent:data});
  const tools={
    exec_command:async()=>({exit_code:0,output:JSON.stringify(m)}),
    mcp__codex_apps__github_compare_commits:async()=>okay({base_commit:{sha:(mode==="stale"||mode==="race"&&++headCalls>=3)?commit:base}}),
    mcp__codex_apps__github_fetch_file:async({path:p,ref})=>{
      if(ref===base&&p===path)return mode==="collision"?okay({sha:blob}):{isError:true,structuredContent:{error_code:"NOT_FOUND"}};
      return okay({sha:mode==="readback"&&ref===commit?"e".repeat(40):blob});
    },
    mcp__codex_apps__github_create_tree:async()=>okay({sha:blob}),
    mcp__codex_apps__github_create_commit:async()=>{commitCalls++;return okay({sha:commit})},
    mcp__codex_apps__github_update_ref:async()=>{updates++;return okay({success:true})}
  };
  const uploadFile=async()=>({sha:mode==="upload"?"f".repeat(40):blob,size:10});
  const fn=vm.runInNewContext(source+"\npublishPresentationBatch",{tools,uploadFile});
  const promise=fn({repo:"owner/repo",reader:"reader.py",stageDir:"stage",publish:mode!=="dry"});
  if(["dry","publish"].includes(mode)){const r=await promise;assert.equal(r.published,mode==="publish");assert.equal(r.verified,true);}
  else await assert.rejects(promise);
  assert.equal(updates,mode==="publish"?1:0);
  if(["stale","collision","upload","path"].includes(mode))assert.equal(commitCalls,0);
}
(async()=>{for(const mode of ["dry","publish","stale","collision","upload","path","readback","race"])await run(mode);console.log("8 batch bridge tests passed")})().catch(e=>{console.error(e);process.exitCode=1});
