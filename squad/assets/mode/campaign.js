// G01 owns calibrated selection and launch policy; no battle or permanent writes.
import {LEARN,LEARN_IDS,learnAtLevel} from '../roster.js';
import {growthV3Stage} from '../c1.js';
/** 보정표에 맞춰 캠페인 레벨을 만들고 한 번 만든 것은 기억하는 준비기를 만든다. */
export function createCampaignGenerator({buildLevel,getCal,getCycles,sim:SIM}) {
  const cache = new Map();

  const CAL_FIELDS = ['attempt', 'bare', 'bossHp', 'arrive', 'arriveStrong', 'arriveWeak', 'par', 'calTier', 'helpStart', 'Hstar', 'qa'];

  function prepareLevel(L, cycle = 1) {
    const key = Math.max(1, Math.floor(L));
    const c = Math.max(1, Math.floor(cycle) || 1);
    if (c > 1) return prepareCycle(key, c);
    if (cache.has(key)) return cache.get(key);
    const CALT=getCal();
    const pre = CALT && CALT.sim === SIM && CALT.levels && CALT.levels[key];
    if (pre) {
      const lv = buildLevel(key, pre.attempt, !!pre.bare);
      for (const f of CAL_FIELDS) lv[f] = pre[f];
      cache.set(key, lv);
      return lv;
    }
    // 표 밖 레벨(게임이 처음 열 때): 배치를 RUNTIME_TRIES번까지만 다시 만든다(휴대폰에서 레벨 시작이 늦지 않게)
    throw new RangeError("missing campaign level row: "+key);
  }

  /* 회차 c(2부터)의 레벨: 회차 표(cyctable.js — 2 · 3 · 4회차)대로. 4회차부터는 회차마다 같은 레벨이라(기대 강화가 최종 상한 30단계 · Lv9에서 멈추고,
     배치 · 대왕 패턴 순서도 3회차의 것 — buildLevel0 · cycBoss) 4회차 표를 쓴다(CYC_TOP). 72절 전에는 4회차부터 레벨을 처음 열 때 그 자리에서
     보정했는데, 72절의 회차 배치는 그 빠른 길(배치 검사의 보스 올리기 없음)에서 서 있기 검사를 자주 못 넘어 배치를 거듭 보정했다(휴대폰에서 몇 초).
     표가 없으면(SIM이 다르면) 예전처럼 그 자리에서 보정한다 — 배치는 cycKeep(4회차부터는 3회차 표의 배치)를 먼저 본다 */
  const CYC_TOP = 4;

  function prepareCycle(key, c) {
    const ck = `${c}:${key}`;
    if (cache.has(ck)) return cache.get(ck);
    const CYCT=getCycles();
    const T = CYCT && CYCT.sim === SIM && CYCT.cycles && CYCT.cycles[Math.min(c, CYC_TOP)];
    const pre = T && T.levels && T.levels[key];
    let lv;
    if (pre) {
      lv = buildLevel(key, pre.attempt, !!pre.bare, c);
      for (const f of CAL_FIELDS) lv[f] = pre[f];
    } else throw new RangeError("missing campaign cycle row: "+c+":"+key);
    cache.set(ck, lv);
    return lv;
  }

  return prepareLevel;
}

/** 2회차부터 이 레벨에서 이미 배운 것과 새로 가르칠 것. */
export function campaignLearning(L,cycle,{first,kMin}) {
  const c = Math.max(1, Math.floor(cycle) || 1);
  if (c < 2) return null;
  const l = Math.max(1, Math.floor(L));
  let k = kMin;
  for (const id in first) if (LEARN[id].L <= l) k = Math.max(k, first[id]);
  if (c > 2) return { k, known: null, teach: null };
  const known = {};
  for (const id of LEARN_IDS) if (LEARN[id].L <= l) known[id] = true;
  const t = learnAtLevel(l);
  return { k, known, teach: t && !LEARN[t].boss ? t : null };
}


// CD-BAL product scope (2026-12-22): a NEW main-story sortie of chapter 1 or 2 launches with combat growth V3 (c1.js growthV3Stage,
// the same table the runtime validates). Restored checkpoints keep their own config; learning/patrol, attract and raid stay legacy.
export const campaignGrowthV3=({cycle=1,kind,L})=>(kind??(cycle===1?'campaign':''))==='campaign'&&growthV3Stage(L,cycle);
/** 출격 편성을 캠페인 전투 시작값으로 바꾼다. */
export function campaignLaunchOptions(opt,{cycle=1,kind,L}={}) {
  return {kind:kind??(cycle===1?'campaign':cycle===2?'learning':'patrol'),growthV3:campaignGrowthV3({cycle,kind,L}),
    start:opt.start,fire:opt.fire,weapon:opt.gun??'rifle',
    hero:opt.hero?{...opt.hero,lv:Math.min(10,opt.hero.lv),charge:(opt.hero.star?0.5:0.35)*100}:null,
    // Click support is a G02 segment policy, not an E06 combat source.
    coinSupports:opt.pets??[],
    supports:(opt.pets??[]).filter(x=>x.id!=='click').map(x=>({...x,lv:Math.min(10,x.lv)})),
    ammo:opt.ammo?[{id:opt.ammo==='cure'?'execute':opt.ammo}]:[]};
}
function localId(id,prefix) {
  if(typeof id!=='string'||!id.startsWith(prefix)||id.length===prefix.length)throw new TypeError('Invalid M02 ID');
  return id.slice(prefix.length);
}
// A01 port: M02 owns permanent growth, E06 owns combat scaling.
export function campaignOptionsFromRoster(snapshot,{support=0}={}) {
  if(snapshot?.mode!=='campaign'||!Array.isArray(snapshot.supports)||!Number.isSafeInteger(support)||support<0)throw new TypeError('Invalid campaign roster projection');
  const h=snapshot.hero;
  return {start:snapshot.start+support,fire:snapshot.fire,
    hero:h?{id:localId(h.id,'mate:'),lv:h.level,...(h.star?{star:h.star}:{})}:null,
    pets:snapshot.supports.map(p=>({id:localId(p.id,'mate:'),lv:p.level})),ammo:snapshot.ammo?localId(snapshot.ammo,'roster-ammo:'):''};
}
