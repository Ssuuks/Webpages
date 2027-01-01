// 훈련소·출격 정비와 LLM 위키가 함께 사용하는 표시 원본. 전투 계산과 저장은 하지 않는다.
import { HEROES, PETS, BUILD, petP, tidy } from './roster.js';
import { heroGrowthRole, heroDps, attackForDps, GROWTH_PACE, MAX_GROWTH_BONUS_PCT, WORLD_UNIT_MM } from './battle/growth.js';
import { battle as alliedBattle, l2 as alliedL2 } from './catalog/battle-allies.js';
import { l2 as commonL2 } from './catalog/battle-common.js';
import { kitForMode, kitModLevel, RECOVERY_PEAK_NOTE } from './battle/content.js';

const heroKits = new Map(alliedBattle.filter(row => row.namespace === 'bhero').map(row => [row.id, row.data]));
const alliedEffects = new Map([...commonL2, ...alliedL2].filter(row => row.namespace === 'l2effect').map(row => [row.id, row.data]));
const alliedSupports = new Map(alliedBattle.filter(row => row.namespace === 'bsupport').map(row => [row.id, row.data]));
const alliedAbilities = new Map(alliedL2.filter(row => row.namespace === 'l2ability').map(row => [row.id, row.data]));
// Neutral basic hit at the same 100 current/peak troop reference in all roles;
// live damage changes with the actual squad, affinity and temporary modifiers.
/** 대장의 레벨별 기본 공격 수치(피해 · 간격 · 사거리)를 셈한다. */
export function heroBasicStats(id, level) {
  const kit = heroKits.get('bhero:' + id), attack = alliedAbilities.get(kit?.basic?.ability);
  if (!attack || attack.filter !== 'hostile' || !attack.attackType || !(attack.period.value > 0)) return null;
  const curve = kit.power?.attackScale;
  const i = Math.min(Math.max(1, Math.trunc(level) || 1), curve?.length ?? 1) - 1;
  const grade=curve?.[0]>0?curve[i]/curve[0]:1;
  return { power: attack.coefficient * attackForDps(heroDps({n:100,peak:100,captain:'bhero:'+id,grade}),attack), period: attack.period.value, range: attack.range.value };
}
// 화면의 수치는 소수 한 자리까지. 공격력만 두 자리다 — 0.29 → 0.32 같은 레벨 차이가 '0.3 → 0.3'으로 사라진다.
const rounded = digits => { const f = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: digits }); return { format: v => f.format(tidy(v)) }; };
export const statFormat = rounded(1);
export const powerFormat = rounded(2);
const modsById = new Map(alliedBattle.filter(row => row.namespace === 'bmod').map(row => [row.id, row.data]));
const atLevel = (values, lv) => values[Math.min(Math.max(1, Math.trunc(lv) || 1), values.length) - 1];
// 해당 타격 피해의 100% 추가 = 피해 2배
const hitBonus = factor => factor === 1 ? '피해 2배' : `피해 +${statFormat.format(factor * 100)}%`;
// 레벨 · 성마다 달라지는 값이 보이게 소수 한 자리까지
const per10 = perSecond => Math.round(tidy(perSecond * 100)) / 10;
// 좁은 목록에서는 같은 대상이 이어지면 이름을 한 번만 쓴다: '저격수 공격력 +13% · 속도 +15%'
const sameTarget = texts => texts.map((t, i) => { const who = t.match(/^(\S+) 공격/)?.[1]; return who && texts[i - 1]?.startsWith(who + ' 공격') ? t.slice(who.length + 1).replace(/^공격 속도/, '속도') : t; });
// 짤랑: 상자나 철창으로 차는 몫. 상자가 없는 마을 방어 설명에는 쓰지 않는다
const chargeNotes = (hero, mode) => mode !== 'defense' && hero.chargeOnCrate ? [`상자나 철창을 부수면 스킬 충전 +${hero.chargeOnCrate}%`] : [];
// 합류 소개도 편성 화면과 같은 레벨별 설명에 충전 시간만 덧붙인다.
export function joinCombatNotes(id, lv, supportLv = 1) {
  const notes = trainingCombatNotes(id, lv, supportLv);
  return notes && {...notes, skill: notes.skill + ' · 스킬 충전 ' + notes.cd + '초'};
}

// 시너지와 전투 중 임시 강화는 표시하지 않는다.
export function trainingCombatNotes(id, leadLevel, supportLevel = 1, mode = 'attack') {
  const hero = heroKits.get('bhero:' + id);
  if (!hero) return null;
  const kit = kitForMode(hero, mode);
  const n = value => statFormat.format(value);
  const pct = value => n(value * 100) + '%';
  function lines(mods, level, compact = false) {
    const all = (mods ?? []).flatMap(m => modsById.get(m.mod)?.effects ?? []);
    return (mods ?? []).flatMap(m => (modsById.get(m.mod)?.effects ?? []).flatMap(e => {
      // 같은 탑승 효과를 본대와 저격수에 함께 거는 경우 한 줄로 묶는다.
      const twin = x => x !== e && x.kind === 'attack.rider' && x.ids.join() === e.ids.join();
      if (e.kind === 'attack.rider' && e.targetIds && all.some(x => twin(x) && !x.targetIds)) return [];
      const shared = e.kind === 'attack.rider' && !e.targetIds && all.some(x => twin(x) && x.targetIds?.[0] === 'bspecial:sniper');
      const lv = kitModLevel(m, level, modsById.get(m.mod).maxLv ?? level);
      const v = e.value && atLevel(e.value, lv);
      const key = e.targetIds?.length === 1 && e.targetIds[0];
      const target = ({'bspecial:medic':'의무병','bspecial:sniper':'저격수','bspecial:rocket':'로켓병'})[key]
        ?? (e.src?.includes('special') ? (e.src.includes('body') ? '본대·특수병' : e.src.includes('hero') ? '대장·특수병' : '특수병') : e.src?.includes('body') ? '본대' : '대장');
      if (compact) {
        switch (e.kind) {
          case 'heal.periodic': return [e.of==='segmentPeak' ? `구간 최고 병력의 ${powerFormat.format(v*100)}%/초 회복 (전투 손실만, ${RECOVERY_PEAK_NOTE})` : e.of === 'lost' ? `전투 손실 초당 ${pct(v)} 회복` : `10초에 ${per10(v)}명 회복`];
          case 'gate.bonus': return [e.of === 'gain' ? `증원 게이트 병력 +${pct(v)}` : `증원 게이트 +${Math.floor(v)}명`];
          case 'support.amp': return [`다른 동료의 지원 스킬 +${pct(v - 1)} 강화`];
          case 'gate.reduce': return [`게이트 손실 −${pct(v)}`];
          case 'loss.contact': return [`충돌 손실 −${pct(v)}`];
          case 'loss.reduce': return [`${e.causes ? '길의 위험물' : '병력'} 손실 −${pct(v)}`];
        }
      }
      switch (e.kind) {
        case 'attack.mul': return [`${target} ${key === 'bspecial:medic' ? '회복 효과' : '공격력'} +${pct(v - 1)}`];
        case 'attack.speed': return [`${target} 공격 속도 +${pct(v - 1)}`];
        case 'attack.rider': {
          const a = alliedEffects.get(atLevel(e.ids, lv));
          if (a?.op.kind === 'hp') return [`${m.scaleWithLevel && target === '본대' ? '본대 ' : ''}명중 시 ${pct(a.chance ?? 1)} 확률로 ${a.op.basis === 'unit' ? hitBonus(a.op.factor) : '추가 피해'}`];
          if (a?.op.kind === 'displace') return [`${shared ? '본대·저격수' : target} 명중 시 ${pct(a.chance ?? 1)} 확률로 적 밀치기`];
          return [];
        }
        case 'loss.contact': return [`충돌로 잃는 병력 −${pct(v)}`];
        case 'loss.reduce': return [`${e.causes ? '길의 위험물에 ' : ''}잃는 병력 −${pct(v)}`];
        case 'death.guard': return [`특수병 손실을 ${pct(v)} 확률로 방지`];
        case 'heal.periodic': return [e.of==='segmentPeak' ? `구간 최고 병력의 ${powerFormat.format(v*100)}%/초 회복 (전투 손실만, ${RECOVERY_PEAK_NOTE})` : e.of === 'lost' ? `전투 손실 초당 ${pct(v)} 회복` : `전투 손실 10초에 ${per10(v)}명 회복`];
        case 'gate.bonus': return [e.of === 'gain' ? `증원 게이트로 얻는 병력 +${pct(v)}` : `증원 게이트마다 병력 +${Math.floor(v)}명`];
        case 'gate.reduce': return [`게이트 손실 −${pct(v)}`];
        case 'gain.mul': return [`${e.causes?.includes('skill') ? (e.causes.length === 1 ? '스킬' : '상자·스킬') : '상자'} 병력 +${pct(v - 1)}`];
        case 'facility.attack': return [`시설 공격력 +${pct(v - 1)}`];
        case 'kit.duration': return [`대장 스킬 지속 시간 +${pct(v - 1)}`];
        case 'kit.charge': return [`대장 스킬 충전 속도 +${pct(v - 1)}`];
        case 'support.amp': return [`다른 동료의 지원 스킬 +${pct(v - 1)} 강화 (밀치기·코인·정비 제외)`];   // 수치 효과만 커진다: runtime.js supportMultipliers · supportAbsolute
        default: return [];
      }
    }));
  }
  const active = kit.actions.flatMap((a, i) => {
    // 같은 시간 동안 함께 걸리는 효과는 시간을 한 번만 쓰고 한 문장으로 잇는다
    const prev = kit.actions[i - 1], next = kit.actions[i + 1], same = x => x?.kind === 'timedModifier' && x.duration === a.duration;
    if (a.kind === 'timedModifier' && same(prev)) return [];
    if (a.kind === 'timedModifier' && same(next)) return [`${a.duration}초간 ${lines([a, next], leadLevel).join(', ')}`];
    if (a.kind === 'timedModifier') return [`${a.duration}초간 ${lines([a], leadLevel).join(' 및 ')}`];
    if (a.kind === 'grantTroops') return [a.nByLevel ? `병력 ${atLevel(a.nByLevel, leadLevel)}명 즉시 합류` : `${a.of === 'current' ? '지금 병력' : '기준 병력'}의 ${pct(atLevel(a.fractionByLevel, leadLevel))} 즉시 합류`];
    if (a.kind === 'fieldAction') return [a.field === 'gatePull' ? '다음 사격 게이트 최대로' : `앞 ${a.dist}m 길의 위험물 제거`];
    if (a.kind !== 'l2Activate') return [];
    const b = alliedAbilities.get(a.ability);
    if (!b) return [];
    const effects = b.effects.map(key => alliedEffects.get(key)).filter(Boolean);
    const heal = effects.find(e => e.op.mode === 'heal');
    if (heal) {
      if(a.peakHeal){const curve=kit.power?.attackScale,grade=curve?.[0]>0?atLevel(curve,leadLevel)/curve[0]:1;return [`구간 최고 병력의 ${powerFormat.format(a.peakHeal.fraction*grade*100)}% 즉시 회복 (최소 ${powerFormat.format(a.peakHeal.minimum*grade)}명, 화력 강화 반영, 전투 손실만, ${RECOVERY_PEAK_NOTE})`];}
      // 병력과 장비에 따라 달라지며 실제 회복은 전투 손실 한도까지만 가능하다.
      const factor = heal.op.factor * (heal.op.basis === 'unit' ? b.coefficient : 1);
      return [`전투 손실 즉시 회복 (공격력 ×${n(factor)})`];
    }
    const restrict = effects.find(e => e.op.kind === 'restrict');
    if (b.delivery.kind === 'area') {
      const slow = effects.find(e => e.op.stat === 'moveSpeed');
      const area = `${b.delivery.delay.value}초 뒤 반경 ${n(b.shape.radius.value)}m 범위 공격 ${b.delivery.pulses}회`;
      return slow ? [area, `${n(slow.duration.value)}초간 이동 속도 −${pct(1 - slow.op.multiplier)}`] : [area];
    }
    if (b.shape.kind === 'circle' && restrict) {
      return [`적이 몰린 곳을 공격 · 일반 적 ${n(restrict.duration.value)}초 발 묶임${restrict.op.attack ? '' : ' (공격 가능)'}`];
    }
    if (b.shape.kind === 'cone') {
      const push = effects.find(e => e.op.kind === 'displace');
      const action = push ? `앞의 적 ${n(push.op.distance.value)}m 밀치기` : '전방 공격';
      return [restrict?.op.attack ? `${action}, ${n(restrict.duration.value)}초 멈춤` : action];
    }
    return [`사거리 ${n(b.range.value)}m에서 ${b.burst.count > 1 ? b.burst.count + '회 연속 공격' : '적 공격'}`];
  });
  const basic = alliedAbilities.get(kit.basic?.ability);
  const displacement = basic?.effects.map(id => alliedEffects.get(id)).find(e =>
    e?.op.kind === 'displace' && e.targetLabels?.includes('foe') && !e.chance);
  const passive = [];
  if (kit.crowd) passive.push(`병력 비례 기본 공격 최대 +${n(kit.crowd.bonusPct)}%`);
  if (displacement) passive.push(displacement.op.direction === 'pull'
    ? '기본 공격으로 일반 적 끌어당기기' : '기본 공격으로 일반 적 밀치기');
  passive.push(...lines(kit.passive, leadLevel));
  const support = alliedSupports.get('bsupport:' + id);
  const supportMods = support && kitForMode(support, mode).passive;
  // 판 끝 코인과 침식 수색 정비는 전투 밖에서 적용하는 보상 규칙이다.
  const effects = supportMods ? lines(supportMods, supportLevel) : [];
  const pet = PETS[id];
  if (pet?.fx === 'coin') effects.push(`코인 2배 확률 ${pct(petP(id, supportLevel))}`);
  if (pet?.stay) effects.push(`침식 수색 전용 · 정비 후 넘친 병력 ${pct(BUILD.trim.keep + atLevel(pet.stay, supportLevel) / 100)} 유지`);
  return {
    supportName: id === 'fox' ? '대장 화력' : '지원 스킬',
    skillName: HEROES[id]?.skill?.name, passiveName: HEROES[id]?.passive?.name,
    cd: kit.cd, skill: [...active, ...chargeNotes(hero, mode)].join(' · '), passive: passive.join(' · '),
    support: effects.join(' · ') || '지원 편성 불가',
    leadSummary: summarizeActions(kit.actions),
    supportSummary: !supportMods ? (PETS[id]?.stay ? '침식 수색 정비 후 병력 유지' : '지원 편성 불가') : sameTarget(lines(supportMods, supportLevel, true)).join(' · '),
  };
}

/* 레벨업 미리보기: 같은 문장의 지금·다음 레벨에서 숫자만 비교한다. 글은 문자열, 달라지는 숫자는 [지금, 다음].
   문장 틀이 달라지면 지금 문장을 그대로 둔다. */
export function withNextValues(now, next) {
  const NUM = /[+−]?\d+(?:,\d{3})*(?:\.\d+)?%?/g;
  const a = String(now ?? ''), b = String(next ?? a);
  if (a.replace(NUM, '#') !== b.replace(NUM, '#')) return [a];
  const after = b.match(NUM) ?? [], out = [];
  let at = 0;
  [...a.matchAll(NUM)].forEach((m, i) => {
    if (m[0] === after[i]) return;
    out.push(a.slice(at, m.index), [m[0], after[i]]);
    at = m.index + m[0].length;
  });
  out.push(a.slice(at));
  return out;
}

export function heroGrowthOf(id) {
  const role = heroGrowthRole('bhero:' + id), p = GROWTH_PACE.campaign, e = GROWTH_PACE.default;
  const crowd = heroKits.get('bhero:' + id)?.crowd;
  return role === 'operations' ? ['운영형', '병력이 많을수록 대장의 기본 공격이 세져요' + (crowd ? ` · 부대가 커질수록 최대 +${crowd.bonusPct}% 더` : '')]
    : role === 'attack' ? ['공격형', `캠페인: 적 ${p.kills}마리마다 +${p.pct}% · 침식 수색: ${e.kills}마리마다 +${e.pct}% · 최대 +${MAX_GROWTH_BONUS_PCT}%`]
    : role === 'defense' ? ['방어형', `캠페인: ${p.mm / WORLD_UNIT_MM}m마다 +${p.pct}% · 침식 수색: ${e.mm / WORLD_UNIT_MM}m마다 +${e.pct}% · 최대 +${MAX_GROWTH_BONUS_PCT}%`]
    : null;
}

// Product screens use the same growth data without internal engine/version jargon.
// Keep the canonical role labels in heroGrowthOf for the generated design wiki.
/** 화면에 보일 대장 성장 기준. endless = 침식 수색이 열렸는가 — 열리기 전에는 본편 기준만 말한다. */
export function heroGrowthForPlayer(id, endless = true) {
  const growth=heroGrowthOf(id);
  if(!growth)return null;
  // 본편과 침식 수색은 기준이 다르므로 한 줄씩 따로 쓴다
  const p=GROWTH_PACE.campaign, e=GROWTH_PACE.default, crowd=heroKits.get('bhero:'+id)?.crowd;
  const max=`최대 +${MAX_GROWTH_BONUS_PCT}%`;
  const both=step=>(endless?[['본편 ',p],['침식 수색 ',e]]:[['',p]]).map(([mode,x])=>`${mode}${step(x)}마다 +${x.pct}%`).join('\n');
  return {
    '운영형':['병력 비례',(endless?'본편·침식 수색 모두 ':'')+'병력이 많을수록 강화'+(crowd?`\n기준 병력의 ${crowd.fullRatio}배에서 추가로 최대 +${crowd.bonusPct}%`:''),'병력만큼 강해짐'],
    '공격형':['처치 성장',both(x=>x.kills+'처치'),'처치할수록 강해짐',max],
    '방어형':['진군 성장',both(x=>x.mm/WORLD_UNIT_MM+'m 전진'),'전진할수록 강해짐',max],
  }[growth[0]]??[growth[0],growth[1],growth[1]];
}

// 영웅 이름이나 상세 문구에 의존하지 않고 실제 행동과 효과 종류로 목록 문구를 고른다.
function summarizeActions(actions) {
  return actions.map(a => {
    if (a.kind === 'grantTroops') return '병력 즉시 합류';
    if (a.kind === 'fieldAction') return ({gatePull:'게이트 강화', pathGuard:'길의 위험물 제거'})[a.field];
    if (a.kind === 'timedModifier') {
      const effects = modsById.get(a.mod)?.effects ?? [];
      const has = kind => effects.some(e => e.kind === kind);
      if (has('facility.attack')) return '시설 공격 강화';
      if (has('loss.contact')) return '충돌 손실 감소';
      if (has('loss.reduce')) return '병력 손실 감소';
      if (has('attack.mul') && has('attack.speed')) return effects.some(e => e.src?.includes('hero')) ? '대장·특수병 공격 강화' : '특수병 공격 강화';
      if (has('attack.mul')) {
        const who = [...new Set(effects.filter(e => e.kind === 'attack.mul').flatMap(e => e.src ?? []))].map(k => ({body:'본대', special:'특수병', hero:'대장'})[k]).filter(Boolean);
        return (who.join('·') || '부대') + ' 공격 강화';
      }
      if (has('attack.speed')) return '본대 공격 속도 강화';
      if (has('attack.rider')) return '특수병 충격탄 추가';
    }
    const ability = alliedAbilities.get(a.ability);
    if (!ability) return '';
    if (ability.filter === 'friendly') return '즉시 회복';
    if (ability.delivery.kind === 'area') return '범위 연속 공격';
    if (ability.shape.kind === 'circle') return '범위 공격·이동 속박';
    if (ability.shape.kind === 'cone') return '적 밀치기';
    return ability.burst.count > 1 ? '연속 저격' : '단일 공격';
  }).filter(Boolean).join(' · ');
}
