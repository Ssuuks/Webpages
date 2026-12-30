// Reserved places for VN pictures that do not exist yet. A slot changes nothing until its
// picture is an approved delivery, so the shipped scenes keep their current staging meanwhile.
import {readFileSync} from 'node:fs';
const ROOT=new URL('../../',import.meta.url);
const json=path=>JSON.parse(readFileSync(new URL(path,ROOT),'utf8'));
export const SLOTS=json('work/base-remaster/vn-art-slots.json').slots;
export const slotPath=s=>s.kind==='human'?s.path:'assets/town/story-'+s.key+'.webp';
export const slotAssetKey=s=>s.kind==='human'?'fullbody.'+s.who+'.vn.human':s.kind==='background'?'background.vn.'+s.key:
  s.demand?.slice('demand.'.length)??'scene.'+s.key+'.cg.main';
export function readySlots(delivery=json('art-concepts/ART-DELIVERY.json'),slots=SLOTS){
  const assets=new Map(delivery.assets.map(a=>[a.assetId,a]));
  return slots.filter(s=>{
    const b=delivery.bindings.find(b=>b.assetKey===slotAssetKey(s)&&b.status==='APPROVED_ASSET'), a=assets.get(b?.assetId);
    return a?.review.adoption==='APPROVED'&&a.file.path==='squad/'+slotPath(s);
  });
}
const plain=text=>text.replace(/[“”]/g,'').trim();
// Lines are matched by their words, never by index, so inserting a beat cannot move a picture.
export function slotBeats(place,frames){
  const find=line=>{
    const hits=frames.flatMap((f,i)=>plain(f.text)===line?[i]:[]);
    if(hits.length!==1)throw Error('VN art slot line not unique: '+place.scene+' “'+line+'” ('+hits.length+')');
    return hits[0];
  };
  if(place.from)return frames.map((_,i)=>i).slice(find(place.from));
  return place.lines.map(find);
}
function staged(slot,visual){
  if(slot.kind==='background')return {...visual,background:slot.key};
  if(slot.kind==='cg')return {background:visual.background,cg:slot.key};
  return {background:visual.background,actors:[{who:slot.speaker??slot.who,art:slotAssetKey(slot),slot:'center'}]};
}
export function applySlots(sceneId,frames,ready=readySlots()){
  let out=frames;
  for(const slot of SLOTS)for(const place of slot.place.filter(p=>p.scene===sceneId)){
    const beats=new Set(slotBeats(place,frames)); // a broken place fails even before its picture arrives
    if(ready.includes(slot))out=out.map((f,i)=>beats.has(i)?{...f,visual:staged(slot,f.visual)}:f);
  }
  return out;
}
