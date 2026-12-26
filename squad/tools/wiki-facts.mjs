// 위키에 적히는 제품 수치의 유일한 출처. 값은 모두 제품 코드에서 읽고 여기에 숫자를 직접 적지 않는다.
// 손으로 쓰는 위키 문서는 <!--fact:이름-->값<!--/fact--> 자리에 이 값을 받는다. 채우기는 tools/wiki.mjs가 한다.
import {readFileSync} from 'node:fs';
import {GUNS,AMMO,ammoText} from '../assets/roster.js';
import {ammoLiveText} from '../assets/catalog/combat-tuning.js';
import {MATES_DATA} from '../assets/catalog/roster-legacy-data.js';
import {UNLOCK,RAID} from '../assets/core.js';
import {C1_LEVELS,RAID_AT,worldEnd,growthV3Stage} from '../assets/c1.js';
import {C02_LEVELS,c02RewardLevel,c02AmmoEvent} from '../assets/c02.js';
import {C02_MAP_TYPES,c02BalanceIds} from '../assets/mode/c02-balance.js';
import {MAP_TYPES} from '../assets/mode/map-types.js';
import {C01_SCENES,C01_TROOPS} from '../assets/mode/c01-campaign.js';
import {STAGE_ROUTES} from '../assets/battle/stage-routes.js';
import {TROOP_PROMOTION_TRIAL,HERO_DAMAGE_COEFFICIENTS,GROWTH_PACE,MAX_GROWTH_BONUS_PCT} from '../assets/battle/growth.js';
import {FACILITY_UNLOCK} from '../assets/facilities.js';

const need=(ok,message)=>{if(!ok)throw Error(message)};
const level=id=>{const n=c02RewardLevel(id);need(Number.isSafeInteger(n),'C02 보상 레벨 없음: '+id);return n;};
const coreText=readFileSync(new URL('../assets/core.js',import.meta.url),'utf8');
// core.js가 내보내지 않는 '이미 배운 병과' 문턱. 형태가 바뀌면 조용히 틀리지 않고 여기서 멈춘다.
const learned=coreText.match(/const SP_LEARNED = \{ \.\.\.UNLOCK, ([^}]+)\}/)?.[1];
need(learned,'core.js SP_LEARNED 형태가 바뀌었습니다. wiki-facts.mjs를 맞추세요.');
export const LEARNED_SPECIAL=Object.fromEntries([...learned.matchAll(/(\w+): (\d+)/g)].map(([,k,v])=>[k,Number(v)]));
for(const k of ['medic','sniper','rocket'])need(LEARNED_SPECIAL[k]&&UNLOCK[k],'특수병 출현 문턱 없음: '+k);

const v3=[[1,C1_LEVELS],[2,C02_LEVELS]].map(([cycle,count])=>{
  const on=Array.from({length:count},(_,i)=>i+1).filter(L=>growthV3Stage(L,cycle));
  return {cycle,count,on:on.length};
});
need(v3.every(x=>x.on===x.count||x.on===0),'V3 적용 범위가 장 일부로 바뀌었습니다. 위키 문장을 함께 고치세요.');
const routeLevels=Object.keys(STAGE_ROUTES).map(k=>k.split(':').map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
const byGroup=(pairs)=>{const m=new Map();for(const [g,n] of pairs)(m.get(g)??m.set(g,[]).get(g)).push(n);return [...m].map(([g,n])=>g+' L'+n.join('·')).join(', ');};
const coefs=new Map();
for(const m of MATES_DATA){const v=HERO_DAMAGE_COEFFICIENTS['bhero:'+m.key];if(v!==undefined&&v!==1){if(!coefs.has(v))coefs.set(v,[]);coefs.get(v).push(m.name);}}
// 별과 2장 진행을 함께 요구하고 마을 소개 장면으로 열리는 탄종.
const eventAmmo=Object.keys(AMMO).filter(k=>c02AmmoEvent(k)).sort((a,b)=>level(a)-level(b)).map(k=>AMMO[k].name+' ★'+AMMO[k].stars+'+C02 L'+level(k));
const joins=kind=>MATES_DATA.filter(m=>m.joinKind===kind).sort((a,b)=>a.joinAt-b.joinAt).map(m=>m.name+' L'+m.joinAt).join('·');
const meters=mm=>mm/1000+'m';
const pace=p=>({kill:p.kills+'회마다 +'+p.pct+'%p',move:meters(p.mm)+'마다 +'+p.pct+'%p'});
const stars=k=>'★'+GUNS[k].stars;
const acidByGun=Object.keys(GUNS).map(g=>{const n=ammoLiveText('acid',0,g).match(/초당 (.+?발)분/)?.[1];return n&&GUNS[g].name+' '+n;});
need(acidByGun.every(Boolean),'부식탄 설명 형태가 바뀌었습니다: '+ammoLiveText('acid',0));

/** 탄종 효과 한 줄. 게임 화면이 쓰는 문장을 그대로 쓴다. */
export const ammoEffect=key=>key==='acid'?ammoLiveText('acid',0).replace(/초당 .+?발분/,'초당 '+acidByGun.join('·')+'분')
  :AMMO[key]&&(ammoLiveText(key,0)||ammoText(key,'rifle').good.replace(/\(무한모드 전용\)$/,''));

export const FACTS={
  'c01.levels':C1_LEVELS+'판','c02.levels':C02_LEVELS+'판','story.levels':C1_LEVELS+C02_LEVELS+'판',
  'c01.settle':'L'+worldEnd(0),'c01.raid':'L'+RAID_AT[0],
  'raid.folk':RAID.folk.groups+'무리, 한 무리는 시작 병력의 '+Math.round(RAID.folk.frac*100)+'%('+RAID.folk.min+'명 이상)',
  'v3.scope':v3.filter(x=>x.on).map(x=>x.cycle+'장 L1–'+x.count).join('·'),
  'routes.count':routeLevels.length+'판','routes.levels':byGroup(routeLevels.map(([c,L])=>['C0'+c,L])),
  'c02.balance':c02BalanceIds.join(' · '),
  'maptype.names':Object.values(MAP_TYPES).map(x=>x.name).join('·'),
  'maptype.levels':byGroup(Object.keys(C02_MAP_TYPES).map(id=>id.replace('-',' ').split(':'))),
  'maptype.c01':Object.keys(MAP_TYPES).map(k=>[MAP_TYPES[k].name,Object.keys(C01_SCENES).filter(L=>C01_SCENES[L].type===k)]).filter(([,l])=>l.length).map(([n,l])=>n+' L'+l.join('·')).join(', '),
  'c01.troops':C01_TROOPS.first+'명 → '+C01_TROOPS.last+'명',
  'promotion.steps':TROOP_PROMOTION_TRIAL.map(x=>x.threshold+'명 '+x.name+' +'+x.pct+'%/'+x.seconds+'초').join(', '),
  'hero.coefs':[...coefs].sort((a,b)=>b[0]-a[0]).map(([v,n])=>n.join('·')+' ×'+v).join(', '),
  'growth.kills':'캠페인 '+pace(GROWTH_PACE.campaign).kill+', 무한 '+pace(GROWTH_PACE.default).kill,
  'growth.distance':'캠페인 '+pace(GROWTH_PACE.campaign).move+', 무한 '+pace(GROWTH_PACE.default).move,
  'growth.max':'+'+MAX_GROWTH_BONUS_PCT+'%',
  'gun.unlock':Object.entries(GUNS).map(([k,g])=>g.stars?g.name+' 누적 '+stars(k):g.name+' 기본').join(', '),
  'special.medic':'L'+UNLOCK.medic,'special.sniper':'L'+UNLOCK.sniper,'special.rocket':'L'+UNLOCK.rocket,
  'special.c01':'의무병 L'+UNLOCK.medic+'·저격수 L'+UNLOCK.sniper+'·로켓병 L'+UNLOCK.rocket,
  'special.learned':'의무병 L'+LEARNED_SPECIAL.medic+'·저격수 L'+LEARNED_SPECIAL.sniper+'·로켓병 L'+LEARNED_SPECIAL.rocket,
  'ammo.event':eventAmmo.join('·'),'ammo.acid':'C02 L'+level('acid'),
  'join.c01':joins('clear'),'join.stars':MATES_DATA.filter(m=>m.joinKind==='stars').map(m=>m.name+' 누적 ★'+m.joinAt).join('·'),'join.c02':joins('c02-clear'),
  'ammo.cure.stars':'★'+AMMO.cure.stars,
  'unlock.slot2':'C02 L'+level('slot2'),'unlock.slot3':'C02 L'+level('slot3'),'unlock.dispatch':'C02 L'+level('dispatch'),
  'unlock.relics':'C02 L'+level('relics'),'unlock.research':'C02 L'+level('research'),
  'facility.story':'감시탑 C01 L'+(FACILITY_UNLOCK.tower-1)+', 종탑 C01 L'+(FACILITY_UNLOCK.bell-1)+', 조명등 C01 L'+(FACILITY_UNLOCK.lamp-1)+', 의무실 C01 L'+(FACILITY_UNLOCK.infirmary-1)+', 탄약고 C01 L'+(FACILITY_UNLOCK.magazine-1),
  'facility.special':'기관총탑 C02 L'+level('mg-tower')+', 박격포 C02 L'+level('mortar'),
};
for(const [k,v] of Object.entries(FACTS))need(typeof v==='string'&&v&&!/undefined|NaN|Infinity/.test(v),'위키 사실값 오류: '+k+' = '+v);

const SLOT=/<!--fact:([a-z0-9.]+)-->([\s\S]*?)<!--\/fact-->/g;
export function fillFacts(text,where='',used){
  const out=text.replace(SLOT,(_,id)=>{need(Object.hasOwn(FACTS,id),where+': 없는 사실값 '+id);used?.add(id);return '<!--fact:'+id+'-->'+FACTS[id]+'<!--/fact-->';});
  need((out.match(/<!--fact:/g)??[]).length===(out.match(/<!--\/fact-->/g)??[]).length&&!/<!--fact:/.test(out.replace(SLOT,'')),where+': 닫히지 않은 사실값 자리');
  return out;
}
