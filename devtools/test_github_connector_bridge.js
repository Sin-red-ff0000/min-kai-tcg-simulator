const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");
const source = fs.readFileSync(__dirname + "/github_connector_bridge.js", "utf8");
const bytes = Buffer.from("test payload");
const digest = crypto.createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const manifest = {version:1,size:bytes.length,chunkSize:6144,chunks:1,gitSha:digest,sha256:crypto.createHash("sha256").update(bytes).digest("hex")};
async function run(failure) {
  let manifestCalls=0, uploads=0;
  const tools = {
    exec_command: async ({cmd}) => {
      if (cmd.includes(" --chunk ")) {
        return {exit_code:0,output:failure==="truncated"?"{":JSON.stringify({index:0,size:bytes.length,payload:bytes.toString("base64")})};
      }
      manifestCalls++;
      return {exit_code:0,output:JSON.stringify({...manifest,...(failure==="changed"&&manifestCalls>1?{gitSha:"0".repeat(40)}:{})})};
    },
    mcp__codex_apps__github_create_blob: async args => {
      uploads++;
      assert.equal(args.content,bytes.toString("base64"));
      return {structuredContent:{sha:failure==="sha"?"0".repeat(40):digest}};
    }
  };
  const bridge=vm.runInNewContext(source+"\nuploadFile", {tools});
  const promise=bridge({repo:"owner/repo",reader:"reader.py",path:"file.png"});
  if(failure) await assert.rejects(promise);
  else assert.equal((await promise).sha,digest);
  assert.equal(uploads,["changed","truncated"].includes(failure)?0:1);
}
(async()=>{for (const failure of [null,"changed","truncated","sha"]) await run(failure);console.log("4 bridge tests passed")})().catch(e=>{console.error(e);process.exitCode=1});
