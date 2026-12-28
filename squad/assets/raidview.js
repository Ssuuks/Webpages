/* 밤 행렬 화면: 마을 비상(보랏빛 · 띠 · 북소리) · 마을 방어(오늘 밤 · 분대 · 시설을 한 화면에) · 방어전 결과.
   정본 work/defense-remaster/RESCUE-JOIN.md. 셈은 guard.js · defense.js(DOM 없음), 판 규칙은 core.js(newRaid · buildRaid), 대사는 story.js(RAID_LINES · raid_form).
   main.js는 createRaidView에 그리기 도구와 판 시작(start)을 넘기고, 마을을 그릴 때(renderBand) · 작전본부 메뉴(open) · 방어전 판 끝(finish)에서 부른다. */
import { buildRaid, newRaid } from './core.js';
import { heroLvOf } from './store.js';
import { WHO, RAID_LINES, SCENES, raidLine } from './story.js';
import { isSeen } from './chronicle.js';
import { townPop, townStageInfo } from './town.js';
import { RAID_GATES, dashText, defenseBadge, guideLine, raidGateTile, resultGuide, speakerLine } from './settlementart.js';
import {
  GUARD, CLASSES, CLASS, classReward, BP, blueprintFrom, RAID_CHUNK_NAME, raidInfo, raidDue, guardOn, guardN, guardGear, unitSlots, unitsOut,
  guardReady, classOpen, hasScout, baseB, raidReward,
} from './guard.js';
import {
  autoCalc, autoOpen, autoWhy, autoCost, sideReward, raidOpts, raidTwistInfo, raidKinds, unitGood, facLv, facCost, facUnlocked, squadCost,
  FACS, FAC, getFacilityResultStats, syncDefense,
} from './defense.js';
import { FACILITY_UNLOCK, FACILITY_C02_REWARD } from './facilities.js';
import { c02RewardLevel } from './c02.js';
import { facilityRaster } from './pix/townprops.js';
import { rasterCanvas } from './pix/atlas.js';

const $ = (id) => document.getElementById(id);
const REGION = ['모래 고개', '얼음 언덕', '공사장', '버섯 숲', '공장 지대', '놀이공원'];
/* 분대 자리(상한 단계 — store.capStage)가 하나 느는 때 */
const NEXT_SLOT = { 2: '1장 엔딩', 3: '한 장 모든 레벨 별 3개', 4: '2장 엔딩' };
const REC = { p: '완벽(한 명도 안 잃음)', a: '아슬아슬', f: '보스 빨리' };
const fmt = (n) => n.toLocaleString('ko');
const price = (coin, parts) => [coin ? `${fmt(coin)}코인` : '', parts ? `부품 ${fmt(parts)}` : ''].filter(Boolean).join(' · ');
const shortfall = (d, coin, parts = 0) => price(Math.max(0, coin - d.coins), Math.max(0, parts - (d.parts | 0)));
const rewardText = (rw) => [`코인 +${fmt(rw.coin)}`, rw.parts ? `부품 +${fmt(rw.parts)}` : '', rw.woke ? `새 주민 +${fmt(rw.woke)}명` : ''].filter(Boolean).join(' · ');
/* 설계도를 얻을 다음 밤. 이미 지나간 밤이면 다음 장의 같은 밤이나, 다시 나올 수 있는 밤(확률)을 적는다 */
const bpFrom = (d, id) => {
  const at = blueprintFrom(d, id);
  const how = !at.c ? `1 · 2장 ${at.k}번째 밤이 모두 지나감`
    : `${at.c > 1 ? `${at.c}장 ` : ''}${at.k}번째 밤 행렬 방어 성공${at.chance ? ` · ${Math.round(100 * GUARD.reward.bpAgain)}% 확률로 하나` : ''}`;
  return `${BP[id].name} 설계도 필요 — ${how}`;
};

/** 밤 행렬 경보 · 마을 방어 · 방어 결과 화면을 만든다. */
export function createRaidView(ctx) {
  /* ctx: { data(), defense(command) → M03, purchaseFacility(id, lv), storyFirst(feature), settleAuto(alert), sfx, vibe(p), toast(t, ms), success(t, ms), story, open(mode, screenId),
     goTitle(), returnTown() 전투를 마치고 돌아가기, start(level, state, meta), withWriter(fn), panels(reset, want) } */
  const D = () => ctx.data();
  let drumFor = '';       // 북소리를 이미 울린 경보(c:k — 한 세션에 한 번)
  let busy = false;       // 저장을 기다리는 명령 하나
  let atlas;
  function drawGate(card) {
    const canvas = $(card), tile = raidGateTile(townStageInfo(D()).gate);
    const paint = () => {
      canvas.width = tile[2];
      canvas.height = tile[3];
      canvas.getContext('2d').drawImage(atlas, ...tile.slice(0, 4), 0, 0, tile[2], tile[3]);
      canvas.hidden = false;
    };
    if (atlas?.naturalWidth) { paint(); return; }
    if (!atlas) {
      atlas = new Image();
      atlas.decoding = 'async';
      atlas.src = RAID_GATES;
    }
    atlas.addEventListener('load', paint, { once: true });
  }

  const nameOf = (L) => (L && WHO[L.who] && WHO[L.who].name) || '';
  const joined = (id) => !!D().mates?.[id];
  /* 결과 화면에 세울 인물: 직접 막았으면 그 판의 대장, 맡겼으면 수비대를 이끄는 뭉치 */
  const result = (L, won, actor) => resultGuide($('rrLine'), $('rrActor'), L, nameOf(L), { joined: joined(L.who), actor: joined(actor) ? actor : D().deck?.lead, won, still: ctx.still });
  const el = (tag, cls = '', text = '') => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  const li = (ul, text) => { const x = dashText(el('li'), text); ul.appendChild(x); return x; };
  const list = (parent, title) => { const box = el('div', 'raid-box'), ul = el('ul'); box.append(el('h3', '', title), ul); parent.append(box); return ul; };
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
    $('raidBandT').textContent = `밤 행렬 · ${info.name}`;
    $('raidBandS').textContent = `${REGION[info.region]}에서 접근 중\n적 레벨 ${r.L}`;
    band.setAttribute('aria-label', `밤 행렬이 와요 — ${info.name} 행렬, 눌러서 막기`);
    // 북소리: 경보마다 한 번(이 세션) — 마을이 실제로 보인 뒤에(renderTitle은 화면을 띄우기 전에도 불린다)
    const key = `${r.c}:${r.k}`;
    if (drumFor !== key) setTimeout(() => {
      if (drumFor === key || town.hidden || !due()) return;
      drumFor = key;
      if (ctx.sfx.drum) ctx.sfx.drum();   // 진동은 누른 뒤에만(브라우저가 막는다) — 북소리만
    }, 450);
  }

  /* ---------- 마을 방어: 경보가 울리면 막을 준비, 아니면 분대 · 시설 살피기 ---------- */
  function openSheet(panel) {
    const d = D();
    if (!guardOn(d)) { ctx.goTitle(); return; }
    // 처음 행렬: 수비대 결성 장면(raid_form)을 먼저. N01 큐로 'after' 지점에 걸린 장면을 확정 순서대로
    const form = SCENES.find((sc) => sc.id === 'raid_form');
    if (due() && form && !isSeen(d, form.id) && ctx.story.playWhere({ kind: 'after' }, () => openSheet(panel))) return;
    if (syncDefense(structuredClone(d))) ctx.defense({ type: 'sync-defense' }).then(() => { if (!$('scrRaid').hidden) render(); });
    ctx.sfx.click();
    render();
    ctx.open('raid', 'scrRaid');
    ctx.panels(true, panel);
    if (due()) $('rdGo').focus({ preventScroll: true });
  }
  /* 안내 인물은 보고 있는 칸을 따라간다 */
  function guide(panel) {
    const L = panel === 'units' ? RAID_LINES.barracks : panel === 'facs' ? raidLine('fort', D()) : RAID_LINES.sheet;
    guideLine($('rdLine'), $('rdBust'), L, nameOf(L), { joined: joined(L.who), still: ctx.still });
  }
  function render() {
    const d = D(), r = due(), B = baseB(d);
    drawGate('rdGate');
    const screen = $('scrRaid'), body = $('rdBody');
    screen.toggleAttribute('data-alarm', !!r);
    $('rdBack').hidden = !r;
    $('rdTitle').textContent = r ? `${raidInfo(r.c, r.k).name} 행렬` : '마을 방어';
    $('rdArrival').textContent = r ? `${r.c > 1 ? `${r.c}장 · ` : ''}${r.k}번째 밤 행렬 · 적 레벨 ${r.L}` : '밤 행렬을 막는 수비대';
    $('rdPop').textContent = fmt(townPop(d));
    $('rdN').textContent = fmt(guardN(d));
    $('rdGear').textContent = guardGear(d);
    const kinds = r && raidKinds(r.c, r.k, hasScout(d));
    body.textContent = '';
    if (r) night(body, d, r, B);
    squads(body, d, kinds, B);
    facilities(body, d, B);
    ctx.panels();
    actions(d, r, B);
  }
  const section = (body, id) => { const s = el('div', 'gd-sec'); s.dataset.section = id; body.append(s); return s; };
  function night(body, d, r, B) {
    const s = section(body, 'night'), info = raidInfo(r.c, r.k), kinds = raidKinds(r.c, r.k, hasScout(d));
    const come = list(s, '오늘 밤 오는 적');
    li(come, info.what);
    li(come, `보스: ${info.lead}`);
    // 2장부터: 배운 적 · 변이
    const tw = raidTwistInfo(r.c, r.k);
    if (tw?.foes.length) li(come, `섞인 적: ${tw.foes.join(' · ')}`);
    for (const m of tw?.muts ?? []) li(come, `오늘의 특징: ${m.text.split(' — ')[0].replace(/(.+?)이 (\d+줄) 늘어요$/, '$1 $2 추가')}`);
    // 정찰조 · 감시탑이 있으면 오는 차례를 미리 안다
    if (hasScout(d) || facLv(d, 'tower')) li(come, `${hasScout(d) ? '정찰조' : '감시탑'} 보고: ${info.plan.map((k) => RAID_CHUNK_NAME[k] || k).join(' → ')} → 보스`);
    li(come, '홀린 주민도 섞여 와요 — 그쪽에 서서 맞으면 함께 싸워요');
    const good = CLASSES.filter((C) => unitGood(C.id, kinds)), out = new Set(unitsOut(d).map((u) => u.cls));
    if (good.length) {
      const box = el('div', 'raid-box'), row = el('div', 'rd-good');
      for (const C of good) row.append(defenseBadge(out.has(C.id) ? 'fixed' : classOpen(d, C.id) ? 'wait' : 'locked', `${C.name}${out.has(C.id) ? ' 출전' : classOpen(d, C.id) ? ' 대기' : ' 합류 전'}`));
      box.append(el('h3', '', '유리한 분대'), row); s.append(box);
    }
    const rw = raidReward(d, r.c, r.k), ul = list(s, '막으면 받는 것');
    // 설계도는 어느 방법으로 막아도 같다
    if (rw.bp === 'chance') li(ul, `새 설계도 (${Math.round(100 * GUARD.reward.bpAgain)}% 확률)`);
    else if (rw.bp) li(ul, `${BP[rw.bp].name} 설계도${rw.bp === 'megaphone' ? ' — 홀린 주민을 더 넓게 맞아요' : ''}`);
    li(ul, `직접 막기: ${rewardText(rw)}`);
    if (autoOpen(d)) li(ul, `자동 방어: ${rewardText(sideReward(d, r.c, r.k, 'auto', B))}`);
    const open = classReward(d, r.k);
    if (open.length) li(ul, `새 분대: ${open.map((x) => x.name).join(' · ')}`);
    const voice = el('p', 'raid-line'), L = RAID_LINES.boss[info.region];
    if (L) { speakerLine(voice, L, nameOf(L)); s.append(voice); }
    s.append(el('p', 'muted', '막지 못해도 수비대와 시설은 그대로예요. 막을 때까지 다시 할 수 있어요.'));
  }
  /* 카드 하나: 이름 · 하는 일 · 키우기 버튼. why가 있으면 버튼을 잠그고 까닭을 적는다 */
  function card(parent, { title, eff, cost, label, why, onBuy, off, badge }) {
    const c = el('div', 'upg' + (off ? ' locked' : '')), head = el('div', 'upg-head');
    head.append(el('b', '', title));
    if (badge) head.append(badge);
    c.append(head, dashText(el('p', 'upg-eff'), eff));
    if (label) {
      const bt = el('button', 'buy', label);
      bt.type = 'button';
      if (cost) bt.append(el('small', '', cost));
      bt.disabled = busy || !!why;
      bt.setAttribute('aria-label', `${title} — ${label}${cost ? ' ' + cost : ''}`);
      bt.addEventListener('click', onBuy);
      c.append(bt);
    }
    if (why) c.append(dashText(el('p', 'rd-why'), why));
    parent.append(c);
    return c;
  }
  /* 다음 단계 값 하나를 카드에 쓰는 말로: 설계도 → 재화 차례로 모자란 것을 적는다 */
  const offer = (d, c, label) => !c ? { label: '최고 단계', why: '' , done: true } : {
    label, cost: price(c.coin, c.parts),
    why: !c.bpOk ? bpFrom(d, c.bp) : shortfall(d, c.coin, c.parts) ? `${shortfall(d, c.coin, c.parts)} 부족` : '',
  };
  function squads(body, d, kinds, B) {
    const s = section(body, 'units'), slots = unitSlots(d), units = d.guard.units, out = unitsOut(d), picks = units.length > slots;
    s.append(el('h3', '', `분대 ${units.length}/${CLASSES.length}`));
    if (picks) {
      const p = el('p', 'muted rd-slots');
      p.append(el('b', '', `출전 ${out.length}/${slots}`), ` · ${slots + 1}개째는 ${NEXT_SLOT[slots]} 필요`);
      s.append(p);
    }
    for (const u of units) {
      const C = CLASS[u.cls], c = squadCost(d, u, B), o = offer(d, c, `${u.grade + 1}등급으로`), on = out.includes(u);
      const box = card(s, { title: `${C.name} ${u.grade}등급`, eff: C.what, ...o, badge: kinds && unitGood(u.cls, kinds) ? defenseBadge('fixed', '오늘 유리') : null,
        onBuy: () => promote(u, C.name) });
      if (o.done) box.querySelector('.buy').disabled = true;
      if (!picks) continue;
      const pick = el('button', 'rd-pick', on ? '출전' : '대기');
      pick.type = 'button'; pick.disabled = busy;
      pick.setAttribute('aria-pressed', String(on)); pick.setAttribute('aria-label', `${C.name} ${on ? '출전 — 눌러서 대기' : '대기 — 눌러서 출전'}`);
      pick.addEventListener('click', () => {
        if (!on && out.length >= slots) { ctx.sfx.deny(); ctx.toast(`분대 ${slots}개가 이미 출전해요. 하나를 먼저 대기로 바꿔 주세요.`, 2200); return; }
        ctx.sfx.click();
        void act(() => ctx.defense({ type: 'set-team', uids: (on ? out.filter((x) => x !== u) : [...out, u]).map((x) => x.id) }));
      });
      box.append(pick);
    }
    for (const C of CLASSES) if (!classOpen(d, C.id)) card(s, { title: C.name, eff: C.what, off: true, why: C.afterL && d.maxL <= C.afterL ? `1장 레벨 ${C.afterL} 클리어 필요` : `${C.k}번째 밤 행렬 방어 성공 필요` });
  }
  function facilities(body, d, B) {
    const s = section(body, 'facs');
    s.append(el('h3', '', `방어 시설 ${FACS.filter((F) => facLv(d, F.id)).length}/${FACS.length}`));
    for (const F of FACS) {
      const lv = facLv(d, F.id), open = facUnlocked(d, F.id), o = offer(d, facCost(d, F.id, B), lv ? `${lv + 1}단계로` : '짓기');
      const locked = FACILITY_C02_REWARD[F.id] ? `2장 레벨 ${c02RewardLevel(FACILITY_C02_REWARD[F.id])} 클리어 필요` : `1장 레벨 ${FACILITY_UNLOCK[F.id] - 1} 클리어 필요`;
      const box = card(s, { title: `${F.name}${lv ? ` ${lv}단계` : ''}`, eff: F.direct, ...(open ? o : { why: locked }), off: !open, onBuy: () => build(F.id, lv, F.name) });
      if (o.done) box.querySelector('.buy').disabled = true;
      box.dataset.facility = F.id;
      const art = rasterCanvas(facilityRaster(F.id, lv || 1));
      art.className = 'rd-fac'; art.setAttribute('aria-hidden', 'true');
      if (!lv) art.classList.add('off');
      box.querySelector('.upg-head').prepend(art);
    }
  }
  /* 아래 고정 줄: 자동 방어(막을 확률 · 값)와 직접 막기. 경보가 없으면 숨긴다 */
  function actions(d, r, B) {
    $('rdActions').hidden = !r;
    if (!r) return;
    const auto = $('rdAuto'), on = autoOpen(d), coin = autoCost(d, B), short = on && shortfall(d, coin);
    const odds = on ? Math.round(100 * autoCalc(d, r.c, r.k).p) : 0;
    auto.disabled = busy || !on || !!short;
    auto.toggleAttribute('data-locked', !on || !!short);   // 처리 중 잠깐 막힌 것과 정말 잠긴 것을 구분(회색은 잠겼을 때만)
    $('rdAutoOdds').textContent = on ? `막을 확률 ${odds}%` : autoWhy();
    $('rdAutoS').textContent = on ? (short ? `${short} 부족` : `${fmt(coin)}코인`) : '';
    $('rdGo').disabled = busy;
    $('rdGoS').textContent = `수비대 ${fmt(guardReady(d).n)}명 · 무료`;
  }
  /* AR-I-A01: 사고 고르는 일은 M03 명령으로만 — 확정된 뒤에만 성공을 보인다 */
  async function act(run, okText) {
    if (busy) return;
    busy = true;
    try {
      render();
      const res = await run();
      if (!res.ok) {
        if (!res.storage) { ctx.sfx.deny(); ctx.toast(res.why || '수비대 상태가 바뀌었어요. 다시 확인해 주세요.', 2200); }
        return;
      }
      if (okText) { ctx.sfx.coin(); ctx.success(okText, 1800); }
    } catch (error) {
      console.warn('defense command failed', error);
      ctx.sfx.deny();
      ctx.toast('처리하지 못했어요. 다시 시도해 주세요.', 2200);
    } finally { busy = false; if (!$('scrRaid').hidden) render(); }
  }
  /* 장비는 지은 시설 단계의 합에서 나오므로, 지어서 오르면 함께 알린다 */
  const build = (id, lv, name) => { const up = guardGear(D()); void act(async () => {
    const res = await ctx.purchaseFacility(id, lv);
    if (res.ok) { ctx.sfx.coin(); ctx.success(`${name} ${res.lv}단계!${guardGear(D()) > up ? ` 수비대 장비도 ${guardGear(D())}단계가 됐어요` : ''}`, 2200); }
    return res;
  }); };
  const promote = (u, name) => void act(async () => { await ctx.storyFirst(u.cls); return ctx.defense({ type: 'promote', uid: u.id, expectedGrade: u.grade }); }, `${name} ${u.grade + 1}등급!`);

  /* 자동 방어의 결과(방어전 결과 화면을 같이 쓴다) */
  async function auto() {
    const r = due();
    if (busy || !r) return;
    busy = true;
    actions(D(), r, baseB(D()));
    let res;
    try { res = await ctx.settleAuto(r); }
    catch (e) { console.error(e); res = { ok: false, why: '저장을 다시 확인해 주세요' }; }
    finally { busy = false; }
    if (!res.ok) {
      ctx.sfx.deny();
      if (!$('scrRaid').hidden) { if (res.stale) ctx.goTitle(); else render(); }
      if (res.why) ctx.toast(res.why, 2200);
      return;
    }
    // The lock owner already saved; never write the result again in the view.
    if ($('scrRaid').hidden) return;
    const info = raidInfo(r.c, r.k), pct = Math.round(100 * res.p);
    const ul = resultBox(res.won);
    if (res.won) {
      ctx.sfx.coin();
      result(RAID_LINES.auto, true, 'mungchi');
      li(ul, `수비대가 ${info.name} 행렬을 막았어요 (막을 확률 ${pct}%)`);
      gains(ul, res);
    } else {
      result(RAID_LINES.lost, false, 'mungchi');
      li(ul, `막을 확률 ${pct}%였지만 뚫렸어요`);
      lostLines(ul, info);
    }
    showResult(res.won, openSheet);
  }
  function resultBox(won) {
    $('rrBody').textContent = '';
    $('rrTitle').textContent = won ? '막았어요!' : '밀렸어요';
    $('rrTitle').className = 'raid-title ' + (won ? 'won' : 'lost');
    const ul = el('ul');
    $('rrBody').append(el('h3', '', won ? '받은 것' : '마을'), ul);
    return ul;
  }
  function gains(ul, res, joined = 0) {
    const rewards = el('li', 'raid-rewards');
    for (const [key, label, amount] of [['coins', '코인', res.coin], ['parts', '부품', res.parts]]) {
      if (key === 'parts' && !amount) continue;
      const item = el('span'), icon = el('i', 'hud-art hud-' + key);
      icon.setAttribute('aria-hidden', 'true');
      item.append(icon, label + ' +' + fmt(amount));
      rewards.append(item);
    }
    ul.append(rewards);
    if (res.bp) li(ul, `${BP[res.bp].name} 설계도를 얻었어요`);
    if (res.woke) li(ul, `새 주민 +${res.woke}명${joined ? ` (함께 싸운 ${joined}명 포함)` : ''} — 밤 행렬에 홀린 사람을 구했어요`);
    for (const id of res.open || []) li(ul, `새 분대: ${CLASS[id].name} 합류`);
  }
  function lostLines(ul, info) {
    li(ul, '수비대와 시설은 그대로예요');
    li(ul, `${info.name} 행렬은 아직 마을 앞에 있어요 — 다시 막을 수 있어요`);
    li(ul, '시설을 짓거나 지나온 레벨의 별을 더 모으면 수비대가 강해져요');
  }
  let again = restart;   // 결과 화면의 '다시 막기'가 할 일: 자동으로 졌으면 준비 화면, 직접 졌으면 바로 다시
  function showResult(won, retry) {
    again = retry;
    $('rrAgain').hidden = won || !due();
    $('rrScroll').scrollTop = 0;
    ctx.open('result', 'scrRaidRes');
  }

  /* ---------- 직접 막기 ---------- */
  function start(r) {
    ctx.withWriter(() => {
      const latest = due();
      if (!latest || latest.c !== r.c || latest.k !== r.k) { ctx.toast('이미 끝난 행렬이에요', 2400); return; }
      const d = D();
      const id = d.deck?.lead, lv = id && heroLvOf(d, id);
      const lead = lv > 0 ? { id, lv } : null;
      const st = newRaid({ ...guardReady(d), ...raidOpts(d), k: r.k, c: r.c, lead, fixedFront: true });
      ctx.start(buildRaid(r.k, r.c), st, { c: r.c, k: r.k, n: st.squad.n, name: raidInfo(r.c, r.k).name });
    });
  }
  function restart() {
    const r = due();
    if (busy) return;
    if (r) start(r); else ctx.goTitle();
  }

  /* ---------- 방어전 결과 ---------- */
  function finish(s, run, res) {
    const won = s.phase === 'won', info = raidInfo(s.raid.c, s.raid.k), ul = resultBox(won);
    if (won) {
      result(RAID_LINES.won, true, s.hero?.id);
      gains(ul, res, s.folkJoined);
      const recs = Object.keys(res.rec).map((k) => REC[k]);
      if (recs.length) li(ul, `새 기록: ${recs.join(' · ')}`);
      li(ul, `남은 병력 ${s.squad.n}명 (나갈 때 ${(run && run.start) || s.squad.n}명)`);
    } else {
      result(RAID_LINES.lost, false, s.hero?.id);
      lostLines(ul, info);
    }
    const stats = getFacilityResultStats(s);
    if (stats.length) {
      const rows = el('ul', 'facility-results');
      $('rrBody').append(el('h3', '', '시설의 전투 기여'), rows);
      for (const f of stats) {
        const items = [f.damage > 0 && '피해 ' + fmt(Math.round(f.damage)), f.absorbed > 0 && '흡수 ' + f.absorbed + '명', f.returned > 0 && '복귀 ' + f.returned + '명', f.activations > 0 && '작동 ' + f.activations + '회'].filter(Boolean);
        li(rows, `${FAC[f.id].name} ${f.level}단계 · ${items.join(' · ') || '작동 기록 없음'}${f.state === 'BROKEN' ? ' · 파손 (다음 방어전 자동 복구)' : ''}`);
      }
    }
    showResult(won, restart);
  }

  $('raidBand').addEventListener('click', () => openSheet());
  $('rdGo').addEventListener('click', () => restart());
  $('rdAuto').addEventListener('click', () => { ctx.sfx.click(); void auto(); });
  $('rrAgain').addEventListener('click', () => { ctx.sfx.click(); again(); });
  $('rrGuard').addEventListener('click', () => openSheet(due() ? 'facs' : undefined));
  $('rrTown').addEventListener('click', () => { ctx.sfx.click(); ctx.returnTown(); });

  return { renderBand, openSheet, finish, restart, guide, dot: () => !!due() };
}
