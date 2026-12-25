#!/usr/bin/env node
// HEAD metadata/Git-tree audit only; no image bytes or inferred adoption.
import {execFileSync} from "node:child_process";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../../..");
const git=(...a)=>execFileSync("git",a,{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024});
const path="squad/art-concepts/br-character/manifest.json",head=git("rev-parse","HEAD").trim();
const manifest=JSON.parse(git("show",head+":"+path));
const archive=JSON.parse(git("show",head+":squad/art-concepts/IMAGE-ARCHIVE.json"));
const archived=new Map(archive.records.map(a=>[a.formerGitPath,a]));
const tree=new Map(git("ls-tree","-r","-l","-z",head,"squad").split("\0").filter(Boolean).map(row=>{
  const tab=row.indexOf("\t"),[mode,type,sha,size]=row.slice(0,tab).trim().split(/\s+/);
  return [row.slice(tab+1),{mode,type,sha,size:Number(size)}];
}));
const args=process.argv.slice(2);
function counts(items,key){const m=new Map();for(const item of items){const k=String(item[key]??"MISSING_FIELD");m.set(k,(m.get(k)??0)+1);}return Object.fromEntries(m);}
try{
  if(args.length&&!(args.length===2&&["--character","--scene"].includes(args[0])))throw Error("Use --character penguin or --scene br_mungchi_bond_01");
  const allAssets=manifest.assets,allScenes=manifest.bondScenes;
  if(!Array.isArray(allAssets)||!Array.isArray(allScenes)||!Array.isArray(manifest.characters))throw Error("Manifest schema changed; art owner must review");
  const scenes=allScenes.filter(s=>!args.length||(args[0]==="--character"?s.character===args[1]:s.sceneID===args[1]));
  const selectedPaths=new Set(scenes.flatMap(s=>s.assetPaths??[]));
  const assets=allAssets.filter(a=>!args.length||(args[0]==="--character"?a.character===args[1]:selectedPaths.has(a.path)||a.sceneIds?.includes(args[1])));
  const chars=manifest.characters.filter(c=>!args.length||(args[0]==="--character"?c.id===args[1]:scenes.some(s=>s.character===c.id)));
  if(args.length&&!assets.length&&!scenes.length&&!chars.length)throw Error("No matched manifest rows");
  const archivedAssets=[];
  const issues=[],add=(kind,id,detail)=>issues.push({kind,id,detail});
  for(const a of assets){
    const t=tree.get(a.path),decl=a.source?.gitBlobSha;
    if(!t||t.type!=="blob"){
      const saved=archived.get(a.path);
      if(saved && a.userAdoption==="not_a_current_selection" && ["BACKUP","REFERENCE","SUPERSEDED"].includes(a.status) && !selectedPaths.has(a.path) && saved.gitBlobSha===decl && saved.bytes===a.byteSize && /^[a-f0-9]{64}$/.test(saved.backup?.sha256??"") && saved.backup?.fileId) archivedAssets.push(a.path);
      else add("path-missing",a.path,"not in committed tree (or invalid archive record)");
    }
    else{
      if(!decl)add("blob-unknown",a.path,"no source.gitBlobSha");
      else if(t.sha!==decl)add("blob-mismatch",a.path,"manifest "+decl+" != HEAD "+t.sha);
      if(typeof a.byteSize!=="number")add("size-unknown",a.path,"no numeric byteSize");
      else if(t.size!==a.byteSize)add("size-mismatch",a.path,"manifest "+a.byteSize+" != HEAD "+t.size);
    }
    if(!Array.isArray(a.dimensions)||a.dimensions.length!==2||!a.dimensions.every(x=>Number.isSafeInteger(x)&&x>0))add("dimension-metadata-missing",a.path,"art owner to supply dimensions");
    if(a.pixelMetadataVerified!==true)add("pixel-review-unconfirmed",a.path,"manifest flag only; no decode performed");
  }
  const known=new Set(allAssets.map(a=>a.path));
  for(const s of scenes){
    const t=tree.get(s.sourceCastPath);
    if(!t||!s.sourceCastBlobSha||t.sha!==s.sourceCastBlobSha)add("scene-source-changed",s.sceneID,"cast blob differs/missing; owner review, not proof of visual error");
    for(const p of s.assetPaths??[])if(!known.has(p)||!tree.has(p))add("scene-path-unresolved",s.sceneID,p);
  }
  for(const c of chars)if(!tree.has(c.castPath)||tree.get(c.castPath).sha!==c.castBlobSha)add("character-source-changed",c.id,c.castPath);
  const report={head,manifestPath:path,scope:args.length?args.join(" "):"all metadata",assets:assets.length,bondScenes:scenes.length,characters:chars.length,
    archivedAssets,assetStatus:counts(assets,"status"),assetAdoption:counts(assets,"userAdoption"),sceneStatus:counts(scenes,"status"),sceneAdoption:counts(scenes,"userAdoption"),
    duplicateAssetPaths:allAssets.length-known.size,issueCounts:counts(issues,"kind"),issueExamples:issues.slice(0,12),omittedIssues:Math.max(0,issues.length-12),
    status:"METADATA_AUDIT_ONLY",limitation:"HEAD committed tree compared with committed manifest. No pixel inspection, byte hash recalculation, inferred adoption, or runtime readiness. Source changed means re-review. Nonzero issues are reported, not a release gate."};
  console.log(JSON.stringify(report,null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
