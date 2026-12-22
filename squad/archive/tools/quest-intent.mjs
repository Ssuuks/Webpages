/* 8-E5 representative screening; fixed candidates from G2. No QUESTS change here. */
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import * as C from '../../tests/archived-pre-e07/core.js';
import { QUESTS,questDone } from '../../assets/quest.js';
import { makeBot,play } from '../../tools/benchlib.mjs';
import { questBot } from '../../tools/questbot.mjs';
import { questMapLevel } from '../../tools/questmap.mjs';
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

/* G2 frozen candidate order, only for unmeasured levels. No runtime application. */
export const G2_CANDIDATES = {
  "1": [
    {
      "t": "keep",
      "pct": 0.5
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "2": [
    {
      "t": "kill",
      "key": "drum",
      "n": 2
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "3": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "kill",
      "key": "drum",
      "n": 1
    }
  ],
  "4": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "safe",
      "causes": [
        "wall"
      ]
    }
  ],
  "5": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "6": [
    {
      "t": "sp",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "7": [
    {
      "t": "kill",
      "key": "saw",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "8": [
    {
      "t": "flip",
      "n": 1
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "9": [
    {
      "t": "safe",
      "causes": [
        "bomb"
      ]
    },
    {
      "t": "kill",
      "key": "bomb",
      "n": 1
    }
  ],
  "10": [
    {
      "t": "safe",
      "causes": [
        "charge"
      ]
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "11": [
    {
      "t": "sp",
      "n": 1
    },
    {
      "t": "kill",
      "key": "drum",
      "n": 1
    }
  ],
  "12": [
    {
      "t": "kill",
      "key": "drum",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "13": [
    {
      "t": "safe",
      "causes": [
        "drum"
      ]
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "14": [
    {
      "t": "flip",
      "n": 2
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "15": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "16": [
    {
      "t": "sp",
      "n": 1
    },
    {
      "t": "kill",
      "key": "drum",
      "n": 1
    }
  ],
  "17": [
    {
      "t": "safe",
      "causes": [
        "drum"
      ]
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "18": [
    {
      "t": "kill",
      "key": "fire",
      "n": 1
    },
    {
      "t": "safe",
      "causes": [
        "fire"
      ]
    }
  ],
  "19": [
    {
      "t": "treasure",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "20": [
    {
      "t": "safe",
      "causes": [
        "slam"
      ]
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "21": [
    {
      "t": "sp",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "22": [
    {
      "t": "kill",
      "key": "drum",
      "n": 1
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "23": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "sp",
      "n": 1
    }
  ],
  "24": [
    {
      "t": "kill",
      "key": "rock",
      "n": 1
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "25": [
    {
      "t": "safe",
      "causes": [
        "slam"
      ]
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "26": [
    {
      "t": "sp",
      "n": 2
    },
    {
      "t": "kill",
      "key": "drum",
      "n": 2
    }
  ],
  "27": [
    {
      "t": "flip",
      "n": 1
    },
    {
      "t": "kill",
      "key": "drum",
      "n": 1
    }
  ],
  "28": [
    {
      "t": "luck",
      "size": 2
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "29": [
    {
      "t": "safe",
      "causes": [
        "fire"
      ]
    },
    {
      "t": "kill",
      "key": "drum",
      "n": 1
    }
  ],
  "30": [
    {
      "t": "treasure",
      "n": 1
    },
    {
      "t": "safe",
      "causes": [
        "charge"
      ]
    }
  ],
  "31": [
    {
      "t": "kill",
      "key": "drum",
      "n": 2
    },
    {
      "t": "crate",
      "n": 2
    }
  ],
  "32": [
    {
      "t": "flip",
      "n": 1
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "33": [
    {
      "t": "safe",
      "causes": [
        "wall"
      ]
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "34": [
    {
      "t": "safe",
      "causes": [
        "mole"
      ]
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "35": [
    {
      "t": "safe",
      "causes": [
        "drum"
      ]
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "36": [
    {
      "t": "sp",
      "n": 2
    },
    {
      "t": "crate",
      "n": 2
    }
  ],
  "37": [
    {
      "t": "safe",
      "causes": [
        "mine"
      ]
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "38": [
    {
      "t": "flip",
      "n": 2
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "39": [
    {
      "t": "safe",
      "causes": [
        "shell"
      ]
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "40": [
    {
      "t": "safe",
      "causes": [
        "fire"
      ]
    },
    {
      "t": "crate",
      "n": 2
    }
  ],
  "41": [
    {
      "t": "sp",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "42": [
    {
      "t": "treasure",
      "n": 1
    },
    {
      "t": "safe",
      "causes": [
        "mine"
      ]
    }
  ],
  "43": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "44": [
    {
      "t": "flip",
      "n": 2
    },
    {
      "t": "luck",
      "size": 2
    }
  ],
  "45": [
    {
      "t": "treasure",
      "n": 1
    },
    {
      "t": "crate",
      "n": 2
    }
  ],
  "46": [
    {
      "t": "kill",
      "key": "saw",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "47": [
    {
      "t": "sp",
      "n": 1
    },
    {
      "t": "safe",
      "causes": [
        "mine"
      ]
    }
  ],
  "48": [
    {
      "t": "treasure",
      "n": 1
    },
    {
      "t": "flip",
      "n": 2
    }
  ],
  "49": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "50": [
    {
      "t": "safe",
      "causes": [
        "charge"
      ]
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "51": [
    {
      "t": "sp",
      "n": 1
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "52": [
    {
      "t": "kill",
      "key": "fire",
      "n": 1
    },
    {
      "t": "safe",
      "causes": [
        "fire"
      ]
    }
  ],
  "53": [
    {
      "t": "luck",
      "size": 2
    },
    {
      "t": "crate",
      "n": 1
    }
  ],
  "54": [
    {
      "t": "sp",
      "n": 2
    },
    {
      "t": "flip",
      "n": 1
    }
  ],
  "55": [
    {
      "t": "safe",
      "causes": [
        "slam"
      ]
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "56": [
    {
      "t": "crate",
      "n": 1
    },
    {
      "t": "treasure",
      "n": 1
    }
  ],
  "57": [
    {
      "t": "sp",
      "n": 2
    },
    {
      "t": "safe",
      "causes": [
        "mine"
      ]
    }
  ],
  "58": [
    {
      "t": "flip",
      "n": 1
    },
    {
      "t": "safe",
      "causes": [
        "shell"
      ]
    }
  ],
  "59": [
    {
      "t": "flip",
      "n": 2
    },
    {
      "t": "luck",
      "size": 2
    }
  ],
  "60": [
    {
      "t": "treasure",
      "n": 1
    },
    {
      "t": "crate",
      "n": 1
    }
  ]
};
function fromRaw(row,q){
  return {...row,done:row.won&&questDone(q,{stats:{kb:row.kb,lostBy:row.lostBy,flips:row.flips,crates:row.crates,treasure:row.treasure,luck:row.luck},squad:{n:row.n,peak:row.peak,sp:row.sp}})};
}
function policyKey(q){return q.t==='kill'?'kill:'+q.key:q.t==='safe'?'expert':q.t==='sp'||q.t==='luck'||q.t==='keep'?'base':q.t;}
function eligible(q,b,a){return a.w>=8&&a.QgivenW>=.25&&(['keep','safe'].includes(q.t)||b.QgivenW!==null&&b.QgivenW<=.8)&&!a.timeouts&&!b.timeouts;}
/* Exactly one threshold adaptation per candidate, using the same raw battles because
 * n does not change the intent policy. Baseline once per level. */
export function screenLevel(L){
  if(L===1||REPRESENTATIVE[L])throw Error('reuse existing representative evidence');
  const N=16,phase='screen',qs=G2_CANDIDATES[L];
  const o=questMapLevel(L),seed=i=>C.hash('8-E5',phase,L,i)>>>0;
  const base=Array.from({length:N},(_,i)=>row(L,qs[0],seed(i),'base',30)),cache=new Map([['base',base]]);
  const result=[];
  for(const q of qs){
    if(q.t==='kill'&&!['drum','saw'].includes(q.key)){result.push({L,q,status:'HOLD_UNSUPPORTED_INTENT',reason:'no validated intent policy for this hazard'});continue;}
    const key=policyKey(q);
    if(!cache.has(key))cache.set(key,Array.from({length:N},(_,i)=>row(L,q,seed(i),'intent',30)));
    const rows=cache.get(key);
    const evaluate=q=>{const b=base.map(x=>fromRaw(x,q)),a=rows.map(x=>fromRaw(x,q)),B=summary(b),A=summary(a);
      return {q,base:B,intent:A,deltaQ:A.WandQ-B.WandQ,deltaWin:A.W-B.W,status:eligible(q,B,A)?'SCREEN_PASS':'HOLD',raw:{base:b,intent:a}};};
    const initial=evaluate(q);let adjusted=null;
    if(initial.status==='HOLD'&&q.n!==undefined){
      const n=initial.intent.QgivenW<.25?Math.max(1,Math.ceil(q.n*.6)):initial.base.QgivenW>.8?Math.ceil(q.n*1.5):q.n;
      if(n!==q.n)adjusted=evaluate({...q,n});
    }
    result.push({L,O:o.O,loadout:C.expectLoadout(L,2),initial,adjusted});
  }
  return {L,phase,N,candidates:result};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),L=Number(args[0]),phase=args[1]||'screen';
  if(phase==='expand'){console.log(JSON.stringify(screenLevel(L)));process.exit(0);}
  if(!REPRESENTATIVE[L])throw Error('representative L required');
  const index=args[2]===undefined?null:Number(args[2]),window=args[3]===undefined?30:Number(args[3]);
  if(![20,30].includes(window))throw Error('window must be 20 or 30');
  if(phase==='confirm'&&index===null)throw Error('confirm one fixed candidate');
  const qs=index===null?REPRESENTATIVE[L]:[REPRESENTATIVE[L][index]];
  if(args[4]!==undefined){if(phase!=='confirm'||qs.length!==1||!Number.isInteger(Number(args[4]))||Number(args[4])<1)throw Error('fixed confirm threshold');qs[0]={...qs[0],n:Number(args[4])};}
  if(qs.some(q=>!q))throw Error('bad candidate index');
  for(const q of qs)console.log(JSON.stringify(measure(L,q,phase==='screen'?16:64,phase,window)));
}
