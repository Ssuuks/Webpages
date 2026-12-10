// Document-only derived index; no product runtime dependency.
import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
const root=fileURLToPath(new URL(".",import.meta.url));
function scan(content,source,sha){
 const ls=content.split("\n"),rows=[];let heading=-1;
 for(let i=0;i<ls.length;i++){
  if(/^### /.test(ls[i]))heading=i;
  if(!ls[i].startsWith("sceneID: "))continue;
  const id=JSON.parse(ls[i].slice(9));if(heading<0||!ls[heading].startsWith("### "+id))throw Error("missing heading "+id);
  let close=i+1;while(close<ls.length&&ls[close]!=="```")close++;
  if(close===ls.length)throw Error("missing closing fence "+id);
  const b=ls.slice(i,close),get=k=>b.find(l=>l.startsWith(k+": "));
  const json=k=>{const l=get(k);if(!l)throw Error("missing "+k+" "+id);return JSON.parse(l.slice(k.length+2));};
  const placement=json("placement"),owner=json("owner");
  if(!Array.isArray(json("lines"))||!get("condition")||!Array.isArray(json("requiredSeen"))||!placement.kind||!placement.role||!placement.state)throw Error("invalid scene "+id);
  let end=close+1;while(end<ls.length&&ls[end]==="")end++;
  const keys=["status","runtimeMapping","event","condition","effectiveCondition","requiredJoins","requiredSeen","purpose","cue","skipReplay","variants"];
  rows.push({id,owner,source,sourceBlob:sha,sourceLine:heading+1,sourceEnd:end,currentMetadataLines:b.filter(l=>keys.some(k=>l.startsWith(k+": "))),placement});
  i=close;
 }
 return rows;
}
function rebuild(previous,scanned){
 const by=new Map();for(const r of scanned){if(by.has(r.id))throw Error("duplicate "+r.id);by.set(r.id,r)}
 const prevBy=new Map(previous.rows.map(r=>[r.id,r]));
 for(const old of previous.rows)if(!by.has(old.id))throw Error("missing existing ID "+old.id+"; explicit retirement/migration required");
 const ordered=[...previous.rows.map(r=>by.get(r.id)),...scanned.filter(r=>!prevBy.has(r.id))];
 const rows=ordered.map(r=>{const previousBlob=prevBy.get(r.id)?.previousBlob??null;return {...r,previousBlob,changedSource:r.sourceBlob!==previousBlob,metadataPolicy:"Generated from current source; placement is not runtime; effectiveCondition is existing approved guard when present."}});
 const {rows:ignored,...rest}=previous;
 return {...rest,baselineReworkChangedRows:previous.baselineReworkChangedRows??previous.changedSourceRows,count:rows.length,changedSourceRows:rows.filter(r=>r.changedSource).length,sourcePolicy:"GENERATED from cast/*.md by build-content-index.mjs; original inventories and #208 draft historical. Current source and approved canon authoritative. Not runtime.",rows};
}
const indexPath=join(root,"BR4-REWORK-SOURCE-INDEX.json");
const prior=JSON.parse(readFileSync(indexPath,"utf8"));
const names=readdirSync(join(root,"cast")).filter(n=>n.endsWith(".md")).sort();
const rows=names.flatMap(n=>{
 const bytes=readFileSync(join(root,"cast",n));
 const sha=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 return scan(bytes.toString("utf8"),"cast/"+n,sha);
});
const next=JSON.stringify(rebuild(prior,rows),null,2)+"\n";
if(process.argv.includes("--check")){
 if(readFileSync(indexPath,"utf8")!==next){console.error("STALE content index; regenerate from source MD");process.exitCode=1;}
 else console.log("PASS "+rows.length+" unique source IDs");
}else{writeFileSync(indexPath,next);console.log("Generated "+rows.length+" source IDs");}
