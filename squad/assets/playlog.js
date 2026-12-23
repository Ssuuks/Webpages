/* 플레이 기록(ENDGAME.md 32절): 판이 끝날 때마다 한 줄 — 버전, 무엇으로 싸웠나(총·탄 효과·특수병·강화·유물), 출처별 피해·처치,
   무엇에 병사를 잃었나, 어디서 전멸했나. 이 기기(localStorage)에만 쌓인다 — 설정 → '플레이 기록'에서 요약을 보고 JSON으로 복사한다.
   화면 밖 순수 함수(entryOf·summarize)는 tests/endgame.mjs가 본다 */
export const LOG_KEY = 'squad-playlog';
export const LOG_MAX = 300;

/* 출처 이름(core hitFoe의 by · hitBossBonus의 by) */
/* 39.10(기록 v2): 탄 효과를 나눠 센다 — pierce 관통 · splash 작렬 둘레 · burst 유폭 · shock 전격 사슬 · pop Lv10 터짐 · ember 불씨 폭발 불. 옛 기록의 chain은 전격·유폭·터짐이 섞인 값 */
export const SRC_NAME = { squad: '본대', gun: '총', pierce: '관통', splash: '작렬 둘레', burst: '유폭', shock: '전격', pop: '터짐(Lv10)', ember: '불씨 폭발', sniper: '저격수', rocket: '로켓병', flame: '화염병', chain: '전격·유폭(옛 기록)', acid: '부식', boom: '폭발(옛 기록)', hero: '영웅', drum: '드럼통', bomb: '자폭 좀비 폭발', pet: '펫', card: '카드', cure: '치료', saw: '톱날(좀비를 갈아요)', rock: '낙석', fire: '길의 불', mine: '지뢰', shell: '대포 포탄', charge: '폭약 배낭(벽 폭발)', resonator: '공명기', '?': '기타' };   // 90절: 길의 것이 좀비에게(규칙 · 함정)
/* 병사를 잃은 까닭(core lose의 cause[:sub]) */
export const LOSS_NAME = {
  foe: '좀비에 닿음', brute: '거구', runner: '질주 좀비', gate: '게이트', wall: '벽에 부딪힘', saw: '톱날', spit: '독침', pool: '웅덩이',
  boss: '보스', 'boss:stomp': '보스 밟기', 'boss:slam': '보스 내려찍기', 'boss:charge': '보스 돌진', summon: '보스 졸개', crate: '상자·철창', 'crate:trap': '꽝 상자', fog: '독안개', drum: '드럼통', bomb: '자폭 좀비',
  fire: '길의 불 · 보스 불', rock: '낙석', mine: '지뢰', mole: '땅굴 좀비', 'spit:shell': '대포 포탄',   // 90절: 함정 · 적 묶음(78 · 81 · 83절)
};
const r1 = (x) => Math.round(x * 10) / 10;
const rmap = (m) => { const o = {}; for (const [k, v] of Object.entries(m || {})) if (v > 0) o[k] = Math.round(v); return o; };
/* 73절(기록 v3): core stats.x의 자세한 몫을 기록 칸으로 — 자리별(at) · 출처 × 과녁(dmgT) · 흐름(tl). 수는 반올림 */
function detailOf(st) {
  const X = st && st.x;
  if (!X) return null;
  const at = {};
  for (const [w, a] of Object.entries(X.at || {})) {
    const o = { t0: a.t0, t1: a.t1 };
    for (const k of ['lost', 'gain', 'dmg', 'hit']) { const m = rmap(a[k]); if (Object.keys(m).length) o[k] = m; }
    if (a.kill) o.kill = a.kill;
    at[w] = o;
  }
  const dmgT = {};
  for (const [k, m] of Object.entries(X.dmgT || {})) { const r = rmap(m); if (Object.keys(r).length) dmgT[k] = r; }
  return { at, dmgT, tl: (X.tl || []).map((r) => r.slice()) };
}
export const LOG_DETAIL_KEEP = 30;   // 이 기기에는 마지막 30판만 자세한 몫(x)을 둔다(저장 공간)

/* 끝난 판 s(core 상태)에서 기록 한 줄 */
export function entryOf(s, o = {}) {
  const e = s.endless, B = e && e.bld, q = s.squad, st = s.stats || {};
  const dmgTot = Object.values(st.dmg || {}).reduce((a, b) => a + b, 0) || 1;
  const share = {};
  for (const [k, v] of Object.entries(st.dmg || {})) if (v > 0) share[k] = r1((100 * v) / dmgTot);
  // 특수병: 판 동안 가장 높았던 레벨(호위가 모자라 떠난 것도 — 39.10, 끝 순간엔 떠나고 없을 수 있다) · spEnd = 끝에 남은 것
  const sp = {}, spEnd = {};
  const up = (k, lv) => { if (k && (lv | 0) > (sp[k] | 0)) sp[k] = lv | 0; };
  for (const m of q.sp || []) { spEnd[m.k] = m.lv || 1; up(m.k, m.lv || 1); }
  for (const [k, lv] of Object.entries(st.spPk || {})) up(k, lv);
  for (const d of (B && B.down) || []) up(d.k, d.lv || 1);
  const fx = {};
  if (e && e.fx) for (const [a, lv] of Object.entries(e.fx)) if (lv > 0) fx[a] = lv;
  const lost = {};
  for (const [k, v] of Object.entries(st.lostBy || {})) if (v > 0) lost[k] = Math.round(v);
  const segs = Array.isArray(st.segs) ? st.segs.map((r) => r.slice()) : [];
  if (e && st.cur && (st.cur.lost || st.cur.gate || st.cur.nb)) segs.push([e.seg, st.cur.nb | 0, -1, Math.round(st.cur.lost || 0), Math.round(st.cur.gate || 0)]);   // 끝난 구간(보스를 못 잡았으면 보스전 초 −1)
  return {
    fmt: 3,
    v: o.ver || '', sim: o.sim || 0, at: o.at || Date.now(),
    mode: e ? 'endless' : 'campaign',
    L: e ? 0 : s.L, cycle: o.cycle || 1, won: s.phase === 'won',
    seg: e ? e.seg : 0, bosses: e ? e.bosses | 0 : 0,
    t: Math.round(s.t), start: Math.round(st.spawned || 0), peak: Math.round(q.peak || 0),
    hero: s.hero ? `${s.hero.id}:${s.hero.lv}` : '', pets: [s.pet, ...(s.pets || [])].filter(Boolean).map((p) => p.id),
    ammo: s.ammo || '', gun: B ? `${B.gt}:${(B.gl && B.gl[B.gt]) || 1}` : '', star: (q.tier | 0) + 1,
    fx, sp, spEnd, enh: B && B.enh ? B.enh : {}, relics: e && e.relics ? e.relics.slice() : [],
    ...(e && e.fin ? { fin: { fire: e.fin.fire, def: e.fin.def } } : {}),   // 57.7 최종 강화(산 판에만)
    mut: Array.isArray(st.mutAt) ? st.mutAt.map((r) => r.slice()) : [], picks: e && Array.isArray(e.picks) ? e.picks.slice() : [],
    segs, lanes: { luck: Array.isArray(st.luck) ? st.luck.slice() : [0, 0, 0, 0], treasure: st.treasure | 0 },
    sup: o.sup || null, quit: !!o.quit,
    dmg: share, kills: { ...(st.kb || {}) }, lost,
    death: st.death || null,
    ...(e && e.bld ? { perfect: e.perfect | 0, close: e.close | 0 } : {}),   // 74절: 완벽한 · 아슬아슬한 보스전 수
    ...(o.wall ? { wall: o.wall } : {}), ...(o.bot ? { bot: true } : {}),   // 73절: 실제로 든 초(판 · 카드 고르기) · 자동 조종 판
    ...(detailOf(st) ? { x: detailOf(st) } : {}),
  };
}

/** 저장된 플레이 기록을 읽는다(망가졌으면 빈 목록). */
export function loadLog(ls = globalThis.localStorage) {
  try { const a = JSON.parse(ls.getItem(LOG_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function addLog(entry, ls = globalThis.localStorage) {
  const a = loadLog(ls);
  a.push(entry);
  while (a.length > LOG_MAX) a.shift();
  for (let i = 0; i < a.length - LOG_DETAIL_KEEP; i++) if (a[i] && a[i].x) delete a[i].x;
  for (let tries = 0; tries < 4; tries++) {
    try { ls.setItem(LOG_KEY, JSON.stringify(a)); return a.length; } catch { a.splice(0, Math.ceil(a.length / 3)); }   // 저장 공간이 모자라면 오래된 것부터 덜어 낸다
  }
  return 0;
}
export function clearLog(ls = globalThis.localStorage) { try { ls.removeItem(LOG_KEY); } catch { /* 무시 */ } }

const band = (seg) => { const a = Math.floor((Math.max(1, seg) - 1) / 6) * 6 + 1; return `${a}~${a + 5}`; };

/* 요약: 버전 ver(없으면 전부)의 무한모드 판으로 — 출처별 피해 몫(판마다 몫의 평균), 총·주력 출처별 평균 보스, 전멸 까닭·구간대, 잃은 병사 까닭.
   그만둔 판(quit — 포기 · 다시 시작)도 판 수 · 평균 · 최고 · 빌드별 평균에 든다(50절 — 그 판에서 잡은 보스까지가 그 판의 기록). quit = 그 가운데 그만둔 판 수. 전멸 까닭은 전멸한 판만 */
export function summarize(log, ver = '') {
  const runs = log.filter((x) => x && (!ver || x.v === ver));
  const end = runs.filter((x) => x.mode === 'endless');
  const out = { runs: runs.length, endless: end.length, quit: end.filter((x) => x.quit).length, campaign: runs.length - end.length, versions: {}, dmg: [], byGun: [], byMain: [], byBuild: [], byMut: [], death: [], deathBand: [], lost: [], best: 0, mean: 0 };
  for (const x of log) out.versions[x.v || '?'] = (out.versions[x.v || '?'] | 0) + 1;
  if (!end.length) return out;
  const avg = (rows, key) => {
    const m = new Map();
    for (const x of rows) { const k = key(x); if (!k) continue; const g = m.get(k) || { k, n: 0, b: 0 }; g.n++; g.b += x.bosses; m.set(k, g); }
    return [...m.values()].map((g) => ({ k: g.k, n: g.n, bosses: r1(g.b / g.n) })).sort((a, b) => b.bosses - a.bosses);
  };
  const dsum = {};
  for (const x of end) for (const [k, v] of Object.entries(x.dmg || {})) dsum[k] = (dsum[k] || 0) + v;
  out.dmg = Object.entries(dsum).map(([k, v]) => ({ k, pct: r1(v / end.length) })).sort((a, b) => b.pct - a.pct);
  out.byGun = avg(end, (x) => (x.gun || '').split(':')[0]);
  out.byMain = avg(end, (x) => { const e = Object.entries(x.dmg || {}).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : ''; });
  // 39.10: 총 × 가장 높은 탄 효과 · 걸린 적 변이(기록 v2부터 — 판 하나에 변이가 여럿이면 그 각각에 센다)
  out.byBuild = avg(end, (x) => { const f = Object.entries(x.fx || {}).sort((a, b) => b[1] - a[1]); const g = (x.gun || '').split(':')[0]; return g && f.length ? `${g}+${f[0][0]}` : ''; });
  // fmt3 and older: observed [segment,id] rows. fmt4: G02 terminal
  // mutation IDs, not invented segment numbers. The terminal list is authoritative
  // when present (even empty); only absent lists fall back to observed legacy rows.
  { const m = new Map();
    for (const x of end) {
      const ids = x.fmt >= 4 && Array.isArray(x.mutations)
        ? x.mutations
        : (Array.isArray(x.mut) ? x.mut.filter(Array.isArray).map(r => r[1]) : []);
      for (const id of new Set(ids.filter(v => typeof v === 'string' && v.length))) {
        const g = m.get(id) || { k: id, n: 0, b: 0 };
        g.n++; g.b += x.bosses; m.set(id, g);
      }
    }
    out.byMut = [...m.values()].map(g => ({ k: g.k, n: g.n, bosses: r1(g.b / g.n) })).sort((a, b) => b.bosses - a.bosses);
  }
  const cnt = (rows, key) => { const m = {}; for (const x of rows) { const k = key(x); if (k) m[k] = (m[k] | 0) + 1; } return Object.entries(m).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n); };
  const dead = end.filter((x) => x.death);
  out.death = cnt(dead, (x) => (x.death.sub ? `${x.death.cause}:${x.death.sub}` : x.death.cause) + (x.death.arena ? '@boss' : ''));
  out.deathBand = cnt(dead, (x) => band(x.death.seg)).sort((a, b) => parseInt(a.k, 10) - parseInt(b.k, 10));
  const lsum = {};
  for (const x of end) { const t = Object.values(x.lost || {}).reduce((a, b) => a + b, 0) || 1; for (const [k, v] of Object.entries(x.lost || {})) lsum[k] = (lsum[k] || 0) + (100 * v) / t; }
  out.lost = Object.entries(lsum).map(([k, v]) => ({ k, pct: r1(v / end.length) })).sort((a, b) => b.pct - a.pct);
  out.best = Math.max(...end.map((x) => x.bosses));
  out.mean = r1(end.reduce((a, x) => a + x.bosses, 0) / end.length);
  return out;
}

// 10-E3: 별도 로컬 경제 진단. 게임 저장·판 해시·기존 업로드 기록에 넣지 않는다.
// 관측자는 선택적이며 실패해도 보상/소비를 막지 않는다.
export const PARTS_LOG_KEY = 'squad-partslog';
export const PARTS_LOG_MAX = 600;
let partsObserver = null;
export function setPartsObserver(fn) { partsObserver = typeof fn === 'function' ? fn : null; }
/** 부품이 늘거나 준 이유를 기록 쪽에 알린다. */
export function partsEvent(d, reason, delta, meta = {}) {
  if (!partsObserver || !Number.isInteger(delta) || !delta) return;
  try { partsObserver({ reason, delta, balance: d.parts | 0, cycle: d.cycle | 0, day: d.town?.day | 0, ...meta }); } catch { /* 진단 실패는 놀이를 막지 않는다 */ }
}
// The same resumed campaign run may finish in two tabs from stale snapshots.
 // A first-king reward is one logical event per run/cycle/level, even if both
 // tabs reached the observer. Unkeyed historical events and repeatable purchases
 // remain distinct. This is diagnostic deduplication, not an atomic save lock.
function partsIdentity(e) {
  return e?.reason === 'campaign-king-first' && typeof e.runId === 'string' && e.runId.length > 0 &&
    Number.isInteger(e.cycle) && Number.isInteger(e.L) && Number.isInteger(e.delta) && e.delta > 0
    ? JSON.stringify([e.reason, e.runId, e.cycle, e.L]) : null;
}
function uniqueParts(events) {
  const seen = new Set();
  return events.filter(e => {
    const key = partsIdentity(e);
    if (key === null) return true;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
/** 저장된 부품 기록을 겹치지 않게 읽는다. */
export function loadPartsLog(ls) {
  try { const a = JSON.parse((ls ?? globalThis.localStorage).getItem(PARTS_LOG_KEY) || '[]'); return Array.isArray(a) ? uniqueParts(a) : []; } catch { return []; }
}
export function addPartsLog(event, ls) {
  try {
    ls ??= globalThis.localStorage;
    const a = loadPartsLog(ls);
    a.push({ ...event, at: Date.now() });
    ls.setItem(PARTS_LOG_KEY, JSON.stringify(uniqueParts(a).slice(-PARTS_LOG_MAX)));
  } catch { /* 저장 공간 부족/차단: 진단만 생략 */ }
}
/** 부품 기록을 이유별로 얻은 수 · 쓴 수로 모은다. */
export function summarizeParts(events) {
  const out = new Map();
  for (const e of uniqueParts(events)) {
    if (!e || typeof e.reason !== 'string' || !Number.isInteger(e.delta) || !e.delta) continue;
    if (!out.has(e.reason)) out.set(e.reason, { n: 0, in: 0, out: 0, net: 0 });
    const row = out.get(e.reason);
    row.n++; row.in += Math.max(0, e.delta); row.out += Math.max(0, -e.delta); row.net += e.delta;
  }
  return Object.fromEntries(out);
}

// Integer display only: group the remaining sources without reassigning their damage.
export function recentDamageShares(damage) {
  const rows = Object.entries(damage ?? {}).filter(([, v]) => Number.isFinite(v) && v > 0).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return [];
  const total = rows.reduce((sum, [,v]) => sum + v, 0);
  const shown = rows.slice(0, 2);
  if (rows.length > 2) shown.push([null, rows.slice(2).reduce((sum, [,v]) => sum + v, 0)]);
  const scaled = shown.map(([,v]) => 100 * v / total);
  const rounded = scaled.map(Math.floor);
  const order = scaled.map((v,i) => ({i, rest:v-rounded[i]})).sort((a,b) => b.rest-a.rest);
  for (let left = 100 - rounded.reduce((a,b) => a+b, 0), i=0; i<left; i++) rounded[order[i].i]++;
  return shown.map(([k], i) => [k, rounded[i]]);
}
