#!/usr/bin/env node
// Evidence-first model handoff. No network, dependencies, or product runtime import.
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../..");
const manifest = JSON.parse(readFileSync(resolve(here, "BR-C-DESIGN-INPUTS.json"), "utf8"));
const args = process.argv.slice(2);
const sha = value => createHash("sha256").update(value).digest("hex");
const live = path => readFileSync(resolve(root, path), "utf8");
const git = (...args) => execFileSync("git", args, {cwd:root, encoding:"utf8",maxBuffer:32*1024*1024});
const cache = new Map();
function legacy(path) {
  if (!cache.has(path)) {
    try { cache.set(path, git("show", manifest.legacyPin + ":" + path)); }
    catch { throw Error("Pinned source missing: " + path + ". Fetch commit " + manifest.legacyPin + " (shallow checkout is not sufficient). Do not silently substitute HEAD."); }
  }
  return cache.get(path);
}
function lines(s) { return s.replace(/\r\n/g,"\n").split("\n"); }
function safePath(p) {
  if (typeof p !== "string" || !p || p.startsWith("/") || p.includes("\\") || p.split("/").some(x=>x===".."||x==="."||!x)) throw Error("Unsafe path: "+p);
}
function getSlice(ref) {
  safePath(ref.path);
  if (ref.kind === "navigation") {
    // A navigation target may be gone from the tree; it must then exist at the pinned legacy commit.
    if (!existsSync(resolve(root,ref.path))) { try { legacy(ref.path); } catch { throw Error("Missing path: "+ref.path); } }
    return null;
  }
  const raw = ref.kind === "legacy" ? legacy(ref.path) : live(ref.path);
  const ls = lines(raw);
  let start,end;
  if(ref.kind === "legacy") {
    start=ref.start; end=ref.end;
    if (!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<1||end<start||end>ls.length) throw Error("Invalid range "+ref.path+":"+start+"-"+end);
  } else if(ref.kind === "owner") {
    const ix=ls.findIndex(l=>l.startsWith(ref.anchor));
    if (ix<0) throw Error("Owner anchor changed; inspect latest owner: "+ref.path+" "+ref.anchor);
    start=ix+1; end=Math.min(ls.length,start+ref.length-1);
  } else throw Error("Unknown locator kind "+ref.kind);
  const selected=ls.slice(start-1,end);
  if(!selected.some(l=>l.includes(ref.anchor))) throw Error("Anchor not in range: "+ref.path+":"+start+" "+ref.anchor);
  return {start,end,digest:sha(raw),text:selected.map((l,i)=>(start+i)+": "+l).join("\n")};
}
function rows(path,regex) {
  return lines(live(path)).filter(l=>regex.test(l)).map(l=>[l.split("|")[1].trim(),l]);
}
const reqRows=new Map(rows(manifest.requirementsPath,/^\| (EV|VN|BT|DF|TW|GR|ST|SV|DT|AS|HL)\d\d \|/));
const assetRows=new Map(rows(manifest.assetsPath,/^\| A\d\d \|/));
function checkCoverage() {
  const ids=manifest.packs.map(p=>p.id);
  const dataIds=new Set(manifest.dataSources.map(x=>x.id));
  if(dataIds.size!==manifest.dataSources.length||manifest.packs.some(p=>p.dataSources.some(id=>!dataIds.has(id))))throw Error("Dataset mapping mismatch");
  if(ids.length!==10||new Set(ids).size!==ids.length)throw Error("DIP ID mismatch");
  for(const [key,source,count] of [["req",reqRows,42],["assets",assetRows,21]]) {
    const set=new Set(manifest.packs.flatMap(p=>p[key]));
    if(source.size!==count||set.size!==count||[...set].some(x=>!source.has(x))) throw Error("Coverage drift: "+key+"; update map against latest owner");
  }
}
function checkAll() {
  checkCoverage();
  let slices=0,nav=0,missingContracts=new Set();
  for(const p of manifest.packs) {
    for(const ref of p.sources) {const s=getSlice(ref); if(s)slices++;else nav++;}
    for(const path of p.contracts) {safePath(path);if(!existsSync(resolve(root,path)))missingContracts.add(path);}
  }
  console.log(JSON.stringify({status:"PASS_LOCATORS_ONLY",packages:10,req:reqRows.size,assets:assetRows.size,verifiedSlices:slices,navigationPaths:nav,missingContractPaths:[...missingContracts],legacyPin:manifest.legacyPin,head:git("rev-parse","HEAD").trim()},null,2));
}
function render(p,budget,include) {
  checkCoverage();
  const out=[];
  out.push("# "+p.id+" — "+p.title,"Scope: "+manifest.scope,
    "Legacy evidence pin: "+manifest.legacyPin,"Current checkout HEAD: "+git("rev-parse","HEAD").trim(),
    "Work: "+p.work.join(", ")+" / milestone: "+p.milestone,
    "Requirements source SHA256: "+sha(live(manifest.requirementsPath)),
    "## Required rows (current owner) ",...p.req.map(id=>reqRows.get(id)),
    "## Asset rows (current inventory; candidate not approval)",...p.assets.map(id=>assetRows.get(id)),
    "## Current contracts (not copied)");
  for(const path of p.contracts) {safePath(path);out.push("- "+path+(existsSync(resolve(root,path))?" [present; read exact file]":" [missing/pending #"+manifest.contractPR.number+"; do not assume merged]"));}
  out.push("## Targeted static code probes (run only those needed; no legacy execution)",...p.codeProbes.map(x=>"- node squad/work/base-remaster/inspect-legacy-code.mjs "+x.argv.map(v=>JSON.stringify(v)).join(" ")+" — "+x.why),
    "Install existing pinned TypeScript dev dependency only if needed. Static references/literal fields/test locators are not product PASS.",
    "## Targeted data sources (metadata/records only; no image or pixel payload)",...p.dataSources.map(id=>{
    const d=manifest.dataSources.find(x=>x.id===id);
    if(!d)throw Error("Unknown dataset "+id);
    return "- "+id+" ["+d.mode+"] "+d.path+" — "+d.note+"; inspect-design-data.mjs "+id+" --keys";
  }),"## Observations at evidence pin",...p.facts.map(x=>"- "+x),
    "## Reuse candidates",...p.reuse.map(x=>"- "+x),"## Exclude",...p.reject.map(x=>"- "+x),
    "## Design decisions to evaluate (recommendations, not new approvals)");
  for(const d of p.decisions) out.push("- "+d.q,"  Options: "+d.options.join(" / "),"  Recommendation: "+d.recommendation,"  Evidence needed: "+d.needs);
  out.push("## Required design output",...p.handoff.map(x=>"- "+x),"## Acceptance IDs",p.checks.join(" / "),
    "Read exact acceptance criteria in "+manifest.deliveryPath+"; no fixture/old PASS can substitute.",
    "## Evidence locators");
  let remaining=budget, omitted=0;
  for(const ref of p.sources) {
    const s=getSlice(ref);
    if(!s){out.push("- [navigation only] "+ref.path+" — "+ref.why);continue;}
    out.push("- ["+ref.kind+"] "+ref.path+":"+s.start+"–"+s.end+" SHA256 "+s.digest+" — "+ref.why);
    if(include) {
      const block="\n```text\n"+s.text+"\n```\n";
      if(block.length<=remaining){out.push(block);remaining-=block.length;}else{out.push("  [source omitted: character budget; read locator directly]");omitted++;}
    }
  }
  out.push("## Stop / handoff","Design only: identify contract changes, exact files, acceptance tests, unresolved policy decisions. No code until authorized scope; no legacy migration; do not freeze HOLD values.",
    "Source excerpts: "+(include?(budget-remaining)+" / "+budget+" characters; "+omitted+" omitted":"not printed; use --source")+". Character budget is not a measured token count.");
  console.log(out.join("\n"));
}
try {
  if(args.length===0||args[0]==="--list"){if(args.length>1)throw Error("Unexpected option");for(const p of manifest.packs)console.log(p.id+" "+p.title+" | "+p.work.join(",")+" | "+p.milestone);}
  else if(args[0]==="--check"){if(args.length!==1)throw Error("Unexpected option");checkAll();}
  else {
    const p=manifest.packs.find(x=>x.id===args[0]);if(!p)throw Error("Unknown DIP; use --list");
    let budget=24000, include=false;
    for(let i=1;i<args.length;i++){if(args[i]==="--source")include=true;else if(args[i]==="--max-source-chars"){budget=Number(args[++i]);if(!Number.isSafeInteger(budget)||budget<0||budget>80000)throw Error("Budget must be 0..80000");}else throw Error("Unknown option "+args[i]);}
    render(p,budget,include);
  }
} catch(e){console.error(e.message);process.exitCode=1;}
