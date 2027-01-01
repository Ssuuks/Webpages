// CD-BAL 3·4단계: 무한모드 첫 보스 0.7, 추적 세기 1, 적 공격력 성장(무한모드 전용).
import test from 'node:test';
import assert from 'node:assert/strict';
import {newEndless,trimT,ENDLESS} from '../../assets/core.js';
import {makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {createSquad,periodicHealRate} from '../../assets/battle/squad.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {campaignBotInput} from '../../assets/battle/campaign-view.js';
import {ENDLESS_ATTACK_GROWTH as G,endlessAttackMul,PURSUIT_MODE_SCALE} from '../../assets/catalog/battle-foes.js';
const content=await createProductBattleContent();
const atk=def=>content.battle.require('bfoe',def).data.attack;
const run=(seed=1001,growthV3=true)=>makeEndlessProduct({content,runId:'cd-bal-'+seed+(growthV3?'':'-legacy'),growthV3,
  screen:newEndless({seed,start:64,fire:10,hero:{id:'mungchi',lv:5},build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']})});
const stageFoes=p=>{const b=p.checkpoint().battle;return (b.field.stage??b.config.stage).foes;};

test('CD-BAL defaults: V3 first boss 0.7 (others 0.85), V3 endless pursuit 1, non-V3 endless and campaign 0.7, attack growth from segment 2',()=>{
  assert.equal(ENDLESS.bossMul0,0.85);assert.equal(ENDLESS.bossFirstV3,0.7);
  assert.deepEqual({...PURSUIT_MODE_SCALE},{campaign:0.7,endless:0.7,endlessV3:1,raid:1});
  assert.equal(G.from,2);assert.ok(G.share>0&&G.share<0.2);
});
test('CD-BAL attack growth: never below 1x, no growth in segment 1, linear in the reference troops after',()=>{
  assert.equal(endlessAttackMul(1,1e6),1);
  assert.equal(endlessAttackMul(2,1),1);
  const ref=1000;assert.ok(Math.abs(endlessAttackMul(2,ref)-G.share*ref/G.base)<1e-12);
  assert.ok(Math.abs(endlessAttackMul(7,2*ref)-2*endlessAttackMul(7,ref))<1e-9);
});
const toSeg2=p=>{for(let i=0;i<60*400&&p.screen.endless.seg<2&&!p.result();i++){if(p.facts().phase==='offer'){p.choose(0);continue;}p.step(campaignBotInput(p.screen));}};
test('CD-BAL endless stage: segment 1 keeps catalog attack; segment 2 foes carry the scaled attack for min(start troops, T(k))',()=>{
  const p=run();
  for(const f of stageFoes(p))assert.equal(f.attack,undefined,'segment 1 has no override');
  for(let i=0;i<60*400&&p.screen.endless.seg<2&&!p.result();i++){if(p.facts().phase==='offer'){p.choose(0);continue;}p.step(campaignBotInput(p.screen));}
  assert.equal(p.screen.endless.seg,2,'reached segment 2');
  const n=p.view().n, mul=endlessAttackMul(2,Math.min(n,trimT(2)));
  const foes=stageFoes(p);assert.ok(foes.length>0);
  for(const f of foes)assert.ok(Math.abs(f.attack-atk(f.def)*Math.max(1,mul))<1e-9,f.def);
  // Same seed, same input -> same stage (deterministic, no new saved state).
  const q=run();for(let i=0;i<60*400&&q.screen.endless.seg<2&&!q.result();i++){if(q.facts().phase==='offer'){q.choose(0);continue;}q.step(campaignBotInput(q.screen));}
  assert.deepEqual(stageFoes(q),foes);
});

test('CD-BAL scope: only V3 endless changes; the first V3 boss is 0.7/0.85 of the generated HP, segment 2 boss and non-V3 runs keep it',()=>{
  const v3=run(1001,true), legacy=run(1001,false);
  const arena=p=>p.checkpoint().mode.arena;
  assert.ok(Math.abs(arena(v3).hp-v3.screen.bossHp*0.7/0.85)<1e-9);
  assert.equal(arena(legacy).hp,legacy.screen.bossHp);
  assert.equal(v3.checkpoint().battle.config.mode.pursuit,1);
  assert.equal(legacy.checkpoint().battle.config.mode.pursuit,0.7);
  toSeg2(legacy);assert.equal(legacy.screen.endless.seg,2);
  for(const f of stageFoes(legacy))assert.equal(f.attack,undefined,'non-V3 attack unchanged');
  toSeg2(v3);assert.equal(arena(v3).hp,v3.screen.bossHp,'segment 2 boss keeps bossMul0');
});

// ---------- CD-BAL product scope and preset balance (V3 new 1st-cycle campaign + new endless) ----------
import {prepareLevel,BOSS_GAP,parFor,starGoals} from '../../assets/core.js';
import {C1_LEVELS,GROWTH_V3_CAMPAIGN_END,growthV3Stage} from '../../assets/c1.js';
import {campaignGrowthV3,campaignLaunchOptions} from '../../assets/mode/campaign.js';
import {createCampaignSession,GROWTH_CAMPAIGN_REFERENCE,GROWTH_CAMPAIGN_PAR_CAP,campaignGrowthReference} from '../../assets/battle/campaign-session.js';
import {endlessAttackGrade} from '../../assets/battle/endless-product.js';
import {GROWTH_ENCOUNTER_MAX,growthEncounterScale} from '../../assets/battle/forces.js';
import {HERO_BASIC_BUDGET,heroBasicBudget,heroDps} from '../../assets/battle/growth.js';
import {onPort} from '../../assets/battle/field.js';

test('CD-BAL scope: V3 launches for every new main-story sortie of chapters 1 and 2; learning, patrol and attract stay legacy',()=>{
  // APPROVED-DIFF (2026-12-22, user decision): the V3 campaign covers all of C01 (115) and C02 (90); before it was C01 L1–35.
  assert.deepEqual({...GROWTH_V3_CAMPAIGN_END},{1:115,2:90});assert.equal(GROWTH_V3_CAMPAIGN_END[1],C1_LEVELS);
  for(let L=1;L<=115;L++)assert.equal(campaignGrowthV3({cycle:1,L}),true,'C01 L'+L);
  for(let L=1;L<=90;L++)assert.equal(campaignGrowthV3({cycle:2,kind:'campaign',L}),true,'C02 L'+L);
  for(const [cycle,L] of [[1,0],[1,116],[2,91],[3,1],[1,1.5]])assert.equal(growthV3Stage(L,cycle),false,cycle+':'+L);
  assert.equal(campaignLaunchOptions({start:12,fire:0},{cycle:1,L:36}).growthV3,true);
  assert.equal(campaignLaunchOptions({start:12,fire:0},{cycle:2,kind:'campaign',L:36}).growthV3,true);
  for(const cycle of [2,3])assert.equal(campaignGrowthV3({cycle,L:3}),false,'learning/patrol '+cycle);
  assert.equal(campaignGrowthV3({cycle:1,kind:'attract',L:3}),false);
  assert.equal(campaignLaunchOptions({start:12,fire:0},{cycle:1,L:2}).growthV3,true);
  assert.equal(campaignLaunchOptions({start:12,fire:0},{cycle:2,L:2}).growthV3,false);
});

const camp=(growthV3,L=3)=>{const level=prepareLevel(L);return createCampaignSession({content,level,runId:'cdbal-'+L,biome:'desert',bossGap:BOSS_GAP,
  star3Troops:starGoals(parFor(level),level).three,start:20,growthV3});};
const smg=content.battle.require('bsquad','bsquad:main').data.weapon;
test('CD-BAL campaign reference: V3 campaign uses min(par, GROWTH_CAMPAIGN_PAR_CAP) × GROWTH_CAMPAIGN_REFERENCE; the conversion never exceeds GROWTH_ENCOUNTER_MAX',()=>{
  assert.equal(GROWTH_CAMPAIGN_REFERENCE,0.7);assert.equal(GROWTH_ENCOUNTER_MAX,1);assert.equal(GROWTH_CAMPAIGN_PAR_CAP,150);
  assert.equal(camp(true,3).checkpoint().battle.config.mode.growthV3,Math.round(prepareLevel(3).par*0.7));
  // CD-BAL 6 APPROVED-DIFF: a multiplier-gate stage (L13 par > cap) reads the capped reference (105), not its golden end troops,
  // so its foes are converted below their authored HP instead of keeping them (previous contract: raw scale > 1 at L13).
  assert.ok(prepareLevel(13).par>GROWTH_CAMPAIGN_PAR_CAP);
  const ref=camp(true,13).checkpoint().battle.config.mode.growthV3;
  assert.equal(ref,campaignGrowthReference(prepareLevel(13).par));assert.equal(ref,105);
  const authoredFoe=(s)=>{for(let i=0;i<600&&!s.checkpoint().battle.l2.entities.some(e=>e.label==='foe');i++)s.step({tx:0});
    return s.checkpoint().battle.l2.entities.find(e=>e.label==='foe').maxHp;};
  assert.ok(authoredFoe(camp(true,13))<authoredFoe(camp(false,13)));
  // Every V3 campaign stage (chapter 1) now converts below authored HP; the runtime cap stays the guard for a larger reference.
  for(let L=1;L<=C1_LEVELS;L++)assert.ok(growthEncounterScale(content,campaignGrowthReference(prepareLevel(L).par),smg)<GROWTH_ENCOUNTER_MAX,'L'+L);
  assert.ok(growthEncounterScale(content,1000,smg)>GROWTH_ENCOUNTER_MAX);
  assert.equal(campaignGrowthReference(1),1);assert.equal(campaignGrowthReference(0),1);
});
test('CD-BAL V3 conversion covers field props and gate shot thresholds (1 outside V3)',()=>{
  const prop=s=>{for(let i=0;i<400;i++)s.step({tx:0});return s.checkpoint().battle.l2.entities.find(e=>e.label==='prop').maxHp;};
  const v3=camp(true,3), legacy=camp(false,3);
  const scale=Math.min(1,growthEncounterScale(content,v3.checkpoint().battle.config.mode.growthV3,smg));
  assert.ok(scale<1);
  assert.ok(Math.abs(prop(v3)-prop(legacy)*scale)<1e-9);
  const gateCtx=encounterHpScale=>({encounterHpScale,cue(){},stage:{rows:[{z:10,cells:[{value:0,shot:{per:10,step:1,cap:9}}]}]},
    st:{field:{gates:[{l2:7,row:0,cell:0,v:0,acc:0}]},stats:{activity:{flips:0}}}});
  const legacyGate=gateCtx(undefined), v3Gate=gateCtx(0.5);
  onPort(legacyGate,{tgt:7,amount:10});onPort(v3Gate,{tgt:7,amount:10});
  assert.equal(legacyGate.st.field.gates[0].v,1);assert.equal(v3Gate.st.field.gates[0].v,2);
});
test('CD-BAL endless attack growth: elite/king segments divide out their HP/count threat (ENDLESS.threat × ENDLESS.wave)',()=>{
  assert.equal(endlessAttackGrade(1),1);
  assert.ok(Math.abs(endlessAttackGrade(3)-1/(ENDLESS.threat.hard*ENDLESS.wave.hard))<1e-12);
  assert.ok(Math.abs(endlessAttackGrade(6)-1/(ENDLESS.threat.super*ENDLESS.wave.super))<1e-12);
  assert.equal(endlessAttackGrade(7),1);
  assert.ok(Math.abs(endlessAttackMul(6,1000,G,endlessAttackGrade(6))-G.share*1000/G.base*endlessAttackGrade(6))<1e-9);
});
test('CD-BAL hero presets: canonical basic budgets preserve original exact assembly arithmetic',()=>{
  assert.deepEqual({...HERO_BASIC_BUDGET},{'bhero:nabi':27,'bhero:newt':32,'bhero:puppy':8});
  assert.equal(heroBasicBudget('bhero:mungchi'),20);
  for(const [captain,role,factor] of [['bhero:nabi','attack',1.5],['bhero:newt','defense',2],['bhero:puppy','operations',0.4]]){
    for(const n of [0,1,55,100,500,12000])for(const peak of [n,n+10,n+100])for(const cards of [0,1,3])for(const grade of [1,1.18,1.5]){
      const base=role==='attack'?(9*n+9*peak)/100:role==='defense'?(4*n+12*peak)/100:n/5;
      const before=n?(base+(role==='operations'?n:peak)*cards/10)*grade*factor:0;
      assert.equal(heroDps({n,peak,captain,cards,grade}),before);
    }
  }
});

test('CD-BAL endless: crates opened in the same tick are claimed one by one (no rejected hook, no blocked run)',()=>{
  // Seed found by the CD-BAL hero sweep: two crates in one tick used to plan the same ammo swap twice -> unknown-mod.
  const p=makeEndlessProduct({content,runId:'cdbal-crates',growthV3:true,
    screen:newEndless({seed:1029,start:64,fire:10,hero:{id:'newt',lv:5},build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']})});
  for(let i=0;i<24400&&!p.result();i++){if(p.facts().phase==='offer'){p.choose(0);continue;}p.step(campaignBotInput(p.screen));}
  assert.equal(p.facts().hookRejected,0);
});
test('CD-BAL test sortie isolation: ?v3=1 opens only in the Test Lab memory profile, never on the product save',async()=>{
  const fs=await import('node:fs');
  const product=await import('../../assets/app/product.js');
  assert.equal(product.ISOLATED_PROFILE,false,'the product port writes the real save');
  const lab=fs.readFileSync(new URL('../../testlab/town.js',import.meta.url),'utf8');
  assert.match(lab,/export const ISOLATED_PROFILE = true;/,'the Test Lab memory port marks itself isolated');
  const map=fs.readFileSync(new URL('../../testlab/town.html',import.meta.url),'utf8');
  assert.match(map,/"\.\/assets\/main\.js":\{"\.\/assets\/app\/product\.js":"\.\/testlab\/town\.js"\}/,'Lab main.js resolves the memory port');
  const main=fs.readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  assert.match(main,/import \{[^}]*\bISOLATED_PROFILE\b[^}]*\} from '\.\/app\/product\.js';/);
  assert.match(main,/const endlessV3Test=\(\)=>\{if\(!ISOLATED_PROFILE\)return false;/,'product page ignores ?v3=1');
  assert.equal((main.match(/endlessV3Test\(\)/g)??[]).length,2,'every 64/10 test-sortie use goes through the guarded check');
});
test('CD-BAL 6 growth pace: campaign grows +10% per 5 eligible kills / 100 m; endless and every other mode keep the CG-01 +5% per 100 kills / 10 m; both cap at +100%',async()=>{
  const {GROWTH_PACE,growthPace,growthStep,growthMultiplier,growthFacts,maxGrowthStep,KILLS_PER_STEP,DISTANCE_MM_PER_STEP,MAX_GROWTH_BONUS_PCT}=await import('../../assets/battle/growth.js');
  assert.deepEqual({...GROWTH_PACE.default},{kills:KILLS_PER_STEP,mm:DISTANCE_MM_PER_STEP,pct:5});
  assert.deepEqual({...GROWTH_PACE.campaign},{kills:5,mm:100000,pct:10});
  for (const pace of Object.values(GROWTH_PACE)) {
    assert.ok(Number.isInteger(pace.kills)&&Number.isInteger(pace.mm)&&Number.isInteger(pace.pct),'whole numbers only');
    assert.equal(maxGrowthStep(pace)*pace.pct,MAX_GROWTH_BONUS_PCT);
  }
  assert.equal(maxGrowthStep(),20);
  for (const kind of ['endless','raid','defense',undefined,'toString']) assert.equal(growthPace(kind),GROWTH_PACE.default,String(kind));
  assert.equal(growthPace('campaign'),GROWTH_PACE.campaign);
  const c=GROWTH_PACE.campaign;
  assert.deepEqual([4,5,9,10,24,25,49,50,500].map(k=>growthStep('attack',k,0,c)),[0,1,1,2,4,5,9,10,10]);
  assert.deepEqual([99999,100000,616000,5e6].map(mm=>growthStep('defense',0,mm,c)),[0,1,6,10]);
  assert.equal(growthStep('support',99,1e6,c),0);
  assert.equal(growthMultiplier(10,c),2);assert.equal(growthMultiplier(20),2);assert.equal(growthMultiplier(1,c),1.1);assert.equal(growthMultiplier(1),1.05);
  const facts=(kills,pace)=>growthFacts({eligibleKills:kills,priorMm:0,originZ:0,highZ:0},{segmentPeak:10},'bhero:fox',pace);
  assert.deepEqual([facts(25,c).bonusPct,facts(50,c).capped,facts(45,c).capped],[50,true,false]);
  assert.deepEqual([facts(100).bonusPct,facts(2000).capped],[5,true]);
  assert.equal(growthStep('attack',99,0),0);assert.equal(growthStep('attack',100,0),1);
  assert.equal(growthStep('defense',0,9999),0);assert.equal(growthStep('defense',0,10000),1);
});
test('CD-BAL 6 P02: a V3 campaign sortie launches on P02 (L27) with the capped reference; the runtime refuses V3 past the chapter end',()=>{
  const s=camp(true,27);
  assert.equal(s.checkpoint().battle.config.mode.growthV3,campaignGrowthReference(prepareLevel(27).par));
  assert.equal(s.checkpoint().battle.config.mode.growthV3,105);
  for(let i=0;i<120;i++)s.step({tx:0});
  assert.equal(s.result(),null);
  assert.equal(camp(true,C1_LEVELS).checkpoint().battle.config.mode.level,115);
  assert.throws(()=>camp(true,C1_LEVELS+1),/growthV3/);
  assert.equal(camp(false,C1_LEVELS+1).checkpoint().battle.config.mode.growthV3,undefined);
});

// ---------- 2026-12-22: chapter 2 on V3, 으뜸 · 딸깍 growth, grant reference and support ----------
import {prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {PETS,starPetLv} from '../../assets/roster.js';
import {crowdBonusPct} from '../../assets/battle/growth.js';
import {restoreCampaignSession} from '../../assets/battle/campaign-session.js';

test('C02 V3: a chapter 2 sortie carries its own par reference, converts its foes and resumes; the chapter end is guarded',()=>{
  const c02=(L,growthV3,over={})=>{const level={...prepareC02CampaignLevel(L),...over};return createCampaignSession({content,level,runId:'c02-'+L,biome:level.mapId,
    bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,start:60,fire:20,hero:{id:'eutteum',lv:5},growthV3});};
  for(const L of [1,41,90]){
    const s=c02(L,true),mode=s.checkpoint().battle.config.mode;
    assert.equal(mode.cycle,2);assert.equal(mode.growthV3,campaignGrowthReference(prepareC02CampaignLevel(L).par),'L'+L);
    for(let i=0;i<120;i++)s.step({tx:0});
    const back=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
    for(let i=0;i<60;i++){s.step({tx:0});back.step({tx:0});}
    assert.deepEqual(back.view(),s.view());
  }
  assert.equal(c02(1,false).checkpoint().battle.config.mode.growthV3,undefined);
  assert.throws(()=>c02(90,true,{L:91}),/growthV3/);
});
const endless=(hero,pets,seed=1001)=>makeEndlessProduct({content,runId:'heroes-'+seed,growthV3:true,
  screen:newEndless({seed,start:64,fire:10,hero:{id:hero,lv:5},...(pets?{pets}:{}),build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']})});
const play=(p,until)=>{const rests=[];for(let i=0;i<60*420&&!p.result()&&!until(p);i++){
  if(p.facts().phase==='offer'){const e=p.screen.endless;if(rests.at(-1)?.seg!==e.seg)rests.push({seg:e.seg,...e.trim});p.choose(0);continue;}
  p.step(campaignBotInput(p.screen));}return rests;};
test('짤랑·딸깍 skill: the grant is a share of the troops now in every mode and equals the shown number',()=>{
  const share=id=>{const a=content.battle.require('bhero','bhero:'+id).data.actions[0];assert.equal(a.of,'current');return a.fractionByLevel;};
  assert.deepEqual(share('puppy'),share('click'));assert.deepEqual([share('click')[0],share('click')[9]],[0.08,0.197]);
  for(const id of ['puppy','click']){
    const p=endless(id);let grown=0;
    for(const seg of [1,3]){
      play(p,x=>x.screen.endless.seg===seg&&x.facts().phase==='run');
      assert.equal(p.view().hero.skillGain,Math.floor(p.view().n*share(id)[4]),id+' segment '+seg);
      assert.ok(p.view().hero.skillGain>grown);grown=p.view().hero.skillGain;
    }
    while(!p.facts().hero.ready)p.step({tx:0});
    const gained=p.view().ledger.gained,shown=p.view().hero.skillGain;p.step({tx:0,skill:true});
    assert.ok(p.view().ledger.gained-gained>=shown);
  }
  const level=prepareLevel(40),c=createCampaignSession({content,level,runId:'click-c',biome:'city',bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,start:50,hero:{id:'click',lv:1},growthV3:true});
  assert.equal(c.view().hero.skillGain,4);
  assert.equal(endless('nabi').view().hero.skillGain,undefined);
});
test('딸깍 crowd bonus: whole percent, 0 at the reference, full at four times, none for other captains',()=>{
  const crowd=content.battle.require('bhero','bhero:click').data.crowd;
  assert.deepEqual([50,100,250,399,400,9999].map(n=>crowdBonusPct(crowd,n,100)),[0,0,25,49,50,50]);
  assert.equal(crowdBonusPct(undefined,400,100),0);
  const p=endless('click');play(p,x=>x.view().n>=130);
  const g=p.session.growth();assert.equal(g.role,'operations');assert.equal(g.bonusPct,crowdBonusPct(crowd,p.view().n,64));assert.ok(g.bonusPct>0);
  for(const x of content.battle.list('bhero'))assert.equal(Boolean(x.data.crowd),x.id==='bhero:click',x.id);
});
test('딸깍 support: only surplus troops stay (★1 15% … ★5 20% instead of 10%), the threat and the coin rule do not change, others play identically',()=>{
  assert.deepEqual([1,2,3,4,5].map(s=>10+PETS.click.stay[starPetLv(s)-1]),[15,16,17,18,20]);
  const upTo=x=>x.screen.endless.seg===4;
  const plain=play(endless('mungchi'),upTo),kept=play(endless('mungchi',[{id:'click',lv:10}]),upTo);
  const first=kept.find(r=>r.stay>0),same=plain.find(r=>r.seg===first.seg);
  assert.deepEqual([first.n,first.T,first.coin],[same.n,same.T,same.coin],'same troops before the first retained rest');
  assert.equal(first.keep,Math.round(first.T+0.2*(first.n-first.T)));assert.equal(first.stay,first.keep-same.keep);assert.equal(first.cut,first.n-first.keep);
  for(const r of kept)if(r.n<=r.T){assert.equal(r.keep,r.n);assert.equal(r.stay,undefined);}
  assert.ok(plain.every(r=>r.stay===undefined));
  assert.deepEqual(endless('mungchi',[{id:'click',lv:10}]).checkpoint().battle.config.loadout.supports,[],'no in-battle support source');
});
test('으뜸 knockback: captain passive, skill and support raise the chance with their level (Lv1 10% … Lv10 19%); push is 2m for all, cooldown stays',()=>{
  const eff=id=>content.l2.require('l2effect',id).data;
  for(const key of ['eutteum-knockback','eutteum-knockback-specials','eutteum-knockback-sniper']){
    const ids=content.battle.require('bmod','bmod:ally-'+key).data.effects[0].ids;
    assert.deepEqual(ids.map(id=>Math.round(eff(id).chance*100)),[10,11,12,13,14,15,16,17,18,19],key);
    assert.equal(eff(ids[0]).op.distance.value,2,key);   // 2026-12-23 사용자 결정: 1m → 2m
    for(const id of ids){assert.deepEqual(eff(id).op,eff(ids[0]).op);assert.deepEqual(eff(id).limit,eff(ids[0]).limit);}
  }
  const p=endless('eutteum');for(let i=0;i<60*8;i++)p.step(campaignBotInput(p.screen));
  const g=p.session.growth();assert.equal(g.role,'defense');assert.ok(g.bonusPct>=5);
  assert.ok(JSON.stringify(p.checkpoint().battle.l2).includes('l2effect:ally-knockback-lv5"'),'the Lv5 id is the one installed');
});

// 2026-12-23: supports work without a sniper or a crate; the eutteum support reuses the captain's riders (no new body rider id).
test('supports: ★1/★5 values, eutteum support shares the captain riders, click keeps its rest-only support',()=>{
  const fx=id=>content.battle.require('bsupport','bsupport:'+id).data.passive.flatMap(p=>content.battle.require('bmod',p.mod).data.effects);
  const at=(id,kind,src)=>{const e=fx(id).find(x=>x.kind===kind&&(!src||x.src?.includes(src)));return [e.value[1],e.value[9]].map(v=>Math.round(v*1000)/1000);};
  assert.deepEqual(at('mungchi','gate.bonus'),[0.005,0.009]);
  assert.deepEqual(at('newt','attack.mul'),[1.2,1.5]);
  assert.deepEqual(at('puppy','gain.mul'),[1.3,2]);
  assert.deepEqual(at('cat','support.amp'),[1.4,2]);
  const lead=content.battle.require('bmod','bmod:ally-eutteum-knockback').data.effects[0].ids;
  assert.deepEqual(fx('eutteum').map(e=>e.src[0]),['body','special']);
  for(const e of fx('eutteum'))assert.deepEqual(e.ids,lead);
  assert.equal(content.battle.list('bsupport').some(x=>x.id==='bsupport:click'),false);
});

// 2026-12-23 사용자 결정: 다 비슷한 스킬 대신 좁고 확실한 특성. 지원은 같은 특성의 대장 패시브보다 살짝 아래.
test('특성: 나비 저격수 · 영차 특수병 · 쪽지 다른 지원 · 짤랑 상자, none of them buffs the ordinary squad, support below passive',()=>{
  const fx=(ns,id)=>content.battle.require(ns,ns+':'+id).data.passive.flatMap(p=>content.battle.require('bmod',p.mod).data.effects);
  const power=(list,kind)=>i=>list.filter(e=>kind.includes(e.kind)).reduce((m,e)=>m*e.value[i],1);
  for(const id of ['nabi','newt','cat','puppy'])for(const e of fx('bsupport',id)){
    assert.ok(!e.src?.includes('body'),id);assert.ok(!['loss.contact','gate.reduce','loss.reduce'].includes(e.kind),id+' '+e.kind);
  }
  for(const e of [...fx('bsupport','nabi'),...fx('bhero','nabi')])assert.deepEqual(e.targetIds,['bspecial:sniper']);
  for(const id of ['nabi','newt','puppy']){
    const kinds=id==='puppy'?['gain.mul']:['attack.mul','attack.speed'],lead=power(fx('bhero',id),kinds),support=power(fx('bsupport',id),kinds);
    for(let i=1;i<10;i++)assert.ok(support(i)>1&&support(i)<lead(i),`${id} Lv${i+1} ${support(i)} < ${lead(i)}`);
  }
  // 저격수만 있을 때는 나비가 영차보다 확실히 세고, 영차는 모든 특수병에 붙는다
  assert.ok(power(fx('bsupport','nabi'),['attack.mul','attack.speed'])(9)>1.25*power(fx('bsupport','newt'),['attack.mul'])(9));
  assert.deepEqual(fx('bsupport','newt').map(e=>[e.src,e.targetIds]),[[['special'],undefined]]);
});
test('쪽지 support: every other support number grows, the listed exceptions do not, and the screen says so',async()=>{
  const {trainingCombatNotes}=await import('../../assets/training-guide.js');
  assert.match(trainingCombatNotes('cat',1,2).support,/^다른 동료의 지원 스킬 \+40% 강화 \(밀치기·코인·정비 제외\)$/);
  const {readFileSync}=await import('node:fs'),src=readFileSync(new URL('../../assets/battle/runtime.js',import.meta.url),'utf8');
  const amplified=[...src.matchAll(/support(?:Multipliers|Absolute) = \[(.*?)\]/g)].flatMap(m=>[...m[1].matchAll(/'(.*?)'/g)].map(x=>x[1]));
  const left=content.battle.list('bsupport').filter(x=>x.id!=='bsupport:cat').flatMap(x=>x.data.passive.flatMap(p=>content.battle.require('bmod',p.mod).data.effects).filter(e=>!amplified.includes(e.kind)).map(e=>x.id+' '+e.kind));
  assert.deepEqual([...new Set(left)],['bsupport:eutteum attack.rider'],'a new exception must be named on the screen');
});
// 2026-12-23: troop effects are shares, so they keep their worth in a large squad; a support stays below the captain's passive.
test('보리: periodic recovery reads segment peak, and the support stays below the captain passive at every level',()=>{
  const heal=key=>content.battle.require('bmod','bmod:ally-'+key).data.effects.find(e=>e.kind==='heal.periodic');
  const lead=heal('bori-passive'),support=heal('support-bori');
  assert.equal(lead.of,'segmentPeak');assert.equal(support.of,'segmentPeak');
  for(let i=0;i<10;i++)assert.ok(support.value[i]<lead.value[i]);
  const def={start:2000,nMax:9999},rate=pool=>periodicHealRate({...createSquad(def),n:2000-pool,recoveryByCause:{contact:pool},pool},def,{at:k=>k==='heal.periodic'?[{v:lead.value[0],e:lead}]:[]});
  assert.equal(rate(100),5);assert.equal(rate(1000),5);assert.equal(rate(0),0);
  assert.equal(lead.value[0],.004);assert.equal(lead.value[9],.0103);assert.equal(support.value[1],.0012);assert.equal(support.value[9],.0028);
});
test('뭉치 support: +share of what a positive gate gives, whole troops rounded up; a loss gate gives nothing',()=>{
  const cross=(cell,sup)=>{const level=prepareLevel(2);
    level.rows=[{...level.rows[0],z:6,cells:[{...level.rows[0].cells[0],x0:-5,x1:5,...cell}]}];level.foes=[];
    const s=createCampaignSession({content,level,runId:'gate-share',biome:'city',bossGap:BOSS_GAP,star3Troops:99,start:100,hero:{id:'fox',lv:1},supports:sup?[{id:'mungchi',lv:10}]:[],growthV3:true});
    for(let i=0;i<600&&s.view().squad.z<8;i++)s.step({tx:0});return s.view().ledger.gained;};
  for(const cell of [{op:'add',v:31},{op:'mul',v:2}]){const plain=cross(cell,false),more=cross(cell,true);assert.ok(plain>0);assert.equal(more-plain,Math.ceil(plain*0.009-1e-9),cell.op);}
  assert.equal(cross({op:'add',v:-20},true),0);
});

// 2026-12-22: V3 firepower and the #643 boss HP table meet in one place (C1_BOSS_HP / C02_FIT). Played, not computed:
// the boss shows its own fight, a player who moves wins, and a formation that never moves loses.
import {runBossStage} from '../../tools/boss-duel-check.mjs';
// That a squad standing still loses to these same bosses is checked in ar-boss-duel, from three places on the road.
test('V3 region bosses and kings past L35 stay a fight: the act shows and moving wins',()=>{
  for(const [chapter,L,min,max] of [[1,40,20,50],[1,55,25,50],[1,60,15,40],[1,75,22,45],[1,80,15,36],[2,15,15,36],[2,55,18,42],[2,70,19,50]]){ // APPROVED-DIFF 2026-12-26: C02 L70 20 → 19 s; its boss now follows the walls it sends down
    const at=(chapter===2?'C02 L':'L')+L;
    // APPROVED-DIFF 2026-12-29: at C02 L55 one seed misses a warning at the end of the fight and loses it, before and after this change (seed 4, then 1 and 4). Most of three have to win.
    const tries=chapter===2&&L===55?['person1','person2','person3'].map(bot=>runBossStage(content,L,{chapter,bot})):[runBossStage(content,L,{chapter,bot:'person1'})],won=tries.filter(r=>r.outcome==='won'),moving=won[0]??tries[0];
    assert.ok(won.length*2>tries.length,at+' '+tries.map(r=>r.outcome));
    assert.equal(moving.outcome,'won',at);assert.ok(moving.seconds>=min&&moving.seconds<=max,at+' '+moving.seconds+' s');
    assert.ok(moving.acts>=3,at+' acts '+moving.acts);
    if(!moving.boss.startsWith('lava'))assert.ok(moving.exposed>=1,at+' opening'); // the lava boss opens only when a thrown drum bursts next to it
  }
});
test('V3 midbosses last long enough to act, and average formations reach the ones that V3 had cut off',()=>{
  for(const [chapter,L] of [[1,47],[1,63],[1,69],[1,81],[2,12],[2,38],[2,45],[2,60]]){
    const at=(chapter===2?'C02 L':'L')+L,r=runBossStage(content,L,{chapter,bot:'person1'});
    assert.equal(r.outcome,'won',at);
    // APPROVED-DIFF 2026-12-23: chapter one gate-keepers outlast a squad that stands still (BOSS_FIT), so their fights run longer.
    assert.ok(r.acts>=1&&r.seconds>=8&&r.seconds<=(chapter===1?40:24),at+' '+r.seconds+' s, acts '+r.acts);
  }
});

// 2026-12-22 (#645 independent review): Math.pow differs in its last bits between JS engines, so L63's base fingerprint moved on
// Node 24 and its approved road was not read. Values are now fixed where they are made; the fingerprint check itself is unchanged.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mainStoryLevel as routedLevel} from '../../assets/battle/campaign-session.js';
import {STAGE_ROUTES as ROUTES} from '../../assets/battle/stage-routes.js';
test('stage roads and approvals do not depend on the last bits of the platform math library',()=>{
  const child=fileURLToPath(new URL('./platform-math.mjs',import.meta.url));
  const run=(...a)=>JSON.parse(execFileSync(process.execPath,[child,...a.map(String)],{encoding:'utf8'}));
  const plain=run(0);
  assert.equal(plain.stages,320);assert.deepEqual(plain.unread,[]);
  for(const seed of [1,2,3])assert.deepEqual(run(seed),plain,'noise seed '+seed);
});
test('the approval check still refuses a real change of the generated road',()=>{
  const base=()=>structuredClone(prepareLevel(63)),route=ROUTES['1:63'];
  assert.notEqual(routedLevel(base(),{growthV3:true}).rows[2].z,base().rows[2].z);
  const step=base(),cell=step.rows.flatMap(r=>r.cells).find(c=>c.op==='add');cell.step+=1e-6;
  const foe=base();foe.foes[0].x+=1e-9;
  const gate=base();gate.rows[0].z+=1;
  for(const [name,level] of Object.entries({step,foe,gate}))assert.equal(routedLevel(level,{growthV3:true}),level,name);
  const edited=structuredClone(route);edited.patch.rows[2].z+=1;
  const clean=base();assert.equal(routedLevel(clean,{growthV3:true,routes:{'1:63':edited}}),clean,'edited after approval');
});
