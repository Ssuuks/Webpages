/* 수치 곡선과 화면에 모아 보이는 값: 영웅 · 무기 · 탄종 · 강화 곡선, 합류 카드 · 마을 요약, 진 판 안내, 전투 소품 그리기 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../assets/roster.js';
import * as S from '../../assets/store.js';
import * as BR from '../../assets/br.js';
import * as M from '../../assets/mates.js';
import * as D from '../../assets/defense.js';
import * as K from '../../assets/chronicle.js';
import * as Deco from '../../assets/deco.js';
import { bossPats, laneAt, radius } from '../../assets/core.js';
import { nearMiss } from '../../assets/insight.js';
import { pairLine } from '../../assets/bond.js';
import { recordAcquisition } from '../../assets/brstate.js';
import { lands, newsText as sendText } from '../../assets/send.js';
import { fireTiles, FIRE_TILE, peekOf } from '../../assets/render.js';
import { SCENES } from '../../assets/story.js';

const rising = (f, xs, why) => { for (let i = 1; i < xs.length; i++) assert.ok(f(xs[i]) >= f(xs[i - 1]), `${why} ${xs[i]}`); };
const levels = Array.from({ length: 30 }, (_, i) => i + 1);
function progress(L, cycle2 = 0) {
  const d = S.defaults();
  d.maxL = L; d.cur = Math.min(S.CYCLE_LEVELS, L);
  for (let l = 1; l < L; l++) d.stars[l] = 2;
  if (cycle2) d.cyc = { 2: { maxL: cycle2, cur: cycle2, stars: {}, best: {}, fails: {} } };
  return d;
}

test('수치 곡선은 레벨이 올라도 줄지 않고 1레벨이 기준이다', () => {
  assert.equal(R.heroEff(1), 1);
  assert.ok(R.heroEff(R.HERO_MAX_LV + 50) < R.HERO_MAX_LV + 4, '만렙 뒤는 조금씩만 오른다');
  rising(R.heroEff, levels, 'heroEff');
  for (const id of R.HERO_IDS) for (const k of Object.keys(R.HEROES[id].num)) for (const lv of [1, R.HERO_MAX_LV, 12]) assert.ok(Number.isFinite(R.heroVal(id, k, lv)), `${id}.${k}`);
  for (const id of R.GUN_IDS) for (const lv of levels) for (const [k, v] of Object.entries(R.gunVal(id, lv))) if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= 0, `${id} Lv${lv} ${k}`);
  for (const id of R.AMMO_IDS2) { const v = R.fx2Val(id, 5); assert.ok(Object.values(v).filter((x) => typeof x === 'number').every((x) => Number.isFinite(x) && x >= 0) && Object.keys(v).length, id); }
  assert.deepEqual(R.fx2Val('없는 탄종', 3), {});
  rising(R.awk, [5, 6, 8, 10, 15], 'awk');
  assert.equal(R.legK(0), 1);
  rising(R.legK, [0, 1, 2, 5], 'legK');
  rising(R.synergyOf, levels, 'synergyOf');
  assert.deepEqual([0, 1, 5].map(R.resCost), [10, 12, 20]);
});

test('합류 카드: 새 동료는 한 번만 기록되고 카드에 역할 · 스킬 · 인연이 담긴다', () => {
  const d = progress(20);
  d.mates.bori = { lv: 1, star: 1, sig: 0, res: 0 };
  const got = recordAcquisition(d, 'bori', 'progress', { runId: 'run-1', cycle: 1, L: 9 });
  assert.deepEqual([got.id, got.cycle, got.L, got.acknowledged], ['bori', 1, 9, false]);
  assert.equal(recordAcquisition(d, 'bori', 'progress'), null, '같은 동료는 다시 기록하지 않는다');
  const cards = BR.acquisitionCards(d), card = cards.find((c) => c.id === 'bori');
  assert.equal(card.mate.name, R.MATES.bori.name);
  assert.ok(card.mate.leadSkill && card.mate.supportSkill && card.mate.canLead);
  assert.equal(BR.mateDetail(d, 'nabi'), null, '합류하지 않은 동료');
  assert.equal(M.canLead(d, 'nabi'), false);
  assert.match(M.sigLine(d, 'bori', 3), new RegExp(`^${R.MATES.bori.name} \\+3 · 2성`));
});

test('마을 요약: 열린 시설 · 고장 · 경보 · 나와 있는 동료가 진행을 따른다', () => {
  const early = BR.lifeSnapshot(progress(3));
  assert.equal(early.alarm, null);
  assert.ok(early.facilities.radio.locked && early.facilities.guard.locked && early.facilities.lab.locked);
  assert.equal(BR.alarmAction(progress(3)), null);
  const d = progress(33); D.syncDefense(d);
  d.fort.scar.push('barricade');
  const life = BR.lifeSnapshot(d);
  assert.equal(life.facilities.guard.locked, false);
  assert.ok(life.alarm && BR.alarmAction(d), '경보가 와 있으면 수비대로 가는 안내가 있다');
  assert.match(D.autoWhy(progress(3)), /감시탑/);
  assert.equal(D.autoWhy(d), '감시탑 수리 필요');
  assert.equal(D.raidBellReturned({ raid: { front: true, facilities: [{ id: 'bell', contribution: { returned: 4 } }] }, stats: {} }, d), 4);
  assert.equal(D.raidBellReturned({ raid: { front: true }, stats: {} }, d), 0);
});

test('만족도와 여명의 지도: 놓은 것이 없으면 처음 단계, 무한모드 기록만큼 되찾은 지역이 는다', () => {
  const joy = Deco.joyInfo(S.defaults());
  assert.deepEqual([joy.stage, joy.coin, joy.fest], [1, 0, false]);
  const none = Deco.dawnMap(S.defaults()), d = S.defaults();
  assert.ok(none.lands.length === R.BIOMES.length && none.lands.every((l) => l.loops === 0));
  d.endless = { ...d.endless, best: 20, kings: 2 };
  const some = Deco.dawnMap(d);
  assert.ok(some.lands.some((l) => l.loops > 0) && some.mig >= none.mig);
  assert.deepEqual(lands(S.defaults()), []);
  assert.ok(lands(d).length > 0 && lands(d).every((l) => l.name && l.coin > 0 && l.left >= 0), '되찾은 지역에만 파견할 수 있다');
  assert.match(sendText({ k: 'send', id: 'bori', to: 0, coin: 30, sig: 2 }), /귀환 — .*코인 \+30 · 신호 \+2$/);
  assert.equal(sendText({ k: 'joy' }), '');
});

test('짝 대사는 두 동료가 모두 인연 3단계일 때만 나온다', () => {
  const d = progress(100);
  for (const id of R.MATE_IDS) d.mates[id] = { lv: 1, star: 1, sig: 0, res: 0 };
  assert.equal(pairLine(d, R.MATE_IDS), null);
  d.bond = Object.fromEntries(R.MATE_IDS.map((id) => [id, { p: 999, s: 3, t: 0, q: 0 }]));
  const pair = pairLine(d, R.MATE_IDS);
  if (pair) assert.equal(pairLine(d, pair.ids.slice(1)), null, '한 명만 있으면 없다');
  assert.equal(pairLine(d, null), null);
});

test('2회차 지역 끝 보상 띠와 끝낸 지역 수', () => {
  assert.equal(S.chapterEnds(S.defaults()), 0);
  assert.ok(S.chapterEnds(progress(116, 90)) > S.chapterEnds(progress(116, 20)));
  for (let n = 1; n <= 6; n++) { const b = K.bandOf({ n }); assert.ok(b.title && Array.isArray(b.items) && b.items.every((x) => x.id && !x.soon), `${n}`); }
  assert.ok(SCENES.length > 0);
});

test('2회차 보스가 꺼내는 공격은 이름표에 있고 1회차와 보통 레벨에는 없다', () => {
  assert.deepEqual(bossPats({ L: 30, cyc: 1 }), []);
  assert.deepEqual(bossPats({ L: 7, cyc: 2 }), []);
  const seen = new Set();
  for (let L = 1; L <= 60; L++) for (const p of bossPats({ L, cyc: 2, learn: null })) { seen.add(p.k); assert.ok(R.BOSS_PAT[p.k]?.name, `L${L} ${p.k}`); }
  assert.ok(seen.size > 0);
});

test('진 판 안내: 보스를 얼마나 남겼는지와 더 필요했던 병력을 셈한다', () => {
  assert.equal(nearMiss({ boss: null }, 50), null);
  const r = nearMiss({ boss: { hp: 100, max: 1000 } }, 50);
  assert.equal(r.pct, 10);
  assert.ok(r.more === null || r.more > 0);
  assert.equal(nearMiss({ boss: { hp: 1, max: 1000 } }, 50).pct, 1, '조금이라도 남으면 0%라고 하지 않는다');
});

test('전투 소품: 불 지대 타일이 범위를 빈틈없이 덮고, 갈림길 미리 보기 그림이 보상과 맞는다', () => {
  const zone = { x: 1, z: 10, w: 2.3, len: 1.7 }, tiles = fireTiles(zone);
  const area = tiles.reduce((a, [x0, x1, z0, z1]) => a + (x1 - x0) * (z1 - z0), 0);
  assert.ok(Math.abs(area - zone.w * zone.len) < 1e-9 && tiles.every(([x0, x1]) => x1 - x0 <= FIRE_TILE + 1e-9));
  const s = { squad: { tier: 0, n: 10 }, endless: null };
  assert.deepEqual([peekOf(s, { reward: { type: 'coin', v: 30 } }).icon, peekOf(s, { reward: { type: 'coin', v: 30 } }).text], ['coin', '+30']);
  assert.equal(peekOf(s, { reward: { type: 'unit', k: 'sniper' } }).icon, 'sniper');
  assert.equal(peekOf(s, { reward: { type: 'men', v: 8 } }).text, '+8');
  const lane = { z0: 5, z1: 9 };
  assert.equal(laneAt({ lanes: [lane] }, 7), lane);
  assert.equal(laneAt({ lanes: [lane] }, 10), null);
  assert.equal(laneAt({}, 7), null);
  assert.ok(radius(300) > radius(30));
});

// The result presentation no longer asks for or claims an extrapolated troop count.
test('defeat shows measured boss HP and actual gate loss but not a guessed troop count',async()=>{
 const {readFileSync}=await import('node:fs');
 const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
 const code=main.slice(main.indexOf('function renderNear(won)'),main.indexOf('/* 지금 살 수 있는 강화',main.indexOf('function renderNear(won)')));
 const box={textContent:'',hidden:false,childNodes:[],appendChild(e){this.childNodes.push(e)}};
 const mk=()=>({className:'',innerHTML:'',textContent:'',style:{},setAttribute(){},querySelector:()=>({style:{},textContent:''})});
 const s={boss:{hp:190,max:1000}},run={arenaN:100,worst:{k:2,m:7}};
 let asked=0;
 const render=new Function('$','document','s','run','nearMiss',code+';return renderNear')(()=>box,{createElement:mk},s,run,(...args)=>{asked=args.length;return {...nearMiss(...args),more:166}});
 render(false);assert.equal(asked,1,'do not compute an estimate from arena troops');
 assert.equal(box.childNodes.length,2);assert.match(box.childNodes[1].textContent,/2번째 줄 −7명/);
 assert.ok(box.childNodes.every(n=>!String(n.textContent).includes('166명')));
});
