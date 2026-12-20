/* SSD7 훈련소(#613 3단계): 마을에서 연 훈련소 탭(부대 현황 · 영웅 편성 · 부대 강화)의 표시 계층.
   상태는 읽기만 하고, 바꾸는 일은 기존 명령(M02 raise-lead · set-lead · toggle-support · buy-slot, 강화 구매)과
   기존 화면 이동(openBuilding)으로만 한다. 새 저장 · 규칙 · 라우터 없음. 바깥 글자는 textContent로만 넣는다. */
export function createTrainingView(ctx) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const icon = k => { const i = el('i', 'ssd-icon ssd-icon-' + k); i.setAttribute('aria-hidden', 'true'); return i; };
  let busy = false, view = '', showAbilities = false;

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
    if (r?.ok) ctx.sfx.buy?.(); else if (r && !r.storage) { ctx.sfx.deny(); if (r.why) ctx.toast(r.why); }
    ctx.refresh();
    return r || { ok: false };
  }
  function abilities(id) {
    const d = ctx.data(), H = ctx.HEROES[id];
    const box = el('div', 'ssd-abilities');
    if (!H) return box;
    const lv = ctx.heroLv(d, id);
    const growth = ctx.growthOf(id);
    if (growth) { const g = el('div', 'ssd-ability ssd-growth'); g.append(el('b', '', growth[0]), el('small', '', '대장 성장 · V3'), el('p', '', growth[1])); box.append(g); }
    for (const [skill, j] of [[H.passive, 0], [H.skill, 1]]) {
      if (!skill) continue;
      const a = el('div', 'ssd-ability');
      a.append(el('b', '', skill.name), el('small', '', j ? `스킬 · ${skill.cd}초` : '지속 효과'), el('p', '', skill.text(lv)));
      box.append(a);
    }
    return box;
  }

  /* 부대 현황: 대장 · 지원 · 탄종, 강화로 정해진 출발 조건, 대장 효과 */
  function status(box) {
    const d = ctx.data(), lead = d.deck.lead, M = ctx.MATES;
    const list = el('div', 'ssd-list');
    if (lead && M[lead]) {
      const growth = ctx.growthOf(lead);
      list.append(row({ lead: face(lead), title: `${M[lead].name}　Lv.${ctx.heroLv(d, lead)}`, desc: '대장 · ' + (growth ? growth[0] : M[lead].kind), right: '상세', onClick: () => ctx.openTab('hero', lead) }));
    }
    const n = ctx.slots();
    for (let i = 0; i < n; i++) {
      const id = d.deck.sup[i];
      list.append(row({ lead: id ? face(id) : icon('crew'), title: id ? '지원 · ' + M[id].name : '지원 · 빈 칸', right: '변경', onClick: () => ctx.openTab('hero', id || lead) }));
    }
    // 시안처럼 출격 총 이름(기관단총·산탄총·소총, 출격 화면에서 고름) 아래에 탄종
    list.append(row({ lead: icon('gear'), title: ctx.gunName?.() || '탄종', desc: ctx.ammoName(), right: '정비', onClick: () => ctx.openTab('ammo') }));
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

  /* 영웅 편성: 고른 영웅 전신 → 얼굴 줄 → 대장 강화 · 지원 편성 → 대장 임명 / 편성 완료 */
  function formation(box) {
    const d = ctx.data(), M = ctx.MATES;
    const available = ctx.MATE_IDS.filter(id => ctx.joined(d, id));
    if (!available.includes(view)) view = available.includes(d.deck.lead) ? d.deck.lead : available[0];
    const id = view;
    if (!id) { box.append(el('p', 'ssd-hint', '아직 합류한 동료가 없어요.')); return; }
    const isLead = d.deck.lead === id, inSup = d.deck.sup.includes(id), away = ctx.isAway(d, id);
    const gallery = el('div', 'ssd-gallery');
    const pose = ctx.poseOf(id);
    if (pose) { const a = el('img', 'ssd-actor'); a.src = pose; a.alt = ''; a.decoding = 'async'; gallery.append(a); }
    const text = el('div', 'ssd-gallery-text');
    const growth = ctx.HEROES[id] && ctx.growthOf(id);
    text.append(el('div', 'ssd-kicker', `${isLead ? '대장' : inSup ? '지원' : '동료'} · ${growth ? growth[0] : M[id].kind}`));
    text.append(el('h2', '', M[id].name));
    // 시안처럼 이름 아래에는 대표 스킬 이름만, 성장 유형 설명은 상세 보기에서
    const skillName = ctx.HEROES[id]?.skill?.name;
    if (skillName) text.append(el('p', 'ssd-hint', skillName));
    if (ctx.HEROES[id]) {
      const more = el('button', 'ssd-link', showAbilities ? '상세 닫기 ‹' : '상세 보기 ›');
      more.type = 'button';
      more.addEventListener('click', () => { ctx.sfx.click(); showAbilities = !showAbilities; render('scrHero', 'hero'); });
      text.append(more);
    }
    gallery.append(text);
    box.append(gallery);
    if (showAbilities) box.append(abilities(id));
    const roster = el('div', 'ssd-roster');
    for (const x of available) {
      const b = el('button', 'ssd-pick');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(x === id));
      b.append(face(x), el('span', '', M[x].name));
      b.addEventListener('click', () => { ctx.sfx.click(); view = x; render('scrHero', 'hero'); });
      roster.append(b);
    }
    box.append(roster);
    const list = el('div', 'ssd-list');
    if (ctx.canLead(d, id)) {
      const lv = ctx.heroLv(d, id), lim = ctx.heroLimit(), cap = lim.cap;
      if (lv >= cap) list.append(row({ lead: icon('up'), title: '대장 강화', desc: `Lv.${lv} · ` + (lim.settlementLocked ? '첫 정착 뒤에 강화' : '지금 단계 최대'), right: '' }));
      else {
        const cost = ctx.heroCost(lv);
        list.append(row({ lead: icon('up'), title: '대장 강화', desc: `Lv.${lv} → ${lv + 1}`, right: price(cost), disabled: d.coins < cost,
          onClick: () => { if (d.coins < cost) { ctx.sfx.deny(); return; } act({ type: 'raise-lead', id: 'mate:' + id }); } }));
      }
    }
    const n = ctx.slots();
    if (isLead && n) {
      // 시안: 대장 화면에서 지원 편성 줄 — 지금 지원을 보여 주고, 누르면 지원으로 넣을 동료 쪽으로 넘긴다
      const names = d.deck.sup.map(x => M[x]?.name).filter(Boolean).join(' · ');
      const next = available.find(x => x !== id && ctx.canSup(d, x));
      list.append(row({ lead: icon('crew'), title: '지원 편성', desc: names || '지원 선택', right: '›', disabled: !next,
        onClick: () => { ctx.sfx.click(); view = d.deck.sup[0] || next; render('scrHero', 'hero'); } }));
    }
    if (ctx.canSup(d, id) && !isLead) {
      const full = d.deck.sup.length >= n;
      const desc = inSup ? `지원 중 · ${d.deck.sup.length}/${n}` : away ? '파견 중이라 편성할 수 없어요' : !n ? '지원 칸이 잠겨 있어요' : full ? `지원 칸이 찼어요 · ${d.deck.sup.length}/${n}` : `지원 칸 ${d.deck.sup.length}/${n}`;
      list.append(row({ lead: icon('crew'), title: '지원 편성', desc, right: inSup ? '빼기' : '넣기', disabled: !inSup && (away || !n || full),
        onClick: () => act({ type: 'toggle-support', id: 'mate:' + id }) }));
    }
    const nextSlot = ctx.petOpen() && n < ctx.PET_SLOTS.length ? ctx.PET_SLOTS[n] : 0;
    if (nextSlot) list.append(row({ lead: icon('crew'), title: '지원 칸 열기', desc: `지원 칸 ${n} → ${n + 1}`, right: price(nextSlot), disabled: d.coins < nextSlot,
      onClick: () => { if (d.coins < nextSlot) { ctx.sfx.deny(); return; } act({ type: 'buy-slot' }); } }));
    if (list.childElementCount) box.append(list);
    const main = el('button', 'ssd-primary', isLead ? '편성 완료' : away ? '파견 중 · 대장 불가' : '대장 임명');
    main.type = 'button';
    main.disabled = busy || (!isLead && (away || !ctx.canLead(d, id)));
    main.addEventListener('click', () => { if (isLead) { ctx.sfx.click(); ctx.goHome(); } else act({ type: 'set-lead', id: 'mate:' + id }); });
    box.append(main);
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
      list.append(row({ lead: icon('upg-' + u.id), title: u.id === 'coin' ? '코인 보급' : u.name, desc: blocked ? `Lv.${lv} · ${u.effect(lv).split(' · ')[0]}` : `Lv.${lv} → ${lv + 1} · ${u.effect(lv + 1).split(' · ')[0]}`,
        right: st.maxed ? '최대' : st.locked ? '상한' : price(cost), disabled: blocked || d.coins < cost,
        onClick: () => ctx.buyUpgrade(u) }));
    }
    box.append(list);
  }

  /* 위 오른쪽 자원: 코인 · 부품 · 별(마을 홈과 같은 그림) */
  function wallet(screen, on) {
    const sheet = screen?.querySelector('.sheet');
    if (!sheet) return;
    let w = sheet.querySelector(':scope > .ssd-wallet');
    if (!on) { if (w) w.hidden = true; return; }
    if (!w) { w = el('div', 'ssd-wallet'); sheet.prepend(w); }
    w.hidden = false;
    const d = ctx.data();
    w.replaceChildren(...[['coins', d.coins, '코인'], ['parts', d.parts, '부품'], ['stars', ctx.stars(), '별']].map(([k, n, name]) => {
      const s = el('span'); s.title = name; s.append(el('i', 'hud-art hud-' + k), el('b', '', ctx.ko(n))); return s;
    }));
  }
  function render(screenId, tab) {
    const box = host(screenId);
    if (!box) return;
    box.replaceChildren();
    const screen = document.getElementById(screenId);
    wallet(screen, screen?.dataset.villageGroup === 'training');
    const on = screen?.dataset.villageGroup === 'training' && ['status', 'hero', 'upg'].includes(tab) && !(tab === 'upg' && ctx.finalOpen());
    box.hidden = !on;
    screen?.toggleAttribute('data-ssd-train', on);
    if (!on) return;
    box.dataset.tab = tab;
    if (tab === 'status') status(box);
    else if (tab === 'hero') formation(box);
    else upgrades(box);
  }
  return { render, setView(id) { view = id; showAbilities = false; } };
}
