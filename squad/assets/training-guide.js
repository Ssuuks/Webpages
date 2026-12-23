// 훈련소·출격 정비와 LLM 위키가 함께 사용하는 표시 원본. 전투 계산과 저장은 하지 않는다.
import { HEROES, PETS } from './roster.js';
import { heroGrowthRole, GROWTH_PACE, MAX_GROWTH_BONUS_PCT, WORLD_UNIT_MM } from './battle/growth.js';
import { battle as alliedBattle, l2 as alliedL2 } from './catalog/battle-allies.js';

// Show the battle catalog's neutral, per-hit value, not live damage after
// troop scaling, damage affinity, armor, or temporary attack modifiers.
const heroKits = new Map(alliedBattle.filter(row => row.namespace === 'bhero').map(row => [row.id, row.data]));
const alliedEffects = new Map(alliedL2.filter(row => row.namespace === 'l2effect').map(row => [row.id, row.data]));
const alliedSupports = new Map(alliedBattle.filter(row => row.namespace === 'bsupport').map(row => [row.id, row.data]));
const alliedAbilities = new Map(alliedL2.filter(row => row.namespace === 'l2ability').map(row => [row.id, row.data]));
export function heroBasicStats(id, level) {
  const kit = heroKits.get('bhero:' + id), attack = alliedAbilities.get(kit?.basic?.ability);
  if (!attack || attack.filter !== 'hostile' || !attack.attackType || !(attack.period.value > 0)) return null;
  const curve = kit.power?.attackScale;
  const i = Math.min(Math.max(1, Math.trunc(level) || 1), curve?.length ?? 1) - 1;
  return { power: attack.coefficient * (curve?.[i] ?? 1), period: attack.period.value, range: attack.range.value };
}
export const statFormat = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const modsById = new Map(alliedBattle.filter(row => row.namespace === 'bmod').map(row => [row.id, row.data]));
const atLevel = (values, lv) => values[Math.min(Math.max(1, Math.trunc(lv) || 1), values.length) - 1];
// These join cards describe the current sortie kit, not its retired legacy skill.
export function joinCombatNotes(id, lv, supportLv = 1) {
  if (id !== 'sprite' && id !== 'puppy' && id !== 'fox') return null;
  const kit = heroKits.get('bhero:' + id);
  const passive = modsById.get(kit.passive[0].mod).effects[0];
  const percent = value => statFormat.format(value * 100);
  if (id === 'fox') {
    const ability = alliedAbilities.get(kit.actions.find(x => x.kind === 'l2Activate').ability);
    const counter = kit.actions.find(x => x.kind === 'timedModifier');
    const contact = modsById.get(counter.mod).effects.find(e => e.kind === 'loss.contact');
    const critical = alliedEffects.get(passive.ids[0]);
    const support = alliedSupports.get('bsupport:fox');
    const attack = modsById.get(support.passive[0].mod).effects.find(e => e.kind === 'attack.mul');
    return {
      skill: `전방 ${ability.range.value}m 안의 적을 때려 밀쳐 내요. ${counter.duration}초 동안 적과 부딪쳐 잃는 병력이 ${percent(atLevel(contact.value, lv))}% 줄어요. 기본 충전 ${kit.cd}초.`,
      passive: `모루의 공격이 명중하면 ${percent(critical.chance)}% 확률로 해당 타격 피해의 ${percent(critical.op.factor)}%를 추가로 줘요.`,
      supportName: '대장 화력',
      support: `대장의 공격력이 ${percent(atLevel(attack.value, supportLv) - 1)}% 올라요.`
    };
  }
  if (id === 'sprite') {
    return {
      skill: `${HEROES.sprite.skill.text(lv)}. 기본 충전 ${kit.cd}초.`,
      passive: `길의 위험물로 잃는 병력 ${percent(atLevel(passive.value, lv))}% 감소.`,
      support: '병력 손실을 줄여요.'
    };
  }
  const grant = kit.actions.find(x => x.kind === 'grantTroops');
  return {
    skill: `지금 병력의 ${percent(atLevel(grant.fractionByLevel, lv))}%만큼 즉시 합류해요. 기본 충전 ${kit.cd}초.`,
    passive: `보급 상자로 얻는 병력 ${percent(atLevel(passive.value, lv) - 1)}% 증가.`,
    support: '보급 상자·스킬 병력이 늘고, 감산 게이트 손실이 줄어요.'
  };
}


// Display projection of the current standard sortie kit, without roster-era values or runtime writes.
export function trainingCombatNotes(id, leadLevel, supportLevel = 1) {
  const kit = heroKits.get('bhero:' + id);
  if (!kit) return null;
  const n = value => statFormat.format(value);
  const pct = value => n(value * 100) + '%';
  function lines(mods, level, compact = false) {
    const all = (mods ?? []).flatMap(m => modsById.get(m.mod)?.effects ?? []);
    return (mods ?? []).flatMap(m => (modsById.get(m.mod)?.effects ?? []).flatMap(e => {
      // 같은 탑승 효과를 본대와 저격수에 함께 거는 경우 한 줄로 묶는다.
      const twin = x => x !== e && x.kind === 'attack.rider' && x.ids.join() === e.ids.join();
      if (e.kind === 'attack.rider' && e.targetIds && all.some(x => twin(x) && !x.targetIds)) return [];
      const shared = e.kind === 'attack.rider' && !e.targetIds && all.some(x => twin(x) && x.targetIds?.[0] === 'bspecial:sniper');
      const lv = m.scaleWithLevel ? level : 1;
      const v = e.value && atLevel(e.value, lv);
      const key = e.targetIds?.length === 1 && e.targetIds[0];
      const target = ({'bspecial:medic':'의무병','bspecial:sniper':'저격수','bspecial:rocket':'로켓병'})[key]
        ?? (e.src?.includes('special') ? (e.src.includes('body') ? '본대·특수병' : e.src.includes('hero') ? '대장·특수병' : '특수병') : e.src?.includes('body') ? '본대' : '대장');
      if (compact) {
        switch (e.kind) {
          case 'heal.periodic': return [e.of === 'lost' ? `잃은 병력 초당 ${pct(v)} 회복` : `초당 ${n(v)}명 회복`];
          case 'gate.bonus': return [e.of === 'gain' ? `증원 게이트 병력 +${pct(v)}` : `증원 게이트 +${Math.floor(v)}명`];
          case 'kit.charge': return [`스킬 충전 +${pct(v - 1)}`];
          case 'kit.duration': return [`스킬 지속 +${pct(v - 1)}`];
          case 'support.amp': return [`타 지원 강화 +${pct(v - 1)}`];
          case 'gain.mul': return [`${e.causes?.includes('skill') ? '상자·스킬' : '상자'} 증원 +${pct(v - 1)}`];
          case 'gate.reduce': return [`감산 손실 ${pct(v)} 감소`];
          case 'loss.contact': return [`부딪힘 손실 ${pct(v)} 감소`];
          case 'loss.reduce': return [`병력 손실 ${pct(v)} 감소`];
        }
      }
      switch (e.kind) {
        case 'attack.mul': return [`${target} ${key === 'bspecial:medic' ? '회복 효과' : '공격력'} +${pct(v - 1)}`];
        case 'attack.speed': return [`${target} 공격 속도 +${pct(v - 1)}`];
        case 'attack.rider': {
          const a = alliedEffects.get(atLevel(e.ids, lv));
          if (a?.op.kind === 'hp') return [`${m.scaleWithLevel && target === '본대' ? '본대 ' : ''}명중 시 ${pct(a.chance ?? 1)} 확률로 ${a.op.basis === 'unit' ? '해당 타격 피해의 '+pct(a.op.factor)+' 추가' : '추가 피해'}`];
          if (a?.op.kind === 'displace') return [`${shared ? '본대·저격수' : target} 명중 시 ${pct(a.chance ?? 1)} 확률로 적을 ${n(a.op.distance.value)}m 밀어내요.`];
          return [];
        }
        case 'loss.contact': return [`적과 부딪쳐 잃는 병력 ${pct(v)} 감소`];
        case 'loss.reduce': return [`${e.causes ? '길의 위험물로 ' : ''}잃는 병력 ${pct(v)} 감소`];
        case 'death.guard': return [`특수병 손실을 ${pct(v)} 확률로 방지`];
        case 'heal.periodic': return [e.of === 'lost' ? `잃은 병력이 초당 ${pct(v)}씩 돌아옴` : `회복 가능 병력 초당 ${n(v)}명 회복`];
        case 'gate.bonus': return [e.of === 'gain' ? `증원 게이트로 얻는 병력 +${pct(v)}` : `증원 게이트마다 병력 +${Math.floor(v)}명`];
        case 'gate.reduce': return [`감산 게이트 병력 손실 ${pct(v)} 감소`];
        case 'gain.mul': return [`${e.causes?.includes('skill') ? '보급 상자·스킬' : '보급 상자'} 증원 +${pct(v - 1)}`];
        case 'kit.duration': return [`대장 스킬 지속 시간 +${pct(v - 1)}`];
        case 'kit.charge': return [`대장 스킬 충전 속도 +${pct(v - 1)}`];
        case 'support.amp': return [`다른 지원의 강화 가능한 효과 +${pct(v - 1)}`];
        default: return [];
      }
    }));
  }
  const active = kit.actions.flatMap(a => {
    if (a.kind === 'timedModifier') return [`${a.duration}초간 ${lines([a], leadLevel).join(' 및 ')}`];
    if (a.kind === 'grantTroops') return [a.nByLevel ? `병력 ${atLevel(a.nByLevel, leadLevel)}명 즉시 합류` : `${a.of === 'current' ? '지금 병력' : '전투 기준 병력'}의 ${pct(atLevel(a.fractionByLevel, leadLevel))}만큼 즉시 합류`];
    if (a.kind === 'fieldAction') return [a.field === 'gatePull' ? '가장 가까운 사격 게이트를 최대치로 변경' : `전방 ${a.dist}m의 미발동 위험물 제거`];
    if (a.kind !== 'l2Activate') return [];
    const b = alliedAbilities.get(a.ability);
    if (!b) return [];
    if (b.filter === 'friendly') return ['회복 가능 병력을 즉시 회복'];
    if (b.delivery.kind === 'area') return [`사거리 ${b.range.value}m · 반경 ${b.shape.radius.value}m 범위 공격 ${b.delivery.pulses}회`];
    if (b.shape.kind === 'circle') return [HEROES[id].skill.text(leadLevel)];
    if (b.shape.kind === 'cone') {
      const stun = b.effects.some(key => alliedEffects.get(key)?.op.attack);
      return [`전방 ${b.range.value}m의 적을 때려 ${stun ? '밀치고 잠시 멈춰요' : '밀쳐 내요'}.`];
    }
    return [`사거리 ${b.range.value}m에서 ${b.burst.count > 1 ? b.burst.count + '회 연속 공격' : '적 공격'}`];
  });
  const supportMods = alliedSupports.get('bsupport:' + id)?.passive;
  const supportEffects = (supportMods ?? []).flatMap(m => modsById.get(m.mod)?.effects ?? []);
  return {
    skillName: HEROES[id]?.skill?.name, passiveName: HEROES[id]?.passive?.name,
    cd: kit.cd, skill: active.join(' · '), passive: [id === 'eutteum' ? '으뜸의 기본 공격이 일반 적을 밀쳐 내요.' : '', lines(kit.passive, leadLevel).join(' · ')].filter(Boolean).join(' · ') || (id === 'click' ? HEROES.click.passive.text(leadLevel) : ''),
    // 코인 두 배는 전투 효과가 아니라 정산 효과라 전투 카탈로그에 없다.
    support: supportMods ? [...lines(supportMods, supportLevel), ...(PETS[id]?.fx === 'coin' ? [PETS[id].text(supportLevel)] : [])].join(' · ') : PETS[id]?.stay ? PETS[id].text(supportLevel) : '지원 편성 불가',
    leadSummary: summarizeActions(kit.actions),
    supportSummary: !supportMods ? (PETS[id]?.stay ? '무한모드 정비에서 병사가 더 남음' : '지원 편성 불가') : lines(supportMods, supportLevel, true).join(' · '),
  };
}

export function heroGrowthOf(id) {
  const role = heroGrowthRole('bhero:' + id), p = GROWTH_PACE.campaign, e = GROWTH_PACE.default;
  const crowd = heroKits.get('bhero:' + id)?.crowd;
  return role === 'operations' ? ['운영형', '병력이 많을수록 대장의 기본 공격이 세져요' + (crowd ? ` · 부대가 커질수록 최대 +${crowd.bonusPct}% 더` : '')]
    : role === 'attack' ? ['공격형', `캠페인: 적 ${p.kills}마리마다 +${p.pct}% · 무한모드: ${e.kills}마리마다 +${e.pct}% · 최대 +${MAX_GROWTH_BONUS_PCT}%`]
    : role === 'defense' ? ['방어형', `캠페인: ${p.mm / WORLD_UNIT_MM}m마다 +${p.pct}% · 무한모드: ${e.mm / WORLD_UNIT_MM}m마다 +${e.pct}% · 최대 +${MAX_GROWTH_BONUS_PCT}%`]
    : null;
}

// Product screens use the same growth data without internal engine/version jargon.
// Keep the canonical role labels in heroGrowthOf for the generated design wiki.
export function heroGrowthForPlayer(id) {
  const growth=heroGrowthOf(id);
  if(!growth)return null;
  const names={'운영형':'병력 비례','공격형':'처치 성장','방어형':'진군 성장'};
  return [names[growth[0]]??growth[0],growth[1]];
}

// 영웅 이름이나 상세 문구에 의존하지 않고 실제 행동과 효과 종류로 목록 문구를 고른다.
function summarizeActions(actions) {
  return actions.map(a => {
    if (a.kind === 'grantTroops') return '병력 즉시 증원';
    if (a.kind === 'fieldAction') return ({gatePull:'게이트 강화', pathGuard:'위험물 제거'})[a.field];
    if (a.kind === 'timedModifier') {
      const effects = modsById.get(a.mod)?.effects ?? [];
      const has = kind => effects.some(e => e.kind === kind);
      if (has('loss.contact')) return '충돌 손실 감소';
      if (has('loss.reduce')) return '병력 손실 감소';
      if (has('attack.mul') && has('attack.speed')) return effects.some(e => e.src?.includes('hero')) ? '대장·특수병 공격력·공속 강화' : '특수병 공격력·공속 강화';
      if (has('attack.mul')) return '아군 공격 강화';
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
