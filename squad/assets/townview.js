/* 마을 화면(PLAN.md 단계 1) — 건물 일곱 칸 + 마을 땅. 판 규칙 · 저장은 건드리지 않고 저장(data)을 읽어 그리기만 한다.
   건물을 누르면 지금 화면을 그대로 연다(열고 닫는 일은 main.js의 onOpen) — 이 파일은 DOM 그림과 글만 맡는다.
   그림은 쉬는 틈에 굽는다(prebake — 부팅을 늦추지 않는다). 마을 단계가 오르면 건물 그림이 한 칸 커진다(천막 → 나무 → 돌 → 강철). */
import { rasterCanvas } from './pix/atlas.js';
import { buildingRaster, lotRaster, sceneRaster, TIER_IDS } from './pix/town.js';
import { HEROES, PETS, AMMO } from './roster.js';
import { heroLvOf, UPGRADES, prog, maxCycle } from './store.js';
import { BUILDINGS, townPopInfo, townStageInfo, townDay, townDots, anyDot, nextStage, upgState, rescueOf, rescueTarget } from './town.js';

const SCALE = 3;
const cache = new Map();   // 'kind:tier' → 원본 캔버스(타일마다 복사해 쓴다)
let sceneBaked = false;

function baked(kind, tier) {
  const k = kind + ':' + tier;
  let c = cache.get(k);
  if (!c) {
    const R = kind === 'lot' ? lotRaster(tier) : buildingRaster(kind, tier);
    c = rasterCanvas(R, SCALE);
    cache.set(k, c);
  }
  return c;
}
function copyOf(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  c.className = 'pix';
  return c;
}
/* 쉬는 틈에 마을 그림을 굽는다: 지금 단계 건물 → 땅 → 나머지 단계(단계가 오르는 순간 굽느라 멈추지 않게) */
function whenIdle(fn) {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 1500 });
  else setTimeout(fn, 60);
}
export function prebake(tier = 'tent', bgCanvas = null) {
  const jobs = [];
  const tiers = [tier, ...TIER_IDS.filter((t) => t !== tier)];
  for (const t of tiers) for (const b of BUILDINGS) jobs.push(() => baked(b.id, t));
  jobs.splice(BUILDINGS.length, 0, () => baked('lot', tier), () => { if (bgCanvas) drawScene(bgCanvas); });
  const next = () => { const j = jobs.shift(); if (!j) return; try { j(); } catch { /* 그림이 없어도 마을은 돈다 */ } whenIdle(next); };
  whenIdle(next);
}
function drawScene(cv) {
  if (sceneBaked) return;
  const R = sceneRaster();
  const src = rasterCanvas(R, 1);
  cv.width = R.w; cv.height = R.h;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0);
  sceneBaked = true;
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

export function createTownView({ root, grid, onOpen }) {
  const bg = root.querySelector('#townBg');
  const tiles = new Map();
  let tierNow = '';

  function build() {
    grid.textContent = '';
    for (const b of BUILDINGS) {
      const el = document.createElement('button');
      el.className = 'bld';
      el.dataset.b = b.id;
      el.innerHTML = '<span class="bld-art"></span><b class="bld-name"></b><small class="bld-sub"></small><i class="nudge" hidden></i>';
      el.querySelector('.bld-name').textContent = b.name;
      el.addEventListener('click', () => onOpen(b));
      grid.appendChild(el);
      tiles.set(b.id, el);
    }
    // 아직 짓지 않은 자리(터) — 마을이 자라면 건물이 선다
    for (let i = 0; i < (3 - (BUILDINGS.length % 3)) % 3; i++) {
      const lot = document.createElement('div');
      lot.className = 'bld lot';
      lot.setAttribute('aria-hidden', 'true');
      lot.innerHTML = '<span class="bld-art"></span><small class="bld-sub">빈터</small>';
      grid.appendChild(lot);
    }
  }
  build();

  /* d: 저장. flags: { petOpen(무전탑이 열렸다), newHero(합류 안내를 아직 안 본 영웅이 있다) } */
  function render(d, flags = {}) {
    const info = townStageInfo(d);
    const pop = townPopInfo(d);
    root.dataset.tier = info.tier;
    root.querySelector('#townStage').textContent = info.name;
    root.querySelector('#townPop').textContent = `주민 ${pad(pop.total)}명`;
    root.querySelector('#townDay').textContent = `${townDay(d) + 1}일째`;
    root.querySelector('#townNext').textContent = nextText(d);
    const dots = townDots(d, flags);
    for (const b of BUILDINGS) {
      const el = tiles.get(b.id);
      const locked = b.id === 'radio' && !flags.petOpen;
      el.classList.toggle('locked', locked);
      el.disabled = locked;
      el.querySelector('.bld-sub').textContent = subOf(d, b.id, flags);
      el.querySelector('.nudge').hidden = !dots[b.id];
      el.setAttribute('aria-label', `${b.name} — ${subOf(d, b.id, flags)}${dots[b.id] ? ' · 새 일이 있어요' : ''}`);
      if (info.tier !== tierNow || !el.querySelector('canvas')) {
        const art = el.querySelector('.bld-art');
        art.textContent = '';
        try { art.appendChild(copyOf(baked(b.id, info.tier))); } catch { /* 그림 없이도 글로 눌린다 */ }
      }
    }
    if (info.tier !== tierNow) {
      grid.querySelectorAll('.lot .bld-art').forEach((a) => { a.textContent = ''; try { a.appendChild(copyOf(baked('lot', info.tier))); } catch { /* 무시 */ } });
      tierNow = info.tier;
    }
    drawScene(bg);
    return anyDot(dots);
  }
  return { render, prebake: () => prebake(tierNow || 'tent', bg), dotsOf: (d, flags) => townDots(d, flags) };
}
