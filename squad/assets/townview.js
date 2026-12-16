/* Static village illustration + unlocked functional menus. No map engine,
   object placement, camera, geometry or new progress state. */
import { MATES } from './roster.js';
import { prog } from './store.js';
import { BUILDINGS, TOWN_STAGES, townPopInfo, townStageInfo, townDay, townDots, anyDot, nextStage, rescueOf, rescueTarget, dayPhase } from './town.js';
import { campInfo, plazaInfo } from './bond.js';
import { sendDot } from './send.js';
import { labOpen } from './lab.js';
import { boardOpen } from './fieldview.js';

/* '다음 단계' 한 줄 */
export function nextText(d) {
  const n = nextStage(d);
  if (!n) return '마을이 가장 커졌어요';
  if (n.kind === 'level') return n.ending ? `다음 단계: 레벨 ${n.at}(대왕)을 깨면 — 고갯마을` : `다음 단계: 레벨 ${n.at}에서 (${n.left}판 남음)`;
  if (n.kind === 'end2') return '다음 단계: 2회차를 끝내면';
  return `다음 단계: 한 회차를 모두 ★3으로 (★ ${n.have}/${n.need})`;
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


export function villageMenus(d, flags = {}) {
  if (!flags.settled) return [];
  const byId=id=>BUILDINGS.find(b=>b.id===id);
  const entries=[
    {...byId('hq'),name:'작전본부'},
    {...byId('camp'),name:'훈련·정비',only:''},
    {...byId('lodge'),name:'동료'},
    {id:'life',name:'생활 시설',opens:'deco'},
  ];
  if (flags.guardOpen) entries.push(byId('guard'),byId('fort'));
  if (flags.petOpen) entries.push(byId('radio'));
  if (boardOpen(d)) entries.push({id:'quests',name:'의뢰 게시판',opens:'quests'});
  if (labOpen(d)) entries.push({id:'lab',name:'연구소',opens:'lab'});
  if (campInfo(d).open) entries.push({id:'campfire',name:'모닥불',opens:'campfire'});
  return entries;
}
export function createTownView({ root, host, onOpen, onVisit, onCamp, onNewsClose }) {
  const $=id=>root.querySelector('#'+id);
  const firstReturn=$('townFirstReturn'), news=$('townNews'), newsText=$('townNewsText'), newsClose=$('townNewsClose');
  const newsCount=document.createElement('small');newsCount.className='town-news-count';newsText.after(newsCount);
  const menu=$('townMenu'),menuToggle=$('btnTownMenu'),list=$('townFacilityList'),facilities=$('townFacilities');
  const visitList=$('townVisitList'),reply=$('townVisitReply');
  let settled=false,menuOpen=false,visits=[],visitKey='',menuKey='',speaking=false;
  function selectMenu(open,focus=false){
    menuOpen=open;menu.hidden=!open;facilities.hidden=!settled||open;
    menuToggle.setAttribute('aria-expanded',String(open));
    if(focus)(open?$('townMenuClose'):menuToggle).focus({preventScroll:true});
  }
  menuToggle.addEventListener('click',()=>selectMenu(!menuOpen,true));
  $('townMenuClose').addEventListener('click',()=>selectMenu(false,true));
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen){e.stopPropagation();selectMenu(false,true);}});
  $('btnTownMates').addEventListener('click',()=>onOpen(BUILDINGS.find(b=>b.id==='lodge')));
  newsClose.addEventListener('click',()=>{news.hidden=true;if(onNewsClose?.())newsClose.focus({preventScroll:true});else $('btnPlay').focus({preventScroll:true});});
  async function speak(id){
    if(speaking||!settled)return;
    const visit=visits.find(v=>v.id===id);if(!visit)return;
    speaking=true;
    try{
      const result=visit.tapped?visit:await onVisit(id);
      if(result?.skipSpeak)return;
      if(!visit.tapped&&!result?.ok){reply.textContent=result?.why||'지금은 이야기할 수 없어요';return;}
      reply.textContent=MATES[id].name+' · '+(result.line||'오늘 이야기를 나눴어요.')+(!visit.tapped&&result.gain>0?' · 인연 +'+result.gain:'');
    }catch{reply.textContent='처리하지 못했어요. 다시 시도해 주세요.';}
    finally{speaking=false;}
  }
  function renderVisits(who){
    visits=who;
    const key=who.map(v=>v.id+':'+!!v.tapped).join('|');
    if(key!==visitKey){visitKey=key;visitList.replaceChildren();
      for(const v of who){
        const b=document.createElement('button');b.type='button';b.className='btn small';
        b.textContent=MATES[v.id].name+(v.tapped?' · 대화 완료':' · 대화');
        b.addEventListener('click',()=>void speak(v.id));visitList.append(b);
      }
    }
    visitList.hidden=!settled||!who.length;
  }
  function render(d,flags={}){
    settled=!!flags.settled;
    host.hidden=!settled;
    root.toggleAttribute('data-static-village',settled);
    const info=TOWN_STAGES[flags.villageStage]||townStageInfo(d);
    root.dataset.tier=info.tier;root.dataset.phase=dayPhase(d).id;
    $('townStage').textContent=settled?(flags.villageStage===1?'임시 정착지':info.name):'정착 전';
    $('townPop').textContent='주민 '+townPopInfo(d).total+'명';
    $('townDay').textContent=(townDay(d)+1)+'일째 · '+dayPhase(d).name;
    $('townNext').textContent=flags.villageStage===1?'다음 확장 · 무너진 도시 10판':flags.villageStage===2?'다음 확장 · 용암 협곡 마지막 판':flags.villageStage===3?'C1 마을 확장 완료':nextText(d);
    const dots=townDots(d,flags);
    dots.camp=!!(dots.camp||dots.forge||dots.depot||dots.armory);
    dots.radio=!!(dots.radio||(flags.petOpen&&sendDot(d)));
    dots.campfire=settled&&campInfo(d).due;
    const entries=villageMenus(d,flags);
    const key=entries.map(b=>b.id+':'+!!dots[b.id]).join('|');
    if(key!==menuKey){
      menuKey=key;list.replaceChildren();
      for(const entry of entries){
        const b=document.createElement('button');b.type='button';b.className='btn small town-service-button';
        b.dataset.service=entry.id;b.textContent=entry.name;
        b.classList.toggle('novel',!!dots[entry.id]);
        b.addEventListener('click',()=>{if(entry.opens==='campfire')onCamp();else onOpen(entry);});
        list.append(b);
      }
    }
    $('btnFacilities').hidden=true;$('btnTownGuard').hidden=true;$('btnTownCamp').hidden=true;
    $('btnTownMates').hidden=settled;$('btnTownDecor').hidden=true;
    selectMenu(menuOpen);
    renderVisits(settled?plazaInfo(d).who:[]);
    return anyDot(dots);
  }
  return {
    render,dotsOf:(d,flags)=>townDots(d,flags),
    showFirstReturn(){if(settled)firstReturn.hidden=false;},
    showNews(text,remaining=0){news.hidden=false;newsText.textContent=text;newsCount.hidden=remaining<=0;newsCount.textContent=remaining>0?'알림 '+remaining+'개 더':'';newsClose.setAttribute('aria-label',remaining>0?'다음 마을 소식':'마을 소식 닫기');},
    setActive(on){if(!on){selectMenu(false);firstReturn.hidden=true;news.hidden=true;reply.textContent='';}},
  };
}
