/* SSD7 훈련소(#613 3단계): 마을에서 연 훈련소 탭(부대 현황 · 동료 편성 · 부대 강화)의 표시 계층.
   상태는 읽기만 하고, 바꾸는 일은 기존 명령(M02 raise-lead · set-lead · set-support · buy-slot, 강화 구매)과
   기존 화면 이동(openBuilding)으로만 한다. 새 저장 · 규칙 · 라우터 없음. 바깥 글자는 textContent로만 넣는다. */
import { disposeMotion } from './settlementart.js';
import { keepTogether } from './text-lines.js';
/** 훈련소 화면(영웅 · 편성 · 강화 · 탄종 · 연구)을 만든다. */
export function createTrainingView(ctx) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const icon = k => { const i = el('i', 'ssd-icon ssd-icon-' + k); i.setAttribute('aria-hidden', 'true'); return i; };
  // 효과가 둘이면 한 줄에 하나씩
  const twoLines = t => t.split(' · ').length === 2 ? t.replace(' · ', '\n') : t;
  let busy = false, view = '';

  // 공통 세로 목록. 자식 크기 변화와 화면 회전에도 스크롤 위치를 다시 계산한다.
  const watchers = new WeakMap();
  function track(el) {
    if (watchers.has(el)) return watchers.get(el).sync();
    const frame = el.parentElement;
    const sync = () => {
      const range = el.scrollHeight - el.clientHeight;
      const active = el.clientHeight > 0 && range > 1;
      frame.classList.toggle('has-scroll', active);
      frame.classList.toggle('has-before', active && el.scrollTop > 1);
      frame.classList.toggle('has-after', active && el.scrollTop < range - 1);
      if (!active) return;
      const thumb = Math.max(.08, el.clientHeight / el.scrollHeight);
      const progress = Math.max(0, Math.min(1, el.scrollTop / range));
      frame.style.setProperty('--ld-size', thumb * 100 + '%');
      frame.style.setProperty('--ld-start', progress * (1 - thumb) * 100 + '%');
    };
    const observer = new ResizeObserver(sync);
    for (const child of [el, ...el.children]) observer.observe(child);
    el.addEventListener('scroll', sync, {passive:true});
    watchers.set(el, {observer, sync});
    sync();
  }
  function scrollBody(box) {
    const frame = el('div', 'ld-window ld-list');
    const scroll = el('div', 'ssd-scroll');
    const body = el('div', 'ssd-body');
    scroll.append(body);
    frame.append(scroll);
    box.append(frame);
    track(scroll);
    return body;
  }
  function host(screenId) {
    const sheet = document.getElementById(screenId)?.querySelector('.sheet');
    if (!sheet) return null;
    let box = sheet.querySelector(':scope > .ssd-train');
    if (!box) {
      box = el('div', 'ssd-train');
      const tabs = sheet.querySelector(':scope > .village-tabs');
      if (tabs) tabs.after(box); else sheet.prepend(box);
    }
    return box;
  }
  /* 한 줄: [그림] 제목 · 설명 | 오른쪽 글. 누를 수 있으면 button */
  function row({ lead, title, desc, right, onClick, disabled = false, cls = '' }) {
    const r = el(onClick ? 'button' : 'div', 'ssd-item' + (cls ? ' ' + cls : ''));
    if (onClick) { r.type = 'button'; r.disabled = disabled || busy; r.addEventListener('click', onClick); }
    if (lead) r.append(lead);
    const body = el('span', 'ssd-gap');
    body.append(el('b', '', title));
    if (desc) body.append(el('small', '', desc));
    r.append(body);
    if (right != null) { const end = el('span', 'ssd-end'); if (typeof right === 'string') end.textContent = right; else end.append(right); r.append(end); }
    return r;
  }
  const price = n => { const p = el('span', 'ssd-price'); p.append(el('i', 'hud-art hud-coins'), ctx.ko(n)); return p; };
  const face = id => { const f = el('span', 'ssd-face'); const c = ctx.faceEl(id, 2); if (c) f.append(c); return f; };
  async function act(command) {
    if (busy) return { ok: false };
    busy = true;
    let r;
    try { r = await ctx.roster(command); } finally { busy = false; }
    if (r?.ok) ctx.sfx.buy?.(); else if (r && !r.storage) { ctx.sfx.deny(); ctx.toast(r.why || '현재 상태를 다시 확인해 주세요.'); }
    ctx.refresh();
    return r || { ok: false };
  }
  /* 다음 레벨(nextLv)이 있으면 달라지는 숫자를 '지금 → 다음'으로 같은 자리에 보여준다. */
  function values(tag, now, next) {
    now = keepTogether(now); if (next) next = keepTogether(next);
    const p = el(tag);
    for (const part of ctx.withNextValues(now, next)) {
      if (typeof part === 'string') p.append(document.createTextNode(part));
      else p.append(document.createTextNode(part[0] + '\u00a0→\u00a0'), el('strong', 'ssd-up', part[1]));
    }
    return p;
  }
  function abilities(id, nextLv = 0) {
    const d = ctx.data(), H = ctx.HEROES[id];
    const box = el('div', 'ssd-abilities');
    if (!H) return box;
    const notes = ctx.combatNotes(d, id);
    const next = nextLv ? ctx.combatNotes(d, id, nextLv) : null;
    box.append(el('small', 'ssd-hint', '마을 방어에서는 효과가 일부 다름'));
    const growth = ctx.growthOf(id);
    if (growth) { const g = el('div', 'ssd-ability ssd-growth'); g.append(el('b', '', growth[0]), el('small', '', growth[3] ? '기본 공격 · ' + growth[3] : '대장 기본 공격 성장'), el('p', '', growth[1]));
      const power = ctx.basicPower(d, id);
      if (power) g.append(values('p', '공격력 ' + power, next ? '공격력 ' + ctx.basicPower(d, id, nextLv) : null));
      box.append(g); }
    for (const [name, j] of [[notes?.passiveName, 0], [notes?.skillName, 1]]) {
      const desc = j ? notes?.skill : notes?.passive;
      if (!desc) continue;
      const a = el('div', 'ssd-ability');
      a.append(el('b', '', name ?? (j ? '대장 스킬' : '지속 효과')), el('small', '', j ? `스킬 충전 ${notes.cd}초` : '지속 효과'), values('p', twoLines(desc), next ? twoLines(j ? next.skill : next.passive) : null));
      box.append(a);
    }
    if (notes?.support) {
      const a = el('div', 'ssd-ability');
      a.append(el('b', '', '지원일 때'), el('p', '', keepTogether(twoLines(notes.support))));
      box.append(a);
    }
    return box;
  }

  /* 모닥불의 성장: 레벨업과 상세 효과. 편성은 여기서 바꾸지 않는다. */
  function levelUp(id) {
    const d = ctx.data();
    if (!ctx.HEROES[id] || !ctx.canLead(d, id)) return null;
    const lv = ctx.heroLv(d, id), lim = ctx.heroLimit();
    if (lv >= lim.cap) return { lv };
    const cost = ctx.heroCost(lv);
    return { lv, cost, ready: d.coins >= cost };
  }
  function growth(id) {
    const up = levelUp(id), list = el('div', 'ssd-list'), notes = abilities(id, up && up.cost != null ? up.lv + 1 : 0), out = [];
    if (up) {
      list.append(up.cost == null
        ? row({ lead: icon('up'), title: '레벨업', desc: `Lv${up.lv} · 지금 단계 최대`, right: '' })
        : row({ lead: icon('up'), title: '레벨업', desc: `Lv${up.lv} → ${up.lv + 1}`, right: price(up.cost), disabled: !up.ready, onClick: () => act({ type: 'raise-lead', id: 'mate:' + id }) }));
      out.push(list);
    }
    if (notes.childElementCount) out.push(notes);
    return out;
  }

  /* 부대 현황: 대장 · 지원 · 탄종, 강화로 정해진 출발 조건, 대장 효과 */
  function status(box) {
    const d = ctx.data(), lead = memberAt(d, 0), M = ctx.MATES;
    const list = el('div', 'ssd-list');
    if (lead && M[lead]) {
      const growth = ctx.growthOf(lead);
      list.append(row({ lead: face(lead), title: `${M[lead].name}　Lv${ctx.heroLv(d, lead)}`, desc: '대장 · ' + (growth ? growth[0] : M[lead].kind), right: '상세', onClick: () => ctx.openGrowth(lead) }));
    }
    const n = ctx.slots();
    if (n) {
      const supports = el('div', 'ssd-slots ssd-supports');
      for (let i = 1; i <= n; i++) {
        const member = memberAt(d, i);
        supports.append(slotButton(i, member, () => ctx.openTab('hero', member || lead, i)));
      }
      list.append(supports);
    }
    // 시안처럼 출격 총 이름(기관단총·산탄총·소총, 출격 화면에서 고름) 아래에 탄종
    if (ctx.ammoOpen?.() !== false) list.append(row({ lead: icon('gear'), title: ctx.gunName?.() || '탄종', desc: ctx.ammoName(), right: '정비', onClick: () => ctx.openTab('ammo') }));
    box.append(list);
    const stats = el('dl', 'ssd-metrics');
    // 시안의 이름(시작 병력 · 총알 피해 · 코인 보급)으로, 값은 강화 효과 글(store.UPGRADES)에서 그대로 읽는다
    const metric = { start: [/^(.*?)으로 출발.*$/, '시작 병력'], fire: [/^총알 피해 (.*)$/, '총알 피해'], coin: [/^받는 코인 (.*)$/, '코인 보급'] };
    for (const u of ctx.UPGRADES) {
      const text = u.effect(ctx.upgInfo(u).lv).split(' · ')[0], m = metric[u.id];
      const value = m && m[0].test(text) ? text.replace(m[0], '$1') : text;
      stats.append(el('dt', '', m ? m[1] : u.name), el('dd', '', value));
    }
    box.append(stats);
    if (lead && ctx.HEROES[lead]) { box.append(el('h3', 'ssd-band', '대장 효과')); box.append(abilities(lead)); }
  }

  // 출격과 훈련소가 같은 편성 순서와 자격 검사를 사용한다. 0은 대장, 1부터 지원.
  let trainingSlot = 0, sortieSlot = 0;
  let trainingDetail = '', sortieDetail = '';
  function skillDetail(notes, slot) {
    const panel = el('div', 'ssd-skill-detail');
    if (slot) {
      panel.append(el('b', '', '지원 스킬'), el('p', '', twoLines(notes.support).replace(' (', '\n(')));
    } else {
      panel.append(el('b', '', `${notes.skillName || '대장 스킬'} · 충전 ${notes.cd}초`));
      if (notes.skill) panel.append(el('p', '', twoLines(notes.skill)));
      if (notes.passive) panel.append(el('b', '', notes.passiveName || '지속 효과'), el('p', '', twoLines(notes.passive)));
    }
    return panel;
  }
  function revealChoice(choices, id) {
    const card = [...choices.children].find(b => b.dataset.mate === id);
    const scroll = choices.closest('.ssd-scroll, #ldPanels');
    if (!card || !scroll) return;
    card.focus({preventScroll:true});
    const detail = card.nextElementSibling;
    const end = detail?.classList.contains('ssd-skill-detail') ? detail : card;
    const top = card.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
    const bottom = end.getBoundingClientRect().bottom - scroll.getBoundingClientRect().top;
    scroll.scrollTop += Math.min(top - 12, Math.max(0, bottom - scroll.clientHeight + 20));
  }
  function memberAt(d, slot) {
    const id = slot === 0 ? d.deck.lead : d.deck.sup[d.deck.positions ? d.deck.positions.indexOf(slot - 1) : slot - 1];
    return id && ctx.joined(d, id) ? id : null;
  }
  function supportNumber(d, id) {
    const index = d.deck.sup.indexOf(id);
    return (d.deck.positions?.[index] ?? index) + 1;
  }
  function slotButton(i, member, onClick) {
    const button = el('button', 'ssd-slot');
    button.type = 'button';
    button.dataset.slot = i;
    button.append(el('span', '', i ? '지원 ' + i : '대장'),
      member ? face(member) : el('span', 'ssd-empty', '+'),
      el('b', '', member ? ctx.MATES[member].name : '빈 칸'));
    button.addEventListener('click', onClick);
    return button;
  }
  function rosterPicker(head, choices, slot, onSlot, onPick, expanded, leadOpen = true) {
    const d = ctx.data(), slots = el('div', 'ssd-slots');
    const current = memberAt(d, slot);
    for (let i = leadOpen ? 0 : 1; i <= ctx.slots(); i++) {
      const member = memberAt(d, i);
      const button = slotButton(i, member, () => { if (!busy) { ctx.sfx.click(); onSlot(i); } });
      button.setAttribute('aria-pressed', String(slot === i));
      slots.append(button);
    }
    head.append(slots);
    for (const x of ctx.MATE_IDS) {
      if (!ctx.joined(d, x)) continue; // ownership, not the legacy unlock hint
      if (slot ? !ctx.canSup(d, x) || x === d.deck.lead : !ctx.canLead(d, x)) continue;
      const other = supportNumber(d, x);
      const reason = ctx.isAway(d, x) ? '파견 중' : slot && other && other !== slot ? '지원 ' + other : '';
      const b = el('button', 'ssd-pick');
      b.type = 'button';
      b.dataset.mate = x;
      b.disabled = !!reason;
      b.setAttribute('aria-pressed', String(x === current));
      const info = el('span', 'ssd-candidate');
      const notes = ctx.combatNotes(d, x);
      const skill = notes?.skillName;
      const heading = el('span', 'ssd-candidate-title');
      heading.append(el('b', '', ctx.MATES[x].name), el('span', '', slot ? '★' + d.mates[x].star + ' · 지원' : 'Lv' + ctx.heroLv(d, x) + (skill ? ' · ' + skill : '')));
      const summary = slot ? notes?.supportSummary || '지원' : notes?.leadSummary || ctx.MATES[x].kind;
      info.append(heading, el('small', '', keepTogether(summary)));
      const state = reason || (x === current ? '편성 중' : '선택');
      b.append(ctx.faceEl(x, 1), info, el('span', 'ssd-pick-state', state));
      b.addEventListener('click', () => { if (!busy) onPick(x); });
      b.setAttribute('aria-expanded', String(!!notes && x === expanded));
      choices.append(b);
      if (notes && x === expanded) choices.append(skillDetail(notes, slot));
    }
    if (!choices.childElementCount) choices.append(el('p', 'ssd-hint', '편성할 동료가 없어요.'));
  }
  function change(slot, id, current) {
    if (!slot) return {type:'set-lead', id:'mate:' + id};
    return {type:'set-support', slot:slot - 1,
      previous:current ? 'mate:' + current : null, id:id ? 'mate:' + id : null};
  }
  function sortie(head, choices, leadOpen, redraw) {
    head.replaceChildren();
    choices.replaceChildren();
    if (sortieSlot > ctx.slots()) sortieSlot = 0;
    if (!leadOpen) sortieSlot = Math.max(1, sortieSlot);
    const slot = sortieSlot, current = memberAt(ctx.data(), slot);

    const select = async id => {
      if (busy) return;
      if (id === current) {
        sortieDetail = sortieDetail === id ? '' : id;
        redraw();
        revealChoice(choices, id);
        return;
      }
      busy = true;
      try {
        const result = await ctx.roster(change(slot, id, current));
        if (result.ok) {
          sortieDetail = id || '';
          ctx.sfx.click();
        } else if (!result.storage) ctx.toast(result.why || '편성을 다시 확인해 주세요.');
        redraw();
        if (result.ok && id) revealChoice(choices, id);
      } finally { busy = false; }
    };
    rosterPicker(head, choices, slot, i => {
      sortieSlot = i; sortieDetail = '';
      redraw();
      choices.closest('#ldPanels').scrollTop = 0;
    }, select, sortieDetail, leadOpen);
    const line = el('div', 'ssd-choice-info');
    const notes = current && ctx.combatNotes(ctx.data(), current);
    const skill = slot ? current && ctx.MATES[current].name + ' · 지원 ' + slot : notes?.skillName;
    line.append(el('span', '', skill || (slot ? '지원 동료 선택' : '대장 선택')));
    if (slot && current) {
      const remove = el('button', 'ssd-link', '빼기');
      remove.type = 'button';
      remove.addEventListener('click', () => select(null));
      line.append(remove);
    }
    head.append(line);
  }
  function formation(box) {
    const d = ctx.data(), M = ctx.MATES;
    const available = ctx.MATE_IDS.filter(id => ctx.joined(d, id));
    if (!available.includes(view)) view = available.includes(d.deck.lead) ? d.deck.lead : available[0];
    const n = ctx.slots();
    if (trainingSlot > n) trainingSlot = 0;
    const slot = trainingSlot, current = memberAt(d, slot);
    const id = view;
    if (!id) { box.append(el('p', 'ssd-hint', '아직 합류한 동료가 없어요.')); return; }
    const isLead = d.deck.lead === id, inSup = d.deck.sup.includes(id), away = ctx.isAway(d, id);
    const gallery = el('div', 'ssd-gallery');
    const actor = el('img', 'ssd-actor');
    if (ctx.paintBust(actor, id)) gallery.append(actor);
    const text = el('div', 'ssd-gallery-text');
    const growth = ctx.HEROES[id] && ctx.growthOf(id);
    text.append(el('div', 'ssd-kicker', `${isLead ? '대장' : inSup ? '지원' : '동료'} · ${growth ? growth[0] : M[id].kind}`));
    text.append(el('h2', '', M[id].name));
    // 시안처럼 이름 아래에는 대표 스킬 이름만, 성장 유형 설명과 레벨업은 모닥불의 성장에서
    const skillName = slot ? '★' + d.mates[id].star + ' · 지원' : ctx.combatNotes(d, id)?.skillName;
    if (skillName) text.append(el('p', 'ssd-hint', skillName));
    {
      const more = el('button', 'ssd-link', '상세 · 레벨업 ›');
      more.type = 'button';
      more.addEventListener('click', () => ctx.openGrowth(id));
      text.append(more);
    }
    gallery.append(text);
    const fixed = el('div', 'ssd-fixed');
    const choices = el('div', 'ssd-choices');
    const refresh = () => render('scrHero', 'hero');
    rosterPicker(fixed, choices, slot, i => {
      box.querySelector('.ssd-scroll').scrollTop = 0;
      trainingSlot = i; trainingDetail = '';
      view = memberAt(d, i) || available.find(x => x !== d.deck.lead && ctx.canSup(d, x) && !d.deck.sup.includes(x) && !ctx.isAway(d, x));
      refresh();
    }, x => {
      ctx.sfx.click();
      trainingDetail = trainingDetail === x ? '' : x;
      view = x;
      refresh();
      revealChoice(box.querySelector('.ssd-choices'), x);
    }, trainingDetail);
    if (id !== current) {
      const preview = [...choices.children].find(b => b.dataset.mate === id);
      preview?.classList.add('ssd-preview');
    }
    fixed.append(gallery);
    const remove = slot && current === id;
    const label = remove ? '지원 빼기' : slot ? '지원 ' + slot + ' 임명' : isLead ? '편성 완료' : '대장 임명';
    const main = el('button', 'ssd-assign', label);
    main.type = 'button';
    main.disabled = busy || (!remove && (away || (slot ? isLead || inSup || !ctx.canSup(d,id) : !ctx.canLead(d,id))));
    main.addEventListener('click', async () => {
      if (!slot && isLead) { ctx.sfx.click(); ctx.goHome(); return; }
      const result = await act(change(slot, remove ? null : id, current));
      if (result.ok && slot) {
        view = memberAt(ctx.data(), trainingSlot) || id;
        refresh();
      }
    });
    gallery.append(main);
    box.append(fixed);
    const lower = scrollBody(box);
    lower.append(choices);
    const nextSlot = ctx.petOpen() && n < ctx.PET_SLOTS.length ? ctx.PET_SLOTS[n] : 0;
    if (nextSlot) {
      const list = el('div', 'ssd-list');
      list.append(row({ lead: icon('crew'), title: '지원 칸 열기', desc: `지원 칸 ${n} → ${n + 1}`, right: price(nextSlot), disabled: d.coins < nextSlot,
      onClick: () => { if (d.coins < nextSlot) { ctx.sfx.deny(); return; } act({ type: 'buy-slot' }); } }));
      lower.append(list);
    }
  }

  /* 부대 강화: 공방 그림, 항목 아이콘 · 단계 · 오른쪽 가격(구매는 기존 buyUpgrade) */
  function upgrades(box) {
    const d = ctx.data();
    box.append(el('div', 'ssd-panorama'));
    box.append(el('h3', 'ssd-band', '부대 강화'));
    const list = el('div', 'ssd-list');
    for (const u of ctx.UPGRADES) {
      const st = ctx.upgInfo(u), lv = st.lv, cost = ctx.upgCost(lv);
      const blocked = st.maxed || st.locked;
      const fin = ctx.finalOf?.(u);
      if (fin) {   // 최종 강화(무한모드 효과): 같은 줄에 +N 단계와 가격
        list.append(row({ lead: icon('upg-' + u.id), title: `${u.id === 'coin' ? '코인 보급' : u.name} · ${fin.name} +${fin.n}`, desc: `+${fin.n} → +${fin.n + 1} · 침식 수색 ${fin.what} ${fin.next}`,
          right: price(fin.cost), disabled: d.coins < fin.cost, onClick: () => ctx.buyFinal(u) }));
        continue;
      }
      const condition=st.locked&&st.at ? `
레벨 ${st.at} 클리어 필요` : '';
      const desc=blocked ? `Lv${lv} · ${u.effect(lv).split(' · ')[0]}${condition}` : `Lv${lv} → ${lv + 1} · ${u.effect(lv + 1).split(' · ')[0]}`;
      list.append(row({ lead: icon('upg-' + u.id), title: u.id === 'coin' ? '코인 보급' : u.name, desc, cls:condition?'ssd-upg-locked':'',
        right: st.maxed ? '최대' : st.locked ? '잠김' : price(cost), disabled: blocked || d.coins < cost,
        onClick: () => ctx.buyUpgrade(u) }));
    }
    box.append(list);
  }

  function render(screenId, tab) {
    const box = host(screenId);
    if (!box) return;
    const old = box.querySelector('.ssd-scroll');
    watchers.get(old)?.observer.disconnect();
    const top = box.dataset.tab === tab ? old?.scrollTop || 0 : 0;
    const oldActor = box.querySelector('img.ssd-actor.bust');
    if (oldActor) disposeMotion(oldActor);
    box.replaceChildren();
    const screen = document.getElementById(screenId);
    const on = screen?.dataset.villageGroup === 'training' && ['status', 'hero', 'upg'].includes(tab);
    box.hidden = !on;
    screen?.toggleAttribute('data-ssd-train', on);
    if (!on) return;
    box.dataset.tab = tab;
    if (tab === 'status') status(scrollBody(box));
    else if (tab === 'hero') formation(box);
    else upgrades(scrollBody(box));
    const scroll = box.querySelector('.ssd-scroll');
    if (scroll) scroll.scrollTop = top;
  }
  return { render, sortie, track, growth, resetSortie() { sortieSlot = 0; sortieDetail = ''; },
    setView(id, slot) {
      trainingDetail = '';
      trainingSlot = slot ?? supportNumber(ctx.data(), id);
      view = id;
    } };
}
