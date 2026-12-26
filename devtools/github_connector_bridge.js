async function uploadFile({repo,reader,path}) {
  const quote=s=>"'"+s.replace(/'/g,"'\\''")+"'";
  const command=async suffix=>{
    const r=await tools.exec_command({cmd:"python "+quote(reader)+" "+quote(path)+suffix,max_output_tokens:12000});
    if(r.exit_code!==0||r.session_id) throw Error("Python reader failed");
    return JSON.parse(r.output);
  };
  const meta=await command("");
  if(meta.version!==1||!Number.isSafeInteger(meta.size)||meta.size<0||meta.size>2097152||meta.chunkSize!==6144||meta.chunks!==Math.ceil(meta.size/meta.chunkSize)||!/^[a-f0-9]{40}$/.test(meta.gitSha)||!/^[a-f0-9]{64}$/.test(meta.sha256)) throw Error("Invalid transfer manifest");
  const chunks=[];
  for(let i=0;i<meta.chunks;i++){
    const r=await command(" --chunk "+i);
    const bytes=Math.min(meta.chunkSize,meta.size-i*meta.chunkSize);
    if(r.index!==i||r.size!==bytes||typeof r.payload!=="string"||r.payload.length!==4*Math.ceil(bytes/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(r.payload)||r.payload.endsWith("=")!==(bytes%3!==0)) throw Error("Invalid chunk "+i);
    chunks.push(r.payload);
  }
  const after=await command("");
  if(after.gitSha!==meta.gitSha||after.sha256!==meta.sha256) throw Error("Source changed during transfer");
  const result=await tools.mcp__codex_apps__github_create_blob({repository_full_name:repo,encoding:"base64",content:chunks.join("")});
  const sha=result.structuredContent?.sha;
  if(result.isError||sha!==meta.gitSha) throw Error("GitHub blob SHA mismatch or upload failed");
  return {sha,size:meta.size,sha256:meta.sha256,chunks:meta.chunks};
}
