// Fill a reserved VN picture place with one command.
//   status               what is still missing
//   check <no>           inspect the picture file only
//   add <no> --approved  register an approved picture and rebuild (the user must have approved it)
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SLOTS,readySlots,slotAssetKey,slotPath} from './lib/vn-art-slots.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)), repo=resolve(root,'..');
const LEDGER=resolve(root,'art-concepts/ART-DELIVERY.json'), SW=resolve(root,'sw.js');
const PLACES='squad/work/base-remaster/vn-art-slots.json';
const fail=message=>{console.error('멈춤: '+message);process.exit(1);};

export function imageInfo(b){
  if(b.length>30&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
    const kind=b.toString('ascii',12,16);
    if(kind==='VP8 ')return {type:'webp',width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff,alpha:false};
    if(kind==='VP8L'){const n=b.readUInt32LE(21);return {type:'webp',width:(n&0x3fff)+1,height:((n>>>14)&0x3fff)+1,alpha:!!(n>>>28&1)};}
    if(kind==='VP8X')return {type:'webp',width:b.readUIntLE(24,3)+1,height:b.readUIntLE(27,3)+1,alpha:!!(b[20]&16),animated:!!(b[20]&2)};
  }
  if(b.length>26&&b.readUInt32BE(0)===0x89504e47)return {type:'png',width:b.readUInt32BE(16),height:b.readUInt32BE(20),alpha:b[25]===6};
  return {type:'unknown'};
}
export function problems(slot,bytes){
  const i=imageInfo(bytes), out=[];
  if(slot.kind==='human'){
    if(i.type!=='png'||!i.alpha)out.push('투명 배경이 있는 RGBA PNG가 아니에요');
    if(i.width!==1024||i.height!==1536)out.push(`크기가 1024×1536이 아니라 ${i.width}×${i.height}예요`);
    return out;
  }
  if(i.type!=='webp')return ['WebP 파일이 아니에요'];
  if(i.animated)out.push('움직이는 WebP예요. 정지 그림이어야 해요');
  const cg=slot.kind==='cg', want=cg?9/16:16/9, long=Math.max(i.width,i.height);
  if(Math.abs(i.width/i.height/want-1)>.01)out.push(`비율이 ${cg?'9:16':'16:9'}이 아니에요 (${i.width}×${i.height})`);
  if(long<1280||long>1700)out.push(`긴 변이 1280~1700 사이가 아니에요 (${long})`);
  if(bytes.length>700*1024)out.push(`파일이 700KB보다 커요 (${Math.round(bytes.length/1024)}KB). WebP 품질을 낮춰 주세요`);
  return out;
}
const run=(...args)=>execFileSync(args[0],args.slice(1),{cwd:repo,stdio:['ignore','ignore','inherit']});
const node=(...args)=>run(process.execPath,...args);

function register(slot,bytes){
  const path='squad/'+slotPath(slot), info=imageInfo(bytes), sha=createHash('sha256').update(bytes).digest('hex');
  const blob=execFileSync('git',['hash-object',path],{cwd:repo,encoding:'utf8'}).trim();
  const commit=execFileSync('git',['log','-1','--format=%H','--',PLACES],{cwd:repo,encoding:'utf8'}).trim()||
    execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim();
  const d=JSON.parse(readFileSync(LEDGER,'utf8')), key=slotAssetKey(slot), demandId=slot.demand??'demand.'+key;
  const approval='https://github.com/Ssuuks/Webpages/pull/640', scenes=slot.place.map(p=>'scene:'+p.scene);
  const kind=slot.kind==='human'?'fullbody':slot.kind, owner=slot.kind==='background'?'narrative':slot.kind==='cg'?'A2':'A1';
  const old=d.bindings.find(b=>b.assetKey===key);
  if(old){ // replacing a picture in the same slot: drop the previous file record
    d.assets=d.assets.filter(a=>a.assetId!==old.assetId);
    d.runtimeImages=d.runtimeImages.filter(r=>r.source!=='delivery:'+old.assetId);
    d.bindings=d.bindings.filter(b=>b!==old);
  }
  let demand=d.demands.find(x=>x.demandId===demandId);
  if(!demand)d.demands.push(demand={demandId,assetKey:key,scope:'V3',priority:slot.need==='필수'?'P1':'P2',required:false,kind,
    subjectId:slot.who??slot.key,refs:[...scenes,'source:'+PLACES],owner:owner==='narrative'?'A3':owner,status:'READY',notes:slot.title+'. 장면 연결은 vn-art-slots.json을 따른다.'});
  else if(demand.status!=='READY'){demand.status='READY';demand.notes+=' 사용자 시안 승인 뒤 자리 '+slot.no+'번에 등록.';}
  const stem=slot.kind==='human'?'fullbody.'+slot.who+'.vn.human':'ap-vn.'+(slot.kind==='cg'?'cg.':'bg.')+slot.key;
  const assetId=stem+'.'+sha.slice(0,12), source={path:PLACES,recordId:'slot '+slot.no,commit};
  d.assets.push({assetId,category:kind,owner,sourceRef:source,
    file:{path,mime:'image/'+info.type,bytes:bytes.length,sha256:sha,gitBlobSha:blob,width:info.width,height:info.height},
    semantic:slot.kind==='human'?{subjectId:slot.who,actorId:slot.who,variant:'vn-human',expression:'base',outfit:'default'}:
      {subjectId:slot.kind==='background'?slot.key:slot.regionId,...(slot.regionId?{regionId:slot.regionId}:{}),
       ...(slot.kind==='cg'?{sceneId:slot.place[0].scene,variant:slot.key}:{})},
    render:slot.kind==='human'?{fit:'contain',cropRect:[0,0,info.width,info.height],anchor:[.5,1],filter:'linear',alpha:'transparent'}:
      {fit:slot.kind==='cg'?'contain':'cover',focalPoint:[.5,.5],alpha:'opaque',...(slot.kind==='cg'?{layer:'story-cg'}:{})},
    review:{artReview:'PASS',adoption:'APPROVED',evidenceRefs:[approval],reviewedSourceRefs:[source],approvalRef:approval}});
  d.bindings.push({demandId,assetKey:key,status:'APPROVED_ASSET',visibilityRef:scenes[0],assetId,approvalRef:approval});
  d.runtimeImages.push({id:'product.'+slotPath(slot).toLowerCase().replace(/\.[^.]+$/,'').replaceAll('/','.'),source:'delivery:'+assetId});
  writeFileSync(LEDGER,JSON.stringify(d,null,2)+'\n');
  const entry="'./"+slotPath(slot)+"'", sw=readFileSync(SW,'utf8');
  if(!sw.includes(entry)){
    const after=slot.kind==='human'?"  './art-concepts/br-character/urak/urak-fullbody-king-v01-transparent.png',\n":"  './assets/town/story-p06-reopened.webp',\n";
    if(sw.split(after).length!==2)fail('sw.js에서 이미지 목록 자리를 찾지 못했어요');
    writeFileSync(SW,sw.replace(after,after+'  '+entry+',\n'));
  }
}

function main([command='status',number,...flags]){
  if(command==='status'){
    const ready=readySlots();
    for(const s of SLOTS)console.log(`${String(s.no).padStart(2)}  ${ready.includes(s)?'연결됨':existsSync(resolve(root,slotPath(s)))?'파일만 있음':'비어 있음'}  ${s.need}  ${s.title}  →  squad/${slotPath(s)}`);
    return;
  }
  const slot=SLOTS.find(s=>String(s.no)===number);
  if(!['check','add'].includes(command)||!slot)fail('사용법: status | check <번호> | add <번호> --approved');
  const file=resolve(root,slotPath(slot));
  if(!existsSync(file))fail('그림 파일이 없어요. 이 경로에 넣어 주세요: squad/'+slotPath(slot));
  const bytes=readFileSync(file), bad=problems(slot,bytes);
  if(bad.length)fail(slot.title+'\n- '+bad.join('\n- '));
  console.log('그림 확인 통과: '+slot.title);
  if(command==='check')return;
  if(!flags.includes('--approved'))fail('사용자가 시안을 승인한 뒤 --approved를 붙여 다시 실행해 주세요');
  if(slot.requires&&!readySlots().some(s=>s.no===slot.requires))fail(slot.requires+'번 그림을 먼저 등록해야 해요');
  register(slot,bytes);
  run('git','add','--','squad/'+slotPath(slot));
  node('squad/art-concepts/vn-pose/build.mjs');
  node('squad/tools/build-product-image-wiki.mjs');
  node('--experimental-default-type=module','squad/tools/build-narrative.mjs');
  node('squad/tools/build-c02-vn.mjs');
  console.log(`연결 완료: ${slot.no}번 ${slot.title}\n나오는 장면: ${slot.place.map(p=>p.scene).join(', ')}`);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))main(process.argv.slice(2));
