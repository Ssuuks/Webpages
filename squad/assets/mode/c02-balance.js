// CD-BAL: targeted corrections for C02's imported routes; keys are stable C02
// stage IDs. C01 generator/roads and Endless do not read this data.
const TUNING=Object.freeze({
  'C02-P02:5':{sourceLevel:21,substitute:{id:4,from:'toxic',to:'ice'}}, // One visible source for Woomteum's frost study; no extra foe.
  'C02-P03:13':{sourceLevel:69,gates:[{z:64,from:10,to:18}]}, // L38: V3 formations fell before the arena; one larger first gift
  'C02-P04:1':{sourceLevel:76,gates:[{z:556,from:-190,to:85}]}, // L41: allow recovery after the forest boss
  'C02-P04:2':{sourceLevel:77,gates:[{z:162,from:-25,to:-8}]}, // L42: both cells cost troops; a squad without upgrades fell there
  'C02-P04:4':{sourceLevel:79,foes:{start:325,end:344,hpMul:.84},gates:[{z:64,from:-11,to:5}]}, // L44: avoid forcing losses before the dense wave
  'C02-P04:5':{sourceLevel:81,gates:[{z:64,from:-19,to:-14}]}, // L45: V3 formations fell at the -17 gate before the reinforcements
  'C02-P06:15':{sourceLevel:110,gates:[{z:162,from:-25,to:8},{z:310,from:-20,to:45},{z:310,from:40,to:70}]}, // L85: preserve risk but remove the lethal late lane
  // Sweep makes the same park road costlier than C01. L90: one wrong first cell met the dense wave at 120 m with a third of the squad.
  'C02-P06:20':{sourceLevel:115,gates:[{z:64,from:-10,to:8},{z:306,from:100,to:300}]},
});

/** The squad C02 is fitted to (CD-BAL §3.18). Upgrades open to step 20 and captains to Lv7 the moment C02 opens (ENDGAME §57), and a first
 *  run brings the coins for it, so that squad is the normal one: 52 troops at departure, fire 20, captain Lv7. */
export const C02_GEAR=Object.freeze({start:20,fire:20}),C02_START=52;
const across=(L,a,b)=>a+(b-a)*(L-1)/89;
/** Road HP against the donor road, whose foes were fitted to 32 troops and fire 10. Less than the full rise in fire: the roads stay passable for a
 *  squad that has bought little, and the bosses ask for the upgrades. EASE: roads where one early row decided the run. */
const ROAD_EASE=Object.freeze({11:1.05,14:.85,20:.6,22:.94,23:.68,24:1.05,29:.5,32:.5,38:.64,42:1.03,44:.62,46:.75,52:.52,62:.8,64:.7,67:1.05,68:.6,69:.85,75:.6,77:.6,79:.3,82:.5,84:.85,85:.43,90:.7});
export const c02RoadHp=L=>across(L,1.2,1.5)*(ROAD_EASE[L]??1);
/** Per stage: [troops in front of the boss that stars are counted from, boss HP multiplier]. Fitted by bots with that squad: gate-keepers 11-15 s,
 *  region bosses 19-25 s, the last parade 20 s. The only boss HP rule on top of the shared V3 road scale. */
const C02_FIT=Object.freeze({
  1:[145,7.34], 2:[305,11.9], 5:[525,11.7], 6:[535,8.15], 9:[935,8.99], 10:[395,2.9], 11:[1825,11.9], 12:[3155,12.474], 14:[385,27.8], 15:[200,6.73],
  16:[1550,24.2], 17:[225,5.62], 18:[265,8.67], 20:[645,10.26], 21:[950,8.33], 22:[540,5], 23:[765,7.98], 24:[435,4.05], 25:[215,7.5], 26:[985,6.21],
  27:[905,4.734], 29:[280,5.23], 30:[1625,7.08], 31:[1630,5.95], 32:[350,4.19], 33:[940,5], 34:[365,5.39], 35:[3630,5.832], 36:[990,5.42], 37:[210,4.82],
  38:[580,6.28], 39:[150,4.18], 40:[475,6.83], 41:[1245,7.47], 42:[670,5.33], 43:[750,5.44], 44:[425,7.93], 45:[950,8.02], 46:[1265,7.04], 47:[785,6.12],
  49:[860,4.4], 50:[2565,6.5], 51:[845,7.26], 52:[210,3.8], 53:[570,5.91], 54:[560,7.45], 55:[665,19.29], 56:[620,6.84], 57:[845,8.28], 58:[2595,9.54],
  60:[3965,13.7], 61:[1190,10.9], 62:[800,9.63], 63:[345,7.96], 64:[345,11.3], 65:[895,5.18], 67:[3735,9.9], 68:[385,4.41], 69:[655,14.8], 70:[1265,8.65],
  71:[2435,6.92], 72:[3885,9.63], 73:[880,6.6], 74:[1195,5.24], 75:[460,1.35], 76:[545,3.64], 77:[515,5.81], 79:[715,7.73], 80:[665,4.1], 81:[1395,7.74],
  82:[230,4.03], 84:[230,4.25], 85:[180,1.45], 86:[1075,7.55], 87:[970,9.36], 88:[755,6.22], 89:[890,6.22], 90:[315,3],
});
/** Blows, so that a boss costs troops when it lands one: gate-keepers grow over the chapter (each region's own weight), region bosses hit up to half
 *  again as hard as their definition. The last parade keeps its own. */
const MID_BLOW=Object.freeze({'mid-demolition':.74,'mid-coal':.72,'mid-conductor':.92}),NAMED_BLOW=Object.freeze({desert:19.2,snow:13.2,city:16,forest:12.9,lava:16.4,park:14.9,parade:3.5});
/** The gate-keepers a fully upgraded squad beat standing still, against the rise above (1): harder where dodging squads kept their wins at every growth,
 *  lighter where a dodging squad that missed half of the warnings lost. Fitted by bots, CD-BAL §3.21. */
const BLOW=Object.freeze({8:.7, 10:1.15, 14:1.32, 20:1.1, 21:1.15, 22:1.3, 23:1.15, 24:1.15, 27:2.3, 29:1.3, 30:1.3, 31:1.6, 35:2.3, 43:1.3, 46:1.3, 47:1.3, 49:.85, 51:1.3, 52:1.15, 59:1.3, 64:.85, 66:1.3, 74:1.6, 76:1.8, 77:1.3, 79:1.3, 82:1.3, 86:1.3});
export const c02BossAttack=(L,bossId)=>{const id=bossId.slice(6);return id.startsWith('mid-')?Math.round(across(L,18,34)*(MID_BLOW[id]??1)*(BLOW[L]??1)):NAMED_BLOW[id];};

const GUARDED=Object.freeze({line:'상자가 많지만, 상자로 가는 길마다 위험물이 있어요',fits:Object.freeze({guns:Object.freeze([]),ammo:Object.freeze([]),heroes:Object.freeze(['puppy','sprite'])})});
// Stages drawn by the map type generator (mode/map-types.js) instead of a C01 road (user decision 2026-12-22). A stage is
// one type plus the few variables it needs: a seed, foe HP fitted by bots, a boss HP in seconds of fire, a crate where its quest asks for one,
// and more, thinner bodies on the plain and the rough road (`crowd`: the HP of a wave stays, CD-BAL §3.27).
export const C02_MAP_TYPES=Object.freeze({
  'C02-P01:3':{type:'basic',seed:101,bossSecs:21,mix:{grunt:6,runner:2,shield:2,brute:1,spit:1,bomb:2},pieces:{traps:['mine','rock']},vars:{waves:8,traps:2,troops:190,tough:165,crowd:14}},
  'C02-P01:4':{type:'rough',seed:101,bossSecs:19,mix:{grunt:7,runner:2,bomb:2},pieces:{traps:['rock','saw','mine','fire','roll']},vars:{waves:7,troops:190,tough:150,crowd:10}},
  'C02-P01:7':{type:'swarm',seed:101,bossSecs:23,mix:{grunt:12,runner:6,split:2,bomb:1},pieces:{traps:['mine','wind']},vars:{waves:9,crowd:24,traps:2,troops:190,tough:130}},
  'C02-P01:8':{type:'elite',seed:101,bossSecs:30.5,mix:{brute:4,shield:5,leap:1},pieces:{traps:['rock','mine']},vars:{waves:7,traps:2,troops:190,tough:110,boxes:1}},
  'C02-P01:13':{type:'trick',seed:101,bossSecs:20,mix:{cannon:17,spit:16,bomb:15},pieces:{traps:['saw','rock']},vars:{waves:8,traps:2,troops:230,tough:175,boxes:1}},
  // 보급로: one per later region, 짤랑 joins after L63, so earlier stages cannot assume her. Stages whose quest is two crates, or free of road pieces.
  'C02-P02:4':{type:'supply',seed:101,bossSecs:25.8,mix:{grunt:6,runner:2,ice:2,brute:1},vars:{crowd:10,waves:7,traps:2,troops:190,tough:240}},
  'C02-P03:3':{type:'supply',seed:102,bossSecs:33.2,mix:{grunt:6,runner:1,split:2,mycelium:1},vars:{crowd:10,waves:7,traps:2,troops:190,tough:245}},
  'C02-P04:8':{type:'supply',seed:103,bossSecs:30,mix:{grunt:6,runner:2,firez:1,brute:1},vars:{crowd:11,waves:7,traps:2,troops:190,tough:235}},
  'C02-P05:4':{type:'supply',seed:108,bossSecs:33.6,mix:{grunt:6,runner:2,cart:1,bomb:1},vars:{crowd:10,waves:7,traps:2,troops:190,tough:250}},
  // The later three guard their crates: 이슬 opens the way, 짤랑 turns the crates into troops.
  'C02-P05:11':{type:'supply',seed:119,bossSecs:30.5,...GUARDED,mix:{grunt:6,runner:2,cart:1,shield:1},vars:{crowd:9,troops:190,tough:220,guard:5}},
  'C02-P06:8':{type:'supply',seed:112,bossSecs:25.6,...GUARDED,mix:{grunt:6,runner:2,brute:1,split:1},vars:{crowd:7,troops:190,tough:190,guard:5}},
  'C02-P06:13':{type:'supply',seed:111,bossSecs:22,...GUARDED,mix:{grunt:6,runner:2,leap:1,shield:1},vars:{crowd:10,troops:190,tough:190,guard:5}},
});

export const c02BossHpMul=L=>C02_FIT[L]?.[1]??1;
export const c02BalanceIds=Object.freeze(Object.keys(TUNING));

/** 2회차 레벨에 게이트 · 적 · 보스 체력 보정값을 적용한다. */
export function tuneC02Stage(level){
  const tune=TUNING[level.stageId];
  const L=level.L,fit=C02_FIT[L],road=c02RoadHp(L),attack=c02BossAttack(L,level.bossId),hard=x=>Math.max(1,Math.round(x*road));
  const scaled=out=>({...out,par:fit[0],bossHp:Math.max(1,Math.round(out.bossHp*fit[1])),...(attack?{bossAttack:attack}:{}),
    foes:out.foes.map(f=>({...f,hp:hard(f.hp),...(Number.isFinite(f.max)?{max:hard(f.max)}:{})}))});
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
  return scaled(out);
}
// C02 route roster: reuse already shipped foe abilities and art. The selected
// ordinary body is replaced, not appended: road HP, body count and gates stay fitted.
// Stable C02 stage IDs and donor body IDs make changes explicit; stale donors fail loudly.
export const C02_FOE_REPLACEMENTS = Object.freeze({
  'C02-P02:3': {id:31, from:'grunt', to:'officer', speed:1.5},
  'C02-P02:7': {id:33, from:'grunt', to:'officer', speed:1.5},
  'C02-P02:8': {id:22, from:'grunt', to:'healer', speed:2},
  'C02-P03:6': {id:25, from:'grunt', to:'leap', speed:3.2},
  'C02-P03:8': {id:29, from:'grunt', to:'leap', speed:3.2},
  'C02-P03:11':{id:22, from:'grunt', to:'healer', speed:2},
  'C02-P04:3': {id:13, from:'grunt', to:'mole', speed:3.2},
  // Shots pass the gate in front of it since 2026-12-31; at a plain body's HP it fell before it came up.
  'C02-P04:7': {id:26, from:'grunt', to:'mole', speed:3.2, hpMul:2},
  'C02-P05:2': {ids:[9,22], from:'spit', to:'cannon', speed:1.5},
  'C02-P05:3': {id:70, from:'spit', to:'cannon', speed:1.5},
  'C02-P05:6': {ids:[7,62], from:'spit', to:'cannon', speed:1.5},
  'C02-P05:7': {id:65, from:'spit', to:'cannon', speed:1.5},
  'C02-P05:8': {ids:[33,61], from:'spit', to:'cannon', speed:1.5},
  'C02-P05:12':{id:4, from:'spit', to:'cannon', speed:1.5},
  'C02-P05:13':{ids:[16,63], from:'spit', to:'cannon', speed:1.5},
  // A thief stands before an optional positive add cell; another valid gain
  // lane must remain. Never put one at a forced (only good) gate.
  'C02-P06:3': {id:21, from:'grunt', to:'thief', speed:0, gate:{id:19,cell:2,value:19}},
  'C02-P06:9': {id:13, from:'grunt', to:'thief', speed:0, gate:{id:21,cell:1,value:6}},
});
for(const plan of Object.values(C02_FOE_REPLACEMENTS)){if(plan.gate)Object.freeze(plan.gate);if(plan.ids)Object.freeze(plan.ids);Object.freeze(plan);}
export function reuseC02Foes(level){
  const plan=C02_FOE_REPLACEMENTS[level.stageId];
  if(!plan)return level;
  if(level.cycle!==2)throw new Error('C02 foe plan outside chapter 2');
  const replacements=new Map();
  for(const id of plan.ids??[plan.id]){
    const row=level.foes.find(f=>f.id===id);
    if(!row||row.elite||row.kind!==plan.from||row.z>=level.arenaZ)
      throw new Error('Unexpected C02 foe donor for '+level.stageId);
    let replacement={...row,elite:plan.to,spd:plan.speed,...(plan.hpMul?{hp:row.hp*plan.hpMul,...(Number.isFinite(row.max)?{max:row.max*plan.hpMul}:{})}:{})};
    if(plan.gate){
      const g=level.rows.find(r=>r.id===plan.gate.id),c=g?.cells[plan.gate.cell];
      const safe=g?.cells.some((other,i)=>i!==plan.gate.cell&&(other.op==='add'&&other.v>0||other.op==='mul'&&other.v>1));
      if(!c||c.op!=='add'||c.v!==plan.gate.value||!safe||g.z>=level.arenaZ)
        throw new Error('Unexpected C02 thief gate for '+level.stageId);
      replacement={...replacement,x:(c.x0+c.x1)/2,z:g.z-3,home:0,homeDist:0};
    }
    replacements.set(row.id,replacement);
  }
  return {...level,foes:level.foes.map(f=>replacements.get(f.id)??f).sort((a,b)=>a.z-b.z||a.id-b.id)};
}
