// 전투 안내: 보면 아는 것은 멈추지 않고, 이 게임만의 규칙은 처음 만날 때 빠짐없이 알린다. 글은 지금 전투 데이터와 맞아야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FOE_GUIDES,PROP_GUIDES,ROAD_GUIDES,RULE_GUIDES,ENTRY_GUIDES,SQUAD_COUNT,GUIDE_TIP,GUIDE_MAX,CALM_MAX,GROWTH_AT,PEAK_ROW,heroGrowthGuide,heroSkillGuide,nextGuide} from '../../assets/battle/guides.js';
import {TROOP_PROMOTION_TRIAL,GROWTH_PACE,MAX_GROWTH_BONUS_PCT,heroGrowthRole} from '../../assets/battle/growth.js';
import {LEAD_IDS} from '../../assets/roster.js';
import {trainingCombatNotes} from '../../assets/training-guide.js';
import {battle as foes} from '../../assets/catalog/battle-foes.js';
import {battle as field} from '../../assets/catalog/battle-field.js';
import {l2 as common} from '../../assets/catalog/battle-common.js';
import {C1_LEVELS} from '../../assets/c1.js';
import {C02_LEVELS} from '../../assets/c02.js';
import {buildSegment} from '../../assets/core.js';
import {clearestFoeGuideBox,visibleFoeGuideBox} from '../../assets/render.js';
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
    for(const [list,key] of [['winds','winds'],['fires','flames'],['pads','pads']])if(lv[list]?.length&&!Object.hasOwn(ROAD_GUIDES,key))missing.add(list);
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

test('대포 좀비는 실제 2장 L13에서 처음 발사하기 전에 한 번 안내한다',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createCampaignSession,mainStoryLevel}=await import('../../assets/battle/campaign-session.js');
  const {prepareC02CampaignLevel}=await import('../../assets/mode/c02-campaign.js');
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const {BOSS_GAP,parFor,starGoals}=await import('../../assets/core.js');
  const content=await createProductBattleContent();
  const level=mainStoryLevel(prepareC02CampaignLevel(13),{growthV3:true,kind:'campaign'});
  const hero={id:'mungchi',lv:7,charge:35};
  for(const full of [false,true]){
    const br=createCampaignSession({content,level,runId:'cannon-guide-'+full,biome:level.mapId,
      bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,start:52,fire:20,weapon:'rifle',hero,growthV3:true,troopPromotion:true});
    const s=newCampaignDisplay(level,{fire:20,hero});syncCampaignView(s,br);
    const seen=new Set(),guides=[];let since=0,count=full?GUIDE_MAX:0,calm=0,shot=null,impact=null;
    for(let i=0;i<600&&!br.result();i++){
      br.step({autoSkill:true});syncCampaignView(s,br,{events:true});since+=1/60;
      if(shot===null&&s.ev.some(e=>e.t==='foeCannonFire'))shot=s.t;
      if(impact===null&&s.ev.some(e=>e.t==='foeCannonImpact'))impact=s.t;
      const g=nextGuide(s,{seen:id=>seen.has(id),count,calm,since,manual:false});
      if(g){
        seen.add(g.id);for(const id of g.also??[])seen.add(id);
        since=0;if(!g.brief)count++;if(g.calm)calm++;
        if(g.id==='foe-cannon'){guides.push(s.t);assert.match(g.text,/바닥에 표시/);}
      }
    }
    assert.ok(shot!==null&&impact!==null,'실제 제품 대포가 발사·착탄한다');
    assert.equal(guides.length,1,'안내는 처음 한 번만');
    assert.ok(guides[0]<shot&&shot<impact,'첫 발사 전에 안내');
  }
});

test('방어전 돌파 카운터에 공격전 별 기준을 설명하지 않는다',()=>{
  assert.equal(nextGuide(screen({L:8,raid:{k:8,c:2}}),never),null);
  assert.equal(nextGuide(screen({L:8}),never).id,'stars');
  assert.match(FOE_GUIDES.bomb.text,/먼저 쓰러뜨리면 옆 좀비만 다쳐요/);
  const urgent=screen({foes:[foe('cannon',25)],divs:[{z0:140,risk:0}]});
  assert.equal(nextGuide(urgent,{...never,count:GUIDE_MAX,since:.5}).id,'road-fork-crates','진입 안내는 첫 포격보다 우선');
});

test('사격 게이트는 쏴서 오르는 칸이 있을 때만',()=>{
  const row=cells=>screen({rows:[{z:115,done:false,cells}]}),o={...never,calm:CALM_MAX};
  assert.equal(nextGuide(row([cell('add',6),cell('add',2)]),o),null);
  assert.equal(nextGuide(row([cell('add',6),cell('add',-3,{cap:2,step:4})]),o).id,'gate');
  assert.equal(nextGuide(row([cell('add',2,{cap:2,step:4})]),o),null,'다 오른 칸');
  const left={cap:3,step:4,x0:-5,x1:0},right={cap:5,step:4,x0:0,x1:5};
  assert.equal(nextGuide(row([cell('add',2,left),cell('add',4,right)]),o).at.x,2.5,'짚은 칸이 정답처럼 읽히므로 더 큰 칸을 짚는다');
  assert.equal(nextGuide(row([cell('add',4,{...right,x0:-5,x1:0}),cell('add',2,{...left,x0:0,x1:5})]),o).at.x,-2.5);
  assert.equal(nextGuide(row([cell('add',-3,{cap:9,step:4,x0:-5,x1:0}),cell('add',2,right)]),o).at.x,2.5,'최고점이 아니라 지금 숫자로 고른다');
  assert.equal(nextGuide(row([cell('add',-9,{cap:-7,step:4})]),o),null,'0을 넘길 수 없는 칸으로는 가르치지 않는다');
});

test('화면 숫자 안내는 앞이 비었을 때, 보일 때만, 한 판에 정해진 수만',()=>{
  const s=screen({hero:{id:'fox',lv:1,charge:0},growth:{role:'attack',bonusPct:0,segmentPeak:80},squad:{x:0,z:100,n:50,pool:0,sp:[{k:'sniper'}]}});
  assert.equal(nextGuide(s,never).id,'grow-attack-campaign');
  assert.equal(nextGuide(s,seenSet('grow-attack-campaign','grow-fox')).id,'peak');
  assert.equal(nextGuide(s,seenSet('grow-attack-campaign','grow-fox','peak')).id,'stars');
  assert.equal(nextGuide(s,{...never,calm:CALM_MAX}),null);
  assert.equal(nextGuide(s,{...never,shown:()=>false}),null);
  assert.equal(nextGuide({...s,foes:[foe(null,8)]},never),null,'싸우는 중');
  const hurt=k=>screen({squad:{x:0,z:100,n:50,pool:9,sp:k?[{k}]:[]}});
  assert.equal(nextGuide(hurt('medic'),seenSet('stars')).id,'recovery');
  assert.equal(nextGuide(hurt(null),seenSet('stars')),null,'되살릴 수단이 없으면 아직');
  assert.equal(nextGuide(screen({troopPromotionCue:'9:100',timedMods:[{promotion:{}}]}),seenSet('stars')),null,'등장 강화가 끝난 뒤');
  assert.equal(nextGuide(screen({troopPromotionCue:'9:100'}),seenSet('stars')).id,'promotion');
});

test('공통 규칙은 한 번, 새 유형에서 한 번 더, 아는 유형은 멈추지 않는 한 줄',()=>{
  const KEY={attack:'처치할수록',defense:'나아갈수록',operations:'병력이 많을수록'},known=new Set(),stops=[];
  const see=g=>{known.add(g.id);if(!g.brief)for(const id of g.also??[])known.add(id);};
  for(const id of LEAD_IDS){
    const role=heroGrowthRole('bhero:'+id),base={hero:{id,lv:1,charge:0},growth:{role,bonusPct:0}},opt={seen:k=>known.has(k),since:4};
    const grow=nextGuide(screen({t:4,...base}),opt);assert.equal(grow.id,grow.brief?'grow-'+id:'grow-'+role+(role==='operations'?'':'-campaign'));assert.ok(grow.text.includes(KEY[role]),id);
    if(!grow.brief)stops.push(role);see(grow);
    const skill=nextGuide(screen({...base,hero:{id,lv:1,charge:1}}),opt);assert.equal(skill.id,'skill-'+id);
    assert.ok(skill.text.includes(trainingCombatNotes(id,1).skillName),id);
    assert.equal(!skill.brief,id===LEAD_IDS[0],'스킬 쓰는 법은 첫 대장에서만');see(skill);
  }
  assert.equal(stops.length,new Set(stops).size);assert.deepEqual([...new Set(stops)].sort(),['attack','defense','operations']);
  assert.match(heroGrowthGuide('mungchi','campaign',{first:true}).text,/대장은 전투 중에 강해져요/);
  assert.match(heroSkillGuide('mungchi',1).text,/얼굴을 눌러/);assert.doesNotMatch(heroSkillGuide('mungchi',1,{manual:false}).text,/얼굴을 눌러/);
  assert.match(main,/if \(g\.brief\)[\s\S]{0,200}?toast\(g\.text/);
});

test('대장 스킬은 준비된 순간에. 자동이면 써 버리기 전에',()=>{
  const s=h=>screen({hero:{id:'mungchi',lv:1,charge:1,act:0,cd:0,...h}}),o={...seenSet('stars'),manual:true};
  assert.equal(nextGuide(s(),o).id,'skill-mungchi');assert.equal(nextGuide(s(),o).at.hud,'#skillBtn');
  assert.equal(nextGuide(s({charge:.9}),o),null);assert.equal(nextGuide(s({cd:3}),o),null);
  assert.equal(nextGuide(s(),{...o,count:GUIDE_MAX}).id,'skill-mungchi','다른 안내가 많았어도 스킬은 알린다');
  assert.equal(nextGuide(s({charge:.9}),{...o,manual:false}).id,'skill-mungchi');
});

test('본편과 무한모드의 성장 기준은 따로 배운다',()=>{
  const at=(id,role,endless)=>screen({t:4,...(endless?{endless:{seg:1}}:{}),hero:{id,lv:1,charge:0},growth:{role,bonusPct:0}}),known=seenSet('grow','grow-attack-campaign','grow-fox','grow-operations','grow-mungchi','stars');
  const next=nextGuide(at('fox','attack',true),{...known,since:4}),e=GROWTH_PACE.default,c=GROWTH_PACE.campaign;
  assert.equal(next.id,'grow-attack-endless');assert.ok(!next.brief);assert.match(next.head,/침식 수색/);
  assert.ok(next.text.includes(`${e.kills}마리마다 기본 공격 +${e.pct}%`));
  assert.equal(nextGuide(at('fox','attack'),{...known,since:4}),null,'본편은 이미 안다');
  assert.equal(nextGuide(at('mungchi','operations',true),{...known,since:4}),null,'병력 성장은 기준이 같다');
  const back=nextGuide(at('fox','attack'),{...seenSet('grow','grow-attack-endless','grow-fox'),since:4});
  assert.match(back.head,/본편/);assert.ok(back.text.includes(`${c.kills}마리마다 기본 공격 +${c.pct}%`));
});

test('병력 성장은 영구 공격력이 아니라 부대 옆 병력 숫자를 짚는다',()=>{
  const s=screen({t:4,hero:{id:'mungchi',lv:7,charge:0},growth:{role:'operations',bonusPct:0}});
  assert.equal(nextGuide(s,{...never,since:4}).at.hud,SQUAD_COUNT);
  assert.equal(nextGuide(s,{...seenSet('stars'),since:4,shown:x=>x!==SQUAD_COUNT}),null,'숫자가 안 보이면 기다린다');
  assert.match(main,/selector === SQUAD_COUNT[\s\S]{0,60}countHudAnchor/);
});

test('무한모드의 실제 맵: 되돌릴 수 없는 길은 입구에서 그 길에 맞는 말로 알린다',()=>{
  const n={maze:0,luck:0,wall:0,horde:0,solo:0};
  for(let seed=1;seed<=10;seed++)for(let k=1;k<=15;k++){
    const m=buildSegment(seed*7919,k,120,1,0,{bk:true,terrain:true,obs:true});
    // 무한모드 화면처럼 상자의 묶음 번호는 보상 정보에 실린다(endless-product rewards).
    const props=m.props.map(p=>({...p,reward:p.reward&&{...p.reward,...(p.lg?{group:p.lg}:{})}}));
    const at=(z,o={})=>screen({endless:{seg:k},squad:{x:0,z,n:120,pool:0,sp:[]},divs:m.divs??[],lanes:m.lanes??[],...o});
    // 다른 안내로 수가 다 찼어도 입구에서는 나온다.
    const enter=z0=>nextGuide(at(z0-40),{...never,count:GUIDE_MAX});
    for(const l of m.lanes??[]){n[l.k]++;const g=enter(l.z0);assert.equal(g?.id,'road-'+l.k);assert.equal(g.text,ENTRY_GUIDES[l.k].text);}
    for(const d of m.divs??[]){const type=d.kind==='horde'?'horde':'wall';n[type]++;
      const inside=m.props.filter(p=>p.z>=d.z0&&p.z<=d.z1+1);assert.equal(inside.filter(p=>p.reward).length,1,'무한모드 갈림길의 보상은 한쪽뿐');
      assert.equal(enter(d.z0)?.id,'road-fork-'+type);assert.doesNotMatch(enter(d.z0).text,/상자가 보상도/);}
    for(const p of props)if(p.reward?.type==='lucky'){
      const g=nextGuide(at(p.z-10,{divs:[],lanes:(m.lanes??[]).filter(l=>l.z0<p.z-10),props:[p]}),{...never,calm:CALM_MAX});
      if(!p.lg)n.solo++;assert.notEqual(g?.id,'road-lucky','미로 상자와 행운 길 상자');}
  }
  for(const [k,v] of Object.entries(n))assert.ok(v>0,`표본에 ${k}가 없다`);
  const group=prop('crate',{reward:{type:'lucky',size:1,grouped:true}});
  assert.equal(nextGuide(screen({props:[group]}),{...never,calm:CALM_MAX}).id,'road-lucky','본편의 셋 중 하나 상자는 알린다');
});

test('무한모드 후반: 처음 보는 좀비가 몰려도 되돌릴 수 없는 길을 제때 먼저 알린다',()=>{
  // 기존 저장으로 후반에 들어온 상황: 모든 안내가 처음이고, 실제 구간 속도로 입구까지 달린다.
  let entries=0;
  for(let seed=1;seed<=3;seed++)for(let k=9;k<=40;k++){
    const m=buildSegment(seed*7919,k,120,1,0,{bk:true,terrain:true,obs:true});
    for(const [id,z0] of [...(m.divs??[]).map(d=>['road-fork-'+(d.kind==='horde'?'horde':'wall'),d.z0]),...(m.lanes??[]).map(l=>['road-'+l.k,l.z0])]){
      const seen=new Set();let since=99,count=0,at=null;entries++;
      for(let z=z0-90;z<z0&&at===null;z+=m.speed/60,since+=1/60){
        const g=nextGuide(screen({endless:{seg:k},squad:{x:0,z,n:120,pool:0,sp:[]},rows:m.rows,foes:m.foes,divs:m.divs??[],lanes:m.lanes??[]}),{seen:x=>seen.has(x),since,count,calm:CALM_MAX});
        if(g){seen.add(g.id);since=0;count++;if(g.id===id)at=z0-z;}
      }
      assert.ok(at>40,`구간 ${k} ${id}: ${at===null?'안 뜸':at.toFixed(1)+'m 앞'}`);
    }
  }
  assert.ok(entries>100);
});

test('본편의 갈림길은 양쪽 다 상자다',()=>{
  let forks=0;
  for(const [cycle,last] of [[1,C1_LEVELS],[2,C02_LEVELS]])for(let L=1;L<=last;L++){
    const d=prepareCampaignStageDefinition(L,cycle),lv=d.level??d;assert.ok(!lv.lanes?.length,'본편에는 칸막이 길이 없다');
    for(const o of lv.divs??[]){forks++;const c=lv.props.filter(p=>p.reward&&p.z>=o.z0&&p.z<=o.z1+1).sort((a,b)=>a.hp-b.hp);
      assert.equal(c.length,2);assert.ok(c[1].reward.v>c[0].reward.v,'체력이 큰 쪽이 보상도 크다');
      assert.equal(nextGuide(screen({squad:{x:0,z:o.z0-40,n:50,pool:0,sp:[]},divs:[o]}),never).id,'road-fork-crates');}
  }
  assert.ok(forks>0);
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
  assert.equal(hit('body-shotgun','shield'),.6);assert.ok(hit('body-rifle','shield')>1.2&&hit('sniper','shield')>1.2);
  assert.equal(P('bprop:door').defense,'building');
  assert.ok(hit('body-shotgun','building')>1.5&&hit('body-rifle','building')<1);assert.equal(hit('heavy','building'),1.5);assert.equal(hit('sniper','building'),.4); // APPROVED-DIFF: rounded sniper affinity (basePower 1.2).
  assert.equal(P('bprop:shutter').cycle.period,3);assert.equal(P('bprop:mine').hittable,false);
  const fire=P('bpolicy:field-fire').share,ticks=Math.round(1/P('bzone:fire').every);
  assert.ok(Math.abs(1-(1-fire)**ticks-.2)<.03);
  const exposed=foes.filter(x=>x.namespace==='bboss').flatMap(x=>x.data.patterns??[]).flatMap(p=>p.rest?[p.rest.exposed]:[]);
  assert.ok(exposed.length&&exposed.every(v=>v>=1.5));
  for(const x of TROOP_PROMOTION_TRIAL)assert.ok(RULE_GUIDES.promotion.text.includes(x.threshold+'명'));
  for(const kind of ['campaign','endless']){
    const p=GROWTH_PACE[kind]??GROWTH_PACE.default;
    assert.ok(heroGrowthGuide('fox',kind).text.includes(`${p.kills}마리마다 기본 공격 +${p.pct}%\n최대 +${MAX_GROWTH_BONUS_PCT}%`));
    assert.ok(heroGrowthGuide('bori',kind).text.includes(`${p.mm/1000}m마다 기본 공격 +${p.pct}%`));
  }
});

test('첫 줄은 작은 화면에서도 한 줄, 할 일은 두 줄 안',()=>{
  const all=[...[FOE_GUIDES,PROP_GUIDES,ROAD_GUIDES,RULE_GUIDES,ENTRY_GUIDES].flatMap(Object.values),...LEAD_IDS.flatMap(id=>[heroGrowthGuide(id,'campaign'),heroGrowthGuide(id,'campaign',{first:true}),heroGrowthGuide(id,'endless',{moved:true}),heroSkillGuide(id,1)])];
  for(const x of all){const [fact,todo,...rest]=x.text.split(' — ');
    assert.equal(rest.length,0,x.head);assert.ok(fact.length<=17,`${x.head}: ${fact}`);assert.ok(todo&&todo.split('\n').every(l=>l.length<=42),`${x.head}: ${todo}`);}
});

test('전투 화면은 이 모듈로만 고르고, 울리지 않는 옛 신호에 안내를 걸지 않는다',()=>{
  const guideImport=main.match(/import\s*\{([^}]+)\}\s*from\s*'\.\/battle\/guides\.js'/);
  assert.ok(guideImport,'battle/guides.js import');
  const guideBindings=guideImport[1].split(',').map(x=>x.trim());
  for(const name of ['GUIDE_TIP','SQUAD_COUNT','nextGuide'])assert.ok(guideBindings.includes(name),name);
  assert.equal(GUIDE_TIP,'g:');
  // 전투 엔진이 내지 않는 신호. 여기에 건 안내는 영영 뜨지 않는다.
  for(const t of ['heroReady','spitFire','split','fork','learn','obstacle','leapWarn','drain','drumHit','bossPat','lanes','gaunt'])
    assert.ok(!main.includes(`case '${t}':`),t);
  // 짚는 줄은 HUD가 실제로 만드는 줄이다. 묶음(display:contents)은 자리가 없어 짚을 수 없다.
  const hud=readFileSync(new URL('../../assets/battle/hud-status.js',import.meta.url),'utf8');
  for(const c of ['live-hud-growth-source','live-hud-growth-bonus'])assert.ok(GROWTH_AT.attack.includes(c)&&hud.includes(c),c);
  assert.match(hud,/growth\.append\(peak,source,bonus\)/);assert.ok(PEAK_ROW.endsWith('span:first-child'));
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  assert.ok(sw.includes("'./assets/battle/guides.js'"));
});

test('first and brief skill guides use the current battle kit',()=>{
  for(const [id,attack,defense] of [
    ['cat','게이트 강화','시설 공격 강화'],
    ['sprite','이동 속박','범위 연속 공격'],
    ['newt','대장·특수병 공격 강화','시설 공격 강화'],
  ])for(const brief of [false,true]){
    const hero={id,lv:3,charge:1},opts=seenSet('stars',...(brief?['skill']:[]));
    const raid=nextGuide(screen({hero,raid:{k:1,c:1}}),opts);
    const normal=nextGuide(screen({hero}),opts);
    assert.equal(!!raid.brief,brief);
    assert.ok(raid.text.includes(defense),raid.text);
    if(id!=='newt')assert.ok(!raid.text.includes(attack),raid.text);
    assert.ok(normal.text.includes(attack)&&!normal.text.includes(defense),normal.text);
  }
});


test('대포 안내는 실제 그린 대포 ID의 가림 없는 영역만 밝힌다',()=>{
  const cannon={...foe('cannon',25),id:71},bomb={...foe('bomb',24),id:72};
  const guide=nextGuide(screen({foes:[bomb,cannon]}),never);
  assert.equal(guide.id,'foe-cannon');assert.equal(guide.at.foeId,71);
  const a={id:71,left:100,right:145,top:100,bottom:160},b={id:72,left:100,right:140,top:121,bottom:165};
  assert.deepEqual(visibleFoeGuideBox([a,b],71,320,568),{left:100,right:145,top:100,bottom:121});
  assert.deepEqual(visibleFoeGuideBox([b,a],71,320,568),{left:100,right:145,top:100,bottom:160});
  assert.equal(visibleFoeGuideBox([a,{...b,left:95,right:150,top:95}],71,320,568),null);
  assert.equal(visibleFoeGuideBox([b],71,320,568),null);
});

test('안내할 대포가 다른 적 뒤에 숨으면 옆에 보이는 대포를 밝힌다',()=>{
  const box=(id,elite,left,right,top,bottom)=>({id,elite,left,right,top,bottom});
  // 실제 2장 L13, 360×800: 3번 대포 앞을 5번 폭탄 좀비가 가리고 4번 대포는 보인다.
  const hidden=box(3,'cannon',96,130,286,344),open=box(4,'cannon',140,174,286,344),bomb=box(5,'bomb',96,148,298,364);
  assert.deepEqual(clearestFoeGuideBox([hidden,open,bomb],3,360,800),{left:140,right:174,top:286,bottom:344},'삼분의 일 넘게 보이면 대포 전체를 밝힌다');
  assert.ok(clearestFoeGuideBox([hidden,open,bomb],3,360,800).left>=140,'가려진 대포의 이름표 조각을 짚지 않는다');
  assert.equal(clearestFoeGuideBox([hidden,{...bomb,top:280}],3,360,800),null,'보이는 대포가 없으면 다른 적을 짚지 않는다');
  const half={...open,right:200},wide={...bomb,right:192,top:290};
  assert.deepEqual(clearestFoeGuideBox([hidden,half,wide],3,360,800),visibleFoeGuideBox([hidden,half,wide],4,360,800),'많이 가리면 보이는 부분만');
  assert.equal(clearestFoeGuideBox([bomb],3,360,800),null);
});
