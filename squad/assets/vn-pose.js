// Full-body pose variants are optional. Explicit CG, motion and authored art stay intact.
import {VN_POSE_ART} from './vn-pose-registry.js';
import {JOIN_ART} from './join-art.js';
export const VN_STILLS=Object.freeze({
  ...Object.fromEntries(Object.entries(JOIN_ART).map(([id,a])=>[id,a.still])),
  click:'./art-concepts/br-character/click/click-fullbody-v15-transparent.png',
  eutteum:'./art-concepts/br-character/eutteum/eutteum-fullbody-v07-transparent.png',
});
export function resolvePoseArt(key){
  if(typeof key!=='string')return null;
  const pose=/^pose:([a-z]+):(happy|sad|serious|signature)$/.exec(key);
  if(pose)return VN_POSE_ART[pose[1]]?.[pose[2]]??null;
  const full=/^fullbody\.([a-z]+)\.vn\.(?:pose\.)?(normal|happy|sad|serious|signature)$/.exec(key);
  if(full)return full[2]==='normal'?VN_STILLS[full[1]]??null:VN_POSE_ART[full[1]]?.[full[2]]??VN_STILLS[full[1]]??null;
  return VN_STILLS[key.startsWith('clean:')?key.slice(6):key]??null;
}
const keys=new Set(['happy','sad','serious','signature']);
export function poseVisual(visual,frame,registry=VN_POSE_ART){
  if(!visual?.actors || visual.cg)return visual;
  return {...visual,actors:visual.actors.map(actor=>{
    if(actor.motion)return actor;
    const match=/^fullbody\.([a-z]+)\.vn\.(?:pose\.)?(normal|happy|sad|serious|signature)$/.exec(actor.art??'');
    if(match && match[1]!==actor.who)return actor;
    if(!match && actor.art!=='clean:'+actor.who && actor.art!==actor.who)return actor;
    const expression=match?.[2] ?? actor.expression ?? (actor.who===frame?.who ? frame.expression : undefined);
    if(!keys.has(expression)||!registry[actor.who]?.[expression])return actor;
    return {...actor,art:'pose:'+actor.who+':'+expression,fallbackArt:actor.fallbackArt??(match?'clean:'+actor.who:actor.art)};
  })};
}
