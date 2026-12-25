/* 밤 행렬 화면(STORY.md 7.1 · 7.3 · 7.7 — PLAN.md 단계 5): 마을 비상(보랏빛 · 띠 · 북소리) · 방어 시트 · 수비대 막사 · 방어전 결과.
   셈은 guard.js(DOM 없음), 판 규칙은 core.js(newRaid · buildRaid), 대사는 story.js(RAID_LINES · raid_form). 여기는 DOM만 —
   main.js는 createRaidView에 그리기 도구와 판 시작(start)을 넘기고, 마을을 그릴 때(renderBand) · 막사 건물(openBarracks) · 방어전 판 끝(finish)에서 부른다. */
import { buildRaid, newRaid, RAID } from './core.js';
import { WHO, RAID_LINES, SCENES, raidLine } from './story.js';
import { isSeen } from './chronicle.js';
import { townPop, townStageInfo } from './town.js';
import { RAID_GATES, dashText, defenseBadge, guideLine, raidGateTile, resultGuide, speakerLine } from './settlementart.js';
import {
  RAID_AT, GUARD, CLASSES, CLASS, classReward, BLUEPRINTS, RAID_CHUNK_NAME, raidInfo, raidDue, guardOn, guardCap, unitSlots, unitLv, hurtN, guardReady, classOpen, hasScout,
  bpCount, baseB, recruitCost, gearCost, unitCost, promoteCost, raidReward,
} from './guard.js';
import {
  DEF, KITS, KIT, autoCalc, raidEdge, autoOpen, autoWhy, hireOpen, autoCost, hireCost, sideReward, consFix, consCost, raidOpts,
  raidTwistInfo, raidBellReturned, facOn, FAC, getDefenseLayout, getFacilityResultStats, trainCost, trainedToday, kitCost, syncDefense,
} from './defense.js';

const $ = (id) => document.getElementById(id);
const REGION = ['모래 고개', '얼음 언덕', '공사장', '버섯 숲', '공장 지대', '놀이공원'];
const GEAR = { gun: { name: '공용 총', what: () => '방어전 시작 화력' }, armor: { name: '방탄복', what: (t) => `잃는 병사 −${Math.round(100 * (1 - 1 / (1 + RAID.armor * t)))}%` } };
const FAC_NAME = { barricade: '바리케이드', tower: '감시탑', lamp: '조명등', bell: '종탑', magazine: '탄약고', infirmary: '의무실', mg_tower:'기관총탑', mortar:'박격포' };
const REC = { p: '완벽(한 명도 안 잃음)', a: '아슬아슬', f: '보스 빨리' };
const fmt = (n) => n.toLocaleString('ko');
const price = (coin, parts) => [coin ? `${fmt(coin)}코인` : '', parts ? `부품 ${fmt(parts)}` : ''].filter(Boolean).join(' · ');
const shortfall = (d, coin, parts = 0) => price(Math.max(0, coin - d.coins), Math.max(0, parts - (d.parts | 0)));
const rewardText = (rw) => [`코인 +${fmt(rw.coin)}`, rw.parts ? `부품 +${fmt(rw.parts)}` : '',
  rw.woke ? `새 주민 +${fmt(rw.woke)}명` : ''].filter(Boolean).map(t => t.replaceAll(' ', '\u00a0')).join('\u00a0· ');

/** 밤 행렬 경보 · 수비대 막사 · 방어 결과 화면을 만든다. */
export function createRaidView(ctx) {
  /* ctx: { data(), defense(command) → M03, notice(command) → N03, sfx, vibe(p), toast(t, ms), story, open(mode, screenId), openFort(), goTitle(), returnTown() 전투를 마치고 돌아가기, renderTitle(), start(level, state, meta), compact(n) } */
  const D = () => ctx.data();
  let drumFor = '';       // 북소리를 이미 울린 경보(c:k — 한 세션에 한 번)
  let cur = null;         // 지금 시트의 행렬 { c, k, L }
  let last = null;        // 지난 방어전 { c, k } — 결과 화면의 '다시 막기'
  let barracksFrom = 'title';
  let sideBusy = false;
  let pick = {};          // 고른 소모품 { guard, ammo, flare } — 시트를 새로 열면 비운다
  let returnFocus = '';
  let sheetScroll = 0;
  let atlas;
  function drawGate(card) {
    const tier = townStageInfo(D()).n - 1;
    const canvas = $(card);
    const tile = raidGateTile(tier);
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
  const line = (el, L) => speakerLine(el, L, nameOf(L));
  const joined = (id) => !!D().mates?.[id];
  const guide = (key, L) => guideLine($(key + 'Line'), $(key + 'Bust'), L, nameOf(L), { joined: joined(L?.who), still: ctx.still });
  /* 결과 화면에 세울 인물: 직접 막았으면 그 판의 대장, 맡겼으면 수비대를 이끄는 뭉치 */
  const result = (L, won, actor) => resultGuide($('rrLine'), $('rrActor'), L, nameOf(L), { joined: joined(L.who), actor: joined(actor) ? actor : D().deck?.lead, won, still: ctx.still });
  const li = (ul, text, cls) => { const x = dashText(document.createElement('li'), text); if (cls) x.className = cls; ul.appendChild(x); return x; };
  const box = (el, title) => {
    el.textContent = '';
    const h = document.createElement('h3');
    h.textContent = title;
    const ul = document.createElement('ul');
    el.append(h, ul);
    return ul;
  };
  /* 주민 수는 방어 화면에만 보인다(2026-12-25 사용자 결정): 하는 일이 병력 상한 하나라 상한과 함께 적는다 */
  const popText = (d) => `주민 ${fmt(townPop(d))}명 · 10명마다 최대 병력 +1명`;
  const due = () => { const d = D(); return guardOn(d) ? raidDue(d) : null; };

  /* ---------- 마을 비상: 보랏빛 · 띠 · 북소리 ---------- */
  /* 지나간 행렬의 정리 소식(defense.syncDefense) — 마을에 돌아오면 한 번 */
  function showNews() {
    const d = D();
    const list = (d.raid && d.raid.news) || [];
    if (!list.length) return;
    /* 보여 준 목록 그대로를 확인 명령에 실어 보낸다 — 확정된 뒤에만 띄운다 */
    ctx.notice({ type: 'ack-defense-news', expected: JSON.stringify(list) }).then((r) => { if (r.ok) showNewsList(list); });
  }
  function showNewsList(list) {
    // 여러 건을 한 줄씩 늘어놓지 않고 막은 횟수와 잃은 것의 합만 보인다
    const defended=list.filter(n=>n.won).length;
    const sum=(pick)=>list.reduce((a,n)=>a+(n.won?0:pick(n.loss||{})),0);
    const sleep=sum(L=>L.sleep|0),hurt=sum(L=>L.hurt|0),scar=sum(L=>L.scar?1:0);
    const bits=[sleep?`홀린 주민 ${sleep}명`:'',hurt?`부상 ${hurt}명`:'',scar?`고장 ${scar}곳`:''].filter(Boolean);
    const t=`${list.length}번 중 ${defended}번 방어${bits.length?'\n'+bits.join(' · '):''}`;
    $('rdNews').hidden=false;
    $('rdNewsText').textContent=t;
    const summary=`밤 행렬 ${list.length}건 · 방어 ${defended} · 실패 ${list.length-defended}`;
    setTimeout(() => ctx.toast(summary, 2600, true), 600);
  }
  function renderBand() {
    showNews();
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

  /* ---------- 방어 시트 ---------- */
  function openSheet() {
    const r = due();
    if (!r) { ctx.goTitle(); return; }
    // 처음 행렬: 수비대 결성 장면(raid_form)을 먼저
    const form = SCENES.find((sc) => sc.id === 'raid_form');
    /* N01 큐로: 'after' 지점에 걸린 장면(raid_form 포함)을 확정 순서대로 */
    if (form && !isSeen(D(), form.id) && ctx.story.playWhere({ kind: 'after' }, () => openSheet())) return;
    cur = r;
    pick = {};
    returnFocus = '';
    sheetScroll = 0;
    for (const id of ['rdConsBox', 'rdIntel', 'rdOdds']) $(id).open = false;
    ctx.sfx.click();
    fillSheet(r);
    ctx.open('raid', 'scrRaid');
    $('rdScroll').scrollTop = 0;
    ($('rdGo').disabled ? $('rdClearCons') : $('rdGo')).focus({ preventScroll: true });
  }
  function fillSheet(r) {
    const d = D();
    const info = raidInfo(r.c, r.k);
    drawGate('rdGate');
    $('rdTitle').textContent = `${info.name} 행렬`;
    $('rdArrival').textContent = `${r.c > 1 ? `${r.c}장 · ` : ''}${r.k}번째 밤 행렬 · 적 레벨 ${r.L}`;
    dashText($('rdWhat'), `${info.what.replace(' — ', ' · ')} — 앞장선 적: ${info.lead}`);
    $('rdGood').textContent = info.good;
    guide('rd', RAID_LINES.sheet);
    line($('rdBoss'), RAID_LINES.boss[info.region] || RAID_LINES.sheet);
    // 2회차부터: 배운 적 · 변이(메아리의 꾀)
    const tw = raidTwistInfo(r.c, r.k);
    const twEl = $('rdTwist');
    twEl.hidden = !tw;
    if (tw) {
      const ul = box(twEl, r.c > 2 ? '메아리 행렬' : '그날 밤의 행렬');
      if (tw.foes.length) li(ul, `섞인 적: ${tw.foes.join(' · ')}`);
      for (const m of tw.muts) li(ul, `오늘의 특징: ${m.text.split(' — ')[0].replace(/(.+?)이 (\d+줄) 늘어요$/, '$1 $2 추가')}`);
    }
    // 감시탑 · 정찰조가 있으면 행렬 구성(청크 차례)을 미리 — 정찰조는 우두머리 패턴까지
    const plan = $('rdPlan');
    const scout = hasScout(d);
    plan.hidden = !scout && !facOn(d, 'tower');
    if (!plan.hidden) {
      const ul = box(plan, scout ? '정찰 보고 · 행렬 구성' : '감시탑 보고 · 행렬 구성');
      li(ul, info.plan.map((k) => RAID_CHUNK_NAME[k] || k).join(' → ') + ' → 보스');
      if (scout && r.c >= 2) li(ul, '보스 공격 방식 — 전투 중 이름 옆 아이콘으로 보여요');
    }
    const g = d.guard;
    const ready = guardReady(d);
    const rw = raidReward(d, r.c, r.k);
    $('rdGoReward').textContent = `이기면 ${rewardText(rw)}`;
    $('rdPop').textContent = popText(d);
    $('rdTotal').textContent = fmt(g.n);
    $('rdReady').textContent = fmt(ready.n);
    $('rdHurt').textContent = fmt(hurtN(d));
    const ul = box($('rdGuard'), '수비대');
    li(ul, `총 ${g.gun}단계 · 방탄 ${g.armor}단계`);
    const units = g.units.map((u) => `${CLASS[u.cls].name} ${u.grade}등급${u.hurt > 0 ? '(쉬는 중)' : ''}`);
    li(ul, units.length ? `분대: ${units.join(' · ')}` : '분대 없음 — 막사에서 모집해요');
    if (d.deck && d.deck.lead) li(ul, '대장 함께 출전 (Lv3 적용)');
    const layout=getDefenseLayout(d);
    if(layout.length)li(ul,'시설: '+layout.map(f=>FAC[f.id].name+' Lv'+f.level+(f.active?'':' (고장)')).join(' · '));
    const ru = box($('rdReward'), '직접 막으면');
    li(ru, `부품 +${rw.parts} · 분대 경험치 +${rw.xp}`);
    if (rw.bp && rw.bp !== 'chance') li(ru, `설계도: ${BLUEPRINTS.find((b) => b.id === rw.bp).name}`);
    else if (rw.bp === 'chance') li(ru, `설계도: ${Math.round(100 * GUARD.reward.bpAgain)}% 확률로 새 설계도`);
    if (rw.bp) li(ru, '설계도는 직접 막아야 받아요');
    if (rw.woke) li(ru, `새 주민 +${rw.woke}명 — 밤 행렬에 홀린 사람 구조`);
    const open = classReward(d, r.k);
    if (open.length) li(ru, `새 분대: ${open.map((x) => x.name).join(' · ')}`);
    fillSide(r);
    dashText($('rdNote'), '패배해도 병력 유지 — 부상은 출격 2번 뒤 회복');
  }
  /* 소모품 · 확률의 셈 한 줄 · 자동 · 위임 버튼 */
  function fillSide(r, focusId) {
    const d = D();
    const B = baseB(d);
    pick = consFix(d, r.c, r.k, pick);
    const wrap = $('rdCons');
    wrap.textContent = '';
    const used = Object.values(pick).reduce((a, b) => a + b, 0);
    const calc = autoCalc(d, r.c, r.k, pick);
    const pct = (x) => Math.round(100 * autoCalc(d, r.c, r.k, x).p);
    const nowPct = Math.round(100 * calc.p);
    $('rdConsN').textContent = `${used}/${DEF.consMax} 선택`;
    for (const id of Object.keys(DEF.cons)) {
      const C = DEF.cons[id];
      const selected = pick[id] | 0;
      const next = consFix(d, r.c, r.k, { ...pick, [id]: selected + 1 });
      const ok = next[id] > selected;
      const quote = consCost(d, next, B);
      const missing = ok && shortfall(d, quote.coin, quote.parts);
      const one = consCost(d, { [id]: 1 }, B);
      const bt = document.createElement('button');
      bt.type = 'button';
      if (selected) bt.className = 'on';
      const b = document.createElement('b');
      b.textContent = `${C.name}${selected > 1 ? ` ×${selected}` : selected ? ' ✓' : ''}`;
      const sm = document.createElement('span');
      // 자동 방어에는 실제로 오르는 확률을 보인다(이미 골랐으면 그 몫)
      const gain = !autoOpen(d) ? 0 : selected ? nowPct - pct({ ...pick, [id]: 0 }) : ok ? pct(next) - nowPct : 0;
      sm.textContent = [[price(one.coin, one.parts), gain > 0 ? `확률 +${gain}%` : ''].filter(Boolean).join(' · '), C.what].filter(Boolean).join('\n');
      bt.append(b, sm);
      const only = C.only && !consFix(d, r.c, r.k, { [id]: 1 })[id];
      bt.disabled = !!only || (!selected && (!ok || !!missing));
      if (only) sm.textContent = '정예 · 대왕 행렬에만';
      else if (missing && !selected) sm.textContent = `${price(one.coin, one.parts)} · ${missing} 부족`;
      else if (!ok && !selected) sm.textContent = `${price(one.coin, one.parts)} · 선택 한도`;
      bt.setAttribute('aria-pressed', selected ? 'true' : 'false');
      bt.addEventListener('click', () => {
        const focused = document.activeElement === bt;
        ctx.sfx.click();
        pick = ok && !missing ? next : { ...pick, [id]: 0 };
        fillSide(r, focused ? id : undefined);
      });
      wrap.appendChild(bt);
      if (id === focusId) bt.focus({ preventScroll: true });
    }
    $('rdEdge').textContent = calc.edge;
    $('rdCalc').textContent = calc.summary;
    const cc = consCost(d, calc.cons, B);
    const consPrice = price(cc.coin, cc.parts);
    const directShort = shortfall(d, cc.coin, cc.parts);
    $('rdGo').disabled = sideBusy || !!directShort;
    $('rdGoCost').hidden = !directShort;
    $('rdGoCost').textContent = directShort ? '재화 부족' : '';
    $('rdGoS').textContent = consPrice
      ? `소모품 ${consPrice}${directShort ? ` · ${directShort} 부족` : ''}` : '무료';
    $('rdClearCons').hidden = !directShort;
    const ab = $('rdAuto');
    const aOpen = autoOpen(d);
    const aCoin = autoCost(d, B) + cc.coin;
    const odds = Math.round(100 * calc.p);
    const autoShort = shortfall(d, aCoin, cc.parts);
    ab.disabled = sideBusy || !aOpen || !!autoShort;
    $('rdAutoOdds').textContent = aOpen ? `막을 확률 ${odds}%` : '잠김';
    $('rdAutoS').textContent = aOpen
      ? `${price(aCoin, cc.parts)}${consPrice ? ' (소모품 포함)' : ''}${autoShort ? ` · ${autoShort} 부족` : ''}`
      : autoWhy(d);
    $('rdAutoReward').hidden = !aOpen;
    $('rdAutoReward').textContent = aOpen ? `이기면 ${rewardText(sideReward(d, r.c, r.k, 'auto', B))}` : '';
    const bar = ab.querySelector('.raid-odds');
    bar.hidden = !aOpen;
    bar.firstElementChild.style.width = `${odds}%`;
    const hb = $('rdHire');
    const hOpen = hireOpen(d);
    const hCoin = hireCost(d, r.k, B);
    const hireShort = shortfall(d, hCoin);
    hb.disabled = sideBusy || !hOpen || !!hireShort;
    $('rdHireOdds').textContent = hOpen ? '반드시 막음' : '잠김';
    const hw = sideReward(d, r.c, r.k, 'hire', B);
    $('rdHireS').textContent = hOpen
      ? `${price(hCoin)}${hireShort ? ` · ${hireShort} 부족` : ''}`
      : '1장 엔딩 필요';
    $('rdHireReward').hidden = !hOpen;
    $('rdHireReward').textContent = hOpen ? `코인 ${fmt(hw.coin)} 환급 · 부품 · 주민 없음` : '';
  }
  /* 자동 · 위임의 결과(방어전 결과 화면을 같이 쓴다) */
  async function side(how) {
    if(sideBusy)return;
    const r = cur || due();
    if (!r) { ctx.goTitle(); return; }
    sideBusy=true;
    const selected={...pick};
    $('rdGo').disabled=$('rdAuto').disabled=$('rdHire').disabled=true;
    let res;
    try{res=await ctx.settleSideRaid(how,r,selected);}
    catch(e){console.error(e);res={ok:false,why:'저장을 다시 확인해 주세요'};}
    finally{sideBusy=false;}
    if(!res.ok){
      ctx.sfx.deny();
      if(!$('scrRaid').hidden){if(res.stale)ctx.goTitle();else fillSide(r);}
      if(res.why)ctx.toast(res.why,2200);
      return;
    }
    pick = {};
    // The lock owner already saved; never write the result again in the view.
    if($('scrRaid').hidden)return;
    const d = D();
    const info = raidInfo(r.c, r.k);
    const ul = box($('rrBody'), res.won ? '받은 것' : '마을');
    if (res.won) {
      ctx.sfx.coin();
      $('rrTitle').textContent = how === 'hire' ? '쫓아냈어요' : '막았어요!';
      result(how === 'hire' ? RAID_LINES.hired : RAID_LINES.won, true, 'mungchi');
      li(ul, `${how === 'hire' ? '고용한 경비가' : '수비대가 혼자'} ${info.name} 행렬을 막았어요${how === 'auto' ? `(확률 ${Math.round(100 * res.p)}%)` : ''}`);
      li(ul, `코인 +${res.coin.toLocaleString('ko')}${res.parts ? ` · 부품 +${res.parts}` : ''}`);
      if (res.woke) li(ul, `새 주민 +${res.woke}명 — 밤 행렬에 홀린 사람을 구했어요`);
      if (res.xp && d.guard.units.length) li(ul, `분대 경험치 +${res.xp}`);
      for (const id of res.open || []) li(ul, `새 분대: ${CLASS[id].name} — 막사에서 모집해요`);
    } else {
      $('rrTitle').textContent = '못 막았어요';
      const L = res.loss || {};
      result(L.scar ? raidLine('scar', d) : RAID_LINES.lost, false, 'mungchi');
      li(ul, `${raidEdge(res.p)}(막을 확률 ${Math.round(100 * res.p)}%)${res.p >= 0.4 ? '였지만 뚫렸어요' : '라 버티지 못했어요'} — 보상은 없어요`);
      if (L.sleep) li(ul, `홀린 주민 ${L.sleep}명 — 방어 시설에서 수리하면 정신을 차려요`);
      if (L.woke) li(ul, L.woke === 'bell' ? '종탑이 울려 홀린 주민이 바로 정신을 차렸어요' : '확성기로 이름을 불러 홀린 주민이 바로 정신을 차렸어요');
      if (L.scar) li(ul, `시설 고장 — 방어 시설 ‘${FAC_NAME[L.scar] || L.scar}’이 멈췄어요`);
      if (L.blocked) li(ul, '공병조가 덩굴을 막았어요');
      if (L.hurt) li(ul, `다친 수비대 ${L.hurt}명이 쉬어요`);
      if (!L.scar && !L.hurt && res.R >= DEF.deep) li(ul, '크게 밀리지는 않아서 시설과 수비대는 무사해요');
      li(ul, `${info.name} 행렬은 아직 마을 앞에 있어요 — 다시 막을 수 있어요`);
      recruitHint(ul, d);
    }
    $('rrTitle').className = 'raid-title ' + (res.won ? 'won' : 'lost');
    again = openSheet;   // 자동 방어로 졌으면 준비 화면에서 방법과 소모품을 다시 고른다
    $('rrAgain').hidden = res.won || !due();
    $('rrScroll').scrollTop=0;
    ctx.open('result', 'scrRaidRes');
  }
  /* 졌을 때 다음에 할 일: 병력 상한이 남았으면 모집을 권한다(상한은 주민 수가 정한다 — guard.guardCap) */
  function recruitHint(ul, d) {
    const cap = guardCap(d);
    if (d.guard && d.guard.n < cap) li(ul, `수비대 막사에서 병력 모집 가능 — 지금 ${fmt(d.guard.n)}명, 최대 ${fmt(cap)}명 (주민 ${fmt(townPop(d))}명)`);
  }
  function go() {
    if(sideBusy)return;
    const r = cur || due();
    if (!r) { ctx.goTitle(); return; }
    start(r);
  }
  function start(r) {
    const open=()=>{
      const latest=due();
      if(!latest||latest.c!==r.c||latest.k!==r.k){ctx.toast('이미 끝난 행렬이에요',2400);return;}
      startOwned(latest);
    };
    if(ctx.withWriter)ctx.withWriter(open);else open();
  }
  function startOwned(r) {
    const d = D();
    const ro = raidOpts(d, r.c, r.k, pick);
    if (Object.keys(ro.cons).length) {
      /* 소모품 값은 출격 전에 M03이 받는다(알림 대상이 그대로일 때만) — 확정된 뒤에 판을 연다 */
      ctx.defense({ type: 'direct-cons', c: r.c, k: r.k, pick: { ...pick } }).then((pc) => {
        if (!pc.ok) { fillSide(r); if (!pc.storage) ctx.sfx.deny(); if (pc.why) ctx.toast(pc.why, 2200); return; }
        launch(r, ro);
      });
      return;
    }
    launch(r, ro);
  }
  function launch(r, ro) {
    const d = D();
    const opt = { ...guardReady(d), ...ro.opt, k: r.k, c: r.c, lead: d.deck && d.deck.lead ? { id: d.deck.lead } : null };
    const level = buildRaid(r.k, r.c);
    // D8 direct defense is the default. Explicit fixedRaid=0 retains the legacy diagnostic route.
    const fixedFront = typeof location === 'undefined' || new URLSearchParams(location.search).get('fixedRaid') !== '0';
    const st = newRaid({ ...opt, fixedFront });
    last = { c: r.c, k: r.k };
    ctx.start(level, st, { c: r.c, k: r.k, n: st.squad.n, name: raidInfo(r.c, r.k).name });
  }

  /* ---------- 수비대 막사 ---------- */
  function openBarracks(from = 'title') {
    const d = D();
    if (syncDefense(structuredClone(d))) ctx.defense({ type: 'sync-defense' }).then(() => renderBarracks());
    barracksFrom = from;
    $('gdBack').dataset.back = from === 'raid' ? 'raid' : from === 'result' ? 'raidres' : 'title';
    $('gdBack').textContent = from === 'raid' ? '브리핑으로' : from === 'result' ? '결과로' : '마을로';
    ctx.sfx.click();
    renderBarracks();
    ctx.open('guard', 'scrGuard');
    ctx.panels?.(true);
  }
  let barracksBusy = false;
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
    dashText(p, eff);
    c.append(head, p);
    if (btn) {
      const bt = document.createElement('button');
      bt.className = 'buy';
      bt.textContent = btn.label;
      if (btn.sub) { const sm = document.createElement('small'); sm.textContent = btn.sub; bt.appendChild(sm); }
      bt.disabled = barracksBusy || !!btn.disabled;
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
  /* AR-I-A01: 막사 구매 · 훈련은 M03 명령으로만 — 확정된 뒤에만 성공을 보인다. okText는 확정 뒤 값으로 만든다 */
  async function act(command, okText) {
    if (barracksBusy) return;
    barracksBusy = true;
    try {
      renderBarracks();
      const res = await ctx.defense(command);
      if (!res.ok) {
        if (!res.storage) {
          ctx.sfx.deny();
          ctx.toast(res.why || '수비대 상태가 바뀌었어요. 다시 확인해 주세요.', 2200);
        }
        return;
      }
      ctx.sfx.coin();
      const text = typeof okText === 'function' ? okText(res.value?.outcome || {}, D()) : okText;
      if (text) ctx.toast(text, 1600);
    } catch (error) {
      console.warn('barracks command failed', error);
      ctx.sfx.deny();
      ctx.toast('처리하지 못했어요. 다시 시도해 주세요.', 2200);
    } finally {
      barracksBusy = false;
      renderBarracks();
      if (barracksFrom === 'raid' && cur && D().guard) fillSheet(cur);
    }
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
    const body = $('gdBody');
    body.textContent = '';
    const g = d.guard;
    if (!g) {
      guide('gd', RAID_LINES.barracks);
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = `레벨 ${RAID_AT[0]}을 클리어하면 첫 경보와 함께 수비대가 생겨요.`;
      body.appendChild(p);
      return;
    }
    guide('gd', RAID_LINES.barracks);
    const B = baseB(d);
    // 병력
    const s1 = sec(body, '병력');
    s1.dataset.section='team';
    const rc = recruitCost(d, B);
    const cap = guardCap(d);
    const hurt = hurtN(d);
    const squadCard = card(s1, `출전 가능 ${fmt(guardReady(d).n)}명`, `수비대 ${fmt(g.n)}/${fmt(cap)}명 — ${popText(d)}${hurt ? `. 부상은 출격 ${g.heal}번 뒤 회복` : ''}`,
      rc ? { label: costText(rc), sub: `+${rc.n}명`, disabled: !can(d, rc) } : { label: '최대', disabled: true },
      () => act({ type: 'recruit' }, RAID_LINES.recruit.text), !rc);
    if (hurt) squadCard.querySelector('.upg-head').append(defenseBadge('hurt', `부상 ${fmt(hurt)}명`));
    // 공용 장비
    const s2 = sec(body, '공용 장비');
    s2.dataset.section='team';
    for (const id of ['gun', 'armor']) {
      const c = gearCost(d, id, B);
      card(s2, `${GEAR[id].name} ${g[id]}단계`, c ? `${GEAR[id].what(g[id])} — 다음 ${c.t}단계` : `${GEAR[id].what(g[id])} — 최대`,
        c ? { label: costText(c), sub: partsText(c), disabled: !can(d, c) } : { label: '최대', disabled: true }, () => act({ type: 'gear', id }), !c);
    }
    // 병과 조
    const slots = unitSlots(d);
    const s3 = sec(body, `분대 (${g.units.length}/${slots}칸)`);
    s3.dataset.section='units';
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
      const el = card(s3, `${C.name} ${u.grade}등급${u.kit && KIT[u.kit] ? ` · ${KIT[u.kit].name}` : ''}`, eff, btn, () => act({ type: 'promote', uid: u.id }, `${C.name} ${u.grade + 1}등급!`), false, u.hurt > 0 ? 'hurt' : '');
      if (u.hurt > 0) el.querySelector('.upg-head').append(defenseBadge('hurt', '부상'));
      // 훈련(출격 1번마다 조 하나) · 전술 장비(한 칸)
      const tc = trainCost(d, u, B);
      const ex = document.createElement('div');
      ex.className = 'gd-kits';
      ex.style.gridColumn = '1 / -1';
      const tb = document.createElement('button');
      tb.type = 'button';
      const tWhy = trainedToday(d) ? '오늘 훈련함' : u.hurt > 0 ? '쉬는 중' : unitLv(u) >= lvMax ? '최대 레벨' : '';
      tb.textContent = tWhy ? `훈련 — ${tWhy}` : `훈련 ${tc.coin.toLocaleString('ko')}코인 · 경험치 +${tc.xp}`;
      tb.disabled = barracksBusy || !!tWhy || d.coins < tc.coin;
      tb.addEventListener('click', () => act({ type: 'train', uid: u.id }, (o) => `${C.name} 훈련 — Lv${o.lv}`));
      ex.appendChild(tb);
      for (const K of KITS) {
        const own = g.kits[K.id] | 0;
        if (u.kit !== K.id && !own) continue;
        const kb = document.createElement('button');
        kb.type = 'button';
        kb.disabled = barracksBusy;
        kb.className = u.kit === K.id ? 'on' : '';
        kb.textContent = u.kit === K.id ? `${K.name} 떼기` : `${K.name} 달기(${own})`;
        kb.addEventListener('click', () => act({ type: 'equip-kit', uid: u.id, id: u.kit === K.id ? '' : K.id }));
        ex.appendChild(kb);
      }
      el.appendChild(ex);
    }
    const uc = unitCost(d, B);
    const full = g.units.length >= slots;
    for (const C of CLASSES) {
      if (g.units.some((u) => u.cls === C.id)) continue;
      const open = classOpen(d, C.id);
      const eff = open ? C.what : C.afterL ? `1장 레벨 ${C.afterL} 클리어 필요` : `${C.k}번째 밤 행렬 방어 성공 필요 (실패하면 다음 경보 때)`;
      const btn = !open ? { label: '잠김', disabled: true } : full ? { label: '칸 없음', disabled: true } : { label: costText(uc), sub: `모집 · ${partsText(uc)}`, disabled: !can(d, uc) };
      card(s3, C.name, eff, btn, () => act({ type: 'hire-unit', id: C.id }, `${C.name} 합류!`), !open);
    }
    if (full && slots < GUARD.slots[GUARD.slots.length - 1]) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.style.fontSize = '12px';
      p.textContent = '마을이 커지면 분대 칸이 늘어요.';
      s3.appendChild(p);
    }
    // 전술 장비(설계도가 있으면 만든다 — 창고 → 조에 달기)
    const s5 = sec(body, '전술 장비');
    s5.dataset.section='kits';
    const kc = kitCost(d, B);
    for (const K of KITS) {
      const has = !!g.bp[K.id];
      const own = g.kits[K.id] | 0;
      card(s5, `${K.name}${own ? ` · 창고 ${own}` : ''}`, K.what,
        has ? { label: costText(kc), sub: `만들기 · ${partsText(kc)}`, disabled: !can(d, kc) } : { label: '설계도 없음', disabled: true },
        () => act({ type: 'craft-kit', id: K.id }, `${K.name}을 만들었어요 — 분대 카드에서 달아요`), !has);
    }
    // 설계도(전술 장비 여섯 · 방어 시설 여섯 — 시설 2 · 3단계는 방어 시설 건물에서)
    const s4 = sec(body, `설계도 ${bpCount(d)}/${BLUEPRINTS.length}`);
    s4.dataset.section='plans';
    const row = document.createElement('div');
    row.className = 'gd-bp';
    for (const b of BLUEPRINTS) { const sp = document.createElement('span'); sp.textContent = b.name; if (g.bp[b.id]) sp.className = 'on'; row.appendChild(sp); }
    s4.appendChild(row);
    const p = document.createElement('p');
    p.className = 'muted';
    p.style.fontSize = '12px';
    p.textContent = '행렬을 처음 직접 막으면 얻어요.\n장비·시설·승급에 써요.';
    s4.appendChild(p);
    ctx.panels?.();
  }

  /* ---------- 방어전 결과 ---------- */
  function finish(s, run, res) {
    if (s.raid && s.raid.fix) { ctx.fix(s, res); return; }   // 복구 의뢰 판(fortview.js)
    const d = D();
    const won = s.phase === 'won';
    const r = { c: s.raid.c, k: s.raid.k };
    const info = raidInfo(r.c, r.k);
    const el = $('rrBody');
    const ul = box(el, won ? '받은 것' : '수비대');
    if (won) {
      $('rrTitle').textContent = '막았어요!';
      result(RAID_LINES.won, true, s.hero?.id);
      li(ul, `코인 +${res.coin.toLocaleString('ko')} · 부품 +${res.parts}`);
      if (res.bp) li(ul, `설계도: ${BLUEPRINTS.find((b) => b.id === res.bp).name}`);
      if (res.woke) li(ul, `새 주민 +${res.woke}명 — 밤 행렬에 홀린 사람을 구했어요`);
      if (res.xp && d.guard.units.length) li(ul, `분대 경험치 +${res.xp}`);
      for (const id of res.open) li(ul, `새 분대: ${CLASS[id].name} — 막사에서 모집해요`);
      const recs = Object.keys(res.rec).map((k) => REC[k]);
      if (recs.length) li(ul, `새 기록: ${recs.join(' · ')}`);
      if (s.folkJoined) li(ul, `함께 싸운 주민 ${s.folkJoined}명`);
      const back = s.raid.front ? 0 : raidBellReturned(s,d);
      li(ul, `남은 병력 ${s.squad.n}명(나갈 때 ${(run && run.start) || s.squad.n}명)${back ? ` · 종탑 소리에 ${back}명이 돌아왔어요` : ''}`);
    } else {
      $('rrTitle').textContent = '밀렸어요';
      result(d.guard && d.guard.hurt ? RAID_LINES.hurt : RAID_LINES.lost, false, s.hero?.id);
      const g = d.guard;
      li(ul, g && g.hurt > 0 ? `수비대는 줄지 않아요 — ${g.hurt}명이 다쳐 출격 ${g.heal}번 쉬어요` : '수비대는 줄지 않아요');
      if (res.unit) { const u = d.guard.units.find((x) => x.id === res.unit); if (u) li(ul, `${CLASS[u.cls].name}도 쉬어요(출격 ${u.hurt}번)`); }
      li(ul, `${info.name} 행렬은 아직 마을 앞에 있어요 — 다시 막을 수 있어요`);
      recruitHint(ul, d);
    }
    $('rrTitle').className = 'raid-title ' + (won ? 'won' : 'lost');
    const stats=getFacilityResultStats(s);
    if(stats.length){
      const h=document.createElement('h3');h.textContent='시설의 전투 기여';el.append(h);
      const list=document.createElement('ul');list.className='facility-results';el.append(list);
      for(const f of stats){
        const items=[];
        if(f.damage>0)items.push('피해 '+Math.round(f.damage).toLocaleString('ko'));
        if(f.absorbed>0)items.push('흡수 '+f.absorbed+'명');
        if(f.returned>0)items.push('복귀 '+f.returned+'명');
        if(f.activations>0)items.push('작동 '+f.activations+'회');
        li(list,FAC[f.id].name+' Lv'+f.level+' · '+(items.join(' · ')||'작동 기록 없음')+(f.state==='BROKEN'?' · 파손 (다음 방어전 자동 복구)':f.state==='INACTIVE'?' · 고장 (수리 필요)':''));
      }
    }
    again = restart;
    $('rrAgain').hidden = won || !due();
    $('rrScroll').scrollTop=0;
    ctx.open('result', 'scrRaidRes');
  }
  let again = restart;   // 결과 화면의 '다시 막기'가 할 일
  function restart() {
    const r = due();
    if (r) start(r); else ctx.goTitle();
  }

  $('raidBand').addEventListener('click', () => openSheet());
  $('rdGo').addEventListener('click', () => go());
  $('rdClearCons').addEventListener('click', () => {
    pick = {};
    fillSide(cur);
    $('rdGo').focus({ preventScroll: true });
  });
  function rememberBriefing(event) {
    returnFocus = event.currentTarget.id;
    sheetScroll = $('rdScroll').scrollTop;
  }
  $('rdBarracks').addEventListener('click', (event) => {
    rememberBriefing(event);
    openBarracks('raid');
  });
  $('rdFort').addEventListener('click', (event) => {
    rememberBriefing(event);
    ctx.openFort();
  });
  $('rdAuto').addEventListener('click', () => { ctx.sfx.click(); side('auto'); });
  $('rdHire').addEventListener('click', () => { ctx.sfx.click(); side('hire'); });
  $('rrAgain').addEventListener('click', () => { ctx.sfx.click(); again(); });
  $('rrBarracks').addEventListener('click', () => openBarracks('result'));
  $('rrTown').addEventListener('click', () => { ctx.sfx.click(); ctx.returnTown(); });

  return {
    renderBand, openSheet, openBarracks, finish, restart,
    showSheet: () => {
      const r = due();
      if (!r) { ctx.goTitle(); return; }
      if (r.c !== cur?.c || r.k !== cur?.k) { openSheet(); return; }
      cur = r;
      fillSheet(r);
      ctx.open('raid', 'scrRaid');
      $('rdScroll').scrollTop = sheetScroll;
      $(returnFocus)?.focus({ preventScroll: true });
    },
    showResult: () => ctx.open('result', 'scrRaidRes'),
    dot: (d) => !!(guardOn(d) && raidDue(d)),
  };
}
