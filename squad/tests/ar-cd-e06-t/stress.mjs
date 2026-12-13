import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createProductBattleContent,projectWeaponModifiers,projectComboModifiers,productBindings,planScopedBattleSupply,bodyWeaponId} from '../../assets/battle/product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
const C=await createProductBattleContent(), cases=64;
const heroes=C.battle.list('bhero').map(e=>e.id), supports=C.battle.list('bsupport').map(e=>e.id);
const foes=C.battle.list('bfoe').map(e=>e.id), bosses=C.battle.list('bboss').map(e=>e.id);
const guns=['rifle','marksman','shotgun'], ammo=['pierce','frost','shock','rapid','acid','burst','execute'];
const allFac=C.battle.list('bfacility').map((x,i)=>({def:x.id,x:i-4,z:i%2===0?2:15,level:3}));
const special=C.battle.list('bspecial').map(e=>e.id);
let ticks=0, restores=0, ends=0, damage=0, bossKills=0; const cost=[];
function rng(seed){let n=seed;return max=>((n=(Math.imul(n,1664525)+1013904223)>>>0)>>>4)%max;}
for(let s=1;s<=cases;s++){
  const r=rng(s*911), hero=heroes[s%heroes.length], ss=[0,1,3].map(i=>supports[(s+i)%supports.length]);
  const stage={rows:[],props:[{def:'bprop:door',x:0,z:8},{def:'bprop:wall',x:-2,z:13}],
    pads:[{x0:-5,x1:0,z0:0,z1:40,mul:1.5}],foes:Array.from({length:13},(_,i)=>({def:foes[r(foes.length)],x:(r(79)-39)/10,z:10+i*2,at:i*0.5})),speed:s%2?0:2,window:{ahead:125,back:7}};
  const cfg={runId:'stress-'+s,seed:s,squad:'bsquad:main',mode:{win:s%3===0?'boss':'none'},stage,
    loadout:{hero,supports:ss,specials:special,facilities:s%2?allFac:[],specialCap:4,referenceTroops:100,kitMode:s%2?'defense':'attack',
      kitLevels:Object.fromEntries([hero,...ss].map(id=>[id,1+r(10)]))}};
  const b=createBattle({content:C,config:cfg}), weapon=guns[r(guns.length)];
  assert.ok(b.command({kind:'setWeapon',weapon:bodyWeaponId(weapon)}).ok);
  assert.ok(b.command({kind:'grantTroops',n:200}).ok);
  const ids=[0,1,2].map(i=>({id:ammo[(s+i)%ammo.length],tier:r(3)}));
  const mods=[...projectWeaponModifiers({weapon,gunTier:r(3),ammo:ids}),...projectComboModifiers({ammo:ids,specials:special,hero})];
  assert.ok(b.command({kind:'setMods',add:[...new Set(mods)].map(mod=>({mod,src:'stress'}))}).ok);
  const registered=['relic:resonator','relic:cryo','relic:ap','relic:powder','relic:boots','enh:flame.legend',...(weapon==='rifle'?['enh:rifle.legend']:[])];
  assert.ok(b.command({kind:'setMods',add:registered.flatMap(src=>productBindings[src].map(mod=>({mod,src})))}).ok);
  for(let level=2;level<=10;level++) assert.ok(b.command({kind:'levelSpecial',special:'bspecial:sniper'}).ok);
  const eligible=['supply:revive','enh:medic.legend','relic:guard']; // Medic is in this stress loadout, but not Lv10.
  const p=planScopedBattleSupply({segment:1,eligible,activeMods:b.state().mods});
  assert.ok(b.command(p.command).ok);
  let replay;
  for(let i=0;i<900&&!b.result();i++){
    if(i===330&&s%3===0) {
      const cmd={kind:'enterArena',boss:bosses[s%bosses.length],x:(s%4)-2,dz:12};
      assert.ok(b.command(cmd).ok);
      if(replay)assert.ok(replay.command(cmd).ok);
    }
    if(i===222||i===690){
      replay=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});restores++;
      assert.equal(planScopedBattleSupply({segment:1,eligible,issued:p.issued,activeMods:replay.state().mods}).command,null);
    }
    const input={dir:((i/(45+s)|0)%3)-1,skill:i%4!==0};
    const t=performance.now();b.step(input);cost.push(performance.now()-t);ticks++;
    if(replay){replay.step(input);if(i%15===0||b.result())assert.equal(replay.digest(),b.digest(),'seed '+s+' tick '+i);}
  }
  const st=b.state();ends+=!!b.result();bossKills+=!!st.foes.boss?.down;
  damage+=Object.values(st.stats.damage).flatMap(x=>Object.values(x)).reduce((a,b)=>a+b,0);
}
cost.sort((a,b)=>a-b);
console.log(JSON.stringify({cases,ticks,restores,ends,damage,bossKills,engineTickMs:{p50:cost[cost.length*0.5|0],p95:cost[cost.length*0.95|0],p99:cost[cost.length*0.99|0]}},null,2));
