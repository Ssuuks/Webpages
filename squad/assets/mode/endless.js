// G02 generation and build policies. Explicit ports preserve existing core primitives, RNG and ordering.
// No Runtime imports, storage, or permanent rewards.
import {AMMO_IDS2} from '../roster.js';
import {ammoUnlockRegion} from '../c1.js';

import { heroGrowthRole } from '../battle/growth.js';

const growthHero = s => heroGrowthRole(s.hero?.id ? 'bhero:'+s.hero.id : null);
/** 전투 성장 카드(본대 · 영웅)인지 본다. */
export const growthOfferCard = kind => kind === 'growth-body' || kind === 'growth-hero';
/** 전투 성장 규칙에 맞게 카드 후보를 바꾼다(본대 성장 카드는 늘 넣는다). */
export function growthOffer(s, legacy, count, maxSpecial) {
  if (!s.endless.growthV3) return legacy;
  // The original generator returns a dedicated relic-only offer, never a mixed pool.
  // A stray relic record cannot replace a normal growth offer.
  if (legacy.length && legacy.every(c=>c.k==='relic')) return legacy;
  const retained=legacy.flatMap(c=>{
    if (c.k==='men' || c.k==='relic' || growthOfferCard(c.k)) return [];
    if (c.k!=='unit') return [c];
    const existing=s.squad.sp.find(x=>x.k===c.u);
    if (existing && existing.lv>=Math.min(10,maxSpecial)) return [];
    return [{k:'unit',u:c.u,n:1}];
  });
  const body={k:'growth-body'};
  const hero=growthHero(s) ? {k:'growth-hero'} : null;
  // Always offer a body pick; give the special its own place before older bonuses.
  const unit=retained.find(c=>c.k==='unit');
  const old=retained.filter(c=>c!==unit);
  // On alternating offers, keep an existing ammo/upgrade choice in rotation.
  const secondary=[...(unit?[unit]:[]),...(hero?[hero]:[])];
  if (count>=3 && old.length && secondary.length===2 && (s.endless.seg+(s.endless.bld?.rrn??0))%2===0)
    secondary.splice(1,0,old.shift());
  return [body,...secondary,...old].slice(0,count);
}
/** 지금 규칙에서 고를 수 있는 카드인지 본다. */
export function allowGrowthOfferCard(s,k) {
  if (!s.endless.growthV3) return !growthOfferCard(k);
  return k!=='men' && (k!=='growth-hero' || growthHero(s)!==null);
}

/** 무한모드 판의 처음 상태와 첫 구간을 만든다. */
export function modeNewEndless(opt,{START_N,CARD,learnList,buildSegment,FLAME_ON,bldFe,newGame,AMMO,FX_BASE_LV,relicList,RELICS,BUILD,RELIC,newBld,GUNS,LAB_RUN,LAB,lvNext,tierMax,LV_SANE,finFireLv,relicSeg,resOf}) {
  const seed = (opt.seed >>> 0) || 1;
  const unl = Math.max(0, Math.min(CARD.stageMax, Math.floor(Number(opt.unl) || 0)));
  const flame = unl >= 1 && opt.flame === true;   // 화염병 줄(4단계): 첫 구간의 철창·금색 칸부터 화염병이 나온다
  const learn = opt.build === 2 && unl >= 1 ? learnList(opt.learn) : null;   // 72절(B1): 개편 판만 — 2회차에서 배운 것만(null = 다)
  const seg = buildSegment(seed, 1, opt.start ?? START_N, 0, 0, opt.build === 2 && unl >= 1 ? { ...(flame ? FLAME_ON : {}), fe: bldFe(1, opt.fire), bk: true, ...(learn ? { learn } : {}) } : flame ? FLAME_ON : null);
  const s = newGame(seg, opt);
  s.endless = { seed, seg: 1, bosses: 0, bank: 0, wait: 0, z0: 0 };
  // 보스 뒤 3택 1(opt.unl ≥ 1): 연 단계·별로 열린 탄종·고른 카드·지금 떠 있는 카드. 안 연 판에는 필드가 없다(해시 그대로)
  if (unl >= 1) {
    s.endless.unl = unl;
    s.endless.ammo = (Array.isArray(opt.ammoOpen) ? opt.ammoOpen : []).filter((a, i, l) => AMMO[a] && l.indexOf(a) === i);
    if (Array.isArray(opt.ammoStar)) s.endless.ammoStar = opt.ammoStar.filter((a, i, l) => AMMO[a] && l.indexOf(a) === i);   // 39.7: ★로 연 탄(출격 탄) — 판 안에는 다 나오고, 안 연 탄은 카드 무게 BUILD.fxLocked
    s.endless.picks = [];
    s.endless.offer = null;
    // 2단계(탄 효과·시너지): 효과마다 레벨 { 탄종: Lv }(해시는 AMMO_IDS 순서). 출격 탄종은 한 칸을 Lv2로 차지한다 — 대신 쪽은 s.ammo 그대로
    if (unl >= 2) { s.endless.fx = {}; if (s.ammo) s.endless.fx[s.ammo] = FX_BASE_LV; s.endless.obsSeen = []; }   // obsSeen: 이 판에서 알린 장애물 종류(처음 한 번씩)
    // 3단계(유물): 열린 유물 중 아는 것만 한 번씩(열리는 순서 그대로). 3단계 아래 판에는 필드가 없다
    // relics: 이 판에서 얻은 유물(얻은 순서), spent: 그중 써서 사라진 것(지금은 쓰는 유물이 없다 — 이어하기 호환) — 얻은 수(RELIC.max)에는 그대로 든다
    if (unl >= 3) {
      const e = s.endless;
      e.relicsOpen = relicList(opt.relicsOpen).filter((id) => opt.build === 2 || !RELICS[id].b2);   // 24절 새 유물은 개편 판에만(앞 단계 판의 상태·지문 그대로)
      e.relics = relicList(opt.relics).filter((id) => e.relicsOpen.includes(id)).slice(0, opt.build === 2 ? BUILD.relicMax : RELIC.max);
      e.spent = [];
    }
    // 따로 가는 줄(4단계 화염병 — 2회차 엔딩): 카드가 있는 판에만. 병과 뽑기(철창·금색 칸·특수병 카드 — spKindsOf)가 화염병까지 본다. 안 연 판에는 필드가 없다
    if (flame) s.endless.flame = true;
    // 빌드 개편(opt.build === 2 — ENDGAME.md 16절): 안 연 판에는 필드가 없다(앞 단계 지문 그대로)
    if (opt.build === 2) {
      s.endless.bld = newBld();
      if (learn) s.learn = learn;   // 72절: 아는 것(다 알면 필드가 없다 — 지문 그대로)
      const g = GUNS[opt.gun] ? opt.gun : 'rifle';   // 총 종류(21절): 출격 때 고른 총, Lv1 — 판 끝까지 그 총(48절: 총 바꾸기 없앰). gl = 총의 Lv, gp는 옛 필드(늘 '')
      Object.assign(s.endless.bld, { gt: g, gl: { [g]: 1 }, gp: '' });
      // 8-E3 연구소(STORY.md 10.1): 고른 갈래(판 안의 것만 — 넘긴 판에만 필드). 출발 상태를 여기서 바꾸고, 판 안의 셋(card4 · crate · trap · sp2)은 labOn으로 읽는다
      const lab = (Array.isArray(opt.lab) ? opt.lab : []).filter((id, i, l) => LAB_RUN.includes(id) && l.indexOf(id) === i);
      if (lab.length) {
        s.endless.lab = lab;
        const B = s.endless.bld, q = s.squad;
        if (lab.includes('rr')) B.rr += LAB.rr;
        if (lab.includes('rr2')) B.rr += LAB.rr2;
        if (lab.includes('men')) { q.n = Math.round(q.n * (1 + LAB.men)); q.peak = Math.max(q.peak, q.n); }
        if (lab.includes('gun2')) B.gl[g] = lvNext(B.gl[g] || 1);
        if (lab.includes('tier')) q.tier = Math.min(tierMax(s), q.tier + 1);
        if (lab.includes('fx1') && s.ammo && s.endless.fx && s.endless.fx[s.ammo]) s.endless.fx[s.ammo] = lvNext(s.endless.fx[s.ammo]);
      }
      s.endless.n0 = s.squad.n;   // 34절 의무병 전설 '응급 수혈'의 기준(구간을 시작한 병력 — startSegmentB가 고친다)
      // 출격 보급품(27절 — 산 판에만 필드가 생긴다): legend = 남은 전설 보장 수, revive = 남은 부활 수
      const so = opt.supply || {};
      if (so.legend || so.revive) s.endless.sup = { legend: so.legend ? 1 : 0, revive: so.revive ? 1 : 0 };
      // 최종 강화(57.7 — 산 판에만 필드가 생긴다): fire = 판의 화력 단계를 올린다(dps 전부 — 첫 구간 위협은 위에서 opt.fire로 이미 만들었다), def = 게이트 밖 손실 ÷(1 + FIN.def·N)(lose)
      const fo = opt.fin || {}, ff = Math.max(0, Math.min(LV_SANE, Math.floor(Number(fo.fire) || 0))), fd = Math.max(0, Math.min(LV_SANE, Math.floor(Number(fo.def) || 0)));
      if (ff || fd) { s.endless.fin = { fire: ff, def: fd }; if (ff) s.fireLv = finFireLv(s.fireLv, ff); }
      const sd = Math.max(0, Math.min(LV_SANE, Math.floor(Number(opt.sdef) || 0)));   // 71절(66.2): 시작 병력 강화 단계 → 게이트 밖 손실 방호(산 판에만 필드)
      if (sd) s.endless.sdef = sd;
      if (opt.dawn && s.endless.relics) s.endless.dawn = 1;   // 8-E2(STORY.md 8.1): 원정 유물 풀 — 새벽이 온 지역의 유물 먼저(넘긴 판 · 유물 3단계에만 필드)
    }
    if (s.endless.relics && s.endless.relics.length) relicSeg(s);   // 처음부터 가진 유물(시험·측정): 첫 구간에도 구간 규칙(확성기·코일·나침반·조준경)을 건다 — 개편 판인지 안 뒤에(24절: 개편 판은 대신이 없다)
  }
  // 공명(STORY.md 4.5): 덱 동료 가운데 공명 1 이상만 — 없으면 필드가 없다(해시 그대로). 판에 나온 대장 · 지원의 id만 받는다
  const rs = resOf(opt.res, s);
  if (rs) s.res = rs;
  s.refMul = seg.refMul;
  return s;
}

/** 대왕을 잡은 뒤 다음 구간부터 붙을 적 변이를 하나 뽑는다. */
export function modeMutRoll(s,{MUT_IDS,MUT_NEED,knS,hash,VERSION,rand,emit,mutRaw,mutLv}) {
  const e = s.endless;
  if (!e.mut) e.mut = [];
  const last = e.mut[e.mut.length - 1];
  const left = MUT_IDS.filter((id) => id !== last && (!MUT_NEED[id] || knS(s, MUT_NEED[id])));   // 72절: 쓰는 것을 배운 변이만
  const g = { rs: hash(VERSION, 'mut', e.seed >>> 0, e.seg) };
  const id = left[Math.floor(rand(g) * left.length)];
  e.mut.push(id);
  if (s.stats) (s.stats.mutAt || (s.stats.mutAt = [])).push([e.seg + 1, id]);
  emit(s, { t: 'mutation', id, lv: mutRaw(s, id), eff: mutLv(s, id), seg: e.seg + 1 });   // eff: 의무병 '방역'으로 낮춘 단계(55절 — 0이면 안 받는다)
}

/** 쌓인 변이를 이번 구간의 적과 장애물에 적용한다. */
export function modeMutSeg(s,{MUTATIONS,hash,VERSION,mutLv,FOE2,rand,U,ROAD,dps,FOE_BASE,laneC,TRAP3}) {
  const M = MUTATIONS, e = s.endless, q = s.squad;
  const g = { rs: hash(VERSION, 'mutSeg', e.seed >>> 0, e.seg) };
  const lv = (id) => mutLv(s, id);
  const arm = lv('armor'), rush = lv('rush'), thick = lv('thick');
  if (arm || rush) {   // 79절 방패 무리 · 도약 떼: 졸개 몇에 하나를 그 정예로
    let i = 0;
    for (const f of s.foes) {
      if (f.kind !== 'grunt' || f.elite || !f.alive) continue;
      i++;
      if (arm && i % M.armor.every[arm - 1] === 0) f.elite = 'shield';
      else if (rush && i % M.rush.every[rush - 1] === 1) { f.elite = 'leap'; f.hp = f.max = Math.max(1, Math.round(f.hp * FOE2.leap.hp)); }
    }
  }
  if (thick) {   // 79절 겹벽: 벽 · 장갑문 gap m 뒤에 한 겹 더(체력 그대로)
    const add = [];
    for (const p of s.props) if ((p.kind === 'wall' || p.kind === 'door') && p.alive && !p.passed && !p.layer) add.push({ ...p, id: s.nextId++, z: p.z + M.thick.gap, layer: 1 });
    s.props.push(...add);
  }
  const rows = s.rows.filter((r) => r.src === 'gate' && r.z > q.z + 30 && r.z < s.arenaZ - 10);
  const pickRow = () => (rows.length ? rows.splice(Math.floor(rand(g) * rows.length), 1)[0] : null);
  const sw = lv('sawroad');
  if (sw) for (let i = 0; i < M.sawroad.n[sw - 1]; i++) { const r = pickRow(); if (!r) break; s.saws.push({ id: s.nextId++, z: r.z - 7, x: U(g, -ROAD + 0.6, ROAD - 0.6), xa: -ROAD + 0.6, xb: ROAD - 0.6, spd: 4 + 1.5 * (s.params.k || 1), dir: rand(g) < 0.5 ? 1 : -1, w: 1.1, trap: 1 }); }
  const hu = lv('hurry');
  if (hu && s.pads) for (const o of s.pads) o.mul += M.hurry.v[hu - 1];
  if (lv('night')) { for (const d of s.divs || []) d.hidden = true; for (const p of s.props) if (p.kind === 'wall' || p.kind === 'door') p.hide = true; }   // 74절: 게이트 숫자는 늘 보인다(85절 · 71.18의 게이트 '?'를 걷었다 — 숫자를 읽고 고르는 것이 이 게임의 바탕)
  const th = lv('thieves');
  if (th) for (let i = 0; i < M.thieves.n[th - 1]; i++) {
    const r = pickRow(); if (!r) break;
    let ci = -1; r.cells.forEach((c, j) => { if (c.op === 'add' && c.v > 0 && (ci < 0 || c.v > r.cells[ci].v)) ci = j; });
    if (ci < 0) continue;
    const c = r.cells[ci], T = FOE2.thief, hp = Math.max(1, Math.round(dps(q.n, 0, s.refFire || 0) * T.hp));
    s.foes.push({ id: s.nextId++, kind: 'grunt', x: (c.x0 + c.x1) / 2, z: r.z - T.ahead, hp, max: hp, alive: true, awake: false, hitT: -9, cd: 0, seed: (rand(g) * 1000) | 0, ...FOE_BASE.grunt, spd: 0, home: 0, homeDist: 0, elite: 'thief', row: r.id, ci });
  }
  const rl = lv('rollroad');
  if (rl) for (let i = 0; i < M.rollroad.n[rl - 1]; i++) { const r = pickRow(); if (!r) break; const x = laneC(Math.floor(rand(g) * 3)); s.props.push({ id: s.nextId++, kind: 'drum', x0: x - 0.45, x1: x + 0.45, z: r.z + 8, hp: 5, max: 5, alive: true, hitT: -9, roll: TRAP3.roll.v }); }
  const mf = lv('minefield');   // 84절 지뢰밭: 게이트 줄 뒤에 지뢰 줄(틈 하나)
  if (mf) for (let i = 0; i < M.minefield.n[mf - 1]; i++) {
    const r = pickRow(); if (!r) break;
    const K = TRAP3.mine, z = r.z + 12, gx = -ROAD + K.gap / 2 + 0.2 + rand(g) * (2 * ROAD - K.gap - 0.4);
    for (let x = -ROAD + 0.4; x <= ROAD - 0.4; x += K.step) if (Math.abs(x - gx) > K.gap / 2) (s.mines || (s.mines = [])).push({ id: s.nextId++, x, z, alive: true });
  }
  const tn = lv('tunnel');   // 84절 땅굴: 졸개 몇에 하나를 땅굴 좀비로
  if (tn) { let i = 0; for (const f of s.foes) { if (f.kind !== 'grunt' || f.elite || !f.alive) continue; if (i++ % M.tunnel.every[tn - 1] === 1) f.elite = 'mole'; } }
  const fr = lv('fireroad');
  if (fr) for (let i = 0; i < M.fireroad.n[fr - 1]; i++) { const r = pickRow(); if (!r) break; const side = rand(g) < 0.5 ? -1 : 1; (s.flames || (s.flames = [])).push({ id: s.nextId++, x: side * ROAD / 2, z: r.z + 10, w: ROAD, len: TRAP3.fire.len, d: 0, t: 1e9, T: 1e9, lv: 0, src: 'road', road: 1 }); }
}

/** 어려운 보스 뒤에 보여 줄 유물 후보를 고른다(나올 때가 아니면 null). */
export function modeRelicOfferB(s,{BUILD,segInfo,relicFits,hash,VERSION,shuffle,RELIC_REGION,RELICS,RELIC,RELIC_IDS}) {
  const e = s.endless, B = e.bld;
  if (!e.relics || e.seg < BUILD.relicFrom || !segInfo(e.seg).tag || e.relics.length >= BUILD.relicMax) return null;
  const left = e.relicsOpen.filter((id) => !e.relics.includes(id) && relicFits(s, id));
  if (!left.length) return null;
  const g = { rs: hash(VERSION, 'relic', e.seed >>> 0, e.seg, B.rrn) };
  const show = [], per = {};   // 같은 갈래는 둘까지(24절 — 고르기가 '어느 방향으로 갈까'가 되게)
  let order = shuffle(g, left);
  if (e.dawn) {   // 8-E2b: 새벽이 온 지역 유물 하나를 보장하고, 나머지는 기존 섞기 순서로 채운다
    const top = segInfo(e.seg).tag === 'super' ? 6 : 3;
    const mine = order.filter((id) => (RELIC_REGION[id] ?? 9) < top);
    if (mine.length) order = [mine[0], ...order.filter((id) => id !== mine[0])];
  }
  for (const id of order) { const tr = RELICS[id].tribe || id; if ((per[tr] | 0) >= 2) continue; per[tr] = (per[tr] | 0) + 1; show.push(id); if (show.length >= RELIC.show) break; }
  return RELIC_IDS.filter((id) => show.includes(id)).map((r) => ({ k: 'relic', r }));
}

/** 보스 뒤에 고를 카드 묶음을 가중치로 뽑는다. */
export function modeMakeOffer3(s,{hash,VERSION,segInfo,cardCount,BUILD,tierMax,gunLvCan,spKindsOf,spMax,spEscort,ammoIds,fxCan,fxFull,rand,rarityOf,relicOn,RELICS,combosBy,MOOD}) {
  const e = s.endless, B = e.bld, q = s.squad;
  const g = { rs: hash(VERSION, 'card3', e.seed >>> 0, e.seg, B.pi, B.rrn) };
  const gr = { rs: hash(VERSION, 'rarity', e.seed >>> 0, e.seg, B.pi) };   // 등급은 다시 뽑기와 상관없이 자리마다 정해진다(다시 뽑기로 전설을 낚지 못하게 — ENDGAME.md 20절)
  const tag = segInfo(e.seg).tag;
  const count = cardCount(s);
  const out = [];
  // 전문화: Lv3이 된 특수병(아직 안 고른 것 — 먼저 온 순서)의 두 갈래가 함께 나온다
  const W = BUILD.w;
  const cands = q.tier < tierMax(s) ? [{ c: { k: 'gun' }, w: W.gun }] : [];   // 총 ★ 상한이면 총 카드는 안 나온다
  if (gunLvCan(s)) cands.push({ c: { k: 'gunlv', g: B.gt }, w: W.gun * (q.tier < tierMax(s) ? 1 : 2) });   // 총 Lv(21.9 — 그 총의 능력). ★이 상한이면 그 몫까지
  for (const k of spKindsOf(s)) {
    const m = q.sp.find((o) => o.k === k);
    if (m) cands.push({ c: { k: 'unit', u: k }, w: W.unit * BUILD.own });
    else if (q.sp.length < spMax(s) && q.n >= spEscort(s) * (q.sp.length + 1)) cands.push({ c: { k: 'unit', u: k }, w: W.unit });
  }
  if (e.fx) for (const a of ammoIds(s)) if (((e.ammo || []).includes(a) || s.ammo === a) && fxCan(s, a)) cands.push({ c: { k: 'fx', a }, w: W.fx * (e.fx[a] ? BUILD.own : 1) * (e.ammoStar && !e.ammoStar.includes(a) && !e.fx[a] ? BUILD.fxLocked : 1) });
    else if (((e.ammo || []).includes(a) || s.ammo === a) && fxFull(s, a)) cands.push({ c: { k: 'fx', a }, w: W.fx * BUILD.fxSwap.w * (e.ammoStar && !e.ammoStar.includes(a) ? BUILD.fxLocked : 1) });   // 44절: 칸이 차도 새 탄 효과(고르면 바꾼다)
  for (let j = cands.length - 1; j >= 0; j--) if (!(cands[j].w > 0)) cands.splice(j, 1);
  let first = true;
  const lastPick = e.picks && e.picks.length ? e.picks[e.picks.length - 1] : '';
  const firstOffer = B.pi === (B.pre | 0);   // 이 보스 뒤 첫 카드(유물·총 바꾸기를 먼저 골랐으면 그다음)
  let tagIdx = -1;   // 희귀 보장을 받은 장의 자리(총 바꾸기 카드가 그 자리를 덮지 않게)
  void lastPick;
  while (out.length < count && cands.length) {
    let sum = 0;
    for (const o of cands) sum += o.w;
    let r = rand(g) * sum, j = 0;
    while (j < cands.length - 1 && r >= cands[j].w) { r -= cands[j].w; j++; }
    const c = cands.splice(j, 1)[0].c;
    const rr = rand(gr);   // 자리마다 하나씩 굴린다 — 총 카드도 굴려서 자리가 밀리지 않게
    const useTag = first && firstOffer && c.k !== 'gun';   // 정예·대왕 뒤 첫 카드의 첫 (총이 아닌) 장만 희귀 이상
    if (useTag) { first = false; tagIdx = out.length; }
    c.n = c.k === 'gun' ? 1 + (tag ? 1 : 0) : rarityOf(rr, useTag ? tag : '', e.seg, relicOn(s, 'hoard') ? RELICS.hoard.v : 1);   // 총 카드는 ★ +1(정예·대왕 뒤 +2) — 강화가 없다. 정예·대왕 뒤 첫 카드의 첫 장(총이 아닌)만 희귀 이상(tagRare)
    const id = c.k === 'unit' ? c.u : c.k === 'fx' ? c.a : '';
    if (id && combosBy(s, id).length) c.syn = true;
    out.push(c);
  }
  // 풍요 구간(39.6 ⑤ — 41절): 그 구간 보스 뒤 첫 카드에서 강화가 있는 장 하나는 희귀 이상(굴림은 그대로)
  if (firstOffer && e.mood === 'rich' && MOOD.rich.rare) { const c = out.find((o) => (o.k === 'unit' || o.k === 'fx' || o.k === 'gunlv') && (o.n | 0) < 2); if (c) { c.n = 2; c.rich = 1; } }
  // 전설 보급(27절): 강화가 있는 장(특수병·탄 효과·총 Lv) 하나를 전설로 — 굴림은 그대로(지문이 밀리지 않게), 고르면 보장이 줄어든다(pickCardB)
  if (e.sup && e.sup.legend > 0) { const c = out.find((o) => (o.k === 'unit' || o.k === 'fx' || o.k === 'gunlv') && (o.n | 0) < 3); if (c) { c.n = 3; c.sup = 1; } }
  // 위험한 계약: 이 보스 뒤 첫 카드에만, 마지막 장 자리에
  const curse = rand(g) < BUILD.curse.p;
  if (curse && B.pi === 0 && !B.curse && e.bosses >= BUILD.curse.from && out.length >= 2 && out[out.length - 1].k !== 'spec') out[out.length - 1] = { k: 'curse' };
  return out;
}

/** 횟수를 하나 쓰고 카드를 다시 뽑는다. */
export function modeRerollCards(s,{bldOf,makeOffer}) {
  const B = bldOf(s);
  if (!B || !s.endless.offer || B.rr <= 0) return false;
  if (s.endless.offer[0] && s.endless.offer[0].pend) return false;   // 총 바꾸기 고르기는 다시 뽑지 않는다
  B.rr--; B.rrn++;
  const of = makeOffer(s);
  if (!of.length) { B.rr++; B.rrn--; return false; }
  s.endless.offer = of;
  return true;
}

/** 고른 카드의 효과를 적용하고 다음 카드나 다음 구간으로 넘긴다. */
export function modePickCardB(s,i,opt,{clamp,cardInfo,tierMax,addSpecial,enhAdd,manualPick,spLv,spLvMax,fxFull,fxDropOf,fxReplace,fxCan,fxAdd,relicCan,relicAdd,lvNext,pickName,emit,makeOffer,startSegmentB,BUILD}) {
  const e = s.endless, B = e.bld, q = s.squad;
  const c = e.offer[clamp(Math.floor(Number(i) || 0), 0, e.offer.length - 1)];
  if (!allowGrowthOfferCard(s,c.k)) return false;
  if (e.sup && e.sup.legend > 0 && e.offer.some((o) => o.sup)) e.sup.legend--;   // 전설 보급은 그 카드를 띄운 묶음에서 쓴 것으로
  s.ev.length = 0;
  e.offer = null;
  const info = cardInfo(s, c);
  const n = Math.max(1, c.n | 0);
  let again = false;
  if (c.k === 'gun') q.tier = Math.min(tierMax(s), q.tier + n);   // 총 ★ +n(상한까지)
  else if (c.k === 'unit') {
    addSpecial(s, c.u, 'card', q.x, q.z);
    if (!e.growthV3) { enhAdd(B, c.u, n); manualPick(s, B, c.u, () => { if ((spLv(q, c.u) || 0) < spLvMax(s)) addSpecial(s, c.u, 'card', q.x, q.z); }); }
  }   // 레벨 +1, 희귀·전설이면 강화(등급은 레벨 수가 아니라 강화)
  else if (c.k === 'fx') { if (fxFull(s, c.a)) { const d = fxDropOf(s, opt && opt.drop); if (d) fxReplace(s, d, c.a); }   // 44절: 칸이 찼으면 opt.drop(없으면 가장 낮은 레벨)과 바꾼다
    if (fxCan(s, c.a)) fxAdd(s, c.a, 'card', q.x, q.z); enhAdd(B, c.a, n); manualPick(s, B, c.a, () => { if (fxCan(s, c.a)) fxAdd(s, c.a, 'card', q.x, q.z); }); }
  else if (c.k === 'curse') { B.curse = BUILD.curse.mul; B.more += BUILD.curse.more; }
  else if (c.k === 'relic') { if (relicCan(e, c.r)) relicAdd(s, c.r); B.rel = 0; B.pre = (B.pre | 0) + 1; again = true; }
  else if (c.k === 'gunlv') { if (!B.gl) B.gl = {}; B.gl[c.g] = info.to; enhAdd(B, c.g, n); manualPick(s, B, c.g, () => { B.gl[c.g] = lvNext(B.gl[c.g]); }); }   // 총 Lv +1, 희귀·전설이면 총 강화
  e.picks.push(pickName(c));
  emit(s, { t: 'card', ...info, x: q.x, z: q.z });
  if (!again && B.more > 0) { B.more--; again = true; }
  if (again) {
    B.pi++; B.rrn = 0;
    const of = makeOffer(s);
    if (of.length) { e.offer = of; emit(s, { t: 'offer', n: of.length, seg: e.seg, more: true }); return true; }
  }
  startSegmentB(s);
  return true;
}

/** 보스 뒤 정비: 보급을 받고 넘치는 병력을 코인으로 바꾼다. */
export function modeTrimB(s,{trimT,segSupply,gain,BUILD,segCoins,emit,segInfo,stay=0}) {
  const e = s.endless, q = s.squad;
  if (!e || !e.bld || e.trimAt === e.bosses) return;
  e.trimAt = e.bosses;
  const T = trimT(e.seg), n0 = q.n, add = segSupply(e.seg);
  gain(s, add, q.x, q.z, 'supply');
  const n = q.n;
  let keep = n, coin = 0, extra = 0;
  if (n > T) {
    const base = Math.max(1, Math.round(T + BUILD.trim.keep * (n - T)));
    keep = stay > 0 ? Math.max(base, Math.round(T + (BUILD.trim.keep + stay) * (n - T))) : base;   // 딸깍 지원: 정착할 병사 일부가 더 남는다. 다음 구간 위협 · 적 공격은 T까지만 보므로 그대로
    extra = keep - base;
    coin = Math.max(0, Math.round(segCoins(e.seg) * Math.log2(n / T)));
    q.n = keep;
    e.bank += coin;
    s.stats.trimN = (s.stats.trimN || 0) + (n - keep);
    s.stats.trimC = (s.stats.trimC || 0) + coin;
  }
  e.trim = { T, n0, add: n - n0, n, keep, cut: n - keep, coin, ...(extra > 0 ? { stay: extra } : {}) };
  emit(s, { t: 'rest', seg: e.seg, tag: segInfo(e.seg).tag, ...e.trim, x: q.x, z: q.z });
}

/** 카드 고르기를 마치고 다음 구간을 시작한다. */
export function modeStartSegmentB(s,{segSupply,nextSegment,gain,emit,crateSync,relicSeg}) {
  const e = s.endless, B = e.bld, q = s.squad;
  const old = e.trim && e.trim.add == null ? segSupply(e.seg) : 0;   // 93절 전에 저장한 이어하기(정리만 하고 카드에서 멈춘 판): 예전처럼 여기서 보급
  nextSegment(s);
  B.curse = 0; B.more = 0; B.pi = 0; B.rrn = 0; B.rel = 0; B.pre = 0;
  if (old) gain(s, old, q.x, q.z, 'supply');
  emit(s, { t: 'segGo', n: q.n, x: q.x, z: q.z });   // 다음 구간이 달리기 시작한다(화면: 고른 카드 · 다음 구간 한 줄 — 보급은 정비 'rest'에서 이미)
  e.n0 = q.n;   // 34절 의무병 전설 '응급 수혈'의 기준(이 구간을 시작한 병력)
  crateSync(s);   // 69.2: 상자는 열 때의 상태로(구간 시작의 탄 효과 상자 바꾸기 대신)
  if (e.relics) relicSeg(s);
}

/** 다음 구간의 길 · 적 · 상자를 만들어 이어 붙인다. */
export function modeNextSegment(s,{trimThreat,buildSegment,segOpt,bldThreat,bldFe,relicOn,RELICS,mutLv,MUTATIONS,ENDLESS,mutSeg,emit}) {
  const q = s.squad;
  const e = s.endless;
  const nThr = trimThreat(s);   // 71절: 방금 끝난 구간의 T로 막는다(e.seg를 올리기 전)
  e.seg++;
  // 개편 판: 위협 배수 = 계약(curse) × 빌드가 쌓이는 만큼 더 가파른 곡선(BUILD.thr — from구간 뒤로 구간마다 ×step)
  const seg = buildSegment(e.seed, e.seg, e.bld ? nThr : q.n, q.tier, 0, e.bld ? { ...(segOpt(e) || {}), mul: (e.bld.curse > 1 ? e.bld.curse : 1) * bldThreat(e.seg, s.fireLv), fe: bldFe(e.seg, s.fireLv), bk: true, terrain: true, ...(s.learn ? { learn: s.learn } : {}), ...(relicOn(s, 'lucky') ? { luckP: RELICS.lucky.p } : {}), swarm: mutLv(s, 'swarm') ? MUTATIONS.swarm.n[mutLv(s, 'swarm') - 1] : 1, swarmHp: mutLv(s, 'swarm') ? MUTATIONS.swarm.hp[mutLv(s, 'swarm') - 1] : 1 } : segOpt(e));
  if (seg.mood) e.mood = seg.mood; else delete e.mood;   // 구간 성격(39.6)
  const dz = q.z + ENDLESS.lead;
  const off = s.nextId;
  for (const r of seg.rows) { r.id += off; r.z += dz; }
  for (const f of seg.foes) { f.id += off; f.z += dz; if (f.row) f.row += off; }   // 게이트 도둑(46.6)은 노리는 줄 id도
  for (const pr of seg.props) { pr.id += off; if (pr.lg) pr.lg += off; pr.z += dz; }
  for (const w of seg.saws) { w.id += off; w.z += dz; }
  for (const m of seg.marks) m.z += dz;
  if (seg.divs && seg.divs.length) { for (const d of seg.divs) { d.id += off; if (d.wall) d.wall += off; d.z0 += dz; d.z1 += dz; } s.divs = seg.divs; } else delete s.divs;
  if (seg.pads && seg.pads.length) { for (const o of seg.pads) { o.id += off; o.z += dz; } s.pads = seg.pads; } else delete s.pads;   // 가속 발판(46.1)
  if (seg.zones && seg.zones.length) { for (const o of seg.zones) { o.id += off; o.z0 += dz; o.z1 += dz; } s.zones = seg.zones; } else delete s.zones;   // 특별 구간(46.3)
  if (seg.lanes && seg.lanes.length) { for (const l of seg.lanes) { l.id += off; l.z0 += dz; l.z1 += dz; for (const o of l.open) { o[1] += dz; o[2] += dz; } } s.lanes = seg.lanes; } else delete s.lanes;   // 칸막이 구간(22절)
  s.nextId = off + seg.nextId + 1;
  s.rows = seg.rows; s.foes = seg.foes; s.props = seg.props; s.saws = seg.saws; s.marks = seg.marks;
  s.spits = []; s.rockets = [];
  delete s.pools;
  delete s.flames;   // 불 지대(화염병)도 지나간 것과 함께
  delete s.rocks;
  if (seg.fires) for (const o of seg.fires) (s.flames || (s.flames = [])).push({ id: s.nextId++, x: o.x, z: o.z + dz, w: o.w, len: o.len, d: 0, t: 1e9, T: 1e9, lv: 0, src: 'road', road: 1 });   // 78절 길의 불
  if (seg.rocks) s.rocks = seg.rocks.map((o, i) => ({ id: i, x: o.x, z: o.z + dz, st: 0, t: 0 }));   // 78절 낙석
  delete s.mines; delete s.winds;
  if (seg.mines) s.mines = seg.mines.map((o, i) => ({ id: i, x: o.x, z: o.z + dz, alive: true }));   // 81절 지뢰 줄
  if (seg.winds) s.winds = seg.winds.map((o) => ({ z: o.z + dz, len: o.len, v: o.v }));   // 81절 옆바람 판
  s.L = seg.L; s.params = seg.params; s.speed = seg.speed;
  s.arenaZ = seg.arenaZ + dz; s.stopZ = s.arenaZ + 6;
  if (e.mut) mutSeg(s);   // 79절: 길의 불 · 낙석 · 경기장 자리를 깐 뒤(불길 · 톱날 길이 그 위에 더한다)
  s.bossHp = seg.bossHp; s.bossRef = seg.arrive; s.refFire = e.bld ? seg.fireE : ENDLESS.fire; s.refMul = seg.refMul;
  s.boss = null;
  s.phase = 'run';
  e.z0 = q.z;
  e.wait = 0;
  const h = s.hero;
  emit(s, { t: 'segStart', seg: e.seg, L: s.L });
}

/** 무한모드 상자를 열어 나온 보상을 부대에 준다. */
export function modeApplyEndlessCratePolicy(s,reward,id,{crateNow,gain,addSpecial,tierMax,fxAdd,upgradeBuildGun,relicOn,clamp,RELICS,LANES,emit}) {
  s.ev=[];
  const p={id,lg:reward.group,treasure:reward.treasure,reward};
  const q=s.squad,e=s.endless;
  const target=(value)=>['gun','fx','gunlv'].includes(value.type)||value.cr?crateNow(s,{...p,reward:value}):value;
  const grant=n=>gain(s,n,q.x,q.z,'crate');
  const give=r=>{
    if(r.type==='unit'){
      addSpecial(s,r.k,'cage',q.x,q.z,r.mul);
    }else if(r.type==='gun'){
      q.tier=Math.min(tierMax(s),q.tier+1);
    }else if(r.type==='fx'){
      fxAdd(s,r.a,'crate',q.x,q.z);
    }else if(r.type==='gunlv'){
      upgradeBuildGun(s);
    }else if(r.type==='men'){
      grant(r.v);
    }else if(r.type==='coin'){
      s.stats.coins+=r.v;
    }else if(r.type==='lucky'){
      const lucky=relicOn(s,'lucky'),raw=clamp(r.size|0,0,3),size=Math.min(3,raw+(lucky?1:0));
      s.stats.luck[raw]++;
      if(lucky&&raw===3)grant(Math.max(1,Math.round(q.n*RELICS.lucky.big)));
      if(size===0)q.n=Math.max(0,q.n-Math.max(1,Math.round(q.n*LANES.trap)));
      else if(size===1){s.stats.coins+=10+3*e.seg;grant(Math.max(1,Math.round(q.n*.1)));}
      else if(size===2)grant(Math.max(1,Math.round(q.n*.3)));
      else{give(target({type:'gun'}));grant(Math.max(1,Math.round(q.n*(p.lg?LANES.big:.4))));}
      emit(s,{t:'crate',type:'lucky',size,tier:q.tier,x:q.x,z:q.z});
      return;
    }
    emit(s,{t:r.type==='unit'?'cageOpen':'crate',type:r.type,k:r.k,a:r.a,v:r.v,tier:q.tier,x:q.x,z:q.z});
  };
  give(target(reward));
  return s;
}

/** 무한모드 보스를 잡은 뒤 코인 · 기록 · 카드 · 다음 구간을 처리한다. */
export function modeFinishEndlessBoss(s,b,first,{ENDLESS,segAcc,fx2Val,gain,FX_NEW,emit,relicOn,RELICS,mutRoll,BUILD,rerollBase,segCoins,trimB,spBack,makeOffer,startSegmentB,nextSegment,fxCrates,relicSeg,DT}) {
  const q=s.squad, p=s.params;
      const e = s.endless;
      if (first) {
        e.wait = ENDLESS.wait;
        e.bosses++;
        { const c = segAcc(s); (s.stats.segs || (s.stats.segs = [])).push([e.seg, c.nb, Math.round(b.t * 10) / 10, Math.round(c.lost), Math.round(c.gate)]); s.stats.cur = null; }   // 플레이 기록 v2: 구간마다 [구간, 보스 앞 병력, 보스전 초, 잃은 병력, 게이트 득실]
        if (e.bld && e.fx && e.fx.cure && fx2Val('cure', e.fx.cure).mass && e.cureSeg === e.seg && e.cureN > 0) { const n = Math.round(e.cureN * FX_NEW.cure.boss); if (n > 0) { gain(s, n, b.x, b.z, 'cure'); emit(s, { t: 'cure', n, x: b.x, z: b.z, boss: true }); } }   // 집단 치료(치료 Lv5): 보스를 잡으면 그 구간 치료의 50% 더
        if (e.bld) { const B = e.bld; B.pi = 0; B.rrn = 0; B.more = 0; B.rel = 1; B.pre = 0; if (p.tag === 'super') { B.rr += 1 + (relicOn(s, 'dice') ? RELICS.dice.king : 0); mutRoll(s); } if (e.bosses % BUILD.rerollReset === 0) B.rr = rerollBase(s); }   // 56절: 다시 뽑기는 rerollReset구간마다 새로 채운다(남은 것은 사라진다)
        const coins = segCoins(e.seg);
        e.bank += coins;
        s.stats.bossT += b.t;
        // The live BR owns removal on beginSegment; this candidate contains only G02 policy.
        emit(s, { t: 'bossDead', x: b.x, z: b.z });
        // 74절: 보스전 결과 — 완벽(보스전 동안 한 명도 안 잃음: 그 보스 코인 × BUILD.perfect 더) · 아슬아슬(들어선 병력의 BUILD.close 아래로 줄고도 잡았다 — 붙음 touch는 기록에만)
        let clear = null;
        if (e.bld && e.al0 != null) {
          const lost = Math.max(0, Math.round(s.stats.lost - e.al0)), perfect = lost === 0;
          const close = !perfect && q.n < BUILD.close * (e.an0 || 1);
          const bonus = perfect ? Math.round(coins * BUILD.perfect) : 0;
          e.bank += bonus;
          if (perfect) e.perfect = (e.perfect | 0) + 1;
          if (close) e.close = (e.close | 0) + 1;
          clear = { t: 'bossClear', seg: e.seg, tag: p.tag, secs: Math.round(b.t * 10) / 10, lost, n0: e.an0 | 0, n1: Math.round(q.n), touch: !!b.touch, perfect, close, bonus };
          delete e.al0; delete e.an0;
        }
        emit(s, { t: 'segClear', seg: e.seg, coins, tag: p.tag, ...(clear ? { bonus: clear.bonus } : {}) });
        if (clear) emit(s, clear);
      } else {
        e.wait -= DT;
        if (e.wait <= 0) {
          // 3택 1을 연 판: 카드를 띄우고 고를 때까지 멈춘다(다음 구간은 pickCard가 잇는다)
          if (e.bld) { trimB(s); spBack(s); }   // 93절 정비: 보급 + 정리(카드보다 먼저 — 카드 화면이 정비 결과를 보여 준다)
          if (e.unl >= 1) {
            const offer = makeOffer(s);
            if (offer.length) { e.offer = offer; emit(s, offer[0].k === 'relic' ? { t: 'offer', n: offer.length, seg: e.seg, relic: true } : { t: 'offer', n: offer.length, seg: e.seg }); return; }   // relic: 유물 카드(대왕 보스 뒤)
          }
          if (e.bld) { startSegmentB(s); return; }
          nextSegment(s);
          if (e.fx) fxCrates(s);
          if (e.relics) relicSeg(s);
        }
      }
}

function localId(id,prefix){
  if(typeof id!=='string'||!id.startsWith(prefix)||id.length===prefix.length)throw new TypeError('Invalid M02 ID');
  return id.slice(prefix.length);
}
export function endlessOptionsFromRoster(snapshot,admission={}){
  if(snapshot?.mode!=='endless'||!Array.isArray(snapshot.supports)||!Array.isArray(snapshot.ammoAvailable))throw new TypeError('Invalid endless roster projection');
  const h=snapshot.hero, final=snapshot.final??{};
  // Admission chooses actual supply-adjusted starting count, all in-run ammo offer rights,
  // learning/unlock flags and owned relics; the M02 snapshot supplies only permanent roster facts.
  const {start=snapshot.start,ammoOpen=AMMO_IDS2,...rights}=admission;
  const allowed=id=>!ammoUnlockRegion(id)||snapshot.ammoAvailable.includes('roster-ammo:'+id);
  const selected=snapshot.ammo?localId(snapshot.ammo,'roster-ammo:'):'';
  return {...rights,start,fire:snapshot.fire,hero:h?{id:localId(h.id,'mate:'),lv:h.level,...(h.star?{star:h.star}:{})}:null,
    pets:snapshot.supports.map(p=>({id:localId(p.id,'mate:'),lv:p.level})),
    ammo:allowed(selected)?selected:'',
    ammoStar:snapshot.ammoAvailable.map(id=>localId(id,'roster-ammo:')),ammoOpen:ammoOpen.filter(allowed),
    gun:snapshot.gun?localId(snapshot.gun,'roster-gun:'):'rifle',fin:{fire:final.fire??0,def:final.def??0},
    sdef:final.startDefenseLevel??0,res:Object.fromEntries(Object.entries(snapshot.resonance??{}).map(([id,n])=>[localId(id,'mate:'),n])),build:2};
}
