/* Static village illustration + unlocked functional menus. No map engine,
   object placement, camera, geometry or new progress state. */
import { guardOn, guardN } from './guard.js';
import { BUILDINGS, townPop, townDay, townStageInfo, dayPhase } from './town.js';
import { alertAt } from './alerts.js';
import { labOpen } from './lab.js';
import { callOpen } from './c02.js';
import { boardOpen } from './fieldview.js';
import { biomeOf, MATES, BIOMES } from './roster.js';
import { P01_END, C1_LEVELS, worldOf, RAID_AT } from './c1.js';
import { C02_REGIONS, C02_LEVELS, c02RegionAt, c02RewardLevel } from './c02.js';
import { MATES_DATA } from './catalog/roster-legacy-data.js';
import { FACILITY_UNLOCK, FACILITY_C02_REWARD } from './facilities.js';
import { CLASS } from './guard.js';
import { narrativeSceneId } from './domain/scene.js';
import { fillBottomNav } from './bottomnav.js';
import { villagePlate } from './settlementart.js';


// 제목이 원고 키인 장면에만 마을 기록용 이름을 붙인다.
const recordNames={
  prologue:'프롤로그',p01_ep2:'휴게소 앞',p01_ep3:'보건소 앞의 표지판',
  p01_boss:'대왕 우락이',dawn1_1:'대왕 우락이와의 결전 후',p01_settlement:'첫 마을 정착',
  raid_form:'수비대 결성',dawn1_2:'기지에 찾아온 여명',
};
// 제작용 제목(C1-P0n …)을 쓰는 장면은 장면 번호로 이름을 붙인다. 원고 파일은 그대로 둔다.
const recordNamesById={
  boss_p01_l05:'정류장을 막아선 우락이',boss_p01_l10:'정류장을 지키는 우락이',
  boss_p02_l05:'교대를 기다리는 빙수',boss_p02_l10:'비어 있는 근무표',boss_p02_l15:'아직도 오지 않은 교대',
  boss_p03_l05:'벽돌을 끌어안은 와장창',boss_p03_l10:'벽돌을 도로 내리는 와장창',boss_p03_l15:'도시 안쪽으로 물러난 와장창',
  boss_p04_l05:'하얘진 숲길',boss_p04_l10:'둘이 친해?',boss_p04_l16:'개구리 연못으로',
  boss_p05_l05:'하나만 더',boss_p05_l10:'또 불을 넣는 화르륵',boss_p05_l16:'혼자 남은 화르륵',
  boss_p06_l05:'매표소 앞의 인사',boss_p06_l11:'빈 객석의 인사',boss_p06_l15:'또 그 인사',
  c1p03_ep3:'첫 번째 안건',c1p03_ep2:'새로 올라간 지붕',c1p03_ep4:'대왕 와장창',
};
/** 지난 이야기 목록에 보일 장면 제목을 만든다. */
export function recordTitle(title,id=''){
  const named=recordNamesById[String(id).replace(/^narrative-scene:/,'')];
  if(named)return named;
  const match=/^(?:br_([a-z]+)_(bond|daily|camp|discover|join)|join_([a-z]+))(?:_(\d+))?$/.exec(title);
  if(!match)return recordNames[title]??title;
  const [,mate,kind='join',joined,n]=match;
  const label={bond:'인연',daily:'일상 대화',camp:'특별 대화',discover:'첫 만남',join:'합류'}[kind];
  return (MATES[mate||joined]?.name??'동료')+' · '+label+(n?' '+Number(n):'');
}

// Replays are a presentation-only projection of N01's existing visible history.
export const PAST_TYPES = Object.freeze([{id:'story',label:'본편'},{id:'village',label:'마을'}]);
const archiveTown = new Set([
  'raid_form','br_p02_chief','c1p03_ep3','c1p03_ep7',
  'br_eutteum_pair_mungchi_01','c02p01_meal','br_click_settle',
  'c02p03_report','c02p03_kong','c02p03_tail','c02p04_line','c02p05_mic','br_eutteum_progress_c2_04','br_click_pair_puppy_01',
  'c02p04_half','c02p04_watch','c02p05_guest','br_cat_daily_19',
  'c02p06_bite','c02p06_late','br_click_pair_penguin_01'
]);
const conditionLeaves = c => c?.children ? c.children.flatMap(conditionLeaves) : c ? [c] : [];
/** 이미 본 특별·동료 대화는 모닥불의 해당 동료에서 다시 볼 수 있다. */
export function campfirePastRecords(catalog, visibleIds, mateId) {
  return catalog.list('narrative-scene').filter(def=>{
    if(def.data.trigger!=='event'||!visibleIds.has(narrativeSceneId(def)))return false;
    return conditionLeaves(def.data.condition).some(c=>{
      if(c.metric?.kind!=='trigger-event'||c.op!=='eq')return false;
      const [kind,...parts]=c.value.split(':');
      return kind==='camp'&&parts[0]===mateId||kind==='pair'&&parts.includes(mateId);
    });
  }).sort((a,b)=>a.data.priority-b.data.priority||a.id.localeCompare(b.id));
}
function archiveKey(def) {
  const d=def.data, id=def.id.slice('narrative-scene:'.length), leaves=conditionLeaves(d.condition);
  const events=leaves.filter(x=>x.metric?.kind==='trigger-event'&&x.op==='eq').map(x=>x.value);
  // Only the conversations really served by the campfire: do not erase C2
  // campaign scenes that happen to have a daily/pair manuscript key.
  if(d.trigger==='event'&&events.some(e=>/^(daily|bond|camp|pair):/.test(e)))return null;
  const joins=events.find(e=>e.startsWith('join:'))?.slice(5);
  const mate=MATES_DATA.find(m=>m.key===joins);
  const feature=leaves.find(x=>x.fact?.kind==='feature-new')?.fact.id;
  const c2=leaves.some(x=>x.metric?.kind==='trigger-cycle'&&x.value===2||
    x.metric?.kind==='max-cleared-level'&&x.metric.cycle===2||
    x.metric?.kind==='ended-cycles'&&x.op==='gte'&&x.value>=1);
  const cycle=c2||mate?.joinKind==='c02-clear'||mate?.joinKind==='c02-ending'||mate?.joinKind==='c01-c02-perfect'?2:1;
  const type=events.some(e=>['town-talk','town-unlock','sortie-prep'].includes(e))||archiveTown.has(id)?'village':'story';
  const clear=leaves.filter(x=>x.metric?.kind==='max-cleared-level'&&['eq','gte'].includes(x.op)&&typeof x.value==='number').map(x=>x.value);
  const target=leaves.find(x=>x.metric?.kind==='trigger-level'&&x.op==='eq')?.value;
  let L=d.trigger==='first'?0:d.trigger==='card'?target:d.trigger==='ending'?(cycle===1?C1_LEVELS:C02_LEVELS):clear.length?Math.max(...clear):null;
  if(L==null&&mate)L=mate.joinKind==='stars'?Math.ceil(mate.joinAt/3):mate.joinAt;
  if(L==null&&feature) {
    const unit=CLASS[feature];
    if(unit)L=Math.max(RAID_AT[unit.k-1],unit.afterL??0);
    else if(feature==='quests'||feature==='lab')L=C02_LEVELS;
    else if(FACILITY_C02_REWARD[feature])L=c02RewardLevel(FACILITY_C02_REWARD[feature]);
    else if(FACILITY_UNLOCK[feature])L=FACILITY_UNLOCK[feature]-1;
  }
  const safeReturn=leaves.some(x=>x.fact?.kind==='first-raid-safe-return');
  if(L==null&&safeReturn)L=RAID_AT[0];
  // Unanchored future scenes remain visible in their chapter, after known events.
  if(!Number.isFinite(L))L=cycle===1?C1_LEVELS:C02_LEVELS;
  const region=cycle===1?worldOf(Math.max(1,L)):c02RegionAt(Math.max(1,L))?.index??C02_REGIONS.length-1;
  const title=cycle===1?BIOMES[region]?.name:C02_REGIONS[region]?.title;
  // Both post-credits joins belong after the ending in the park archive.
  const postEnding=['c02-ending','c01-c02-perfect'].includes(mate?.joinKind);
  const phase=postEnding?4:safeReturn?3:({first:-1,card:0,after:1,ending:3,event:2,followup:2}[d.trigger]??4);
  return {type,cycle,L,phase,priority:d.priority,region,title};
}
/** 지난 이야기: 본편·마을을 장·지역·진행 기준으로 묶는다(저장/해금은 수정하지 않음). */
export function pastStoryGroups(catalog, visible) {
  const entries=new Map(visible.map(s=>[s.id,s]));
  const rows=catalog.list('narrative-scene').flatMap((def,order)=>{
    const entry=entries.get(narrativeSceneId(def)),key=entry&&archiveKey(def);
    return key?[{...key,order,entry}]:[];
  }).sort((a,b)=>a.cycle-b.cycle||a.L-b.L||a.phase-b.phase||a.priority-b.priority||a.order-b.order);
  return Object.fromEntries(PAST_TYPES.map(({id:kind})=>{
    const groups=[];
    for(const row of rows.filter(r=>r.type===kind)){
      const key=row.cycle+':'+row.region;
      let group=groups.at(-1);
      if(group?.key!==key){group={key,title:row.cycle+'장 · '+(row.title??'기타 이야기'),entries:[]};groups.push(group);}
      group.entries.push(row.entry);
    }
    return [kind,groups];
  }));
}

// One navigation inventory: three stable groups; unlocked tabs derive from existing rules.
export const recordTabs = [
  {id:'past',name:'지난 이야기',opens:'past',screen:'scrPast'},
  {id:'log',name:'전투 기록',opens:'log',screen:'scrLog'},
];
/** 마을 메뉴 세 묶음(작전본부 · 훈련소 · 모닥불)과 열린 탭을 정한다. */
export function villageGroups(d, flags = {}) {
  if (!flags.settled) return [];
  const tab=(id,name,screen)=>({id,name,opens:id,screen});
  const groups=[
    {id:'operations',name:'작전본부',tabs:[tab('levels','지역 선택','scrLevels')]},
    {id:'training',name:'훈련소',tabs:[tab('status','부대 현황','scrHero'),tab('hero','동료 편성','scrHero'),{...tab('upg','부대 강화','scrUpg'),only:''},{...tab('ammo','탄종','scrUpg'),only:'ammo',opens:'upg'}]},
    {id:'social',name:'모닥불',tabs:[tab('daily','대화','scrSocial')]},
  ];
  const [ops,training]=groups;
  if(boardOpen(d))ops.tabs.push(tab('quests','의뢰','scrQuests'));
  if(flags.endlessMapOpen)ops.tabs.push(tab('dawn','침식 수색','scrDawn'));
  if(flags.ammoOpen===false)training.tabs=training.tabs.filter(t=>t.id!=='ammo');
  if(labOpen(d))training.tabs.push(tab('lab','연구','scrLab'));
  if(flags.guardOpen)ops.tabs.push(tab('guard','마을 방어','scrRaid'));
  if(callOpen(d))ops.tabs.push(tab('pet','호출·파견','scrPet'));
  return groups;
}
/* 아래 줄의 첫 칸. 기능군과 같은 수준이고 탭은 없다. */
export const HOME = {id:'home',name:'마을'};
// Records are a home shortcut, not an operations-center tab. Keep both routes in the unlock inventory.
export const villageMenus=(d,flags)=>flags?.settled?[...villageGroups(d,flags).flatMap(g=>g.tabs),...recordTabs]:[];
/** 마을 첫 화면(배경 · 소식 · 메뉴)을 만든다. */
export function createTownView({ root, host, onOpen, onNewsOpen, onNewsClose }) {
  const $=id=>root.querySelector('#'+id);
  const firstReturn=$('townFirstReturn'), news=$('townNews'), newsText=$('townNewsText'), newsClose=$('townNewsClose');
  const newsCount=document.createElement('small');newsCount.className='town-news-count';news.querySelector('b').after(newsCount);
  const menu=$('townMenu'),menuToggle=$('btnTownMenu'),list=$('townFacilityList'),facilities=$('townFacilities');
  let settled=false,menuOpen=false,menuKey='';
  function selectMenu(open,focus=false){
    menuOpen=open;menu.hidden=!open;facilities.hidden=!settled||open;
    menuToggle.setAttribute('aria-expanded',String(open));
    if(focus)(open?$('townMenuClose'):menuToggle).focus({preventScroll:true});
  }
  menuToggle.addEventListener('click',()=>selectMenu(!menuOpen,true));
  $('townMenuClose').addEventListener('click',()=>selectMenu(false,true));
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen){e.stopPropagation();selectMenu(false,true);}});
  $('btnTownMates').addEventListener('click',()=>onOpen(BUILDINGS.find(b=>b.id==='lodge')));
  // SSD7 home: same openers as the group tabs (existing openBuilding checks unlocks).
  for(const [id,opens] of [['btnTownLevels','levels'],['btnTownGear','hero'],['btnTownLog','past']])
    $(id).addEventListener('click',()=>onOpen({opens}));
  $('townNewsOpen').addEventListener('click',()=>onNewsOpen?.());
  newsClose.addEventListener('click',()=>{news.hidden=true;if(onNewsClose?.())newsClose.focus({preventScroll:true});else $('btnPlay').focus({preventScroll:true});});
  function render(d,flags={},alerts=[]){
    settled=!!flags.settled;
    host.hidden=!settled;
    root.toggleAttribute('data-static-village',settled);
    const stage=townStageInfo(d),phase=dayPhase(d).id,plate=villagePlate(stage,phase);
    root.dataset.tier=settled?stage.tier:'tent';
    root.dataset.phase=phase;
    root.dataset.plate=plate.art.split('.').pop()+(plate.glow?'-dusk':'');
    host.style.setProperty('--town-stage-art','var(--'+plate.art.replaceAll('.','-')+')');
    host.toggleAttribute('data-glow',plate.glow);
    $('townStage').textContent=settled?biomeOf(P01_END).name:'정착 전'; // 첫 정착지(P01 끝 지역) 이름
    $('townDay').textContent=(townDay(d)+1)+'일째 · '+dayPhase(d).name;
    $('townPop').hidden=!settled;
    $('townPop').textContent='주민 '+townPop(d).toLocaleString('ko')+'명'+(guardOn(d)?' · 수비대 '+guardN(d).toLocaleString('ko')+'명':'');
    const groups=villageGroups(d,flags);
    const groupAlert=g=>alertAt(alerts,g.id);
    $('townNext').textContent=settled?'마을에서 이용할 장소를 선택하세요':'';
    const key=groups.map(g=>g.id+':'+groupAlert(g)).join('|');
    if(key!==menuKey){
      menuKey=key;
      fillBottomNav(list,[HOME,...groups],HOME.id,group=>onOpen({group:group.id}),groupAlert);
      for(const b of list.children)b.dataset.group=b.dataset.navGroup;
    }
    $('btnFacilities').hidden=true;$('btnTownGuard').hidden=true;$('btnTownCamp').hidden=true;
    $('btnTownMates').hidden=settled;
    selectMenu(menuOpen);
  }
  return {
    render,
    showFirstReturn(){if(settled)firstReturn.hidden=false;},
    /* unread>0: 새 소식 글과 안 읽은 개수. 0: 지난 소식을 다시 여는 작은 칸만 남긴다. */
    showNews(text,unread=0){news.hidden=false;news.classList.toggle('is-quiet',!unread);newsText.textContent=unread?text:'';newsClose.hidden=!unread;
      newsCount.hidden=!unread;newsCount.textContent=unread?String(unread):'';newsCount.setAttribute('aria-label','안 읽은 소식 '+unread+'개');
      newsClose.setAttribute('aria-label',unread>1?'다음 마을 소식':'마을 소식 확인');},
    hideNews(){news.hidden=true;},
    setActive(on){if(!on){selectMenu(false);firstReturn.hidden=true;news.hidden=true;}},
  };
}
