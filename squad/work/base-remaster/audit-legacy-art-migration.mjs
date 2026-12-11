// One-time migration metadata audit. No demand creation, selection or image export.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../../../",import.meta.url));
const target=fileURLToPath(new URL("../../art-concepts/ART-LEGACY-MIGRATION.json",import.meta.url));
const q=JSON.parse(readFileSync(target,"utf8"));
if(!/^[a-f0-9]{40}$/.test(q.sourceCommit))throw Error("invalid pinned source");
const fill=process.argv.includes("--fill");
const hash=(alg,b)=>createHash(alg).update(b).digest("hex");
function dimensions(b){
 const s=(i,n)=>b.toString("ascii",i,i+n);
 if(b.length>=24&&b[0]===137&&s(1,3)==="PNG"&&s(12,4)==="IHDR")return [b.readUInt32BE(16),b.readUInt32BE(20)];
 if(b.length>=20&&s(0,4)==="RIFF"&&s(8,4)==="WEBP"){
  for(let i=12;i+8<=b.length;){const t=s(i,4),n=b.readUInt32LE(i+4),o=i+8;if(o+n>b.length)break;
   if(t==="VP8X"&&n>=10)return [1+b.readUIntLE(o+4,3),1+b.readUIntLE(o+7,3)];
   if(t==="VP8L"&&n>=5&&b[o]===47){const v=b.readUInt32LE(o+1);return [1+(v&16383),1+((v>>>14)&16383)]}
   if(t==="VP8 "&&n>=10&&b[o+3]===157&&b[o+4]===1&&b[o+5]===42)return [b.readUInt16LE(o+6)&16383,b.readUInt16LE(o+8)&16383];
   i=o+n+(n%2);
  }
 }
 if(b[0]===255&&b[1]===216){for(let i=2;i+4<b.length;){if(b[i++]!==255)break;while(b[i]===255)i++;const m=b[i++];if(m===217||m===218)break;if(m===1||(m>=208&&m<=215))continue;const n=b.readUInt16BE(i);if(n<2||i+n>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&n>=7)return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)];i+=n}}
 throw Error("unsupported or malformed image header");
}
const errors=[],verified=[];
for(const e of q.files){try{
 const f=e.file;if(!/^squad\/[A-Za-z0-9_./ -]+$/.test(f.path)||f.path.split("/").includes(".."))throw Error("unsafe repo path");
 const b=execFileSync("git",["show",q.sourceCommit+":"+f.path],{cwd:root,maxBuffer:64*1024*1024});
 const blob=hash("sha1",Buffer.concat([Buffer.from("blob "+b.length+"\0"),b]));
 const sha=hash("sha256",b),[w,h]=dimensions(b);
 if(!w||!h||blob!==f.gitBlobSha||b.length!==f.bytes||f.sha256&&f.sha256!==sha||f.width!=null&&f.width!==w||f.height!=null&&f.height!==h)throw Error("source metadata mismatch");
 verified.push({path:f.path,w,h});
 if(fill){Object.assign(f,{sha256:sha,width:w,height:h});e.missing=(e.missing??[]).filter(x=>!["sha256","width/height"].includes(x));e.fileMetadataVerification="pinned Git bytes SHA-256 + image header; not visual decode";}
 }catch(err){errors.push({path:e.file.path,error:String(err.message??err)})}}
console.log(JSON.stringify({verified:verified.length,total:q.files.length,errors},null,2));
if(errors.length){process.exitCode=1;}else if(fill){q.byteVerification=verified;q.summary.recordedSha256=q.files.filter(x=>x.file.sha256).length;q.summary.recordedDimensions=q.files.filter(x=>x.file.width&&x.file.height).length;q.summary.byteVerified=verified.length;writeFileSync(target,JSON.stringify(q,null,2)+"\n")}
