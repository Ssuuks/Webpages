#!/usr/bin/env node
// Select bounded records from known text data; never read images or execute legacy code.
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
const here=dirname(fileURLToPath(import.meta.url)), root=resolve(here,"../../..");
const registry=JSON.parse(readFileSync(resolve(here,"BR-C-DESIGN-INPUTS.json"),"utf8"));
const args=process.argv.slice(2), git=(...a)=>execFileSync("git",a,{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024});
const digest=s=>createHash("sha256").update(s).digest("hex");
function own(o,k){return o!==null&&typeof o==="object"&&Object.hasOwn(o,k)}
function at(value,path){
  if(path===""||path==="/")return value;
  if(!path.startsWith("/"))throw Error("--at requires /JSON/pointer");
  for(const k of path.slice(1).split("/").map(x=>x.replace(/~1/g,"/").replace(/~0/g,"~"))){
    if(!own(value,k))throw Error("Missing key "+k);
    value=value[k];
  }return value;
}
function shape(v){return Array.isArray(v)?{type:"array",length:v.length,firstKeys:v.length&&typeof v[0]==="object"&&v[0]!==null?Object.keys(v[0]):[]}:
v&&typeof v==="object"?{type:"object",count:Object.keys(v).length,keys:Object.keys(v).slice(0,60),keysOmitted:Math.max(0,Object.keys(v).length-60)}:{type:typeof v,value:short(v)}}
function short(v,depth=0){
  if(typeof v==="string")return v.length>240?v.slice(0,240)+" [truncated "+v.length+" chars]":v;
  if(v===null||typeof v!=="object")return v;
  if(depth>=4)return shape(v);
  if(Array.isArray(v))return v.length>20?{items:v.slice(0,20).map(x=>short(x,depth+1)),omitted:v.length-20}:v.map(x=>short(x,depth+1));
  const keys=Object.keys(v);const out=Object.fromEntries(keys.slice(0,24).map(k=>[k,short(v[k],depth+1)]));
  if(keys.length>24)out._omittedKeys=keys.length-24;
  return out;
}
function load(d,batch){
  const path=d.path.includes("{batch}")?d.path.replace("{batch}",batch||""):d.path;
  if(d.path.includes("{batch}")&&!/^[A-Z][0-9]{2}$/.test(batch||""))throw Error("--batch A55 or B02 required");
  if(batch&&!d.path.includes("{batch}"))throw Error("--batch only for remaster-batch");
  if(!/\.(json|js)$/.test(path))throw Error("Only registered text datasets");
  const raw=d.mode==="legacy"?git("show",registry.legacyPin+":"+path):readFileSync(resolve(root,path),"utf8");
  let value;
  if(d.kind==="json")value=JSON.parse(raw);
  else if(d.kind==="table"){
    // Generated data-only files use unquoted identifier or integer keys. No eval/import.
    const header=new RegExp("^\\s*/\\*[\\s\\S]*?\\*/\\s*export const "+d.symbol+"\\s*=\\s*");
    if(!header.test(raw))throw Error("Unexpected generated table header "+path);
    const body=raw.replace(header,"").trim().replace(/;$/,"");
    const normalized=body.replace(/("(?:[^"\\\\]|\\\\.)*")|([{,]\\s*)([A-Za-z_$][\\w$]*|[0-9]+)(\\s*:)/g,(_all,q,p,k,c)=>q??p+JSON.stringify(k)+c).replace(/("(?:[^"\\\\]|\\\\.)*")|,\\s*([}\\]])/g,(_all,q,c)=>q??c);
    value=JSON.parse(normalized);
  }else throw Error("Unknown dataset type");
  return {path,raw,value};
}
function emit(v){const s=JSON.stringify(v,null,2);if(s.length>16000)throw Error("Output >16000 chars; narrow --at/--match/--limit");console.log(s)}
function symbol(path,name){
  if(!/^squad\/(assets\/(?!pix\/)[A-Za-z0-9_-]+\.js|tests\/[A-Za-z0-9_-]+\.mjs|tools\/[A-Za-z0-9_-]+\.mjs)$/.test(path))throw Error("Use registered text code paths, not pixel/atlas data");
  const raw=git("show",registry.legacyPin+":"+path);
  const declarations=raw.split("\n").flatMap((line,i)=>{
    const m=line.match(/^(?:export )?(?:async )?(?:function\*?\s+|class\s+|const\s+|let\s+)([A-Za-z_$][\w$]*)\b/);
    return m?[{name:m[1],line:i+1,declaration:line.slice(0,150)}]:[];
  });
  const rows=name?declarations.filter(x=>x.name===name):declarations.slice(0,60);
  if(name&&!rows.length)throw Error("Symbol not found; inspect exact source locator");
  emit({pin:registry.legacyPin,path,sourceDigest:digest(raw),count:declarations.length,matches:rows,note:"Declaration locator only, not complete AST or dependencies. No body/pixel dump."});
}
try{
  if(args[0]==="symbol"){if(args.length<2||args.length>3)throw Error("symbol PATH [NAME]");symbol(args[1],args[2]);}
  else if(!args.length||args[0]==="--list"){
    for(const d of registry.dataSources)console.log(d.id+" | "+d.mode+" | "+d.path+" | "+d.note);
  }else{
    const d=registry.dataSources.find(x=>x.id===args[0]);if(!d)throw Error("Unknown dataset; --list");
    let path,match,batch,limit=5,keys=false;
    for(let i=1;i<args.length;i++){
      const flag=args[i];
      if(flag==="--keys"){keys=true;continue;}
      if(i+1>=args.length)throw Error("Missing value "+flag);
      const value=args[++i];
      if(flag==="--at")path=value;
      else if(flag==="--match")match=value;
      else if(flag==="--batch")batch=value;
      else if(flag==="--limit"){limit=Number(value);if(!Number.isInteger(limit)||limit<1||limit>20)throw Error("--limit 1..20");}
      else throw Error("Unknown option "+flag);
    }
    const {raw,path:source,value}=load(d,batch);
    const pointer=path??(keys?"/":d.defaultAt),selected=at(value,pointer);
    const info={dataset:d.id,path:source,ref:d.mode==="legacy"?registry.legacyPin:git("rev-parse","HEAD").trim(),sha256Text:digest(raw),pointer,note:d.note,sourceStatus:value?.status??null,runtimeAdoption:value?.runtimeAdoption??null,productApplied:value?.productApplied??null};
    if(keys){if(match)throw Error("--keys cannot combine --match");emit({...info,shape:shape(selected)});}
    else if(Array.isArray(selected)){
      let rows=selected;
      if(match){
        const i=match.indexOf("=");if(i<1)throw Error("--match field=value");
        const k=match.slice(0,i),expected=match.slice(i+1);
        rows=rows.filter(row=>own(row,k)&&(Array.isArray(row[k])?row[k].some(x=>String(x)===expected):String(row[k])===expected));
      }
      const project=row=>d.fields&&row&&typeof row==="object"&&!Array.isArray(row)?Object.fromEntries(d.fields.filter(k=>own(row,k)).map(k=>[k,short(row[k])])):short(row);
      emit({...info,total:rows.length,returned:Math.min(limit,rows.length),omitted:Math.max(0,rows.length-limit),rows:rows.slice(0,limit).map(project)});
    }else{
      if(match)throw Error("--match needs array");
      // Large dictionary selection lists keys first, never silently dumps entire table.
      if(selected&&typeof selected==="object"&&Object.keys(selected).length>24)emit({...info,shape:shape(selected),note:info.note+"; narrow --at to exact key"});
      else emit({...info,value:short(selected)});
    }
  }
}catch(e){console.error(e.message);process.exitCode=1;}
