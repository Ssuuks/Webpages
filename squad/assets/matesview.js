/* 동료 숙소(scrHero) · 무전탑(scrPet) 화면(STORY.md 12절 · lore/SYSTEMS.md 3 · 8절 — PLAN.md 단계 3). 셈은 mates.js, 대사는 story.js.
   main.js는 ctx로 그리기 도구(얼굴 · 소리 · 알림 · 저장)만 넘긴다 — main.js를 키우지 않는다 */
import { MATES, MATE_IDS, HEROES, PETS, BIOMES, CAPS, STAR_MAX, STAR_TRAIT, CALL, PET_SLOTS, heroCost } from './roster.js';
import { heroLvOf, addHeroLv } from './store.js';
import { mateOf, joined, canLead, canSup, supLv, nextStep, sigLeft, stepUp, callOnce, callMany, givePick, callOdds, packLeft, buyPack, setLead, toggleSup, resPct, isAway, pityOf, deckIds } from './mates.js';
import { MATE_LINES, RES_OPEN } from './story.js';
import { bondInfo, pairLine, shoutOf } from './bond.js';
import { dispatch, sendInfo } from './send.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const dia = (n) => '◆'.repeat(n) + '◇'.repeat(Math.max(0, STAR_MAX - n));
const ko = (n) => (n | 0).toLocaleString('ko');

/* ctx: { data(), save(), sfx, vibe, toast, notice, faceEl, petFaceEl, renderTitle, heroLimit, nextCapText, lvName, eul, compact, petOpen, pickForCard() → bool } */
export function createMatesView(ctx) {
  let view = '';      // 숙소에서 보는 동료
  let radioView = ''; // 무전탑에서 보는 동료
  const D = () => ctx.data();
  const face = (id, scale) => (HEROES[id] ? ctx.faceEl(id, scale) : el('span', 'fallback', '?'));   // 단계 4: 아홉 모두 30×30 얼굴
  const slots = () => (ctx.petOpen() ? D().pets.slots : 0);
  const done = () => { ctx.save(); ctx.renderTitle(); };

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
  function roleBoxes(id, m) {
    const box = el('div', 'mate-roles');
    const lead = el('div', 'skill-box');
    const H = HEROES[id], P = PETS[id], M = MATES[id];
    const shout = shoutOf(D(), id);
    const rp = m && m.res ? resPct(m.res) : null;
    if (M.lead && H) {
      const lv = Math.max(1, heroLvOf(D(), id));
      lead.innerHTML = `<b>대장일 때 · Lv${lv}</b>스킬 · ${H.skill.name}: ${H.skill.text(lv)}<br>패시브 · ${H.passive.name}: ${H.passive.text(lv)}` +
        `<br><small>스킬 외침 · “${shout || H.line}”</small>` + (H.skillB ? `<br><small>원정에서는 ${H.passiveB.name}: ${H.passiveB.text(lv)}</small>` : '') + `<br>${traitLine(m ? m.star : 1)}` + (rp ? `<br><em>공명 ${m.res}: 원정에서 패시브 · 스킬 수치 +${rp.lead}%</em>` : '');
    } else lead.innerHTML = '<b>대장일 때</b>—';
    const sup = el('div', 'skill-box');
    if (M.sup && P) {
      const lv = supLv(D(), id), st = m ? m.star : 1;
      sup.innerHTML = `<b>지원일 때 · ${dia(st)}</b>${P.fxName}: ${P.text(lv)}` + (st < STAR_MAX ? `<br><em>${st + 1}성: ${P.text(lv + 2)}</em>` : '') +
        `<br><small>스킬 외침 · “${shout || P.line}” — 솜씨가 터지면 얼굴이 반짝여요</small>` + (rp ? `<br><em>공명 ${m.res}: 원정에서 솜씨 확률 ×${(1 + rp.sup / 100).toFixed(2)}</em>` : '');
    } else sup.innerHTML = '<b>지원일 때</b>—';
    box.append(lead, sup);
    return box;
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
    // Existing unlocked bond lines only. BR4 will pass approved expanded data
    // through the same interface; the renderer selects one display form.
    if (ctx.storyGuard?.({mate:id})) {
      const episodes = Array.from({length:5},(_,i)=>ctx.bondEpisode?.(id,i+1)).filter(Boolean);
      if (episodes.length) {
        const details = el('details','br-bond-replay');
        details.append(el('summary','','인연 이야기 다시 보기'));
        const tabs = el('div','row'), content = el('div','br-bond-lines');
        const choose = episode => {
          const useCompact = episode.kind === 'expanded' && episode.compactFallback?.length &&
            (window.innerHeight <= 640 || episode.lines.length > 6);
          const lines = useCompact ? episode.compactFallback : episode.lines;
          content.replaceChildren();
          for (const line of lines || []) {
            const who = MATES[line.who]?.name;
            content.append(el('p','',who ? who+' · '+line.text : line.text));
          }
          for (const b of tabs.children) b.setAttribute('aria-pressed',String(Number(b.dataset.lv)===episode.lv));
        };
        for (const episode of episodes) {
          const b=el('button','btn small',episode.lv+'단계');
          b.type='button'; b.dataset.lv=String(episode.lv);
          b.addEventListener('click',()=>choose(episode)); tabs.append(b);
        }
        details.append(tabs,content); choose(episodes[episodes.length-1]); box.append(details);
      }
    }
    return box;
  }

  /* 동료 카드(아홉 칸) */
  function card(id, cur, onPick, sub) {
    const d = D(), m = mateOf(d, id);
    const away = isAway(d, id);
    const currentShout = HEROES[id]?.line || PETS[id]?.line || MATE_LINES[id]?.call || '';
    const b = el('button', 'hero-pick' + (id === cur ? ' sel' : '') + (m ? '' : ' locked') + (away ? ' away' : ''));
    b.setAttribute('aria-pressed', String(id === cur));
    if (away) b.setAttribute('aria-label', `${MATES[id].name} · 파견 중`);
    b.appendChild(face(id, 2));
    b.appendChild(el('span', '', MATES[id].name + (m && HEROES[id] ? ` Lv${heroLvOf(d, id)}` : '')));
    b.appendChild(el('small', 'mate-dia', m ? dia(m.star) + (m.res ? ` 공명 ${m.res}` : '') : MATES[id].joinText));
    if (m && sub) b.appendChild(el('small', '', sub(id, m)));
    if (away) b.appendChild(el('small', 'mate-away', '파견 중'));
    b.appendChild(el('small', 'mate-shout', `외침 · “${shoutOf(d, id) || currentShout}”`));
    b.addEventListener('click', () => { ctx.sfx.click(); onPick(id); });
    return b;
  }

  /* ---------- 동료 숙소: 위에 덱, 가운데 고른 동료, 아래 아홉 ---------- */
  function renderHouse() {
    const d = D();
    document.getElementById('hCoins').textContent = ctx.compact(d.coins);
    if (!view || !MATES[view]) view = d.deck.lead || MATE_IDS.find((x) => joined(d, x)) || MATE_IDS[0];
    // 덱 줄
    const deck = document.getElementById('heroDeck');
    deck.textContent = '';
    const slot = (id, label, onClick) => {
      const s = el('button', 'deck-slot' + (id ? '' : ' empty'));
      if (id) s.appendChild(face(id, 1));
      s.appendChild(el('span', '', id ? MATES[id].name : '＋'));
      s.appendChild(el('small', '', label));
      if (onClick) s.addEventListener('click', onClick); else s.disabled = !id;
      if (id) s.addEventListener('click', () => { ctx.sfx.click(); view = id; renderHouse(); });
      return s;
    };
    deck.appendChild(slot(d.deck.lead, '대장'));
    const n = slots();
    for (let i = 0; i < PET_SLOTS.length; i++) {
      const id = d.deck.sup[i];
      if (i < n) deck.appendChild(slot(id || '', id ? `지원 ${i + 1}` : '빈 지원 칸'));
      else if (!ctx.petOpen()) deck.appendChild(slot('', i === 0 ? '1회차 엔딩에 열려요' : '잠김'));
      else if (i === n) {
        const cost = PET_SLOTS[i];
        deck.appendChild(slot('', `칸 열기 ${ko(cost)}`, () => {
          if (d.coins < cost) { ctx.sfx.deny(); ctx.toast(`코인 ${ko(cost)}이 있으면 지원 칸이 하나 더 열려요`); return; }
          d.coins -= cost; d.pets.slots++; ctx.sfx.buy(); done(); renderHouse();
        }));
      } else deck.appendChild(slot('', '잠김'));
    }
    const pairBox = document.getElementById('heroPair');
    pairBox.replaceChildren();
    const pair = pairLine(d, deckIds(d));
    pairBox.hidden = !pair;
    if (pair) {
      pairBox.append(el('b', '', '짝 대화'));
      for (const [mate, text] of pair.lines) pairBox.append(el('p', '', `${MATES[mate].name}: “${text}”`));
    }
    // 고른 동료
    const id = view, M = MATES[id], m = mateOf(d, id);
    const box = document.getElementById('heroDetail');
    const detailsOpen = box.dataset.mate === id && !!box.querySelector('details[open]');
    box.dataset.mate = id;
    box.textContent = '';
    const top = el('div', 'hero-top');
    const pf = el('div', 'portrait');
    pf.appendChild(face(id, 3));
    const info = el('div');
    info.appendChild(el('div', 'hero-name', M.name + (m && HEROES[id] ? ` Lv${heroLvOf(d, id)}` : '')));
    info.appendChild(el('span', 'hero-role', M.kind));
    info.appendChild(el('p', 'hero-line mate-dia', m ? `${dia(m.star)}${m.res ? ` · 공명 ${m.res}` : ''}` : `잠김 · ${M.joinText}`));
    const currentShout = HEROES[id]?.line || PETS[id]?.line || MATE_LINES[id]?.call || '';
    info.appendChild(el('p', 'hero-line mate-shout-detail', `스킬 외침 · “${shoutOf(d, id) || currentShout}”`));
    top.append(pf, info);
    box.appendChild(top);
    const bond = bondProgress(d, id);
    if (bond) box.append(bond);

    const act = el('div', 'stack');
    act.style.marginTop = '12px';
    if (m) {
      // 대장 레벨(코인) — 57절 상한 단계
      if (canLead(d, id)) {
        const lvH = heroLvOf(d, id), lim = ctx.heroLimit(), cap = lim.cap;
        if (lvH >= cap) {
          act.appendChild(el('p', 'muted hero-cap', lim.at ? `${ctx.lvName(lim.at, 1)}${ctx.eul(lim.at)} 깨면 Lv${cap + 1}까지 올릴 수 있어요`
            : lim.stage >= 4 ? `최종 레벨이에요(Lv${CAPS.heroFinal})` : ctx.nextCapText(lim.stage, 'hero')));
        } else {
          const cost = heroCost(lvH);
          const up = el('button', 'btn');
          up.innerHTML = `대장 Lv${lvH} → Lv${lvH + 1} · <span class="coinchip">${ko(cost)}</span>`;
          up.disabled = d.coins < cost;
          up.addEventListener('click', () => {
            if (d.coins < cost) { ctx.sfx.deny(); return; }
            d.coins -= cost; addHeroLv(d, id); ctx.sfx.buy(); done(); renderHouse();
          });
          act.appendChild(up);
        }
        const isLead = d.deck.lead === id;
        const sel = el('button', 'btn primary', isAway(d, id) ? '파견 중 · 대장으로 편성 불가' : isLead && !ctx.pickingForCard() ? '대장으로 출격 중' : '대장으로 출격');
        sel.dataset.brDeck = 'lead';
        sel.disabled = isAway(d, id) || (isLead && !ctx.pickingForCard());
        sel.addEventListener('click', () => { if (!setLead(d, id)) { ctx.sfx.deny(); return; } ctx.sfx.click(); ctx.save(); if (ctx.pickForCard()) return; ctx.renderTitle(); renderHouse(); });
        act.appendChild(sel);
      }
      if (canSup(d, id)) {
        const inDeck = d.deck.sup.includes(id), n = slots();
        const b = el('button', 'btn', inDeck ? '지원에서 빼기' : isAway(d, id) ? '파견 중 · 지원으로 편성 불가' : !n ? '지원 칸은 1회차 엔딩에 열려요' : d.deck.sup.length >= n ? `지원 칸이 찼어요 (${d.deck.sup.length}/${n})` : `지원으로 함께 (${d.deck.sup.length}/${n})`);
        b.dataset.brDeck = 'support';
        b.disabled = !inDeck && (isAway(d, id) || !n || d.deck.sup.length >= n);
        b.addEventListener('click', () => { if (!toggleSup(d, id, n)) { ctx.sfx.deny(); return; } ctx.sfx.click(); done(); renderHouse(); });
        act.appendChild(b);
      }
      if (ctx.petOpen()) act.appendChild(el('p', 'muted', `신호 ${m.sig}${sigLeft(m) ? ` · 다음 ${nextStep(m).k === 'star' ? `${nextStep(m).to}성` : `공명 ${nextStep(m).to}`}까지 ${sigLeft(m)}` : ' · 무전탑에서 올릴 수 있어요'}`));
    }
    box.appendChild(act);
    addRoleDetails(box, id, m, detailsOpen);
    const list = document.getElementById('heroList');
    const offset = list.scrollLeft;
    list.textContent = '';
    for (const x of MATE_IDS) list.appendChild(card(x, view, (v) => { view = v; renderHouse(); }, (i) => (d.deck.lead === i ? '대장' : d.deck.sup.includes(i) ? '지원' : MATES[i].kind)));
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
      up.disabled = left > 0;
      up.addEventListener('click', () => { const r = stepUp(d, id); if (!r) { ctx.sfx.deny(); return; } done(); renderRadio(); afterStep(id, r); });
      act.appendChild(up);
      if (d.call.pick > 0) {
        const g = el('button', 'btn glow');
        g.textContent = `고르는 신호 ${d.call.pick}개를 ${M.name}에게`;
        g.addEventListener('click', () => {
          const r = givePick(d, id);
          if (!r) { ctx.sfx.deny(); return; }
          ctx.sfx.join(); done(); renderRadio();
          ctx.toast(`${M.name} 신호 +${r.n}`, 1600);
          if (r.first) ctx.notice(`${M.name} 응답!`, firstLines([id]), [{ label: '좋아요!', primary: true }]);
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
    one.disabled = d.parts < CALL.parts;
    one.addEventListener('click', () => doCall(1));
    const ten = el('button', 'btn');
    ten.innerHTML = `10번 호출 · 부품 ${CALL.parts * 10}`;
    ten.disabled = d.parts < CALL.parts * 10;
    ten.addEventListener('click', () => doCall(10));
    row.append(one, ten);
    call.appendChild(row);
    const pk = el('button', 'btn');
    pk.style.cssText = 'width:100%;margin-top:8px';
    const pl = packLeft(d);
    pk.innerHTML = `부품 꾸러미 +${CALL.pack.parts} · <span class="coinchip">${ko(CALL.pack.coins)}</span> <small>(이번 출격 ${pl}/${CALL.pack.per})</small>`;
    pk.disabled = pl <= 0 || d.coins < CALL.pack.coins;
    pk.addEventListener('click', () => { if (!buyPack(d)) { ctx.sfx.deny(); return; } ctx.sfx.buy(); done(); renderRadio(); });
    call.appendChild(pk);
    const odds = el('p', 'muted');
    const pct = (callOdds() * 100).toFixed(1);
    const pity = pityOf(d);
    odds.textContent = `호출 하나: 동료 아홉 가운데 하나(각 ${pct}%)의 신호 ${CALL.sig}. ${pity}번째 호출마다 원하는 동료에게 줄 '고르는 신호' ${CALL.pick} — 지금 ${d.call.pity}/${pity}. ` +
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
      button.disabled = info.out.length >= info.slots;
      button.append(el('b', '', `${land.name} · 새벽 ${land.loops}바퀴`));
      button.append(el('small', '', `코인 +${land.coin} · 신호 +${land.sig}`));
      button.append(el('small', '', `부품 ${Math.round(land.parts * 100)}% · 꾸미기 ${Math.round(land.deco * 100)}% · 아직 없는 꾸미기 ${land.left}종`));
      button.addEventListener('click', () => {
        const result = dispatch(d, sendMate, land.to);
        if (!result.ok) { ctx.sfx.deny(); if (result.why) ctx.toast(result.why); return; }
        ctx.sfx.click(); ctx.save(); renderRadio(); ctx.toast(`${MATES[sendMate].name}을 ${land.name}에 보냈어요`, 1600);
      });
      lands.append(button);
    }
    board.append(lands);
  }

  function doCall(n) {
    const d = D();
    const r = callMany(d, n);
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
  return { renderHouse, renderRadio, setView: (id) => { view = id; }, setRadio: (id) => { radioView = id; } };
}
