// CD-BAL: targeted corrections for C02's imported routes; keys are stable C02
// stage IDs. C01 generator/roads and Endless do not read this data.
const TUNING=Object.freeze({
  // Boss duels: long enough for the boss's own fight to show, short enough for the wall fight (standing still must lose).
  'C02-P01:15':{sourceLevel:5,bossHpMul:2.2}, // L15
  'C02-P04:15':{sourceLevel:80,bossHpMul:2.4}, // L55
  'C02-P05:15':{sourceLevel:40,bossHpMul:.6}, // L70
  'C02-P02:5':{sourceLevel:21,substitute:{id:4,from:'toxic',to:'ice'}}, // One visible source for Woomteum's frost study; no extra foe.
  'C02-P03:15':{sourceLevel:60,bossHpMul:.68}, // L40: boss failure in both imperfect policies
  'C02-P04:1':{sourceLevel:76,bossHpMul:.73,par:440,gates:[{z:556,from:-190,to:85}]}, // L41: allow recovery after the forest boss
  'C02-P04:4':{sourceLevel:79,par:315,foes:{start:325,end:344,hpMul:.84},gates:[{z:64,from:-11,to:5}]}, // L44: avoid forcing losses before the dense wave
  'C02-P06:15':{sourceLevel:110,bossHpMul:.57,par:100,gates:[{z:162,from:-25,to:8},{z:310,from:-20,to:45},{z:310,from:40,to:70}]}, // L85: preserve risk but remove the lethal late lane
  'C02-P06:20':{sourceLevel:115,bossHpMul:.83,par:190,gates:[{z:306,from:100,to:185}]}, // Sweep makes the same park road costlier than C01.
});

export const c02BalanceIds=Object.freeze(Object.keys(TUNING));

export function tuneC02Stage(level){
  const tune=TUNING[level.stageId];
  if(!tune)return level;
  if(level.cycle!==2||level.sourceLevel!==tune.sourceLevel)
    throw new Error('Unexpected donor for '+level.stageId);
  const out=structuredClone(level);
  for(const {z,from,to} of tune.gates??[]){
    const row=out.rows.find(r=>r.z===z),matches=row?.cells.filter(c=>c.op==='add'&&c.v===from);
    if(matches?.length!==1)throw new Error('Unexpected gate for '+level.stageId+' at '+z);
    const cell=matches[0],delta=to-from;
    cell.v=to;
    for(const field of ['v0','cap','cap0'])if(Number.isFinite(cell[field]))cell[field]+=delta;
  }
  if(tune.substitute){
    const {id,from,to}=tune.substitute;
    const found=out.foes.filter(f=>f.id===id&&f.elite===from&&f.z<out.arenaZ);
    if(found.length!==1)throw new Error('Unexpected road foe for '+level.stageId);
    found[0].elite=to;
  }
  if(tune.foes){
    const {start,end,hpMul}=tune.foes;
    out.foes=out.foes.map(f=>f.z<start||f.z>=end?f:{...f,hp:Math.max(1,Math.round(f.hp*hpMul)),
      ...(Number.isFinite(f.max)?{max:Math.max(1,Math.round(f.max*hpMul))}:{})});
  }
  if(tune.par)out.par=tune.par;
  if(tune.bossHpMul)out.bossHp=Math.max(1,Math.round(out.bossHp*tune.bossHpMul));
  return out;
}
