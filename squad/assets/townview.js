/* 마을 화면(PLAN.md 단계 1 · 1.5) — 둘러보는 마을 장면(townworld.js) + 위 글(단계 · 주민 · 날짜). 판 규칙 · 저장은 건드리지 않고 저장(data)을 읽어 그리기만 한다.
   건물을 누르면 지금 화면을 그대로 연다(열고 닫는 일은 main.js의 onOpen) — 이 파일은 이름표 글 · 점 · 장면에 넘길 값만 맡는다.
   장면 그림(atlas.webp)을 못 불러오면 건물 자리에 옛 도트 아이콘(pix/town.js)을 그린다. 마을 단계가 오르면 건물 모습이 바뀐다(천막 → 나무 → 돌 → 강철). */
import { rasterCanvas } from './pix/atlas.js';
import { buildingRaster, TIER_IDS } from './pix/town.js';
import { createTownWorld, TIER_ORDER } from './townworld.js';
import { HEROES, PETS, AMMO, LEAD_IDS } from './roster.js';
import { heroLvOf, UPGRADES, prog, maxCycle } from './store.js';
import { BUILDINGS, townPopInfo, townStageInfo, townDay, townDots, anyDot, nextStage, upgState, rescueOf, rescueTarget, dayPhase } from './town.js';

const SCALE = 3;
const cache = new Map();   // 'kind:tier' → 원본 캔버스(타일마다 복사해 쓴다)

function baked(kind, tier) {
  const k = kind + ':' + tier;
  let c = cache.get(k);
  if (!c) {
    const R = buildingRaster(kind, tier);
    c = rasterCanvas(R, SCALE);
    cache.set(k, c);
  }
  return c;
}
/* 쉬는 틈에 옛 도트 건물(장면 그림을 못 불러올 때 쓰는 것)을 굽는다: 지금 단계 → 나머지 단계 */
function whenIdle(fn) {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 1500 });
  else setTimeout(fn, 60);
}
export function prebake(tier = 'tent') {
  const jobs = [];
  const tiers = [tier, ...TIER_IDS.filter((t) => t !== tier)];
  for (const t of tiers) for (const b of BUILDINGS) jobs.push(() => baked(b.id, t));
  const next = () => { const j = jobs.shift(); if (!j) return; try { j(); } catch { /* 그림이 없어도 마을은 돈다 */ } whenIdle(next); };
  whenIdle(next);
}
const pad = (n) => String(n);
/* 건물마다 한 줄 설명(무엇이 들어 있나) */
function subOf(d, id, flags) {
  const upg = (uid) => { const st = upgState(d, uid); return `${UPGRADES.find((u) => u.id === uid).name} ${st.lv}단계${st.maxed ? ' · 최대' : ''}`; };
  switch (id) {
    case 'hq': { const c = d.cycle; return `${maxCycle(d) > 1 ? `${c}회차 · ` : ''}레벨 ${prog(d, c).cur}`; }
    case 'camp': return upg('start');
    case 'forge': return upg('fire');
    case 'depot': return upg('coin');
    case 'lodge': {
      const sel = d.heroes.sel && HEROES[d.heroes.sel];
      return sel ? `${sel.name} Lv${heroLvOf(d, d.heroes.sel)}` : '레벨 3부터';
    }
    case 'armory': { const a = d.ammo.sel && AMMO[d.ammo.sel]; return a ? a.name : '보통탄'; }
    case 'radio': {
      if (!flags.petOpen) return '1회차 엔딩 뒤에 열려요';
      const p = d.pets;
      return p.eggs > 0 ? `알 ${p.eggs}개!` : p.team.length > 1 ? `${PETS[p.team[0]].name} 외 ${p.team.length - 1}` : p.sel && PETS[p.sel] ? PETS[p.sel].name : '알에서 태어나요';
    }
    case 'fort': {
      if (!d.guard) return '첫 밤 행렬(레벨 5) 뒤에 열려요';
      const f = d.fort || {};
      if (f.scar && f.scar.length) return `침식 흔적 ${f.scar.length}곳 — 고쳐요`;
      if (f.sleep > 0) return `잠든 주민 ${f.sleep}명`;
      const n = Object.keys(f.fac || {}).length;
      return n ? `시설 ${n}개` : '시설을 지어요';
    }
    case 'guard': {
      const g = d.guard;
      if (!g || !(g.n > 0)) return '첫 밤 행렬(레벨 5) 뒤에 열려요';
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

export function createTownView({ root, host, onOpen }) {
  const world = createTownWorld({ host, onOpen });
  world.setButtons(BUILDINGS);
  let tierNow = 'tent';
  world.setFallback((g, id, x, y) => {
    try { const c = baked(id, tierNow); g.imageSmoothingEnabled = false; g.drawImage(c, x - 34, y - 60, 68, 60); g.imageSmoothingEnabled = true; } catch { /* 글로 눌린다 */ }
  });

  /* d: 저장. flags: { petOpen(무전탑이 열렸다), newHero(합류 안내를 아직 안 본 영웅이 있다) } */
  function render(d, flags = {}) {
    const info = townStageInfo(d);
    const pop = townPopInfo(d);
    const ph = dayPhase(d);
    root.dataset.tier = info.tier;
    root.dataset.phase = ph.id;
    root.querySelector('#townStage').textContent = info.name;
    root.querySelector('#townPop').textContent = `주민 ${pad(pop.total)}명`;
    root.querySelector('#townDay').textContent = `${townDay(d) + 1}일째 · ${ph.name}`;
    root.querySelector('#townNext').textContent = nextText(d);
    const dots = townDots(d, flags);
    for (const b of BUILDINGS) {
      const el = world.buttons.get(b.id);
      const locked = (b.id === 'radio' && !flags.petOpen) || ((b.id === 'guard' || b.id === 'fort') && !flags.guardOpen);
      const sub = subOf(d, b.id, flags);
      el.classList.toggle('locked', locked);
      el.disabled = locked;
      el.querySelector('.tw-sub').textContent = sub;
      el.querySelector('.nudge').hidden = !dots[b.id];
      el.setAttribute('aria-label', `${b.name} — ${sub}${dots[b.id] ? ' · 새 일이 있어요' : ''}`);
    }
    tierNow = info.tier;
    world.update({ ti: Math.max(0, TIER_ORDER.indexOf(info.tier)), phase: ph.id, pop: pop.total, locked: { radio: !flags.petOpen, guard: !flags.guardOpen, fort: !flags.guardOpen }, scar: { fort: !!(d.fort && d.fort.scar && d.fort.scar.length) }, fixed: { fort: !!(d.fort && d.fort.fixed && Object.keys(d.fort.fixed).length) }, sleep: { fort: d.fort ? d.fort.sleep | 0 : 0 }, mates: LEAD_IDS.filter((id) => heroLvOf(d, id) > 0) });
    return anyDot(dots);
  }
  return { render, prebake: () => prebake(tierNow), dotsOf: (d, flags) => townDots(d, flags), setActive: (on) => world.setActive(on) };
}
