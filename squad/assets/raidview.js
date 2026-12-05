/* 밤 행렬 화면(STORY.md 7.1 · 7.3 · 7.7 — PLAN.md 단계 5): 마을 비상(보랏빛 · 띠 · 북소리) · 방어 시트 · 수비대 막사 · 방어전 결과.
   셈은 guard.js(DOM 없음), 판 규칙은 core.js(newRaid · buildRaid), 대사는 story.js(RAID_LINES · raid_form). 여기는 DOM만 —
   main.js는 createRaidView에 그리기 도구와 판 시작(start)을 넘기고, 마을을 그릴 때(renderBand) · 막사 건물(openBarracks) · 방어전 판 끝(finish)에서 부른다. */
import { buildRaid, newRaid, RAID } from './core.js';
import { WHO, RAID_LINES, SCENES } from './story.js';
import { isSeen } from './chronicle.js';
import {
  GUARD, CLASSES, CLASS, BLUEPRINTS, RAID_CHUNK_NAME, raidInfo, raidDue, guardOn, guardCap, unitSlots, unitLv, hurtN, guardReady, classOpen, hasScout,
  bpCount, baseB, recruitCost, gearCost, unitCost, promoteCost, buyRecruit, buyGear, hireUnit, promoteUnit, raidReward, raidRecord, winRaid, loseRaid, syncRaid,
} from './guard.js';

const $ = (id) => document.getElementById(id);
const REGION = ['모래 고개', '얼음 언덕', '공사장', '버섯 숲', '공장 지대', '놀이공원'];
const GEAR = { gun: { name: '공용 총', what: (t) => `총 ${t}단계 — 방어전 시작 화력` }, armor: { name: '방탄복', what: (t) => `방탄 ${t}단계 — 잃는 병사 −${Math.round(100 * (1 - 1 / (1 + RAID.armor * t)))}%` } };
const REC = { p: '완벽(한 명도 안 잃음)', a: '아슬아슬', f: '우두머리 빨리' };

export function createRaidView(ctx) {
  /* ctx: { data(), save(), sfx, vibe(p), toast(t, ms), story, open(mode, screenId), goTitle(), renderTitle(), start(level, state, meta), compact(n) } */
  const D = () => ctx.data();
  let drumFor = '';       // 북소리를 이미 울린 경보(c:k — 한 세션에 한 번)
  let cur = null;         // 지금 시트의 행렬 { c, k, L }
  let last = null;        // 지난 방어전 { c, k } — 결과 화면의 '다시 막기'
  let barracksFrom = 'title';

  const line = (el, L) => {
    el.textContent = '';
    if (!L) { el.hidden = true; return; }
    el.hidden = false;
    const b = document.createElement('b');
    b.textContent = (WHO[L.who] && WHO[L.who].name) || '';
    el.append(b, L.text);
  };
  const li = (ul, text, cls) => { const x = document.createElement('li'); x.textContent = text; if (cls) x.className = cls; ul.appendChild(x); return x; };
  const box = (el, title) => {
    el.textContent = '';
    const h = document.createElement('h3');
    h.textContent = title;
    const ul = document.createElement('ul');
    el.append(h, ul);
    return ul;
  };
  const due = () => { const d = D(); return guardOn(d) ? raidDue(d) : null; };

  /* ---------- 마을 비상: 보랏빛 · 띠 · 북소리 ---------- */
  function renderBand() {
    const r = due();
    const town = $('scrTown');
    town.classList.toggle('alarm', !!r);
    const band = $('raidBand');
    band.hidden = !r;
    if (!r) return;
    const info = raidInfo(r.c, r.k);
    $('raidBandT').textContent = `밤 행렬! — ${info.name} 행렬`;
    $('raidBandS').textContent = `레벨 ${r.L} 경보 · ${REGION[info.region]}에서 마을로 와요 · 눌러서 막기`;
    band.setAttribute('aria-label', `밤 행렬이 와요 — ${info.name} 행렬, 눌러서 막기`);
    // 북소리: 경보마다 한 번(이 세션) — 마을이 실제로 보인 뒤에(renderTitle은 화면을 띄우기 전에도 불린다)
    const key = `${r.c}:${r.k}`;
    if (drumFor !== key) setTimeout(() => {
      if (drumFor === key || town.hidden || !due()) return;
      drumFor = key;
      if (ctx.sfx.drum) ctx.sfx.drum();   // 진동은 누른 뒤에만(브라우저가 막는다) — 북소리만
    }, 450);
  }

  /* ---------- 방어 시트 ---------- */
  function openSheet() {
    const r = due();
    if (!r) { ctx.goTitle(); return; }
    // 처음 행렬: 수비대 결성 장면(raid_form)을 먼저
    const form = SCENES.find((sc) => sc.id === 'raid_form');
    if (form && !isSeen(D(), form.id) && ctx.story.play([form], () => openSheet())) return;
    cur = r;
    ctx.sfx.click();
    fillSheet(r);
    ctx.open('raid', 'scrRaid');
  }
  function fillSheet(r) {
    const d = D();
    const info = raidInfo(r.c, r.k);
    $('rdTitle').textContent = `${r.c > 1 ? `${r.c}회차 · ` : ''}${r.k}번째 밤 행렬`;
    $('rdWhat').textContent = `${info.name} 행렬 — ${info.what}. 잘 맞는 것: ${info.good}`;
    line($('rdBoss'), RAID_LINES.boss[info.region] || RAID_LINES.sheet);
    // 정찰조가 있으면 행렬 구성(청크 차례)을 미리
    const plan = $('rdPlan');
    plan.hidden = !hasScout(d);
    if (!plan.hidden) {
      const ul = box(plan, '정찰 보고 — 행렬 구성');
      li(ul, info.plan.map((k) => RAID_CHUNK_NAME[k] || k).join(' → ') + ' → 우두머리');
    }
    const g = d.guard;
    const ready = guardReady(d);
    const ul = box($('rdGuard'), '수비대');
    const hurt = hurtN(d);
    li(ul, `병력 ${ready.n}명${hurt ? ` (다친 ${hurt}명은 쉬어요)` : ''} · 총 ${g.gun}단계 · 방탄 ${g.armor}단계`);
    const units = g.units.map((u) => `${CLASS[u.cls].name} ${u.grade}등급${u.hurt > 0 ? '(쉬는 중)' : ''}`);
    li(ul, units.length ? `병과 조: ${units.join(' · ')}` : '병과 조 없음 — 막사에서 모집해요');
    if (d.deck && d.deck.lead) li(ul, '대장이 함께 나가요(대장 Lv3 고정 — 수비대가 주인공)');
    const rw = raidReward(d, r.c, r.k);
    const ru = box($('rdReward'), '직접 막으면');
    li(ru, `코인 +${rw.coin.toLocaleString('ko')} · 부품 +${rw.parts} · 병과 조 경험치 +${rw.xp}`);
    if (rw.bp && rw.bp !== 'chance') li(ru, `설계도: ${BLUEPRINTS.find((b) => b.id === rw.bp).name}`);
    else if (rw.bp === 'chance') li(ru, `설계도: ${Math.round(100 * GUARD.reward.bpAgain)}% 확률로 새 설계도`);
    if (rw.woke) li(ru, `행렬에서 ${rw.woke}명을 깨워 주민으로`);
    const open = CLASSES.filter((x) => x.k === r.k && !classOpen(d, x.id));
    if (open.length) li(ru, `새 병과: ${open.map((x) => x.name).join(' · ')}`);
    $('rdNote').textContent = '져도 수비대는 줄지 않아요 — 다친 병사는 출격 두 번이면 나아요. 막지 않고 다음 경보가 오면 이 행렬은 보상 없이 지나가요.';
  }
  function go() {
    const r = cur || due();
    if (!r) { ctx.goTitle(); return; }
    start(r);
  }
  function start(r) {
    const d = D();
    const opt = { ...guardReady(d), k: r.k, c: r.c, lead: d.deck && d.deck.lead ? { id: d.deck.lead } : null };
    const level = buildRaid(r.k, r.c);
    const st = newRaid(opt);
    last = { c: r.c, k: r.k };
    ctx.start(level, st, { c: r.c, k: r.k, n: st.squad.n, name: raidInfo(r.c, r.k).name });
  }

  /* ---------- 수비대 막사 ---------- */
  function openBarracks(from = 'title') {
    const d = D();
    syncRaid(d);
    barracksFrom = from;
    $('gdBack').dataset.back = from === 'raid' ? 'raid' : from === 'result' ? 'raidres' : 'title';
    ctx.sfx.click();
    renderBarracks();
    ctx.open('guard', 'scrGuard');
  }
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
  const costText = (c) => c.coin.toLocaleString('ko');
  const partsText = (c) => (c.parts ? `부품 ${c.parts}` : '');
  const can = (d, c) => d.coins >= c.coin && (d.parts | 0) >= (c.parts | 0);
  function act(res, okText) {
    const d = D();
    if (!res.ok) { ctx.sfx.deny(); if (res.why) ctx.toast(res.why, 2200); return; }
    ctx.sfx.coin();
    ctx.save();
    if (okText) ctx.toast(okText, 1600);
    renderBarracks();
    if (barracksFrom === 'raid' && cur && d.guard) fillSheet(cur);
  }
  function sec(body, title) {
    const s = document.createElement('div');
    s.className = 'gd-sec';
    const h = document.createElement('h3');
    h.textContent = title;
    s.appendChild(h);
    body.appendChild(s);
    return s;
  }
  function renderBarracks() {
    const d = D();
    $('gdCoins').textContent = ctx.compact(d.coins);
    $('gdParts').textContent = `부품 ${d.parts | 0}`;
    const body = $('gdBody');
    body.textContent = '';
    const g = d.guard;
    if (!g) {
      line($('gdLine'), RAID_LINES.barracks);
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = '레벨 5 경보(첫 밤 행렬)가 오면 수비대가 생겨요.';
      body.appendChild(p);
      return;
    }
    line($('gdLine'), RAID_LINES.barracks);
    const B = baseB(d);
    // 병력
    const s1 = sec(body, '병력');
    const rc = recruitCost(d, B);
    const cap = guardCap(d);
    const hurt = hurtN(d);
    card(s1, `수비대 ${g.n}명`, `상한 ${cap}명(주민 ÷ ${GUARD.capDiv})${hurt ? ` · 다친 ${hurt}명 — 출격 ${g.heal}번 뒤 나아요` : ''}`,
      rc ? { label: costText(rc), sub: `+${rc.n}명`, disabled: !can(d, rc) } : { label: '상한', disabled: true },
      () => act(buyRecruit(D()), RAID_LINES.recruit.text), !rc);
    // 공용 장비
    const s2 = sec(body, '공용 장비');
    for (const id of ['gun', 'armor']) {
      const c = gearCost(d, id, B);
      card(s2, `${GEAR[id].name} ${g[id]}단계`, c ? `${GEAR[id].what(g[id])} → ${c.t}단계` : `${GEAR[id].what(g[id])} · 최대`,
        c ? { label: costText(c), sub: partsText(c), disabled: !can(d, c) } : { label: '최대', disabled: true }, () => act(buyGear(D(), id)), !c);
    }
    // 병과 조
    const slots = unitSlots(d);
    const s3 = sec(body, `병과 조 (${g.units.length}/${slots}칸)`);
    for (const u of g.units) {
      const C = CLASS[u.cls];
      const pc = promoteCost(d, u, B);
      const lvMax = 2 * u.grade;
      const eff = `${C.what} · Lv${unitLv(u)}/${lvMax}${u.hurt > 0 ? ` · 다쳐서 출격 ${u.hurt}번 쉬어요` : ''}`;
      let btn = { label: '최고 등급', disabled: true };
      if (pc) {
        const why = !pc.ready ? `Lv${lvMax} 필요` : !pc.bpOk ? `설계도 ${pc.bp}장 필요` : '';
        btn = why ? { label: '승급', sub: why, disabled: true } : { label: costText(pc), sub: `${pc.to}등급 · ${partsText(pc)}`, disabled: !can(d, pc) };
      }
      card(s3, `${C.name} ${u.grade}등급`, eff, btn, () => act(promoteUnit(D(), u.id), `${C.name} ${u.grade + 1}등급!`), false, u.hurt > 0 ? 'hurt' : '');
    }
    const uc = unitCost(d, B);
    const full = g.units.length >= slots;
    for (const C of CLASSES) {
      if (g.units.some((u) => u.cls === C.id)) continue;
      const open = classOpen(d, C.id);
      const eff = open ? C.what : `레벨 ${5 * C.k} 행렬을 직접 막으면 열려요`;
      const btn = !open ? { label: '잠김', disabled: true } : full ? { label: '칸 없음', disabled: true } : { label: costText(uc), sub: `모집 · ${partsText(uc)}`, disabled: !can(d, uc) };
      card(s3, C.name, eff, btn, () => act(hireUnit(D(), C.id), `${C.name} 합류!`), !open);
    }
    if (full && slots < GUARD.slots[GUARD.slots.length - 1]) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.style.fontSize = '12px';
      p.textContent = '마을이 커지면 조 칸이 늘어요.';
      s3.appendChild(p);
    }
    // 설계도(쓰는 곳 — 전술 장비 · 시설은 다음 단계)
    const s4 = sec(body, `설계도 ${bpCount(d)}/${BLUEPRINTS.length}`);
    const row = document.createElement('div');
    row.className = 'gd-bp';
    for (const b of BLUEPRINTS) { const sp = document.createElement('span'); sp.textContent = b.name; if (g.bp[b.id]) sp.className = 'on'; row.appendChild(sp); }
    s4.appendChild(row);
    const p = document.createElement('p');
    p.className = 'muted';
    p.style.fontSize = '12px';
    p.textContent = '행렬을 처음 직접 막으면 그 행렬의 설계도를 얻어요. 4 · 5등급 승급에 가진 설계도 수가 필요해요.';
    s4.appendChild(p);
  }

  /* ---------- 방어전 결과 ---------- */
  function finish(s, run) {
    const d = D();
    const won = s.phase === 'won';
    const r = last || { c: s.raid.c, k: s.raid.k };
    const info = raidInfo(r.c, r.k);
    const el = $('rrBody');
    const ul = box(el, won ? '받은 것' : '수비대');
    if (won) {
      const res = winRaid(d, r.c, r.k, raidRecord(s, (run && run.start) || s.squad.n));
      ctx.save();
      $('rrTitle').textContent = '막았어요!';
      line($('rrLine'), RAID_LINES.won);
      li(ul, `코인 +${res.coin.toLocaleString('ko')} · 부품 +${res.parts}`);
      if (res.bp) li(ul, `설계도: ${BLUEPRINTS.find((b) => b.id === res.bp).name}`);
      if (res.woke) li(ul, `깨운 사람 ${res.woke}명이 주민이 됐어요`);
      if (res.xp && d.guard.units.length) li(ul, `병과 조 경험치 +${res.xp}`);
      for (const id of res.open) li(ul, `새 병과: ${CLASS[id].name} — 막사에서 모집해요`);
      const recs = Object.keys(res.rec).map((k) => REC[k]);
      if (recs.length) li(ul, `새 기록: ${recs.join(' · ')}`);
      li(ul, `남은 병력 ${s.squad.n}명(나갈 때 ${(run && run.start) || s.squad.n}명)`);
    } else {
      const res = loseRaid(d);
      ctx.save();
      $('rrTitle').textContent = '밀렸어요';
      line($('rrLine'), d.guard && d.guard.hurt ? RAID_LINES.hurt : RAID_LINES.lost);
      const g = d.guard;
      li(ul, g && g.hurt > 0 ? `수비대는 줄지 않아요 — ${g.hurt}명이 다쳐 출격 ${g.heal}번 쉬어요` : '수비대는 줄지 않아요');
      if (res.unit) { const u = d.guard.units.find((x) => x.id === res.unit); if (u) li(ul, `${CLASS[u.cls].name}도 쉬어요(출격 ${u.hurt}번)`); }
      li(ul, `${info.name} 행렬은 아직 마을 앞에 있어요 — 다시 막을 수 있어요`);
    }
    $('rrTitle').className = 'raid-title ' + (won ? 'won' : 'lost');
    $('rrAgain').hidden = won || !due();
    ctx.open('result', 'scrRaidRes');
  }
  function restart() {
    const r = due();
    if (r) start(r); else ctx.goTitle();
  }

  $('raidBand').addEventListener('click', () => openSheet());
  $('rdGo').addEventListener('click', () => go());
  $('rdBarracks').addEventListener('click', () => openBarracks('raid'));
  $('rrAgain').addEventListener('click', () => { ctx.sfx.click(); restart(); });
  $('rrBarracks').addEventListener('click', () => openBarracks('result'));
  $('rrTown').addEventListener('click', () => { ctx.sfx.click(); ctx.goTitle(); });

  return {
    renderBand, openSheet, openBarracks, finish, restart,
    showSheet: () => { const r = due(); if (!r) { ctx.goTitle(); return; } cur = r; fillSheet(r); ctx.open('raid', 'scrRaid'); },
    showResult: () => ctx.open('result', 'scrRaidRes'),
    dot: (d) => !!(guardOn(d) && raidDue(d)),
  };
}
