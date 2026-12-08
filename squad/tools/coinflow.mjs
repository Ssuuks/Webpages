/* 1회차 코인 흐름(PLAN.md 3.6 · STORY.md 7.9) — node squad/tools/coinflow.mjs [--seeds 8] [--workers 4] [--joy] [--json f]
   sloppy0.1 봇이 L1~60 캠페인을 돌며(benchlib.campaign과 같은 규칙: 지면 다시, 3번 지면 지원, 코인으로 가장 싼 강화 · 영웅 레벨) 경보마다 행렬을 막는다.
   길 셋 — 강화가 기대 강화(EXPECT)보다 늦어지지 않는지(레벨마다 첫 시도 때 강화 단계 합)를 본다:
   - direct: 행렬은 모두 직접(이긴다고 본다 — 지면 다시 하기는 무료), 보상은 모두 수비대에(모집 → 조 → 공용 장비 → 시설) — 캠페인 코인과 따로
   - auto:   L30까지 direct, L35부터 모두 자동(1.5B는 캠페인 코인에서 — 경보 앞 레벨에서 남겨 둔다, 막아 받은 보상은 수비대에) — 강화에는 가장 나쁜 길.
             지면 생긴 흔적 · 잠든 주민은 무료 복구 의뢰로 고친다
   - auto2:  auto와 같고 막아 받은 코인은 캠페인 코인으로(수비대는 그때부터 직접 보상 없이)
   자동 방어는 defense.autoDefend 그대로(확률 · 지면 · 부상), 굴림은 시드로 정한다. */
import fs from 'node:fs';
import { C, S, R, makeBot, play, supportFor, upgMax, heroCapAt, parOf, starsOf, makePool, median } from './benchlib.mjs';
import * as G from '../assets/guard.js';
import * as D from '../assets/defense.js';
import { decoCoins } from '../assets/deco.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const PATHS = ['direct', 'auto', 'auto2'];
const JOY = process.argv.includes('--joy');

/* 수비대 주머니로 쓰기: 저장의 코인 · 부품을 잠깐 주머니 것으로 바꿔 fn을 부른다 */
function withPocket(d, pk, fn) {
  const c0 = d.coins, p0 = d.parts;
  d.coins = pk.coins; d.parts = pk.parts;
  try { return fn(); } finally { pk.coins = d.coins; pk.parts = d.parts; d.coins = c0; d.parts = p0; }
}
/* 주머니를 수비대에 다 쓴다(baseGuards와 같은 차례 + 시설: 바리케이드 → 조명등 → 탄약고 1단계, 칸까지) */
function spendGuard(d, pk) {
  withPocket(d, pk, () => {
    let n = 0;
    while (G.buyRecruit(d).ok && n++ < 99);
    for (const cls of ['sniper', 'heavy', 'medic', 'engineer', 'scout']) if (G.classOpen(d, cls) && !d.guard.units.some((u) => u.cls === cls)) G.hireUnit(d, cls);
    for (n = 0; n < 40; n++) { const id = d.guard.gun <= d.guard.armor ? 'gun' : 'armor'; if (!G.buyGear(d, id).ok) break; }
    for (const id of ['barricade', 'lamp', 'magazine']) if (!D.facLv(d, id)) D.buildFac(d, id);
  });
}

// Optional DR driver uses this same campaign loop, actual save, and real raid settlement.
// Historical flow(path,seed) remains available; its optimistic direct results are not DR evidence.
export function flow(path, seed, driver = null) {
  const bot = 'sloppy0.1';
  const d = S.defaults();
  d.maxL = 1;
  const u = { start: 0, fire: 0, coin: 0 }, heroes = { sel: '', lv: {} }, fails = {};
  const pk = { coins: 0, parts: 0 };
  const rs = { rs: C.hash('coinflow', path, seed) >>> 0 };
  const rnd = () => C.rand(rs);
  const totalStars = () => Object.values(d.stars).reduce((a, b) => a + b, 0);
  const out = { path, seed, levels: [], raids: [] };
  if(driver)driver.boot(d);
  const cycles=driver?.cycles??1,maxL=driver?.maxL??60;
  campaign: for(let c=1;c<=cycles;c++) for (let L = 1; L <= maxL; L++) {
    const P=driver?S.prog(d,c):d;
    const lv = C.prepareLevel(L,c);
    let a = 0;
    for (;;) {
      a++;
      const id = heroes.sel;
      const load=driver?driver.loadout(d,c,L):{hero:L>=C.UNLOCK.hero&&id&&heroes.lv[id]?{id,lv:heroes.lv[id]}:null,base:C.START_N+2*u.start,fire:u.fire,coin:u.coin};
      const {hero,base,fire}=load;
      const sup = ((driver?P.fails[L]:fails[L]) | 0) >= 3 ? supportFor(lv, { start: base, fire }) : 0;
      const par = parOf(lv, base, fire, hero);
      if (a === 1) {const upg=driver?Object.fromEntries(S.UPGRADES.map(x=>[x.id,S.upgLv(d,x.id)])):{...u};out.levels.push({...(driver?{c}:{}),L,sum:upg.start+upg.fire+upg.coin,upg,hero:hero?hero.lv:0});}
      if(driver)driver.begin(d,c,L,a);
      const seedRun=driver?C.hash('dr-camp',bot,seed,c,L,a):C.hash('camp',bot,seed,L,a);
      const r = play(lv, makeBot(bot, seedRun >>> 0), { start: base + sup, fire, hero }, { keep: true });
      const stars = r.won ? (sup ? 1 : starsOf(par, r.fin, lv)) : 0;
      const prev = P.stars[L] | 0;
      if(driver){
        driver.settleCampaign(d,P,{c,L,a,r,stars,prev,load,lv});
        driver.spendCampaign(d,c,L,!!r.won);
        if(r.won)break;
        if(a>=driver.campaignAttempts){out.stuck={c,L};break;}
        continue;
      }
      const coins = C.coinsFor(lv, r.s, !!r.won, stars, 10 * u.coin) + Math.max(0, stars - prev) * 20;
      d.coins += coins + (JOY ? decoCoins(d, coins) : 0);   // --joy: 만족도 정산 덤(7-E1)
      G.recordSettle(d, coins);
      d.town.day++;
      G.healSortie(d);
      if (r.won) { d.stars[L] = Math.max(prev, stars); d.maxL = Math.max(d.maxL, L + 1); d.cur = d.maxL; fails[L] = 0; } else fails[L] = (fails[L] | 0) + 1;
      for (const h of R.heroesEarned(d.maxL, totalStars())) if (!heroes.lv[h]) heroes.lv[h] = 1;
      if (!heroes.sel) heroes.sel = Object.keys(heroes.lv)[0] || '';
      // 캠페인 코인: 가장 싼 강화 · 영웅 레벨(benchlib.spend). 자동 길은 경보(L35부터 L5n이 열릴 때) 앞 두 레벨에서 자동 값 1.5B를 남겨 둔다(한 판 정산은 B 남짓)
      const keep = path !== 'direct' && L % 5 >= 3 && L >= 33 ? D.autoCost(d) : 0;
      for (;;) {
        let best = null;
        for (const x of S.UPGRADES) { if (u[x.id] >= upgMax(x, d.maxL)) continue; const cost = S.upgCost(u[x.id]); if (!best || cost < best.cost) best = { k: 'u', id: x.id, cost }; }
        if (heroes.sel && heroes.lv[heroes.sel] < heroCapAt(d.maxL)) { const cost = R.heroCost(heroes.lv[heroes.sel]); if (!best || cost < best.cost) best = { k: 'h', cost }; }
        if (!best || best.cost > d.coins - keep) break;
        d.coins -= best.cost;
        if (best.k === 'u') u[best.id]++; else heroes.lv[heroes.sel]++;
      }
      if (r.won) break;
      if (a >= 12) { out.stuck = L; break; }
    }
    if (out.stuck) break campaign;
    if(driver){driver.afterLevel(d,c,L,out);continue;}
    // 지면 생긴 것은 무료 복구 의뢰로 고친다(짧은 판 — 거의 이긴다고 본다)
    while (D.needRepair(d)) D.repair(d, 'run');
    // 경보: 새로 열린 L5k
    D.syncDefense(d);
    const due = G.raidDue(d);
    if (!due) continue;
    const auto = path !== 'direct' && due.k >= 7 && D.autoOpen(d);
    if (!auto) {
      withPocket(d, pk, () => G.winRaid(d, due.c, due.k, {}, rnd));
      out.raids.push({ k: due.k, how: 'direct' });
    } else {
      const B = G.baseB(d);
      const calc = D.autoCalc(d, due.c, due.k, {});
      const res = D.autoDefend(d, {}, rnd);
      if (!res.ok) { out.raids.push({ k: due.k, how: 'broke', why: res.why }); withPocket(d, pk, () => G.winRaid(d, due.c, due.k, {}, rnd)); continue; }
      // 받은 코인 · 부품: auto는 수비대 주머니로 옮긴다(auto2는 캠페인 코인에 둔다)
      if (res.won && path === 'auto') { d.coins -= res.coin; pk.coins += res.coin; d.parts -= res.parts; pk.parts += res.parts; }
      out.raids.push({ k: due.k, how: 'auto', won: res.won, R: +calc.R.toFixed(2), p: +calc.p.toFixed(2), B, loss: res.loss || null });
    }
    pk.parts += d.parts | 0; d.parts = 0;   // 부품은 모두 수비대 몫(캠페인은 부품을 쓰지 않는다)
    spendGuard(d, pk);
  }
  const g = d.guard;
  out.guard = g ? { n: g.n, gun: g.gun, armor: g.armor, units: g.units.map((x) => x.cls).join('·'), fac: { ...d.fort.fac }, scar: d.fort.scar.slice() } : null;
  if(driver){out.save=structuredClone(d);out.policy=driver.policy;}
  return out;
}

async function main() {
  const N = +arg('seeds', 8), W = +arg('workers', 4);
  const pool = makePool(W);
  const t0 = Date.now();
  const jobs = [];
  for (const path of PATHS) for (let s = 1; s <= N; s++) jobs.push(pool.run({ kind: 'call', module: import.meta.url, fn: 'flow', args: [path, s] }));
  const runs = await Promise.all(jobs);
  pool.close();
  const by = Object.fromEntries(PATHS.map((p) => [p, runs.filter((r) => r.path === p)]));
  console.log(`캠페인 ${runs.length}판 (${Math.round((Date.now() - t0) / 1000)}s)`);
  const rows = [];
  let worst = Object.fromEntries(PATHS.map((p) => [p, 0]));
  for (let L = 5; L <= 60; L += 5) {
    const E = C.expectAt(L, 1);
    const eSum = E.start + E.fire + E.coin;
    const line = { L, expect: eSum };
    for (const p of PATHS) {
      const v = median(by[p].map((r) => (r.levels.find((x) => x.L === L) || {}).sum).filter((x) => x != null));
      line[p] = v;
      worst[p] = Math.max(worst[p], eSum - v);
    }
    rows.push(line);
  }
  console.log('| 레벨 | EXPECT 합 | ' + PATHS.join(' | ') + ' |');
  for (const r of rows) console.log(`| L${r.L} | ${r.expect} | ${PATHS.map((p) => r[p]).join(' | ')} |`);
  console.log('EXPECT보다 가장 늦은 단계(합):', JSON.stringify(worst));
  for (const p of ['auto', 'auto2']) {
    const ar = by[p].flatMap((r) => r.raids.filter((x) => x.how === 'auto'));
    const byK = {};
    for (const x of ar) (byK[x.k] = byK[x.k] || []).push(x);
    console.log(`${p}: 자동 ${ar.length}번 · 막음 ${(100 * ar.filter((x) => x.won).length / Math.max(1, ar.length)).toFixed(0)}% · ` + Object.entries(byK).map(([k, l]) => `k${k} R${median(l.map((x) => x.R))} p${Math.round(100 * median(l.map((x) => x.p)))}% 막음${l.filter((x) => x.won).length}/${l.length}`).join(' · '));
    console.log(`  끝 수비대(중앙): 병력 ${median(by[p].map((r) => r.guard.n))} · 총 ${median(by[p].map((r) => r.guard.gun))} · 방탄 ${median(by[p].map((r) => r.guard.armor))}`);
  }
  console.log(`direct: 끝 수비대(중앙) 병력 ${median(by.direct.map((r) => r.guard.n))} · 총 ${median(by.direct.map((r) => r.guard.gun))} · 방탄 ${median(by.direct.map((r) => r.guard.armor))} · 시설 ${JSON.stringify(by.direct[0].guard.fac)}`);
  const stuck = runs.filter((r) => r.stuck).map((r) => `${r.path}#${r.seed}@L${r.stuck}`);
  if (stuck.length) console.log('멈춘 캠페인:', stuck.join(' '));
  const f = arg('json', '');
  if (f) fs.writeFileSync(f, JSON.stringify({ rows, worst, runs }, null, 1));
}
if (import.meta.url === `file://${process.argv[1]}`) main();
