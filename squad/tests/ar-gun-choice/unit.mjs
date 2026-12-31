// 2026-12-22 user decisions: a gun opened by stars is selectable in the campaign too, and the gun trade-off is one rule
// for every mode (소총 fires 8% slower, 산탄총 hits 20% harder). 2026-12-23: 산탄총 is the short area gun — 16 m, pierces
// 3 bodies and fires left and right in turn, so it is strong through a crowd and reaches a boss only when it closes in.
// 2026-12-26 user decision: each gun has its own character. 기관단총 is the plain fast reference whose ammo effects land best;
// 산탄총 is slow and heavy (crowds and doors, weak on shields and brutes); 소총 is the elite gun (weak on crowds and doors).
import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel,BOSS_GAP} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {campaignLaunchOptions} from '../../assets/mode/campaign.js';
import {shotgunSide,shotgunTracerLook} from '../../assets/render.js';
import {createL2Session} from '../../assets/battle/l2/engine.js';
import {BODY_WEAPON_IDS} from '../../assets/catalog/battle-allies.js';
import {AMMO_LIVE,GUN_ROUND,ammoLiveText} from '../../assets/catalog/combat-tuning.js';
import {BODY_WEAPON_TUNING,bodyWeaponTuning} from '../../assets/battle/growth.js';
const content=await createProductBattleContent();
const level=L=>{const l=structuredClone(prepareLevel(L,1));for(const k of ['rows','foes','props','saws','rocks','mines','fires','pads','winds','divs','lanes','marks'])l[k]=[];l.arenaZ=400;return l;};
const launch=(gun,L=12)=>createCampaignSession({content,level:level(L),runId:'gun:'+gun+L,biome:biomeOf(L).id,bossGap:BOSS_GAP,
  ...campaignLaunchOptions({start:60,fire:0,hero:null,pets:[],ammo:'',gun},{cycle:1,L})});
/** Volleys the squad really fires in `sec` seconds (one activation id per volley). */
const volleys=(s,sec)=>{const ids=new Set();for(let i=0;i<sec*60;i++){s.step({tx:0});for(const p of s.view().projectiles)if(p.source==='body')ids.add(p.act);}return ids.size;};

test('campaign sorties carry the chosen gun; no choice keeps 기관단총',()=>{
  assert.equal(campaignLaunchOptions({start:12,fire:0,pets:[]},{L:4}).weapon,'rifle');
  for(const [gun,id] of [['rifle','bweapon:smg'],['shotgun','bweapon:shotgun'],['marksman','bweapon:rifle'],[undefined,'bweapon:smg']])
    assert.equal(launch(gun).view().squad.weapon,id);
});
test('trade-off table: only 소총 and 산탄총 are tuned, range data untouched',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(BODY_WEAPON_TUNING)),{'bweapon:rifle':{rate:.92,power:1,bodies:1},'bweapon:shotgun':{rate:1,power:1.2,bodies:1.4}});
  assert.deepEqual({...bodyWeaponTuning('bweapon:smg')},{rate:1,power:1,bodies:1});
  const range=id=>content.l2.require('l2ability',content.battle.require('bweapon',id).data.template).data.range.value;
  assert.deepEqual(['bweapon:shotgun','bweapon:smg','bweapon:rifle'].map(range),[16,30,40]);
});
test('산탄총 hits 20% harder per shot and pays for the bodies it pierces; the smg stays the plain reference',()=>{
  const plain=(gun,L)=>{const b=launch(gun,L).checkpoint().battle;const g=bodyWeaponTuning(b.forces.body.weapon);return b.forces.body.atk/g.power*g.bodies;};
  for(const L of [12,60])assert.ok(Math.abs(launch('shotgun',L).checkpoint().battle.forces.body.atk/plain('shotgun',L)-1.2/1.4)<1e-12);
  assert.equal(launch('rifle').checkpoint().battle.forces.body.atk,plain('rifle',12));
});
test('산탄총 fires from the left and the right half in turn, 2.8 times a second; a restored run keeps the beat',()=>{
  const fire=(s,sec)=>{const acts=new Map();for(let i=0;i<sec*60;i++){s.step({tx:0});
    for(const p of s.view().projectiles)if(p.source==='body'&&!acts.has(p.act))acts.set(p.act,s.view().projectiles.filter(q=>q.act===p.act));}return [...acts.values()];};
  const s=launch('shotgun'),volley=fire(s,3);
  assert.ok(volley.length===8||volley.length===9,volley.length+' volleys in 3 s');
  const sides=volley.map(v=>{const left=v.every(p=>p.x<=1e-9),right=v.every(p=>p.x>=-1e-9);assert.ok(left!==right,'one half only');
    assert.ok(v.every(p=>p.dx*p.x>=-1e-9),'leans outward');return left?-1:1;});
  assert.equal(sides[0],-1);sides.forEach((side,i)=>assert.equal(side,i%2?1:-1,'volley '+i));
  const r=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
  for(let i=0;i<240;i++){s.step({tx:0});r.step({tx:0});}
  assert.deepEqual(r.checkpoint(),s.checkpoint());
});
test('산탄 폭발 방향: 15 FPS 로 보며 좌우로 움직여도 쏜 쪽이 뒤집히지 않는다',()=>{
  for(const phase of [0,1,2,3]){
    const s=launch('shotgun'),seen=new Set(),sides=[];
    for(let i=0;i<20*60;i++){
      s.step({tx:Math.floor(i/30)%2?4:-4});
      if(i%4!==phase)continue;   // 화면은 네 틱에 한 번 그린다
      const rows=new Map();
      for(const p of s.view().projectiles)if(p.source==='body'&&!seen.has(p.act))(rows.get(p.act)??rows.set(p.act,[]).get(p.act)).push(p);
      for(const [act,row] of rows){seen.add(act);sides.push(shotgunSide(row.reduce((n,p)=>n+p.dx,0),row.length));}
    }
    assert.ok(sides.length>=54,sides.length+' volleys');
    sides.forEach((side,i)=>assert.equal(side,i%2?1:-1,`phase ${phase} volley ${i}`));
  }
});
test('산탄 탄알은 병종 등장 강화와 금탄에서 금빛이다',()=>{
  const boost={len:1.2,rim:'#D9641A'};
  for(const ammo of ['','pierce','frost']){
    assert.equal(shotgunTracerLook({ammo,gold:false,boost}).trail,'#FFD84A');
    assert.equal(shotgunTracerLook({ammo,gold:false,boost}).rim,boost.rim);
    assert.equal(shotgunTracerLook({ammo,gold:true}).trail,'#FFD84A');
  }
  assert.notEqual(shotgunTracerLook({ammo:'',gold:false}).trail,'#FFD84A');
  assert.equal(shotgunTracerLook({ammo:'frost'}).trail,'#8FD3FF');
});
test('소총 really fires 8% slower, in V3 (L12) and in the older rules (L60) alike; a restored run keeps gun and rate',()=>{
  for(const L of [12,60]){
    const n=volleys(launch('marksman',L),10);
    assert.ok(n===27||n===28,`L${L}: ${n} volleys in 10 s (30 before)`);
  }
  const s=launch('marksman');for(let i=0;i<120;i++)s.step({tx:0});
  const r=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
  assert.equal(r.view().squad.weapon,'bweapon:rifle');
  for(let i=0;i<240;i++){s.step({tx:0});r.step({tx:0});}
  assert.deepEqual(r.checkpoint(),s.checkpoint());
});

/* ---- 2026-12-22 ammo numbers (user-approved): one table feeds battle and player text ---- */
const l2data=k=>content.l2.require('l2effect',k).data;
const sortie=(ammo,edit,L=12)=>{const l=level(L);edit?.(l);return createCampaignSession({content,level:l,runId:'ammo:'+ammo+L,biome:biomeOf(L).id,bossGap:BOSS_GAP,
  ...campaignLaunchOptions({start:60,fire:0,hero:null,pets:[],ammo,gun:'rifle'},{cycle:1,L})});};
test('빙결탄 slows an ordinary foe by 70% for 2 s, a boss still by the old 25%',()=>{
  const slowest=(s,pick,sec)=>{let base=0,low=Infinity;for(let i=0;i<sec*60;i++){s.step({tx:0});const v=pick(s);if(v>0){base=Math.max(base,v);low=Math.min(low,v);}}return low/base;};
  const src=prepareLevel(12,1).foes.find(f=>f.kind==='brute')??prepareLevel(12,1).foes[0];
  const foe=slowest(sortie('frost',l=>{l.foes=[{...structuredClone(src),kind:'brute',x:0,z:30,hp:1e7,max:1e7}];}),s=>s.view().foes[0]?.speed??0,8);
  assert.ok(Math.abs(foe-.3)<1e-9,'foe '+foe);
  assert.deepEqual([...l2data('l2effect:ally-frost-deep').targetLabels],['foe']);
  assert.equal(l2data('l2effect:ally-frost').op.multiplier,.75);
  const s=sortie('frost',l=>{l.arenaZ=20;});const seen=new Set();
  for(let i=0;i<60*8;i++){s.step({tx:0});for(const e of s.checkpoint().battle.l2.entities)if(e.label==='boss')for(const x of e.st)seen.add(x.e);}
  assert.deepEqual([...seen],['l2effect:ally-frost']);
});
test('every ammo evolution is at least as strong as the step before it',()=>{
  for(const [id,rows] of Object.entries(AMMO_LIVE)) for(let i=1;i<rows.length;i++) for(const k of Object.keys(rows[i])){
    if(id==='shock'&&i===2) continue;   // three weaker arcs replace one
    assert.ok(rows[i][k]>=rows[i-1][k],`${id} ${i} ${k}`);
  }
  const s=AMMO_LIVE.shock; assert.ok(s[2].share*s[2].arcs>s[1].share*s[1].arcs);
});
test('battle content and player text read the same ammo table; 이슬 keeps her own poison',()=>{
  assert.equal(l2data('l2effect:ally-acid').op.factor,AMMO_LIVE.acid[0].dps);
  assert.equal(l2data('l2effect:var-acid-two').op.factor,AMMO_LIVE.acid[2].dps);
  assert.equal(l2data('l2effect:var-frost-two-deep').op.multiplier,1-AMMO_LIVE.frost[2].slow);
  const gun=content.battle.require('bweapon','bweapon:smg').data;
  for(const [key,t] of [['pierce',0],['pierce-one',1],['pierce-two',2],['rifle-evo-pierce2',2]]){
    const p=content.l2.require('l2ability',gun.profiles.find(x=>x.key===key).template).data.delivery.pierce;
    assert.deepEqual([p.maxTargets,p.retain],[AMMO_LIVE.pierce[t].hits,AMMO_LIVE.pierce[t].retain],key);
  }
  assert.equal(l2data('l2effect:ally-acid-vine').op.factor,.1);
  assert.ok(content.l2.require('l2ability','l2ability:ally-basic-sprite').data.effects.includes('l2effect:ally-acid-vine'));
  assert.match(ammoLiveText('frost'),/2초 동안 70%/); assert.match(ammoLiveText('pierce',2),/3마리까지.*80% → 64% → 51%/); assert.match(ammoLiveText('acid'),/3초간.*초당 10발분/);
});

/* ---- 2026-12-23 independent review of #647: the text must match what each gun really does ---- */
const still=(label,team,x,z,extra={})=>({label,team,vitals:'hp',hp:1e7,maxHp:1e7,x,z,r:.3,defense:'human',attack:0,attackSpeed:1,moveSpeed:0,
  killable:true,displaceable:false,hittable:true,guidance:'none',abilities:[],reactions:[],...extra});
/** The first foe is wide, so a round always strikes it whatever the gun's spread.
 *  One real round of a product gun carrying the riders into still foes; damage of every foe in units of that round. */
const oneRound=(gun,riders,foes,{template,sec=.6,defense='human',wide=false}={})=>{
  const l2=createL2Session({catalog:content.l2,affinity:content.affinity,seed:1}),ab=template??content.battle.require('bweapon',BODY_WEAPON_IDS[gun]).data.template;
  const src=l2.spawn(still('squad','ally',0,0,{attack:100,abilities:[{ability:ab,auto:false,riders}]})),ids=foes.map(([x,z],i)=>l2.spawn(still('foe','enemy',x,z,{defense,r:i&&!wide?.3:1.8})));
  const fired=l2.activate(src,ab);assert.ok(fired.ok,JSON.stringify(fired));
  for(let i=0;i<sec*60;i++)l2.step();
  const plan=content.l2.require('l2ability',ab).data,aff=content.l2.require('l2affinity',content.affinity).data.rows,row=t=>aff.find(r=>r.attack===t)[defense];
  return {lost:ids.map(id=>1e7-l2.entity(id).hp),round:100*plan.coefficient*row(plan.attackType),row};
};
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-6*Math.max(1,b),`${msg}: ${a} != ${b}`);
test('부식탄 text states the rounds per second each gun really deals: 10 / 2.5 / 2.5',()=>{
  for(const [gun,n] of [['rifle',10],['shotgun',2.5],['marksman',2.5]])for(const defense of ['human','shield','large']){
    const {lost,round}=oneRound(gun,['l2effect:ally-acid'],[[0,3]],{sec:4,defense});
    near((lost[0]-round)/round,n*AMMO_LIVE.acid[0].time,gun+' '+defense);
    assert.match(ammoLiveText('acid',0,gun),new RegExp(`초당 ${n}발분`));
  }
});
test('작렬탄 and 전격탄 text states the share of a round for each gun',()=>{
  for(const gun of ['rifle','shotgun','marksman'])for(const [ammo,effect,type] of [['burst','ally-burst','heavy'],['shock','ally-shock','rifle']]){
    const {lost,round,row}=oneRound(gun,['l2effect:'+effect],[[0,3],[.7,3.3]]);
    // compared before affinity: the splash and the arc have their own attack type
    const share=(lost[1]/row('l2attack:'+type))/(round/row(content.l2.require('l2ability',content.battle.require('bweapon',BODY_WEAPON_IDS[gun]).data.template).data.attackType));
    near(share,AMMO_LIVE[ammo][0].share/GUN_ROUND[gun],gun+' '+ammo);
    assert.ok(ammoLiveText(ammo,0,gun).includes(Math.round(share*100)+'%'),gun+' '+ammo);
  }
});
test('관통탄 loses 20% at every foe it passes, as the text lists',()=>{
  const gun=content.battle.require('bweapon','bweapon:smg').data;
  for(const [key,t] of [['pierce',0],['pierce-one',1],['pierce-two',2]]){
    const {lost,round}=oneRound('rifle',[],[3,8,12,16,20].map(z=>[0,z]),{template:gun.profiles.find(x=>x.key===key).template,sec:1,wide:true});
    const hit=lost.filter(v=>v>0).map(v=>v/round);assert.equal(hit.length,AMMO_LIVE.pierce[t].hits,key);
    hit.forEach((v,i)=>{near(v,.8**i,key+' '+i);if(i)assert.ok(ammoLiveText('pierce',t).includes(Math.round(v*100)+'%'));});
  }
});
test('산탄총 pierces 3 bodies by itself; pierce ammo and gun evolutions add to it, and the text says the same',()=>{
  const w=content.battle.require('bweapon','bweapon:shotgun').data,plan=t=>content.l2.require('l2ability',t).data.delivery.pierce;
  assert.deepEqual([plan(w.template).maxTargets,plan(w.template).retain],[3,.8]);
  for(const [key,hits] of [['pierce',4],['pierce-one',5],['pierce-two',6],['shotgun-evo1',3],['shotgun-evo2',3],['shotgun-evo-pierce0',4],['shotgun-evo-pierce2',6]]){
    const p=plan(w.profiles.find(x=>x.key===key).template);assert.deepEqual([p.maxTargets,p.retain],[hits,.8],key);
  }
  const {lost,round}=oneRound('shotgun',[],[3,8,12,16].map(z=>[0,z]),{sec:1,wide:true});
  assert.equal(lost.filter(v=>v>0).length,3);lost.slice(0,3).forEach((v,i)=>near(v/round,.8**i,'body '+i));
  assert.match(ammoLiveText('pierce',0,'shotgun'),/3마리까지.*80% → 64% → 51%/);assert.match(ammoLiveText('pierce',0,'rifle'),/1마리까지 관통/);
});
test('전격탄 second evolution reaches at most three other foes from the struck one, nearest first',()=>{
  const ring=Array.from({length:8},(_,i)=>[(i%2?-1:1)*(.9+i*.15),3.05]);   // eight foes in reach beside the struck one, off the path a piercing round takes
  for(const gun of ['rifle','shotgun','marksman']){
    const {lost}=oneRound(gun,['l2effect:var-shock-two'],[[0,3],...ring]),arcs=lost.slice(1).map((v,i)=>[v,Math.hypot(ring[i][0],ring[i][1]-3)]);
    assert.equal(arcs.filter(([v])=>v>0).length,AMMO_LIVE.shock[2].arcs,gun);
    assert.ok(Math.max(...arcs.filter(([v])=>v>0).map(x=>x[1]))<=Math.min(...arcs.filter(([v])=>!v).map(x=>x[1])),gun+' nearest');
    for(const one of ['ally-shock','var-shock-one'])assert.equal(oneRound(gun,['l2effect:'+one],[[0,3],...ring]).lost.slice(1).filter(v=>v>0).length,1,one);
  }
});
test('gun affinity belongs to the chosen guns only: heroes, arcs and everything else keep the shared rifle and shotgun rows',()=>{
  const row=t=>{const {attack,...r}=content.l2.require('l2affinity',content.affinity).data.rows.find(r=>r.attack==='l2attack:'+t);return JSON.parse(JSON.stringify(Object.values(r)));};
  assert.deepEqual(row('rifle'),[1,1.2,1.2,1]);assert.deepEqual(row('shotgun'),[1.5,.7,1,1.5]);
  assert.deepEqual(row('body-rifle'),[.9,1.8,1.6,.85,[{label:'boss',value:1.1}]]);assert.deepEqual(row('body-shotgun'),[2.1,.6,.9,2.2,[{label:'boss',value:1.8}]]);
  for(const t of ['light','heavy'])assert.equal(row(t).length,4,t);
  assert.deepEqual(row('sniper'),[1,1.3,1.1,.4,[{label:'boss',value:.6}]]); // APPROVED-DIFF: sniper's own boss affinity, no change to shared rifle/shotgun
  for(const a of content.l2.list('l2ability'))if(String(a.data.attackType).startsWith('l2attack:body-'))
    assert.ok(content.battle.list('bweapon').some(w=>[w.data.template,...w.data.profiles.map(p=>p.template)].includes(a.id.split('~')[0])),a.id);   // ~xN = the same gun split for a large squad
  for(const w of ['bweapon:shotgun','bweapon:rifle'])for(const t of [content.battle.require('bweapon',w).data].flatMap(d=>[d.template,...d.profiles.map(p=>p.template)]))
    assert.equal(content.l2.require('l2ability',t).data.attackType,'l2attack:body-'+w.split(':')[1],t);
});

/* ---- 2026-12-26 gun characters, measured on real sorties in units of 기관단총 ---- */
const damage=(gun,edit,ammo='')=>{const l=level(12);l.speed=.01;edit(l);const s=createCampaignSession({content,level:l,runId:'role:'+gun+ammo,biome:biomeOf(12).id,bossGap:BOSS_GAP,
    ...campaignLaunchOptions({start:120,fire:0,hero:null,pets:[],ammo,gun},{cycle:1,L:12})});
  const hp=()=>{const v=s.view();return [...v.foes,...v.field.props].reduce((n,x)=>n+x.hp,0);};
  for(let i=0;i<180;i++)s.step({tx:0});const from=hp();for(let i=0;i<360;i++)s.step({tx:0});return from-hp();};
const foe=(kind,z,x=0,i=0)=>({id:9000+i,kind,alive:true,awake:false,hitT:-9,cd:0,seed:1,r:kind==='brute'?.95:.42,spd:.0001,home:0,homeDist:1,x,z,hp:1e9,max:1e9});
const crowd=l=>{l.foes=Array.from({length:12},(_,i)=>foe('grunt',8+Math.floor(i/4)*1.2,-1.8+(i%4)*1.2,i));};
const wall=l=>{l.props=[{id:8000,kind:'wall',x0:-4.5,x1:4.5,z:9,hp:1e9,max:1e9}];};
test('총의 특성: 산탄총은 무리와 벽, 소총은 방패와 거구에 강하고 서로 반대쪽이 약하다',()=>{
  const ratio=(gun,edit)=>damage(gun,edit)/damage('rifle',edit),one=kind=>l=>{l.foes=[foe(kind,8)];};
  const s={crowd:ratio('shotgun',crowd),wall:ratio('shotgun',wall),shield:ratio('shotgun',one('shield')),brute:ratio('shotgun',one('brute'))};
  const r={crowd:ratio('marksman',crowd),wall:ratio('marksman',wall),shield:ratio('marksman',one('shield')),brute:ratio('marksman',one('brute'))};
  assert.ok(s.crowd>3.5&&s.wall>1.3&&s.shield<.6&&s.brute<.8,JSON.stringify(s));
  assert.ok(r.crowd<.85&&r.wall<.9&&r.shield>1.7&&r.brute>1.6,JSON.stringify(r));
});
test('작렬탄과 전격탄은 빠른 기관단총에 가장 많이 얹힌다',()=>{
  for(const ammo of ['burst','shock']){
    const add=gun=>damage(gun,crowd,ammo)/damage(gun,crowd),smg=add('rifle');
    for(const gun of ['shotgun','marksman'])assert.ok(smg>add(gun)+.2,`${ammo} ${gun}: ${smg} vs ${add(gun)}`);
  }
});
test('보스는 거구와 따로 센다: 총 상성만, 다른 공격은 그대로',()=>{
  const hit=(gun,label)=>{const l2=createL2Session({catalog:content.l2,affinity:content.affinity,seed:1}),ab=content.battle.require('bweapon',BODY_WEAPON_IDS[gun]).data.template;
    const src=l2.spawn(still('squad','ally',0,0,{attack:100,abilities:[{ability:ab,auto:false,riders:[]}]})),id=l2.spawn(still(label,'enemy',0,3,{defense:'large',r:1.8}));
    l2.activate(src,ab);for(let i=0;i<40;i++)l2.step();return 1e7-l2.entity(id).hp;};
  near(hit('rifle','boss')/hit('rifle','foe'),1,'smg');
  near(hit('shotgun','boss')/hit('shotgun','foe'),1.8/.9,'shotgun');near(hit('marksman','boss')/hit('marksman','foe'),1.1/1.6,'rifle');
});
