// Full-body pose variants are optional. Explicit CG, motion and authored art stay intact.
import {VN_POSE_ART} from './vn-pose-registry.js';
import {mountVN} from './vn-player.js';
const keys=new Set(['happy','sad','serious','signature']);
export function poseVisual(visual,frame,registry=VN_POSE_ART){
  if(!visual?.actors || visual.cg)return visual;
  return {...visual,actors:visual.actors.map(actor=>{
    if(actor.motion)return actor;
    const match=/^fullbody\.([a-z]+)\.vn\.(normal|happy|sad|serious|signature)$/.exec(actor.art??'');
    if(match && match[1]!==actor.who)return actor;
    if(!match && actor.art!=='clean:'+actor.who && actor.art!==actor.who)return actor;
    const expression=match?.[2] ?? actor.expression ?? (actor.who===frame?.who ? frame.expression : undefined);
    if(!keys.has(expression)||!registry[actor.who]?.[expression])return actor;
    return {...actor,art:'pose:'+actor.who+':'+expression,fallbackArt:actor.fallbackArt??actor.art};
  })};
}
export function mountPoseVN(root,options){
  return mountVN(root,{...options,
    read:()=>{const state=options.read();return state?.frame?{...state,frame:{...state.frame,visual:poseVisual(state.frame.visual,state)}}:state;},
    resolve:key=>{
      const match=/^pose:([a-z]+):(happy|sad|serious|signature)$/.exec(key??'');
      return match ? VN_POSE_ART[match[1]]?.[match[2]]??null : options.resolve(key);
    }
  });
}
