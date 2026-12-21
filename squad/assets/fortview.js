/* 방어 시설 건물 화면(STORY.md 7.4 · 7.8 — PLAN.md 단계 6): 시설 칸(마을 단계 2 · 3 · 4 · 6) · 짓기 · 단계 올리기 · 침식 흔적 · 잠든 주민 · 복구(값 / 복구 의뢰 판).
   셈은 defense.js(DOM 없음), 판은 core.newRaid({ fix: 1 }), 대사는 story.js RAID_LINES. main.js는 건물(openFort) · 판 끝(finish)에서 부른다. */
import { buildRaid, newRaid } from './core.js';
import { WHO, RAID_LINES } from './story.js';
import { RAID_AT, GUARD, BLUEPRINTS, guardOn, guardReady, baseB, raidDue } from './guard.js';
import { DEF, FACS, FAC, facLv, scarred, facSlots, facCount, facCost, facUnlocked, needRepair, repairCost, repairRun, syncDefense } from './defense.js';
import { defenseBadge } from './settlementart.js';
import { FACILITY_UNLOCK, FACILITY_BP } from './facilities.js';
import { facilityRaster } from './pix/townprops.js';
import { rasterCanvas } from './pix/atlas.js';

const $ = (id) => document.getElementById(id);

export function createFortView(ctx) {
  /* ctx: { data(), defense(command) → M03 명령, purchaseFacility(id, lv), sfx, toast(t, ms), open(mode, screenId), goTitle(), start(level, state, meta), compact(n) } */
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
      bt.disabled = purchasing || !!btn.disabled;
      bt.setAttribute('aria-label', `${title} — ${btn.label}${btn.sub ? ' ' + btn.sub : ''}`);
      bt.addEventListener('click', onBuy);
      c.appendChild(bt);
    }
    parent.appendChild(c);
    return c;
  }
  let purchasing=false;
  async function purchase(id,lv,name){
    if(purchasing)return;
    purchasing=true;
    try{
      render();
      const res=await ctx.purchaseFacility(id,lv);
      if(res.ok){ctx.sfx.coin();ctx.toast(name+' '+res.lv+'단계!',1800);}
      else if(!res.storage){ctx.sfx.deny();ctx.toast(res.why||'시설 상태가 바뀌었어요. 다시 확인해 주세요.',2200);}
    }catch(error){ctx.sfx.deny();ctx.toast('저장 상태를 확인한 뒤 다시 시도해 주세요.',2200);console.error('facility purchase',error);}
    finally{purchasing=false;render();}
  }
  /* AR-I-A01: 수리 비용 · 결과는 M03 명령이 확정한 뒤에만 보인다 */
  async function repair(command) {
    if (purchasing) return;
    purchasing = true;
    try {
      render();
      const res = await ctx.defense(command);
      if (res.ok) {
        ctx.sfx.coin();
        ctx.toast(fixedText(res.value?.outcome || {}), 1800);
      } else if (!res.storage) {
        ctx.sfx.deny();
        ctx.toast(res.why || '복구 상태가 바뀌었어요. 다시 확인해 주세요.', 2200);
      }
    } catch (error) {
      console.warn('repair command failed', error);
      ctx.sfx.deny();
      ctx.toast('처리하지 못했어요. 다시 시도해 주세요.', 2200);
    } finally { purchasing = false; render(); }
  }

  function open(from = 'title') {
    const d = D();
    /* 시설 설정이 바뀌었을 때만 M03이 맞춘다(화면은 진행을 직접 고치지 않는다) */
    if (syncDefense(structuredClone(d))) ctx.defense({ type: 'sync-defense' }).then(() => render());
    $('ftBack').dataset.back = from === 'raid' ? 'raid' : 'title';
    $('ftBack').textContent = from === 'raid' ? '브리핑으로' : '마을로';
    ctx.sfx.click();
    render();
    ctx.open('fort', 'scrFort');
    ctx.panels?.(true);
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
    if (!guardOn(d)) { note(body, `레벨 ${RAID_AT[0]}을 클리어하고 첫 밤 행렬이 끝나면 시설을 지을 수 있어요.`); return; }
    const B = baseB(d);
    // 고칠 곳
    if (needRepair(d)) {
      const s0 = sec(body, '고칠 곳');
      s0.dataset.section='repair';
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
      pay.disabled = purchasing || !!short;
      pay.addEventListener('click', () => {
        void repair({ type: 'repair-pay', scar: fort.scar[0] ?? '', sleep: fort.sleep });
      });
      const run = document.createElement('button');
      run.className = 'btn';
      run.textContent = '복구 의뢰 · 무료';
      run.disabled = purchasing;
      run.addEventListener('click', () => { ctx.sfx.click(); runFix(); });
      row.append(pay, run);
      s0.appendChild(row);
      if (short) note(s0, `${short} 부족 · 복구 의뢰는 무료예요.`);
      note(s0, `한 번에 덩굴 하나를 걷고 잠든 주민을 모두 깨워요. 복구 의뢰는 마을 안 20초쯤의 짧은 판이에요.`);
    }
    // 시설
    const slots = facSlots(d);
    const s1 = sec(body, `일반 시설 (${facCount(d)}/${slots}칸)`);
    const dedicated = sec(body, '공격 시설 · 전용 슬롯 2칸');
    s1.dataset.section='base';
    dedicated.dataset.section='attack';
    const alarm = !!raidDue(d);
    if (alarm) { note(s1, '비상 중에는 건설·강화할 수 없어요.').id = 'ftAlarm'; note(dedicated, '비상 중에는 건설·강화할 수 없어요.').id = 'ftAttackAlarm'; }
    for (const F of FACS) {
      const lv = facLv(d, F.id);
      const c = facCost(d, F.id, B);
      const sc = scarred(d, F.id);
      const title = `${F.name}${lv ? ` ${lv}단계` : ''}`;
      let why = '';
      if (!facUnlocked(d,F.id)) why = `레벨 ${FACILITY_UNLOCK[F.id]} 도달 시 해금`;
      else if (sc) why = '침식부터 복구';
      else if (!c) why = '최고 단계';
      else if (c.lv === 1 && !F.dedicated && facCount(d) >= slots) why = '시설 칸이 찼어요';
      else if (!c.bpOk) why = `${FAC[FACILITY_BP[F.id] || F.id].name} 설계도 필요`;
      else {
        const short = missing(d, c);
        if (short) why = `${short} 부족`;
      }
      const btn = { label: c ? (lv ? `${c.lv}단계로` : '짓기') : '최고 단계', sub: c ? cost(c.coin, c.parts) : '', disabled: purchasing || alarm || !!why };
      const effects={barricade:'충돌 손실 흡수 · 파손되면 멈춤',tower:'정찰 표식과 지원 사격',lamp:'범위 내 적 접근 지연',bell:'위기 시 예비 병력 복귀',magazine:'일시 사격 지원',infirmary:'제한된 병력 회복',mg_tower:'근거리 연속 사격',mortar:'지연 범위 포격'};
      const eff = effects[F.id];
      const facility = card(F.dedicated ? dedicated : s1, title, eff, btn, () => purchase(F.id,lv,F.name), false, sc ? 'scar' : '');
      facility.dataset.facility = F.id;
      facility.dataset.level = String(lv);
      const head = facility.querySelector('.upg-head');
      const art = rasterCanvas(facilityRaster(F.id, lv || 1));
      art.style.cssText='width:34px;height:50px;object-fit:contain;image-rendering:pixelated;flex:none;opacity:'+(lv?1:.45);
      art.setAttribute('aria-hidden','true');head.prepend(art);
      if (F.dedicated) {
        head.append(defenseBadge(lv?'fixed':'locked',lv?'전용 1/1':'전용 0/1'));
        const bpId=FACILITY_BP[F.id], bpIndex=BLUEPRINTS.findIndex(b=>b.id===bpId);
        if(bpIndex>=0){
          const bp=BLUEPRINTS[bpIndex];
          note(facility,`2·3단계 강화에 ${bp.name} 설계도가 필요해요.`);
          note(facility,d.guard?.bp?.[bpId]?'필요 설계도 보유 중':`미보유 · ${bpIndex+1}번째 행렬 직접 방어 승리로 획득`);
        }
      }
      if (!lv && !F.dedicated) head.append(defenseBadge('locked','미보유'));
      if (sc) head.append(defenseBadge('scar', '침식'));
      else if (fort.fixed?.[F.id]) head.append(defenseBadge('fixed', '복구됨'));
      else if (F.id === 'tower' && fort.gift && lv === 1) head.append(defenseBadge('fixed', '받은 시설'));
      if (why && (c || sc)) facility.append(defenseBadge(sc ? 'scar' : 'locked', why));
      else if (alarm && c) facility.querySelector('.buy').setAttribute('aria-describedby', F.dedicated ? 'ftAttackAlarm' : 'ftAlarm');
    }
    note(s1, '1단계는 코인만, 2 · 3단계는 코인 + 부품 + 설계도가 필요해요. 전투 중 파손은 다음 방어전에 기본 복구돼요.');
    note(dedicated, '공격 시설은 별도 칸에 일반 시설과 같은 가격으로 지어요. 자동·위임 방어에서는 설계도를 얻지 못해요. 설계도를 놓쳤다면 이후 직접 방어 보상의 새 설계도 획득 기회를 확인하세요.');
    if (slots < GUARD.slots[GUARD.slots.length - 1]) note(s1, '마을이 커지면 시설 칸이 늘어요(고갯마을 3 · 고갯읍 4 · 고갯성 6).');
    ctx.panels?.();
  }
  const fixedText = (r) => (r.fixed ? `${FAC[r.fixed].name}의 덩굴을 걷었어요` : '잠든 주민이 깼어요') + (r.woke ? ` · ${r.woke}명이 깨어났어요` : '');

  /* 복구 의뢰 판 */
  function runFix() {
    if (purchasing) return;
    const d = D();
    if (!needRepair(d)) { open(); return; }
    const r = repairRun(d);
    const opt = { ...guardReady(d), k: r.k, c: r.c, fix: 1, lead: d.deck && d.deck.lead ? { id: d.deck.lead } : null };
    const level = buildRaid(r.k, r.c, { fix: true });
    const st = newRaid(opt);
    ctx.start(level, st, { c: r.c, k: r.k, n: st.squad.n, name: '복구 의뢰', label: `복구 의뢰 · 수비대 ${st.squad.n}명`, fix: true });
  }
  function finish(s,r) {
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
    $('rrScroll').scrollTop=0;
    ctx.open('result', 'scrRaidRes');
  }
  return { open, render, finish, runFix, dot: (d) => guardOn(d) && needRepair(d) };
}
