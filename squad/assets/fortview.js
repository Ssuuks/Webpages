/* 방어 시설 건물 화면(STORY.md 7.4 · 7.8 — PLAN.md 단계 6): 시설 칸(마을 단계 2 · 3 · 4 · 6) · 짓기 · 단계 올리기 · 침식 흔적 · 잠든 주민 · 복구(값 / 복구 의뢰 판).
   셈은 defense.js(DOM 없음), 판은 core.newRaid({ fix: 1 }), 대사는 story.js RAID_LINES. main.js는 건물(openFort) · 판 끝(finish)에서 부른다. */
import { buildRaid, newRaid } from './core.js';
import { WHO, RAID_LINES } from './story.js';
import { GUARD, guardOn, guardReady, baseB, raidDue } from './guard.js';
import { DEF, FACS, FAC, facLv, scarred, facSlots, facCount, facCost, buildFac, needRepair, repairCost, repair, repairRun, syncDefense } from './defense.js';
import { defenseBadge } from './settlementart.js';

const $ = (id) => document.getElementById(id);

export function createFortView(ctx) {
  /* ctx: { data(), save(), sfx, toast(t, ms), open(mode, screenId), goTitle(), start(level, state, meta), compact(n) } */
  const D = () => ctx.data();
  const line = (el, L) => {
    el.textContent = '';
    if (!L) { el.hidden = true; return; }
    el.hidden = false;
    const b = document.createElement('b');
    b.textContent = (WHO[L.who] && WHO[L.who].name) || '';
    el.append(b, L.text);
  };
  const sec = (body, title) => {
    const s = document.createElement('div');
    s.className = 'gd-sec';
    const h = document.createElement('h3');
    h.textContent = title;
    s.appendChild(h);
    body.appendChild(s);
    return s;
  };
  const note = (parent, text) => { const p = document.createElement('p'); p.className = 'muted'; p.style.fontSize = '12px'; p.textContent = text; parent.appendChild(p); return p; };
  const n = (x) => x.toLocaleString('ko');
  const cost = (coin, parts) => `${n(coin)}코인${parts ? ` · 부품 ${n(parts)}` : ''}`;
  const missing = (d, c) => [
    d.coins < c.coin ? `코인 ${n(c.coin - d.coins)}` : '',
    (d.parts | 0) < c.parts ? `부품 ${n(c.parts - (d.parts | 0))}` : '',
  ].filter(Boolean).join(' · ');
  function card(parent, title, eff, btn, onBuy, off = false, cls = '') {
    const c = document.createElement('div');
    c.className = 'upg' + (off ? ' locked' : '') + (cls ? ' ' + cls : '');
    const head = document.createElement('div');
    head.className = 'upg-head';
    const b = document.createElement('b');
    b.textContent = title;
    head.appendChild(b);
    const p = document.createElement('p');
    p.className = 'upg-eff';
    p.textContent = eff;
    c.append(head, p);
    if (btn) {
      const bt = document.createElement('button');
      bt.className = 'buy';
      bt.textContent = btn.label;
      if (btn.sub) { const sm = document.createElement('small'); sm.textContent = btn.sub; bt.appendChild(sm); }
      bt.disabled = !!btn.disabled;
      bt.setAttribute('aria-label', `${title} — ${btn.label}${btn.sub ? ' ' + btn.sub : ''}`);
      bt.addEventListener('click', onBuy);
      c.appendChild(bt);
    }
    parent.appendChild(c);
    return c;
  }
  function act(res, okText) {
    if (!res.ok) { ctx.sfx.deny(); if (res.why) ctx.toast(res.why, 2200); return; }
    ctx.sfx.coin();
    ctx.save();
    if (okText) ctx.toast(okText, 1800);
    render();
  }

  function open(from = 'title') {
    const d = D();
    syncDefense(d);
    $('ftBack').dataset.back = from === 'raid' ? 'raid' : 'title';
    $('ftBack').textContent = from === 'raid' ? '브리핑으로' : '마을로';
    ctx.sfx.click();
    render();
    ctx.open('fort', 'scrFort');
    $('ftTitle').closest('.sheet').scrollTop = 0;
  }
  function render() {
    const d = D();
    $('ftCoins').textContent = ctx.compact(d.coins);
    $('ftCoins').setAttribute('aria-label', `코인 ${n(d.coins)}`);
    $('ftParts').textContent = `부품 ${n(d.parts | 0)}`;
    const body = $('ftBody');
    body.textContent = '';
    const fort = d.fort || { scar: [], sleep: 0 };
    line($('ftLine'), needRepair(d) && fort.scar.length ? RAID_LINES.scar : RAID_LINES.fort);
    if (!guardOn(d)) { note(body, '첫 밤 행렬(레벨 5) 뒤에 시설을 지을 수 있어요.'); return; }
    const B = baseB(d);
    // 고칠 곳
    if (needRepair(d)) {
      const s0 = sec(body, '고칠 곳');
      const states = document.createElement('div');
      states.className = 'defense-status-row';
      for (const id of fort.scar) states.append(defenseBadge('scar', `${FAC[id].name} 침식 · 가동 중단`));
      if (fort.sleep > 0) states.append(defenseBadge('sleep', `잠든 주민 ${n(fort.sleep)}명`));
      s0.append(states);
      const rc = repairCost(d, B);
      const row = document.createElement('div');
      row.className = 'row2';
      const pay = document.createElement('button');
      pay.className = 'btn primary';
      pay.textContent = '재화로 복구';
      const quote = document.createElement('small');
      quote.textContent = cost(rc.coin, rc.parts);
      pay.append(quote);
      const short = missing(d, rc);
      pay.disabled = !!short;
      pay.addEventListener('click', () => { const r = repair(D(), 'pay'); act(r, r.ok ? fixedText(r) : ''); });
      const run = document.createElement('button');
      run.className = 'btn';
      run.textContent = '복구 의뢰 · 무료';
      run.addEventListener('click', () => { ctx.sfx.click(); runFix(); });
      row.append(pay, run);
      s0.appendChild(row);
      if (short) note(s0, `${short} 부족 · 복구 의뢰는 무료예요.`);
      note(s0, `한 번에 덩굴 하나를 걷고 잠든 주민을 모두 깨워요. 복구 의뢰는 마을 안 20초쯤의 짧은 판이에요.`);
    }
    // 시설
    const slots = facSlots(d);
    const s1 = sec(body, `시설 (${facCount(d)}/${slots}칸)`);
    const alarm = !!raidDue(d);
    if (alarm) note(s1, '비상 중에는 시설을 지을 수 없어요.').id = 'ftAlarm';
    for (const F of FACS) {
      const lv = facLv(d, F.id);
      const c = facCost(d, F.id, B);
      const sc = scarred(d, F.id);
      const title = `${F.name}${lv ? ` ${lv}단계` : ''}`;
      let why = '';
      if (sc) why = '침식부터 복구';
      else if (!c) why = '최고 단계';
      else if (c.lv === 1 && facCount(d) >= slots) why = '시설 칸이 찼어요';
      else if (!c.bpOk) why = `${F.name} 설계도 필요`;
      else {
        const short = missing(d, c);
        if (short) why = `${short} 부족`;
      }
      const btn = { label: c ? (lv ? `${c.lv}단계로` : '짓기') : '최고 단계', sub: c ? cost(c.coin, c.parts) : '', disabled: alarm || !!why };
      const eff = `자동: ${F.auto} · 방어전: ${F.direct}`;
      const facility = card(s1, title, eff, btn, () => { const r = buildFac(D(), F.id); act(r, r.ok ? `${F.name} ${r.lv}단계!` : ''); }, false, sc ? 'scar' : '');
      const head = facility.querySelector('.upg-head');
      if (sc) head.append(defenseBadge('scar', '침식'));
      else if (fort.fixed?.[F.id]) head.append(defenseBadge('fixed', '복구됨'));
      else if (F.id === 'tower' && fort.gift && lv === 1) head.append(defenseBadge('fixed', '받은 시설'));
      if (why && (c || sc)) facility.append(defenseBadge(sc ? 'scar' : 'locked', why));
      else if (alarm && c) facility.querySelector('.buy').setAttribute('aria-describedby', 'ftAlarm');
    }
    note(s1, `1단계는 코인만, 2 · 3단계는 코인 + 부품 + 그 시설의 설계도(행렬을 처음 직접 막으면 얻어요). 시설 몫 F = 바리케이드 · 감시탑 · 조명등 단계마다 +${Math.round(100 * DEF.fac)}%.`);
    if (slots < GUARD.slots[GUARD.slots.length - 1]) note(s1, '마을이 커지면 시설 칸이 늘어요(고갯마을 3 · 고갯읍 4 · 고갯성 6).');
  }
  const fixedText = (r) => (r.fixed ? `${FAC[r.fixed].name}의 덩굴을 걷었어요` : '잠든 주민이 깼어요') + (r.woke ? ` · ${r.woke}명이 깨어났어요` : '');

  /* 복구 의뢰 판 */
  function runFix() {
    const d = D();
    if (!needRepair(d)) { open(); return; }
    const r = repairRun(d);
    const opt = { ...guardReady(d), k: r.k, c: r.c, fix: 1, lead: d.deck && d.deck.lead ? { id: d.deck.lead } : null };
    const level = buildRaid(r.k, r.c, { fix: true });
    const st = newRaid(opt);
    ctx.start(level, st, { c: r.c, k: r.k, n: st.squad.n, name: '복구 의뢰', label: `복구 의뢰 · 수비대 ${st.squad.n}명`, fix: true });
  }
  function finish(s) {
    const d = D();
    const won = s.phase === 'won';
    const el = $('rrBody');
    el.textContent = '';
    const h = document.createElement('h3');
    h.textContent = won ? '고친 것' : '복구 의뢰';
    const ul = document.createElement('ul');
    el.append(h, ul);
    const li = (t) => { const x = document.createElement('li'); x.textContent = t; ul.appendChild(x); };
    if (won) {
      const r = repair(d, 'run');
      ctx.save();
      $('rrTitle').textContent = '고쳤어요!';
      line($('rrLine'), RAID_LINES.fixed);
      li(r.ok ? fixedText(r) : '고칠 곳이 없었어요');
      if (needRepair(d)) li('아직 고칠 곳이 있어요 — 방어 시설에서 또 해요');
    } else {
      $('rrTitle').textContent = '밀렸어요';
      line($('rrLine'), RAID_LINES.scar);
      li('복구 의뢰는 무료예요 — 방어 시설에서 다시 해요. 수비대는 다치지 않아요');
    }
    $('rrTitle').className = 'raid-title ' + (won ? 'won' : 'lost');
    $('rrAgain').hidden = true;
    ctx.open('result', 'scrRaidRes');
  }
  return { open, render, finish, runFix, dot: (d) => guardOn(d) && needRepair(d) };
}
