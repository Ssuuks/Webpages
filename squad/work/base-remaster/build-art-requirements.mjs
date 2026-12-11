// Document-only derived art demand index; never reads images.
import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
const repo=fileURLToPath(new URL("../../../",import.meta.url));
const base="squad/work/base-remaster/";
function build(inputs){
 const rows=[],ids=new Set(),add=r=>{if(ids.has(r.id))throw Error("duplicate "+r.id);ids.add(r.id);rows.push(r)};
 const scenario=inputs.find(f=>f.path==="squad/lore/SCENARIO.md");if(!scenario)throw Error("missing scenario");
 const lines=scenario.text.split("\n"),worlds=[];let last=-1,inOverview=false;
 for(let i=0;i<lines.length;i++){
  const l=lines[i];if(l.startsWith("## "))inOverview=l.startsWith("## 12월드 구조");
  if(inOverview){const w=l.match(/^\| (C[12]-P0[1-6]) /);if(w)worlds.push(w[1])}
  const matches=[...l.matchAll(/<!-- ART_REQ (.+?) -->/g)],clean=l.replace(/<!-- ART_REQ (.+?) -->/g,"").trimEnd();
  if(clean.includes("<!-- ART_REQ"))throw Error("malformed ART_REQ line "+(i+1));
  if(clean.trim())last=i;
  for(const tag of matches){
   const m=JSON.parse(tag[1]);
   if(last<0||!/^ART-C[12]-P0[1-6]-[A-Z0-9-]+$/.test(m.id)||!m.id.startsWith("ART-"+m.world+"-")||!["A1","A2","A3"].includes(m.track)||!["baseline","review","hold"].includes(m.state)||!m.kind||!m.reuse||!m.focus)throw Error("invalid ART_REQ line "+(i+1));
   add({...m,source:scenario.path,sourceBlob:scenario.sha,sourceLine:last+1,metadataLine:i+1,cue:lines[last].replace(/<!-- ART_REQ (.+?) -->/g,"").trimEnd(),priority:"unassigned",production:"not_assessed"});
  }
 }
 if(worlds.length!==12||new Set(worlds).size!==12)throw Error("expected 12 world overview rows: "+worlds.join(","));
 if(rows.some(r=>!worlds.includes(r.world)))throw Error("unknown world");
 for(const f of inputs.filter(f=>f.path.includes("/cast/")).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)){
  const ls=f.text.split("\n");let count=0;
  for(let i=0;i<ls.length;i++){
   if(!ls[i].startsWith("sceneID: "))continue;
   const sceneID=JSON.parse(ls[i].slice(9));let end=i+1;while(end<ls.length&&ls[end]!=="```")end++;
   if(end===ls.length)throw Error("missing fence "+sceneID);
   const block=ls.slice(i,end),get=k=>{const s=block.find(l=>l.startsWith(k+": "));return s?JSON.parse(s.slice(k.length+2)):null};
   const cue=get("cue"),placement=get("placement"),owner=get("owner");
   if(typeof cue!=="string"||!cue.trim()||!placement||!owner)throw Error("missing art cue "+sceneID);
   const bond=placement.kind==="bond",cg=/CG|일러스트|원화/i.test(cue);
   add({id:"ART-SCENE-"+sceneID,sceneID,owner,track:placement.kind==="pair"?"A2":"A1",kind:bond?"bond_visual":cg?"cg_review":"performance_cue",state:placement.state,placementKind:placement.kind,anchor:placement.anchor??null,cast:get("cast"),cue,condition:get("effectiveCondition")??get("condition"),requiredSeen:get("requiredSeen"),source:f.path,sourceBlob:f.sha,sourceLine:i+1,sourceEnd:end+1,priority:"unassigned",production:"not_assessed",reuse:"기존 초상·배경·지문 우선; 독립 CG/신규 파일 별도 결정"});count++;i=end;
  }
  if(!count)throw Error("no cast scenes "+f.path);
 }
 const main=rows.filter(r=>r.world),scenes=rows.filter(r=>r.sceneID);
 return {schemaVersion:1,policy:"GENERATED demand index. Not asset inventory, approval, or runtime. No row automatically requires new art. Source canon and guards authoritative; A1/A2/A3 allocation and P0/P1/P2 confirmed by directors.",coverage:worlds.map(world=>{const items=main.filter(r=>r.world===world);return {world,rows:items.length,baseline:items.filter(r=>r.state==="baseline").length,review:items.filter(r=>r.state==="review").length,hold:items.filter(r=>r.state==="hold").length,status:items.length?"partial_requirements":"awaiting_detail"}}),counts:{main:main.length,cast:scenes.length,bond:scenes.filter(r=>r.placementKind==="bond").length,total:rows.length},rows};
}
const paths=["squad/lore/SCENARIO.md",...readdirSync(join(repo,base,"cast")).filter(n=>n.endsWith(".md")).sort().map(n=>base+"cast/"+n)];
const inputs=paths.map(path=>{const b=readFileSync(join(repo,path));return {path,text:b.toString("utf8"),sha:createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}});
const next=JSON.stringify(build(inputs),null,2)+"\n";
const out=join(repo,base,"BR4-ART-REQUIREMENTS.json");
if(process.argv.includes("--check")){if(readFileSync(out,"utf8")!==next){console.error("STALE art requirements: regenerate");process.exitCode=1}else console.log("PASS art requirements "+JSON.parse(next).counts.total)}else{writeFileSync(out,next);console.log("Generated art requirements "+JSON.parse(next).counts.total)}
