/* 8-E5 representative screening; fixed candidates from G2. No QUESTS change here. */
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import * as C from '../assets/core.js';
import { QUESTS,questDone } from '../assets/quest.js';
import { makeBot,play } from './benchlib.mjs';
import { questBot } from './questbot.mjs';
import { questMapLevel } from './questmap.mjs';
const k=(key,n)=>({t:'kill',key,n}), f=n=>({t:'flip',n}), c=n=>({t:'crate',n}), p=n=>({t:'sp',n}), t={t:'treasure',n:1}, safe=key=>({t:'safe',causes:[key]});
export const REPRESENTATIVE={
  2:[k('drum',2),f(1)],
  3:[c(1),k('drum',1)],
  7:[k('saw',1),f(1)],
  19:[t,f(1)],
  28:[{t:'luck',size:2},c(1)],
  36:[p(2),p(3),c(2)],
  37:[safe('mine'),t],
  46:[k('saw',1),f(1)]
};
function row(L,q,seed,mode,window){
  const lv=C.prepareLevel(L,2),co=C.expectLoadout(L,2);
  const base=makeBot(mode==='intent'&&q.t==='safe'?'expert':'sloppy0.1',seed,{skill:true});
  const policy=mode==='intent'?questBot(base,q,{seed:C.hash('quest-intent',seed),window}):base;
  const r=play(lv,policy,co,{keep:true}),s=r.s;
  return {seed,mode,won:!!r.won,done:!!r.won&&questDone(q,s),oldDone:!!r.won&&questDone(QUESTS[L],s),t:r.t,cause:r.cause,
    timeout:r.cause==='timeout',n:s.squad.n,peak:s.squad.peak,sp:s.squad.sp.map(m=>m.k),kb:s.stats.kb,lostBy:s.stats.lostBy,flips:s.stats.flips,crates:s.stats.crates,treasure:s.stats.treasure,luck:s.stats.luck,
    opportunities:policy.evidence?.()??null};
}
function summary(rows){
  const n=rows.length,w=rows.filter(r=>r.won).length,d=rows.filter(r=>r.done).length,old=rows.filter(r=>r.oldDone).length;
  return {n,w,d,W:w/n,QgivenW:w?d/w:null,WandQ:d/n,oldWandQ:old/n,deltaOld:(d-old)/n,timeouts:rows.filter(r=>r.timeout).length};
}
export function measure(L,q,N=16,phase='screen',window=30){
  if(!['screen','confirm'].includes(phase)||N!==(phase==='screen'?16:64))throw Error('fixed stage size required');
  const base=[],intent=[];
  for(let i=0;i<N;i++){
    const seed=C.hash('8-E5',phase,L,i)>>>0;
    base.push(row(L,q,seed,'base',window));intent.push(row(L,q,seed,'intent',window));
  }
  const b=summary(base),a=summary(intent);
  const pass=a.w>=N/2&&a.QgivenW>=.25&&(['keep','safe'].includes(q.t)||b.QgivenW!==null&&b.QgivenW<=.8)&&!a.timeouts&&!b.timeouts;
  return {L,q,phase,window,loadout:C.expectLoadout(L,2),O:questMapLevel(L).O,base:b,intent:a,deltaQ:a.WandQ-b.WandQ,deltaWin:a.W-b.W,status:pass?'SCREEN_PASS':'HOLD',raw:{base,intent}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),L=Number(args[0]),phase=args[1]||'screen';
  if(!REPRESENTATIVE[L])throw Error('representative L required');
  const index=args[2]===undefined?null:Number(args[2]),window=args[3]===undefined?30:Number(args[3]);
  if(![20,30].includes(window))throw Error('window must be 20 or 30');
  if(phase==='confirm'&&index===null)throw Error('confirm one fixed candidate');
  const qs=index===null?REPRESENTATIVE[L]:[REPRESENTATIVE[L][index]];
  if(qs.some(q=>!q))throw Error('bad candidate index');
  for(const q of qs)console.log(JSON.stringify(measure(L,q,phase==='screen'?16:64,phase,window)));
}
