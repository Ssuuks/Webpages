import {productImage} from './product-image-art.generated.js';
// Full-body pose variants are optional. Explicit CG, motion and authored art stay intact.
import {VN_POSE_ART,VN_UPPER_ART,VN_DIALOGUE_BASE_ART,VN_FULLBODY_ART,VN_BOSS_FORM_ART,VN_HUMAN_ART} from './vn-pose-registry.js';
import {JOIN_ART} from './join-art.js';
export const VN_STANDALONE_CG_ART=Object.freeze({
  'moru-p01-rescue':productImage('product.art-concepts.br-character.moru-sol.p01-rescue-cg-v01'),
});
export const VN_STILLS=Object.freeze({
  ...Object.fromEntries(Object.entries(JOIN_ART).map(([id,a])=>[id,a.still])),
  ...VN_FULLBODY_ART,
  ...Object.fromEntries(Object.entries(VN_BOSS_FORM_ART).map(([id,forms])=>[id,forms.general])),
  click:productImage('product.art-concepts.br-character.click.click-fullbody-v15-transparent'),
  eutteum:productImage('product.art-concepts.br-character.eutteum.eutteum-fullbody-v07-transparent'),
});
/** 인물 자세 이름을 실제 그림 주소로 바꾼다(없으면 null). */
export function resolvePoseArt(key){
  if(typeof key!=='string')return null;
  const upper=/^upper:([A-Za-z0-9]+):(base|happy|sad|serious|signature)$/.exec(key);
  if(upper)return VN_UPPER_ART[upper[1]]?.[upper[2]]??null;
  const pose=/^pose:([A-Za-z0-9]+):(happy|sad|serious|signature)$/.exec(key);
  if(pose)return VN_POSE_ART[pose[1]]?.[pose[2]]??null;
  const form=/^fullbody\.([A-Za-z0-9]+)\.vn\.(general|king)$/.exec(key);
  if(form)return VN_BOSS_FORM_ART[form[1]]?.[form[2]]??null;
  // A rescued boss seen as a person; not a boss form, so two people can share the stage.
  const human=/^fullbody\.([A-Za-z0-9]+)\.vn\.human$/.exec(key);
  if(human)return VN_HUMAN_ART[human[1]]??null;
  const base=/^fullbody\.([A-Za-z0-9]+)\.vn\.(?:base|normal)$/.exec(key);
  if(base)return VN_DIALOGUE_BASE_ART[base[1]]??VN_FULLBODY_ART[base[1]]??VN_STILLS[base[1]]??null;
  const full=/^fullbody\.([A-Za-z0-9]+)\.vn\.(?:pose\.)?(happy|sad|serious|signature)$/.exec(key);
  if(full)return VN_POSE_ART[full[1]]?.[full[2]]??VN_DIALOGUE_BASE_ART[full[1]]??VN_STILLS[full[1]]??null;
  const actor=key.startsWith('clean:')?key.slice(6):key;
  return VN_DIALOGUE_BASE_ART[actor]??VN_STILLS[actor]??null;
}
const keys=new Set(['happy','sad','serious','signature']);
/** 장면 인물에게 대사 표정에 맞는 자세 그림을 붙인다. */
export function poseVisual(visual,frame,registry=VN_POSE_ART){
  if(!visual?.actors || visual.cg)return visual;
  const posed={...visual,actors:visual.actors.map(actor=>{
    if(actor.motion)return actor;
    const key=actor.art??'';
    const match=/^fullbody\.([A-Za-z0-9]+)\.vn\.(?:pose\.)?(normal|happy|sad|serious|signature)$/.exec(key)
      ?? (actor.who==='fox' ? /^pose:(fox):(happy|sad|serious|signature)$/.exec(key) : null);
    if(match && match[1]!==actor.who)return actor;
    if(!match && actor.art!=='clean:'+actor.who && actor.art!==actor.who)return actor;
    const expression=match?.[2] ?? actor.expression ?? (actor.who===frame?.who ? frame.expression : undefined);
    if(!keys.has(expression)||!registry[actor.who]?.[expression])return actor;
    return {...actor,art:'pose:'+actor.who+':'+expression,fallbackArt:actor.fallbackArt??(match?'clean:'+actor.who:actor.art)};
  })};
  // Only authored solo upper shots use the independently generated static art.
  // Preserve full/thigh shots, explicit CG or motion, and noncanonical actor art.
  if(frame?.framing!=='upper'||posed.actors.length!==1)return posed;
  const a=posed.actors[0], who=a.who, set=VN_UPPER_ART[who];
  if(a.motion||!set)return posed;
  const art=a.art??'';
  const pose=/^pose:([A-Za-z0-9]+):(happy|sad|serious|signature)$/.exec(art);
  const full=/^fullbody\.([A-Za-z0-9]+)\.vn\.(?:pose\.)?(base|normal|happy|sad|serious|signature)$/.exec(art);
  const tagged=pose??full;
  if(tagged&&tagged[1]!==who)return posed;
  if(!tagged&&art!=='clean:'+who&&art!==who)return posed;
  const exp=tagged?.[2]??'base';
  const mood=exp==='normal'?'base':exp;
  if(!set[mood])return posed;
  return {...posed,actors:[{...a,art:'upper:'+who+':'+mood,fallbackArt:art}]};
}
