/* 마을 화면(PLAN.md 단계 1 · 1.5) — 둘러보는 마을 장면(townworld.js) + 위 글(단계 · 주민 · 날짜). 판 규칙 · 저장은 건드리지 않고 저장(data)을 읽어 그리기만 한다.
   건물을 누르면 지금 화면을 그대로 연다(열고 닫는 일은 main.js의 onOpen) — 이 파일은 이름표 글 · 점 · 장면에 넘길 값만 맡는다.
   마을 단계가 오르면 원화와 그 안의 동선이 함께 바뀐다. */
import { createFirstCamp } from './firstcamp.js';
import { createTownWorld, TIER_ORDER, lookOf } from './townworld.js';
import { createVD04TownWorld } from './vd04map.js';
import { SPRITES, ATLAS_W, ATLAS_H } from './townart.js';
import { HEROES, AMMO, LEAD_IDS, MATES } from './roster.js';
import { heroLvOf, UPGRADES, prog, maxCycle } from './store.js';
import { BUILDINGS, TOWN_STAGES, townPopInfo, townStageInfo, townDay, townDots, anyDot, nextStage, upgState, rescueOf, rescueTarget, dayPhase } from './town.js';
import { hurtN } from './guard.js';
import { getDefenseLayout } from './facilities.js';
import { campInfo, plazaInfo } from './bond.js';
import { decoDot, placedOf, slotsOf, PLACES, lifeInfo } from './deco.js';
import { sendDot } from './send.js';
import { labOpen } from './lab.js';
import { notesInfo, questInfo, QUEST } from './quest.js';
import { boardOpen, BOARD_LOCK, LAB_LOCK } from './fieldview.js';

const FACILITIES = [
  ...BUILDINGS,
  { id: 'quests', name: '의뢰 게시판', opens: 'quests' },
  { id: 'lab', name: '연구소', opens: 'lab' },
];

const pad = (n) => String(n);
/* Existing atlas only: facility cards use the current tier's main building.
   Guard/fort/quest are representative icons, not new building/upgrade promises. */
function facilityArt(id, ti) {
  if (id === 'guard') return 'sandbag';
  if (id === 'fort') return 'lookout' + ti;
  if (id === 'quests') return 'boothStar';
  if (id === 'lab') return 'lab' + ti;
  return lookOf(id, ti)[0]?.[0];
}
function paintFacilityArt(el, name) {
  if (el.dataset.sprite === name) return;
  const rect = SPRITES[name];
  el.dataset.sprite = name || '';
  el.hidden = !rect;
  if (!rect) return;
  const [x, y, w, h] = rect, k = Math.min(40 / w, 40 / h);
  el.style.width = (w * k) + 'px';
  el.style.height = (h * k) + 'px';
  el.style.backgroundSize = (ATLAS_W * k) + 'px ' + (ATLAS_H * k) + 'px';
  el.style.backgroundPosition = (-x * k) + 'px ' + (-y * k) + 'px';
}

/* 건물마다 한 줄 설명(무엇이 들어 있나) */
function subOf(d, id, flags) {
  const upg = (uid) => { const st = upgState(d, uid); return `${UPGRADES.find((u) => u.id === uid).name} ${st.lv}단계${st.maxed ? ' · 최대' : ''}`; };
  switch (id) {
    case 'hq': { const c = d.cycle; return `${maxCycle(d) > 1 ? `${c}회차 · ` : ''}레벨 ${prog(d, c).cur}`; }
    case 'camp': return upg('start');
    case 'forge': return upg('fire');
    case 'depot': return upg('coin');
    case 'lodge': {
      const lead = d.deck.lead;
      return HEROES[lead] ? `${HEROES[lead].name} Lv${heroLvOf(d, lead)}` : '동료 편성';
    }
    case 'armory': { const a = d.ammo.sel && AMMO[d.ammo.sel]; return a ? a.name : '보통탄'; }
    case 'radio': {
      if (!flags.petOpen) return '1회차 엔딩 뒤에 열려요';
      return '호출 · 공명';
    }
    case 'quests': {
      if (!boardOpen(d)) return BOARD_LOCK;
      if (questInfo(d, QUEST.cycle, 1).shut) return '비상 · 게시판 중지';
      const { n, of } = notesInfo(d);
      return `현장 노트 ${n}/${of}`;
    }
    case 'lab': return labOpen(d) ? '딸깍 · 원정 연구' : LAB_LOCK;
    case 'fort': {
      if (!d.guard) return '첫 밤 행렬(레벨 5) 뒤에 열려요';
      const f = d.fort || {};
      if (f.scar && f.scar.length) return `침식 흔적 ${f.scar.length}곳 — 고쳐요`;
      if (f.sleep > 0) return `잠든 주민 ${f.sleep}명`;
      const n = Object.keys(f.fac || {}).length;
      return n ? `시설 ${n}개${Object.keys(f.fixed || {}).length ? ' · 복구됨' : ''}` : '시설을 지어요';
    }
    case 'guard': {
      const g = d.guard;
      if (!g || !(g.n > 0)) return '첫 밤 행렬(레벨 5) 뒤에 열려요';
      const injured = hurtN(d);
      if (injured) return `수비대 ${g.n}명 · 부상 ${injured}명`;
      return flags.guardDot ? '밤 행렬이 와요!' : `수비대 ${g.n}명 · 총 ${g.gun} · 방탄 ${g.armor}`;
    }
    default: return '';
  }
}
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

export function createTownView({ root, host, onOpen, onVisit, onCamp, onNewsClose }) {
  // VD04 first product pilot: opt-in only until actual scenario/visual integration is verified.
  const vd04Pilot = new URLSearchParams(window.location.search).get('vd04') === '1';
  const world = (vd04Pilot ? createVD04TownWorld : createTownWorld)({ host, onOpen, onVisit: speak });
  world.setButtons(FACILITIES);
  let first = false;
  const campView = createFirstCamp(root, FACILITIES, onOpen, () => selectPanel(null));
  const firstReturn = root.querySelector('#townFirstReturn');
  const news = root.querySelector('#townNews');
  const newsText = root.querySelector('#townNewsText');
  const visitList = root.querySelector('#townVisitList');
  const newsClose = root.querySelector('#townNewsClose');
  const newsCount = document.createElement('small');
  newsCount.className = 'town-news-count';
  newsText.after(newsCount);
  let visits = [], visitKey = '';
  newsClose.addEventListener('click', () => {
    news.hidden = true;
    if (onNewsClose?.()) newsClose.focus({ preventScroll: true });
    else root.querySelector('#btnPlay').focus({ preventScroll: true });
  });
  const panels = [
    { toggle: root.querySelector('#btnFacilities'), body: root.querySelector('#townFacilities'), close: root.querySelector('#townFacilitiesClose') },
    { toggle: root.querySelector('#btnTownMenu'), body: root.querySelector('#townMenu'), close: root.querySelector('#townMenuClose') },
  ];
  const list = root.querySelector('#townFacilityList');
  // A58: growth summary is inside the existing facilities panel, not another
  // overlay over the playable town or another asset/cache entry.
  const growth = document.createElement('section');
  growth.className = 'town-growth';
  growth.setAttribute('aria-label', '마을 성장 단계');
  const growthSteps = document.createElement('ol');
  growthSteps.className = 'town-growth-steps';
  const growthItems = TOWN_STAGES.filter(Boolean).map((stage) => {
    const item = document.createElement('li');
    const icon = document.createElement('span');
    icon.className = 'town-facility-art';
    icon.setAttribute('aria-hidden', 'true');
    paintFacilityArt(icon, 'hq' + (stage.n - 1));
    const label = document.createElement('span');
    label.textContent = stage.n === 1 ? '임시 정착지' : stage.name;
    item.append(icon, label);
    growthSteps.append(item);
    return item;
  });
  const growthGoal = document.createElement('p');
  growthGoal.className = 'town-growth-goal';
  const growthDecor = document.createElement('p');
  growthDecor.className = 'town-growth-decor';
  growth.append(growthSteps, growthGoal, growthDecor);
  list.before(growth);
  const shortcuts = new Map();
  const guard = root.querySelector('#btnTownGuard');
  let openPanel = null;
  function selectPanel(next, focus = false) {
    const before = openPanel;
    openPanel = next;
    if (next === panels[0]) firstReturn.hidden = true;
    for (const panel of panels) {
      panel.body.hidden = next !== panel;
      panel.toggle.setAttribute('aria-expanded', String(next === panel));
    }
    if (focus) (next ? next.close : before?.toggle)?.focus({ preventScroll: true });
  }
  for (const panel of panels) {
    panel.toggle.addEventListener('click', () => selectPanel(openPanel === panel ? null : panel, true));
    panel.close.addEventListener('click', () => selectPanel(null, true));
  }
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !openPanel) return;
    event.stopPropagation();
    selectPanel(null, true);
  });
  host.addEventListener('pointerdown', () => {
    if (openPanel) selectPanel(null);
  });
  const overview = root.querySelector('#townOverview');
  if (vd04Pilot) overview.style.display = 'none';
  function setOverview(on) {
    overview.setAttribute('aria-pressed', String(on));
    overview.textContent = on ? '가까이 보기' : '전체 보기';
    world.setOverview(on);
  }
  overview.addEventListener('click', () => setOverview(overview.getAttribute('aria-pressed') !== 'true'));

  function speak(id) {
    const visit = visits.find((v) => v.id === id);
    if (!visit) return;
    const say = (reply) => {
      if (!visit.tapped && !reply?.ok) return;
      if (reply?.skipSpeak) return;
      const line = reply.line || '오늘 이야기를 나눴어요.';
      const reward = !visit.tapped && reply.gain > 0 ? `\n인연 +${reply.gain}` : '';
      const text = `${MATES[id].name}\n${line}${reward}`;
      if (first) campView.say(text);
      else world.sayVisitor(id, text);
    };
    // A01: a new talk is confirmed by the app first (onVisit may return a Promise).
    if (visit.tapped) say(visit);
    else Promise.resolve(onVisit(id)).then(say, () => {});
  }
  function renderVisits(who) {
    visits = who.map((visit) => ({ ...visit, location: BUILDINGS.find((b) => b.id === visit.spot)?.name || '광장' }));
    const key = String(first) + visits.map(({ id, spot, tapped }) => `${id}:${spot}:${!!tapped}`).join();
    if (key === visitKey) return;
    visitKey = key;
    visitList.replaceChildren();
    visitList.hidden = !visits.length;
    for (const { id, location: spotName, tapped } of visits) {
      const location = first ? '대화' : spotName;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${MATES[id].name} · ${location}${tapped ? ' · 대화 완료' : ''}`;
      button.classList.toggle('tapped', !!tapped);
      button.setAttribute('aria-label', `마을에서 ${MATES[id].name} 찾기 · ${location}${tapped ? ' · 대화 다시 보기' : ' · 이야기하기'}`);
      button.addEventListener('click', () => {
        selectPanel(null);
        if (overview.getAttribute('aria-pressed') === 'true') setOverview(false);
        if (first) speak(id);
        else world.focusVisitor(id);
      });
      visitList.append(button);
    }
  }
  root.querySelector('#btnTownMates').addEventListener('click', () => onOpen(BUILDINGS.find((b) => b.id === 'lodge')));
  root.querySelector('#btnTownDecor').addEventListener('click', () => { selectPanel(null); onOpen({ opens: 'deco' }); });
  root.querySelector('#btnTownCamp').addEventListener('click', onCamp);
  guard.addEventListener('click', () => onOpen(BUILDINGS.find((b) => b.id === 'guard')));
  for (const building of FACILITIES) {
    const button = document.createElement('button');
    button.type = 'button';
    const artBox = document.createElement('span');
    artBox.className = 'town-facility-icon';
    artBox.setAttribute('aria-hidden', 'true');
    const icon = document.createElement('span');
    icon.className = 'town-facility-art';
    artBox.append(icon);
    const copy = document.createElement('span');
    copy.className = 'town-facility-copy';
    const name = document.createElement('b');
    const detail = document.createElement('small');
    name.textContent = building.name;
    copy.append(name, detail);
    button.append(artBox, copy);
    button.addEventListener('click', () => {
      selectPanel(null);
      onOpen(first && building.id === 'camp' ? { ...building, only: '' } : building);
    });
    list.append(button);
    shortcuts.set(building.id, { name, button, detail, icon });
  }
  /* d: 저장. flags: { petOpen(무전탑이 열렸다), newHero(합류 안내를 아직 안 본 영웅이 있다) } */
  function render(d, flags = {}) {
    const useCamp = !!flags.firstCamp && !vd04Pilot;
    if (first !== useCamp) {
      const play = root.querySelector('#btnPlay');
      const level = root.querySelector('#sortieLevel');
      const population = root.querySelector('#townPop');
      if (useCamp) {
        root.querySelector('#townStage').after(level);
        root.querySelector('.town-chips').append(population);
        play.setAttribute('aria-describedby', level.id);
      } else {
        play.querySelector('span').append(level);
        root.querySelector('.town-res').append(population);
        play.removeAttribute('aria-describedby');
      }
    }
    first = useCamp;
    root.toggleAttribute('data-camp', first);
    root.querySelector('.first-camp').hidden = !first;
    host.hidden = first;
    overview.hidden = first;
    const info = TOWN_STAGES[flags.villageStage] || townStageInfo(d);
    const pop = townPopInfo(d);
    const ph = dayPhase(d);
    root.dataset.tier = info.tier;
    root.dataset.phase = ph.id;
    root.querySelector('#townStage').textContent = vd04Pilot ? '피난 캠프 · 지도 검수' : first ? '임시 정착지' : info.name;
    root.querySelector('#townPop').textContent = `주민 ${pad(pop.total)}명`;
    root.querySelector('#townDay').textContent = `${townDay(d) + 1}일째 · ${ph.name}`;
    const goal = flags.villageStage === 1 ? '다음 확장 · 무너진 도시 10판' : flags.villageStage === 2 ? '다음 확장 · 용암 협곡 마지막 판' : flags.villageStage === 3 ? 'C1 마을 확장 완료' : nextText(d);
    root.querySelector('#townNext').textContent = goal;
    growthGoal.textContent = goal;
    const ti = TIER_ORDER.indexOf(info.tier);
    growthItems.forEach((el, i) => {
      el.classList.toggle('reached', i <= ti);
      if (i === ti) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
    });
    const dots = townDots(d, flags);
    if (first) dots.camp = !!(dots.camp || dots.forge || dots.depot || dots.armory);
    dots.radio = !!(dots.radio || (flags.petOpen && sendDot(d)));
    const hasDecor = decoDot(d);
    root.querySelector('#btnTownDecor').classList.toggle('novel', hasDecor);
    root.querySelector('#btnTownMenu').classList.toggle('novel', hasDecor);
    root.querySelector('#btnTownMenu').setAttribute('aria-label', hasDecor ? '메뉴 · 놓을 꾸미기가 있어요' : '메뉴');
    root.querySelector('#btnFacilities').classList.toggle('novel', anyDot(dots));
    guard.hidden = !flags.guardOpen;
    guard.disabled = !flags.guardOpen;
    guard.title = flags.guardOpen ? '수비대 막사' : '첫 밤 행렬에 열려요';
    const lockedById = {
      radio: !flags.petOpen, guard: !flags.guardOpen, fort: !flags.guardOpen,
      quests: !boardOpen(d), lab: !labOpen(d),
    };
    for (const b of FACILITIES) {
      const el = world.buttons.get(b.id);
      const locked = !!lockedById[b.id];
      const sub = subOf(d, b.id, flags);
      el.classList.toggle('locked', locked);
      el.disabled = locked;
      if (b.id === 'quests' || b.id === 'lab') el.hidden = locked;
      el.querySelector('.tw-sub').textContent = sub;
      el.querySelector('.nudge').hidden = !dots[b.id];
      el.setAttribute('aria-label', `${b.name} — ${sub}${dots[b.id] ? ' · 새 일이 있어요' : ''}`);
      const shortcut = shortcuts.get(b.id);
      shortcut.button.hidden = locked || (first && ['forge', 'depot', 'armory'].includes(b.id));
      shortcut.name.textContent = first && b.id === 'camp' ? '훈련·정비' : first && b.id === 'hq' ? '작전본부' : b.name;
      shortcut.button.disabled = locked;
      shortcut.button.classList.toggle('novel', !!dots[b.id]);
      shortcut.detail.textContent = first && b.id === 'camp' ? '병력 · 화력 · 보급 · 탄종' : sub;
      paintFacilityArt(shortcut.icon, facilityArt(b.id, ti));
      shortcut.button.setAttribute('aria-label', `${shortcut.name.textContent} — ${shortcut.detail.textContent}${dots[b.id] ? ' · 새 일이 있어요' : ''}`);

    }
    const fort = d.fort;
    const plaza = plazaInfo(d);
    const camp = campInfo(d);
    const campButton = root.querySelector('#btnTownCamp');
    campButton.hidden = !camp.open;
    campButton.querySelector('.nudge').hidden = !camp.due;
    campButton.classList.toggle('novel', camp.due);
    const campLabel = camp.due ? '모닥불 · 질문이 있어요' : !camp.open ? '모닥불 · 첫 장을 깨면 열려요' : camp.left ? `모닥불 · 출격 ${camp.left}번 뒤` : '모닥불 · 오늘의 대화를 마쳤어요';
    campButton.setAttribute('aria-label', campLabel);
    campButton.title = camp.due ? '동료가 기다려요' : !camp.open ? '첫 장을 깨면 열려요' : camp.left ? `다음 모닥불까지 출격 ${camp.left}번` : '오늘 들을 이야기가 없어요';
    renderVisits(plaza.who);
    const placed = Object.fromEntries(PLACES.filter(id=>slotsOf(d,id)>0).map(id=>[id,placedOf(d,id)]));
    const shops = lifeInfo(d);
    const mates = LEAD_IDS.filter(id => heroLvOf(d, id) > 0);
    if (first) {
      world.setActive(false);
      campView.render(dots, UPGRADES.map(({id, name}) => ({name, lv:upgState(d, id).lv})), d.set.low);
      growthDecor.textContent = '';
      return anyDot(dots);
    }
    world.update({
      ti, placed, shops, defenseFacilities: getDefenseLayout(d),
      phase: ph.id,
      alarm: root.classList.contains('alarm'),
      low: d.set.low,
      pop: pop.total,
      locked: lockedById,
      fort: {
        scar: !!fort?.scar?.length,
        fixed: Object.keys(fort?.fixed || {}).length > 0,
        sleep: fort?.sleep | 0,
      },
      mates,
      visits,
      visitDay: plaza.day,
    });
    const decor = world.decorations;
    const count = Object.values(placed).reduce((n, items)=>n+items.length,0);
    const lifeN = shops.filter(x=>x.lv>0).length;
    growthDecor.textContent = `배치 장식 ${count}개 · 생활 시설 ${lifeN}곳${decor.omitted.length ? ` · 공간 부족으로 ${decor.omitted.length}개 그림 생략` : ''}`;
    return anyDot(dots);
  }
  return {
    render,
    dotsOf: (d, flags) => townDots(d, flags),
    showFirstReturn() { firstReturn.hidden = false; },
    showNews(text, remaining = 0) {
      news.hidden = false; newsText.textContent = text;
      newsCount.hidden = remaining <= 0;
      newsCount.textContent = remaining > 0 ? `알림 ${remaining}개 더` : '';
      newsClose.setAttribute('aria-label', remaining > 0 ? '다음 마을 소식' : '마을 소식 닫기');
    },
    setActive(on) {
      if (!on) {
        selectPanel(null);
        firstReturn.hidden = true;
        news.hidden = true;
      }
      world.setActive(on && !first);
    },
  };
}
