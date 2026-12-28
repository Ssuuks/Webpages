import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const actors=resolve(root,'art-concepts/br-character');
const delivery=JSON.parse(readFileSync(resolve(root,'art-concepts/ART-DELIVERY.json'),'utf8'));
const assets=new Map(delivery.assets.map(x=>[x.assetId,x]));
const bindings=new Map(delivery.bindings.map(x=>[x.assetKey,x]));
const demands=new Set(delivery.demands.map(x=>x.demandId));
const out={}, dialogueBases={}, upper={};
for(const folder of readdirSync(actors,{withFileTypes:true})){
  if(!folder.isDirectory())continue;
  const file=resolve(actors,folder.name,'vn-pose-manifest.json');
  let m;try{m=JSON.parse(readFileSync(file,'utf8'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
  if(out[m.actorId])throw Error('Duplicate actor '+m.actorId);
  out[m.actorId]={};
  const normalized=m.normal?.vnDerived;
  if(normalized){
    const asset=assets.get(bindings.get(normalized.assetKey)?.assetId);
    const src=readFileSync(resolve(root,normalized.sourcePath.replace(/^squad\//,'')));
    const bytes=readFileSync(resolve(root,normalized.path.replace(/^squad\//,'')));
    if(createHash('sha256').update(src).digest('hex')!==normalized.sourceSha256||
       createHash('sha256').update(bytes).digest('hex')!==normalized.sha256||
       bytes.length!==normalized.bytes||asset?.file.bytes!==normalized.bytes||
       asset?.semantic?.variant!=='vn-base'||asset.review?.artReview!=='PASS'||asset.review?.adoption!=='APPROVED')
      throw Error('Invalid normalized VN base '+m.actorId);
    dialogueBases[m.actorId]=deliveredPath(normalized.assetKey,normalized.path,m.actorId,normalized.sha256);
  }
  if(m.upperSlots){
    if(Object.keys(m.upperSlots).sort().join(',')!=='base,happy,sad,serious,signature')
      throw Error('Incomplete VN upper set '+m.actorId);
    upper[m.actorId]={};
    for(const [expression,slot] of Object.entries(m.upperSlots)){
      const binding=bindings.get(slot.assetKey), asset=assets.get(binding?.assetId);
      const bytes=readFileSync(resolve(root,slot.path.replace(/^squad\//,'')));
      const source=readFileSync(resolve(root,slot.sourcePath.replace(/^squad\//,'')));
      if(asset?.semantic?.variant!=='vn-upper'||asset.semantic.expression!==expression||
         asset.review?.artReview!=='PASS'||asset.review?.adoption!=='APPROVED'||
         bytes.length!==slot.bytes||bytes.length!==asset.file.bytes||
         createHash('sha256').update(bytes).digest('hex')!==slot.sha256||
         createHash('sha256').update(source).digest('hex')!==slot.sourceSha256)
        throw Error('Invalid VN upper source '+slot.assetKey);
      upper[m.actorId][expression]=deliveredPath(slot.assetKey,slot.path,m.actorId,slot.sha256);
    }
  }
  for(const [expression,slot] of Object.entries(m.slots)){
    if(!['happy','sad','serious','signature'].includes(expression))throw Error('Invalid expression '+expression);
    const binding=bindings.get(slot.assetKey), asset=assets.get(binding?.assetId);
    if(!binding || binding.status!=='APPROVED_ASSET' || !demands.has(binding.demandId) ||
       !asset || asset.file.path!==slot.path || asset.semantic.actorId!==m.actorId ||
       asset.semantic.expression!==expression || asset.semantic.variant!=='vn-pose' ||
       asset.review.artReview!=='PASS' || asset.review.adoption!=='APPROVED')
      throw Error('Invalid delivery '+slot.assetKey);
    const bytes=readFileSync(resolve(root,slot.path.replace(/^squad\//,'')));
    const hash=createHash('sha256').update(bytes).digest('hex');
    if(hash!==slot.sha256 || hash!==asset.file.sha256 || bytes.length!==asset.file.bytes)
      throw Error('Hash or size mismatch '+slot.path);
    out[m.actorId][expression]='./'+slot.path.replace(/^squad\//,'');
  }
}
const npc=JSON.parse(readFileSync(resolve(root,'art-concepts/br-character/ap-npc-manifest.json'),'utf8'));
const bosses=JSON.parse(readFileSync(resolve(root,'art-concepts/br-character/ap-boss-vn-manifest.json'),'utf8'));
const fullbody={};
const forms={};
function deliveredPath(assetKey,path,expectedActor,expectedHash){
  const binding=bindings.get(assetKey),asset=assets.get(binding?.assetId);
  const actor=asset?.semantic?.actorId??asset?.semantic?.subjectId;
  if(!demands.has(binding?.demandId)||binding?.status!=='APPROVED_ASSET'||
     !asset||asset.file.path!==path||asset.file.sha256!==expectedHash||actor!==expectedActor)
    throw Error('Invalid full-body delivery '+assetKey);
  return './'+path.replace(/^squad\//,'');
}
for(const item of npc.assets){
  if(item.characterId==='cmd')continue; // Commander artwork is never in the VN runtime registry.
  const key='fullbody.'+item.characterId+'.vn.base';
  if(fullbody[item.characterId])throw Error('Duplicate full-body actor '+item.characterId);
  fullbody[item.characterId]=deliveredPath(key,item.path,item.characterId,item.sha256);
}
const bossAssets=new Map(bosses.assets.map(item=>[item.artKey,item]));
for(const item of bosses.mapping){
  if(!['general','king'].includes(item.form)||!item.actorId||forms[item.actorId]?.[item.form])throw Error('Invalid boss form mapping '+item.artKey);
  const asset=bossAssets.get(item.artKey);
  if(!asset||asset.path!==item.path)throw Error('Missing boss manifest asset '+item.artKey);
  forms[item.actorId]??={};
  forms[item.actorId][item.form]=deliveredPath(item.artKey,item.path,item.actorId,asset.sha256);
}
if(bosses.mapping.length!==12||Object.keys(forms).length!==6||
   Object.values(forms).some(x=>!x.general||!x.king))
  throw Error('Boss form portrait manifest must contain six general/king pairs');
// Rescued bosses as people. Their design boards stay private; only an approved delivery is listed.
const humans={};
for(const binding of delivery.bindings){
  const id=/^fullbody\.([A-Za-z0-9]+)\.vn\.human$/.exec(binding.assetKey)?.[1], asset=assets.get(binding.assetId);
  if(!id||binding.status!=='APPROVED_ASSET')continue;
  const file=readFileSync(resolve(root,asset.file.path.replace(/^squad\//,'')));
  humans[id]=deliveredPath(binding.assetKey,asset.file.path,id,createHash('sha256').update(file).digest('hex'));
}
// 표정 그림이 없는 인물(콩이)은 기본 전신만 남긴다.
for(const [id,slots] of Object.entries(out))if(!Object.keys(slots).length)delete out[id];
const target=resolve(root,'assets/vn-pose-registry.js');
writeFileSync(target,'// Generated by art-concepts/vn-pose/build.mjs.\nexport const VN_POSE_ART = '+JSON.stringify(out,null,2)+';\nexport const VN_UPPER_ART = '+JSON.stringify(upper,null,2)+';\nexport const VN_DIALOGUE_BASE_ART = '+JSON.stringify(dialogueBases,null,2)+';\nexport const VN_FULLBODY_ART = '+JSON.stringify(fullbody,null,2)+';\nexport const VN_BOSS_FORM_ART = '+JSON.stringify(forms,null,2)+';\nexport const VN_HUMAN_ART = '+JSON.stringify(humans,null,2)+';\n');
