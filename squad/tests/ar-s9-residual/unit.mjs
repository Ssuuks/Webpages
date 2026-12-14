// S9 residual witnesses imported from #373 and extended for the #366 fixes.
// These tests exercise the active BR and owner reducers; view projection is not canvas acceptance.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel,buildSegment,segMood,BOSS_GAP,newEndless,bossPatsAt,dps,rerollCards,supportFor} from '../../assets/core.js';
import {biomeOf,BUILD,MUTATIONS,BOSS_PAT} from '../../assets/roster.js';
import {createProductBattleContent,productRequiredAhead,productBindings} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession,projectCampaignStage} from '../../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView,campaignBotInput} from '../../assets/battle/campaign-view.js';
import {makeEndlessProduct,arenaOf} from '../../assets/battle/endless-product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {bossDefinition} from '../../assets/battle/foes.js';
import {createProgress} from '../../assets/domain/progress.js';
import {planCampaignSettlement} from '../../assets/domain/settlement.js';
import {createDefense,reduceDefense,defenseFacts} from '../../assets/domain/defense.js';
import {wallet,port} from '../ar-m02/fixtures.mjs';
import {raidRecord,GUARD} from '../../assets/guard.js';
const C=await createProductBattleContent();
const clone=x=>structuredClone(x);
const ok=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
function battle(stage={},initial={},specials=[]) {
  const s={speed:0,rows:[],foes:[],props:[],...stage};
  s.window={ahead:Math.max(90,productRequiredAhead(C,s)),back:14};
  return createBattle({content:C,config:{seed:42,runId:'s9-residual',squad:'bsquad:main',mode:{win:'none'},
    stage:s,initial:{troops:200,attackMul:0.000001,...initial},loadout:{specials,facilities:[],specialCap:4}}});
}
function run(b,n,input={tx:0},observe=()=>{}) {
  const cues=[];
  for(let i=0;i<n&&!b.result();i++){b.step(typeof input==='function'?input(i):input);cues.push(...b.cues());observe(b);}
  return cues;
}
const foe=(id,z=12,more={})=>({def:'bfoe:'+id,x:0,z,...more});
const prop=(id,z=8,more={})=>({def:'bprop:'+id,x:0,z,...more});
const has=(c,k,p=()=>true)=>c.some(x=>x.kind===k&&p(x));
const row=(z)=>({z,cells:[{op:'add',value:3,x0:-5,x1:5}]});
let generated;
function levels(){
  if(!generated){
    generated=[];
    for(let L=1;L<=60;L++)generated.push(prepareLevel(L,2));
    for(const seg of [7,13,19,25,36])for(let seed=1;seed<=12;seed++)
      generated.push(buildSegment(seed,seg,200,1,0,{bk:true,terrain:true,obs:true}));
  }
  return generated;
}
function projected(lv){return projectCampaignStage(C,lv,{endless:true}).stage;}
function findLevel(pred){const l=levels().find(pred);assert.ok(l,'required generated witness missing');return l;}

test('F03-07 generated ordinary/stake/jack/think/last gate rows reach BR with exact operands',()=>{
  for(const kind of ['plain','stake','jack','think','last']){
    const lv=findLevel(l=>l.rows.some(r=>r.kind===kind)), r=lv.rows.find(r=>r.kind===kind);
    const actual=projected(lv).rows.find(x=>x.z===r.z);
    assert.deepEqual(actual.cells.map(c=>[c.op,c.value]),r.cells.map(c=>[c.op,c.v]));
    if(kind==='jack')assert.ok(actual.cells.some(c=>c.shot&&c.shot.cap>c.value));
  }
});
test('F03-08 guard/trap/crisis linked rows keep order, geometry and operands',()=>{
  for(const kind of ['guard','trap','crisis']){
    const lv=findLevel(l=>l.rows.some(r=>r.kind===kind)),p=projected(lv);
    for(const r of lv.rows.filter(r=>r.kind===kind)){
      const live=p.rows.find(x=>x.z===r.z);
      assert.deepEqual(live.cells.map(c=>[c.x0,c.x1,c.op,c.value]),r.cells.map(c=>[c.x0,c.x1,c.op,c.v]));
    }
    assert.ok(p.rows.every((r,i)=>!i||r.z>=p.rows[i-1].z));
  }
});
test('F04-05 actual armored door receives SMG, shotgun, rifle and special sniper damage under the adopted affinity matrix',()=>{
  // Both bodies use the same weapon, same HP/position; expected ratio derives from the approved candidate matrix.
  for(const weapon of ['smg','shotgun','rifle','special-sniper']){
    const loss=def=>{const sniper=weapon==='special-sniper';
      const b=battle({props:[prop(def,8,{hp:100000})]},{weapon:'bweapon:'+(sniper?'smg':weapon),attackMul:1},sniper?['bspecial:sniper']:[]);
      run(b,90);const p=b.view().field.props[0];assert.ok(p);
      const source=sniper?b.state().forces.sources.find(x=>x.def==='bspecial:sniper'):b.state().forces.body;
      assert.ok(source);const l=b.l2view().ledger()[source.l2];assert.ok(l?.hits>0&&l.damage>0);return l.damage/l.hits;};
    const wall=loss('wall'),door=loss('door');
    assert.ok(wall>0&&door>0);
    // Both use building defense, not a legacy door-specific hidden multiplier (DL03).
    assert.ok(Math.abs(wall-door)<1e-5,JSON.stringify({weapon,wall,door}));
  }
});
test('F04-08 generated gaunt contains saws before its follow-up gate',()=>{
  const l=findLevel(l=>l.rows.some(r=>r.kind==='gaunt')), p=projected(l);
  const r=l.rows.find(r=>r.kind==='gaunt');
  assert.ok(p.props.some(x=>x.def==='bprop:saw'&&x.z<r.z&&r.z-x.z<30));
  assert.ok(p.rows.some(x=>x.z===r.z&&x.cells.length===3));
});
test('F04-10 actual acceleration pad crosses two consecutive gates faster without double gain',()=>{
  const go=pad=>{const b=battle({speed:3,rows:[row(4),row(8)],...(pad?{pads:[{z0:0,z1:12,mul:2}]}:{})});
    const ticks=[];for(let i=0;i<240&&ticks.length<2;i++){b.step({tx:0});for(const c of b.cues())if(c.kind==='gate')ticks.push(i);}
    assert.equal(ticks.length,2);assert.equal(b.facts().n,206);return ticks;};
  const a=go(false),b=go(true);assert.ok(b[0]<a[0]&&b[1]<a[1]);
});
test('F04-19 production rock triggers fixed warning; staying is hit, leaving avoids loss',()=>{
  const go=away=>{const b=battle({props:[prop('rock',0.8)]});let warning=false;
    const cues=run(b,180,()=>({tx:away&&warning?4.4:0}),x=>{warning||=x.view().telegraphs.some(t=>t.source==='hazard');});
    assert.ok(warning);assert.ok(has(cues,'event',x=>x.what==='trigger'));return cues;};
  assert.ok(has(go(false),'loss',c=>c.cause==='rock'));
  assert.ok(!has(go(true),'loss',c=>c.cause==='rock'));
});
test('F04-22 compound trap: fire, mine and saw all reach the real stage and resolve independently',()=>{
  const b=battle({props:[prop('saw',0.4),prop('mine',1)],zones:[{def:'bzone:fire',x0:-2,x1:2,z0:-1,z1:5}]});
  const c=run(b,220);
  for(const cause of ['fire','mine','saw'])assert.ok(has(c,'loss',x=>x.cause===cause),cause);
});
test('F04-25 generated half-road saw remains inside its authored lane during active movement',()=>{
  // Generator CHUNK.wave places its half saw exactly z + 26 - PHYS.sawHorde.ahead (6).
  const cases=levels().flatMap(l=>(l.saws??[]).filter(s=>s.trap&&s.xa*s.xb>0&&l.chunks?.some(c=>c.kind==='wave'&&Math.abs(s.z-c.z-20)<1e-8)).map(s=>({l,s})));
  assert.ok(cases.length,'actual generated wave-front half-saw witness required');
  const {l,s}=cases.sort((a,b)=>Math.abs(a.s.x)-Math.abs(b.s.x))[0];
  const p=projected(l).props.find(x=>x.def==='bprop:saw'&&x.z===s.z&&x.x===s.x);
  assert.ok(p);
  const b=battle({props:[{...p,z:8}]});let min=Infinity,max=-Infinity;
  run(b,240,{},x=>{const q=x.state().field.props[0];if(q){min=Math.min(min,q.x);max=Math.max(max,q.x);}});
  assert.ok(max-min>(s.xb-s.xa)*0.9,'the saw actually traverses its half');
  const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  for(let i=0;i<90;i++){b.step({tx:0});re.step({tx:0});}
  assert.deepEqual(re.checkpoint(),b.checkpoint());
  assert.ok(min>=s.xa-1e-6&&max<=s.xb+1e-6,JSON.stringify({seed:l.seed,segment:l.params.seg,authored:[s.xa,s.xb],start:s.x,observed:[min,max]}));
});
test('F04-25 stage admission uses the road for a saw, not the squad travel limit',()=>{
  const level=prepareLevel(20,2);
  const row=projected(level).props.find(p=>p.sweep?.min===-4.6);
  assert.ok(row,'generated half sweep can extend beyond the squad-centre limit');
  const b=battle({props:[{...row,z:8}]});
  run(b,120);
  const p=b.view().field.props[0];
  assert.ok(p.x>=row.sweep.min&&p.x<=row.sweep.max);
  assert.throws(()=>battle({props:[{...row,z:8,sweep:{...row.sweep,min:-5.1}}]}),/invalid bounded sweep/);
});
for(const [id,key] of [['F05-02','spit'],['F05-13','cannon']])test(id+' actual '+key+' ranged attack inflicts its own loss',()=>{
  const b=battle({foes:[foe(key,12,{hp:100000})]});
  const c=run(b,360);
  assert.ok(has(c,'loss',x=>x.cause===key),JSON.stringify(c.slice(-15)));
});
test('F05-05 actual shield enemy receives rifle affinity and shotgun differs',()=>{
  const damage=(id,weapon)=>{const b=battle({foes:[foe(id,8,{hp:100000,speed:0})]},{weapon:'bweapon:'+weapon,attackMul:1});
    run(b,90);return 100000-b.view().foes[0].hp;};
  const rifle=damage('shield','rifle')/damage('grunt','rifle');
  const shotgun=damage('shield','shotgun')/damage('grunt','shotgun');
  assert.ok(rifle>1&&shotgun<1,JSON.stringify({rifle,shotgun}));
});
test('F05-06 production bomb contact consumes once; shot kill excludes squad collateral',()=>{
  const touch=battle({foes:[foe('bomb',0.5)]});
  const tc=run(touch,90);
  assert.ok(has(tc,'contact',c=>c.ok));assert.ok(has(tc,'loss'));
  assert.equal(touch.state().foes.active.length,0);
  const shot=battle({foes:[foe('bomb',8,{hp:1})]},{attackMul:100});
  const sc=run(shot,90);
  assert.ok(has(sc,'kill'));assert.ok(!has(sc,'loss'));assert.ok(!has(sc,'contact'));
});
test('F05-11 production moving fire enemy leaves fixed periodic hazard at successive positions',()=>{
  const b=battle({foes:[foe('firez',14,{hp:100000})]});
  const positions=new Set();
  run(b,150,{tx:0},x=>{
    const st=x.l2view().snapshot();
    for(const q of st.queue)if(q.kind==='pulse'&&st.acts[q.act]?.ab==='l2ability:c-fire-trail'){
      assert.equal(q.fixed,true);assert.equal(q.n,4);positions.add(Math.round(q.oz*100));
      assert.ok(x.view().telegraphs.some(t=>t.kind==='floorFire'&&t.x===q.ox&&t.z===q.oz&&t.radius===0.8),
        'the actual danger circle reaches the renderer, even before the first pulse');
    }
  });
  assert.ok(positions.size>=2,'moving foe must leave more than one fixed trail area; observed='+positions.size);
  const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  assert.deepEqual(re.view().telegraphs,b.view().telegraphs);
  for(let i=0;i<90;i++){b.step({tx:0});re.step({tx:0});}
  assert.deepEqual(re.checkpoint(),b.checkpoint());
});
for(const [id,biome,roles] of [['F05-20','forest',['volley']],['F05-23','snow',['double']],['F05-23','city',['wide']]])test(id+' production '+biome+' boss resolves '+roles.join('/')+' pattern with warning',()=>{
  const b=battle();ok(b.command({kind:'enterArena',boss:'bboss:'+biome,x:0,dz:30,speed:0.01,hp:100000}));
  const d=C.battle.require('bboss','bboss:'+biome).data;
  const keys=d.patterns.map(p=>p.role);
  const tele=new Set(),c=run(b,1800,{tx:0},x=>{for(const t of x.state().foes.boss?.tele??[])tele.add(keys[t.pat]);});
  for(const role of roles){assert.ok(tele.has(role),'warning '+role);assert.ok(has(c,'pattern',x=>x.ok&&keys[x.pat]===role),'resolve '+role);}
});
test('F05-28 production brute has more HP and moves more slowly than grunt',()=>{
  const b=battle({foes:[foe('grunt',30,{x:-3}),foe('brute',30,{x:3})]});
  run(b,60);const g=b.view().foes.find(x=>x.def==='bfoe:grunt'),r=b.view().foes.find(x=>x.def==='bfoe:brute');
  assert.ok(g&&r);assert.ok(r.maxHp>g.maxHp&&r.z>g.z);
});
test('F10-03 rich and lean mood applies to the generated gate values consumed by BR',()=>{
  for(const mood of ['rich','lean']){
    const seed=Array.from({length:100},(_,i)=>i+1).find(s=>segMood(s,7)===mood);assert.ok(seed);
    const lv=buildSegment(seed,7,200,1,0,{bk:true,terrain:true,obs:true});
    assert.equal(lv.mood,mood);const p=projected(lv);
    assert.deepEqual(p.rows.flatMap(r=>r.cells.map(c=>c.value)),lv.rows.slice().sort((a,b)=>a.z-b.z).flatMap(r=>r.cells.map(c=>c.v)));
    assert.deepEqual(lv,buildSegment(seed,7,200,1,0,{bk:true,terrain:true,obs:true}));
  }
});
const ctx=L=>({progress:{...clone(createProgress()),maxL:L},town:{day:1},quest:{}});
const w=wallet({'currency:coins':100000,'currency:parts':1000});
const sync=(state,L,money=w)=>ok(reduceDefense(state,ctx(L),{type:'sync-defense'},port(money)));
test('F12-06 passed alert resolves without fee/reward and cannot repeat its notice',()=>{
  const first=sync(createDefense(),6),next=sync(first.defense,11,first.wallet);
  assert.deepEqual(next.wallet,first.wallet);assert.equal(next.defense.raid.pend.length,0);
  assert.ok(['pass','lost'].includes(next.defense.raid.done[5]));assert.ok(next.defense.raid.news.some(n=>n.k===1&&n.how==='pass'));
  const again=sync(next.defense,11,next.wallet);
  assert.deepEqual(again.defense,next.defense);assert.deepEqual(again.wallet,next.wallet);
});
test('F15-13 L30 clear grants tower exactly once without payment',()=>{
  const a=sync(createDefense(),30),b=sync(a.defense,31,a.wallet);
  assert.equal(a.defense.fort.fac.tower??0,0);
  assert.equal(b.defense.fort.fac.tower,1);assert.equal(b.defense.fort.gift,1);
  assert.deepEqual(b.wallet,a.wallet);
  assert.deepEqual(sync(b.defense,31,b.wallet).defense,b.defense);
});
test('F19-04 direct defense perfect/close/fast record boundaries and non-win exclusion',()=>{
  const s={phase:'won',stats:{lost:0},squad:{n:100},boss:{t:GUARD.fast*10},params:{bossKill:10}};
  assert.deepEqual(raidRecord(s,100),{p:1,f:1});
  s.stats.lost=100;s.squad.n=Math.floor(GUARD.close*100);s.boss.t+=0.001;
  assert.deepEqual(raidRecord(s,100),{a:1});
  s.squad.n++;assert.deepEqual(raidRecord(s,100),{});
  s.phase='lost';assert.deepEqual(raidRecord(s,100),{});
});
test('F29-05 real endless offer projection, select one and advance through product owner',()=>{
  const p=makeEndlessProduct({content:C,runId:'s9-card',screen:newEndless({seed:531,start:200,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost'],supply:{revive:true}})});
  // #375 SMG large affinity changed; functional offer witness, not a TTK balance gate.
  for(let i=0;i<6000&&p.facts().phase!=='offer'&&!p.session.result();i++)p.step(campaignBotInput(p.screen));
  assert.equal(p.facts().phase,'offer');assert.ok(p.screen.endless.offer.length>=2);
  const t=p.facts().tick;p.step({tx:0});assert.equal(p.facts().tick,t);
  assert.equal(p.choose(0),true);assert.equal(p.screen.endless.seg,2);
});
function viewFixture(){
  const l=prepareLevel(3,1);
  const b=createCampaignSession({content:C,runId:'s9-view',level:l,biome:biomeOf(3).id,bossGap:BOSS_GAP,start:200,specials:[{id:'medic',lv:2}]});
  const s=newCampaignDisplay(l);syncCampaignView(s,b);return {b,s};
}
test('F31-01 real gate view maps live values and crossing removal',()=>{
  const {b,s}=viewFixture();let seen=false;
  for(let i=0;i<1000&&!b.result();i++){
    b.step(campaignBotInput(s));syncCampaignView(s,b,{events:true});const p=b.view();
    for(const g of p.gates)assert.equal(s.rows[g.row].cells[g.cell].v,Math.floor(g.value-(p.drain[g.row+':'+g.cell]??0)+1e-9));
    if(s.ev.some(e=>e.t==='gate')){seen=true;break;}
  }
  assert.ok(seen);
});
test('F31-02 active foe/prop identities and HP reach the presentation adapter',()=>{
  const b=battle({foes:[foe('grunt',10,{hp:100000,speed:0})],props:[prop('wall',12,{hp:100000})]});
  const s=newCampaignDisplay(prepareLevel(3,1)),session={...b,rewardInfo:()=>null,settlementFacts:()=>null};let seen=false;
  for(let i=0;i<60&&!b.result();i++){
    b.step({tx:0});syncCampaignView(s,session,{events:true});const p=b.view();
    for(const f of p.foes){const x=s.foes.find(o=>o.id===f.id);assert.ok(x);assert.equal(x.hp,f.hp);assert.equal(x.x,f.x);seen=true;}
    for(const o of p.field.props.filter(x=>x.def!=='bprop:saw')){const x=s.props.find(q=>q.id===o.id);assert.ok(x);assert.equal(x.hp,o.hp);}
    if(seen)break;
  }
  assert.ok(seen);
});
test('F31-03 squad size and special identity/level survive projection on real battle ticks',()=>{
  const {b,s}=viewFixture();for(let i=0;i<120;i++){b.step(campaignBotInput(s));syncCampaignView(s,b,{events:true});const p=b.view();
    assert.equal(s.squad.n,p.n);assert.equal(s.battleRadius,p.squad.radius);
    assert.deepEqual(s.squad.sp.map(o=>[o.k,o.lv]),p.squad.specials.map(o=>[o.kind.split(':').at(-1),o.lv]));}
  assert.ok(s.squad.sp.some(o=>o.k==='medic'&&o.lv===2));
});
test('F31-05 real boss HP and warning projection agree with BR through arena entry',()=>{
  const b=battle();ok(b.command({kind:'enterArena',boss:'bboss:desert',x:0,dz:30,speed:0.01,hp:100000}));
  const s=newCampaignDisplay(prepareLevel(3,1)),session={...b,rewardInfo:()=>null,settlementFacts:()=>null};let boss=false,warning=false;
  for(let i=0;i<600&&!b.result();i++){b.step({tx:0});syncCampaignView(s,session,{events:true});const p=b.view();
    if(p.boss){boss=true;assert.equal(s.boss.hp,p.boss.hp);assert.equal(s.boss.max,p.boss.maxHp);assert.deepEqual(s.newTelegraphs,p.telegraphs);if(p.telegraphs.length){warning=true;break;}}
  }
  assert.ok(boss);assert.ok(warning,'actual boss warning witness required');
});


test('B1-R F05-02/13: fixed enemy warning, hit vs dodge and checkpoint continuity',()=>{
  for(const key of ['spit','cannon']){
    const go=away=>{
      const b=battle({foes:[foe(key,12,{hp:100000})]});
      let warning=null, before=null, saved=null, losses=0, end=Infinity;
      for(let i=0;i<360&&i<=end;i++){
        b.step({tx:away&&warning?4.4:0});
        if(saved){saved.step({tx:away&&before?4.4:0});assert.deepEqual(saved.checkpoint(),b.checkpoint());}
        if(!warning){
          const t=b.view().telegraphs.find(t=>t.source==='foe'&&t.kind==='strike');
          if(t){warning=t;before=t;end=i+Math.ceil((t.judgeAt-b.view().t)*60)+2;
            assert.ok(t.judgeAt>b.view().t);assert.equal(t.shape,'circle');assert.ok(t.radius>0);
            saved=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
            assert.deepEqual(saved.view().telegraphs,b.view().telegraphs);}
        }
        if(warning)losses+=b.cues().filter(c=>c.kind==='loss'&&c.cause===key).length;
      }
      assert.ok(warning,key+' missing warning');return losses;
    };
    assert.ok(go(false)>0,key+' should hit');assert.equal(go(true),0,key+' should miss after dodge');
  }
});
test('B1-R F04-20/21 and F05-10/27: mine dodge, lateral wind, thief gate drain, runner speed',()=>{
  const mine=away=>{const b=battle({props:[prop('mine',1)]});let warned=false;
    const c=run(b,180,()=>({tx:away&&warned?4.4:0}),x=>{warned||=x.view().telegraphs.some(t=>t.source==='hazard');});
    assert.ok(warned);return has(c,'loss',x=>x.cause==='mine');};
  assert.equal(mine(false),true);assert.equal(mine(true),false);
  const calm=battle(),wind=battle({winds:[{z0:-1,z1:8,vx:2}]});
  run(calm,30,{});run(wind,30,{});assert.ok(wind.view().squad.x>calm.view().squad.x+0.5);
  const gate={z:6,cells:[{op:'add',value:20,x0:-5,x1:5}]};
  const t=battle({speed:2,rows:[gate],foes:[foe('thief',6,{hp:100000})]});
  run(t,60);assert.ok(t.view().drain['0:0']>0);
  const copy=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(t.checkpoint()))});
  const tc=run(t,150);run(copy,150);assert.deepEqual(copy.checkpoint(),t.checkpoint());
  assert.ok(has(tc,'gate'));assert.ok(t.facts().n<220);
  const b=battle({foes:[foe('grunt',30,{x:-3,hp:100000}),foe('runner',30,{x:3,hp:100000})]});
  run(b,60);const g=b.view().foes.find(x=>x.def==='bfoe:grunt'),r=b.view().foes.find(x=>x.def==='bfoe:runner');
  assert.ok(g&&r&&r.z<g.z&&r.speed>g.speed);
});
test('B1-R F05-03: death pool has fixed actual area, periodic damage and safe outside',()=>{
  const go=speed=>{
    const b=battle({speed,foes:[foe('toxic',4,{hp:1,speed:0})]},{attackMul:100});
    let area=null;
    const c=run(b,240,{tx:0},x=>{area??=x.view().telegraphs.find(t=>t.source==='foe'&&t.kind==='strike');});
    assert.ok(has(c,'kill'));assert.ok(area&&area.shape==='circle'&&area.radius===1.5);
    return c.filter(x=>x.kind==='loss'&&x.cause==='toxin'&&x.amount>0).length;
  };
  assert.equal(go(0),0);assert.ok(go(2)>0);
});
for(const [biome,roles] of [['desert',['slam','line']],['city',['drumroll']],['lava',['firespray']],['park',['charge']]])test('B1-R F05-15/19/21/22/24: '+biome+' actual boss pattern warning and execution',()=>{
  const b=battle();ok(b.command({kind:'enterArena',boss:'bboss:'+biome,x:0,dz:30,speed:0.01,hp:100000}));
  const keys=C.battle.require('bboss','bboss:'+biome).data.patterns.map(p=>p.role);
  const tele=new Set(),done=new Set();
  for(let i=0;i<2400&&!b.result()&&!roles.every(r=>done.has(r));i++){
    b.step({tx:0});for(const t of b.state().foes.boss?.tele??[])tele.add(keys[t.pat]);
    for(const c of b.cues())if(c.kind==='pattern'&&c.ok)done.add(keys[c.pat]);
  }
  for(const r of roles){assert.ok(tele.has(r),biome+' warning '+r);assert.ok(done.has(r),biome+' resolve '+r);}
  const copy=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  run(b,30);run(copy,30);assert.deepEqual(copy.checkpoint(),b.checkpoint());
});

test('B1-R F04-24: G02 edge fog actual loss, protected middle/maze, tier growth and JSON resume',()=>{
  const launch=(mut,maze=false)=>{
    const screen=newEndless({seed:151,start:200,build:2,unl:3});
    screen.speed=0;screen.arenaZ=120;screen.endless.mut=mut;
    for(const key of ['rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds'])screen[key]=[];
    if(maze)screen.lanes=[{z0:0,z1:10,open:[[0,0,10],[1,0,10]]}];
    return makeEndlessProduct({content:C,screen,runId:'b1-r-fog'});
  };
  const no=launch([]),a=launch(['fog']),b=launch(['fog','fog']),safe=launch(['fog','fog']),maze=launch(['fog','fog'],true);
  for(let i=0;i<120;i++)for(const p of [no,a,b,safe,maze])p.step({tx:p===safe?0:4.4});
  const saved=makeEndlessProduct({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  for(let i=0;i<120;i++){
    for(const p of [no,a,b,safe,maze,saved])p.step({tx:p===safe?0:4.4});
  }
  assert.equal(no.view().losses.fog??0,0);assert.equal(safe.view().losses.fog??0,0);
  assert.equal(maze.view().losses.fog??0,0);
  assert.ok(a.view().losses.fog>0);assert.ok(b.view().losses.fog>a.view().losses.fog);
  assert.equal(b.view().n,200-b.view().losses.fog);assert.deepEqual(saved.checkpoint(),b.checkpoint());
  const ward=lv=>{const q=battle({edgeLoss:{cause:'fog',outside:2.6,rates:[0,0.055],ward:{kind:'bspecial:medic',lv:5},exclude:[]}}, {}, ['bspecial:medic']);
    for(let i=1;i<lv;i++)ok(q.command({kind:'addSpecial',special:'bspecial:medic'}));
    run(q,240,{tx:4.4});return q.view().losses.fog??0;};
  assert.ok(ward(1)>0);assert.equal(ward(5),0);
});

test('B1-R F05-08/17: production leap landing is fixed and real boss enters enrage phase',()=>{
  const go=away=>{
    const b=battle({foes:[foe('leap',6,{hp:100000})]});
    let tele=false;
    const c=run(b,95,()=>({tx:away&&tele?4.4:0}),x=>{tele||=x.view().telegraphs.some(t=>t.kind==='leap');});
    assert.ok(tele);assert.ok(c.filter(x=>x.kind==='foeAct'&&x.act==='leap'&&x.ok).length>=2);
    return c.filter(x=>x.kind==='loss'&&x.cause==='leap'&&x.amount>0).length;
  };
  assert.ok(go(false)>0);assert.equal(go(true),0);
  const b=battle({}, {attackMul:1});
  ok(b.command({kind:'enterArena',boss:'bboss:snow',x:0,dz:10,speed:0.01,hp:200}));
  let changed=false;
  for(let i=0;i<1800&&!changed&&!b.result();i++){
    b.step({tx:0});changed=b.cues().some(c=>c.kind==='bossPhase'&&c.phase===1);
  }
  assert.ok(changed);assert.equal(b.view().boss.phase,1);assert.ok(b.view().boss.hp<b.view().boss.maxHp*0.5);
});

/* Characterizations are executed discrepancy witnesses, NOT parity passes.
 * Change these to positive regressions when the governing pattern contract
 * is reconciled with the regional boss catalog. */
test('B1-R F05-25 learned king enters three HP phases while early teaching grade remains single-phase',()=>{
 const launch=L=>{
   const lv=prepareLevel(L,2);
   const p=createCampaignSession({content:C,runId:'s9-king-'+L,level:{...lv,speed:2,arenaZ:1,rows:[],foes:[],props:[],
     saws:[],lanes:[],pads:[],zones:[],fires:[],rocks:[],mines:[],winds:[],bossHp:200},biome:biomeOf(L).id,bossGap:10,start:200});
   const phases=[],slots=[];
   let reached=false;
   for(let i=0;i<2400&&!p.result();i++){
     const before=p.checkpoint();
     p.step({tx:0});
     const after=p.checkpoint(),b=after.battle.foes.boss;
     if(b&&!reached){reached=true;slots.push(Object.keys(b.slots).sort());}
     for(const c of p.cues())if(c.kind==='bossPhase'){
       phases.push(c.phase);slots.push(Object.keys(b.slots).sort());
       const restored=restoreCampaignSession({content:C,checkpoint:JSON.parse(JSON.stringify(before))});
       restored.step({tx:0});assert.deepEqual(restored.checkpoint(),after);
       assert.deepEqual(restoreCampaignSession({content:C,checkpoint:JSON.parse(JSON.stringify(after))}).checkpoint(),after);
     }
   }
   assert.ok(reached);assert.equal(p.result()?.outcome,'won');
   return {grade:p.checkpoint().battle.config.mode.grade,phases,slots};
 };
 const e=launch(5),k=launch(10),learned=launch(30);
 assert.equal(e.grade,'elite');assert.equal(k.grade,'king');
 assert.deepEqual(BUILD.bossPat.phase,[.75,.5,.25]);
 assert.deepEqual(e.phases,[1]);assert.deepEqual(k.phases,[1]);
 assert.notDeepEqual(k.slots[0],e.slots[0]);assert.deepEqual(k.slots[0],k.slots[1]);
 assert.equal(learned.grade,'king');assert.deepEqual(learned.phases,[1,2,3]);
 assert.notDeepEqual(learned.slots[0],learned.slots[1]);
 assert.notDeepEqual(learned.slots[2],learned.slots[3]);
 console.log('F05-25 king phases',JSON.stringify({e,k,learned,oracle:BUILD.bossPat.phase}));
});
test('B1-R F11-06 G02 rage supplies distinct learned regional supplements and executes them',()=>{
 const launch=(lv,learn)=>{
   const screen=newEndless({seed:151,start:200,build:2,unl:3});
   screen.speed=2;screen.arenaZ=1;screen.bossHp=100000;screen.params={...screen.params,bossWalk:.01};
   for(const key of ['rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds'])screen[key]=[];
   screen.endless.mut=Array(lv).fill('rage');
   if(learn!==undefined)screen.learn=learn;
   return makeEndlessProduct({content:C,screen,runId:'s9-rage-compare'});
 };
 const base=C.battle.require('bboss','bboss:desert').data.patterns.map(p=>p.role);
 const expected=[[],['volley'],['volley','wide']];
 const a=[0,1,2].map(lv=>launch(lv));
 for(const [j,p] of a.entries()){
   const roles=[...base,...expected[j]],warn=new Set(),done=new Set();
   assert.deepEqual(p.checkpoint().mode.arena.extraPatterns??[],expected[j]);
   for(let i=0;i<1800&&!p.result();i++){
     p.step({tx:0});
     for(const t of p.view().telegraphs)if(t.source==='boss')warn.add(t.role);
     for(const c of p.session.cues())if(c.kind==='pattern'&&c.ok)done.add(roles[c.pat]);
     if(expected[j].length&&expected[j].every(r=>warn.has(r)&&done.has(r)))break;
   }
   const cp=p.checkpoint(), b=cp.battle.foes.boss;
   assert.ok(b);assert.deepEqual(Object.keys(b.slots).sort(),[...roles,'clash'].sort());
   assert.ok(warn.size>0&&done.size>0,'actual attack witness');
   for(const r of expected[j]){assert.ok(warn.has(r),'warning '+r);assert.ok(done.has(r),'execution '+r);}
   const restored=makeEndlessProduct({content:C,checkpoint:JSON.parse(JSON.stringify(cp))});
   for(let i=0;i<30;i++){p.step({tx:0});restored.step({tx:0});}
   assert.deepEqual(restored.checkpoint(),p.checkpoint());
 }
 const guarded=launch(2,['volley','line']);
 assert.deepEqual(guarded.checkpoint().mode.arena.extraPatterns,['volley']);
 const none=launch(2,[]);
 assert.deepEqual(none.checkpoint().mode.arena.extraPatterns??[],[]);
});


test('F05-21 real charge warning is cancelled by warning-period HP damage, and JSON resume agrees',()=>{
  let witness=null;
  for(const attackMul of [.03,.06,.12,.24,.48,1,2,4,8,16,32]){
    const b=battle({}, {attackMul,troops:200,cap:1000,lossMul:.000001,weapon:'bweapon:shotgun'});
    ok(b.command({kind:'enterArena',boss:'bboss:park',x:0,dz:30,speed:.01,hp:1000}));
    let saved=null, warn=null;
    for(let i=0;i<1200&&!b.result();i++){
      b.step({tx:0});
      const t=b.state().foes.boss?.tele.find(x=>x.kind==='charge');
      if(t&&!saved){warn=t;saved=b.checkpoint();ok(b.command({kind:'grantTroops',n:800,why:'test'}));ok(b.command({kind:'setWeapon',weapon:'bweapon:rifle'}));}
      if(saved&&b.cues().some(x=>x.kind==='bossStagger'&&x.reason==='charge-block')){
        witness={b,saved,warn};break;
      }
      if(saved&&!t)break;
    }
    if(witness)break;
    console.log('F05-21 probe',JSON.stringify({attackMul,warn:warn?.hpAtWarn??null,hp:b.view().boss?.hp??null,n:b.view().n,phase:b.facts().phase}));
  }
  assert.ok(witness,'real charge-block witness required');
  const {b,saved,warn}=witness;
  const cp=b.checkpoint(), body=b.view().boss;
  assert.ok(warn.hpAtWarn-body.hp>=body.maxHp*.08-1e-9);
  assert.ok(warn.extent.length>20&&b.view().t<warn.goAt,'actual long-range warning block before motion');
  assert.ok(body.z>warn.oz);
  assert.ok(!cp.foes.boss.tele.some(t=>t.kind==='charge'));
  assert.ok(!b.cues().some(x=>x.kind==='pattern'&&x.pat===warn.pat&&x.ok));
  const restored=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(saved))});
  ok(restored.command({kind:'grantTroops',n:800,why:'test'}));ok(restored.command({kind:'setWeapon',weapon:'bweapon:rifle'}));
  while(restored.facts().tick<b.facts().tick)restored.step({tx:0});
  assert.deepEqual(restored.checkpoint(),cp);
});

// A real product slam is drawn and judged from the same fixed origin. Fork a
// checkpoint at the warning; identical ticks except for the player's steering.
test('F05-26 actual boss slam warning allows a lateral dodge with no boss loss',()=>{
  const b=battle({}, {troops:20});
  ok(b.command({kind:'enterArena',boss:'bboss:desert',x:0,dz:10,speed:.01,hp:100000}));
  let warn=null;
  for(let i=0;i<480&&!warn&&!b.result();i++){b.step({tx:0});warn=b.view().telegraphs.find(t=>t.source==='boss'&&t.role==='slam');}
  assert.ok(warn,'actual slam warning');assert.equal(warn.shape,'line');
  const cp=JSON.parse(JSON.stringify(b.checkpoint())),n=b.view().n;
  const dodge=restoreBattle({content:C,checkpoint:cp});
  assert.ok(warn.judgeAt-b.view().t>=1.7,'warning duration');
  const ticks=Math.ceil((warn.judgeAt-b.view().t)*60)+2;
  const stayCues=run(b,ticks,{tx:0}),dodgeCues=run(dodge,ticks,{tx:4.4});
  assert.ok(has(stayCues,'loss',c=>c.cause==='boss'));assert.ok(b.view().n<n);
  assert.ok(!has(dodgeCues,'loss',c=>c.cause==='boss'));assert.equal(dodge.view().n,n);
});


test('F05-21 warning summons six live runners exactly once; hit and dodge use distinct landing and stun',()=>{
  const b=battle({}, {troops:20,lossMul:.000001});
  ok(b.command({kind:'enterArena',boss:'bboss:park',x:0,dz:10,speed:.01,hp:100000}));
  let before=null,saved=null,warning=null,escortIds=[];
  for(let i=0;i<1800&&!b.result();i++){
    const cp=b.checkpoint();
    b.step({tx:0});
    const t=b.state().foes.boss?.tele.find(x=>x.kind==='charge');
    if(!t)continue;
    before=cp;saved=b.checkpoint();warning=t;
    const old=new Set(cp.foes.active.map(x=>x.id));
    const spawned=saved.foes.active.filter(x=>!old.has(x.id)&&x.def==='bfoe:runner');
    escortIds=spawned.map(x=>x.id);
    assert.equal(spawned.length,BOSS_PAT.charge.n);
    for(const f of spawned){
      const e=b.l2view().entity(f.l2);
      assert.ok(e.alive&&e.hittable&&e.hp>0);
      assert.equal(e.moveSpeed,C.battle.require('bfoe','bfoe:runner').data.speed);
      assert.ok(e.z<=warning.oz-1.5&&e.z>=warning.oz-3);
    }
    assert.equal(b.cues().filter(x=>x.kind==='bossEscort'&&x.n===BOSS_PAT.charge.n).length,1);
    break;
  }
  assert.ok(saved,'actual charge warning');
  const replay=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(before))});
  replay.step({tx:0});assert.deepEqual(replay.checkpoint(),saved,'warning entry deterministic');
  const restore=()=>restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(saved))});
  assert.deepEqual(restore().checkpoint(),saved,'mid-warning no duplicate escort');
  function resolve(away){
    const p=restore();let ram=null,count=0,losses=0;
    const ticks=Math.ceil((warning.at-p.view().t)*60)+4;
    for(let i=0;i<ticks&&!p.result();i++){
      p.step({tx:away?4.4:0});
      const c=p.cues();count+=c.filter(x=>x.kind==='bossEscort').length;
      losses+=c.filter(x=>x.kind==='loss'&&x.cause==='boss').length;
      ram=c.find(x=>x.kind==='bossRam');if(ram)break;
    }
    assert.ok(ram,'charge must actually resolve');assert.equal(count,0,'no repeat escort on resume or resolution');
    return {p,ram,losses};
  }
  const hit=resolve(false),miss=resolve(true);
  assert.equal(hit.ram.hit,true);assert.equal(miss.ram.hit,false);
  assert.equal(hit.losses,1);assert.equal(miss.losses,0);
  assert.ok(miss.ram.z>=hit.ram.z+BOSS_PAT.charge.near-1e-8);
  assert.ok(Math.abs(miss.ram.until-miss.p.view().t-BOSS_PAT.charge.miss)<1e-8);
  assert.equal(hit.p.view().boss.staggerUntil,null);
  const after=miss.p.checkpoint(),restored=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(after))});
  const z=miss.p.view().boss.z;
  for(let i=0;i<Math.floor(BOSS_PAT.charge.miss*60)-1;i++){
    miss.p.step({tx:4.4});restored.step({tx:4.4});
    assert.equal(miss.p.view().boss.z,z,'no movement during miss stagger');
    assert.ok(!miss.p.cues().some(x=>x.kind==='pattern'&&x.ok));
  }
  assert.deepEqual(restored.checkpoint(),miss.p.checkpoint());
  console.log('F05-21 escort and ram',JSON.stringify({escortIds,hit:hit.ram,miss:miss.ram,hitLosses:hit.losses,missLosses:miss.losses}));
});

 
// S9-B1-FINAL: generated row selection and actual G02 reroll, not catalog-only assertions.
test('B1 FINAL F03-08 generated consecutive trap rows execute and restore on both lanes',()=>{
  const pair=l=>l.rows.findIndex((r,i)=>r.kind==='trap'&&r.cells.some(c=>c.op==='mul')&&
    l.rows[i+1]?.kind==='trap'&&l.rows[i+1].cells.every(c=>c.op==='div'||(c.op==='add'&&c.v>=0)));
  const lv=findLevel(l=>pair(l)>=0),i=pair(lv),src=lv.rows.slice(i,i+2),p=projected(lv);
  const rows=src.map(r=>({...p.rows.find(x=>x.z===r.z),z:r.z-src[0].z+20}));
  for(const lane of [0,1]){
    const x=(rows[0].cells[lane].x0+rows[0].cells[lane].x1)/2;
    const b=battle({speed:6,rows},{troops:200});
    const first=[];
    for(let t=0;t<1200&&!first.length&&!b.result();t++){b.step({tx:x});first.push(...b.cues().filter(c=>c.kind==='gate'));}
    assert.equal(first.length,1);assert.equal(first[0].cell,lane);
    const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
    const second=[];
    for(let t=0;t<1200&&!second.length&&!b.result();t++){b.step({tx:x});re.step({tx:x});second.push(...b.cues().filter(c=>c.kind==='gate'));assert.deepEqual(re.cues(),b.cues());}
    assert.equal(second.length,1);assert.equal(second[0].cell,lane);
    assert.notEqual(first[0].row,second[0].row);
    assert.deepEqual(re.checkpoint(),b.checkpoint());
    for(const gate of [first[0],second[0]])assert.equal(gate.n,gate.op==='mul'?gate.before*gate.value:gate.op==='div'?Math.ceil(gate.before/gate.value):gate.before+gate.value);
    assert.equal(b.facts().n,second[0].n);
    console.log('B1 FINAL trap',JSON.stringify({lane,first:first[0],second:second[0]}));
  }
});
test('B1 FINAL F11-02 actual endless offer reroll spends once and rejects stale choice',()=>{
  const p=makeEndlessProduct({content:C,runId:'s9-final-reroll',screen:newEndless({seed:531,start:200,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost'],supply:{revive:true}})});
  for(let i=0;i<6000&&p.facts().phase!=='offer'&&!p.session.result();i++)p.step(campaignBotInput(p.screen));
  assert.equal(p.facts().phase,'offer');
  const old=p.offerToken(),before=p.session.mode().policy.endless.bld,t=p.facts().tick;
  assert.ok(before.rr>0);assert.equal(p.reroll(old),true);
  const token=p.offerToken(),after=p.session.mode().policy.endless.bld;
  assert.notEqual(token,old);assert.equal(after.rr,before.rr-1);assert.equal(after.rrn,before.rrn+1);
  assert.equal(p.choose(0,undefined,old),false);assert.equal(p.reroll(old),false);
  assert.equal(p.facts().tick,t);
  const re=makeEndlessProduct({content:C,checkpoint:JSON.parse(JSON.stringify(p.checkpoint()))});
  assert.equal(re.offerToken(),token);assert.deepEqual(re.session.mode().offer,p.session.mode().offer);
  assert.equal(re.choose(0,undefined,token),true);assert.equal(p.choose(0,undefined,token),true);
  assert.deepEqual(re.facts(),p.facts());
  // Wrapper persists the previous arena timing cache into mode on checkpoint.
  // An offer restore retains these three historical fields in session.mode();
  // compare all other policy state and the actual BR checkpoint, not cache placement.
  const policyState=m=>{const {arenaTick,arenaN,arenaLost,...rest}=m;return rest;};
  assert.deepEqual(policyState(re.session.mode()),policyState(p.session.mode()));
  assert.deepEqual(re.checkpoint().battle,p.checkpoint().battle);
  assert.deepEqual(re.session.mode().ledger,p.session.mode().ledger);
});

test('B1 FINAL F01-03 slam permits exit and prevents re-entry until judgement',()=>{
  const b=battle({}, {troops:20});
  ok(b.command({kind:'enterArena',boss:'bboss:desert',x:0,dz:10,speed:.01,hp:100000}));
  let warn=null;
  for(let i=0;i<480&&!warn&&!b.result();i++){b.step({tx:0});warn=b.view().telegraphs.find(t=>t.source==='boss'&&t.role==='slam');}
  assert.ok(warn);
  const n=b.facts().n;
  run(b,40,{tx:4.4});
  assert.ok(b.view().squad.x>2);
  const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  const ticks=Math.ceil((warn.judgeAt-b.view().t)*60);
  const losses=[];
  for(let i=0;i<ticks;i++){b.step({tx:0});re.step({tx:0});losses.push(...b.cues().filter(c=>c.kind==='loss'&&c.cause==='boss'));}
  assert.equal(losses.length,0);assert.equal(b.facts().n,n);
  assert.ok(b.view().squad.x>0.5,'cannot move back into warned line');
  assert.deepEqual(re.checkpoint(),b.checkpoint());
});

test('B1 FINAL F11-06/F05-25 G02 generated late/king supplier retains learned bits and rage exception',()=>{
  function generatedArena(seg,rage,learn){
    const seed=531,screen=newEndless({seed,start:200,fire:12,build:2,unl:3});
    const lv=buildSegment(seed,seg,200,1,0,{bk:true,terrain:true,obs:true});
    Object.assign(screen,{L:lv.L,params:lv.params,bossHp:lv.bossHp,bossRef:lv.arrive,refFire:lv.fireE,refMul:lv.refMul});
    screen.endless.seg=seg;screen.endless.mut=Array(rage).fill('rage');
    if(learn!==undefined)screen.learn=learn;
    return {screen,cmd:arenaOf(C,screen)};
  }
  for(const seg of [6,7,12,13,18,19,24]){
    const {screen,cmd}=generatedArena(seg,2);
    const base=C.battle.require('bboss',cmd.boss).data.patterns.map(p=>p.role);
    const assigned=bossPatsAt(screen,seg,base);
    const d=bossDefinition(C,cmd.boss,cmd.extraPatterns,cmd.kingPatterns,cmd.patternUp);
    for(const {k,up} of assigned){
      assert.equal(cmd.patternUp[k],up);
      assert.equal(d.patterns.find(p=>p.role===k).up??0,up);
    }
    assert.equal(cmd.escortHp,Math.max(1,Math.round(BOSS_PAT.charge.hp*.1*dps(screen.bossRef,0,screen.refFire)*(screen.refMul||1))));
    assert.equal(cmd.lossReference,undefined);
    if(seg%6===0){
      assert.deepEqual(cmd.kingPatterns,generatedArena(seg,0).cmd.kingPatterns);
      assert.equal(cmd.extraPatterns,undefined);
      assert.deepEqual(d.phases.map(p=>p.below),[.75,.5,.25]);
    }else for(const role of base)assert.ok(d.patterns.some(p=>p.role===role));
    console.log('B1 FINAL G02 supplier',JSON.stringify({seg,extra:cmd.extraPatterns,king:cmd.kingPatterns,bits:cmd.patternUp,reference:screen.bossRef,escortHp:cmd.escortHp}));
  }
  const locked=generatedArena(13,2,[]).cmd;
  assert.ok(Object.keys(locked.patternUp).every(k=>k==='slam'));assert.equal(locked.extraPatterns,undefined);
  assert.equal(locked.patternUp.slam&1,0);
  // Use the exact generated arena command (only scale time/HP for isolation).
  let witness;
  for(let seg=13;seg<=23;seg++)if(seg%6){
    const a=generatedArena(seg,2);
    if((a.cmd.patternUp.charge??0)&2){witness=a;break;}
  }
  assert.ok(witness);
  const {cmd}=witness,b=battle({}, {troops:100,lossMul:.000001});
  ok(b.command({...cmd,dz:28,speed:.01,hp:100000}));
  let warn,saved,oldIds;
  for(let i=0;i<2400&&!warn&&!b.result();i++){
    oldIds=new Set(b.state().foes.active.map(x=>x.id));
    b.step({tx:0});warn=b.state().foes.boss?.tele.find(t=>t.kind==='charge');
  }
  assert.ok(warn,'actual late enhanced charge warning');
  saved=b.checkpoint();
  const escort=saved.foes.active.filter(f=>!oldIds.has(f.id)&&f.def==='bfoe:runner');
  assert.equal(escort.length,9);
  for(const f of escort)assert.equal(b.l2view().entity(f.l2).maxHp,cmd.escortHp);
  const drawn=b.view().telegraphs.find(t=>t.role==='charge');
  assert.ok(Math.abs(drawn.width-(2.2+2*BOSS_PAT.charge.ext2))<1e-9);
  assert.ok(drawn.length>20&&Math.abs(drawn.length-Math.hypot(warn.x-warn.ox,warn.z-warn.oz))<1e-8);
  assert.ok(Math.abs(warn.at-warn.goAt-BOSS_PAT.charge.dash)<1e-8);
  let early=0;
  while(b.view().t<warn.goAt+.12){b.step({tx:0});early+=b.cues().filter(c=>c.kind==='loss'&&c.cause==='boss').length;}
  assert.equal(early,0);assert.ok(b.view().boss.z<warn.oz&&b.view().boss.z>warn.dashZ);
  const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  let ram=null,spawns=0;
  for(let i=0;i<40&&!ram;i++){
    b.step({tx:0});re.step({tx:0});assert.deepEqual(re.cues(),b.cues());
    spawns+=b.cues().filter(c=>c.kind==='bossEscort').length;
    ram=b.cues().find(c=>c.kind==='bossRam');
  }
  assert.ok(ram&&ram.hit&&ram.z<3);assert.equal(spawns,0);assert.ok(b.view().t>=warn.at-1e-8);
  assert.deepEqual(re.checkpoint(),b.checkpoint());
  // Fork the very same generated 28m enhanced warning into a lateral dodge.
  const dodge=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(saved))});
  let miss=null,missLosses=0,mid=null,duplicates=0;
  for(let i=0;i<240&&!miss&&!dodge.result();i++){
    dodge.step({tx:4.4});
    if(mid){mid.step({tx:4.4});assert.deepEqual(mid.cues(),dodge.cues());}
    const c=dodge.cues();
    miss=c.find(x=>x.kind==='bossRam');
    missLosses+=c.filter(x=>x.kind==='loss'&&x.cause==='boss').length;
    duplicates+=c.filter(x=>x.kind==='bossEscort').length;
    if(!mid&&dodge.view().t>=warn.goAt+.1&&!miss)mid=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(dodge.checkpoint()))});
  }
  assert.ok(miss&&!miss.hit&&mid);assert.equal(missLosses,0);assert.equal(duplicates,0);
  assert.ok(Math.abs(miss.z-ram.z-BOSS_PAT.charge.near)<1e-8);
  assert.ok(Math.abs(miss.until-dodge.view().t-BOSS_PAT.charge.miss)<1e-8);
  assert.deepEqual(mid.checkpoint(),dodge.checkpoint());
  console.log('B1 FINAL V01 long enhanced dodge',JSON.stringify({length:drawn.length,miss,missLosses,duplicates}));
  console.log('B1 FINAL enhanced charge',JSON.stringify({seg:witness.screen.endless.seg,count:escort.length,hp:cmd.escortHp,width:drawn.width,length:drawn.length,dash:warn.at-warn.goAt,ram}));
});

test('B1 FINAL F05-26 fixed boss damage does not shrink with remaining troops; no legacy reference floor',()=>{
  const losses=[];
  for(const troops of [40,10,1]){
    const b=battle({}, {troops});
    ok(b.command({kind:'enterArena',boss:'bboss:desert',x:0,dz:10,speed:.01,hp:100000}));
    let warn;
    for(let i=0;i<480&&!warn&&!b.result();i++){b.step({tx:0});warn=b.view().telegraphs.find(t=>t.role==='slam');}
    assert.ok(warn);
    const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
    const n=b.facts().n,ticks=Math.ceil((warn.judgeAt-b.view().t)*60)+2;
    const hit=run(b,ticks,{tx:0}).filter(c=>c.kind==='loss'&&c.cause==='boss');
    const miss=run(re,ticks,{tx:4.4}).filter(c=>c.kind==='loss'&&c.cause==='boss');
    assert.equal(hit.length,1);assert.ok(hit[0].raw>0);assert.equal(b.facts().n,Math.max(0,n-hit[0].amount));
    assert.equal(miss.length,0);assert.equal(re.facts().n,n);
    losses.push({n,raw:hit[0].raw,after:b.facts().n,dodge:re.facts().n});
  }
  assert.ok(losses.every(x=>x.raw===losses[0].raw));assert.equal(losses.at(-1).after,0);
  console.log('B1 FINAL D00 fixed damage',JSON.stringify(losses));
});

test('B1 FINAL D03/D04 declaration uses common repeat and independent summon rows, not previous-attack flags',()=>{
  const desc=(id,role,u)=>bossDefinition(C,'bboss:'+id,undefined,undefined,{[role]:u}).patterns.find(x=>x.role===role);
  assert.equal(desc('city','wide',0).repeat,undefined);
  assert.equal(desc('city','wide',1).every,3);
  assert.equal(desc('city','wide',2).repeat.count,2);
  assert.equal(desc('city','wide',3).repeat.count,2);
  const wide=battle({}, {troops:200,lossMul:.000001});
  ok(wide.command({kind:'enterArena',boss:'bboss:city',x:0,dz:28,speed:.01,hp:100000,patternUp:{wide:2}}));
  const warnings=[], seen=new Set();
  for(let i=0;i<2400&&!wide.result()&&warnings.length<2;i++){
    wide.step({tx:warnings.length?4.4:-3});
    for(const t of wide.state().foes.boss.tele.filter(t=>t.role==='wide')){
      if(!seen.has(t.at)){seen.add(t.at);warnings.push({x:t.x,at:t.at,squad:wide.view().squad.x});}
    }
  }
  assert.equal(warnings.length,2);assert.ok(warnings.every(w=>w.x===w.squad));
  assert.ok(warnings[1].x>warnings[0].x+1);
  const observed=[];
  for(const up of [0,2]){
    const p=desc('snow','line',up),rows=up?2:1;
    assert.equal(p.line.rows,rows);
    const b=battle({}, {troops:200,lossMul:.000001});
    ok(b.command({kind:'enterArena',boss:'bboss:snow',x:0,dz:28,speed:.01,hp:100000,patternUp:{line:up}}));
    let count=null,warn,gaps;
    for(let i=0;i<2400&&!b.result();i++){
      b.step({tx:0});
      warn??=b.state().foes.boss.tele.find(t=>t.role==='line');
      if(b.cues().some(c=>c.kind==='pattern'&&c.ok&&c.pat===1)){
        const live=b.view().foes.filter(f=>f.def==='bfoe:grunt');
        count=live.length;
        const groups=new Map();
        for(const f of live){const slots=groups.get(f.z)??[];slots.push(Math.round((f.x-warn.ox+p.spread)*(p.count-1)/(2*p.spread)));groups.set(f.z,slots);}
        gaps=[...groups.values()].map(slots=>Array.from({length:p.count},(_,j)=>j).filter(j=>!slots.includes(j)));
        break;
      }
    }
    assert.equal(count,rows*(p.count-p.line.gaps));assert.equal(gaps.length,rows);
    assert.ok(gaps.every(g=>g.length===p.line.gaps&&g.every((j,i)=>j===g[0]+i)));
    observed.push({up,rows,count,gaps});
  }
  console.log('B1 FINAL D03 independent wide',JSON.stringify(warnings));
  console.log('B1 FINAL D03/D04 declared variants',JSON.stringify(observed));
});

// Isolate authored terrain bands rather than substituting hand-authored walls.
test('B1 FINAL F01-03/F04-12 generated maze blocks a closed crossing and admits its opening before a gate',()=>{
  const lv=findLevel(l=>l.lanes?.some(v=>v.k==='maze'&&v.open.length));
  const maze=lv.lanes.find(v=>v.k==='maze'&&v.open.length), [side,lo,hi]=maze.open[0];
  const p=projected(lv), shift=20-maze.z0;
  const walls=p.walls.filter(w=>w.z0>=maze.z0-1e-8&&w.z1<=maze.z1+1e-8).map(w=>({...w,z0:w.z0+shift,z1:w.z1+shift}));
  const w=walls.find(w=>Math.abs(w.z1-lo-shift)<1e-7);
  assert.ok(w&&w.z0<w.z1);
  const rows=p.rows.filter(r=>r.z>=maze.z0&&r.z<=maze.z1).map(r=>({...r,z:r.z+shift}));
  const b=battle({speed:lv.speed,rows,walls});let blocked=0,crossed=false,selected=null;
  for(let i=0;i<3000&&!b.result();i++){
    const z=b.view().squad.z, tx=z<w.z0+1?w.x-.65:w.x+.65;
    b.step({tx});const v=b.view().squad;
    if(b.cues().some(c=>c.kind==='blocked'))blocked++;
    if(v.z>=w.z0+1&&v.z<w.z1)assert.ok(v.x<w.x);
    if(v.z>=lo+shift&&v.z<=hi+shift&&v.x>w.x)crossed=true;
    for(const c of b.cues())if(c.kind==='gate'&&c.z>=hi+shift&&crossed&&!selected){
      selected=c;assert.equal(c.cell,side+1);
    }
    if(selected)break;
  }
  assert.ok(blocked>0&&crossed&&selected,JSON.stringify({blocked,crossed,selected}));
  const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  for(let i=0;i<30;i++){b.step({tx:w.x+.65});re.step({tx:w.x+.65});}
  assert.deepEqual(b.checkpoint(),re.checkpoint());
  console.log('B1 FINAL generated maze',JSON.stringify({side,lo,hi,blocked,selected}));
});

test('B1 FINAL F04-08 generated gaunt saws actually run before a selected gate',()=>{
  const lv=findLevel(l=>l.rows.some(r=>r.kind==='gaunt')),r=lv.rows.find(r=>r.kind==='gaunt'),p=projected(lv);
  const source=p.props.filter(x=>x.def==='bprop:saw'&&x.z<r.z&&r.z-x.z<30);
  assert.ok(source.length);
  const shift=40-r.z,props=source.map(x=>({...x,z:x.z+shift})),rows=p.rows.filter(x=>x.z===r.z).map(x=>({...x,z:40}));
  const b=battle({speed:lv.speed,props,rows});
  const target=rows[0].cells[1],tx=(target.x0+target.x1)/2;
  let saw=false,gate=null;
  for(let i=0;i<1200&&!gate&&!b.result();i++){
    b.step({tx});saw||=b.view().field.props.some(x=>x.def==='bprop:saw');
    gate=b.cues().find(c=>c.kind==='gate')??null;
  }
  assert.ok(saw&&gate);assert.equal(gate.cell,1);assert.equal(b.view().field.row,1);
  console.log('B1 FINAL generated gaunt',JSON.stringify({saws:props.length,gate,loss:b.view().losses.saw??0}));
});


// Actual owner receipt/claim path using an isolated generated campaign chunk.
// No crate HP, lane or reward is invented; high fire isolates the branch choice.
function chunkSession(lv,props,foes,divs,shift,runId){
  const level={...clone(lv),rows:[],props:props.map(p=>({...p,z:p.z+shift})),foes:foes.map(f=>({...f,z:f.z+shift})),
    divs:divs.map(d=>({...d,z0:d.z0+shift,z1:d.z1+shift})),lanes:[],saws:[],rocks:[],mines:[],pads:[],winds:[],fires:[],
    arenaZ:Math.max(...props.map(p=>p.z+shift),...divs.map(d=>d.z1+shift))+80};
  return createCampaignSession({content:C,level,runId,biome:biomeOf(lv.L).id,bossGap:BOSS_GAP,start:200,fire:100,weapon:'rifle'});
}
test('B1 FINAL F04-03 generated key and rival crates open on their respective lanes once',()=>{
  const lv=findLevel(l=>l.props.some(p=>p.key&&l.props.some(q=>q.id!==p.id&&q.z===p.z&&q.kind==='crate'&&q.reward?.type==='men')));
  const key=lv.props.find(p=>p.key&&lv.props.some(q=>q.id!==p.id&&q.z===p.z&&q.kind==='crate'&&q.reward?.type==='men'));
  const rival=lv.props.find(q=>q.id!==key.id&&q.z===key.z&&q.kind==='crate'&&q.reward?.type==='men');
  for(const target of [key,rival]){
    const p=chunkSession(lv,[key,rival],[],[],45-key.z,'key-'+target.id),tx=(target.x0+target.x1)/2;
    for(let i=0;i<1200&&p.view().squad.z<50&&!p.result();i++)p.step({tx});
    const receipts=p.view().rewards;
    assert.equal(receipts.length,1,JSON.stringify({target:target.id,receipts}));
    assert.equal(receipts[0].key,'campaign:prop:'+target.id);assert.equal(receipts[0].claimed,true);
    const re=restoreCampaignSession({content:C,checkpoint:JSON.parse(JSON.stringify(p.checkpoint()))});
    for(let i=0;i<30;i++){p.step({tx});re.step({tx});}
    assert.deepEqual(p.checkpoint(),re.checkpoint());assert.equal(re.view().rewards.length,1);
    console.log('B1 FINAL key choice',JSON.stringify({target:target.reward.type,receipts}));
  }
});
test('B1 FINAL F04-11 generated fork safe path skips reward, risk path earns it',()=>{
  const lv=findLevel(l=>l.divs?.some(d=>d.wall&&l.props.some(p=>p.id===d.wall)&&l.props.some(p=>p.fork&&p.kind==='crate'&&p.z>=d.z0&&p.z<=d.z1)));
  const d=lv.divs.find(d=>d.wall&&lv.props.some(p=>p.id===d.wall)&&lv.props.some(p=>p.fork&&p.kind==='crate'&&p.z>=d.z0&&p.z<=d.z1));
  const wall=lv.props.find(p=>p.id===d.wall),crate=lv.props.find(p=>p.fork&&p.kind==='crate'&&p.z>=d.z0&&p.z<=d.z1);
  const foes=lv.foes.filter(f=>f.z>=d.z0&&f.z<=d.z1);
  for(const risk of [false,true]){
    const p=chunkSession(lv,[wall,crate],foes,[d],30-d.z0,'fork-'+risk);
    const tx=(crate.x0+crate.x1)/2*(risk?1:-1);
    for(let i=0;i<1800&&p.view().squad.z<d.z1+30-d.z0+4&&!p.result();i++)p.step({tx});
    const receipts=p.view().rewards;
    assert.equal(receipts.length,risk?1:0,JSON.stringify({risk,receipts}));
    if(risk){assert.equal(receipts[0].key,'campaign:prop:'+crate.id);assert.equal(receipts[0].claimed,true);}
    assert.ok(p.view().squad.z>=d.z1+30-d.z0);assert.ok(p.facts().n>0);
    console.log('B1 FINAL fork',JSON.stringify({risk,receipts,n:p.facts().n}));
  }
});


test('B1 FINAL F10-03 generated rich reward changes the eligible card, lean does not guarantee rarity',()=>{
  let witness;
  for(let seed=1;seed<=120&&!witness;seed++){
    const seg=2;if(segMood(seed,seg)!=='rich')continue;
    const s=newEndless({seed,start:200,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']});
    Object.assign(s.endless,{seg,mood:'rich',offer:[{k:'gun',n:1}]});
    const lean=clone(s);lean.endless.mood='lean';
    assert.equal(rerollCards(s),true);assert.equal(rerollCards(lean),true);
    const i=s.endless.offer.findIndex(c=>c.rich===1);
    if(i>=0){witness={seed,seg,i,rich:s.endless.offer[i],lean:lean.endless.offer[i]};}
  }
  assert.ok(witness);assert.equal(witness.rich.n,2);assert.equal(witness.lean.n,1);
  assert.equal(witness.rich.k,witness.lean.k);assert.equal(witness.lean.rich,undefined);
  console.log('B1 FINAL mood rarity',JSON.stringify(witness));
});

test('B1 FINAL F07-06/F11-02 full ammo swap and actual rarity card selection issue BR modifiers',()=>{
  const screen=newEndless({seed:531,start:200,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost'],supply:{revive:true}});
  screen.endless.fx={pierce:2,frost:3};
  const p=makeEndlessProduct({content:C,screen,runId:'s9-ammo-choice'});
  for(let i=0;i<6000&&p.facts().phase!=='offer'&&!p.session.result();i++)p.step(campaignBotInput(p.screen));
  assert.equal(p.facts().phase,'offer',JSON.stringify(p.facts()));
  const cp=p.checkpoint();
  assert.ok(cp.mode.policy.endless.fx.pierce&&cp.mode.policy.endless.fx.frost);
  // Actual generated offer state; fix only the chosen card's rarity and type
  // to isolate the same legal selection for the three branches.
  for(const n of [1,2,3]){
    const fixture=clone(cp),card={k:'fx',a:'rapid',n};
    fixture.mode.offer.options[0].card=card;fixture.mode.policy.endless.offer[0]=card;
    const branch=makeEndlessProduct({content:C,checkpoint:fixture});
    const token=branch.offerToken();assert.equal(branch.choose(0,'pierce',token),true);
    const save=branch.checkpoint(),fx=save.mode.policy.endless.fx;
    assert.equal(fx.pierce,undefined);assert.ok(fx.frost>0);assert.equal(fx.rapid,1);
    assert.equal(Object.values(fx).filter(v=>v>0).length,2);
    const enh=save.mode.policy.endless.bld.enh?.rapid;
    assert.equal(enh?.r??0,n===2?1:0);assert.equal(enh?.l??0,n===3?1:0);
    for(const [rank,expect] of [['rare',n===2],['legend',n===3]]){
      for(const mod of productBindings['enh:rapid.'+rank])assert.equal(save.battle.mods.some(m=>m.mod===mod),expect);
    }
    for(const mod of productBindings['ammo:pierce'])assert.ok(!save.battle.mods.some(m=>m.mod===mod));
    const resume=makeEndlessProduct({content:C,checkpoint:JSON.parse(JSON.stringify(save))});
    assert.deepEqual(resume.checkpoint(),save);assert.equal(resume.choose(0,'pierce',token),false);
    for(let i=0;i<60;i++){branch.step({tx:0});resume.step({tx:0});}
    assert.deepEqual(branch.checkpoint(),resume.checkpoint());
    console.log('B1 FINAL ammo rarity',JSON.stringify({n,fx,enh,mods:save.battle.mods.filter(m=>m.src.includes('enh:rapid'))}));
  }
});


test('B1 FINAL F08-03 actual lost campaign sessions count to three, supported win caps stars and preserves receipt semantics',()=>{
  const source=prepareLevel(1,1),level={...clone(source),rows:[],foes:[],props:[],saws:[],divs:[],lanes:[],pads:[],winds:[],fires:[],rocks:[],mines:[],arenaZ:1};
  const play=(runId,start,fire)=>{
    const p=createCampaignSession({content:C,level,runId,biome:biomeOf(level.L).id,bossGap:BOSS_GAP,start,fire,weapon:'rifle'});
    for(let i=0;i<12000&&!p.result();i++)p.step({tx:0});
    assert.ok(p.result(),JSON.stringify(p.facts()));
    return p;
  };
  const terms=(support=false,receipt=false)=>({par:source.par,support,receipt,coinPct:0,joyPct:0,coinMultiplier:1,
    activity:{spGot:0,heroUses:0,spUp:0,flips:0},deck:[],runLead:null,anyInput:true});
  let progress=createProgress();
  for(let i=1;i<=3;i++){
    const p=play('s9-three-loss-'+i,1,0);
    assert.equal(p.result().outcome,'lost');
    const f=p.settlementFacts(),plan=planCampaignSettlement(progress,f,terms());
    assert.equal(plan.ok,true,JSON.stringify(plan));
    progress=plan.progress;assert.equal(progress.fails[1],i);
    assert.equal(progress.fails[1]>=3,i===3);
  }
  const own={start:12,fire:100},aid=supportFor(source,own);
  assert.ok(aid>0);
  const p=play('s9-help-win',own.start+aid,own.fire),f=p.settlementFacts();
  assert.equal(p.result().outcome,'won');assert.equal(p.result().troops.start,own.start+aid);
  const paid=planCampaignSettlement(progress,f,terms(true));
  assert.equal(paid.ok,true,JSON.stringify(paid));assert.equal(paid.result.stars,1);
  assert.equal(paid.progress.stars[1],1);assert.equal(paid.progress.fails[1],0);
  const duplicate=planCampaignSettlement(paid.progress,f,terms(true,true));
  assert.equal(duplicate.already,true);assert.equal(duplicate.steps.length,0);
  const previous=clone(progress);previous.stars[1]=3;
  assert.equal(planCampaignSettlement(previous,f,terms(true)).progress.stars[1],3);
  console.log('B1 FINAL three-loss help',JSON.stringify({aid,start:p.result().troops.start,end:p.result().troops.end,stars:paid.result.stars}));
});


// Independent review V01: the damage threshold is a warning-period counter,
// not a way to cancel an already committed movement. Keep the real BR/L2
// attack pipeline and compare JSON-restored execution, without injecting HP.
test('B1 FINAL V01 long charge damage after motion starts cannot block the committed dash',()=>{
  let witness=null;
  for(const attackMul of [.48,1,2,4,8,16,32]){
    const b=battle({}, {attackMul,troops:1,cap:1000,lossMul:.000001,weapon:'bweapon:shotgun'});
    ok(b.command({kind:'enterArena',boss:'bboss:park',x:0,dz:28,speed:.01,hp:1000,patternUp:{charge:1}}));
    let warn=null,started=false,re=null,ram=null,stagger=0,spawns=0;
    for(let i=0;i<1800&&!b.result();i++){
      b.step({tx:0});
      if(re){re.step({tx:0});assert.deepEqual(re.cues(),b.cues());}
      warn??=b.state().foes.boss?.tele.find(x=>x.kind==='charge');
      if(!warn)continue;
      if(!started&&b.view().t>=warn.goAt+.02){
        if(!b.state().foes.boss?.tele.some(t=>t.kind==='charge'))break;
        assert.ok(warn.extent.length>20&&b.view().boss.z<warn.oz);
        started=true;
        ok(b.command({kind:'grantTroops',n:999,why:'test'}));
        ok(b.command({kind:'setWeapon',weapon:'bweapon:rifle'}));
        re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
      }
      if(!started)continue;
      const c=b.cues();
      stagger+=c.filter(x=>x.kind==='bossStagger'&&x.reason==='charge-block').length;
      spawns+=c.filter(x=>x.kind==='bossEscort').length;
      ram=c.find(x=>x.kind==='bossRam');
      if(ram||!b.state().foes.boss?.tele.some(t=>t.kind==='charge'))break;
    }
    const hp=b.view().boss?.hp??0,delta=warn?warn.hpAtWarn-hp:0;
    console.log('B1 FINAL V01 late damage probe',JSON.stringify({attackMul,started,delta,hp,ram,stagger,spawns}));
    if(started&&hp>0&&delta>=1000*BOSS_PAT.charge.block){
      assert.ok(ram?.hit,'must complete despite threshold damage after motion begins');
      assert.equal(stagger,0);assert.equal(spawns,0);
      assert.deepEqual(re.checkpoint(),b.checkpoint());
      witness={attackMul,delta,hp,ram};break;
    }
  }
  assert.ok(witness,'actual post-start threshold damage witness required');
  console.log('B1 FINAL V01 late damage',JSON.stringify(witness));
});

// Independent review V02: compare damage specifically from the second
// common repeat activation (other boss abilities may overlap that tick).
test('B1 FINAL V02 second independent wide warning resolves to real hit or dodge',()=>{
  const b=battle({}, {troops:200});
  ok(b.command({kind:'enterArena',boss:'bboss:city',x:0,dz:10,speed:.01,hp:100000,patternUp:{wide:2}}));
  const seen=new Set();let first=null,second=null,cp=null;
  for(let i=0;i<1800&&!b.result()&&!second;i++){
    b.step({tx:0});
    for(const t of b.state().foes.boss.tele.filter(t=>t.role==='wide')){
      if(seen.has(t.at))continue;
      seen.add(t.at);
      if(!first)first=t;else{second=t;cp=b.checkpoint();}
    }
  }
  assert.ok(first&&second&&cp&&second.at>first.at);
  const source=cp.foes.boss.l2,ab=second.ability,pat=second.pat;
  const damage=p=>p.l2view().ledger()[source]?.byAbility?.[ab]?.portDamage??0;
  const initial=damage(b);
  assert.ok(initial>0,'first wide actually hit');
  function resolve(tx){
    const p=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(cp))});
    const re=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(cp))});
    let resolved=false,loss=[];
    for(let i=0;i<240&&!p.result();i++){
      p.step({tx});re.step({tx});assert.deepEqual(p.cues(),re.cues());
      const c=p.cues();if(c.some(x=>x.kind==='pattern'&&x.pat===pat&&x.ok)){
        resolved=true;loss=c.filter(x=>x.kind==='loss'&&x.cause==='boss');break;
      }
    }
    assert.ok(resolved);assert.deepEqual(p.checkpoint(),re.checkpoint());
    return {delta:damage(p)-initial,loss,n:p.facts().n};
  }
  const hit=resolve(0),miss=resolve(4.4);
  assert.ok(hit.delta>0&&hit.loss.some(x=>x.amount>0),'second wide actual damage');
  assert.equal(miss.delta,0,'second wide actual avoidance');
  console.log('B1 FINAL V02 second wide',JSON.stringify({firstDamage:initial,hit,miss}));
});
