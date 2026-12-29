async function recordProgress(tools, request) {
 const repository_full_name="Sin-red-ff0000/min-kai-tcg-simulator",branch="main";
 const {id,summary,next,status="done",evidence,checks,apply=false}=request;
 if(!/^DEV-\d{2}$/.test(id)||!/^DEV-\d{2}$/.test(next)||!["done","partial","staged"].includes(status)||typeof summary!=="string"||!summary.trim()||summary.length>500||typeof evidence!=="string"||!evidence.trim()||evidence.length>500)throw Error("invalid progress");
 if(!checks||!["pass","fail","not_run"].every(k=>Number.isInteger(checks[k])&&checks[k]>=0))throw Error("invalid checks");
 if(status==="done"&&(checks.fail||!checks.pass))throw Error("cannot complete failed or untested work");
 const fetch=async path=>(await tools.mcp__GitHub__fetch_file({repository_full_name,path,ref:branch})).result;
 const paths=["ROADMAP.json","HANDOVER.md","TEST_RESULTS.json","CHANGELOG.md"].map(x=>".ai-dev/"+x);
 const files=[];for(const path of paths)files.push(await fetch(path));
 const roadmap=JSON.parse(files[0].content), tests=JSON.parse(files[2].content);
 const step=roadmap.steps.find(s=>s.id===id);if(!step||!roadmap.steps.some(s=>s.id===next))throw Error("unknown step");
 const key=id+" "+evidence;
 if(tests.checks.some(c=>c.recordKey===key))return {status:"already_recorded",id};
 if(roadmap.active!==id)throw Error("active step mismatch");
 step.status=status;roadmap.active=next;
 tests.checks.push({name:id+" "+summary,recordKey:key,status:checks.fail?"fail":checks.pass?"pass":"not_run",counts:checks,evidence});
 const hand=files[1].content.replace(/更新:.*\n/,"更新: 2026-12-30 / "+id+"\n").replace(/開発基盤:.*\n/,"開発基盤: "+id+" "+status+"。"+summary+"。次は"+next+"。詳細はROADMAP.json / ISSUES.json / TEST_RESULTS.json。\n");
 const contents=[JSON.stringify(roadmap,null,2),hand,JSON.stringify(tests,null,2),files[3].content+"\n- "+id+": "+summary+" / "+status+" / "+evidence+"\n"];
 if(!apply)return {status:"preview",id,next,files:paths};
 const head=(await tools.mcp__GitHub__search_commits({query:"",repository_full_name,topn:1})).result.commits[0].sha;
 for(let i=0;i<paths.length;i++)if((await fetch(paths[i])).sha!==files[i].sha)throw Error("metadata changed");
 const tree=await tools.mcp__GitHub__create_tree({repository_full_name,base_tree_sha:head,tree_elements:paths.map((path,i)=>({path,mode:"100644",type:"blob",content:contents[i]}))});
 const commit=await tools.mcp__GitHub__create_commit({repository_full_name,tree_sha:tree.result.sha,parent_sha:head,message:id+": record progress atomically"});
 const moved=await tools.mcp__GitHub__update_ref({repository_full_name,branch_name:branch,sha:commit.result.sha,expected_sha:head,force:false});
 if(!moved.result.success)throw Error("branch update rejected");
 return {status:"committed",id,next,commit:commit.result.sha,files:paths};
}
