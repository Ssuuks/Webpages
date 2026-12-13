/* 밤 행렬 화면(STORY.md 7.1 · 7.3 · 7.7 — PLAN.md 단계 5): 마을 비상(보랏빛 · 띠 · 북소리) · 방어 시트 · 수비대 막사 · 방어전 결과.
   셈은 guard.js(DOM 없음), 판 규칙은 core.js(newRaid · buildRaid), 대사는 story.js(RAID_LINES · raid_form). 여기는 DOM만 —
   main.js는 createRaidView에 그리기 도구와 판 시작(start)을 넘기고, 마을을 그릴 때(renderBand) · 막사 건물(openBarracks) · 방어전 판 끝(finish)에서 부른다. */
import { buildRaid, newRaid, RAID } from './core.js';
import { WHO, RAID_LINES, SCENES } from './story.js';
import { isSeen } from './chronicle.js';
import { townStageInfo } from './town.js';
import { RAID_GATES, defenseBadge, raidGateTile } from './settlementart.js';
import {
  GUARD, CLASSES, CLASS, BLUEPRINTS, RAID_CHUNK_NAME, raidInfo, raidDue, guardOn, guardCap, unitSlots, unitLv, hurtN, guardReady, classOpen, hasScout,
  bpCount, baseB, recruitCost, gearCost, unitCost, promoteCost, raidReward, raidRecord, winRaid, loseRaid, syncRaid,
} from './guard.js';
import {
  DEF, KITS, KIT, autoCalc, autoOpen, autoWhy, hireOpen, autoCost, hireCost, sideReward, consFix, consCost, raidOpts,
  raidTwistInfo, hurtLess, raidBellReturned, facOn, FAC, getDefenseLayout, getFacilityResultStats, trainCost, trainedToday, kitCost, syncDefense,
} from './defense.js';

const $ = (id) => document.getElementById(id);
const REGION = ['모래 고개', '얼음 언덕', '공사장', '버섯 숲', '공장 지대', '놀이공원'];
const GEAR = { gun: { name: '공용 총', what: (t) => `총 ${t}단계 — 방어전 시작 화력` }, armor: { name: '방탄복', what: (t) => `방탄 ${t}단계 — 잃는 병사 −${Math.round(100 * (1 - 1 / (1 + RAID.armor * t)))}%` } };
const FAC_NAME = { barricade: '바리케이드', tower: '감시탑', lamp: '조명등', bell: '종탑', magazine: '탄약고', infirmary: '의무실', mg_tower:'기관총탑', mortar:'박격포' };
const REC = { p: '완벽(한 명도 안 잃음)', a: '아슬아슬', f: '우두머리 빨리' };
const fmt = (n) => n.toLocaleString('ko');
const price = (coin, parts) => [coin ? `${fmt(coin)}코인` : '', parts ? `부품 ${fmt(parts)}` : ''].filter(Boolean).join(' · ');
const shortfall = (d, coin, parts = 0) => price(Math.max(0, coin - d.coins), Math.max(0, parts - (d.parts | 0)));
const rewardText = (rw) => [`코인 +${fmt(rw.coin)}`, rw.parts ? `부품 +${fmt(rw.parts)}` : '',
  rw.woke ? `구조 ${fmt(rw.woke)}명` : ''].filter(Boolean).join(' · ');

export function createRaidView(ctx) {
  /* ctx: { data(), defense(command) → M03, notice(command) → N03, sfx, vibe(p), toast(t, ms), story, open(mode, screenId), openFort(), goTitle(), renderTitle(), start(level, state, meta), compact(n) } */
  const D = () => ctx.data();
  let drumFor = '';       // 북소리를 이미 울린 경보(c:k — 한 세션에 한 번)
  let cur = null;         // 지금 시트의 행렬 { c, k, L }
  let last = null;        // 지난 방어전 { c, k } — 결과 화면의 '다시 막기'
  let barracksFrom = 'title';
  let sideBusy = false, preparing = false, claiming = false;
  const matching = r => {
    const p=ctx.prepared?.();
    return p&&p.c===r?.c&&p.k===r?.k?p:null;
  };
  const selectedPrep = r => {
    const p=matching(r);
    return p&&Object.keys(DEF.cons).every(k=>(p.pick[k]||0)===(pick[k]||0))?p:null;
  };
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
  /* 지나간 행렬의 정리 소식(defense.syncDefense) — 마을에 돌아오면 한 번 */
  function showNews() {
    const d = D();
    const list = (d.raid && d.raid.news) || [];
    if (!list.length) return;
    /* 보여 준 목록 그대로를 확인 명령에 실어 보낸다 — 확정된 뒤에만 띄운다 */
    ctx.notice({ type: 'ack-defense-news', expected: JSON.stringify(list) }).then((r) => { if (r.ok) showNewsList(list); });
  }
  function showNewsList(list) {
    const t = list.map((n) => {
      const info = raidInfo(n.c, n.k);
      if (n.won) return `${info.name} 행렬(레벨 ${info.L})은 수비대가 혼자 막았어요(보상 없음 · 확률 ${Math.round(100 * n.p)}%)`;
      const L = n.loss || {};
      const bits = [L.sleep ? `잠든 주민 ${L.sleep}명` : '', L.scar ? '침식 흔적 하나' : '', L.hurt ? `다친 수비대 ${L.hurt}명` : ''].filter(Boolean);
      return `${info.name} 행렬(레벨 ${info.L})을 막지 못했어요${bits.length ? ' — ' + bits.join(' · ') : ''}`;
    }).join('\n');
    setTimeout(() => ctx.toast(t, 4200), 600);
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
    $('raidBandT').textContent = preparing ? '방어 출격 준비 중' : matching(r) ? '방어전 시작 준비 완료' : `밤 행렬 · ${info.name}`;
    $('raidBandS').textContent = `${REGION[info.region]}에서 접근 중 · 레벨 ${r.L}`;
    band.setAttribute('aria-label', preparing?'방어 출격 준비 중':matching(r)?'방어전 준비 완료, 눌러서 시작 확인':`밤 행렬이 와요 — ${info.name} 행렬, 눌러서 막기`);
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
    pick = {...matching(r)?.pick};
    returnFocus = '';
    sheetScroll = 0;
    for (const id of ['rdConsBox', 'rdIntel', 'rdOdds']) $(id).open = false;
    ctx.sfx.click();
    fillSheet(r);
    ctx.open('raid', 'scrRaid');
    $('rdTitle').closest('.sheet').scrollTop = 0;
    ($('rdGo').disabled ? $('rdClearCons') : $('rdGo')).focus({ preventScroll: true });
  }
  function fillSheet(r) {
    const d = D();
    const info = raidInfo(r.c, r.k);
    drawGate('rdGate');
    $('rdTitle').textContent = `${info.name} 행렬`;
    $('rdArrival').textContent = `밤 행렬 · ${r.c > 1 ? `${r.c}회차 · ` : ''}${r.k}번째 · 레벨 ${r.L}`;
    $('rdWhat').textContent = info.what;
    $('rdGood').textContent = info.good;
    line($('rdBoss'), RAID_LINES.boss[info.region] || RAID_LINES.sheet);
    // 2회차부터: 배운 적 · 변이(메아리의 꾀)
    const tw = raidTwistInfo(r.c, r.k);
    const twEl = $('rdTwist');
    twEl.hidden = !tw;
    if (tw) {
      const ul = box(twEl, r.c > 2 ? '메아리 행렬' : '그날 밤의 행렬');
      if (tw.foes.length) li(ul, `섞인 적: ${tw.foes.join(' · ')}`);
      for (const m of tw.muts) li(ul, `변이 ‘${m.name}’ — ${m.text}`);
    }
    // 감시탑 · 정찰조가 있으면 행렬 구성(청크 차례)을 미리 — 정찰조는 우두머리 패턴까지
    const plan = $('rdPlan');
    const scout = hasScout(d);
    plan.hidden = !scout && !facOn(d, 'tower');
    if (!plan.hidden) {
      const ul = box(plan, scout ? '정찰 보고 — 행렬 구성' : '감시탑 — 행렬 구성');
      li(ul, info.plan.map((k) => RAID_CHUNK_NAME[k] || k).join(' → ') + ' → 우두머리');
      if (scout && r.c >= 2) li(ul, '우두머리가 그날 밤의 패턴을 써요 — 이름 띠 옆 아이콘을 봐요');
    }
    const g = d.guard;
    const ready = guardReady(d);
    const rw = raidReward(d, r.c, r.k);
    $('rdGoReward').textContent = `이기면 ${rewardText(rw)}`;
    $('rdTotal').textContent = fmt(g.n);
    $('rdReady').textContent = fmt(ready.n);
    $('rdHurt').textContent = fmt(hurtN(d));
    const ul = box($('rdGuard'), '수비대');
    li(ul, `총 ${g.gun}단계 · 방탄 ${g.armor}단계`);
    const units = g.units.map((u) => `${CLASS[u.cls].name} ${u.grade}등급${u.hurt > 0 ? '(쉬는 중)' : ''}`);
    li(ul, units.length ? `병과 조: ${units.join(' · ')}` : '병과 조 없음 — 막사에서 모집해요');
    if (d.deck && d.deck.lead) li(ul, '대장이 함께 나가요(대장 Lv3 고정 — 수비대가 주인공)');
    const layout=getDefenseLayout(d);
    if(layout.length)li(ul,'시설: '+layout.map(f=>FAC[f.id].name+' Lv'+f.level+(f.active?'':' (침식)')).join(' · '));
    const ru = box($('rdReward'), '직접 막으면');
    li(ru, `부품 +${rw.parts} · 병과 조 경험치 +${rw.xp}`);
    if (rw.bp && rw.bp !== 'chance') li(ru, `설계도: ${BLUEPRINTS.find((b) => b.id === rw.bp).name}`);
    else if (rw.bp === 'chance') li(ru, `설계도: ${Math.round(100 * GUARD.reward.bpAgain)}% 확률로 새 설계도`);
    if (rw.bp) li(ru, '설계도는 직접 방어 승리 보상이에요 — 자동·위임 방어에서는 받을 수 없어요.');
    if (rw.woke) li(ru, `행렬에서 ${rw.woke}명을 깨워 주민으로`);
    const open = CLASSES.filter((x) => x.k === r.k && !classOpen(d, x.id));
    if (open.length) li(ru, `새 병과: ${open.map((x) => x.name).join(' · ')}`);
    fillSide(r);
    $('rdNote').textContent = '져도 수비대는 줄지 않아요 — 다친 병사는 출격 두 번이면 나아요. 막지 않고 다음 경보가 오면 수비대가 혼자(보상 없이) 막아 봐요.';
  }
  /* 소모품 · 확률의 셈 한 줄 · 자동 · 위임 버튼 */
  function fillSide(r, focusId) {
    const d = D();
    const B = baseB(d);
    pick = consFix(d, r.c, r.k, pick);
    const wrap = $('rdCons');
    wrap.textContent = '';
    const used = Object.values(pick).reduce((a, b) => a + b, 0);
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
      sm.textContent = `${price(one.coin, one.parts)} · ${C.what}`;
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
    const calc = autoCalc(d, r.c, r.k, pick);
    $('rdCalc').textContent = calc.line;
    const cc = consCost(d, calc.cons, B);
    const consPrice = price(cc.coin, cc.parts);
    const directShort = shortfall(d, cc.coin, cc.parts);
    $('rdGo').disabled = sideBusy || !!directShort;
    $('rdGo').querySelector('b').textContent = preparing?'방어 출격 준비 중':claiming?'출격 중…':selectedPrep(r)?'방어전 시작':'직접 막기';
    $('rdBack').disabled = $('rdBarracks').disabled = $('rdFort').disabled = claiming;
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
      : '1회차 엔딩 뒤에 열려요';
    $('rdHireReward').hidden = !hOpen;
    $('rdHireReward').textContent = hOpen ? `코인 ${fmt(hw.coin)} 돌려받음 · 구조·부품 없음` : '';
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
    drawGate('rrGate');
    const info = raidInfo(r.c, r.k);
    const ul = box($('rrBody'), res.won ? '받은 것' : '마을');
    if (res.won) {
      ctx.sfx.coin();
      $('rrTitle').textContent = how === 'hire' ? '쫓아냈어요' : '막았어요!';
      line($('rrLine'), how === 'hire' ? RAID_LINES.hired : RAID_LINES.won);
      li(ul, `${how === 'hire' ? '확실 경비가' : '수비대가 혼자'} ${info.name} 행렬을 막았어요${how === 'auto' ? `(확률 ${Math.round(100 * res.p)}%)` : ''}`);
      li(ul, `코인 +${res.coin.toLocaleString('ko')}${res.parts ? ` · 부품 +${res.parts}` : ''}`);
      if (res.woke) li(ul, `깨운 사람 ${res.woke}명이 주민이 됐어요`);
      if (res.xp && d.guard.units.length) li(ul, `병과 조 경험치 +${res.xp}`);
      for (const id of res.open || []) li(ul, `새 병과: ${CLASS[id].name} — 막사에서 모집해요`);
    } else {
      $('rrTitle').textContent = '못 막았어요';
      const L = res.loss || {};
      line($('rrLine'), L.scar ? RAID_LINES.scar : RAID_LINES.lost);
      li(ul, `수비대가 막지 못했어요(확률 ${Math.round(100 * res.p)}% · R ${res.R.toFixed(2)}) — 보상은 없어요`);
      if (L.sleep) li(ul, `잠든 주민 ${L.sleep}명 — 방어 시설에서 고치면 깨어나요`);
      if (L.woke) li(ul, L.woke === 'bell' ? '종탑이 울려 잠든 주민이 바로 깼어요' : '확성기로 잠든 주민을 바로 깨웠어요');
      if (L.scar) li(ul, `침식 흔적 — 방어 시설 ‘${FAC_NAME[L.scar] || L.scar}’이 멈췄어요`);
      if (L.blocked) li(ul, '공병조가 덩굴을 막았어요');
      if (L.hurt) li(ul, `다친 수비대 ${L.hurt}명이 쉬어요`);
      if (!L.scar && !L.hurt && res.R >= DEF.deep) li(ul, `R ${DEF.deep} 이상이라 덩굴 · 부상은 없어요`);
      li(ul, '비상은 끝났어요 — 막든 지든 행렬은 지나가요');
    }
    $('rrTitle').className = 'raid-title ' + (res.won ? 'won' : 'lost');
    $('rrAgain').hidden = true;
    ctx.open('result', 'scrRaidRes');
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
      if(!latest||latest.c!==r.c||latest.k!==r.k){ctx.toast('이미 정산됐거나 지난 행렬이에요',2400);return;}
      startOwned(latest);
    };
    if(ctx.withWriter)ctx.withWriter(open);else open();
  }
  function startOwned(r) {
    if(sideBusy)return;
    const d = D();
    const ro = raidOpts(d, r.c, r.k, pick);
    if (Object.keys(ro.cons).length) {
      const prepared=selectedPrep(r), starting=!!prepared&&!!ctx.canClaim?.();
      if(prepared&&!starting)return;
      sideBusy=true; preparing=!starting; claiming=starting;
      fillSide(r);
      ctx.renderTitle();
      const admission=starting?ctx.claim(prepared):ctx.prepare(r,{...pick});
      Promise.resolve(admission).then(pc=>{
        sideBusy=preparing=claiming=false;
        const now=due(), same=now?.c===r.c&&now?.k===r.k;
        if(!pc.ok){if(!$('scrRaid').hidden&&same)fillSide(r);ctx.renderTitle();
          if(!pc.storage)ctx.toast(pc.why||'방어 출격을 준비할 수 없어요. 다시 시도해 주세요.',2200);
          return;
        }
        if(starting&&same&&ctx.canClaim()){
          $('rdBack').disabled=$('rdBarracks').disabled=$('rdFort').disabled=false;
          launch(r,raidOpts(D(),r.c,r.k,pc.value?.cons??prepared.pick));
          return;
        }
        if(same&&!$('scrRaid').hidden)fillSide(r);
        ctx.renderTitle();
        if(!starting&&same)ctx.toast('방어전 준비 완료. 시작 버튼을 누르면 소모품 값을 내고 출격해요.',2600);
      }).catch(error=>{
        sideBusy=preparing=claiming=false;
        if(!$('scrRaid').hidden)fillSide(r);ctx.renderTitle();
        console.warn('Defense supply admission',error);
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
    $('gdTitle').closest('.sheet').scrollTop = 0;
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
  /* AR-I-A01: 막사 구매 · 훈련은 M03 명령으로만 — 확정된 뒤에만 성공을 보인다. okText는 확정 뒤 값으로 만든다 */
  async function act(command, okText) {
    const res = await ctx.defense(command);
    const d = D();
    if (!res.ok) { if (!res.storage) ctx.sfx.deny(); if (res.why) ctx.toast(res.why, 2200); return; }
    ctx.sfx.coin();
    const text = typeof okText === 'function' ? okText(res.value?.outcome || {}, d) : okText;
    if (text) ctx.toast(text, 1600);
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
    $('gdCoins').setAttribute('aria-label', `코인 ${fmt(d.coins)}`);
    $('gdParts').textContent = `부품 ${fmt(d.parts | 0)}`;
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
    const squadCard = card(s1, `출전 가능 ${fmt(guardReady(d).n)}명`, `전체 ${fmt(g.n)}명 · 모집 상한 ${fmt(cap)}명${hurt ? ` · 출격 ${g.heal}번 뒤 회복` : ''}`,
      rc ? { label: costText(rc), sub: `+${rc.n}명`, disabled: !can(d, rc) } : { label: '상한', disabled: true },
      () => act({ type: 'recruit' }, RAID_LINES.recruit.text), !rc);
    if (hurt) squadCard.querySelector('.upg-head').append(defenseBadge('hurt', `부상 ${fmt(hurt)}명`));
    // 공용 장비
    const s2 = sec(body, '공용 장비');
    for (const id of ['gun', 'armor']) {
      const c = gearCost(d, id, B);
      card(s2, `${GEAR[id].name} ${g[id]}단계`, c ? `${GEAR[id].what(g[id])} → ${c.t}단계` : `${GEAR[id].what(g[id])} · 최대`,
        c ? { label: costText(c), sub: partsText(c), disabled: !can(d, c) } : { label: '최대', disabled: true }, () => act({ type: 'gear', id }), !c);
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
      const el = card(s3, `${C.name} ${u.grade}등급${u.kit && KIT[u.kit] ? ` · ${KIT[u.kit].name}` : ''}`, eff, btn, () => act({ type: 'promote', uid: u.id }, `${C.name} ${u.grade + 1}등급!`), false, u.hurt > 0 ? 'hurt' : '');
      if (u.hurt > 0) el.querySelector('.upg-head').append(defenseBadge('hurt', '부상'));
      // 훈련(출격 1번마다 조 하나) · 전술 장비(한 칸)
      const tc = trainCost(d, u, B);
      const ex = document.createElement('div');
      ex.className = 'gd-kits';
      ex.style.gridColumn = '1 / -1';
      const tb = document.createElement('button');
      tb.type = 'button';
      const tWhy = trainedToday(d) ? '오늘 훈련함' : u.hurt > 0 ? '쉬는 중' : unitLv(u) >= lvMax ? '레벨 상한' : '';
      tb.textContent = tWhy ? `훈련 — ${tWhy}` : `훈련 ${tc.coin.toLocaleString('ko')}코인 · 경험치 +${tc.xp}`;
      tb.disabled = !!tWhy || d.coins < tc.coin;
      tb.addEventListener('click', () => act({ type: 'train', uid: u.id }, (o) => `${C.name} 훈련 — Lv${o.lv}`));
      ex.appendChild(tb);
      for (const K of KITS) {
        const own = g.kits[K.id] | 0;
        if (u.kit !== K.id && !own) continue;
        const kb = document.createElement('button');
        kb.type = 'button';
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
      const eff = open ? C.what : `레벨 ${5 * C.k} 행렬을 직접 막으면 열려요`;
      const btn = !open ? { label: '잠김', disabled: true } : full ? { label: '칸 없음', disabled: true } : { label: costText(uc), sub: `모집 · ${partsText(uc)}`, disabled: !can(d, uc) };
      card(s3, C.name, eff, btn, () => act({ type: 'hire-unit', id: C.id }, `${C.name} 합류!`), !open);
    }
    if (full && slots < GUARD.slots[GUARD.slots.length - 1]) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.style.fontSize = '12px';
      p.textContent = '마을이 커지면 조 칸이 늘어요.';
      s3.appendChild(p);
    }
    // 전술 장비(설계도가 있으면 만든다 — 창고 → 조에 달기)
    const s5 = sec(body, '전술 장비');
    const kc = kitCost(d, B);
    for (const K of KITS) {
      const has = !!g.bp[K.id];
      const own = g.kits[K.id] | 0;
      card(s5, `${K.name}${own ? ` · 창고 ${own}` : ''}`, has ? K.what : `${K.what} — 설계도가 있어야 만들어요`,
        has ? { label: costText(kc), sub: `만들기 · ${partsText(kc)}`, disabled: !can(d, kc) } : { label: '설계도 없음', disabled: true },
        () => act({ type: 'craft-kit', id: K.id }, `${K.name}을 만들었어요 — 조 카드에서 달아요`), !has);
    }
    // 설계도(전술 장비 여섯 · 방어 시설 여섯 — 시설 2 · 3단계는 방어 시설 건물에서)
    const s4 = sec(body, `설계도 ${bpCount(d)}/${BLUEPRINTS.length}`);
    const row = document.createElement('div');
    row.className = 'gd-bp';
    for (const b of BLUEPRINTS) { const sp = document.createElement('span'); sp.textContent = b.name; if (g.bp[b.id]) sp.className = 'on'; row.appendChild(sp); }
    s4.appendChild(row);
    const p = document.createElement('p');
    p.className = 'muted';
    p.style.fontSize = '12px';
    p.textContent = '행렬을 처음 직접 막으면 그 행렬의 설계도를 얻어요. 전술 장비를 만들고, 방어 시설 2 · 3단계를 짓고, 4 · 5등급 승급에 가진 수가 필요해요.';
    s4.appendChild(p);
  }

  /* ---------- 방어전 결과 ---------- */
  function finish(s, run, res) {
    if (s.raid && s.raid.fix) { ctx.fix(s, res); return; }   // 복구 의뢰 판(fortview.js)
    const d = D();
    drawGate('rrGate');
    const won = s.phase === 'won';
    const r = { c: s.raid.c, k: s.raid.k };
    const info = raidInfo(r.c, r.k);
    const el = $('rrBody');
    const ul = box(el, won ? '받은 것' : '수비대');
    if (won) {
      $('rrTitle').textContent = '막았어요!';
      line($('rrLine'), RAID_LINES.won);
      li(ul, `코인 +${res.coin.toLocaleString('ko')} · 부품 +${res.parts}`);
      if (res.bp) li(ul, `설계도: ${BLUEPRINTS.find((b) => b.id === res.bp).name}`);
      if (res.woke) li(ul, `깨운 사람 ${res.woke}명이 주민이 됐어요`);
      if (res.xp && d.guard.units.length) li(ul, `병과 조 경험치 +${res.xp}`);
      for (const id of res.open) li(ul, `새 병과: ${CLASS[id].name} — 막사에서 모집해요`);
      const recs = Object.keys(res.rec).map((k) => REC[k]);
      if (recs.length) li(ul, `새 기록: ${recs.join(' · ')}`);
      const back = s.raid.front ? 0 : raidBellReturned(s,d);
      li(ul, `남은 병력 ${s.squad.n}명(나갈 때 ${(run && run.start) || s.squad.n}명)${back ? ` · 종탑 소리에 ${back}명이 돌아왔어요` : ''}`);
    } else {
      $('rrTitle').textContent = '밀렸어요';
      line($('rrLine'), d.guard && d.guard.hurt ? RAID_LINES.hurt : RAID_LINES.lost);
      const g = d.guard;
      li(ul, g && g.hurt > 0 ? `수비대는 줄지 않아요 — ${g.hurt}명이 다쳐 출격 ${g.heal}번 쉬어요` : '수비대는 줄지 않아요');
      if (res.unit) { const u = d.guard.units.find((x) => x.id === res.unit); if (u) li(ul, `${CLASS[u.cls].name}도 쉬어요(출격 ${u.hurt}번)`); }
      li(ul, `${info.name} 행렬은 아직 마을 앞에 있어요 — 다시 막을 수 있어요`);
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
        li(list,FAC[f.id].name+' Lv'+f.level+' · '+(items.join(' · ')||'작동 기록 없음')+(f.state==='BROKEN'?' · 파손 (다음 전투 복구)':f.state==='INACTIVE'?' · 침식':''));
      }
    }
    $('rrAgain').hidden = won || !due();
    ctx.open('result', 'scrRaidRes');
  }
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
    sheetScroll = $('rdTitle').closest('.sheet').scrollTop;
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
  $('rrAgain').addEventListener('click', () => { ctx.sfx.click(); restart(); });
  $('rrBarracks').addEventListener('click', () => openBarracks('result'));
  $('rrTown').addEventListener('click', () => { ctx.sfx.click(); ctx.goTitle(); });

  return {
    renderBand, openSheet, openBarracks, finish, restart,
    outboundBlocked: () => preparing||claiming,
    claiming: () => claiming,
    showSheet: () => {
      const r = due();
      if (!r) { ctx.goTitle(); return; }
      if (r.c !== cur?.c || r.k !== cur?.k) { openSheet(); return; }
      cur = r;
      fillSheet(r);
      ctx.open('raid', 'scrRaid');
      $('rdTitle').closest('.sheet').scrollTop = sheetScroll;
      $(returnFocus)?.focus({ preventScroll: true });
    },
    showResult: () => ctx.open('result', 'scrRaidRes'),
    dot: (d) => !!(guardOn(d) && raidDue(d)),
  };
}
