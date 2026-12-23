/* Static village illustration + unlocked functional menus. No map engine,
   object placement, camera, geometry or new progress state. */
import { prog } from './store.js';
import { BUILDINGS, townPopInfo, townDay, townDots, anyDot, nextStage, townStageInfo, rescueOf, rescueTarget, dayPhase } from './town.js';
import { campInfo } from './bond.js';
import { sendDot } from './send.js';
import { labOpen } from './lab.js';
import { boardOpen } from './fieldview.js';
import { biomeOf, MATES } from './roster.js';
import { P01_END } from './c1.js';

/* '다음 단계' 한 줄 */
export function nextText(d) {
  const n = nextStage(d);
  if (!n) return '마을이 가장 커졌어요';
  if (n.kind === 'level') return n.ending ? `다음 단계: 레벨 ${n.at}(대왕)을 깨면 — 고갯마을` : `다음 단계: 레벨 ${n.at}에서 (${n.left}판 남음)`;
  if (n.kind === 'end2') return '다음 단계: 2장을 끝내면';
  return `다음 단계: 한 장을 모두 ★3으로 (★ ${n.have}/${n.need})`;
}
/* 레벨 카드의 '구조 n/m' 한 줄(회차의 레벨 L — 구조는 1 · 2회차 이야기의 몫) */
export function rescueLine(d, cycle, L) {
  if (cycle > 2) return '';
  const st = (prog(d, cycle).stars[L] | 0);
  const R = rescueTarget(L);
  const got = rescueOf(L, st);
  const more = st < 3 ? ` · ${st ? '★'.repeat(st + 1) : '이기면'} ${rescueOf(L, st + 1)}명` : '';
  return `구조 ${got}/${R}${more}`;
}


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
  boss_p03_l05:'벽돌을 줍는 와장창',boss_p03_l10:'벽을 떠나지 않는 와장창',boss_p03_l15:'도시 안쪽으로 물러난 와장창',
  boss_p04_l05:'잊으면 안 아파',boss_p04_l10:'다시 열린 숲길',boss_p04_l16:'균사에 덮인 이름',
  boss_p05_l05:'하나만 더 넣으면 되는데',boss_p05_l10:'또 불을 넣는 화르륵',boss_p05_l16:'혼자 남은 화르륵',
  boss_p06_l05:'매표소 앞의 인사',boss_p06_l11:'빈 객석의 인사',boss_p06_l15:'또 그 인사',
  c1p03_ep3:'첫 번째 안건',c1p03_ep2:'새로 올라간 지붕',c1p03_ep4:'다시 만난 와장창',
};
export function recordTitle(title,id=''){
  const named=recordNamesById[String(id).replace(/^narrative-scene:/,'')];
  if(named)return named;
  const match=/^(?:br_([a-z]+)_(bond|daily|camp|discover|join)|join_([a-z]+))(?:_(\d+))?$/.exec(title);
  if(!match)return recordNames[title]??title;
  const [,mate,kind='join',joined,n]=match;
  const label={bond:'인연',daily:'일상 대화',camp:'특별 대화',discover:'첫 만남',join:'합류'}[kind];
  return (MATES[mate||joined]?.name??'동료')+' · '+label+(n?' '+Number(n):'');
}

// One navigation inventory: three stable groups; unlocked tabs derive from existing rules.
export const recordTabs = [
  {id:'past',name:'지난 이야기',opens:'past',screen:'scrPast'},
  {id:'log',name:'전투 기록',opens:'log',screen:'scrLog'},
];
export function villageGroups(d, flags = {}) {
  if (!flags.settled) return [];
  const tab=(id,name,screen)=>({id,name,opens:id,screen});
  const groups=[
    {id:'operations',name:'작전본부',tabs:[tab('levels','지역 선택','scrLevels')]},
    {id:'training',name:'훈련소',tabs:[tab('status','부대 현황','scrHero'),tab('hero','영웅 편성','scrHero'),{...tab('upg','부대 강화','scrUpg'),only:''},{...tab('ammo','탄종','scrUpg'),only:'ammo',opens:'upg'}]},
    {id:'social',name:'모닥불',tabs:[tab('daily','대화','scrSocial')]},
  ];
  const [ops,training]=groups;
  if(boardOpen(d))ops.tabs.push(tab('quests','의뢰','scrQuests'));
  if(flags.endlessMapOpen)ops.tabs.push(tab('dawn','원정','scrDawn'));
  if(flags.ammoOpen===false)training.tabs=training.tabs.filter(t=>t.id!=='ammo');
  if(labOpen(d))training.tabs.push(tab('lab','연구','scrLab'));
  if(flags.guardOpen)ops.tabs.push(tab('guard','수비대','scrGuard'),tab('fort','방어 시설','scrFort'));
  if(flags.petOpen)ops.tabs.push(tab('pet','호출·파견','scrPet'));
  return groups;
}
/* 아래 줄의 첫 칸. 기능군과 같은 수준이고 탭은 없다. */
export const HOME = {id:'home',name:'홈'};
// Records are a home shortcut, not an operations-center tab. Keep both routes in the unlock inventory.
export const villageMenus=(d,flags)=>flags?.settled?[...villageGroups(d,flags).flatMap(g=>g.tabs),...recordTabs]:[];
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
  for(const [id,opens] of [['btnTownLevels','levels'],['btnTownGear','hero'],['btnTownLog','past'],['btnTownDefense','guard']])
    $(id).addEventListener('click',()=>onOpen({opens}));
  $('townNewsOpen').addEventListener('click',()=>onNewsOpen?.());
  newsClose.addEventListener('click',()=>{news.hidden=true;if(onNewsClose?.())newsClose.focus({preventScroll:true});else $('btnPlay').focus({preventScroll:true});});
  function render(d,flags={}){
    settled=!!flags.settled;
    host.hidden=!settled;
    root.toggleAttribute('data-static-village',settled);
    root.dataset.tier=settled?townStageInfo(d).tier:'tent';
    root.dataset.phase=dayPhase(d).id;
    $('townStage').textContent=settled?biomeOf(P01_END).name:'정착 전'; // 첫 정착지(P01 끝 지역) 이름
    $('townPop').textContent='주민 '+townPopInfo(d).total+'명';
    $('townDay').textContent=(townDay(d)+1)+'일째 · '+dayPhase(d).name;
    const dots=townDots(d,flags);
    dots.camp=!!(dots.camp||dots.forge||dots.depot||dots.armory);
    dots.radio=!!(dots.radio||(flags.petOpen&&sendDot(d)));
    dots.campfire=settled&&campInfo(d).due;
    const groups=villageGroups(d,flags);
    const groupDot=g=>g.id==='training'?!!(dots.camp||dots.lodge||dots.lab):g.id==='social'?!!(dots.campfire||dots.grow):!!(dots.hq||dots.quests||(flags.guardOpen&&(dots.guard||dots.fort))||(flags.petOpen&&dots.radio));
    $('townNext').textContent=settled?'마을에서 이용할 장소를 선택하세요':'';
    const key=groups.map(g=>g.id+':'+groupDot(g)).join('|');
    if(key!==menuKey){
      menuKey=key;list.replaceChildren();
      for(const group of [HOME,...groups]){
        const b=document.createElement('button');b.type='button';b.className='btn small town-service-button';
        b.dataset.group=group.id;
        const icon=document.createElement('i');icon.className='town-nav-icon';icon.setAttribute('aria-hidden','true');
        b.append(icon,group.name);
        if(group===HOME)b.setAttribute('aria-current','page');   // 지금 있는 곳
        else{b.classList.toggle('novel',groupDot(group));b.addEventListener('click',()=>onOpen({group:group.id}));}
        list.append(b);
      }
    }
    $('btnFacilities').hidden=true;$('btnTownGuard').hidden=true;$('btnTownCamp').hidden=true;
    $('btnTownMates').hidden=settled;
    $('btnTownDefense').hidden=!(settled&&flags.guardOpen);
    $('btnTownDefense').classList.toggle('novel',!!(dots.guard||dots.fort));
    selectMenu(menuOpen);
    return anyDot(dots);
  }
  return {
    render,dotsOf:(d,flags)=>townDots(d,flags),
    showFirstReturn(){if(settled)firstReturn.hidden=false;},
    showNews(text,remaining=0){news.hidden=false;newsText.textContent=text;newsCount.hidden=remaining<=0;newsCount.textContent=remaining>0?remaining+'개 더':'';newsClose.setAttribute('aria-label',remaining>0?'다음 마을 소식':'마을 소식 닫기');},
    hideNews(){news.hidden=true;},
    setActive(on){if(!on){selectMenu(false);firstReturn.hidden=true;news.hidden=true;}},
  };
}
