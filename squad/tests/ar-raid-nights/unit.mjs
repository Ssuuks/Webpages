/* 1장 끝의 네 밤(2026-12-28 사용자 결정): 적 조합이 밤마다 다르고, 시설과 분대를 갖춘 수비대와 그렇지 않은 수비대의 결과가 갈린다.
   적 체력의 합은 그대로 두고 조합과 공격만 바꾼다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { RAID, raidMix, raidPlan, raidRow, raidTwist, buildRaid, newRaid, BOSS_GAP } from '../../assets/core.js';
import { RAID_AT, raidInfo, RAID_CHUNK_NAME, CLASSES } from '../../assets/guard.js';
import { raidKinds, raidTwistInfo, unitGood, facUnlocked } from '../../assets/defense.js';
import { prepareC01CampaignLevel } from '../../assets/mode/c01-campaign.js';
import { createProductBattleContent } from '../../assets/battle/product.js';
import { createRaidSession } from '../../assets/battle/raid-session.js';
import { syncCampaignView, campaignBotInput } from '../../assets/battle/campaign-view.js';
import { biomeOf } from '../../assets/roster.js';
import { defaults } from '../../assets/store.js';

const front = (k, c = 1) => newRaid({ k, c, n: raidRow(c, k).n, gun: 5, fixedFront: true }).raid.front;
const LATE = [9, 10, 11];

test('1장 9 · 10 · 11째 밤은 정해 둔 조합이 오고, 준비 화면의 글과 유리한 분대가 그 조합을 말한다', () => {
  assert.deepEqual(Object.keys(RAID.nights).map(Number), LATE);
  const plans = new Set();
  for (const k of LATE) {
    const N = RAID.nights[k];
    assert.deepEqual(raidMix(k, 1), N.mix); assert.deepEqual(raidPlan(k, 1), N.plan); plans.add(N.plan.join());
    assert.ok(N.plan.every((id) => RAID_CHUNK_NAME[id]), 'every step has a scout-report name');
    assert.match(raidInfo(1, k).what, /행렬을 섞었어요$/);
    assert.ok(CLASSES.some((C) => unitGood(C.id, raidKinds(1, k))), 'some squad is marked as favoured');
    assert.equal(raidTwistInfo(1, k)?.foes.length ?? 0, N.foes.length);
  }
  assert.equal(plans.size, LATE.length);
  // 앞의 밤과 2장은 그대로다.
  for (let k = 1; k <= 8; k++) assert.equal(raidTwist(k, 1), null);
  assert.equal(raidTwist(12, 1), null);
  for (const k of LATE) assert.notDeepEqual(raidTwist(k, 2), raidTwist(k, 1));
});

test('섞인 적은 그 밤 전에 1장 길에서 이미 만난 종류다', () => {
  const kindOf = { cart: 'cart', heal: 'healer' };
  for (const k of LATE) for (const id of RAID.nights[k].foes) {
    assert.ok(front(k).pending.some((p) => p.foe.elite === kindOf[id]), `night ${k} really brings ${id}`);
    const road = { cart: 'cart', heal: 'mycelium' }[id];
    let met = false;
    for (let L = 1; L <= RAID_AT[k - 1] && !met; L++) met = prepareC01CampaignLevel(L).foes.some((f) => f.elite === road || f.elite === kindOf[id]);
    assert.ok(met, `${id} is met on a chapter-one road before night ${k}`);
  }
});

test('밤마다의 적 체력 합은 기준 수비대의 화력에서만 나온다 — 조합을 바꿔도 늘지 않는다', () => {
  const total = (k) => front(k).pending.reduce((a, p) => a + p.foe.hp, 0), kept = { ...RAID.nights };
  for (const k of LATE) {
    const now = total(k);
    delete RAID.nights[k];
    try { assert.ok(Math.abs(now / total(k) - 1) < .02, `night ${k}`); } finally { RAID.nights[k] = kept[k]; }
  }
});

test('박격포는 2장 레벨 40을 깨면 열려 마지막 네 밤(레벨 45부터)에 쓸 수 있다', () => {
  const at = (L) => { const d = defaults(); d.endSeen = 1; d.cycle = 2; d.cyc = { 2: { maxL: L, cur: L, stars: {}, best: {}, fails: {} } }; return facUnlocked(d, 'mortar'); };
  assert.equal(at(40), false); assert.equal(at(41), true);
});

test('1장 끝의 네 밤: 별이 적어도 시설을 1단계씩 지은 수비대는 이기고, 시설 없이는 진다', async () => {
  const content = await createProductBattleContent(), ids = ['barricade', 'tower', 'bell', 'lamp', 'infirmary', 'magazine'];
  const troops = { 9: 74, 10: 97, 11: 104, 12: 112 };   // 1장을 모두 별 1개로 깬 마을의 수비대(guardN)
  const play = (k, built, units) => {
    const n = troops[k], gear = built ? 4 : 1, level = buildRaid(k, 1);
    const s = newRaid({ k, c: 1, n, gun: gear, armor: gear, units: units.map((cls) => ({ cls, grade: 1 })), lead: { id: 'mungchi' }, fixedFront: true, facilities: built ? ids.map((id) => ({ id, level: 1, active: true })) : [] });
    const b = createRaidSession({ content, level, screen: s, runId: 'nights', biome: biomeOf(level.L).id, bossGap: BOSS_GAP, armorPerLevel: RAID.armor });
    for (let i = 0; i < 60 * 240 && !b.result(); i++) {
      if (i % 3 === 0) syncCampaignView(s, b);
      const input = campaignBotInput(s), warned = (s.newTelegraphs ?? []).some((t) => !['summon', 'light'].includes(t.kind) && t.judgeAt >= s.t);
      if (s.phase === 'run' && !warned) { const g = (s.folk ?? []).find((f) => f.state === 'walk' && f.z < 9 && f.z > 0), near = s.foes.reduce((a, f) => (!a || f.z < a.z ? f : a), null); input.tx = g ? g.x : near?.x ?? 0; }
      b.step(input);
    }
    return b.result()?.outcome === 'won';
  };
  for (const k of [9, 10, 11, 12]) {
    for (const units of [['sniper', 'heavy'], ['medic', 'scout']]) assert.equal(play(k, true, units), true, `night ${k} ${units}`);
    assert.equal(play(k, false, ['sniper', 'heavy']), false, `night ${k} without facilities`);
  }
});
