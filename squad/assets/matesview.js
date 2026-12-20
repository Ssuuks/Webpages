/* 동료 숙소(scrHero) · 무전탑(scrPet) 화면(STORY.md 12절 · lore/SYSTEMS.md 3 · 8절 — PLAN.md 단계 3). 셈은 mates.js, 대사는 story.js.
   main.js는 ctx로 그리기 도구(얼굴 · 소리 · 알림 · 저장)만 넘긴다 — main.js를 키우지 않는다 */
import { MATES, MATE_IDS, HEROES, PETS, BIOMES, CAPS, STAR_MAX, STAR_TRAIT, CALL, PET_SLOTS, heroCost } from './roster.js';
import { heroLvOf } from './store.js';
import { mateOf, joined, canLead, canSup, supLv, nextStep, sigLeft, callOdds, packLeft, resPct, isAway, pityOf } from './mates.js';
import { MATE_LINES, RES_OPEN } from './story.js';
import { bondInfo, shoutOf } from './bond.js';
import { sendInfo } from './send.js';
import { battle as alliedBattle, l2 as alliedL2 } from './catalog/battle-allies.js';

// Show the battle catalog's neutral, per-hit value, not live damage after
// troop scaling, damage affinity, armor, or temporary attack modifiers.
const heroKits = new Map(alliedBattle.filter(row => row.namespace === 'bhero').map(row => [row.id, row.data]));
export const leadSkillShout = (d, id) => shoutOf(d, id) || HEROES[id]?.skill?.shout || HEROES[id]?.line || '';
// Moru calls out the skill on his receipt; keep other characters’ introductions unchanged.
export const joinCardQuote = (d, id) => id === 'fox' ? leadSkillShout(d, id) : (HEROES[id]?.line ?? '');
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
const statFormat = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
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
      skill: `전방 ${ability.range.value}m 안의 적을 때려 밀쳐 내고 잠깐 멈춰요. ${counter.duration}초 동안 적과 부딪쳐 잃는 병력이 ${percent(atLevel(contact.value, lv))}% 줄어요. 기본 충전 ${kit.cd}초.`,
      passive: `모루의 공격이 명중하면 ${percent(critical.chance)}% 확률로 추가 피해를 줘요.`,
      supportName: '대장 화력',
      support: `대장의 공격력이 ${percent(atLevel(attack.value, supportLv) - 1)}% 올라요.`
    };
  }
  if (id === 'sprite') {
    const a = alliedAbilities.get(kit.actions.find(x => x.kind === 'l2Activate').ability);
    return {
      skill: `적이 밀집한 곳에 범위 피해를 ${a.delivery.pulses}회 줘요. 사거리 ${a.range.value}m · 반경 ${a.shape.radius.value}m · 기본 충전 ${kit.cd}초.`,
      passive: `길의 위험물로 잃는 병력 ${percent(atLevel(passive.value, lv))}% 감소.`,
      support: '병력 손실을 줄여요.'
    };
  }
  const grant = kit.actions.find(x => x.kind === 'grantTroops');
  return {
    skill: `병력 ${atLevel(grant.nByLevel, lv)}명이 즉시 합류해요. 기본 충전 ${kit.cd}초.`,
    passive: `보급 상자로 얻는 병력 ${percent(atLevel(passive.value, lv) - 1)}% 증가.`,
    support: '보급 상자와 스킬로 얻는 병력이 늘어요.'
  };
}


// Display projection of the current standard sortie kit, without roster-era values or runtime writes.
export function trainingCombatNotes(id, leadLevel, supportLevel = 1) {
  const kit = heroKits.get('bhero:' + id);
  if (!kit) return null;
  const n = value => statFormat.format(value);
  const pct = value => n(value * 100) + '%';
  function lines(mods, level) {
    return (mods ?? []).flatMap(m => (modsById.get(m.mod)?.effects ?? []).flatMap(e => {
      const lv = m.scaleWithLevel ? level : 1;
      const v = e.value && atLevel(e.value, lv);
      const key = e.targetIds?.length === 1 && e.targetIds[0];
      const target = ({'bspecial:medic':'의무병','bspecial:sniper':'저격수','bspecial:rocket':'로켓병'})[key]
        ?? (e.src?.includes('special') ? (e.src.includes('body') ? '본대·특수병' : '특수병') : e.src?.includes('body') ? '본대' : '대장');
      switch (e.kind) {
        case 'attack.mul': return [`${target} ${key === 'bspecial:medic' ? '회복 효과' : '공격력'} +${pct(v - 1)}`];
        case 'attack.speed': return [`${target} 공격 속도 +${pct(v - 1)}`];
        case 'attack.rider': {
          const a = alliedEffects.get(atLevel(e.ids, lv));
          if (a?.op.kind === 'hp') return [`명중 시 ${pct(a.chance ?? 1)} 확률로 추가 피해`];
          if (a?.op.kind === 'displace') return [`${target} 명중 시 ${pct(a.chance ?? 1)} 확률로 적을 밀어내요.`];
          return [];
        }
        case 'loss.contact': return [`적과 부딪쳐 잃는 병력 ${pct(v)} 감소`];
        case 'loss.reduce': return [`${e.causes ? '길의 위험물로 ' : ''}잃는 병력 ${pct(v)} 감소`];
        case 'death.guard': return [`특수병 손실을 ${pct(v)} 확률로 방지`];
        case 'heal.periodic': return [`회복 가능 병력 초당 ${n(v)}명 회복`];
        case 'gate.bonus': return [`증원 게이트마다 병력 +${Math.floor(v)}명`];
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
    if (a.kind === 'grantTroops') return [a.nByLevel ? `병력 ${atLevel(a.nByLevel, leadLevel)}명 즉시 합류` : `현재 병력의 ${pct(atLevel(a.fractionByLevel, leadLevel))}만큼 합류`];
    if (a.kind === 'fieldAction') return [a.field === 'gatePull' ? '가장 가까운 사격 게이트를 최대치로 변경' : `전방 ${a.dist}m의 미발동 위험물 제거`];
    if (a.kind !== 'l2Activate') return [];
    const b = alliedAbilities.get(a.ability);
    if (!b) return [];
    if (b.filter === 'friendly') return ['회복 가능 병력을 즉시 회복'];
    if (b.delivery.kind === 'area') return [`사거리 ${b.range.value}m · 반경 ${b.shape.radius.value}m 범위 공격 ${b.delivery.pulses}회`];
    if (b.shape.kind === 'cone') return [`전방 ${b.range.value}m의 적을 때려 밀치고 잠시 멈춰요.`];
    return [`사거리 ${b.range.value}m에서 ${b.burst.count > 1 ? b.burst.count + '회 연속 공격' : '적 공격'}`];
  });
  return { cd: kit.cd, skill: active.join(' · '), passive: lines(kit.passive, leadLevel).join(' · '),
    support: lines(alliedSupports.get('bsupport:' + id)?.passive, supportLevel).join(' · ') };
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const dia = (n) => '◆'.repeat(n) + '◇'.repeat(Math.max(0, STAR_MAX - n));
const ko = (n) => (n | 0).toLocaleString('ko');

/* ctx: { data(), roster(command), village(command), sfx, vibe, toast, notice, faceEl, petFaceEl, renderTitle, heroLimit, nextCapText, lvName, eul, compact, petOpen, pickForCard() → bool }
   AR-I-A01: 이 화면은 진행을 직접 바꾸지 않는다. 코인 · 부품 · 신호 · 편성 · 파견은 roster(M02) · village(M05) 명령으로 보내고,
   확정된 뒤에만 효과음 · 알림을 낸다(확정되지 않은 성장 · 획득을 성공으로 보이지 않는다). */
export function createMatesView(ctx) {
  let view = '';      // 숙소에서 보는 동료
  let radioView = ''; // 무전탑에서 보는 동료
  let busy = false; // M02/M05 명령이 확정될 때까지 동료 화면의 변경 입력 차단
  const D = () => ctx.data();
  const formationFace = (id, scale, detail=false) => ctx.formationFaceEl?.(id,scale,detail) ?? face(id,scale);
  const face = (id, scale) => (HEROES[id] ? ctx.faceEl(id, scale) : el('span', 'fallback', '?'));   // 단계 4: 아홉 모두 30×30 얼굴
  const slots = () => (ctx.petOpen() ? D().pets.slots : 0);
  const done = () => { ctx.renderTitle(); };
  const mate = (id) => 'mate:' + id;
  const legacyId = (x) => (typeof x === 'string' && x.startsWith('mate:') ? x.slice(5) : x);
  /* 명령 하나를 보내고, 거절이면 deny. 저장 문제 알림은 ctx 쪽(act)이 맡는다 */
  async function send(port, command, render) {
    if (busy) return { ok: false };
    busy = true;
    try {
      render();
      const r = await port(command);
      if (!r.ok && !r.storage) {
        ctx.sfx.deny();
        ctx.toast(r.why || '동료 상태가 바뀌었어요. 다시 확인해 주세요.');
      }
      return r;
    } catch (error) {
      console.warn('mate command failed', error);
      ctx.sfx.deny();
      ctx.toast('처리하지 못했어요. 다시 시도해 주세요.');
      return { ok: false };
    } finally {
      busy = false;
      render();
    }
  }

  /* 성 · 공명이 오를 때 한 줄(5성 — 공명이 열림) */
  function afterStep(id, r) {
    if (!r) return;
    ctx.sfx.levelUp();
    const M = MATES[id];
    if (r.star5) ctx.notice(`${M.name} 5성!`, `“${MATE_LINES[id].star5}”\n${RES_OPEN}`, [{ label: '좋아요!', primary: true }]);
    else ctx.toast(r.k === 'star' ? `${M.name} ${r.to}성!` : `${M.name} 공명 ${r.to}!`, 1600);
  }
  /* 처음 받은 신호의 한 줄(호출 대사) */
  const firstLines = (ids) => ids.map((id) => `${MATES[id].name}: “${MATE_LINES[id].call}”`).join('\n');

  /* 성 특성 한 줄(대장일 때 — 아홉 모두 같다): 닿은 것은 굵게 */
  const traitLine = (st) => {
    const F = STAR_TRAIT.first, Q = STAR_TRAIT.quick;
    const a = `${F.star}성 첫 나팔(시작 게이지 ${Math.round(F.charge * 100)}%)`, b = `${Q.star}성 손발(스킬 대기 −${Math.round((1 - Q.cd) * 100)}%)`;
    return `<small>성 특성 · ${st >= F.star ? `<b>${a}</b>` : a} · ${st >= Q.star ? `<b>${b}</b>` : b}</small>`;
  };
  /* '대장일 때' · '지원일 때' 두 칸 */
  function roleBoxes(id, m, {showProgression=true, join=false} = {}) {
    const box = el('div', 'mate-roles');
    const lead = el('div', 'skill-box');
    const H = HEROES[id], P = PETS[id], M = MATES[id];
    const shout = shoutOf(D(), id);
    const notes = join ? joinCombatNotes(id, Math.max(1, heroLvOf(D(), id)), supLv(D(), id)) : null;
    const rp = showProgression && m && m.res ? resPct(m.res) : null;
    if (M.lead && H) {
      const lv = Math.max(1, heroLvOf(D(), id));
      lead.innerHTML = `<b>대장일 때 · Lv${lv}</b>스킬 · ${H.skill.name}: ${notes?.skill ?? H.skill.text(lv)}<br>패시브 · ${H.passive.name}: ${notes?.passive ?? H.passive.text(lv)}` +
        `<br><small>스킬 외침 · “${leadSkillShout(D(), id)}”</small>` + (H.skillB ? `<br><small>원정에서는 ${H.passiveB.name}: ${H.passiveB.text(lv)}</small>` : '')  + (showProgression ? `<br>${traitLine(m ? m.star : 1)}` : '') + (rp ? `<br><em>공명 ${m.res}: 원정에서 패시브 · 스킬 수치 +${rp.lead}%</em>` : '');
    } else lead.innerHTML = '<b>대장일 때</b>—';
    const sup = el('div', 'skill-box');
    if (M.sup && P) {
      const lv = supLv(D(), id), st = m ? m.star : 1;
      sup.innerHTML = `<b>지원일 때${showProgression ? ` · ${dia(st)}` : ''}</b>${notes?.supportName ?? P.fxName}: ${notes?.support ?? P.text(lv)}` + (showProgression && st < STAR_MAX ? `<br><em>${st + 1}성: ${P.text(lv + 2)}</em>` : '') +
        (notes ? '' : `<br><small>스킬 외침 · “${shout || P.line}” — 솜씨가 터지면 얼굴이 반짝여요</small>`) + (rp ? `<br><em>공명 ${m.res}: 원정에서 솜씨 확률 ×${(1 + rp.sup / 100).toFixed(2)}</em>` : '');
    } else sup.innerHTML = '<b>지원일 때</b>—';
    box.append(lead, sup);
    return box;
  }
  function renderJoinDetails(box, id) {
    const d = D(), m = mateOf(d, id);
    if (!m || !MATES[id]) return false;
    box.replaceChildren(el('h3','join-detail-title','동료 능력 상세'));
    const lv = Math.max(1, heroLvOf(d, id));
    const stats = heroBasicStats(id, lv);
    if (stats) {
      const summary = el('section', 'join-combat');
      summary.append(el('h4', '', `대장 기본 공격 · Lv${lv}`));
      const list = el('dl', 'join-combat-stats');
      for (const [label, value] of [
        ['공격력', statFormat.format(stats.power)],
        ['공격속도', statFormat.format(stats.period) + '초마다'],
        ['사거리', statFormat.format(stats.range) + 'm']
      ]) {
        const item = el('div');
        item.append(el('dt', '', label), el('dd', '', value));
        list.append(item);
      }
      summary.append(list, el('p', 'muted', '공격력은 1타 기준. 병력·상성·일시 효과에 따라 달라져요.'));
      box.append(summary);
    }
    box.append(roleBoxes(id, m, {showProgression:false, join:true}));
    return true;
  }
  function addRoleDetails(box, id, mate, open) {
    const details = el('details', 'mate-details');
    details.open = open;
    details.append(el('summary', '', '대장 · 지원 상세'), roleBoxes(id, mate));
    box.append(details);
  }
  function bondProgress(d, id) {
    const bond = bondInfo(d, id);
    if (!bond) return null;
    const box = el('div', 'mate-bond');
    const row = el('div');
    row.append(el('b', '', `인연 ${bond.lv}단계 · ${bond.name}`));
    row.append(el('span', '', bond.next === null ? '최고 단계' : bond.ready ? '다음 단계 — 이야기를 기다려요' : `다음 단계까지 ${ko(Math.max(0, bond.next - bond.p))}점`));
    box.append(row);
    if (bond.next !== null) {
      const progress = el('progress');
      progress.max = bond.next;
      progress.value = Math.min(bond.next, Math.max(0, bond.p));
      progress.setAttribute('aria-label', `${MATES[id].name} 인연 점수`);
      box.append(progress);
    }
    const episodes=el('section','ux-bond-stages');
    episodes.setAttribute('aria-label', '인연 이야기 1~5단계');
    episodes.append(el('h4','','인연 이야기'));
    for(let lv=1;lv<=5;lv++){
      const unlocked=lv<=bond.lv;
      const readable=unlocked && !!ctx.bondEpisode?.(id,lv)?.lines?.length;
      const status=readable ? '다시 보기' : unlocked ? '열람 불가' : '잠김';
      const item=el('button','btn small ux-bond-stage');
      item.type='button';
      item.disabled=!readable;
      item.append(el('b','',`인연 ${lv}단계`),el('span','',status));
      item.setAttribute('aria-label', `인연 ${lv}단계 · ${status}`);
      if(readable)item.addEventListener('click',()=>ctx.showBondEpisode?.(id,lv));
      episodes.append(item);
    }
    box.append(episodes);
    return box;
  }

  /* 동료 카드(아홉 칸) */
  function card(id, cur, onPick, sub, formation = false) {
    const d = D(), m = mateOf(d, id);
    const away = isAway(d, id);
    const currentShout = HEROES[id]?.skill?.shout || HEROES[id]?.line || PETS[id]?.line || MATE_LINES[id]?.call || '';
    const b = el('button', 'hero-pick' + (id === cur ? ' sel' : '') + (m ? '' : ' locked') + (away ? ' away' : ''));
    b.setAttribute('aria-pressed', String(id === cur));
    if (away) b.setAttribute('aria-label', `${MATES[id].name} · 파견 중`);
    b.appendChild(formation ? formationFace(id, 2) : face(id, 2));
    b.appendChild(el('span', '', MATES[id].name + (m && HEROES[id] ? ` Lv${heroLvOf(d, id)}` : '')));
    b.appendChild(el('small', 'mate-dia', m ? dia(m.star) + (m.res ? ` 공명 ${m.res}` : '') : MATES[id].joinText));
    if (m && sub) b.appendChild(el('small', '', sub(id, m)));
    if (away) b.appendChild(el('small', 'mate-away', '파견 중'));
    b.appendChild(el('small', 'mate-shout', `외침 · “${shoutOf(d, id) || currentShout}”`));
    b.addEventListener('click', () => { ctx.sfx.click(); onPick(id); });
    return b;
  }

  /* V3 대장 성장 유형 한 줄 — 내용은 ctx.growthOf(main.js, battle/growth.js 원본) */
  function growthLine(id) {
    const text = HEROES[id] && ctx.growthOf?.(id);
    if (!text) return null;
    const line = el('p', 'hero-growth');
    line.append(el('b', '', text[0]), ' ', text[1]);
    return line;
  }

  /* ---------- 동료 숙소: 위에 덱, 가운데 고른 동료, 아래 아홉 ---------- */
  function renderHouse() {
    const d = D();
    document.getElementById('hCoins').textContent = ctx.compact(d.coins);
    const available = MATE_IDS.filter(id => joined(d, id));
    if (!available.includes(view)) view = available.includes(d.deck.lead) ? d.deck.lead : available[0];
    // 덱 줄
    const deck = document.getElementById('heroDeck');
    deck.textContent = '';
    const slot = (id, label, onClick) => {
      const s = el('button', 'deck-slot' + (id ? '' : ' empty'));
      if (id) s.appendChild(formationFace(id, 1));
      s.appendChild(el('span', '', id ? MATES[id].name : '＋'));
      s.appendChild(el('small', '', label));
      if (onClick) { s.disabled = busy; s.addEventListener('click', onClick); } else s.disabled = !id;
      if (id) s.addEventListener('click', () => { ctx.sfx.click(); view = id; renderHouse(); });
      return s;
    };
    deck.appendChild(slot(d.deck.lead, '대장'));
    const n = slots();
    for (let i = 0; i < PET_SLOTS.length; i++) {
      const id = d.deck.sup[i];
      if (i < n) deck.appendChild(slot(id || '', id ? `지원 ${i + 1}` : '빈 지원 칸'));
      else if (!ctx.petOpen()) deck.appendChild(slot('', '잠김'));
      else if (i === n) {
        const cost = PET_SLOTS[i];
        deck.appendChild(slot('', `칸 열기 ${ko(cost)}`, () => {
          if (d.coins < cost) { ctx.sfx.deny(); ctx.toast(`코인 ${ko(cost)}이 있으면 지원 칸이 하나 더 열려요`); return; }
          send(ctx.roster, { type: 'buy-slot' }, renderHouse).then((r) => { if (!r.ok) return; ctx.sfx.buy(); done(); renderHouse(); });
        }));
      } else deck.appendChild(slot('', '잠김'));
    }
    // 고른 동료
    const id = view, M = MATES[id], m = mateOf(d, id);
    const box = document.getElementById('heroDetail');
    if (!id) {
      document.getElementById('heroList').replaceChildren();
      box.replaceChildren(el('p','muted','아직 합류한 동료가 없어요.'));
      delete box.dataset.mate;
      return;
    }
    const detailsOpen = box.dataset.mate === id && !!box.querySelector('details[open]');
    box.dataset.mate = id;
    box.textContent = '';
    const top = el('div', 'hero-top');
    const pf = el('div', 'portrait');
    pf.appendChild(formationFace(id, 3, true));
    const info = el('div');
    info.appendChild(el('div', 'hero-name', M.name + (m && HEROES[id] ? ` Lv${heroLvOf(d, id)}` : '')));
    info.appendChild(el('span', 'hero-role', M.kind));
    const growth = growthLine(id);
    if (growth) info.appendChild(growth);
    info.appendChild(el('p', 'hero-line mate-dia', m ? `${dia(m.star)}${m.res ? ` · 공명 ${m.res}` : ''}` : `잠김 · ${M.joinText}`));
    const currentShout = HEROES[id]?.skill?.shout || HEROES[id]?.line || PETS[id]?.line || MATE_LINES[id]?.call || '';
    info.appendChild(el('p', 'hero-line mate-shout-detail', `스킬 외침 · “${shoutOf(d, id) || currentShout}”`));
    top.append(pf, info);
    box.appendChild(top);

    const act = el('div', 'stack');
    act.style.marginTop = '12px';
    if (m) {
      // 대장 레벨(코인) — 57절 상한 단계
      if (canLead(d, id)) {
        const lvH = heroLvOf(d, id), lim = ctx.heroLimit(), cap = lim.cap;
        if (lvH >= cap) {
          act.appendChild(el('p', 'muted hero-cap', lim.settlementLocked ? '첫 마을에 정착한 뒤에 대장을 강화할 수 있어요'
            : lim.at ? `${ctx.lvName(lim.at, 1)}${ctx.eul(lim.at)} 깨면 Lv${cap + 1}까지 올릴 수 있어요`
            : lim.stage >= 4 ? `최종 레벨이에요(Lv${CAPS.heroFinal})` : ctx.nextCapText(lim.stage, 'hero')));
        } else {
          const cost = heroCost(lvH);
          const up = el('button', 'btn');
          up.innerHTML = `대장 Lv${lvH} → Lv${lvH + 1} · <span class="coinchip">${ko(cost)}</span>`;
          up.disabled = busy || d.coins < cost;
          up.addEventListener('click', () => {
            if (d.coins < cost) { ctx.sfx.deny(); return; }
            send(ctx.roster, { type: 'raise-lead', id: mate(id) }, renderHouse).then((r) => { if (!r.ok) return; ctx.sfx.buy(); done(); renderHouse(); });
          });
          act.appendChild(up);
        }
        const isLead = d.deck.lead === id;
        const sel = el('button', 'btn primary', isAway(d, id) ? '파견 중 · 대장으로 편성 불가' : isLead && !ctx.pickingForCard() ? '대장으로 출격 중' : '대장으로 출격');
        sel.disabled = busy || isAway(d, id) || (isLead && !ctx.pickingForCard());
        sel.addEventListener('click', () => { if (!canLead(d, id) || isAway(d, id)) { ctx.sfx.deny(); return; } send(ctx.roster, { type: 'set-lead', id: mate(id) }, renderHouse).then((r) => { if (!r.ok) return; ctx.sfx.click(); if (ctx.pickForCard()) return; ctx.renderTitle(); renderHouse(); }); });
        act.appendChild(sel);
      }
      if (canSup(d, id)) {
        const inDeck = d.deck.sup.includes(id), n = slots();
        const b = el('button', 'btn', id === d.deck.lead ? '대장으로 편성 중 · 지원 불가' : inDeck ? '지원에서 빼기' : isAway(d, id) ? '파견 중 · 지원으로 편성 불가' : !n ? '지원 칸 잠김' : d.deck.sup.length >= n ? `지원 칸이 찼어요 (${d.deck.sup.length}/${n})` : `지원으로 함께 (${d.deck.sup.length}/${n})`);
        b.disabled = busy || id === d.deck.lead || (!inDeck && (isAway(d, id) || !n || d.deck.sup.length >= n));
        b.addEventListener('click', () => { send(ctx.roster, { type: 'toggle-support', id: mate(id) }, renderHouse).then((r) => { if (!r.ok) return; ctx.sfx.click(); done(); renderHouse(); }); });
        act.appendChild(b);
      }
      if (ctx.petOpen()) act.appendChild(el('p', 'muted', `신호 ${m.sig}${sigLeft(m) ? ` · 다음 ${nextStep(m).k === 'star' ? `${nextStep(m).to}성` : `공명 ${nextStep(m).to}`}까지 ${sigLeft(m)}` : ' · 무전탑에서 올릴 수 있어요'}`));
    }
    box.appendChild(act);
    addRoleDetails(box, id, m, detailsOpen);
    const list = document.getElementById('heroList');
    const offset = list.scrollLeft;
    list.textContent = '';
    for (const x of available) list.appendChild(card(x, view, (v) => { view = v; renderHouse(); }, (i) => (d.deck.lead === i ? '대장' : d.deck.sup.includes(i) ? '지원' : MATES[i].kind), true));
    list.scrollLeft = offset;
  }

  /* ---------- 무전탑: 호출 · 천장 · 확률 · 성 올리기 · 공명 · 고르는 신호 · 부품 꾸러미 ---------- */
  function renderRadio() {
    const d = D();
    document.getElementById('pCoins').textContent = ctx.compact(d.coins);
    document.getElementById('pParts').textContent = `부품 ${ko(d.parts)}`;
    if (!radioView || !MATES[radioView]) radioView = MATE_IDS.find((x) => joined(d, x)) || MATE_IDS[0];
    const id = radioView, M = MATES[id], m = mateOf(d, id);
    const box = document.getElementById('petDetail');
    const detailsOpen = box.dataset.mate === id && !!box.querySelector('details[open]');
    box.dataset.mate = id;
    box.textContent = '';
    const top = el('div', 'hero-top');
    const pf = el('div', 'portrait');
    pf.appendChild(face(id, 3));
    const info = el('div');
    info.appendChild(el('div', 'hero-name', M.name));
    info.appendChild(el('span', 'hero-role', M.kind));
    info.appendChild(el('p', 'hero-line mate-dia', m ? `${dia(m.star)}${m.res ? ` · 공명 ${m.res}` : ''} · 신호 ${m.sig}` : `잠김 · ${M.joinText}`));
    top.append(pf, info);
    box.appendChild(top);

    const act = el('div', 'stack');
    act.style.marginTop = '12px';
    if (m) {
      const s = nextStep(m), left = sigLeft(m);
      const up = el('button', 'btn' + (left ? '' : ' glow'));
      up.innerHTML = s.k === 'star' ? `<span>${s.to}성 올리기</span><small>신호 ${m.sig}/${s.cost}</small>` : `<span>공명 ${s.to} 올리기</span><small>신호 ${m.sig}/${s.cost} · 원정에서만 힘이 돼요</small>`;
      up.classList.add('pet-up');
      up.disabled = busy || left > 0;
      up.addEventListener('click', () => { send(ctx.roster, { type: 'raise-star', id: mate(id) }, renderRadio).then((r) => { if (!r.ok) return; const o = r.value?.outcome || {}; done(); renderRadio(); afterStep(id, { k: o.kind, to: o.to, star5: !!o.star5 }); }); });
      act.appendChild(up);
      if (d.call.pick > 0) {
        const g = el('button', 'btn glow');
        g.textContent = `고르는 신호 ${d.call.pick}개를 ${M.name}에게`;
        g.disabled = busy;
        g.addEventListener('click', () => {
          send(ctx.roster, { type: 'give-pick', id: mate(id) }, renderRadio).then((res) => {
          if (!res.ok) return;
          const r = res.value?.outcome || { n: 0, first: false };
          ctx.sfx.join(); done(); renderRadio();
          ctx.toast(`${M.name} 신호 +${r.n}`, 1600);
          if (r.first) ctx.notice(`${M.name} 응답!`, firstLines([id]), [{ label: '좋아요!', primary: true }]);
          });
        });
        act.appendChild(g);
      }
    }
    box.appendChild(act);
    addRoleDetails(box, id, m, detailsOpen);
    const list = document.getElementById('petList');
    const offset = list.scrollLeft;
    list.textContent = '';
    for (const x of MATE_IDS) list.appendChild(card(x, radioView, (v) => { radioView = v; renderRadio(); }, (i, mm) => (sigLeft(mm) ? `신호 ${mm.sig}/${nextStep(mm).cost}` : '올릴 수 있어요')));
    list.scrollLeft = offset;
    // 호출
    const call = document.getElementById('petEgg');
    call.textContent = '';
    const row = el('div', 'row');
    const one = el('button', 'btn' + (d.parts >= CALL.parts ? ' glow' : ''));
    one.innerHTML = `호출하기 · 부품 ${CALL.parts}`;
    one.disabled = busy || d.parts < CALL.parts;
    one.addEventListener('click', () => doCall(1));
    const ten = el('button', 'btn');
    ten.innerHTML = `10번 호출 · 부품 ${CALL.parts * 10}`;
    ten.disabled = busy || d.parts < CALL.parts * 10;
    ten.addEventListener('click', () => doCall(10));
    row.append(one, ten);
    call.appendChild(row);
    const pk = el('button', 'btn');
    pk.style.cssText = 'width:100%;margin-top:8px';
    const pl = packLeft(d);
    pk.innerHTML = `부품 꾸러미 +${CALL.pack.parts} · <span class="coinchip">${ko(CALL.pack.coins)}</span> <small>(이번 출격 ${pl}/${CALL.pack.per})</small>`;
    pk.disabled = busy || pl <= 0 || d.coins < CALL.pack.coins;
    pk.addEventListener('click', () => { send(ctx.roster, { type: 'buy-pack' }, renderRadio).then((r) => { if (!r.ok) return; ctx.sfx.buy(); done(); renderRadio(); }); });
    call.appendChild(pk);
    const odds = el('p', 'muted');
    const pct = (callOdds() * 100).toFixed(1);
    const pity = pityOf(d);
    odds.textContent = `호출 하나: 동료 ${MATE_IDS.length}명 가운데 하나(각 ${pct}%)의 신호 ${CALL.sig}. ${pity}번째 호출마다 원하는 동료에게 줄 '고르는 신호' ${CALL.pick} — 지금 ${d.call.pity}/${pity}. ` +
      `5성이 된 동료의 신호는 공명으로 가요. 신호는 원정에서 더 많이 와요(보스마다 덱 동료 하나 · 대왕마다 덱 전원 · 처음 닿는 바퀴마다 고르는 신호 ${CALL.pick}). 부품은 원정 보스 · 2회차 대왕 첫 격파에서도 얻어요.`;
    call.appendChild(odds);
    renderSend();
  }

  let sendMate = '';
  function renderSend() {
    const board = document.getElementById('sendBoard');
    const d = D(), info = sendInfo(d);
    const heading = el('h3', '', '파견');
    heading.id = 'sendTitle';
    board.replaceChildren(heading);
    board.append(el('p', 'muted', `파견 중 ${info.out.length}/${info.slots}칸`));
    if (info.out.length) {
      const out = el('div', 'send-out-list');
      for (const trip of info.out) {
        const land = BIOMES[trip.to];
        out.append(el('p', 'send-out', `${MATES[trip.id]?.name || '동료'} · ${land ? land.name : '알 수 없는 땅'} · 귀환까지 출격 ${trip.left}번`));
      }
      board.append(out);
    }
    if (info.why) board.append(el('p', 'field-notice', info.why));
    if (!info.open || !info.lands.length) return;
    if (!info.can.includes(sendMate)) sendMate = info.can[0] || '';
    if (!info.can.length) {
      board.append(el('p', 'muted', '파견할 수 있는 동료가 없어요. 덱 밖 동료가 필요해요.'));
      return;
    }
    const mates = el('div', 'send-mates');
    mates.setAttribute('role', 'group');
    mates.setAttribute('aria-label', '파견할 동료');
    for (const id of info.can) {
      const button = el('button', 'btn small' + (sendMate === id ? ' selected' : ''), MATES[id].name);
      button.type = 'button'; button.setAttribute('aria-pressed', String(sendMate === id));
      button.addEventListener('click', () => { sendMate = id; renderSend(); });
      mates.append(button);
    }
    board.append(mates, el('h4', '', '새벽이 온 땅'));
    const lands = el('div', 'send-land-list');
    for (const land of info.lands) {
      const button = el('button', 'send-land');
      button.type = 'button';
      button.disabled = busy || info.out.length >= info.slots;
      button.append(el('b', '', `${land.name} · 새벽 ${land.loops}바퀴`));
      button.append(el('small', '', `코인 +${land.coin} · 신호 +${land.sig}`));
      button.append(el('small', '', `부품 ${Math.round(land.parts * 100)}% · 꾸미기 ${Math.round(land.deco * 100)}% · 아직 없는 꾸미기 ${land.left}종`));
      button.addEventListener('click', () => {
        const who = sendMate;
        send(ctx.village, { type: 'dispatch', id: mate(who), to: land.to }, renderRadio).then((result) => {
          if (!result.ok) return;
          ctx.sfx.click(); renderRadio(); ctx.toast(`${MATES[who].name}을 ${land.name}에 보냈어요`, 1600);
        });
      });
      lands.append(button);
    }
    board.append(lands);
  }

  async function doCall(n) {
    if (busy) return;
    /* K01 시드는 여기서 한 번 고르고 명령과 함께 간다 — 재시도해도 같은 결과(같은 명령 ID) */
    const res = await send(ctx.roster, { type: 'summon', count: n, seed: ctx.seed() }, renderRadio);
    if (!res.ok) return;
    const o = res.value?.outcome || {};
    const sig = {};
    for (const [k, v] of Object.entries(o.sig || {})) sig[legacyId(k)] = v;
    const r = { n: o.n | 0, sig, pick: o.pick | 0, first: (o.first || []).map(legacyId) };
    if (!r.n) { ctx.sfx.deny(); return; }
    const ids = Object.keys(r.sig);
    if (ids.length === 1) radioView = ids[0];
    done();
    renderRadio();
    ctx.sfx.join();
    ctx.vibe([20, 40, 20]);
    const body = [ids.map((x) => `${MATES[x].name} 신호 +${r.sig[x]}`).join(', ')];
    if (r.pick) body.push(`천장! 고르는 신호 +${r.pick} — 동료를 골라 '고르는 신호' 버튼으로 주세요`);
    if (r.first.length) body.push(firstLines(r.first));
    ctx.notice(r.n > 1 ? `호출 ${r.n}번 — 응답했어요!` : `${MATES[ids[0]].name}${ctx.ga ? ctx.ga(MATES[ids[0]].name) : '이'} 응답했어요!`, body.join('\n'), [{ label: '좋아요!', primary: true }]);
  }
  return { renderBond: bondProgress, renderHouse, renderRadio, renderJoinDetails, setView: (id) => { view = id; }, setRadio: (id) => { radioView = id; } };
}
