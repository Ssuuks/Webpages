// CD-BAL: targeted corrections for C02's imported routes; keys are stable C02
// stage IDs. C01 generator/roads and Endless do not read this data.
const TUNING=Object.freeze({
  'C02-P02:5':{sourceLevel:21,substitute:{id:4,from:'toxic',to:'ice'}}, // One visible source for Woomteum's frost study; no extra foe.
  'C02-P03:13':{sourceLevel:69,gates:[{z:64,from:10,to:18}]}, // L38: V3 formations fell before the arena; one larger first gift
  'C02-P04:1':{sourceLevel:76,par:440,gates:[{z:556,from:-190,to:85}]}, // L41: allow recovery after the forest boss
  'C02-P04:4':{sourceLevel:79,par:315,foes:{start:325,end:344,hpMul:.84},gates:[{z:64,from:-11,to:5}]}, // L44: avoid forcing losses before the dense wave
  'C02-P04:5':{sourceLevel:81,gates:[{z:64,from:-19,to:-14}]}, // L45: V3 formations fell at the -17 gate before the reinforcements
  'C02-P06:15':{sourceLevel:110,par:100,gates:[{z:162,from:-25,to:8},{z:310,from:-20,to:45},{z:310,from:40,to:70}]}, // L85: preserve risk but remove the lethal late lane
  'C02-P06:20':{sourceLevel:115,par:190,gates:[{z:306,from:100,to:185}]}, // Sweep makes the same park road costlier than C01.
});

// Boss HP multiplier per C02 stage (local level), fitted by bots under combat growth V3 (2026-12-22): midbosses about
// 10-14 s, region bosses 18-30 s, the last parade as long as before. The only boss HP rule on top of the shared V3 road scale.
const C02_BOSS_HP=Object.freeze({1: 5.45, 2: 7.54, 5: 8, 6: 4.92, 9: 5.25, 10: 3.22, 11: 8.44, 12: 12.2, 14: 18, 15: 5.82, 16: 10.9, 17: 3.16, 18: 3.5, 20: 4.48, 21: 5.75, 22: 4.23, 23: 4.06, 24: 3.13, 25: 6.9, 26: 4.68, 27: 5.36, 29: 1.8, 30: 5.82, 31: 5.03, 32: 1.37, 33: 2.95, 34: 3.01, 35: 5.92, 36: 4.09, 37: 1.74, 38: 2.08, 39: 1.1, 40: 2.72, 41: 2.52, 42: 2.24, 43: 3.73, 44: 1.84, 45: 3.54, 46: 2.72, 47: 3.08, 49: 2.39, 50: 3.83, 51: 5.01, 52: 1.66, 54: 2.07, 55: 26.2, 56: 1.42, 57: 2.33, 58: 3.59, 60: 2.92, 61: 1.05, 62: 1.16, 64: 2.02, 65: 1.26, 67: 2.02, 68: 0.792, 69: 2.83, 70: 3.65, 71: 2.39, 72: 5.82, 73: 3.29, 74: 2.83, 75: 1.91, 76: 2.92, 77: 2.3, 79: 1.95, 80: 2.23, 81: 3.55, 82: 1.12, 84: 1.18, 85: 0.57, 86: 4.16, 87: 1.97, 88: 2.8, 89: 3.95, 90: 1.81});

const GUARDED=Object.freeze({line:'상자가 많지만, 상자로 가는 길마다 위험물이 있어요',fits:Object.freeze({guns:Object.freeze([]),ammo:Object.freeze([]),heroes:Object.freeze(['puppy','sprite'])})});
// Stages drawn by the map type generator (mode/map-types.js) instead of a C01 road (user decision 2026-12-22). A stage is
// one type plus the few variables it needs: a seed, foe HP fitted by bots, a boss HP in seconds of fire, and a crate where its quest asks for one.
export const C02_MAP_TYPES=Object.freeze({
  'C02-P01:3':{type:'basic',seed:101,bossSecs:20,vars:{troops:130,tough:265}},
  'C02-P01:4':{type:'rough',seed:101,bossSecs:20,vars:{troops:130,tough:190}},
  'C02-P01:7':{type:'swarm',seed:101,bossSecs:20,vars:{troops:140,tough:290}},
  'C02-P01:8':{type:'elite',seed:101,bossSecs:20,vars:{troops:140,tough:340,boxes:1}},
  'C02-P01:13':{type:'trick',seed:101,bossSecs:20,vars:{troops:150,tough:290,boxes:1}},
  // 보급로: one per later region, for 짤랑 (she joins after L15). Stages whose quest is two crates, or free of road pieces.
  'C02-P02:4':{type:'supply',seed:101,bossSecs:20,vars:{troops:150,tough:235}},
  'C02-P03:3':{type:'supply',seed:102,bossSecs:20,vars:{troops:150,tough:235}},
  'C02-P04:8':{type:'supply',seed:103,bossSecs:20,vars:{troops:150,tough:235}},
  'C02-P05:4':{type:'supply',seed:107,bossSecs:20,vars:{troops:150,tough:235}},
  // The later three guard their crates: 이슬 opens the way, 짤랑 turns the crates into troops.
  'C02-P05:11':{type:'supply',seed:119,bossSecs:20,...GUARDED,vars:{troops:150,tough:170,guard:5}},
  'C02-P06:8':{type:'supply',seed:112,bossSecs:20,...GUARDED,vars:{troops:150,tough:170,guard:5}},
  'C02-P06:13':{type:'supply',seed:111,bossSecs:20,...GUARDED,vars:{troops:150,tough:170,guard:5}},
});

export const c02BossHpMul=L=>C02_BOSS_HP[L]??1;
export const c02BalanceIds=Object.freeze(Object.keys(TUNING));

/** 2회차 레벨에 게이트 · 적 · 보스 체력 보정값을 적용한다. */
export function tuneC02Stage(level){
  const tune=TUNING[level.stageId];
  const bossHpMul=c02BossHpMul(level.L),scaled=out=>{if(bossHpMul!==1)out.bossHp=Math.max(1,Math.round(out.bossHp*bossHpMul));return out;};
  if(!tune)return scaled(level);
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
  return scaled(out);
}
