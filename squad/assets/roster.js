import {AMMO_NUM,RECOVERY_TUNING as RT} from './catalog/combat-tuning.js';
import { worldOf, ammoUnlockRegion } from './c1.js';
import { MATES_DATA, progressOnlyJoin } from './catalog/roster-legacy-data.js';
/* 영웅·특수병과 명단 — 이름·소개·수치를 한곳에 둔다(시뮬레이션·화면·테스트가 함께 읽는다). DOM 없음. */

/* 특수병과: 판 안에서만 얻는다(철창 구출, 금색 게이트). 분대에 최대 3명, 병과마다 1명.
   SIM 9: 이미 있는 병과를 또 구하면 그 특수병의 레벨이 오른다(Lv1 → Lv2 → Lv3, Lv3에서 또 구하면 병사로).
   lv: 레벨별 수치 [Lv1, Lv2, Lv3] — 시뮬레이션(core.js의 SP·unitVal)과 소개 글이 함께 읽는다.
   무한모드에는 레벨 상한이 없다(core.spLvMax) — Lv4부터는 over의 규칙으로 Lv3 값에서 이어 간다(unitVal):
     ['mul', k, 바닥]  레벨마다 × k(간격 — 바닥 아래로는 안 내려간다)
     ['add', d, 끝]    레벨마다 + d(끝이 있으면 거기까지)
     ['to', 끝, k]     끝까지 남은 거리가 레벨마다 × k(끝에 닿지는 않는다)
   캠페인은 Lv3까지라 over를 읽지 않는다 */
export const SP_LV_MAX = 3;
export const UNITS = {
  medic: {
    name: '의무병', unlock: 10, color: '#FF8FB8',
    line: '다친 병사를 일으켜 세워요',
    desc: '좀비·벽·독침·톱날·보스에게 잃은 병사의 60%가 몇 초 만에 다시 일어나요(분대 숫자 옆 초록 +N이 돌아올 병사)',
    tip: '의무병 합류! 잃은 병사 일부가 다시 일어나요',
    role: '좀비·벽·독침·톱날·보스에게 잃은 병사를 몇 초 만에 되살려요(숫자 옆 초록 +N)',
    lv: { share: [0.6, 0.7, 0.8] },
    over: { share: ['to', 0.95, 0.7] },
    up: (lv) => `잃은 병사의 ${pc(unitVal('medic', 'share', lv))}%를 되살려요`,
  },
  sniper: {
    name: '저격수', unlock: 25, color: '#4FD1C5',
    line: '서 있는 칸과 상관없이 멀리 있는 강적부터',
    desc: '1.2초마다 독침 좀비·거구를 먼저 저격해요. 보스전에서는 보스를 쏴요',
    tip: '저격수 합류! 독침 좀비와 거구를 먼저 노려요',
    role: '독침 좀비·거구를 먼저 저격해요. 보스전에서는 보스를 쏴요',
    lv: { every: [1.2, 0.9, 0.7], dmg: [0.35, 0.42, 0.5] },
    over: { every: ['mul', 0.88, 0.25], dmg: ['add', 0.08] },
    up: (lv) => `${unitVal('sniper', 'every', lv)}초마다 저격(위력 ${pc(unitVal('sniper', 'dmg', lv))}%)`,
  },
  rocket: {
    name: '로켓병', unlock: 31, color: '#FFB347',
    line: '뭉친 좀비에 펑!',
    desc: '2.4초마다 가장 큰 무리나 앞을 막은 벽에 범위 로켓을 쏴요',
    tip: '로켓병 합류! 몰려온 좀비 떼를 한 번에 날려요',
    role: '가장 큰 무리나 앞을 막은 벽에 범위 로켓을 쏴요',
    lv: { every: [2.4, 2, 1.7], r: [2.2, 2.6, 3] },
    over: { every: ['mul', 0.88, 0.5], r: ['add', 0.3, 5] },
    up: (lv) => `${unitVal('rocket', 'every', lv)}초마다 로켓(폭발 반경 ${unitVal('rocket', 'r', lv)}m)`,
  },
  /* 화염병(단계 해금 4단계 — 2회차 엔딩으로 열린다): 무한모드에서 화염병 줄을 연 판에만(특수병 카드·철창·금색 칸). unlock(캠페인 소개 레벨)이 없다 —
     캠페인의 철창·금색 칸 병과는 '열린 병과 중 무작위'라 병과가 늘면 캠페인 배치가 바뀐다. endless: 무한모드 전용 표시(화면이 캠페인 목록에서 뺄 때 본다).
     lv: 놓는 간격 every(초) · 지대 폭 w × 길이 len(m) · 유지 T(초) · 초당 피해 dmg(× 지금 분대 화력 D) [초안].
     horn: 짝 영웅 뭉치의 돌격 나팔 동안 지대 폭 +이만큼(화염병 레벨만큼 SYNERGY ×1·×1.25·×1.5 — 나비·보리의 짝 효과와 같은 규칙) */
  flame: {
    name: '화염병', color: '#FF5E3A', endless: true,
    line: '좀비 떼가 지나갈 길에 불바다!',
    get desc() { return `${unitVal('flame', 'every', 1)}초마다 8~20m 앞, 좀비가 가장 많이 지나갈 자리에 불 지대를 깔아요. 보스전에서는 보스 발밑에`; },
    tip: '화염병 합류! 좀비 떼가 지나갈 자리에 불을 깔아요',
    role: '좀비가 가장 많이 지나갈 자리에 불 지대를 깔아요. 보스전에서는 보스 발밑에',
    lv: { every: [2, 1.7, 1.4], w: [2, 2, 2.6], len: [4, 4, 4], T: [2, 2.5, 3], dmg: [0.25, 0.3, 0.35] },
    over: { every: ['mul', 0.88, 0.5], w: ['add', 0.3, 5], T: ['add', 0.5, 6], dmg: ['add', 0.05] },
    horn: 0.5,
    up: (lv) => `${unitVal('flame', 'every', lv)}초마다 불 지대(폭 ${unitVal('flame', 'w', lv)}m, ${unitVal('flame', 'T', lv)}초 동안 초당 위력 ${pc(unitVal('flame', 'dmg', lv))}%)`,
    pair: (lv) => `뭉치의 돌격 나팔 동안 불 지대 폭 +${pc(UNITS.flame.horn * synergyOf(lv))}%`,
  },
};
export const UNIT_IDS = Object.keys(UNITS);
/* 특수병 수치 lv[k]의 그 레벨 값. Lv1..SP_LV_MAX는 표 그대로, 그 위(무한모드)는 over의 규칙으로 Lv3 값에서 이어 간다(소수 셋째 자리까지) */
const r3 = (x) => Math.round(x * 1000) / 1000;
export function unitVal(k, key, lv) {
  const t = UNITS[k].lv[key];
  const l = Math.max(1, Math.floor(lv) || 1);
  if (l <= SP_LV_MAX) return t[l - 1];
  const base = t[SP_LV_MAX - 1], n = l - SP_LV_MAX, o = UNITS[k].over && UNITS[k].over[key];
  if (!o) return base;
  if (o[0] === 'mul') return Math.round(Math.max(o[2] ?? 0, base * Math.pow(o[1], n)) * 100) / 100;
  if (o[0] === 'add') return r3(Math.min(o[2] ?? Infinity, base + o[1] * n));
  return r3(o[1] - (o[1] - base) * Math.pow(o[2], n));
}
/* 영웅 짝 특수병(나비 ↔ 저격수, 보리 ↔ 의무병)의 레벨에 따른 짝 효과 배수 [Lv1, Lv2, Lv3] — 나비의 저격수 위력 보너스, 보리의 응급처치·괜찮아 주사 */
export const SYNERGY = [1, 1.25, 1.5];
/* Lv4부터(무한모드)는 레벨마다 +0.25, SYNERGY_MAX까지 */
export const SYNERGY_MAX = 3;
export const synergyOf = (lv) => { const l = Math.max(1, Math.floor(lv) || 1); return l <= SP_LV_MAX ? SYNERGY[l - 1] : Math.min(SYNERGY_MAX, SYNERGY[SP_LV_MAX - 1] + 0.25 * (l - SP_LV_MAX)); };

/* 영웅: 한 판에 한 명 출격. 합류는 진행 조건으로 무료, 레벨(1~5)은 코인으로 올린다.
   스킬은 게이지가 차면 버튼(또는 자동)으로 쓴다. 수치는 Lv1→Lv5 선형 — num의 [Lv1, Lv5]를 시뮬레이션(core.js)과 소개 글이 함께 읽는다.
   세 영웅은 같은 레벨이면 집중한 사람(sloppy0.1)의 승률이 ±5%p 안이 되게 맞췄다(tools/bench.mjs --hero). */
// CD-HR2 설명 정비(2026-12-21): 기본 skill·passive 문구는 카탈로그(battle-allies.js)의 실행값을 읽는다.
// 개편 판 skillB·passiveB와 수치 필드(num·cd·dur)는 그대로 둔다.
import { battle as ALLY_BATTLE, l2 as ALLY_L2 } from './catalog/battle-allies.js';
const kitData = id => [...ALLY_BATTLE, ...ALLY_L2].find(d => d.id === id).data;
const kitLv = lv => Math.min(10, Math.max(1, Math.round(Number(lv) || 1)));
const kitMod = (key, kind, lv, pick = () => true) => kitData('bmod:ally-' + key).effects.find(x => x.kind === kind && pick(x)).value[kitLv(lv) - 1];
const kitHero = id => kitData('bhero:' + id);
const kitAbility = key => kitData('l2ability:ally-' + key);
const kitEffect = key => kitData('l2effect:ally-' + key);
const knockbackP = lv => kitData(kitData('bmod:ally-eutteum-knockback').effects[0].ids[kitLv(lv) - 1]).chance;
const pctOf = v => Math.round(v * 100);
const grantPct = (id, lv) => (kitHero(id).actions[0].fractionByLevel[kitLv(lv) - 1] * 100).toFixed(1);

export const HEROES = {
  mungchi: {
    name: '뭉치 대장', role: '운영', color: '#FF9F43', match: 'flame',   // 짝 특수병 화염병(무한모드 4단계 판에만 — 캠페인에는 화염병이 없다): 합류·레벨 업에 게이지, 돌격 나팔 동안 불 지대 폭(UNITS.flame.horn)
    look: '별 달린 장교 모자를 비뚤게 쓴 귤빛 단발, 바람에 날리는 노랑 스카프, 몸만 한 확성기',
    line: '목소리는 부대 최강, 용기는… 연습 중!',
    unlock: { type: 'clear', L: 1, text: '레벨 1을 깨면 합류' },
    num: { pump: [1.2, 1.4], dmg: [1.12, 1.25], guard: [0.1, 0.2] },
    passive: { name: '돌격 대형', text: (lv) => `좀비에게 닿아 잃는 병사 −${pctOf(kitMod('mungchi-passive', 'loss.contact', lv))}%` },
    skill: { name: '돌격 나팔', cd: 16, dur: 5, text: (lv) => `5초 동안 총알 피해 ×${kitMod('mungchi-horn', 'attack.mul', lv).toFixed(2)}(게이트 올리기에도 적용). 나팔과 함께 앞 6m 근접 범위의 적을 2m 밀어내고 0.4초 멈춰요` },
    /* 무한모드 개편 판(ENDGAME.md 46.7 — 게이트 대신 돌격): 패시브는 좀비에게 잃는 병사를 줄이고, 스킬은 게이트에 안 들고 불 때 충격파(HORN).
       캠페인·앞 단계 판은 위 그대로(보정표 caltable·cyctable과 지문이 그 규칙으로 잰 값) */
    passiveB: { name: '돌격 대형', text: (lv) => `좀비에게 닿아 잃는 병사 −${pc(hv('mungchi', 'guard', lv))}%` },
    skillB: { name: '돌격 나팔', text: (lv) => `5초 동안 총알 피해 ×${hv('mungchi', 'dmg', lv).toFixed(2)} · 불 때 앞 ${HORN.reach}m 좀비를 ${HORN.push}m 밀어내고 ${HORN.stun}초 멈춰요(자폭 좀비는 그 자리에서 터져요 · 게이트에는 안 들어요)` },
  },
  bori: {
    name: '보리', role: '방어', color: '#FF8FB8', match: 'medic',
    look: '하트 간호모, 흰 리본으로 묶은 솜사탕빛 트윈테일, 몸보다 큰 하트 가방, 볼에 반창고',
    line: '다치면 혼나요! …그래도 다치면 바로 와요.',
    unlock: { type: 'stars', n: 50, text: '모래 고개를 되찾고 별 50개를 모으면 합류' },
    num: { share: [0.08, 0.18], heal: [0.4, 0.55], guard: 0.5, shareB: [0.25, 0.4] },   // shareB: 56절 개편 판 응급 간호(봇 32판 — 0.35~0.55 23.1 · 0.2~0.35 19.2 · 0.1~0.2 22.1, 뭉치 17.0 — 흔들림이 커 가운데로)
    passive: { name: '응급처치', text: (lv) => `잃은 병사가 초당 ${(kitMod('bori-passive', 'heal.periodic', lv) * 100).toFixed(1)}%씩 돌아와요. 의무병 위력 ×${kitMod('bori-passive', 'attack.mul', lv, x => (x.targetIds ?? []).includes('bspecial:medic')).toFixed(2)}` },
    skill: { name: '괜찮아 주사', cd: 20, dur: 2.5, text: (lv) => `2m 안의 아군을 1초마다 치유(회복)해요(최대 4명). 3초 동안 잃는 병사 −${pctOf(kitMod('bori-guard', 'loss.reduce', lv))}%` },
    passiveB: { name: '응급 간호', text: (lv) => `게이트 말고 무엇에 잃었든(톱날 · 벽 · 상자 · 독안개 · 웅덩이도) ${pc(hv('bori', 'shareB', lv))}%가 천천히 돌아와요 — 의무병이 못 살리는 손실까지` },
    skillB: { name: '괜찮아 주사', text: (lv) => `방금 잃은 병사(무엇에 잃었든)의 ${pc(hv('bori', 'heal', lv))}%를 바로 되살리고, ${HEROES.bori.skill.dur}초 동안 잃는 병사를 절반으로 줄여요` },
  },
  nabi: {
    name: '나비', role: '공격', color: '#4FD1C5', match: 'sniper',
    look: '커다란 분홍 나비 리본으로 묶은 긴 민트빛 머리, 졸린 반달눈, 키 두 배의 총',
    line: '하암… 한 발이면 돼. 깨우지 마.',
    unlock: { type: 'clear', L: 25, text: '레벨 25를 깨면 합류' },
    num: { snipe: [0.08, 0.13], every: 1.8, boost: [0.15, 0.3], shot: [0.25, 0.35], shots: 8 },
    passive: { name: '나비 눈', text: (lv) => `${kitAbility('basic-nabi').period.value}초마다 가장 강한 적을 직접 저격해요. 저격수가 있으면 저격수 위력 ×${kitMod('nabi-passive', 'attack.mul', lv).toFixed(2)}` },
    skill: { name: '벌처럼 쏜다', cd: 15, dur: 3, text: () => { const b = kitAbility('hero-nabi').burst; return `${b.interval.value}초 간격으로 가장 강한 적을 ${b.count}발 연속 저격해요`; } },
  },
  /* ---- 고개 길 여섯의 대장 키트(STORY.md 4.2 · PLAN.md 단계 4) — 짝 특수병은 없다(그 몫까지 키트 수치에 넣어 쟀다: tools/herobench.mjs).
     판 규칙은 core.js의 그 id 길에서만 돈다(옛 판 해시 그대로). id는 옛 펫 id 그대로 ---- */
  fox: {
    name: '모루', role: '공격', color: '#E8B86A',
    look: '짧게 친 모래빛 머리에 이마 붕대, 빨간 권투 글러브, 소매를 걷은 앞치마',
    line: '맞는 건 자신 있어요. 빈틈은 더 잘 보고.',
    unlock: { type: 'clear', L: 5, text: '레벨 5를 깨면 합류' },
    num: { near: [1.3, 1.5], reach: 8, push: 3.5, stun: 1.2, boss: 0.8 },
    passive: { name: '원투', text: () => `명중하면 ${pctOf(kitEffect('crit').chance)}% 확률로 같은 피해를 한 번 더 줘요` },
    skill: { name: '카운터', shout: '들어와 봐. 카운터 간다!', cd: 15, dur: 3, text: (lv) => `전방 ${kitAbility('hero-fox').shape.radius.value}m 안의 적을 때려 ${kitEffect('push').op.distance.value}m 밀쳐 내요. ${kitHero('fox').actions[1].duration}초 동안 적과 부딪쳐 잃는 병력이 ${pctOf(kitMod('fox-counter', 'loss.contact', lv))}% 줄어요` },
  },
  penguin: {
    name: '방울', role: '공격', color: '#8FD3FF',
    look: '귀까지 덮는 하늘색 털모자와 헤드셋, 등에 멘 커다란 무전기, 털 달린 파카',
    line: '수신 양호! 좌표만 불러 주세요, 오버!',
    unlock: { type: 'clear', L: 30, text: '레벨 30을 깨면 합류' },
    num: { range: [1.15, 1.3], shell: [0.5, 0.75], shells: 6, r: 2.4, delay: 1 },
    passive: { name: '좌표 수신', text: (lv) => `로켓병의 공격 속도 ×${kitMod('penguin-passive', 'attack.speed', lv).toFixed(2)}` },
    skill: { name: '포격 요청', cd: 16, dur: 1.5, text: () => { const a = kitAbility('hero-penguin'); return `${a.delivery.delay.value}초 뒤 앞 ${a.range.value}m 안 지점 범위에 포격 ${a.delivery.pulses}발(반경 ${a.shape.radius.value}m)`; } },
  },
  cat: {
    name: '쪽지', role: '운영', color: '#B9B4C8',
    look: '단정한 회색 단발에 동그란 안경, 귀에 꽂은 연필, 메모지가 잔뜩 붙은 서류철',
    line: '결재 났습니다. 바로 진행하겠습니다.',
    unlock: { type: 'clear', L: 45, text: '레벨 45를 깨면 합류' },
    num: { paper: [0.2, 0.35] },
    passive: { name: '결재 서류', text: (lv) => `− · ÷ 게이트로 잃는 병사 −${pctOf(kitMod('cat-passive', 'gate.reduce', lv))}%` },
    skill: { name: '일정 당기기', cd: 16, dur: 0.5, text: () => `앞의 게이트 줄 하나의 덧셈 칸(빨간 칸 포함)을 끝까지 올리고, 앞 ${kitHero('cat').actions[1].dist}m 길의 밟기 전 함정을 효과 없이 치워요` },
  },
  sprite: {
    name: '이슬', role: '방어', color: '#FF7A8A',
    look: '하나로 땋아 늘인 짙은 붉은 머리, 어깨에 감은 밧줄, 차 주전자를 매단 감시원 조끼',
    line: '버텨. 내가 당길게.',
    unlock: { type: 'clear', L: 65, text: '레벨 65를 깨면 합류' },
    num: { rope: [0.42, 0.5], pull: [0.5, 0.6] },
    passive: { name: '밧줄', text: (lv) => `길의 것(톱날 · 벽 · 드럼통 · 낙석 · 지뢰 · 불 · 독 웅덩이 · 독침)에 잃는 병사 −${pctOf(kitMod('sprite-passive', 'loss.reduce', lv))}%` },
    skill: { name: '끌어올려', shout: '저기다. 뿌리야, 솟아라!', cd: 16, dur: 2, text: () => { const a = kitAbility('hero-sprite'); return `사거리 ${a.range.value}m, 밀집 지점 반경 ${a.shape.radius.value}m를 한 번 공격해요. 맞은 일반 적은 각각 ${kitEffect('root-snare-captain').duration.value}초 동안 움직이지 못하지만 공격은 할 수 있어요`; } },
  },
  newt: {
    name: '영차', role: '방어', color: '#FF8A3C',
    look: '안전모를 비스듬히 쓴 주황 곱슬머리, 굵은 팔에 감은 수건, 등에 진 커다란 스패너',
    line: '노동요 한 소절이면 다들 일어난다! 허허!',
    unlock: { type: 'clear', L: 80, text: '레벨 80을 깨면 합류' },
    num: { song: [0.5, 0.7], fire: [1.6, 1.9], cut: 0.5 },
    passive: { name: '노동요', text: (lv) => `특수병이 쓰러지거나 떠날 일의 ${pctOf(kitMod('newt-passive', 'death.guard', lv))}%를 버텨요` },
    skill: { name: '영차!', cd: 18, dur: 4, text: (lv) => `${kitHero('newt').actions[0].duration}초 동안 특수병과 영차 본인의 공격력 ×${kitMod('newt-work', 'attack.mul', lv).toFixed(2)}, 공격 속도 ×${kitMod('newt-work', 'attack.speed', lv).toFixed(2)}` },
  },
  puppy: {
    name: '짤랑', role: '운영', color: '#FF9FD0',
    look: '분홍 양갈래 머리에 매표소 모자, 목에 건 동전 지갑, 기념품이 주렁주렁 달린 앞치마',
    line: '흥정은 예술이에요, 단골님~',
    unlock: { type: 'c02-clear', text: '2장 레벨 15를 깨면 합류' },
    num: { deal: [0.2, 0.3], sale: [0.08, 0.12], ahead: 22 },
    passive: { name: '흥정', text: (lv) => `보급 상자에서 얻는 병사 +${pctOf(kitMod('puppy-passive', 'gain.mul', lv) - 1)}%` },
    skill: { name: '떨이 세일', cd: kitHero('puppy').cd, dur: 0.5, text: (lv) => `지금 병력의 ${grantPct('puppy', lv)}%만큼 즉시 합류해요` },
  },
  eutteum: {
    name: '으뜸', role: '제어', color: '#B8A4E6',
    line: '내가 직접 현장에서 검증하겠어.',
    unlock: { type: 'c02-ending', text: '2장 엔딩 확인 뒤 합류' }, num: {},
    passive: { name: '전용 충격탄', text: (lv) => `으뜸의 기본 공격이 일반 적을 밀쳐 내요. 본대 명중 시 충격탄이 더해질 확률은 ${pctOf(knockbackP(lv))}%예요.` },
    skill: { name: '정리의 귀결', cd: kitHero('eutteum').cd, dur: kitHero('eutteum').duration, text: lv => `${kitHero('eutteum').duration}초 동안 본대 공격 속도 ×${kitMod('eutteum-haste', 'attack.speed', lv).toFixed(2)}. 공격 특수병 공격에 충격탄을 더해요.` },
  },
  click: {
    name: '딸깍', role: '증원', color: '#B8C4D6',
    line: '나도 갈래. 이거 챙겼어!',
    unlock: { type: 'c01-c02-perfect', text: '1장·2장 모든 스테이지에서 별 3개를 얻으면 합류' }, num: {},
    passive: { name: '다 같이 놀자!', text: () => `함께하는 병사가 많을수록 기본 공격이 최대 ${kitHero('click').crowd.bonusPct}% 강해져요. 기본 공격은 전방의 일반 적을 ${kitEffect('sonic-push').op.distance.value}m 밀쳐 내요.` },
    skill: { name: '여기 여기 붙어라!', cd: kitHero('click').cd, dur: kitHero('click').duration ?? 0, text: lv => `지금 병력의 ${grantPct('click', lv)}%만큼 의용군을 모아요. 부대가 클수록 더 많이 와요.` },
  },
};
/* 성 특성(STORY.md 4.4 — 대장일 때, 아홉 모두 같다): 3성 '첫 나팔' = 판 시작에 스킬 게이지 charge, 5성 '손발' = 스킬 대기 ×cd.
   판에는 opt.hero.star → s.hero.star(3성 이상일 때만 필드가 생긴다 — 없으면 해시 그대로) */
export const STAR_TRAIT = { first: { star: 3, charge: 0.5 }, quick: { star: 5, cd: 0.85 } };
/* 옛 영웅 셋(옛 저장 heroes.lv · 합류 안내 · 진행 합류) — 대장으로 나갈 수 있는 동료 아홉은 LEAD_IDS */
export const HERO_IDS = ['mungchi', 'bori', 'nabi'];
/* 뭉치 돌격 나팔 충격파(개편 판 — 46.7): 앞 reach m · 분대 몸 옆 side m 안 좀비를 push m 밀어내고 stun초 멈춘다, 보스(앞 reach m 안)는 boss초 비틀 */
export const HORN = { reach: 16, side: 3, push: 4, stun: 1, boss: 0.6 };
export const HERO_MAX_LV = 5;          // 1회차의 레벨 상한(수치 num의 [Lv1, Lv5]가 가리키는 끝)
export const HERO_LV_PER_CYCLE = 2;    // 회차마다 상한 +2 (Lv5 → 7 → 9 …, ENDGAME.md 4절)
export const HERO_LV_HARD = 99;        // 저장·시뮬레이션이 받아들이는 가장 높은 레벨
/* 상한 해제(ENDGAME.md 57절 — 회차마다 끝없이 +10단계 · +2레벨을 멈춘다):
   1회차(엔딩 전) = 진행에 따라 강화 10단계 · 영웅 Lv5(그대로), 2회차가 열리면 진행 조건 없이 open까지 바로,
   그 뒤 보상 둘이 한 칸씩(57.7 — 단계적으로, 순서 상관없이): 2회차 엔딩 +step, 한 회차 L1~60 모두 별 3개(올 별3) +step —
   둘 다면 최종(final) = 3회차의 끝(30 · Lv9 — 2·3회차 보정표가 보는 범위 그대로). 그 위로는 오르지 않는다 */
export const CAPS = { upgOpen: 20, upgStep: 5, upgFinal: 30, heroOpen: HERO_MAX_LV + HERO_LV_PER_CYCLE, heroStep: 1, heroFinal: HERO_MAX_LV + 2 * HERO_LV_PER_CYCLE };
/* 최종 강화(ENDGAME.md 57.7 — 무한모드 개편 판에만, 캠페인 · 보정 · 별 기준은 그대로): 강화가 최종(CAPS.upgFinal)이면 그 칸이 '+N'으로 끝없이 이어진다.
   fire: 분대 화력 ×fire^N(곱 — 판의 화력 단계 s.fireLv를 그만큼 올려 dps 전부에. 위협을 만드는 기준 화력에는 안 든다)
   def: 게이트 밖 모든 손실 ÷(1 + def·N)(좀비 · 보스 · 톱날 · 벽 · 상자 · 독안개 · 웅덩이)
   coin: 무한모드 정산 코인 +coin·N %p(보급 강화의 % 에 더한다 — 판에는 안 든다)
   값 +N → +N+1 = base × grow^N(+1 5,000 · +10 3.1만 · +20 19만). 강화 id(start · fire · coin)마다 하나 — 시작 병력 칸이 방호(무한모드는 시작 병력이 거의 안 든다) */
export const FIN = { fire: 1.02, def: 0.03, coin: 5, base: 5000, grow: 1.2 };
export const finCost = (n) => Math.round(FIN.base * Math.pow(FIN.grow, Math.max(0, n | 0)));
const finPc = (x) => Math.round(x * 100);
/* what: 무엇이 · v(n): 그 +N의 값(짧게) · text(n): 한 줄 */
export const FINALS = {
  start: { name: '최종 방호', what: '게이트 밖에서 잃는 병사', v: (n) => `−${finPc(1 - 1 / (1 + FIN.def * n))}%` },
  fire: { name: '최종 화력', what: '분대 화력', v: (n) => `+${finPc(Math.pow(FIN.fire, n) - 1)}%` },
  coin: { name: '최종 보급', what: '받는 코인', v: (n) => `+${FIN.coin * n}%` },
};
for (const F of Object.values(FINALS)) F.text = (n) => `무한모드에서 ${F.what} ${F.v(n)}`;
/* 최종 화력 N이면 판의 화력 단계(dps의 1 + 0.05·단계)를 이만큼으로 — (1 + 0.05·F) × fire^N = 1 + 0.05·F' */
export const finFireLv = (F, n) => (n > 0 ? ((1 + 0.05 * F) * Math.pow(FIN.fire, n) - 1) / 0.05 : F);
/* 유효 레벨: Lv5까지는 레벨 그대로, 그 위는 줄어드는 폭으로(끝 9) — e(6) 5.8, e(7) 6.44, e(9) 7.36, e(11) 7.95.
   수치(선형 보간)·스킬 쿨다운이 이 값을 쓴다: Lv5 너머로 선형 연장하면 쿨다운이 0 아래로, 회복 몫이 한계 위로 간다 */
export function heroEff(lv) {
  const l = Math.max(1, +lv || 1);
  return l <= HERO_MAX_LV ? l : HERO_MAX_LV + 4 * (1 - Math.pow(0.8, l - HERO_MAX_LV));
}

function lerp(a, b, lv) { return a + ((b - a) * (heroEff(lv) - 1)) / (HERO_MAX_LV - 1); }
export const heroLerp = lerp;
/* 영웅 수치 num[k]의 그 레벨 값([Lv1, Lv5]면 사이를 선형으로, 숫자 하나면 그대로) */
export function heroVal(id, k, lv) { const v = HEROES[id].num[k]; return Array.isArray(v) ? lerp(v[0], v[1], lv) : v; }
const hv = heroVal;
const pc = (x) => Math.round(x * 100);

/* 영웅 레벨업 비용(Lv→Lv+1)과 진행에 따른 상한 */
export const HERO_COST = [0, 150, 300, 500, 800];
/* Lv5부터(2회차에서 풀리는 레벨)는 200·lv + 200: Lv5→6 1200, Lv6→7 1400 … */
export function heroCost(lv) { return lv >= HERO_MAX_LV ? 200 * lv + 200 : HERO_COST[lv] ?? Infinity; }
export function heroCap(maxL) { return Math.min(HERO_MAX_LV, 2 + worldOf(maxL)); }   // BT-C: 지역마다 +1
/* 회차 c(열린 가장 높은 회차)와 그 회차의 진행(maxL)에서 새로 살 수 있는 영웅 레벨 상한: 회차마다 +2.
   앞 회차에서 다 풀린 상한(5 + 2·(c−2)) 아래로는 내려가지 않는다 — 2회차는 L21에 Lv6, L31에 Lv7 */
/* 57절: 보정(core.expectAt · capLoadout)이 보는 상한 — CAPS.heroFinal(Lv9) 위로는 안 오른다(2·3회차는 그대로, 4회차부터 Lv9).
   살 수 있는 상한은 store.capStage(main.heroLimit) — 2회차가 열리면 진행 조건 없이 */
export function heroCapC(cycle, maxL) {
  const c = Math.max(1, cycle | 0);
  if (c === 1) return heroCap(maxL);
  const up = HERO_LV_PER_CYCLE * (c - 1);
  return Math.min(CAPS.heroFinal, Math.max(HERO_MAX_LV + up - HERO_LV_PER_CYCLE, Math.min(HERO_MAX_LV + up, up + heroCap(maxL))));
}

/* 진행으로 합류한 영웅 목록(지난 진행에도 소급) */
export function heroesEarned(maxL, stars) {
  const out = [];
  for (const id of HERO_IDS) {
    const u = HEROES[id].unlock;
    if (u.type === 'clear' && maxL > u.L) out.push(id);
    else if (u.type === 'stars' && stars >= u.n) out.push(id);
  }
  return out;
}

/* 펫(ENDGAME.md 6절): 영웅과 별개로 분대를 따라다니는 작은 동료. 한 판에 한 마리. 스스로 공격하지 않는다 —
   한 마리에 효과 하나, 효과는 '확률로 터지고' 터졌을 때의 크기는 고정, 레벨(1~10)이 올리는 것은 확률이다.
   p: [Lv1, Lv10] 확률(선형). fx: 시뮬레이션(core.js)이 보는 효과 이름.
   만렙 한 마리 = 화력 강화 두세 단계(화력 +5~10%) 상당을 목표로 식으로 어림한 수치(봇 확인은 tools/petbench.mjs) */
export const PET_MAX_LV = 10;
export const PETS = {
  fox: {
    name: '모루', biome: 'desert', fx: 'crit', p: [0.02, 0.1], color: '#E8B86A',
    line: '빈틈 보인다. 거기!',
    fxName: '대장 화력', text: (lv) => `총알이 ${pp('fox', lv)}% 확률로 2배 피해(보스에게도)`,
  },
  penguin: {
    name: '방울', biome: 'snow', fx: 'far', p: [0.07, 0.35], color: '#8FD3FF',
    line: '좌표 불러요, 더 멀리!',
    fxName: '좌표 호출', text: (lv) => `일제 사격마다 ${pp('penguin', lv)}% 확률로 그 한 번은 사거리 1.5배`,
  },
  cat: {
    name: '쪽지', biome: 'city', fx: 'wide', p: [0.06, 0.3], color: '#B9B4C8',
    line: '양옆 커버, 들어갑니다.',
    fxName: '양옆 커버', text: (lv) => `일제 사격마다 ${pp('cat', lv)}% 확률로 양옆에 총알을 더 쏴요(폭 1.5배)`,
  },
  sprite: {
    name: '이슬', biome: 'forest', fx: 'block', p: [0.04, 0.18], color: '#FF7A8A',
    line: '잡았다. 안 놔.',
    fxName: '막아 주기', text: (lv) => `병사를 잃을 때 ${pp('sprite', lv)}% 확률로 그 병사는 안 잃어요(게이트 손실 제외)`,
  },
  newt: {
    name: '영차', biome: 'lava', fx: 'cheer', p: [0.1, 0.5], color: '#FF8A3C',
    line: '영차! 한 번 더!',
    fxName: '기운 내', text: (lv) => `대장 스킬이 ${Math.round(3 * pp('newt', lv))}% 더 오래 가고, 좀비를 처치할 때 ${pp('newt', lv)}% 확률로 대장 게이지가 30% 더 차요(무한모드는 스킬 길이 그대로 · 개편 판은 게이지 20%, 한 번 차면 4초 쉬어요)`,
  },
  puppy: {
    name: '짤랑', biome: 'park', fx: 'coin', p: [0.05, 0.25], color: '#FF9FD0',
    line: '오늘 장사 짭짤한데?',
    fxName: '줍줍', text: (lv) => `판이 끝날 때 ${pp('puppy', lv)}% 확률로 받는 코인이 두 배`,
  },
  eutteum: {
    name: '으뜸', fx: 'knockback-sniper', p: [knockbackP(1), knockbackP(10)], color: '#B8A4E6',
    line: '검증은 철저하게.',
    fxName: '보조정리', text: (lv) => `본대와 저격수의 공격에 충격탄을 더해 일반 적을 ${pctOf(knockbackP(lv))}% 확률로 밀쳐 내요.`,
  },
  /* 무한모드 정비 전용: 적정 병력을 넘어 정착할 병사 가운데 더 남는 비율(%p, 지원 Lv1~10 — ★1 = Lv2). 전투 중 효과는 없다 */
  click: {
    name: '딸깍', fx: 'stay', stay: [5, 5, 6, 6, 7, 7, 8, 8, 9, 10], p: [0.05, 0.1], color: '#B8C4D6',
    line: '여기 있어~! 같이 가!',
    fxName: '조금만 더 같이 가자', text: (lv) => `무한모드 정비에서 적정 병력을 넘은 병사가 ${10 + PETS.click.stay[kitLv(lv) - 1]}%까지 남아요(기본 10%)`,
  },
  /* ---- 핵심 셋의 지원 솜씨(STORY.md 4.2 · PLAN.md 단계 4 — 새 fx id, 판 규칙은 core.js의 그 fx 길에서만). 옛 펫 틀 그대로(p: [Lv1, Lv10]) ---- */
  mungchi: {
    name: '뭉치', fx: 'rally', p: [0.12, 0.6], color: '#FF9F43', mul: 1.3,
    line: '거기 너! 이리 와! 숫자부대다!',
    fxName: '응원 나팔', text: (lv) => `+ · × 게이트로 얻는 병사가 ${pp('mungchi', lv)}% 확률로 ${PETS.mungchi.mul}배`,
  },
  bori: {
    name: '보리', fx: 'kit', p: [0.04, 0.2], color: '#FF8FB8',
    line: '움직이지 마요, 붙여 줄게요.',
    fxName: '응급 키트', text: (lv) => `게이트 밖에서 잃은 병사가 ${pp('bori', lv)}% 확률로 천천히 돌아와요`,
  },
  nabi: {
    name: '나비', fx: 'snipe', p: [0.15, 0.6], color: '#4FD1C5', every: 2, dmg: 0.8,
    line: '…저기. 큰 거.',
    fxName: '먼 저격', text: (lv) => `${PETS.nabi.every}초마다 ${pp('nabi', lv)}% 확률로 가장 강한 적에게 한 발(분대 화력의 ${Math.round(PETS.nabi.dmg * 100)}%)`,
  },
};
/* 옛 펫 여섯(지역마다 한 마리 — 옛 알 · 옛 저장 pets.own). 지원으로 나갈 수 있는 동료 아홉은 SUP_IDS */
export const PET_IDS = Object.keys(PETS).filter((id) => PETS[id].biome);
/* 그 레벨의 발동 확률(0~1) */
export function petP(id, lv) {
  const P = PETS[id];
  if (!P) return 0;
  const l = Math.max(1, Math.min(PET_MAX_LV, lv | 0 || 1));
  return P.p[0] + ((P.p[1] - P.p[0]) * (l - 1)) / (PET_MAX_LV - 1);
}
const pp = (id, lv) => Math.round(petP(id, lv) * 1000) / 10;
/* 펫 키우기: Lv → Lv+1에 드는 코인과 조각(같은 펫이 알에서 또 나오면 조각이 된다) */
export const petCost = (lv) => ({ coins: 200 * lv, shards: lv });
/* 알: 값(코인), 안 가진 펫이 남아 있을 때 새 펫이 나올 확률, 천장(이 수의 알 안에 새 펫 하나), 중복일 때 받는 조각 */
export const EGG = { price: 600, pNew: 0.4, pity: 5, shards: 3, pEndless: 0.15 };
/* 남는 펫 조각 → 코인(ENDGAME.md 31절): 최고 레벨까지 올리는 데 드는 조각보다 많은 몫만, 조각 하나에 SHARD_COIN코인(알 값 600 ÷ 조각 3 = 200의 절반) */
export const SHARD_COIN = 100;
/* 이 레벨에서 최고 레벨까지 올리는 데 드는 조각 합 */
export const petShardsToMax = (lv) => { let n = 0; for (let l = Math.max(1, lv | 0); l < PET_MAX_LV; l++) n += petCost(l).shards; return n; };
/* 팔 수 있는(남는) 조각: 가진 조각 − 최고 레벨까지 드는 조각 */
export const petSpareShards = (own) => (own ? Math.max(0, (own.sh | 0) - petShardsToMax(own.lv)) : 0);
/* 알 하나 열기(뽑기 난수는 시뮬레이션 밖 — rnd: 0~1 난수 함수). pets = { own: { id: { lv, sh } }, pity } 를 고친다.
   안 가진 펫이 있으면 pNew 확률(가진 펫이 없으면 반드시, 천장에 닿으면 반드시)로 새 펫, 아니면 가진 펫 하나의 조각 +EGG.shards — 꽝이 없다.
   돌려주는 것: { id, fresh(새 펫인가), shards } */
export function openEgg(pets, rnd = Math.random) {
  const own = Object.keys(pets.own).filter((id) => PETS[id]);
  const missing = PET_IDS.filter((id) => !pets.own[id]);
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  if (missing.length && (!own.length || (pets.pity | 0) >= EGG.pity - 1 || rnd() < EGG.pNew)) {
    const id = pick(missing);
    pets.own[id] = { lv: 1, sh: 0 };
    pets.pity = 0;
    return { id, fresh: true, shards: 0 };
  }
  const id = pick(own);
  pets.own[id].sh = (pets.own[id].sh | 0) + EGG.shards;
  pets.pity = missing.length ? (pets.pity | 0) + 1 : 0;
  return { id, fresh: false, shards: EGG.shards };
}
/* 알 n개를 한꺼번에 열기 — openEgg를 n번 차례로 부른 것과 같다(천장·확률 그대로, 같은 난수 순서면 결과도 같다).
   돌려주는 것: { n, fresh: [새 펫 id를 나온 순서대로], shards: { id: 조각 합 }(조각이 나온 펫만, 나온 순서) } */
export function openEggs(pets, n, rnd = Math.random) {
  const out = { n: 0, fresh: [], shards: {} };
  for (let i = 0; i < n; i++) {
    const r = openEgg(pets, rnd);
    out.n++;
    if (r.fresh) out.fresh.push(r.id);
    else out.shards[r.id] = (out.shards[r.id] | 0) + r.shards;
  }
  return out;
}

/* 탄종(ARSENAL.md 3절 '별 무기고'): 모은 별(모든 회차 합)이 stars를 넘으면 열리고, 출격 전에 하나를 고른다. 별은 쓰지 않는다.
   강화가 아니라 맞바꿈이다 — 어느 탄종이든 전체 승률은 보통탄과 비슷하고 잘 맞는 상황이 다르다(tools/ammobench.mjs).
   dmg: 한 발 피해 배수, range: 사거리(m, 없으면 기본 30), pierce: 좀비를 맞힌 뒤 바로 뒤 좀비 하나에 주는 몫,
   splash·r: 좀비에 맞으면 둘레 r(m)의 다른 좀비에 주는 몫, slow·T: 맞은 좀비가 T초 동안 느려지는 몫(보스는 안 느려진다) */
/* 특수 탄종은 2장 이야기에서 으뜸이 만들며 열린다(2026-12-22 사용자 결정). 1·2장에서 모은 별이 문턱을 넘고 그 판(속사 L20 · 빙결 L30 ·
   작렬 L60 · 전격 L75)을 이긴 뒤 마을에 오면 소개 장면과 함께 열린다(c02AmmoEvent · ammoEventReady). 문턱은 1장 만점 345보다 커서 2장에서만 열린다 */
export const AMMO = {
  pierce: { name: '관통탄', stars: 0, ...AMMO_NUM.pierce, color: '#F4F7FF' },
  burst: { name: '작렬탄', stars: 450, ...AMMO_NUM.burst, color: '#FFB347' },
  rapid: { name: '속사탄', stars: 350, ...AMMO_NUM.rapid, color: '#FFE38A' },
  frost: { name: '빙결탄', stars: 400, ...AMMO_NUM.frost, color: '#8FD3FF' },
  // 24절 새 탄(개편 판 무한모드만 — b2): 출격 탄종 화면에는 '무한모드 전용'으로, 캠페인 출격에는 안 든다(보통탄으로). 효과는 fx2Val
  shock: { name: '전격탄', stars: 500, ...AMMO_NUM.shock, color: '#D6CCFF', b2: true },
  acid: { name: '부식탄', stars: 0, ...AMMO_NUM.acid, color: '#9BE36B', b2: true },
  // 저장된 권리 id는 cure지만 실제로 나가는 탄은 소멸탄이다(#336) — 이름·설명도 소멸탄으로 쓴다
  cure: { name: '소멸탄', stars: 190, ...AMMO_NUM.cure, color: '#FF8FB8', b2: true },   // 58절: Lv1 확률 4 → 10%
};
/* 소개 글(좋은 점 · 대신 잃는 점)은 수치에서 만든다 — 수치를 고치면 글도 따라간다 */
const apc = (x) => Math.round(x * 100);
export function ammoText(id) {
  const A = AMMO[id];
  if (!A) return { good: '기본 총알', bad: '' };
  if (A.b2) return { good: A.chain ? '맞은 좀비에서 옆 좀비로 번개가 튀어요(무한모드 전용)' : A.acid ? '계속 피해를 줘요 · 벽·보스에 강해요(무한모드 전용)' : '체력 10% 이하인 일반 적을 바로 처치해요(무한모드 전용)', bad: '' };
  const good = A.pierce ? `좀비를 뚫고 뒤의 좀비 하나에 ${apc(A.pierce)}% 더`
    : A.splash ? `좀비에 맞으면 둘레 ${A.r}m에 ${apc(A.splash)}% 더`
      : A.slow ? `맞은 좀비가 ${A.T}초 동안 ${apc(A.slow)}% 느려져요`
        : `화력 +${apc(A.dmg - 1)}%`;
  const bad = [A.dmg < 1 ? `한 발 피해 −${apc(1 - A.dmg)}%` : '', A.range ? `사거리 30 → ${A.range}m` : ''].filter(Boolean).join(', ');
  return { good, bad };
}
export const AMMO_IDS = Object.keys(AMMO).filter((a) => !AMMO[a].b2);   // 캠페인·앞 단계 판의 탄종 넷(해시·지문 그대로)
export const AMMO_IDS2 = Object.keys(AMMO);   // 개편 판(build: 2)의 탄 일곱(24절)
/* 그 별 수로 열린 탄종 */
export const ammoOpen = (id, stars) => !ammoUnlockRegion(id) && !!AMMO[id] && stars >= AMMO[id].stars;

/* 탄 효과(무한모드 빌드 단계 해금 2단계 — 무한모드에서만): 탄종의 '좋은 점'만 떼어 낸 것. 보스 뒤 카드·탄종 상자로 얻고, 같은 효과를 또 얻으면 레벨 +1(상한 없음).
   LvN = 그 탄종 값의 fxK(N) = 0.5·N배(Lv1·2·3 = 50·100·150% — FX_LV, 그 위로도 레벨마다 +50%p) [초안].
   빙결만 Lv4부터 느려지는 몫이 1(멈춤)에 닿지 않게 남은 거리를 레벨마다 × FROST_OVER로 줄인다(Lv3 37.5% → Lv4 46.9% → Lv5 54.8% …). 대신 쪽(피해·사거리)은 없다 — 출격 때 고른 탄종(s.ammo)만 Lv2로 한 칸을 차지하고 대신 쪽을 그대로 진다.
   슬롯 FX_SLOTS칸(같은 효과는 한 칸). 수치는 AMMO에서 — 탄종 수치를 고치면 효과도 따라간다 */
export const FX_LV = [0.5, 1, 1.5];
export const FX_LV_SOFT = FX_LV.length;   // 표(FX_LV)가 있는 끝 레벨 — 상한이 아니다(화면이 Lv3부터 칩을 금빛으로 칠할 때·빙결의 꺾이는 자리)
export const FROST_OVER = 0.85;
export const FX_SLOTS = 2;
export const FX_BASE_LV = 2;   // 출격 탄종이 차지하는 레벨
export const fxK = (lv) => 0.5 * Math.max(1, Math.floor(lv) || 1);
/* 그 레벨의 좋은 점: { pierce } | { splash, r } | { dmg }(화력 배수) | { slow, T } */
export function fxVal(id, lv) {
  const A = AMMO[id];
  const k = fxK(lv);
  if (!A) return {};
  if (A.pierce) return { pierce: A.pierce * k };
  if (A.splash) return { splash: A.splash * k, r: A.r };
  if (A.slow) {
    const top = A.slow * fxK(FX_LV_SOFT);
    return { slow: k <= fxK(FX_LV_SOFT) ? A.slow * k : 1 - (1 - top) * Math.pow(FROST_OVER, Math.max(1, Math.floor(lv)) - FX_LV_SOFT), T: A.T };
  }
  return { dmg: 1 + (A.dmg - 1) * k };
}
/* 소개 글(카드·일시정지 판) — '뒤의 좀비 하나에 30%'처럼 수치에서. 반올림은 소수 넷째 자리에서 먼저 끊는다
   (0.15 × 0.5 = 0.0749999…라 그냥 반올림하면 +8%가 아니라 +7%가 된다 — 기획서 표의 값과 맞게) */
const fpc = (x) => Math.round(Math.round(x * 1e6) / 1e4);
export function fxText(id, lv) {
  const v = fxVal(id, lv);
  return v.pierce ? `뒤의 좀비 하나에 ${fpc(v.pierce)}%` : v.splash ? `둘레 ${v.r}m에 ${fpc(v.splash)}%` : v.slow ? `${v.T}초 동안 ${fpc(v.slow)}% 느리게` : v.dmg ? `화력 +${fpc(v.dmg - 1)}%` : '';
}

/* 시너지(탄 효과 × 탄 효과 · 특수병 · 영웅 — 둘이 함께 있을 때만 켜지는 추가 규칙, 단계 해금 2단계) [수치는 초안].
   need: 함께 있어야 하는 것(탄종 id = 그 탄 효과(출격 탄종이든 카드든), 병과 id = 그 특수병(레벨 상관없이), 영웅 id = 출격 영웅).
   v: 수치(frostSniper 위력 배수 덧셈, burstRocket 반경 덧셈 m, rapidMungchi 스킬 길이 초, frostFlame 불 지대 피해 배수 덧셈). SYNERGY는 영웅 짝 배수의 이름이라 다른 이름 */
export const COMBOS = {
  pierceBurst: { need: ['pierce', 'burst'], name: '연쇄 폭발', text: () => '뚫고 지난 뒤 좀비에서도 터져요' },
  frostSniper: { need: ['frost', 'sniper'], name: '얼음 조준', v: 0.5, text: () => `느려진 적에게 저격 위력 +${apc(COMBOS.frostSniper.v)}%` },
  burstRocket: { need: ['burst', 'rocket'], name: '대폭발', v: 0.4, text: () => `로켓 폭발 반경 +${COMBOS.burstRocket.v}m` },
  pierceSniper: { need: ['pierce', 'sniper'], name: '꿰뚫는 저격', text: () => `저격이 일직선 뒤 표적 하나를 더 뚫어요(그 표적엔 ${apc(COMBO_V2.pierceSniper)}%)` },
  rapidMungchi: { need: ['rapid', 'mungchi'], name: '긴 나팔', v: 7, text: () => `돌격 나팔 ${HEROES.mungchi.skill.dur} → ${COMBOS.rapidMungchi.v}초` },
  // 4단계(화염병 줄을 연 판에만 재료가 생긴다): v = 느려진 적이 불 지대에서 받는 피해 배수 덧셈
  frostFlame: { need: ['frost', 'flame'], name: '얼음불', v: 0.25, text: () => `언 적이 불 지대에서 받는 피해 +${apc(COMBOS.frostFlame.v)}%` },
};
export const COMBO_IDS = Object.keys(COMBOS);

/* 장애물(단계 해금 2단계 — 2단계를 연 무한모드 판의 4구간부터, core.js RUN_ORDER.obstacle · 개편 판은 2구간부터 — BUILD.obstFrom) [수치는 초안]. 보통탄만으로도 넘을 길은 늘 있고,
   탄 효과는 '더 쉬운 길'을 연다. 화면에 보이는 수치는 여기에 두고 core.js가 읽는다(글도 이 값에서 — 수치를 고치면 글도 따라간다). 자리·개수는 core.js OBST.
   - door 장갑문: 갈림길 위험한 쪽의 셋째 패턴(벽 · 좀비 떼 · 장갑문). 체력 = 벽 식 × hp. 받는 피해 배수 — gun 보통 총알, pierce 관통 효과(레벨 상관없이),
     burst 작렬 효과(Lv2 = 탄종 값 100%에서 이 값, Lv1은 gun과의 사이 값, Lv3도 이 값까지), rocket 로켓. 가진 효과 중 가장 큰 배수
   - drum 폭발 드럼통: 부서지거나 분대가 닿으면 반경 r m 안의 좀비에게 지금 분대 화력 dmg초 몫, 반경 안의 상자·철창은 내용물째 부서진다. 분대는 안 다친다
   - shield 방패 정예(셋째 정예, 청록): 정면 총알 피해 gun배 — 관통 효과가 있으면 제 피해. 작렬 둘레·저격·로켓·영웅 스킬·드럼통은 제 피해 */
export const OBSTACLES = {
  door: { name: '장갑문', hp: 0.6, gun: 0.5, pierce: 1, burst: 1.5, rocket: 1.5, text: () => `보통 총알은 ${apc(OBSTACLES.door.gun)}%만 들어가요. 관통·작렬·로켓이 잘 뚫어요` },
  drum: { name: '폭발 드럼통', r: 2.5, dmg: 1.5, text: () => `쏘면 터져서 둘레 ${OBSTACLES.drum.r}m의 좀비 · 벽 · 드럼통 · 상자를 쳐요(상자는 열려요). 바로 옆에서 터지면 병력 3%, 닿으면 터지며 남은 체력만큼 잃어요` },   // 60절: 닿으면 벽처럼(개편 판)
  shield: { name: '방패 정예', gun: 0.3, color: '#3FE0D0', text: () => `정면 총알을 ${apc(1 - OBSTACLES.shield.gun)}% 막아요. 관통·작렬·저격·로켓은 그대로 들어가요` },
};
export const OBSTACLE_IDS = Object.keys(OBSTACLES);

/* 유물(단계 해금 3단계·5단계 — 무한모드에서만, 대왕 보스 뒤 3개 중 1개, 한 판에 3개까지). 수치가 아니라 규칙을 바꾼다 [수치는 초안].
   화면에 보이는 수치·글은 여기에 두고 core.js가 읽는다(글은 이 값에서 — 수치를 고치면 글도 따라간다). 규칙은 core.js relicOn을 보는 곳들.
   kings: 열리는 때 — 0이면 3단계(첫 대왕)와 함께, n이면 대왕 누적 n번째 처치에(5단계). 순서는 열리는 순서(유물 카드도 이 순서로 보인다).
   text(): 좋은 점, cost(): 대신 쪽('' = 없음). good·bad는 예전 이름(같은 글).
   - compass 나침반: 갈림길 위험한 쪽 보상 상자의 속이 ahead m 앞에서 보이고(갈림길 알림과 같은 거리 — core.js MARK_AHEAD), 그 상자의 병사 ×v(지원병 v배,
     무기·탄종 상자·철창이 얻을 수 없어 병사로 바뀔 때도 v배 — 무기 단계·탄 효과 레벨·특수병 합류는 한 칸이라 그대로)
   - dice 재굴림 주사위(빌드 개편 판만 — 다시 뽑기가 있는 판): 얻는 즉시 다시 뽑기 +n번, 그 뒤 대왕을 잡을 때마다 다시 뽑기 +(1 + king)번(없을 때는 +1)
   - megaphone 빨간 확성기: 빨간 덧셈 칸(−로 시작한 칸)이 red배 빨리 오른다 — 대신 파란 칸은 blue배
   - coil 과부하 코일: 무기 단계 상한 3 → tier(core.js WEAPON의 다섯째 값) — 대신 지원병 상자 병력 ×men
   - fourth 넷째 자리: 특수병 자리 3 → slots — 대신 특수병마다 호위 병사 4 → escort명(병과가 자리보다 많은 판에만 나온다 — 지금 세 병과로는 넷째 자리가 빈다)
   - pledge 부활 서약(빌드 개편 판만 — 쓰러진 특수병이 돌아오는 판): 보스를 잡으면 쓰러진 특수병이 레벨의 BUILD.spBack 몫이 아니라 제 레벨로 돌아온다
   - ward 방패막: 구간마다 처음 닿은 톱날 하나(그 구간 안에서는 그 톱날)와 처음 맞은 독침 중 먼저 온 한 번의 피해를 막는다(core.js wardBlock)
   - bag 수집가의 가방: 대왕이 아닌 보스의 알 확률 EGG.pEndless → egg(화면 쪽 뽑기 — core.js eggP) — 대신 보스 뒤 카드 3장 → cards장
   - pouch 넓은 탄낭: 탄 효과 슬롯 FX_SLOTS → slots — 대신 증원 카드가 나오지 않는다(얻을 수 있는 탄 효과가 슬롯보다 많은 판에만 나온다) */
/* 58절: 개편 판 수치 — 나침반 v2(위험한 쪽 상자 병사 배수) · 확성기 red2(빨간 칸) · 방패막 saw·spit(구간마다 따로 센다). 앞 단계 판은 v · red · 먼저 온 한 번 그대로(지문).
   글(text)은 개편 판 값 — 새 판은 모두 개편 판이다 */
/* 24절: 개편 판(build: 2) 유물에는 '대신'이 없다(cost()는 앞 단계 판에서만 든다 — core.relicCost). 수집가의 가방은 개편 판에 안 나온다(알은 판 밖 보상 — 자리는 전리품 자루).
   tribe: 갈래(빌드 build · 성장 grow · 보스 boss · 지형 land · 운 luck · 생존 live) — 셋 중 하나 고르기에 같은 갈래는 둘까지(core.relicOfferB). b2: 개편 판에만 나온다.
   - loot 전리품 자루: 보스 뒤 카드 CARD.count → +n장 · scope 황금 조준경: 덧셈 칸을 쏘아 올리는 폭 ×v · resonator 공명기: 짝 효과 ×v, 하나 모자란 짝(수치형)도 half의 힘으로
   - drum 진격 북: 보스전에 들어가면 영웅 게이지 가득, 보스전 동안 특수병 쿨다운 ×cd · charge 폭약 배낭: 벽·장갑문이 무너지면 둘레 r m 좀비에게 그 벽 최대 체력 × v
   - ladder 사다리: 구간마다 한 번 칸막이·갈림길 분리대를 넘는다 · lucky 행운의 동전: 행운 길 p로 잦아지고 상자가 한 단계 위로(대는 병력 +big 더)
   - manual 훈련 교본: 같은 대상(탄·특수병·총 Lv)을 every번 고를 때마다 한 레벨 더 */
const LANES_LUCK_P = 0.2;   // 74절: 0.35 → 0.2   // core LANES.luckP(행운 길 기본 확률 — 행운의 동전 글에만, tests/endgame.mjs가 같은지 본다)
export const RELICS = {
  compass: { name: '나침반', kings: 0, tribe: 'luck', ahead: 45, v: 1.5, v2: 2.5, text: () => `갈림길 상자 속이 ${RELICS.compass.ahead}m 앞에서 보이고, 위험한 쪽 상자 병사 ×${RELICS.compass.v2}`, cost: () => '' },
  dice: { name: '재굴림 주사위', kings: 0, tribe: 'build', n: 3, king: 1, text: () => `다시 뽑기를 지금 ${RELICS.dice.n}번, 대왕마다 ${1 + RELICS.dice.king}번 더(10구간마다 채울 때도 ${RELICS.dice.n}번 더)`, cost: () => '' },
  megaphone: { name: '빨간 확성기', kings: 0, tribe: 'grow', red: 1.5, red2: 2.5, blue: 0.8, text: () => `빨간(−) 게이트를 쏘면 숫자가 ${RELICS.megaphone.red2}배 빨리 올라요`, cost: () => `파란(+) 게이트는 ${RELICS.megaphone.blue}배로 느리게` },
  coil: { name: '과부하 코일', kings: 0, tribe: 'build', tier: 4, men: 0.7, text: () => `총 ★을 한 칸 더 올릴 수 있어요(★ 상한 +1)`, cost: () => `지원병 상자의 병사 −${apc(1 - RELICS.coil.men)}%` },
  loot: { name: '전리품 자루', kings: 1, tribe: 'build', b2: true, n: 1, text: () => `보스를 잡은 뒤 고르는 카드가 3장 → ${3 + RELICS.loot.n}장`, cost: () => '' },
  scope: { name: '황금 조준경', kings: 1, tribe: 'grow', b2: true, v: 1.8, text: () => `게이트를 쏘면 숫자가 ${RELICS.scope.v}배 빨리 올라요`, cost: () => '' },
  fourth: { name: '넷째 자리', kings: 2, tribe: 'build', slots: 4, escort: 6, lv: 3, text: () => `특수병을 3명 → ${RELICS.fourth.slots}명까지 데려가요(넷째는 Lv2로 합류)`, cost: () => `특수병 한 명마다 필요한 병사 4 → ${RELICS.fourth.escort}명` },
  resonator: { name: '공명기', kings: 2, tribe: 'build', b2: true, v: 1.3, half: 0.3, text: () => `맞물림 ×${RELICS.resonator.v} — 시너지(🔗)와 폭발 · 톱날이 좀비에게 주는 피해`, cost: () => '' },
  pledge: { name: '부활 서약', kings: 3, tribe: 'live', text: () => `쓰러진 특수병이 보스 뒤에 레벨 그대로 돌아와요(원래는 ${apc(BUILD.spBack)}%로 깎여요)`, cost: () => '' },
  drum: { name: '진격 북', kings: 3, tribe: 'boss', b2: true, cd: 0.7, text: () => `보스전이 시작되면 영웅 스킬이 바로 준비되고, 특수병 대기 시간 −${apc(1 - RELICS.drum.cd)}%`, cost: () => '' },
  bag: { name: '수집가의 가방', kings: 4, tribe: 'luck', egg: 0.35, cards: 2, text: () => `일반 보스의 알 확률 ${apc(EGG.pEndless)} → ${apc(RELICS.bag.egg)}%`, cost: () => `카드 3장 → ${RELICS.bag.cards}장` },
  charge: { name: '폭약 배낭', kings: 4, tribe: 'land', b2: true, r: 4, v: 0.6, text: () => `벽·장갑문이 무너질 때 터져서 둘레 ${RELICS.charge.r}m 좀비에게 벽 체력의 ${apc(RELICS.charge.v)}% 피해`, cost: () => '' },
  ladder: { name: '사다리', kings: 4, tribe: 'land', b2: true, text: () => '구간마다 한 번, 칸막이·갈림길 벽을 넘어 옆 칸으로 가요(밀면 넘어가요)', cost: () => '' },
  pouch: { name: '넓은 탄낭', kings: 5, tribe: 'build', slots: 3, text: () => `탄 효과를 ${FX_SLOTS}개 → ${RELICS.pouch.slots}개까지 가질 수 있어요`, cost: () => '병력을 늘리는 증원 카드가 안 나와요' },
  ward: { name: '방패막', kings: 5, tribe: 'live', saw: 2, spit: 1, road: 1, rock: 1, mine: 1, text: () => `구간마다 처음 닿는 톱날 ${RELICS.ward.saw}개 · 독침 · 길의 불 · 낙석 · 지뢰 한 번씩은 안 잃어요`, cost: () => '' },   // 84절: 길의 것(불 · 낙석 · 지뢰)도 — 개편 판만(앞 단계 판은 톱날 · 독침 하나)
  lucky: { name: '행운의 동전', kings: 6, tribe: 'luck', b2: true, p: 0.6, big: 0.2, text: () => `? 상자가 한 단계 좋게 열리고(대는 병사 +${apc(RELICS.lucky.big)}%), ? 상자 길이 ${apc(LANES_LUCK_P)} → ${apc(RELICS.lucky.p)}%로 잦아요`, cost: () => '' },
  // 77절(68.4): 유물 아홉 개 — 새 다섯(개편 판만 b2). 뺀 열둘(RELIC_CUT)은 새 판에 안 나온다(옛 저장 · 이어하기의 것은 그대로 든다)
  guard: { name: '근위대', kings: 0, tribe: 'live', b2: true, n: 3, men: 4, text: () => `큰 피해에 특수병 대신 호위 병사 ${RELICS.guard.men}명이 막아요(구간마다 ${RELICS.guard.n}번)`, cost: () => '' },
  hoard: { name: '보물 자루', kings: 0, tribe: 'build', b2: true, v: 3, text: () => `카드가 희귀 · 전설로 나올 확률 ×${RELICS.hoard.v}`, cost: () => '' },
  cryo: { name: '냉각 코일', kings: 3, tribe: 'rule', b2: true, v: 1.5, text: () => `불이 얼음을 녹이지 않고, 느려진 좀비는 불 지대에서 피해 ×${RELICS.cryo.v}`, cost: () => '' },
  powder: { name: '화약 전문가', kings: 3, tribe: 'rule', b2: true, r: 1.3, cr: 4, v: 0.6, text: () => `드럼통 폭발 반경 ×${RELICS.powder.r} · 무너진 벽 · 장갑문이 터져 둘레 ${RELICS.powder.cr}m에 벽 체력의 ${apc(RELICS.powder.v)}%`, cost: () => '' },
  ap: { name: '철갑탄', kings: 4, tribe: 'rule', b2: true, text: () => '장갑문 · 방패 · 장갑 변이에 총알이 제 피해로 들어가요', cost: () => '' },
  manual: { name: '훈련 교본', kings: 7, tribe: 'build', b2: true, every: 3, text: () => `같은 탄·특수병·총 카드를 ${RELICS.manual.every}번 고를 때마다 레벨이 하나 더 올라요`, cost: () => '' },
};
export const RELIC_TRIBE = { build: '빌드', grow: '성장', boss: '보스', land: '지형', luck: '운', live: '생존', rule: '규칙' };
/* 77절(68.4): 개편 판의 새 판에 안 나오는 유물 — 병력만 주거나(지워진다 — 68.1) 고르기 · 다시 뽑기를 더 주는 것, 그리고 자리를 넘긴 것(부활 서약 → 근위대 · 폭약 배낭 → 화약 전문가) */
export const RELIC_CUT = ['ladder', 'loot', 'dice', 'compass', 'megaphone', 'scope', 'lucky', 'coil', 'drum', 'manual', 'pledge', 'charge'];
/* 8-E2(STORY.md 8.1): 원정 유물의 지역(BIOMES 차례) — 그 지역에 새벽을 가져온 바퀴에 먼저 나온다 */
export const RELIC_REGION = { hoard: 0, cryo: 1, ward: 1, powder: 2, ap: 2, resonator: 3, pouch: 3, guard: 4, fourth: 5 };
/* 8-E3 연구소(STORY.md 10.1): 원정 판에 드는 갈래와 수치 [초안 — 같은 단계의 두 갈래를 같은 세기로 잰다(tools/endless.mjs --pair lab:n)].
   판 안의 것(LAB_RUN)만 core.newEndless opt.lab으로 들어간다. coin · sig는 판 밖(원정 정산 — lab.labMeta) */
export const LAB = { card: 1, rr: 1, rr2: 2, crate: 1.2, trap: 0.8, trapBy: ['saw', 'fire', 'rock', 'mine'], sp: 3, spN: 1, men: 0.1 };
export const LAB_RUN = ['card4', 'rr', 'crate', 'trap', 'sp2', 'fx1', 'men', 'gun2', 'tier', 'rr2'];
export const RELIC_IDS = Object.keys(RELICS);

/* 적 변이(ENDGAME.md 18.6 — 빌드 개편 판의 무한모드): 대왕(6구간마다)을 잡으면 다음 바퀴의 변이가 무작위로 정해지고 바로 알려진다. 판 끝까지 쌓인다.
   직전에 나온 것과 같은 변이는 안 나오고, 이미 한 번 나온 변이가 또 나오면 2단계로 세진다(v·n·hp·cd의 둘째 값). 수치는 모두 [초안].
   - armor 장갑: 일반 좀비 절반이 정면 총알을 v배만 받는다(관통 탄 효과면 제 피해 — 방패 정예와 같은 규칙). 작렬 둘레·저격·로켓·영웅 스킬은 제 피해
   - swarm 떼거리: 좀비 무리가 n배, 하나하나의 체력은 hp배(무리 전체 체력은 n × hp배로 늘고, 닿아서 잃는 병사도 는다)
   - rush 질주: 좀비가 v배 빠르다
   - rage 분노한 보스: 보스 체력 ×hp, 내려찍기·졸개 소환 간격 ×cd
   - thick 두꺼운 벽: 벽·장갑문 체력 ×v
   - fog 독안개: 길 가장자리(가운데에서 FOG_X m 밖)에 있으면 병력이 초당 v씩 준다 */
export const FOG_X = 2.6;
export const MUTATIONS = {   // 79절(66.7): 숫자 변이 다섯을 보이는 구조로 + 새 여섯. [첫 단계, 둘째 단계]
  armor: { name: '방패 무리', every: [4, 3], text: (lv) => `방패 정예가 ${lv > 1 ? '자주' : '가끔'} 섞여요 — 관통 · 폭발 · 저격이 잘 뚫어요` },
  swarm: { name: '떼거리', n: [2, 3], hp: [0.7, 0.6], text: (lv) => `좀비가 ${MUTATIONS.swarm.n[lv - 1]}배, 대신 하나하나는 약해요 — 작렬 · 화염병이 좋아요` },
  rush: { name: '도약 떼', every: [6, 4], v: [1.3, 1.5], text: (lv) => `도약 좀비가 ${lv > 1 ? '자주' : '가끔'} 섞이고 모두 빨라져요 — 빙결 · 밀기가 좋아요` },
  rage: { name: '분노한 보스', hp: [1, 1], cd: [1, 1], more: [1, 2], text: (lv) => `보스 공격이 ${MUTATIONS.rage.more[lv - 1]}가지 늘어요 — 속사 · 저격이 좋아요` },
  thick: { name: '겹벽', gap: 4, v: [1, 1], text: () => '벽 · 장갑문이 두 겹이에요 — 관통 · 폭발이 좋아요' },
  fog: { name: '독안개', v: [0.055, 0.075], text: () => '길 가장자리에서 병력이 줄어요 — 가운데로 달리세요' },
  sawroad: { name: '톱날 길', n: [2, 3], text: (lv) => `게이트 앞 톱날이 ${MUTATIONS.sawroad.n[lv - 1]}줄 늘어요 — 방패막이 좋아요` },
  hurry: { name: '급한 길', v: [0.2, 0.35], text: () => '가속 발판이 더 빨라요 — 밟기 전에 자리를 잡아요' },
  night: { name: '밤길', text: () => '벽과 위험한 길의 숫자가 늦게 보여요 — 게이트 숫자는 그대로 보여요' },
  thieves: { name: '도둑 떼', n: [2, 3], text: (lv) => `게이트 도둑이 ${MUTATIONS.thieves.n[lv - 1]}마리 늘어요 — 저격 · 관통이 좋아요` },
  rollroad: { name: '굴림 길', n: [2, 3], text: (lv) => `드럼통이 ${MUTATIONS.rollroad.n[lv - 1]}개 더 굴러와요 — 무리 속에서 터뜨려요` },
  fireroad: { name: '불길', n: [2, 3], text: (lv) => `길에 불이 ${MUTATIONS.fireroad.n[lv - 1]}곳 늘어요 — 얼음은 녹고 드럼통은 터져요` },
  minefield: { name: '지뢰밭', n: [2, 3], text: (lv) => `지뢰 줄이 ${MUTATIONS.minefield.n[lv - 1]}개 늘어요 — 빈틈으로 지나거나 폭발로 치워요` },   // 84절(67.2)
  tunnel: { name: '땅굴', every: [5, 3], text: (lv) => `땅굴 좀비가 ${lv > 1 ? '자주' : '가끔'} 나와요 — 땅속에선 폭발만 통해요` },   // 84절(67.2)
};
export const MUT_IDS = Object.keys(MUTATIONS);
export const MUT_MAX_LV = 2;
for (const id of RELIC_IDS) Object.defineProperties(RELICS[id], { good: { get() { return this.text(); } }, bad: { get() { return this.cost(); } } });

/* ---------- 무한모드 빌드 개편(ENDGAME.md 16절 — s.endless.bld가 있는 판에만) ----------
   카드가 곱으로 쌓인다: 화력 = 병력 × 무기 개조 × 탄 효과 × 특수병. 증원은 카드가 아니라 보스마다 자동 보급(BUILD.supply — 구간 기준 병력의 몫).
   수치는 모두 초안 — 봇으로 잰 값은 ENDGAME.md 16절 */
export const BUILD = {
  supply: { '': 1, hard: 1, super: 2.5 },   // 51절: 보스를 잡으면 자동 보급 = 그 구간 기준 병력 B(k) × 이만큼(대왕은 더 — core.segSupply). 예전 지금 병력 +20% · 대왕 +50%(상대치)는 앞선 판일수록 크게 불었다
  gun: 0.03,            // 무기 개조: 총알 화력 +3% × 유효 레벨(위협 식에 안 들어간다)
  w: { gun: 1, unit: 1, fx: 1 },   // 카드 종류가 나올 가중치
  bk: { on: true, mul: 1.5, gain: 0.2 },   // 덧셈 칸 = 구간 기준 병력 B(k) = segFloor(k) × mul에 비례(18.8 — 순간 병력이 아니다). gain: 만들 때 + 칸의 이득 축소(예전 ENDLESS.gk — 개편 판은 이 값을 쓴다; 없애면 골든 패스가 커져 보스가 세지고 도달 구간이 28 → 13으로 떨어졌다)
  thr: { from: 4, step: 1.025, lateFrom: 18, late: 1.15 },   // 82절(12단계): 18구간 뒤로 구간마다 ×1.15 더 — 25분쯤엔 누구든 끝난다(70.6: 다 함 · 최종 +20이 30구간 넘게 가던 판을 32구간 안으로)   // 46.8: 지형(함정 길·가속 발판·새 적 셋)을 넣고 숫자 곡선을 한 칸 누름 1.03 → 1.025(32판 think — 지형만 22.9 · 누름 25.4, 중앙 17 그대로; 봇은 톱날·자폭을 거의 다 피해 사람에게는 지형 몫이 더 크다). 24절: 23·24절 뒤(7구간부터 모든 보스가 강화판 · 대왕 체력 ×1.5 · 새 탄·유물 — 1.04에서 25.3, 32판) 1.03 → 28.5. 20절: 로켓·벽·각성·전설 뒤 1.06 → 34.7 · 1.08 → 26.8, 그 뒤 18구간 골든 패스 무너짐을 고치고(20.1) 좁은 몸(20.2)을 넣자 1.08 → 14.0 · 1.06 → 22.1 · 1.04 → 28.1(16판 think — 손보기 전 1.06에서 26.9)
    // 측정(32판 think/아무거나): 세트·깊이 보상을 없앤 뒤 1.0 → 40.3/34.4 · 1.03 → 31.3/27.7 · 1.06 → 26.6/22.8 · 1.085 → 21.6/18.3. 1.06으로 25 근처(ENDGAME.md 18.4)
  early: 6,             // 앞 구간의 위협을 실제 강화(fireRef를 넘는 몫 — 71절부터 earlyK 0이라 쓰이지 않는다)로 만드는 구간 수(bldFe — 1구간은 전부, early구간에 걸쳐 기준으로 돌아간다. ENDGAME.md 19.1). 64절: 1 → 6(강화 30이면 2구간 적이 1구간보다 약하던 낙차 — 첫 바퀴에 걸쳐 천천히)
  obstFrom: 2,          // 64절: 개편 판의 장애물(장갑문 · 드럼통 · 방패 정예)은 2구간부터(앞 단계 판은 core.RUN_ORDER.obstacle 4 그대로)
  rampFire: { lo: 10, hi: 20, min: 0.5 },   // 82절(12단계): 처음 판(강화 10)은 경사의 절반(보통 봇 중앙 2.9 → 3.9분, 목표 3~4) · 71절(66.2): 누구나 경사 전부(min 1, 예전 0.25)   // 64절: 경사(ramp)는 화력 단계 lo 이하면 몫의 min(강화 10: 2구간 ×1.06 · 3구간 ×1.1), hi부터 전부 — 1회차 강화의 판은 예전에도 2·3구간이 아팠다(강화 10 · sloppy0.3 2·3구간 사망: 예전 15% · min 0.5 27% · 0.25 19% · 0 19%)
  ramp: [1, 1.2, 1.3, 1.3, 1.3, 1, 1],   // 71절(66.2 · 66.10 PA): 기준 화력이 10 → 20(×1.33)으로 오른 몫만큼 낮춤(예전 [1, 1.25, 1.4, 1.4, 1.4, 1.1, 1.3])   // 64절: 구간 k(1부터)의 위협 덧배수(마지막 값이 그 뒤로 이어진다 — bldThreat). 카드 화력이 가장 크게 오르는 앞 구간을 따라잡는다(62절 E6 — 2·3구간에도 죽을 수 있게). 6구간(대왕)은 체력 ×1.5 · 판 위협 ×1.3이 있어 ×1.1(1.25면 강화 20 대왕 사망 6 → 11/32)
  earlyK: 0,   // 71절(66.2): 위협이 강화를 따라오지 않는다(예전 0.75) — 기준 화력 fireRef로 누구에게나 같게
  fireRef: 20,   // 71절(66.2): 개편 판의 위협을 만드는 기준 화력 단계(앞 단계 판은 core.ENDLESS.fire 10 그대로)
  trim: { m: 4, keep: 0.1 },   // 71절(69.6) · 93절 정비: 적정 병력 T(k) = m × B(k). 보스를 잡으면 의용군(보급)이 합류한 뒤 T + keep × (n − T)만 남기고 나머지는 마을에 정착 → 코인(보스 코인 × log2(n ÷ T)). 다음 구간은 min(정비 전 병력, T)로
  startDef: 0.007,   // 71절(66.2): 시작 병력 강화 한 단계마다 게이트 밖 손실 ÷(1 + startDef·단계)(30단계 −17%) — 무한모드 개편 판만
  hornLv: [0, 2, 4, 6, 8],   // 71절(66.2): 뭉치 Lv5~9 — 돌격 나팔 충격파 앞 거리 +m(HORN.reach 16 → 24m)
  speed: { step: 0.05, mid: 2, step2: 0.03, max: 2.4, boss: 0.5, trapT: 1 },   // 76절(66.7): 개편 판 달리는 속도 — 구간마다 +5% → 21구간 ×2.0, 그 뒤 +3% → 35구간 ×2.4에서 멈춤. 보스 걸음 × 배속^boss, 함정 줄 간격 = trapT초 × 속도(18m 아래로는 안 줄인다)
  nabiShots: [8, 9, 10, 12, 14],   // 71절(66.2): 나비 Lv5~9 — 연속 저격 발 수(개편 판)         // 그 구간에서 강화가 기준을 넘는 몫을 얼마나 따라가나(1 = 전부 — 첫 구간이 너무 빡빡해 집중한 사람도 무너진 값)
  evo: 5,               // 탄 효과가 진화하는 레벨
  awakeFrom: 7,         // 각성(Lv6~10)·숙련이 열리는 구간(첫 대왕 뒤 — 예전 13: Lv5에 너무 일찍 닿아 성장이 멈춘 느낌이었다, ENDGAME.md 20절). 그 전에는 Lv5가 상한
  awk: 0.15,            // 각성 Lv6~9: 그 역할의 값 레벨마다 +15%, Lv10은 2차 진화
  mastery: 0.1,         // 숙련(Lv10 위, 끝없음): 같은 카드를 또 고를 때마다 그 대상 효과 +10%(더한다 — 예전 +4%는 거의 안 느껴졌다, ENDGAME.md 21.10)
  legendUp: 0.0003,   // 34절: 0.0015 → 0.0003(전설은 판에 하나 볼까 말까)     // 6구간 뒤로 구간마다 전설 확률 +0.15%p(일반에서 가져온다 — 후반일수록 전설이 오른다), legendMax: 최대 +이만큼(예전 +1%p·최대 15%p — ENDGAME.md 20절)
  legendMax: 0.004,
  rare: [0.9, 0.097, 0.003],   // 34절: 전설 0.01 → 0.003 — 전설이 새 규칙(진화 미리보기가 아니라)으로 세져서 판에 하나 볼까 말까로    // 카드 등급(일반·희귀·전설) 확률 — 예전 0.72·0.23·0.05에 정예·대왕 뒤 카드가 모두 희귀 이상이라 너무 흔했다(20절)
  tagRare: { hard: [0, 0.97, 0.03], super: [0, 0.88, 0.12] },   // 34절: 15·40% → 3·12%   // 정예·대왕 보스 뒤 첫 카드의 첫 (총이 아닌) 장만 이 확률(희귀 이상), 나머지 자리는 rare. 등급은 다시 뽑기로 안 바뀐다
  own: 3,               // 이미 가진 것(탄 효과·특수병)의 카드가 나올 가중치
  fxSwap: { w: 0.5, keep: 0 },   // 60절: 바꾼 새 효과는 버린 효과 레벨과 상관없이 Lv1부터(keep 0.5 → 0 — 0 + 카드 몫 1) · 44절: 탄 칸이 차도 새 탄 효과 카드가 나온다(무게 w) — 고르면 가진 효과 하나와 바꾸고, 새 효과는 버린 효과 Lv × keep(내림)에서 +1
  fxLocked: 0.5,        // 39.7: ★로 아직 안 연 탄(판 안에서는 나온다)의 새 효과 카드 가중치
  reroll: 1,            // 판마다 다시 뽑기 횟수(대왕을 잡을 때마다 +1)
  rerollReset: 10,      // 56절: 보스 이만큼마다 다시 뽑기를 reroll(+ 재굴림 주사위 n)으로 새로 채운다 — 남은 것은 사라진다(예전엔 판 끝까지 쌓였다)
  curse: { p: 0.18, mul: 1.25, more: 2, from: 2 },   // 위험한 계약: from번째 보스 뒤부터 p 확률로 한 장 — 다음 구간 위협 ×mul, 대신 카드 more장 더
  relicMax: 5,          // 한 판 유물 수(예전 3)
  relicFrom: 3,         // 이 구간부터 정예·대왕 보스 뒤에 유물(예전 6 — 대왕만)
  pouch: 3,             // 넓은 탄낭의 슬롯 — 58절: 4 → 3(탄 효과 둘이 곱으로 더 붙어 다른 유물보다 훨씬 셌다)   // 예전 3 — 증원 카드가 없어 대신 쪽도 없다
  // 특수병 위력(쉽게 쓰러지는 만큼 세게): dmg 배수 × (1 + lv·(레벨 − 1)). 의무병은 레벨마다 좀비·보스에게 잃는 병사 ÷(1 + med·레벨), 회복 +50%
  sp: { sniper: { dmg: 2.2, lv: 0.45 },   // 74절(66.3): 규칙 5(저격에 탄 효과)로 저격 몫이 커져 3 → 2.2
   // 56절: 0.72 → 0.45(사람 판 v2.45.0 — 저격수 Lv16이 피해 32%, 예전 판 67% · 늦은 보스전 1~3초. 레벨마다 로켓 0.062 · 화염 0.31보다 훨씬 가팔랐다. 봇 저격 빌드 12.3 → 11.9(0.3) — 봇은 손실로 끝나 거의 그대로)
        rocket: { dmg: 0.8, lv: 0.062 }, flame: { dmg: 2, lv: 0.31 } },   // 33절: 로켓 1 → 0.8(높은 레벨에서 피해 몫 46% — 화면을 덮었다)   // lv: 레벨(−1)마다 위력 +이만큼(깊이 보상 deep()을 없애며 Lv5 값이 그대로이도록 deep(4)/4 ≈ 2.05배)
  med: 0.048,           // 의무병 레벨마다 좀비·보스에게 잃는 병사 ÷(1 + med × 레벨)(깊이 보상을 없애며 Lv5 값이 그대로이도록 올렸다)
  spBoss: 0.06,         // 특수병 레벨 1당 보스전 추가 피해 한도(예전 0.02)
  spCrate: 0.1,   // 58절: 0.3 → 0.1(저격류는 장애물에 작게 — 사람 판 저격수 Lv16 한 발이 상자를 바로 녹였다)   // 37절: 개편 판 저격수가 상자·철창을 칠 때 몫(저격은 한 발이 커서 그대로면 상자가 바로 녹는다)
  rocket: { cd: 0.6, speed: 55, wallZ: 26, wall: 1.5, crate: 1.5, twin: 0.6, fire: { w: 1, T: 1.2, d: 0.25 } },   // fire: 불씨 로켓(Lv10)의 불 지대 — 폭 반경×w, T초, 초당 로켓 피해×d(34절: 예전 1.6·2·0.4)   // twin: Lv5 쌍발의 둘째 로켓 피해 몫(33절 — 예전 1)   // 64절: wall 3 → 1.5(Lv5 로켓병이 벽에 분대 화력의 3.6배 → 1.8배 — 단단한 벽이 0.5초에 녹았다)
  wall: { from: 6, cut: 0.6, lo: 0.05 },   // cut 0.5 → 0.6(20.1 뒤 — 25구간~ 벽 파괴율이 40%로 내려갔다)
  perfect: 0.5, close: 1 / 3,   // 74절: 완벽한 보스전(한 명도 안 잃음)이면 그 보스 코인 × perfect 더 · 아슬아슬 = 병력이 들어선 때의 close 아래로 줄고도 잡았다(붙기만 한 것은 처음 판의 2/3가 그래서 안 센다)
  bossHp: { from: 7, base: 1.8, k: 0.25, max: 5, king: 1.5, hard: 1.15 },   // 74절: 7구간부터 ×1.8 + 구간마다 0.25(20구간부터 ×5) · 정예 ×1.15 · 대왕 ×1.5 — 보스 체력 = 골든 패스 화력 × 12~14초 × 이 배수(빌드가 골든 패스의 3~4배라 7~23구간 보스전이 3초였다)   // king: 대왕 체력 ×(23.4 — 문턱 셋을 지나며 특수 패턴 넷을 다 보여 주려면 대왕전 12~18초가 필요하다)   // 개편 판 보스 체력 덧배수 = min(max, 1 + k × (구간 − from + 1)). 보스전이 3초 안팎(후반 0.5초)으로 끝났던 진짜 까닭은 18구간쯤부터 골든 패스가 무너진 것(20.1) — 고친 뒤 보스전이 6~12초라 k = 0(손잡이만 남김)
  narrow: 1.4,          // 개편 판 분대 몸 반지름 상한(보통 2.4 — 몸 폭 4.8m가 세 칸 길(3.3m)에 안 들어갔다. 1.4면 맞는 폭 ±1.28m — ENDGAME.md 20.2)
  bossPat: { order: ['slam', 'volley', 'line', 'charge', 'wide'], phase: [0.75, 0.5, 0.25], calm: 0.8, first: 0.2, stagger: 0.6, slam2: 1.25, cdFloor: 0.6 },   // 보스 패턴 배정(ENDGAME.md 23절): 1바퀴 순서(order) · 대왕 문턱(phase — 체력 비율) · 문턱 뒤 숨 고르기 calm초 · 새 패턴은 그 뒤 first초 · 두 특수 패턴은 stagger초 안에 함께 시작하지 않는다 · 둘이 켜지면 바탕 내려찍기 간격 ×slam2 · 다시 쓰기 하한 = 원래 cd × cdFloor   // 보스 패턴 수(BOSS_PAT)   // 개편 판 벽·장갑문 체력 ×(위협 배수 / from구간의 위협 배수)^−cut(lo 아래로는 안 내려간다) — 위협 곡선을 덜 따라간다(ENDGAME.md 20절)   // 개편 판 로켓병(ENDGAME.md 20절): 간격 ×cd, 날아가는 속도(m/s — 보통 30), 분대 통로를 막은 벽이 wallZ m 안이면 무리보다 먼저, 벽·장갑문 피해 ×wall
  spBack: 0.5,          // 쓰러진 특수병은 다음 구간에 이 몫의 레벨로 돌아온다(내림, 최소 Lv1)
};
export const RARITY = ['', '일반', '희귀', '전설'];
/* 개편 판 보스 패턴(ENDGAME.md 20절): 내려찍기·졸개 소환에 더해 보스마다 몇 개를 더 쓴다. 어느 것을 쓰는지는 시드·구간으로 정해진다(core.bossPats).
   보통 보스 n[''], 정예 n.hard, 대왕 n.super개, more구간부터 하나 더. from구간 전 보스는 없다. cd: 다시 쓰기까지 초(첫 번째는 first초 뒤) [수치는 초안]
   - volley 독침 세례: 보스가 독침 n발을 gap초마다 그때 분대가 선 자리에 던진다(내려찍기 예고 중에는 던지지 않는다 — 피할 곳이 남게). 맞으면 병력의 hit(길 독침 좀비의 30%보다 작게)
   - wide 넓은 내려찍기: 내려찍기 두 번에 한 번은 세 칸 중 두 칸을 한꺼번에(예고는 피하는 데 드는 시간 + pad초)
   - double 연속 내려찍기: 내려찍은 뒤 then초 만에 지금 선 칸을 한 번 더(예고 시간은 공정성 규칙 그대로)
   - charge 돌진: warn초 숨을 고른 뒤 dash초 동안 dist m 뛰어든다(분대에 닿기 전에서 멈춘다)
   - line 좀비 장벽: 길을 가로지르는 졸개 n마리 줄(빈틈 하나 — 분대가 없는 쪽), 체력은 소환 졸개 × hp */
/* 23절: 배우는 패턴은 다섯(slam 내려찍기 + 특수 넷). 연속 내려찍기(double)는 따로 배울 패턴이 아니라 내려찍기의 간격 단축 강화판(up 1)이다.
   강화(up — 비트): 1 간격 단축(gap) · 2 범위 확대(range) · 3 둘 다. 강화해도 지키는 것: 장벽 빈틈 gap m · 돌진 숨 고르기 warn초 · 넓은 내려찍기의 안전 칸 하나
   - slam: 간격 = 0.3초(then) 뒤 지금 선 칸을 한 번 더(예전 double) · 범위 = 띠가 칸 경계를 ext m 넘는다(예고는 공정성 규칙이 넓어진 거리로)
   - volley: 간격 = gap2초 간격·다시 쓰기 cd2초 · 범위 = n2발, 떨어지는 폭 ×r2
   - line: 간격 = 다시 쓰기 cd2초 · 범위 = 줄 둘(앞뒤 row2 m), 빈틈은 서로 옆 칸
   - charge: 간격 = 다시 쓰기 cd2초 · 범위 = dist2 m
   - wide: 간격 = 두 번에 한 번 → 매번 · 범위 = 넓게 찍은 뒤 안전 칸이 반대쪽으로 옮겨 then2초 뒤 한 번 더 */
export const BOSS_PAT = {
  slam: { name: '내려찍기', then: 0.3, ext: 0.5, text: () => '빨간 띠가 생긴 칸을 내려찍어요 — 옆 칸으로 비키세요' },
  volley: { name: '독침 세례', n: 3, gap: 0.7, cd: 6, first: 2.5, hit: 0.12, gap2: 0.5, cd2: 4.5, n2: 5, r2: 1.3, text: () => '독침을 잇달아 던져요 — 계속 움직이세요' },
  line: { name: '좀비 장벽', n: 7, hp: 1.2, gap: 2.8, cd: 7, first: 4, cd2: 5, row2: 4, text: () => '길을 가로지르는 졸개 줄 — 빈틈으로 빠지거나 쏴서 뚫으세요' },
  charge: { name: '돌진', warn: 1.0, dash: 0.35, minD: 4, cd: 6.5, first: 3.5, cd2: 4.5, ext2: 0.6, block: 0.08, blockStun: 0.6, push: 3, n: 6, n2: 9, hp: 0.8, hit: 0.2, miss: 0.4, near: 0.8,
    text: () => `주황 띠를 따라 돌진해요 — 그 전에 체력 ${Math.round(BOSS_PAT.charge.block * 100)}%를 깎으면 막아요 — 못 막겠으면 띠 밖으로` },   // 93절: 예전엔 1.5초 서 있다 2m만 뛰어 '공짜로 쏘는 때'였다. warn: 겨누기(분대가 선 칸 — 비키는 데 드는 시간이 길면 공정성 규칙만큼 늘린다) · dash: 들이받는 초(분대 앞까지 다) · minD: 이만큼 떨어져 있어야 시작 · ext2: 범위 확대면 띠가 칸 밖으로 · blockStun: 막으면 비틀(예전 1초) · push: 막으면 뒤로 밀려나는 m · hit: 받히면 병력 몫(바닥 BOSS_FLOOR.charge) · miss: 빗나가면 비틀 · near: 빗나간 뒤 분대 앞 이만큼에 남는다(붙으러 온다)   // stop: 돌진이 분대 앞 이만큼(m)에서 멈춘다(바로 붙지 않게) · 42절: 숨 고르기(warn) 동안 질주 좀비 n마리(범위 확대 n2)가 함께 나오고, 그동안 보스 최대 체력의 block을 깎으면 돌진을 막는다(비틀거림)
  wide: { name: '넓은 내려찍기', pad: 0.25, then2: 0.6, text: () => '세 칸 중 두 칸을 한꺼번에 내려찍어요 — 남은 가장자리 칸으로' },
  double: { name: '연속 내려찍기', then: 0.3, text: () => '내려찍은 뒤 지금 선 칸을 곧바로 한 번 더' },
  // 83절: 길의 것을 쓰는 보스(개편 판 13 · 18구간부터 — 배정표와 따로 얹는다, core TRAP3.bossRoll · bossFire)
  drumroll: { name: '드럼통 굴리기', text: () => '드럼통 셋을 굴려요 — 보스 가까이서 쏘아 터뜨리면 보스도 다쳐요' },
  // 보스 대결(battle/boss-duel.js): 보스마다 다른 싸움. 앞 줄은 네임드의 본싸움, 뒤 줄은 대왕이 더하는 연속기. do = 전투 중 한마디(할 일)
  rollcall: { name: '점호', do: '보초를 뚫어라', text: () => '얼어붙은 보초를 줄지어 불러요 — 다 뚫으면 보스가 무너져요' },
  split: { name: '분신', do: '진짜를 쏴라', text: () => '분신을 만들어요 — 공격을 준비하는 쪽이 진짜, 계속 맞히면 분신이 사라져요' },
  wall: { name: '벽 밀기', do: '지나갈 길을 찾아라', text: () => '벽이 밀려와요 — 빈 칸으로 가거나 금 간 벽을 부수고 지나가세요' },
  throw: { name: '불통 던지기', do: '불통을 쏴라', text: () => '불붙은 통을 굴려요 — 보스 가까이서 터뜨리면 보스도 다쳐요' },
  coal: { name: '석탄 던지기', do: '석탄을 쏴라', text: () => '불붙은 석탄을 퍼 던져요 — 보스 가까이서 터뜨리면 보스도 다쳐요' },
  march: { name: '행진 지휘', do: '악대를 뚫어라', text: () => '지휘봉을 흔들면 악대가 박자에 맞춰 다가와요 — 다 뚫으면 빈틈이 생겨요' },
  snowball: { name: '눈덩이 굴리기', do: '눈덩이를 부숴라', text: () => '눈덩이가 구를수록 커져요 — 작을 때 부수거나 옆으로 비키면 빈틈이 생겨요' },
  hug: { name: '껴안기', do: '비켜라', text: () => '내가 선 자리로 뛰어들어요 — 비키면 엎어져서 빈틈이 생겨요' },
  corner: { name: '몰아넣고 돌진', do: '빈 칸으로 — 돌진 대비', text: () => '한 칸으로 몰아넣은 뒤 곧바로 돌진해요' },
  patrol: { name: '교대 순찰', do: '빈 칸을 따라가라', text: () => '빈 칸이 한 칸씩 옮겨 가요 — 따라 걸으세요' },
  rewind: { name: '되감기', do: '순서를 거꾸로', text: () => '두 번 치고, 같은 자리를 거꾸로 한 번 더 쳐요' },
  forget: { name: '지우기', do: '자리를 기억해라', text: () => '경고가 먼저 지워져요 — 빈 칸을 기억했다가 피하세요' },
  overwork: { name: '과로', do: '계속 움직여라', text: () => '점점 빨라지는 다섯 번 — 다 피하면 보스가 지쳐요' },
  spotlight: { name: '조명', do: '밝은 칸으로', text: () => '밝은 칸이 안전해요 — 마지막 조명이 진짜예요' },
  firespray: { name: '불 뿌리기', text: () => '선 칸에 불을 뿌려요 — 바닥이 붉어지면 옆 칸으로' },   // 옛 저장(23절 전)의 보스만 — 지금은 내려찍기의 간격 강화판
};
/* 출격 보급품(무한모드 개편 판 — ENDGAME.md 27절): 출격 카드의 '함께 출격'에서 코인으로 사서 그 판에만 쓴다(출격하는 순간 코인이 빠지고 고른 것은 비워진다).
   men: 시작 병력 ×v · legend: 보스 뒤 첫 카드에서 강화가 있는 장 하나가 전설 · revive: 병력이 0이 되는 순간 한 번, 그 구간 바닥선의 v배로 되살아난다
   relic: 열린 유물 하나를 처음부터 쥐고 출발 [값은 초안 — 보스 30마리 판의 벌이가 4,800코인쯤] */
/* 보스 피해의 바닥(무한모드 개편 판 — ENDGAME.md 30절): 보스 공격은 지금 병력의 몫(밟기 12% · 내려찍기 25% · 독침 세례)이라 병력이 줄수록 덜 아파,
   이미 밀린 판이 한참 끌렸다. 그 구간 기준 병력(s.bossRef — 보스 앞에 도착할 것으로 본 병력)의 이 몫보다는 덜 잃지 않는다(병력이 기준의 절반쯤 넘으면 그대로) */
export const BOSS_FLOOR = { stomp: 0.04, slam: 0.1, spit: 0.04, charge: 0.08 };   // 0.06·0.15·0.06에서는 약한 빌드(정밀)가 빌드 균형 띠 밖으로 밀려 낮췄다
export const SUPPLY = {
  men: { name: '증원 부대', cost: 300, v: 1.5, text: () => `시작 병력 ×${SUPPLY.men.v}` },
  legend: { name: '전설 보급', cost: 800, text: () => '첫 보스 뒤 카드 하나가 전설' },
  revive: { name: '불굴 보급', cost: 1000, v: RT.supply, text: () => `전멸할 때 한 번 되살아나요` },
  relic: { name: '시작 유물', cost: 1500, text: () => '열린 유물 하나를 쥐고 출발' },
};
export const SUPPLY_IDS = ['men', 'legend', 'revive'];
/* 넉백(개편 판 보스): 붙은(clash) 동안 보스 최대 체력의 hp 몫을 깎으면 dist m 뒤로 튕겨 stun초 비틀거린다(걷기·내려찍기·패턴 멈춤) — 붙어도 쏘아서 떼어낼 수 있게 */
export const BOSS_KNOCK = { hp: 0.035, dist: 3, stun: 1 };
export const BOSS_PAT_IDS = ['slam', 'volley', 'line', 'charge', 'wide'];
export const BOSS_PAT_UP = { 1: '간격 단축', 2: '범위 확대', 3: '간격 단축 · 범위 확대' };
export const BOSS_PAT_UPTEXT = {
  slam: { 1: '내려찍은 뒤 지금 선 칸을 곧바로 한 번 더', 2: '빨간 띠가 칸 경계를 넘어 넓어요' },
  volley: { 1: '더 빨리, 더 자주 던져요', 2: '독침이 더 많고 넓게 떨어져요' },
  line: { 1: '졸개 줄이 더 자주 와요', 2: '졸개 줄이 두 겹 — 빈틈이 서로 옆 칸이에요' },
  charge: { 1: '더 자주 들이받아요', 2: '띠가 칸 밖으로 넓어요' },
  wide: { 1: '내려찍을 때마다 두 칸을 넓게', 2: '넓게 찍은 뒤 안전 칸이 반대쪽으로 옮겨 한 번 더' },
};
/* 72절: 2회차가 가르치는 개편 판(무한모드)의 것 — 2회차의 그 레벨 L에서 처음 나오고(그 레벨에 반드시 한 번 · 45m 앞에서 이름과 한 줄),
   그 레벨을 깨면 무한모드에도 나온다(store.learnedOf). 2회차를 다 깨면 무한모드는 예전 그대로, 2회차 레벨은 배운 것을 섞어 쓰고 3회차부터는 다 섞는다.
   길의 것(road)은 보통 레벨(쉼 L%5 = 1 · 어려움 · 매우 어려움 빼고)에 하나씩, 보스 패턴(boss)은 보스 레벨(5의 배수)에 하나씩 — 무한모드에서 처음 나오는 구간 순서.
   72.2 C 표에서 쉼 레벨(L11 · 26 · 31)에 걸린 셋을 보통 레벨로 옮기고 빠져 있던 도약 좀비 · 게이트 도둑을 넣었다(72.5) */
export const LEARN = {
  drum: { L: 2, name: '폭발 드럼통', text: () => OBSTACLES.drum.text() },
  fork: { L: 3, name: '갈림길', text: () => '벽 숫자를 보고 골라요 — 위험한 쪽에 보상 상자가 있어요' },
  door: { L: 4, name: '장갑문', text: () => OBSTACLES.door.text() },
  gaunt: { L: 7, name: '함정 길', text: () => '톱날 바로 뒤에 게이트가 있어요 — 톱날은 좀비도 베어요' },
  pad: { L: 8, name: '가속 발판', text: () => '밟으면 앞으로 빨라져요 — 오르기 전에 자리를 잡아요' },
  bomb: { L: 9, name: '자폭 좀비', text: () => '닿으면 터져요 — 멀리서 쏘면 좀비만 다쳐요' },
  shield: { L: 12, name: '방패 정예', text: () => OBSTACLES.shield.text() },
  roll: { L: 13, name: '굴러오는 드럼통', text: () => '드럼통이 굴러와요 — 좀비 무리 속에서 터뜨려요' },
  rush: { L: 14, name: '가속 몰이', text: () => '게이트가 빠르게 이어져요 — 한 번에 옆 칸까지만 옮겨요' },
  cart: { L: 17, name: '수레 좀비', text: () => '쓰러지거나 닿으면 터져요 — 멀리서 쏴요' },
  fire: { L: 18, name: '길의 불', text: () => '밟으면 병력이 줄어요 — 좀비도 타요' },
  maze: { L: 19, name: '칸막이 미로', text: () => '칸막이가 길을 나눠요 — 초록으로 열린 곳에서만 건너요' },
  leap: { L: 22, name: '도약 좀비', text: () => '웅크렸다가 뛰어들어요 — 웅크리면 옆으로 비켜요' },
  heal: { L: 23, name: '치유 좀비', text: () => '둘레 좀비의 체력을 채워요 — 먼저 쏴요' },
  rock: { L: 24, name: '낙석', text: () => '그림자 자리에 돌이 떨어져요 — 옆 칸으로 비켜요' },
  hide: { L: 27, name: '늦게 보이는 길', text: () => '위험한 쪽 숫자가 늦게 보여요 — 대신 보상이 커요' },
  luck: { L: 28, name: '행운 길', text: () => '? 상자 셋 중 하나만 열려요 — 꽝도 있어요' },
  firez: { L: 29, name: '불 좀비', text: () => '지나간 자리에 불이 남아요 — 불길 옆으로 비켜요' },
  thief: { L: 32, name: '게이트 도둑', text: () => '좋은 게이트의 숫자를 빼앗아요 — 먼저 쏴요' },
  shutter: { L: 33, name: '셔터', text: () => '문이 잠깐씩 열려요 — 열릴 때 지나가거나 부숴요' },
  mole: { L: 34, name: '땅굴 좀비', text: () => '땅속에선 폭발만 통해요 — 흙이 들썩이면 비켜요' },
  mine: { L: 37, name: '지뢰 줄', text: () => '빈틈은 하나예요 — 좀비나 폭발로 먼저 터뜨려도 돼요' },
  wind: { L: 38, name: '옆바람 판', text: () => '바람이 옆으로 밀어요 — 반대쪽으로 버텨요' },
  cannon: { L: 39, name: '대포 좀비', text: () => '멀리서 포탄을 쏴요 — 빨간 고리가 생긴 자리에서 비켜요' },
  overlap: { L: 42, name: '겹침', text: () => '배운 함정이 둘씩 나와요 — 가까운 것부터 피해요' },
  ice: { L: 43, name: '얼음 좀비', text: () => '쓰러지면 둘레 좀비가 얼어요 — 언 좀비는 폭발에 깨져요' },
  volley: { L: 5, boss: true, name: BOSS_PAT.volley.name, text: () => BOSS_PAT.volley.text() },
  charge: { L: 10, boss: true, name: BOSS_PAT.charge.name, text: () => BOSS_PAT.charge.text() },
  line: { L: 15, boss: true, name: BOSS_PAT.line.name, text: () => BOSS_PAT.line.text() },
  wide: { L: 20, boss: true, name: BOSS_PAT.wide.name, text: () => BOSS_PAT.wide.text() },
  double: { L: 25, boss: true, name: BOSS_PAT.double.name, text: () => BOSS_PAT_UPTEXT.slam[1] },
  king: { L: 30, boss: true, name: '대왕 문턱', text: () => '체력 3/4 · 1/2 · 1/4마다 숨을 고르고 패턴을 바꿔요 — 숨 고를 때가 기회' },
  drumroll: { L: 35, boss: true, name: BOSS_PAT.drumroll.name, text: () => BOSS_PAT.drumroll.text() },
  firespray: { L: 40, boss: true, name: BOSS_PAT.firespray.name, text: () => BOSS_PAT.firespray.text() },
};
export const LEARN_IDS = Object.keys(LEARN);
/* 72절: 적 변이가 쓰는 것(그것을 배우기 전에는 그 변이가 안 나온다 — 무리 · 독안개 · 겹벽 · 톱날 길은 1회차가 가르친 것만 쓴다) */
export const MUT_NEED = { armor: 'shield', rush: 'leap', rage: 'volley', hurry: 'pad', night: 'hide', thieves: 'thief', rollroad: 'roll', fireroad: 'fire', minefield: 'mine', tunnel: 'mole' };
/* 2회차 레벨 L에서 새로 배우는 것(없으면 null) */
export const learnAtLevel = (L) => LEARN_IDS.find((id) => LEARN[id].L === L) || null;
/* 각성·숙련 배수(개편 판 — 18.4): Lv5까지 1, Lv6~10은 레벨마다 +15%(Lv10에 2차 진화), Lv10 위(숙련)는 레벨마다 +10% 더(BUILD.mastery — 21.10) — 곱하지 않고 더한다 */
/* 75절(66.6) 레벨 접기 — 개편 판: 카드 한 장이 표의 레벨을 FOLD 차례로 올린다(새 Lv1 · 2 · 3(진화) · 4 · 5 · 6(2차 진화) = 표 Lv1 · 3 · 5 · 7 · 8 · 10, 그 위는 +1).
   표 · 식은 그대로라 능력의 순서와 Lv5 · Lv10의 값이 안 바뀌고, 한 장의 몫만 커진다(Lv1 → 2차 진화가 카드 아홉 장 → 다섯 장). 화면은 lvShow로 새 레벨을 보인다 */
export const FOLD = [1, 3, 5, 7, 8, 10];
export const lvNext = (t) => { const x = Math.floor(t) || 0; for (const f of FOLD) if (f > x) return f; return x + 1; };
export const lvShow = (t) => { const x = Math.floor(t) || 0; if (x > FOLD[FOLD.length - 1]) return FOLD.length + (x - FOLD[FOLD.length - 1]); let n = 0; for (const f of FOLD) if (f <= x) n++; return Math.max(x > 0 ? 1 : 0, n); };
export const awk = (l) => 1 + BUILD.awk * (Math.min(Math.max(l, 5), 10) - 5) + BUILD.mastery * Math.max(0, l - 10);
/* 탄 효과의 값(개편 판 — ENDGAME.md 18.3~18.4): 레벨마다 정해진 능력(숫자만 오르는 레벨은 없다), Lv5가 진화, Lv6~10 각성(그 역할의 값 +15%씩, 구간 13부터),
   Lv10 2차 진화(evo2), 그 위는 숙련(+10%씩 — 21.10). 상한에 닿는 값은 넘친 몫을 다음 효과로(OVER). 수치는 모두 [초안].
   관통 — Lv1 뒤 좀비 1마리에 50% · Lv2 뒤 2마리 · Lv3 벽·장갑문 피해 +50% · Lv4 일직선 전부 · Lv5 뚫을 때마다 다음 대상 피해 +20% · Lv10 벽을 뚫고 벽 뒤 좀비도 맞는다
   작렬 — Lv1 둘레 1m에 40% · Lv2 반경 1.5m · Lv3 둘레 피해 60% · Lv4 반경 2m · Lv5 처치된 좀비도 터진다(연쇄) · Lv10 연쇄 폭발이 벽·보스에도 든다
   속사 — Lv1 총알 피해 +10% · Lv2 쏘는 속도 +10% · Lv3 보스에게 +30% · Lv4 쏘는 속도 +10% 더 · Lv5 3초 계속 쏘면 과열(피해 ×1.5) · Lv10 과열 중 총알이 둘로 갈라진다
   빙결 — Lv1 0.8초 동안 25% 느리게 · Lv2 35% · Lv3 느려진 좀비에게 잃는 병사 −20% · Lv4 1.5초 · Lv5 느려진 좀비가 죽으면 둘레도 느려진다 · Lv10 느려진 채 3초가 지나면 1초 얼어붙는다(보스 제외)
   (빙결의 '언 적이 받는 총알 피해 증폭'은 없앴다 — 한 방의 주범). pow: 화력으로 어림한 값(think 점수용 — 위협 식에는 안 든다) */
export const FX_CHAIN = 0.5;      // 작렬 Lv5: 터지는 좀비가 둘레에 주는 몫(그 좀비 체력의 이만큼) — 측정으로 0.3 → 0.5
export const FX_HEAT = 3;         // 속사 Lv5: 이 초 동안 계속 쏘면 과열
export const FX_FREEZE = { after: 3, T: 1 };   // 빙결 Lv10: 느려진 채 after초가 지나면 T초 얼어붙는다
/* 91절: 빙결탄에 맞은 보스(개편 판) — 걸음과 공격 간격(내려찍기 · 특수 패턴 다시 쓰기)이 느려지는 몫의 k배만큼 느려진다(예고 길이는 그대로) */
export const FROST_BOSS = { k: 0.5 };
/* 91절: 관통 · 빙결 Lv3+의 보스 피해 몫(× 각성 배수 a) — 둘은 보스전에 더하는 것이 없어 속사(보스 ×1.3a) · 작렬보다 1~3구간 짧았다 */
export const FX_BOSS = { pierce: 0.3, frost: 0.6 };
/* 넘침 전환(ENDGAME.md 21.10) [초안]: 상한에 닿은 넘친 몫(over — 그 값의 단위)을 다음 효과로 바꾸는 비율.
   관통: 뒤 몫 100% 넘친 1당 뚫을수록 +ramp·벽 ×+wall / 작렬: 반경이 각성으로 (1 + grow·(a−1))배 커지다 rMax m에서 멈추고 넘친 1m당 둘레 +splash·유폭 +chain /
   속사: 쏘는 속도가 각성으로 커지다 rMax배에서 멈추고 넘친 1당 피해 +dmg·과열 +heat / 빙결: 느려짐·잃는 병사 감소가 넘친 1당 느려지는 시간 +T초(tMax까지), 그 위 1초당 얼음 폭탄(제 체력의 shatter) */
export const OVER = {
  pierce: { ramp: 0.4, wall: 0.5 },
  burst: { grow: 0.25, rMax: 3, splash: 0.3, chain: 0.2 },
  rapid: { grow: 0.2, rMax: 1.6, dmg: 0.5, heat: 0.3 },
  frost: { T: 2, tMax: 4, shatter: 0.25 },
  shock: { nMax: 6, per: 0.3 },        // 전격: 튀는 몫 100% 상한 → 넘친 per당 튀는 수 +1(nMax까지)
  acid: { stackMax: 30, T: 2 },        // 부식: 겹 상한(Lv2 15 · 각성으로 늘다 stackMax에서 멈춤) → 넘친 1당 지속 +T/10초
  cure: { pMax: 0.4, cap: 0.3 },       // 치료: 확률 40% 상한 → 넘친 몫 1당 구간 상한 +cap(B(k) 배수) — 58절: 20% · +1 → 40% · +0.3
};
/* 24절 새 탄의 상수 [초안]: 전격 — 튀는 거리 r(Lv3 r3) · 뇌운 간격 boltCd초·반경 boltR m(총알 1초 피해만큼) /
   부식 — 지속 T초 · 보스 겹당 받는 총알 피해 +boss(겹 15까지) · 녹아내림 문턱 melt(체력 몫) · 산성 웅덩이 poolT초·반경 poolR m /
   치료 — 구간 상한 = B(k) × cap · 보스 뒤 몫 boss · 거구 brute배 */
export const FX_NEW = { shock: { r: 3, r3: 4.5, boltCd: 2, boltR: 2 }, acid: { T: 4, boss: 0.01, melt: 0.2, poolT: 2, poolR: 1.6 }, cure: { cap: 0.75, boss: 0.5, brute: 3, unit: 0.025 } };   // unit: 치료 한 번에 합류하는 병력 = B(k) × unit(최소 1). 58절: unit 0.005 → 0.025 · cap 0.25 → 0.75(봇 판 구간마다 병력의 0.5% 안팎 — 의미가 없었다)
export function fx2Val(id, lv) {
  const A = AMMO[id];
  const L = Math.max(1, Math.floor(lv) || 1);
  const l = Math.min(BUILD.evo, L);   // 정해진 능력은 Lv5까지, 그 위는 각성 배수 a
  const a = awk(L);
  const evo = l >= BUILD.evo, evo2 = L >= 10;
  if (!A) return {};
  const r3 = (x) => Math.round(x * 1000) / 1000;
  // 넘침 전환(21.10): 상한에 닿는 값은 넘친 몫(over)을 정해진 다음 효과로 넘긴다 — 레벨이 오르면 어떤 값이든 늘 오른다
  if (A.pierce) {
    const raw = 0.5 * a, over = Math.max(0, raw - 1);   // 뒤 좀비 몫 상한 100% → 넘친 몫은 뚫을수록(ramp)·벽 피해로
    return { pierce: Math.min(1, raw), n: l >= 4 ? 99 : l >= 2 ? 2 : 1, wall: r3((l >= 3 ? 1.5 : 1) + OVER.pierce.wall * over), ramp: r3((evo ? 0.2 * a : 0) + OVER.pierce.ramp * over), over: r3(over), evo, evo2, a };
  }
  if (A.splash) {
    const r0 = l >= 4 ? 2 : l >= 2 ? 1.5 : 1, rRaw = r0 * (1 + OVER.burst.grow * (a - 1)), over = Math.max(0, rRaw - OVER.burst.rMax);   // 반경은 각성으로 커지다 3m에서 멈추고 → 둘레 피해·유폭으로
    return { splash: r3((l >= 3 ? 0.6 : 0.4) * a + OVER.burst.splash * over), r: r3(Math.min(OVER.burst.rMax, rRaw)), chain: evo ? r3(FX_CHAIN * a + OVER.burst.chain * over) : 0, over: r3(over), evo, evo2, a };
  }
  if (A.chain) {   // 전격(24절): 튀는 몫 → 상한 100%면 튀는 수로
    const raw = (l >= 4 ? 0.6 : 0.4) * a, over = Math.max(0, raw - 1);
    const n = Math.min(OVER.shock.nMax, (l >= 2 ? 2 : 1) + Math.floor(over / OVER.shock.per));
    return { chain: r3(Math.min(1, raw)), n, r: l >= 3 ? FX_NEW.shock.r3 : FX_NEW.shock.r, conduct: evo, bolt: evo2, over: r3(over), evo, evo2, a };
  }
  if (A.acid) {   // 부식(24절): 겹당 초당 총알 피해의 dot, 겹 상한 → 지속 시간으로
    const sRaw = (l >= 2 ? 15 : 10) * (1 + 0.5 * (a - 1)), over = Math.max(0, sRaw - OVER.acid.stackMax);
    return { dot: r3(A.acid * a), max: Math.floor(Math.min(OVER.acid.stackMax, sRaw)), T: r3(FX_NEW.acid.T + (OVER.acid.T / 10) * over), wall: l >= 3 ? 2 : 1, arm: l >= 4, melt: evo, pool: evo2, over: r3(over), evo, evo2, a };
  }
  if (A.cure) {   // 치료(24절): 처치한 일반 좀비가 p 확률로 병력 +1, 확률 상한 → 구간 상한으로
    const pRaw = (l >= 4 ? 0.2 : l >= 2 ? 0.15 : A.cure) * a * (evo2 ? 1.5 : 1), over = Math.max(0, pRaw - OVER.cure.pMax);   // 58절: 4 · 6 · 8% → 10 · 15 · 20%
    return { p: r3(Math.min(OVER.cure.pMax, pRaw)), gate: l >= 3 ? 1.25 : 1, brute: l >= 4 ? FX_NEW.cure.brute : 1, mass: evo, cap: r3(FX_NEW.cure.cap * (evo2 ? 1.5 : 1) + OVER.cure.cap * over), over: r3(over), evo, evo2, a };
  }
  if (A.slow) {
    const sRaw = (l >= 2 ? 0.35 : 0.25) * a, lRaw = l >= 3 ? 1 - 0.2 * a : 1;
    const over = Math.max(0, sRaw - 0.85) + Math.max(0, 0.4 - lRaw);   // 느려짐 85%·잃는 병사 −60% 상한 → 느려지는 시간(4초까지) → 얼음 폭탄(닿으면 터짐)
    const tRaw = (l >= 4 ? 1.5 : 0.8) * a + OVER.frost.T * over, T = Math.min(OVER.frost.tMax, tRaw);
    return { slow: Math.min(0.85, sRaw), T: Math.round(T * 100) / 100, loss: l >= 3 ? Math.max(0.4, lRaw) : 1, shatter: r3(OVER.frost.shatter * Math.max(0, tRaw - OVER.frost.tMax)), over: r3(over), spread: evo, evo, evo2, a };
  }
  const rRaw = (l >= 2 ? 1.1 : 1) * (l >= 4 ? 1.1 : 1) * (1 + OVER.rapid.grow * (a - 1)), over = Math.max(0, rRaw - OVER.rapid.rMax);   // 쏘는 속도 +60% 상한 → 총알 피해·과열 배수로
  const rate = Math.min(OVER.rapid.rMax, rRaw);
  const dmg = r3(1 + 0.1 * a + OVER.rapid.dmg * over);
  const boss = l >= 3 ? r3(1 + 0.3 * a) : 1, heat = evo ? r3(1 + 0.5 * a + OVER.rapid.heat * over) : 1;
  return { dmg, rate: r3(rate), boss, heat, over: r3(over), pow: r3(dmg * rate * (1 + (boss - 1) * 0.2) * (1 + (heat - 1) * 0.4)), evo, evo2, a };
}
export const FX_EVO = { pierce: '가속 관통', burst: '유폭', rapid: '과열', frost: '번지는 얼음', shock: '전도', acid: '녹아내림', cure: '연쇄 소멸' };
export const FX_EVO2 = { pierce: '벽 너머 관통', burst: '큰 유폭', rapid: '쌍갈래 과열', frost: '얼어붙는 얼음', shock: '뇌운', acid: '산성 웅덩이', cure: '큰 소멸' };
const FX_EVO2_TEXT = { pierce: '벽을 뚫고 벽 뒤 좀비도 맞아요', burst: `거구 · 정예가 죽으면 드럼통처럼 터져요(${OBSTACLES.drum.r}m)`, rapid: '과열 중 총알이 둘로 갈라져요', frost: `느려진 채 ${FX_FREEZE.after}초가 지나면 ${FX_FREEZE.T}초 얼어붙어요(보스 제외)`,
  shock: `${FX_NEW.shock.boltCd}초마다 가장 촘촘한 무리에 벼락(총알 1초 피해만큼)`, acid: `무너진 벽·죽은 거구 자리에 ${FX_NEW.acid.poolT}초 동안 부식 지대`, cure: '치료 몫 ×1.5 · 구간 상한 ×1.5' };
export function fx2Text(id, lv) { return fx2Base(id, lv) + (fx2Val(id, lv).evo2 ? ` · ${FX_EVO2_TEXT[id]}` : ''); }
function fx2Base(id, lv) {
  const v = fx2Val(id, lv);
  const l = Math.min(BUILD.evo, Math.max(1, lv | 0));
  const e = v.a > 1 ? `레벨 보너스 +${apc(v.a - 1)}% · ` : '';   // 36절: 진화 이름을 빼고 효과만(아래 글이 진화가 하는 일을 쓴다)
  const mx = v.over > 0 ? '(최대)' : '';   // 넘침 전환(21.10): 상한에 닿은 값에 '(최대)' — 넘친 몫은 다음 효과로 간다
  if (v.pierce) return e + `뒤의 좀비 ${v.n > 2 ? '일직선 전부' : v.n === 2 ? '둘' : '하나'}에 ${apc(v.pierce)}%${mx}${v.wall > 1 ? ` · 벽·장갑문 +${apc(v.wall - 1)}%` : ''}${v.ramp ? ` · 뚫을 때마다 다음 +${apc(v.ramp)}%` : ''}${l >= 3 ? ` · 보스 피해 +${apc(FX_BOSS.pierce * v.a)}%` : ''}`;
  if (v.splash) return e + `둘레 ${v.r}m${v.r >= OVER.burst.rMax ? '(최대)' : ''}에 ${apc(v.splash)}%${v.chain ? ` · 처치된 좀비도 터져요(${apc(v.chain)}%)` : ''}`;
  if (v.chain) return e + `맞은 좀비에서 ${v.r}m 안 ${v.n}마리까지 ${apc(v.chain)}%${mx} 튀어요${v.conduct ? ' · 사슬이 덧셈 칸에도 튀어 올려요' : ''}`;
  if (v.dot) return e + `맞을 때마다 부식 1겹(${v.T}초 · 최대 ${v.max}겹${v.over > 0 ? '(최대)' : ''}) — 겹마다 초당 총알 피해의 ${apc(v.dot * 10) / 10}%${v.wall > 1 ? ' · 벽·장갑문 부식 ×2' : ''}${v.arm ? ' · 장갑·방패도 제 피해' : ''}${v.melt ? ` · 15겹 쌓인 벽은 체력 ${apc(FX_NEW.acid.melt)}% 아래면 무너져요 · 보스는 겹마다 총알 피해 +${apc(FX_NEW.acid.boss)}%` : ''}`;
  if (v.p) return e + `좀비를 ${Number.isInteger(Math.round(10 / v.p) / 10) ? '' : '평균 '}${Math.round(10 / v.p) / 10}마리 잡을 때마다(${Math.round(v.p * 1000) / 10}%${mx}) 하나가 사람으로 돌아와 분대로 달려와요 — 한 번에 구간 기준 병력의 ${FX_NEW.cure.unit * 100}%만큼 병사가 늘어요(분홍 숫자) · 구간마다 기준 병력의 ${apc(v.cap)}%까지`   // 94절: 몇 마리마다 · 한 번에 얼마 · 어디에 보이나
    + `${v.gate > 1 ? ` · 덧셈 칸 쏘아 올리는 폭 +${apc(v.gate - 1)}%` : ''}${v.brute > 1 ? ` · 거구는 ×${v.brute}` : ''}${v.mass ? ' · 보스 졸개도 · 보스를 잡으면 그 구간 치료의 50% 더' : ''}`;
  if (v.slow) return e + `${v.T}초${v.T >= OVER.frost.tMax ? '(최대)' : ''} 동안 ${apc(v.slow)}%${v.slow >= 0.85 ? '(최대)' : ''} 느리게${v.loss < 1 ? ` · 느려진 좀비에게 잃는 병사 −${apc(1 - v.loss)}%` : ''}${v.spread ? ' · 느려진 좀비가 죽으면 둘레도 느려져요' : ''}${v.shatter ? ` · 느려진 좀비가 닿으면 터져요(제 체력의 ${apc(v.shatter)}%)` : ''} · 보스도 걸음과 공격이 ${apc(FROST_BOSS.k * v.slow)}% 느려져요${l >= 3 ? ` · 느려진 보스는 피해 +${apc(FX_BOSS.frost * v.a)}%` : ''}`;
  return e + `총알 피해 +${apc(v.dmg - 1)}%${l >= 2 ? ` · 쏘는 속도 +${apc(v.rate - 1)}%${mx}` : ''}${v.boss > 1 ? ` · 보스 +${apc(v.boss - 1)}%` : ''}${v.heat > 1 ? ` · ${FX_HEAT}초 계속 쏘면 과열 ×${v.heat}` : ''}`;
}
/* 본대 총 종류(#297): 기관단총(기존 저장 키 rifle) · 산탄총(shotgun) · 소총(기존 저장 키 marksman). 저격총은 특수병·영웅 전용. 출격 선택과 기존 해금·레벨 키는 유지한다.
   ★(총 카드·상자)은 셋이 같은 피해 배수(core WEAPON). 총 Lv(총마다 따로)은 탄과 같은 틀 — Lv1~5 정해진 능력, Lv6~10 각성(그 총의 값 +15%씩), Lv10 2차 진화, 그 위 숙련.
   gunVal(id, lv)가 그 레벨의 사격 규칙을 낸다(core fire·bulletsUpdate가 읽는다). 수치는 모두 [초안].
   - hz 초당 일제 사격 · pel 한 번에 쏘는 발 수 배수(소총 = core volleySize) · spread 퍼짐(분대 폭 R에 더하는 m) · range 사거리(m)
   - dmg 초당 피해 배수 · wall 벽·장갑문 · boss 보스(총알 몫) · near 산탄 감쇠가 시작되는 거리(그 뒤 range에서 fall까지 줄어든다)
   - aim 저격 조준 폭(R에 더하는 m — 그 안 가장 센 적을 노린다), thru 넘친 피해가 같은 줄 뒤로 이어 간다(관통 예산)
   - burst 소총 Lv5 '점사': every번째 일제 사격마다 피해 ×k(Lv10이면 그 사격이 관통 예산) · slug 산탄 Lv5: 맞힌 맨 앞 적을 m만큼 밀어낸다 · shard 산탄 Lv10: 부순 벽 뒤 4m에 벽 체력의 몫
   - head 저격 Lv5 '헤드샷': 맞은 뒤 체력이 이 몫 아래인 일반 좀비는 바로 쓰러진다 · pop 저격 Lv10: 쓰러뜨린 적이 터져 둘레 1.6m에 제 체력의 몫 */
export const GUNS = {
  rifle: { name: '기관단총', stars: 0, color: '#FFE38A', line: '빠른 연사 · 범용 기본 총', text: () => '사거리 30m · 어떤 적에게도 무난해요' },
  shotgun: { name: '산탄총', stars: 50, color: '#FF8A5B', line: '가까이 · 넓게 · 세게', text: () => '사거리 24m로 짧은 대신 한 발이 강해요 · 떼로 몰려오는 적에 유리' },
  marksman: { name: '소총', stars: 90, color: '#7FE3FF', line: '멀리 · 느리게 · 묵직하게', text: () => '사거리 40m로 긴 대신 천천히 쏴요 · 방패병과 거구에 유리' },
};
export const GUN_IDS = Object.keys(GUNS);
export const GUN_EVO = { rifle: '연사 강화', shotgun: '집중 산탄', marksman: '관통' };
/* 36절: 화면 글에는 이름 대신 무엇을 하는지(이름은 일시정지 칸 이름에만) */
export const GUN_EVO_TEXT = { rifle: '발사 위력과 연사 속도가 올라요', shotgun: '발사 위력 증가 · 탄 분포 폭 축소', marksman: '발사 위력 증가 · 관통' };
export const GUN_EVO2 = { rifle: '관통 연사', shotgun: '강화 산탄', marksman: '강화 관통' };
const GUN_EVO2_TEXT = { rifle: '발사 위력과 연사 속도 추가 증가 · 관통', shotgun: '발사 위력 추가 증가 · 집중 산탄', marksman: '발사 위력 추가 증가 · 관통 유지' };
/* 총의 바탕 수치(Lv1) — 봇으로 맞춘다(21.12). 산탄: 피해·퍼짐·사거리·감쇠(near m부터 range에서 fall까지)·벽 / 저격: 초당 발·조준 폭·피해·보스 */
export const GUNK = {
  shotgun: { dmg: 2, grow: 0.08, spread: 1.4, range: 24, near: 8, fall: 0.6, wall: 2.5, crate: 1.5 },   // 58절: 산탄/로켓류 — 벽·장갑문 ×2 → 2.5(Lv3 ×1.25), 상자·철창 ×1 → crate   // 48절 초반형: 바탕 1.5 → 2, 각성 몫 0.2 → grow(0.08)·(a−1) — 봇 16판 1~6구간 보스전 7.6 → 6.4초(소총 6.5), 31구간~ 11.4초(소총 9.9)   // 21.12: 1.4·22m·40%·×1.6이면 20.9구간(소총 29.4) — 1.6·24m·60%·×2로 28.4, 총 Lv 카드가 들어간 뒤 32.3(소총 27.5)이라 1.5·Lv4 감쇠 +2m로 28.3
  marksman: { hz: 3, range: 40, aim: 1.5, dmg: 0.5, lv: 0.08, awk: 0.6, head: 3, thru: 5, boss: 1.6, obst: 0.4, slope: 0.15 },   // 63절: slope — 총알은 쏠 때 표적이 있던 자리로 곧게(앞으로 1m에 옆 slope m까지, 따라가지 않는다 — 예전 43절 0.6으로 휘며 따라감), 그 기울기로 닿는 적만 노린다   // 58절: 저격류 — 장애물(벽·장갑문·상자·철창)에는 같은 화력의 소총 총알 × obst(총 Lv로 오른 피해 배수는 안 든다 — 좀비·보스 피해는 그대로)   // 48절 후반형: 피해 0.6 → 0.5 × (1 + lv·(Lv−1), Lv5까지) × (1 + awk·(각성 − 1)), 헤드샷 Lv head(3), 넘침 관통 Lv thru(5 — 진화)   // 21.12: 조준 ±2.5m·피해 ×1이면 37.5구간(너무 셌다) — ±1.5m·×0.6·보스 ×1.6으로 29.6
};
const gunCurves = Object.freeze({rifle:'uniform',shotgun:'pellets',marksman:'aimed'});
export function gunVal(id, lv) { return gunCurve(gunCurves[id] || 'uniform', lv); }

export function gunCurve(curve, lv) {
  const L = Math.max(1, Math.floor(lv) || 1), l = Math.min(BUILD.evo, L), a = awk(L);
  const evo = l >= BUILD.evo, evo2 = L >= 10;
  const r3 = (x) => Math.round(x * 1000) / 1000;
  if (curve === 'pellets') {
    const K = GUNK.shotgun, wRaw = (l >= 3 ? K.wall * 1.25 : K.wall) * (1 + 0.5 * (a - 1));
    return { hz: 4, pel: l >= 2 ? 3.75 : 3, pelMax: 36, spread: K.spread, range: K.range, near: l >= 4 ? K.near + 2 : K.near, fall: K.fall, dmg: r3(K.dmg + K.grow * (a - 1)), wall: r3(wRaw), crate: K.crate, boss: 1, slug: evo ? 0.6 : 0, shard: evo2 ? r3(0.3 * a) : 0, evo, evo2, a };
  }
  if (curve === 'aimed') {
    const K = GUNK.marksman;
    const hRaw = l >= K.head ? 0.2 + 0.1 * (a - 1) : 0, over = Math.max(0, hRaw - 0.5);   // 헤드샷(Lv3 — 48절) 문턱 50% 상한 → 넘친 몫은 피해로(21.10)
    const dmg = K.dmg * (1 + K.lv * (l - 1)) * (1 + K.awk * (a - 1)) * (1 + 0.5 * over);   // 48절 후반형: 처음엔 약하고 Lv마다 크게
    const ob = K.obst / r3(dmg);   // 58절: 총알 피해(dmg배)가 장애물에는 obst배로 — 화력 D의 obst만
    return { hz: r3(l >= 4 ? K.hz * 1.2 : K.hz), rounds: true, spread: 0, aim: l >= 2 ? K.aim + 1 : K.aim, slope: K.slope, range: K.range, thru: l >= K.thru, dmg: r3(dmg), wall: ob, crate: ob, obst: K.obst, boss: r3((l >= 3 ? K.boss + 0.3 : K.boss) + 0.3 * (a - 1)), head: r3(Math.min(0.5, hRaw)), pop: evo2 ? 0.5 : 0, over: r3(over), evo, evo2, a };
  }
  const hRaw = (l >= 2 ? 11 : 10) * (1 + 0.3 * (a - 1)), over = Math.max(0, hRaw - 18);   // 소총: 쏘는 속도 초당 18 상한 → 넘친 몫은 피해로
  return { hz: r3(Math.min(18, hRaw)), spread: l >= 3 ? 0.8 : 0.3, range: l >= 4 ? 35 : 30, dmg: r3(1 + over / 18), wall: 1, crate: 1, boss: 1, burst: evo ? { every: 4, k: r3(2 + 0.5 * (a - 1)), thru: evo2 } : null, over: r3(over), evo, evo2, a };
}
// Product-facing text: legacy gunCurve is retained for compatibility, not used as BR combat truth.
export function gunText(id, lv) {
  const L = Math.max(1, lv | 0), G=GUNS[id];
  if(!G)return '';
  if (id === 'shotgun') return G.text() + (L >= 10 ? ' · 위력 ×1.32 · 탄 분포 폭 ×0.79' : L >= 5 ? ' · 위력 ×1.16 · 탄 분포 폭 ×0.79' : '');
  if (id === 'marksman') return G.text() + (L >= 10 ? ' · 위력 ×1.24 · 관통' : L >= 5 ? ' · 위력 ×1.12 · 관통' : '');
  return G.text() + (L >= 10 ? ' · 위력 ×1.18 · 연사 ×1.22 · 관통' : L >= 5 ? ' · 위력 ×1.09 · 연사 ×1.11' : '');
}
/* 카드 등급 = 강화(개편 판 — ENDGAME.md 18.8): 일반은 레벨 +1, 희귀는 레벨 +1 + 그 대상(탄 효과·특수병)의 부가 능력, 전설은 레벨 +1 + 규칙을 바꾸는 능력(판 끝까지).
   같은 강화를 또 뽑으면 그 강화가 한 단계 세진다(수치 ×enhStr — 한 번 더 뽑을 때마다 +50%, 규칙형은 효과가 한 번 더 겹친다). 수치는 모두 [초안].
   B.enh[id] = { r: 희귀를 뽑은 수, l: 전설을 뽑은 수 } */
export const enhStr = (n) => 1 + 0.5 * Math.max(0, n - 1);
/* 전설 강화(ENDGAME.md 20절 — 가던 성장 길을 바꿀 만큼): 그 대상의 2차 진화(Lv10)를 레벨과 상관없이 바로 켜고, 핵심 수치 ×legK(n) = 1 + LEG × enhStr(n)
   (한 장 ×2, 두 장 ×2.5, 세 장 ×3). 대신 잘 안 나온다(BUILD.rare·tagRare) */
export const LEG = 1;
export const legK = (n) => (n > 0 ? 1 + LEG * enhStr(n) : 1);
const legX = () => `×${legK(1)}`;
/* 희귀 강화 글: k = 지금 세기(enhStr), k0가 있으면 '전 → 후'로(이미 가진 강화를 또 뽑는 카드) */
const r2 = (x) => Math.round(x * 100) / 100;
const ka = (f, k = 1, k0) => (k0 ? `${f(k0)} → ${f(k)}` : f(k));
export const ENH = {
  pierce: {
    rare: { name: '터지는 총알', v: 0.3, text: (k, k0) => `벽·장갑문에 박힌 총알이 터져 벽 피해 ${ka((x) => `+${apc(ENH.pierce.rare.v * x)}%`, k, k0)}` },
    legend: { name: '도탄', n: 3, reach: 12, side: 3, text: () => `벽·장갑문에 맞은 총알이 튕겨 나와 그 앞 좀비 ${ENH.pierce.legend.n}마리를 제 피해로 맞혀요` },
  },
  burst: {
    rare: { name: '불씨 폭발', t: 1.2, text: (k = 1, k0) => `폭발한 자리에 ${ENH.burst.rare.t}초 동안 불이 남아요${k0 || k > 1 ? ` · 불 세기 ${ka((x) => `×${r2(x)}`, k, k0)}` : ''}` },
    legend: { name: '블랙홀', pull: 1.4, mul: 1.6, text: () => `폭발이 두 배 넓이의 좀비를 가운데로 끌어모으고, 둘레 피해 ×${ENH.burst.legend.mul}` },
  },
  rapid: {
    rare: { name: '신바람', v: 1.25, T: 1.5, text: (k, k0) => `좀비를 잡으면 ${ENH.rapid.rare.T}초 동안 쏘는 속도 ${ka((x) => `+${apc((ENH.rapid.rare.v - 1) * x)}%`, k, k0)}` },
    legend: { name: '탄막 폭풍', text: () => `총알이 늘 둘로 갈라져요(둘째도 제 피해 — 총알 피해 ${legX()} 꼴) · 과열은 맞서자마자` },
  },
  frost: {
    rare: { name: '얼음 폭탄', v: 0.5, text: (k, k0) => `느려진 좀비가 닿으면 터져 둘레에 제 체력의 ${ka((x) => `${apc(ENH.frost.rare.v * x)}%`, k, k0)}` },
    legend: { name: '얼음 갑옷', v: 0.5, max: 0.75, text: () => `느려진 좀비는 닿으면 얼어 부서져요 — 잃는 병사 −${apc(ENH.frost.legend.v)}%` },   // 61절: 예전엔 0명(좀비 피해가 거의 안 들어왔다) → −v, 또 뽑으면 ×legK2(두 장 −75% — max에서 멈춘다)
  },
  sniper: {
    rare: { name: '사기 충전', v: 0.05, text: (k, k0) => `저격으로 잡으면 영웅 게이지 ${ka((x) => `+${apc(ENH.sniper.rare.v * x)}%`, k, k0)}` },
    legend: { name: '약점 표시', v: 0.5, T: 4, text: () => `저격당한 적은 ${ENH.sniper.legend.T}초 동안 모든 피해를 +${apc(ENH.sniper.legend.v)}% 받아요(보스도)` },
  },
  rocket: {
    rare: { name: '이어 터짐', v: 0.5, text: (k, k0) => `로켓이 한 번 더 터져요(피해 ${ka((x) => `${apc(ENH.rocket.rare.v * x)}%`, k, k0)})` },
    legend: { name: '집속탄', n: 5, v: 0.45, text: () => `로켓이 터지면 작은 폭탄 ${ENH.rocket.legend.n}개가 흩어져 터져요(하나에 ${apc(ENH.rocket.legend.v)}%)` },
  },
  flame: {
    rare: { name: '뜨거운 기운', v: 1.2, text: (k, k0) => `불 지대 위에 서 있으면 쏘는 속도 ${ka((x) => `+${apc((ENH.flame.rare.v - 1) * x)}%`, k, k0)}` },
    legend: { name: '불꽃 방패', v: 0.75, text: () => `불 지대 위에 서 있으면 좀비에게 닿아 잃는 병사 −${apc(ENH.flame.legend.v)}%` },
  },
  shock: {   // 24절 새 탄
    rare: { name: '정전기', n: 1, text: (k, k0) => `사슬이 튀는 좀비 수 ${ka((x) => `+${Math.round(ENH.shock.rare.n * x)}`, k, k0)}` },
    legend: { name: '감전', T: 1, text: () => `사슬에 맞은 좀비가 ${ENH.shock.legend.T}초 동안 멈춰요(보스 제외)` },
  },
  acid: {
    rare: { name: '진한 산', T: 6, text: (k, k0) => `부식이 ${FX_NEW.acid.T}초가 아니라 ${ka((x) => `${r2(ENH.acid.rare.T * x)}초`, k, k0)}가요` },
    legend: { name: '전염', r: 3, text: () => `부식된 좀비가 죽으면 둘레 ${ENH.acid.legend.r}m 좀비에게 부식이 그대로 옮아요` },
  },
  cure: {
    rare: { name: '연쇄 소멸', n: 2, text: (k, k0) => `거구·정예를 잡으면 치료 몫 ${ka((x) => `×${r2(ENH.cure.rare.n * x)}`, k, k0)} 더` },
    legend: { name: '큰 소멸', v: 0.05, text: () => `치료로 병사가 돌아올 때마다 영웅 게이지 +${apc(ENH.cure.legend.v)}%` },
  },
  rifle: {   // 총 강화(21.9) — 총 Lv 카드가 희귀·전설이면
    rare: { name: '확장 탄창', v: 1.15, text: () => '기관단총 연사 속도 +15%' },
    legend: { name: '집중 사격', step: 0.12, max: 0.8, text: () => '기관단총이 보스 또는 거대형 적을 맞히면 해당 공격 피해 +35%' },
  },
  shotgun: {
    rare: { name: '강화 산탄', v: 0.6, pel: 1.2, text: () => '산탄총 공격 위력 +20%' },
    legend: { name: '산탄 폭발', near: 8, r: 1.6, v: 0.6, text: () => '산탄총으로 적을 처치하면 처치 지점 주변 1.6m에 추가 폭발 피해' },
  },
  marksman: {
    rare: { name: '강화 탄약', v: 1.5, text: () => '소총 공격 위력 +14%' },
    legend: { name: '처치 폭발', v: 0.3, text: () => '소총으로 적을 처치하면 처치 지점 주변에 추가 폭발 피해' },
  },
  medic: {
    rare: { name: '숨 돌리기', v: 0.3, text: (k, k0) => `회복할 때마다 특수병의 다음 차례가 ${ka((x) => `${r2(ENH.medic.rare.v * x)}초`, k, k0)} 앞당겨져요` },
    legend: { name: '응급 수혈', v: RT.transfusion, text: () => `구간마다 한 번, 전투 손실 후 병력이 구간 시작의 ${apc(RT.transfusionThreshold)}% 미만이고 1명 이상이면 시작 병력까지 부족분의 ${apc(ENH.medic.legend.v)}%를 회복해요(회복 명부 한도)` },
  },
};
/* 특수병 Lv5 고유 능력(개편 판 — ENDGAME.md 18.3: 전문화 카드(둘 중 고르기)는 없어졌다). Lv1 합류, Lv2~4는 간격·피해, Lv5에 아래 능력 — Lv5가 상한(각성은 4단계) [수치는 초안]
   - sniper 거물 사냥: 보스·정예·거구·독침 좀비에게 저격 위력 ×v, 보스전 추가 피해 한도 +cap
   - rocket 쌍발: 한 번에 로켓 2발(둘째는 조금 늦게 같은 자리에)
   - flame 불바다: 불 지대 길이 ×v
   - medic 방역(55절 — 예전 소생 +30%p): Lv5 이상 의무병이 있으면 독안개를 한 단계 낮게 · 오염 웅덩이 손실 ×pool(core.mutWard — 58절: 독에만, 55절엔 변이 모두) */
/* 특수병 각성·2차 진화(개편 판 — 18.4): Lv6~9는 그 역할의 값(위력·회복) +15%씩(구간 13부터), Lv10은 아래 2차 진화, 그 위는 숙련(+4%씩) [수치는 초안]
   sniper 터지는 저격: 저격에 죽은 좀비가 터져 둘레에 제 체력의 v · rocket 불씨 로켓: 떨어진 자리에 불 지대 · flame 따라오는 불: 불 지대가 분대를 따라온다 ·
   medic 마지막 응급: 구간마다 한 번 전멸 직전에 병력이 그 구간 바닥선의 v로 돌아온다 */
export const SP_EVO2 = {
  sniper: { name: '터지는 저격', v: 0.5, text: () => `Lv6: 저격에 죽은 좀비가 터져 둘레 1.6m에 제 체력의 ${apc(SP_EVO2.sniper.v)}%` },
  rocket: { name: '불씨 로켓', text: () => 'Lv6: 로켓이 떨어진 자리에 불 지대가 남아요' },
  flame: { name: '따라오는 불', text: () => 'Lv6: 불 지대가 분대를 따라와요' },
  medic: { name: '마지막 응급', v: RT.medic, text: () => `Lv10: 구간마다 한 번, 전투 손실로 전멸할 때 그 구간 바닥선의 ${apc(SP_EVO2.medic.v)}%로 돌아와요` },
};
export const SP_EVO = {
  sniper: { name: '거물 사냥', v: 3, cap: 1, text: () => `Lv3: 보스·정예·거구·독침 좀비에게 저격 위력 ×${SP_EVO.sniper.v}, 보스전 추가 피해 한도 +${apc(SP_EVO.sniper.cap)}%` },
  rocket: { name: '쌍발', text: () => 'Lv3: 한 번에 로켓 2발을 쏴요' },
  flame: { name: '불바다', v: 2, text: () => `Lv3: 불 지대 길이 ×${SP_EVO.flame.v}` },
  medic: { name: '방역', pool: 0.5, text: () => `Lv3: 독을 막아요 — 독안개를 한 단계 낮게(1단계는 안 받아요), 오염 웅덩이에 잃는 병사 −${apc(1 - SP_EVO.medic.pool)}%` },   // 58절: 독(독안개 · 오염 웅덩이)에만 — 55절에는 변이 여섯 모두 한 단계 낮게   // 55절: 예전 '소생'(되살림 +30%p)
};
/* 개편 판에 더해지는 시너지(COMBOS와 같은 모양 — 앞 단계 판은 COMBO_IDS 여섯만 본다) */
Object.assign(COMBOS, {
  rapidRocket: { need: ['rapid', 'rocket'], name: '속사 포격', v: 0.7, g2: true, text: () => `로켓 쏘는 간격 ×${COMBO_V2.rapidRocket}` },
  burstFlame: { need: ['burst', 'flame'], name: '기름불', v: 0.5, r: 1.6, g2: true, text: () => `불 지대에서 죽은 좀비가 터져 둘레 ${COMBOS.burstFlame.r}m에 제 체력의 ${apc(COMBO_V2.burstFlame)}%를 줘요` },
  frostMedic: { need: ['frost', 'medic'], name: '응급 얼음', g2: true, text: () => `느려진 좀비에게 잃은 병사의 ${apc(COMBO_V2.frostMedic)}%는 바로 돌아와요` },
  // 24절 새 짝(특수병 셋이 둘째 짝을 받는다)
  shockRocket: { need: ['shock', 'rocket'], name: '폭풍 포격', g2: true, text: () => `로켓 폭발 안의 좀비(${COMBO_V2.shockRocket}마리까지)마다 사슬이 한 번씩 튀어요` },
  acidSniper: { need: ['acid', 'sniper'], name: '녹이는 저격', g2: true, text: () => `저격이 대상에 쌓인 부식의 ${apc(COMBO_V2.acidSniper)}%를 한 번에 터뜨려요` },
  cureMedic: { need: ['cure', 'medic'], name: '야전 병원', v: 0.5, g2: true, text: () => '의무병의 엄호로 접촉 손실을 줄여요' },
});
/* 개편 판의 시너지 = 짝 넷(탄 ↔ 특수병 — ENDGAME.md 18.3) + 영웅 짝(긴 나팔 그대로). 앞 단계 판은 COMBO_IDS 여섯 */
export const COMBO_IDS2 = ['pierceSniper', 'rapidRocket', 'burstFlame', 'frostMedic', 'rapidMungchi', 'shockRocket', 'acidSniper', 'cureMedic'];
/* 개편 판에서 더 세진 짝 시너지 수치(v2 — 없는 것은 v 그대로) */
export const COMBO_V2 = { frostSniper: 1.5, burstRocket: 1, rapidMungchi: 7, frostFlame: 0.75, pierceSniper: 0.5, rapidRocket: 0.85, burstFlame: 0.25, frostMedic: 0.5, shockRocket: 3, acidSniper: 0.5, cureMedic: 0.25 };   // 74절(66.5): 짝 여덟은 그대로 두고 약하게 — 물리 규칙이 그 몫을 맡는다
export const comboV = (id, g2) => (g2 && COMBO_V2[id] != null ? COMBO_V2[id] : COMBOS[id].v);
/* 짝 시너지의 글(개편 판은 v2 수치로) */
/* 93절: 예전엔 넷 밖의 짝이 모두 끝의 '언 적이 불 지대에서…'(얼음불) 글로 떨어졌다 — 개편 판 짝 여덟 중 일곱이 엉뚱한 글이었다.
   이제 v1 수치를 글에 박은 넷(얼음 조준 · 대폭발 · 긴 나팔 · 얼음불)만 v2 수치로 다시 쓰고, 나머지는 제 글(이미 COMBO_V2를 읽는다) */
const COMBO_TEXT_V2 = {
  frostSniper: (v) => `느려진 적에게 저격 위력 +${apc(v)}%`,
  burstRocket: (v) => `로켓 폭발 반경 +${v}m`,
  rapidMungchi: (v) => `돌격 나팔 ${HEROES.mungchi.skill.dur} → ${v}초`,
  frostFlame: (v) => `언 적이 불 지대에서 받는 피해 +${apc(v)}%`,
};
export function comboText(id, g2) {
  if (!g2 && id === 'pierceSniper') return '저격이 일직선 뒤 표적 하나를 더 뚫어요';   // 앞 단계 판은 뚫린 표적에도 제 위력(core: bldOf일 때만 ×0.5)
  if (!g2 || COMBO_V2[id] == null || !COMBO_TEXT_V2[id]) return COMBOS[id].text();
  return COMBO_TEXT_V2[id](COMBO_V2[id]);
}
/* 펫 자리(여러 마리 출격): n번째 자리를 여는 코인 — 첫 자리는 처음부터. 단계 3부터 = 덱의 지원 칸(STORY.md 4.1 — 그대로) */
export const PET_SLOTS = [0, 3000, 8000];

/* ---------- 동료 아홉(STORY.md 4 · PLAN.md 단계 3) ----------
   누구든 대장으로도 지원으로도 나간다 — 대장 키트는 HEROES, 지원 솜씨는 PETS(단계 4부터 아홉 모두). id는 그대로(옛 저장의 heroes · pets와 같은 id). 차례 = 합류 차례.
   kind: 결(공격 · 방어 · 운영) · join: 합류(1회차 그 레벨을 깨면 / 별) · lead · sup: 그 자리에 나갈 수 있나 */
export const MATES = {
  mungchi: { name: '뭉치', kind: '운영', join: { type: 'clear', L: 1 }, lead: true, sup: true },
  fox: { name: '모루', kind: '공격', join: { type: 'clear', L: 5 }, lead: true, sup: true },
  bori: { name: '보리', kind: '방어', join: { type: 'stars', n: 50 }, lead: true, sup: true },
  penguin: { name: '방울', kind: '공격', join: { type: 'clear', L: 14 }, lead: true, sup: true },
  nabi: { name: '나비', kind: '공격', join: { type: 'stars', n: 30 }, lead: true, sup: true },
  cat: { name: '쪽지', kind: '운영', join: { type: 'clear', L: 23 }, lead: true, sup: true },
  sprite: { name: '이슬', kind: '방어', join: { type: 'clear', L: 33 }, lead: true, sup: true },
  newt: { name: '영차', kind: '방어', join: { type: 'clear', L: 43 }, lead: true, sup: true },
  ...Object.fromEntries(MATES_DATA.filter(d=>progressOnlyJoin(d.joinKind)).map(d=>[d.key,{
    name:d.name,kind:HEROES[d.key].role,join:{type:d.joinKind},lead:d.lead,sup:d.support
  }])),
};
export const MATE_IDS = Object.keys(MATES);
/* 대장 키트(HEROES) · 지원 솜씨(PETS)가 있는 동료(합류 차례) — 단계 4부터 아홉 모두 */
export const LEAD_IDS = MATE_IDS.filter((id) => HEROES[id]);
export const SUP_IDS = MATE_IDS.filter((id) => PETS[id]);
/* 진행으로 합류한 동료(1회차 그 레벨을 깼거나 별을 모았다 — 지난 진행에도 소급). maxL = 1회차의 열린 가장 높은 레벨 */
export const matesEarned = (maxL, stars) => MATE_IDS.filter((id) => { const j = MATES[id].join; return j.type === 'stars' ? stars >= j.n : j.type === 'clear' && maxL > j.L; });
/* Player-facing requirements come from the same progression data as M02.
   MATES.join is the legacy save/import schedule, not a UI unlock source. */
for (const {key,joinKind,joinAt} of MATES_DATA) MATES[key].joinText =
  joinKind === 'clear' ? (HEROES[key].unlock.L === joinAt ? HEROES[key].unlock.text : `레벨 ${joinAt}을 깨면 합류`)
    : joinKind === 'stars' ? (HEROES[key].unlock.n === joinAt ? HEROES[key].unlock.text : `별 ${joinAt}개를 모으면 합류`)
    : HEROES[key].unlock.text;
/* 성(1~5 ◆): 성 s의 지원 세기 = 펫 Lv 2s. 성 올리기는 신호만 — STAR_SIG[s−1]이 s → s+1(모두 44) */
export const STAR_MAX = 5;
export const STAR_SIG = [5, 9, 13, 17];
export const starPetLv = (star) => Math.max(1, Math.min(PET_MAX_LV, 2 * (star | 0)));
/* 공명(STORY.md 4.5 — 5성 너머, 원정 판에만): n → n+1에 신호 resCost(n). sup: 지원 솜씨 확률 배율 몫 · lead: 대장 수치 배율 몫(공명 하나마다) · cut: 줄이는 몫의 끝 */
export const resCost = (n) => 10 + 2 * Math.max(0, n | 0);
export const RES = { sup: 0.1, lead: 0.1, cut: 0.9 };   // 잰 값(STORY.md 4.5 표 — tools/endless.mjs --res, 128판): 초안 0.03 · 0.02는 공명 20에서도 도달 구간이 잡음 안이었다
/* 무전탑 호출(STORY.md 4.6): 부품 parts → 동료 하나(아홉 가운데 고르게)의 신호 sig. pity번째 호출마다 '고르는 신호' pick을 더. 원정의 처음 닿는 바퀴도 고르는 신호 pick.
   pack: 부품 꾸러미(코인 → 부품, 출격 1번마다 per번까지 — 알 사기 자리). egg: 옛 알 하나 = 부품 몇 */
export const CALL = { parts: 10, sig: 3, pity: 10, pick: 5, pack: { coins: 600, parts: 10, per: 2 }, egg: 10 };

/* 2회차 장 끝 해금 시간표(STORY.md 9절 — 단계 2): 장 c(1~5)의 대왕을 2회차에서 깨면 열리는 것. 지금 조건(별 · 무한모드 기록 · 코인)도 그대로 두고 '먼저 닿는 쪽'으로 열린다.
   unl: 무한모드 단계 해금(2 = 탄 효과 · 3 = 유물) · ammo: 탄종(별 문턱 대신) · slots: 지원 칸 수 · soon: 아직 없는 것(단계 7 · 8) — 장 끝 보상 띠가 '열렸어요'라고 말하지 않는다.
   6장 끝 = 2회차 엔딩은 '전부'(최종 상한 · 화염병 · 유물 전부 · 최종 강화) — store.js가 따로 센다 */
export const CHAPTER_UNLOCKS = [
  null,
  { unl: 2, slots: 2 },
  { ammo: 'shock', soon: ['send'] },
  { unl: 3, soon: ['lab'] },
  { ammo: 'acid' },
  { ammo: 'cure', slots: 3 },
];

/* 지역 */
export const BIOMES = [
  { id: 'desert', name: '모래 고개', boss: { name: '우락이', kind: '모래 도깨비', title: '모래 고개의 골목대장', line: '내 방망이 맛 좀 볼래?' } },
  { id: 'snow', name: '눈보라 기지', boss: { name: '빙수', kind: '설인', title: '눈보라 기지의 털복숭이', line: '으슬으슬~ 꽁꽁 얼려 주마!' } },
  { id: 'city', name: '무너진 도시', boss: { name: '와장창', kind: '철거반장', title: '무너진 도시의 공사왕', line: '공사 중! 싹 다 밀어 버린다!' } },
  { id: 'forest', name: '버섯 숲', boss: { name: '뽀글이', kind: '왕버섯', title: '버섯 숲의 포자 군주', line: '포자 한 아름 받아라~!' } },
  { id: 'lava', name: '용암 협곡', boss: { name: '화르륵', kind: '용암 거인', title: '용암 협곡의 심장', line: '뜨거운 맛 좀 봐라!' } },
  { id: 'park', name: '한밤 놀이공원', boss: { name: '곰곰이', kind: '인형탈', title: '한밤 놀이공원의 인기 스타', line: '같이 놀자~ 안 놔줄 거야!' } },
];
/* 93절 세계관(플레이버 — 규칙은 안 바꾼다): 어느 날 좀비가 몰려와 여섯 지역을 차지했다. 지역마다 좀비 떼를 거느린 우두머리(보스)가 길을 막고 있고,
   숫자부대가 한 지역씩 되찾는다. 되찾은 마을에서는 의용군이 따라나서고(보급), 적정 병력보다 많은 병사는 그 마을에 남아 지킨다(정착 — 예전 '전역').
   town: 그 지역의 마을 · free: 되찾았을 때 한 줄 · back: 2바퀴부터(무한모드) 다시 몰려온 좀비 */
export const LORE = {
  title: '좀비에게 빼앗긴 세상 — 부대를 불려 되찾아라',
  prologue: '어느 날 좀비가 몰려와 세상을 차지했어요. 모래 고개부터 한밤 놀이공원까지 여섯 지역마다 좀비 떼를 거느린 우두머리가 길목을 막고 있어요.\n'
    + '남은 건 숫자부대뿐. 영웅과 병사들이 게이트로 부대를 불리고, 우두머리를 쓰러뜨려 한 지역씩 되찾아요.\n'
    + '되찾은 마을에서는 의용군이 따라나서고, 넘치는 병사는 그 마을에 남아 사람들을 지켜요.',
  settle: '마을에 정착',
  join: '의용군 합류',
  region: {
    desert: { town: '모래골', free: '모래골 사람들이 숨어 있던 우물가에서 나왔어요', back: '모래바람을 타고 좀비가 다시 모래 고개로 몰려와요' },
    snow: { town: '눈보라 기지', free: '눈보라 기지에 다시 불이 켜졌어요', back: '얼어붙은 좀비 떼가 기지 울타리를 다시 넘었어요' },
    city: { town: '옛 시가지', free: '옛 시가지 골목마다 사람들이 창문을 열었어요', back: '무너진 빌딩 사이로 좀비가 다시 쏟아져요' },
    forest: { town: '버섯골', free: '버섯골에 포자 안개가 걷혔어요', back: '포자를 먹은 좀비가 숲을 다시 덮었어요' },
    lava: { town: '협곡 대장간', free: '협곡 대장간의 풀무가 다시 돌아가요', back: '용암 냄새를 맡고 좀비가 협곡으로 돌아왔어요' },
    park: { town: '놀이공원 앞 마을', free: '놀이공원 불빛이 다시 마을을 비춰요', back: '한밤의 놀이공원에 좀비 퍼레이드가 다시 시작됐어요' },
  },
};
/* 보스 이름(정예 = 지역 안 5의 배수, 대왕 = 지역 끝 — core.js levelTag의 tag) */
export const BOSS_PREFIX = { hard: '정예', super: '대왕' };
export function bossNameOf(L, tag = '') { const b = biomeOf(L).boss; return (BOSS_PREFIX[tag] ? BOSS_PREFIX[tag] + ' ' : '') + (b ? b.name : '보스'); }
export function biomeOf(L) { return BIOMES[worldOf(L) % BIOMES.length]; }   // BT-C: c1.js 지역 배치(15 · 20 · 20 · 20 · 20 · 20)
