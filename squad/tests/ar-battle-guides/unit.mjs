// 전투 안내: 보면 아는 것은 멈추지 않고, 이 게임만의 규칙은 처음 만날 때 빠짐없이 알린다. 글은 지금 전투 데이터와 맞아야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FOE_GUIDES,PROP_GUIDES,ROAD_GUIDES,RULE_GUIDES,GUIDE_TIP,GUIDE_MAX,CALM_MAX,GROWTH_ROW,PEAK_ROW,growthGuide,nextGuide} from '../../assets/battle/guides.js';
import {TROOP_PROMOTION_TRIAL,GROWTH_PACE,MAX_GROWTH_BONUS_PCT} from '../../assets/battle/growth.js';
import {battle as foes} from '../../assets/catalog/battle-foes.js';
import {battle as field} from '../../assets/catalog/battle-field.js';
import {l2 as common} from '../../assets/catalog/battle-common.js';
import {C1_LEVELS} from '../../assets/c1.js';
import {C02_LEVELS} from '../../assets/c02.js';
import {prepareCampaignStageDefinition} from '../../assets/mode/campaign-stage-definition.js';

const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
const seenSet=(...ids)=>({seen:id=>ids.includes(id)});
const never={seen:()=>false};
const screen=(o={})=>({phase:'run',t:20,L:5,squad:{x:0,z:100,n:50,pool:0,sp:[]},rows:[],foes:[],props:[],winds:[],flames:[],divs:[],timedMods:[],hero:null,...o});
const foe=(elite,dz=20,kind='grunt')=>({kind,...(elite?{elite}:{}),x:0,z:100+dz,alive:true});
const prop=(kind,o={})=>({kind,x0:-1,x1:1,z:120,alive:true,...o});
const cell=(op,v,o={})=>({op,v,cap:v,step:0,x0:-5,x1:0,...o});

test('보면 아는 것은 멈춰서 설명하지 않는다',()=>{
  const plain=screen({rows:[{z:115,done:false,cells:[cell('mul',2),cell('add',6),cell('div',2),cell('unit',1)]}],
    foes:[foe(null,18),foe(null,18,'runner'),foe(null,18,'brute')],saws:[{x:0,z:118}],
    props:[prop('wall'),prop('crate',{reward:{type:'men',v:5}}),prop('crate',{reward:{type:'gun'}}),prop('cage',{reward:{type:'unit',k:'medic'}})]});
  assert.equal(nextGuide(plain,{...never,calm:CALM_MAX}),null);
  for(const old of ['큰 숫자 게이트로! 쏘면','×는 병력이 많을수록','÷2는 병력이','벽의 숫자는 체력','톱날이 움직이는 범위를','거구 좀비는 단단해요 —','상자를 부수면 보상'])
    assert.ok(!main.includes(old),old);
});

test('본편에 나오는 특수 적과 길의 장치는 모두 안내가 있다',()=>{
  const OBVIOUS={foe:new Set(['grunt','runner','brute']),prop:new Set(['wall','crate','cage'])},missing=new Set();
  for(const [cycle,last] of [[1,C1_LEVELS],[2,C02_LEVELS]])for(let L=1;L<=last;L++){
    const d=prepareCampaignStageDefinition(L,cycle),lv=d.level??d;
    for(const f of lv.foes??[]){const k=f.elite??f.kind;if(!OBVIOUS.foe.has(k)&&!Object.hasOwn(FOE_GUIDES,k))missing.add('foe:'+k);}
    for(const p of lv.props??[]){const k=p.reward?.type==='lucky'?'lucky':p.kind;if(!OBVIOUS.prop.has(k)&&!Object.hasOwn(PROP_GUIDES,k))missing.add('prop:'+k);}
    for(const [list,key] of [['winds','winds'],['fires','flames'],['divs','divs'],['pads','pads']])if(lv[list]?.length&&!Object.hasOwn(ROAD_GUIDES,key))missing.add(list);
    if(lv.rocks?.length&&!PROP_GUIDES.rock||lv.mines?.length&&!PROP_GUIDES.mine)missing.add('hazard');
  }
  assert.deepEqual([...missing],[]);
});

test('처음 다가올 때 한 번, 가까운 것부터, 짚을 자리와 함께',()=>{
  const s=screen({foes:[foe('bomb',26),foe('shield',12)]});
  const first=nextGuide(s,never);
  assert.equal(first.id,'foe-shield');assert.equal(first.at.z,112);
  assert.equal(nextGuide(s,seenSet('foe-shield')).id,'foe-bomb');
  assert.equal(nextGuide(s,{...seenSet('foe-shield','foe-bomb'),calm:CALM_MAX}),null);
  assert.equal(nextGuide(screen({foes:[foe('bomb',60)]}),{...never,calm:CALM_MAX}),null,'멀면 아직');
  assert.equal(nextGuide(s,{...never,since:.5}),null,'이어 붙이지 않는다');
  assert.equal(nextGuide(s,{...never,count:GUIDE_MAX}),null,'한 판에 몰아서 설명하지 않는다');
});

test('사격 게이트는 쏴서 오르는 칸이 있을 때만',()=>{
  const row=cells=>screen({rows:[{z:115,done:false,cells}]}),o={...never,calm:CALM_MAX};
  assert.equal(nextGuide(row([cell('add',6),cell('add',2)]),o),null);
  assert.equal(nextGuide(row([cell('add',6),cell('add',-3,{cap:2,step:4})]),o).id,'gate');
  assert.equal(nextGuide(row([cell('add',2,{cap:2,step:4})]),o),null,'다 오른 칸');
});

test('화면 숫자 안내는 앞이 비었을 때, 보일 때만, 한 판에 정해진 수만',()=>{
  const s=screen({growth:{role:'attack',bonusPct:10,segmentPeak:80},squad:{x:0,z:100,n:50,pool:0,sp:[{k:'sniper'}]}});
  assert.equal(nextGuide(s,never).id,'growth-attack');
  assert.equal(nextGuide(s,seenSet('growth-attack')).id,'peak');
  assert.equal(nextGuide(s,seenSet('growth-attack','peak')).id,'stars');
  assert.equal(nextGuide(s,{...never,calm:CALM_MAX}),null);
  assert.equal(nextGuide(s,{...never,shown:()=>false}),null);
  assert.equal(nextGuide({...s,foes:[foe(null,8)]},never),null,'싸우는 중');
  const hurt=k=>screen({squad:{x:0,z:100,n:50,pool:9,sp:k?[{k}]:[]}});
  assert.equal(nextGuide(hurt('medic'),seenSet('stars')).id,'recovery');
  assert.equal(nextGuide(hurt(null),seenSet('stars')),null,'되살릴 수단이 없으면 아직');
  assert.equal(nextGuide(screen({troopPromotionCue:'9:100',timedMods:[{promotion:{}}]}),seenSet('stars')),null,'등장 강화가 끝난 뒤');
  assert.equal(nextGuide(screen({troopPromotionCue:'9:100'}),seenSet('stars')).id,'promotion');
});

test('대장 스킬은 수동일 때, 준비된 순간에',()=>{
  const s=h=>screen({hero:{id:'mungchi',charge:1,act:0,cd:0,...h}}),o={...seenSet('stars'),manual:true};
  assert.equal(nextGuide(s(),o).at.hud,'#skillBtn');
  assert.equal(nextGuide(s(),{...o,manual:false}),null);
  assert.equal(nextGuide(s({charge:.9}),o),null);assert.equal(nextGuide(s({cd:3}),o),null);
});

test('보스 안내는 예고 · 밀기 · 빈틈이 실제로 일어난 때에',()=>{
  const s=(b={},tele=[])=>screen({phase:'arena',t:40,boss:{id:1,...b},newTelegraphs:tele});
  const warn=left=>[{source:'boss',shape:'line',judgeAt:40+left}];
  assert.equal(nextGuide(s(),never),null);
  assert.equal(nextGuide(s({},warn(1.6)),never),null,'예고가 아직 비어 보일 때');
  assert.equal(nextGuide(s({},warn(.8)),never).id,'boss-warn');
  assert.equal(nextGuide(s({},warn(.3)),never),null,'비켜날 시간이 없을 때');
  assert.equal(nextGuide(s({},[{source:'boss',shape:'circle',judgeAt:40.8}]),never),null,'작은 던지기로는 가르치지 않는다');
  assert.equal(nextGuide(s({push:{damage:1,need:9}}),never).id,'boss-push');
  assert.equal(nextGuide(s({rest:1.2}),never).id,'boss-open');
  assert.equal(nextGuide(s({rest:1.2,dead:true}),never),null);
});

test('글에 적은 수치는 지금 전투 데이터와 같다',()=>{
  const F=id=>foes.find(x=>x.id===id)?.data,P=id=>field.find(x=>x.id===id)?.data;
  const rows=common.find(x=>x.namespace==='l2affinity').data.rows,hit=(gun,armor)=>rows.find(r=>r.attack==='l2attack:'+gun)[armor];
  assert.equal(F('bfoe:shield').defense,'shield');assert.equal(F('bfoe:ice').defense,'shield');
  assert.equal(hit('body-shotgun','shield'),.7);assert.ok(hit('body-rifle','shield')>1.2&&hit('sniper','shield')>1.2);
  assert.equal(P('bprop:door').defense,'building');
  assert.equal(hit('body-shotgun','building'),1.5);assert.equal(hit('heavy','building'),1.5);assert.equal(hit('sniper','building'),.5);
  assert.equal(P('bprop:shutter').cycle.period,3);assert.equal(P('bprop:mine').hittable,false);
  const fire=P('bpolicy:field-fire').share,ticks=Math.round(1/P('bzone:fire').every);
  assert.ok(Math.abs(1-(1-fire)**ticks-.2)<.03);
  const exposed=foes.filter(x=>x.namespace==='bboss').flatMap(x=>x.data.patterns??[]).flatMap(p=>p.rest?[p.rest.exposed]:[]);
  assert.ok(exposed.length&&exposed.every(v=>v>=1.5));
  for(const x of TROOP_PROMOTION_TRIAL)assert.ok(RULE_GUIDES.promotion.text.includes(x.threshold+'명'));
  for(const kind of ['campaign','endless']){
    const p=GROWTH_PACE[kind]??GROWTH_PACE.default;
    assert.ok(growthGuide('attack',kind).text.includes(`적 ${p.kills}마리마다`));assert.ok(growthGuide('defense',kind).text.includes(`${p.mm/1000}m`));
    assert.ok(growthGuide('attack',kind).text.includes(`${p.pct}%씩, 최대 +${MAX_GROWTH_BONUS_PCT}%`));
  }
});

test('첫 줄은 작은 화면에서도 한 줄, 할 일은 두 줄 안',()=>{
  const all=[...[FOE_GUIDES,PROP_GUIDES,ROAD_GUIDES,RULE_GUIDES].flatMap(Object.values),...['attack','defense','operations'].map(r=>growthGuide(r,'campaign'))];
  for(const x of all){const [fact,todo,...rest]=x.text.split(' — ');
    assert.equal(rest.length,0,x.head);assert.ok(fact.length<=17,`${x.head}: ${fact}`);assert.ok(todo&&todo.length<=38,`${x.head}: ${todo}`);}
});

test('전투 화면은 이 모듈로만 고르고, 울리지 않는 옛 신호에 안내를 걸지 않는다',()=>{
  assert.match(main,/import \{GUIDE_TIP,nextGuide\} from '\.\/battle\/guides\.js'/);
  assert.equal(GUIDE_TIP,'g:');
  // 전투 엔진이 내지 않는 신호. 여기에 건 안내는 영영 뜨지 않는다.
  for(const t of ['heroReady','spitFire','split','fork','learn','obstacle','leapWarn','drain','drumHit','bossPat','lanes','gaunt'])
    assert.ok(!main.includes(`case '${t}':`),t);
  // 짚는 줄은 HUD가 실제로 만드는 줄이다. 묶음(display:contents)은 자리가 없어 짚을 수 없다.
  const hud=readFileSync(new URL('../../assets/battle/hud-status.js',import.meta.url),'utf8');
  for(const c of ['live-hud-growth-source','live-hud-growth-bonus'])assert.ok(GROWTH_ROW.includes(c)&&hud.includes(c),c);
  assert.match(hud,/growth\.append\(peak,source,bonus\)/);assert.ok(PEAK_ROW.endsWith('span:first-child'));
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  assert.ok(sw.includes("'./assets/battle/guides.js'"));
});
