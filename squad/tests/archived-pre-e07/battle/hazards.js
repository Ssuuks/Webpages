import {runActionSlot,hasBattleSlot,commandAmount} from './turn-context.js';
import {MARK_AHEAD, LANES} from '../../../assets/battle/terrain.js';
import {SQUAD_DEPTH, hitHalf, SOLDIER_HP, touches} from '../../../assets/battle/geometry.js';
import {overlap, clamp} from '../../../assets/kernel/math.js';
import {DT} from '../../../assets/kernel/contracts.js';

// B03 rule execution. Bound once at the composition root; no reverse import into core.
export function createHazards(rules, ports) {
  const {eliteBehavior, FOE_HX, OBSTACLES, PHYS, POOL_HIT, POOL_R, RELICS, SAW2, SAW_HD, SP_EVO, TRAP3, lvNext}=rules;
  const {accrueLoss, countBattleStat, consumePush, markSawContact,acidPool, addSpecial, applyOp, blastFoe, blastReach, bldOf, crateHitOf, crateMen, crateNow, crateSync, dps, emit, fxAdd, fxCan, fxLv, gain, heroDmg, hitBossBonus, hitFoe, inFire, lose, lxAdd, lxAt, meshAdd, mutWard, nMax, physOf, radiusFor, relicOn, segAcc, shutOpen, tierMax, wardBlock,raiseWeaponTier,upgradeBuildGun}=ports;

  function zonesUpdate(s) {
    const q = s.squad;
    for (const o of s.zones) {
      if (o.done) continue;
      if (o.n0 == null) { if (q.z < o.z0) continue; o.n0 = Math.round(q.n); emit(s, { t: 'zoneIn', k: o.k, z: o.z0 }); }
      if (q.z >= o.z1) { o.done = 1; emit(s, { t: 'zone', k: o.k, n0: o.n0, n1: Math.round(q.n), z: o.z1 }); }
    }
  }

  function pickCell(row, x) {
    let idx = 0;
    for (let i = 1; i < row.cells.length; i++) if (x > row.cells[i].x0) idx = i;
    return idx;
  }

  function rowsUpdate(rows, gate) {
    for (const row of rows) {
      if (row.done || gate.z() < row.z) continue;
      row.done = true;
      const x = gate.x(), idx = pickCell(row, x);
      row.chosen = idx;
      const cell = row.cells[idx], before = gate.count(), maximum = gate.maximum();
      const after = applyOp(before, cell.op, cell.v, maximum);
      gate.countGate();
      gate.emit({t:'gate',op:cell.op,v:cell.v,k:cell.k,before,after,good:after>=before,
        x:(cell.x0+cell.x1)/2,z:row.z,row:row.id,alt:row.cells.map(c=>applyOp(before,c.op,c.v,maximum))});
      gate.recordDelta(after-before);
      if (after > before) {
        const increase = after-before;
        gate.gain(increase + gate.bonus(cell.op,increase),x,row.z);
      } else if (after < before) {
        gate.lose(after<=0 ? before : before-after);
      }
      if (cell.op==='unit' && gate.count()>0) gate.addSpecial(cell.k,x,row.z);
    }
  }

  function marksUpdate(s) {
    const q = s.squad;
    for (const m of s.marks) {
      if (m.done || q.z < m.z - MARK_AHEAD) continue;
      m.done = true;
      if (m.t === 'obstacle') obstacleSeen(s, m);
      else if (m.t === 'learn') emit(s, { t: 'learn', id: m.id, z: m.z, x: 0 });   // 72절: 2회차 레벨이 가르치는 것(45m 앞 — 화면이 처음 한 번 안내)
      else emit(s, m.pat ? { t: m.t, z: m.z, x: 0, pat: m.pat } : { t: m.t, z: m.z, x: 0 });   // 함정 길(46.4)은 패턴도
    }
  }

  function obstacleSeen(s, m) {
    const e = s.endless;
    if (!e || !e.obsSeen || e.obsSeen.includes(m.kind)) return;
    e.obsSeen.push(m.kind);
    emit(s, { t: 'obstacle', kind: m.kind, z: m.z, x: 0 });
  }

  function propsUpdate(s, R) {
    const q = s.squad;
    for (const p of s.props) {
      if (!p.alive || p.passed) continue;
      if (q.z + SQUAD_DEPTH * R < p.z) continue;
      // 맞는 몸(±hitHalf)이 벽·상자에 걸친 몫. 화면에서 스치기만 했으면(CONTACT_GRACE 안) 비켜 간 것
      const H = hitHalf(R);
      const ov = overlap(q.x - H, q.x + H, p.x0, p.x1) / (2 * H);
      // 비켜 간 벽·상자는 그대로 남아 뒤로 지나간다(그리기만 한다)
      if (ov <= 0) { p.passed = true; continue; }
      if (p.shut && shutOpen(s, p)) { p.passed = true; emit(s, { t: 'shutPass', x: q.x, z: p.z }); continue; }   // 83절 열린 셔터
      p.alive = false;
      const x = (p.x0 + p.x1) / 2;
      if (p.kind === 'drum') {   // 폭발 드럼통: 닿아도 터진다. 개편 판(60절)은 벽처럼 남은 체력 10마다 1명(걸친 몫만) — 앞 단계 판은 안 다친다(지문 그대로)
        if (physOf(s)) {
          const k = Math.max(1, Math.min(Math.ceil((p.hp / SOLDIER_HP) * Math.min(1, ov * 2)), Math.ceil(q.n * ov)));
          emit(s, { t: 'drumHit', x, z: p.z, n: k });
          lose(s, k, 'drum', x, p.z);
        }
        drumBlast(s, p, 'touch');
        continue;
      }
      if (p.kind === 'crate' || p.kind === 'cage') {
        // 부딪힌 병사만 잃는다: 걸친 폭의 병사(n × ov)보다 많이는 아니다(SIM 8)
        const k = Math.min(Math.ceil(((p.hp * crateHitOf(s.params)) / SOLDIER_HP) * Math.min(1, ov * 2)), Math.ceil(q.n * ov));
        if (p.kind === 'crate') emit(s, { t: 'crateMiss', x, z: p.z, n: k, key: !!p.key });
        else emit(s, { t: 'cageMiss', k: p.reward.k, x, z: p.z, n: k });
        if (k > 0) lose(s, k, 'crate', x, p.z);
        continue;
      }
      // 벽·장갑문: 남은 체력 10마다 1명(걸친 몫만)
      const k = Math.min(Math.ceil((p.hp / SOLDIER_HP) * Math.min(1, ov * 2)), Math.ceil(q.n * ov));
      emit(s, p.kind === 'door' ? { t: 'wallCrash', x, z: p.z, n: k, kind: 'door' } : { t: 'wallCrash', x, z: p.z, n: k });
      lose(s, Math.max(1, k), 'wall');
    }
  }

  // hazard.hit: squad loss from a hazard before it is applied. spare(n) withholds up to the
  // pending integer loss; it cannot add loss or touch other state. Returns the loss to apply.
  function hazardHit(s, kind, phase, h, count) {
    if (!hasBattleSlot(s,'hazard.hit')) return count;
    let spared = 0;
    runActionSlot(s,'hazard.hit',{kind,phase,id:h.id,count,x:h.x,z:h.z,units:s.squad.n},{
      spare:n=>{ const take=Math.min(commandAmount(n,'hazard spare',true),count-spared); spared+=take; return take; },
    });
    return count - spared;
  }

  function sawsUpdate(s, R) {
    const q = s.squad;
    const B = physOf(s);
    for (const w of s.saws) {
      w.x += w.dir * w.spd * DT;
      if (w.x > w.xb) { w.x = w.xb; w.dir = -1; }
      if (w.x < w.xa) { w.x = w.xa; w.dir = 1; }
      if (B && PHYS.saw) for (const f of s.foes) {   // 톱날은 좀비도 벤다
        if (!f.alive || f.kind === 'spit' || Math.abs(f.z - w.z) > 2) continue;
        if (!touches(w.x - f.x, w.z - f.z, f.r * FOE_HX, f.r, w.w / 2, SAW_HD)) continue;
        let d = f.max * PHYS.sawRate * DT;
        if (markSawContact(f,w.id)) { d += f.max * PHYS.sawBite; emit(s, { t: 'sawFoe', x: f.x, z: f.z }); meshAdd(s, 'saw', f.x, f.z); }
        hitFoe(s, f, relicOn(s, 'resonator') ? d * RELICS.resonator.v : d, 'saw');
      }
      if (touches(w.x - q.x, w.z - q.z, hitHalf(R), SQUAD_DEPTH * R, w.w / 2, SAW_HD)) {
        if (wardBlock(s, 'saw', w.id, w.x, w.z)) continue;   // 방패막(유물): 구간마다 처음 닿은 톱날 하나
        if (B && !w.bit && q.n > 0) {   // 49절: 처음 닿는 순간 한 입 — 스치기만 해도, 가속돼 빨리 지나가도 이만큼은 잃는다
          w.bit = 1;
          const k = hazardHit(s, 'saw', 'bite', w, Math.max(1, Math.round(q.n * SAW2.bite)));
          emit(s, { t: 'sawBite', n: k, x: w.x, z: w.z });
          lose(s, k, 'saw', w.x, w.z);
        }
        const k = accrueLoss(s, (B ? SAW2.flat + SAW2.rate * q.n : 4 + 0.35 * q.n) * DT);
        if (k) lose(s, hazardHit(s, 'saw', 'contact', w, k), 'saw', w.x, w.z);
      }
    }
  }

  function poolsUpdate(s, R) {
    const q = s.squad;
    const H = hitHalf(R);
    let gone = false;
    for (const p of s.pools) {
      if (p.t > 0) { p.t -= DT; if (p.t <= 0) emit(s, { t: 'poolOn', x: p.x, z: p.z }); }
      else p.life -= DT;
      if (p.life <= 0 || p.z < q.z - 6) { gone = true; continue; }
      if (p.hit || s.phase === 'lost') continue;
      if (!touches(p.x - q.x, p.z - q.z, H, SQUAD_DEPTH * R, POOL_R, POOL_R)) continue;
      p.hit = 1;
      if (p.t > 0) continue;   // 예고 중에 밟았다(코앞에서 잡았다) — 해 없이 지나간다. 지나는 동안 발밑에서 해로워지지 않는다
      const ov = overlap(q.x - H, q.x + H, p.x - POOL_R, p.x + POOL_R) / (2 * H);
      emit(s, { t: 'poolHit', x: p.x, z: p.z });
      lose(s, Math.max(1, Math.ceil(POOL_HIT * ov * q.n * (mutWard(s) ? SP_EVO.medic.pool : 1))), 'pool', p.x, p.z);   // 58절: 방역이면 오염 웅덩이 몫 ×pool
    }
    if (gone) { s.pools = s.pools.filter((p) => p.life > 0 && p.z >= q.z - 6); if (!s.pools.length) delete s.pools; }
  }

  function cellShot(s, row, c, dmg, x) {
    if (dmg > 0) lxAdd(lxAt(s).hit, 'gate', dmg);   // 플레이 기록 v3: 게이트에 쏜 피해
    c.acc += dmg;
    c.hitT = s.t;
    const was = c.v;
    let ticks = 0;
    // 병력이 아주 큰 무한모드 판: 한 발이 수천 칸을 올리면 한꺼번에 센다(하나씩 세면 판이 멎는다). 보통 판은 아래 걸음 그대로
    if (c.acc >= c.step * 4096 && c.v < c.cap) { const k = Math.min(Math.floor(c.acc / c.step) - 1, c.cap - c.v); c.acc -= k * c.step; c.v += k; ticks += k; }
    while (c.acc >= c.step && c.v < c.cap) { c.acc -= c.step; c.v++; ticks++; }
    if (c.v >= c.cap) c.acc = 0;
    if (ticks) {
      emit(s, { t: 'tick', row: row.id, v: c.v, x, z: row.z });
      // 역전(SIM 9): 빨간 칸이 0을 넘어 파랑이 됐다(화면 '역전!' — 상태는 바꾸지 않는다)
      if (was <= 0 && c.v > 0 && c.v0 < 0) { countBattleStat(s,'flips'); emit(s, { t: 'flip', row: row.id, v: c.v, cap: c.cap, x: (c.x0 + c.x1) / 2, x0: c.x0, x1: c.x1, z: row.z }); }
      if (c.v >= c.cap && c.v0 < 0 && c.cap > 0) emit(s, { t: 'capped', row: row.id, v: c.v, x: (c.x0 + c.x1) / 2, z: row.z });
    }
  }

  function raiseCell(s, row, c, dmg, x) {
    c.acc += dmg;
    c.hitT = s.t;
    const was = c.v;
    let ticks = 0;
    if (c.acc >= c.step * 4096 && c.v < c.cap) { const k = Math.min(Math.floor(c.acc / c.step) - 1, c.cap - c.v); c.acc -= k * c.step; c.v += k; ticks += k; }
    while (c.acc >= c.step && c.v < c.cap) { c.acc -= c.step; c.v++; ticks++; }
    if (c.v >= c.cap) c.acc = 0;
    if (ticks) {
      emit(s, { t: 'tick', row: row.id, v: c.v, x, z: row.z });
      if (was <= 0 && c.v > 0 && c.v0 < 0) { countBattleStat(s,'flips'); emit(s, { t: 'flip', row: row.id, v: c.v, cap: c.cap, x: (c.x0 + c.x1) / 2, x0: c.x0, x1: c.x1, z: row.z }); }
    }
  }

  function hitProp(s, p, dmg) {
    if (dmg > 0 && p.hp > 0) lxAdd(lxAt(s).hit, p.kind || 'prop', Math.min(dmg, p.hp));   // 플레이 기록 v3: 벽 · 문 · 상자 · 드럼통에 쓴 피해
    p.hp -= dmg;
    p.hitT = s.t;
    if (p.hp > 0) return;
    p.alive = false;
    if (p.kind === 'wall') emit(s, { t: 'wallBreak', x: (p.x0 + p.x1) / 2, z: p.z });
    else if (p.kind === 'door') emit(s, { t: 'wallBreak', x: (p.x0 + p.x1) / 2, z: p.z, kind: 'door' });
    else if (p.kind === 'drum') drumBlast(s, p, 'shot');
    else openCrate(s, p);
    if ((p.kind === 'wall' || p.kind === 'door') && bldOf(s) && s.endless.fx && s.endless.fx.acid) acidPool(s, (p.x0 + p.x1) / 2, p.z);   // 산성 웅덩이(부식 Lv10)
    if ((p.kind === 'wall' || p.kind === 'door') && (relicOn(s, 'charge') || relicOn(s, 'powder')) && bldOf(s)) {   // 폭약 배낭(24절) · 화약 전문가(77절): 무너진 벽이 터져 둘레 좀비에게 벽 최대 체력의 v
      const C = RELICS.charge, x = (p.x0 + p.x1) / 2, r2 = C.r * C.r;
      const ev = { t: 'blast', x, z: p.z, r: C.r, by: 'charge', n: 0, lost: 0 };
      emit(s, ev);
      for (const f of s.foes) { if (!f.alive) continue; const dx = Math.max(0, Math.abs(f.x - x) - (p.x1 - p.x0) / 2), dz = f.z - p.z; if (dx * dx + dz * dz > r2) continue; ev.n++; blastFoe(s, f, x, p.z, C.r, (p.max || 0) * C.v, 'drum'); }
      blastWorld(s, x, p.z, C.r, (p.max || 0) * C.v, 'charge', p);
    }
  }

  function drumBlast(s, p, by) {
    const q = s.squad;
    const O = OBSTACLES.drum;
    p.alive = false;
    const Or = O.r * (bldOf(s) && relicOn(s, 'powder') ? RELICS.powder.r : 1);   // 77절 화약 전문가: 반경 ×1.3
    const x = (p.x0 + p.x1) / 2, r2 = Or * Or;
    const dmg = O.dmg * dps(q.n, q.tier, s.fireLv) * heroDmg(s);
    const e = { t: 'blast', x, z: p.z, r: Or, by, n: 0, lost: 0 };
    emit(s, e);
    for (const f of s.foes) {
      if (!f.alive) continue;
      const dx = f.x - x, dz = f.z - p.z;
      if (dx * dx + dz * dz > r2) continue;
      e.n++;
      if (physOf(s) && PHYS.blast) blastFoe(s, f, x, p.z, Or, dmg, 'drum'); else hitFoe(s, f, dmg, 'drum');
    }
    if (physOf(s) && PHYS.blast) {
      blastWorld(s, x, p.z, Or, dmg, 'drum', p);
      const R = radiusFor(s);
      if (by !== 'touch' && PHYS.near > 0 && (s.phase === 'run' || s.phase === 'arena') && Math.abs(x - q.x) < O.r + hitHalf(R) && Math.abs(p.z - q.z) < O.r + SQUAD_DEPTH * R) { const k = Math.max(1, Math.round(q.n * PHYS.near)); e.near = k; lose(s, k, 'drum', x, p.z); }
      return;
    }
    for (const o of s.props) {
      if (!o.alive || o.passed || !blastReach(p, o)) continue;
      if (o.kind === 'crate' || o.kind === 'cage') {
        o.alive = false;
        e.lost++;
        emit(s, { t: 'crateLost', kind: o.kind, reward: { ...o.reward }, x: (o.x0 + o.x1) / 2, z: o.z });
      } else if (o.kind === 'drum') drumBlast(s, o, 'chain');
    }
  }

  function blastWorld(s, x, z, r, d, src, exceptProp) {
    if (!PHYS.blast || !physOf(s)) return;
    for (const p of s.props) {
      if (!p.alive || p.passed || p === exceptProp) continue;
      const dx = Math.max(0, p.x0 - x, x - p.x1), dz = p.z - z;
      if (dx * dx + dz * dz > r * r) continue;
      if (p.kind === 'drum') meshAdd(s, 'chain', (p.x0 + p.x1) / 2, p.z);
      const k = p.kind === 'wall' ? PHYS.wall : p.kind === 'door' ? PHYS.wall * OBSTACLES.door.burst : 1;
      hitProp(s, p, d * k);
    }
    if (s.mines) for (const m of s.mines) if (m.alive && Math.hypot(m.x - x, m.z - z) < r) mineBoom(s, m);   // 81절: 폭발이 지뢰를 터뜨린다(연쇄)
    const b = s.boss;
    if (src !== 'rocketB' && b && b.hp > 0 && Math.abs(b.z - 1 - z) < r + 1 && Math.abs(b.x - x) < r + b.r) hitBossBonus(s, d, 'boom', src);
  }

  function crateGive(s, p, r, x) {
    const q = s.squad;
    if (r.type === 'unit') { emit(s, { t: 'cageOpen', k: r.k, x, z: p.z }); addSpecial(s, r.k, 'cage', x, p.z, r.mul); return; }
    if (r.type === 'gun') { const tier=raiseWeaponTier(s,tierMax(s)); emit(s, { t: 'crate', type: 'gun', tier, x, z: p.z }); return; }
    if (r.type === 'fx') {
      if (fxCan(s, r.a)) { fxAdd(s, r.a, 'crate', x, p.z); emit(s, { t: 'crate', type: 'fx', a: r.a, lv: fxLv(s, r.a), x, z: p.z }); return; }
      return crateGive(s, p, crateNow(s, { ...p, reward: { type: 'gun' } }), x);
    }
    if (r.type === 'gunlv') { const {g,lv}=upgradeBuildGun(s); emit(s, { t: 'crate', type: 'gunlv', g, lv, x, z: p.z }); return; }
    if (r.type === 'lucky') {
      const coin = relicOn(s, 'lucky');
      if (s.stats.luck) s.stats.luck[clamp(r.size | 0, 0, 3)]++;
      if (p.treasure) countBattleStat(s,'treasure');
      if (p.lg) for (const o of s.props) if (o !== p && o.lg === p.lg && o.alive) { o.alive = false; emit(s, { t: 'luckSeal', x: (o.x0 + o.x1) / 2, z: o.z }); }
      if (coin && (r.size | 0) >= 3) gain(s, Math.max(1, Math.round(q.n * RELICS.lucky.big)), x, p.z, 'crate');
      const sz = clamp((r.size | 0) + (coin ? 1 : 0), 0, 3);
      if (sz === 0) { lose(s, Math.max(1, Math.round(q.n * LANES.trap)), 'crate', x, p.z, 'trap'); emit(s, { t: 'crate', type: 'lucky', size: 0, tier: q.tier, x, z: p.z }); return; }
      if (sz === 1) { countBattleStat(s,'coins',10+3*((s.endless&&s.endless.seg)||1)); gain(s, Math.max(1, Math.round(q.n * 0.1)), x, p.z, 'crate'); }
      else if (sz === 2) gain(s, Math.max(1, Math.round(q.n * 0.3)), x, p.z, 'crate');
      else {
        const up = crateNow(s, { ...p, reward: { type: 'gun' } });   // ★(상한이면 탄 효과 → 총 Lv → 코인) — 알림은 아래 행운 한 줄로
        if (up.type === 'gun') raiseWeaponTier(s,tierMax(s));
        else if (up.type === 'fx') fxAdd(s, up.a, 'crate', x, p.z);
        else if (up.type === 'gunlv') { upgradeBuildGun(s); }
        else countBattleStat(s,'coins',up.v);
        gain(s, Math.max(1, Math.round(q.n * (p.lg ? LANES.big : 0.4))), x, p.z, 'crate');
      }
      emit(s, { t: 'crate', type: 'lucky', size: sz, tier: q.tier, big: p.lg ? LANES.big : 0.4, x, z: p.z });
      return;
    }
    if (r.type === 'men') { gain(s, r.v, x, p.z, 'crate'); emit(s, { t: 'crate', type: 'men', v: r.v, x, z: p.z }); return; }
    countBattleStat(s,'coins',r.v|0);
    emit(s, { t: 'crate', type: 'coin', v: r.v | 0, x, z: p.z });
  }

  function openCrate(s, p) {
    const q = s.squad;
    if (bldOf(s) && p.reward && (p.reward.type === 'gun' || p.reward.type === 'fx' || p.reward.type === 'gunlv' || p.reward.cr)) p.reward = crateNow(s, p);   // 69.2: 여는 순간의 상태로
    const r = p.reward;
    countBattleStat(s,'crates');
    const x = (p.x0 + p.x1) / 2;
    if (bldOf(s)) { crateGive(s, p, r, x); crateSync(s); return; }
    if (r.type === 'unit') {
      emit(s, { t: 'cageOpen', k: r.k, x, z: p.z });
      addSpecial(s, r.k, 'cage', x, p.z, r.mul);
      return;
    }
    if (r.type === 'fx') {
      // 탄종 상자(2단계): 얻을 수 없으면(슬롯이 차고 그 효과가 없음·Lv3) 무기 상자처럼 병사로
      if (fxCan(s, r.a)) { fxAdd(s, r.a, 'crate', x, p.z); emit(s, { t: 'crate', type: 'fx', a: r.a, lv: fxLv(s, r.a), x, z: p.z }); }
      else { gain(s, crateMen(q.n, r), x, p.z, 'crate'); emit(s, { t: 'crate', type: 'men', x, z: p.z }); }
      return;
    }
    if (r.type === 'lucky') {   // 행운 길(22절): 꽝 — 독가스 병력 −LUCK.trap(39.6), 소 — 코인 + 병력 10%, 중 — 병력 30%, 대 — ★ +1(상한이면 병력 30%) + 병력 LUCK.big
      const coin = relicOn(s, 'lucky') && bldOf(s);   // 행운의 동전(24절): 한 단계 위로, 대는 병력 +big 더
      if (s.stats.luck) s.stats.luck[clamp(r.size | 0, 0, 3)]++;
      if (p.treasure) countBattleStat(s,'treasure');
      if (p.lg) for (const o of s.props) if (o !== p && o.lg === p.lg && o.alive) { o.alive = false; emit(s, { t: 'luckSeal', x: (o.x0 + o.x1) / 2, z: o.z }); }   // 39.4: 행운 길은 셋 중 하나 — 하나가 열리면 나머지는 잠긴다
      if (coin && (r.size | 0) >= 3) gain(s, Math.max(1, Math.round(q.n * RELICS.lucky.big)), x, p.z, 'crate');
      const sz = clamp((r.size | 0) + (coin ? 1 : 0), 0, 3);
      if (sz === 0) { lose(s, Math.max(1, Math.round(q.n * LANES.trap)), 'crate', x, p.z, 'trap'); emit(s, { t: 'crate', type: 'lucky', size: 0, tier: q.tier, x, z: p.z }); return; }
      if (sz === 1) { countBattleStat(s,'coins',10+3*((s.endless&&s.endless.seg)||1)); gain(s, Math.max(1, Math.round(q.n * 0.1)), x, p.z, 'crate'); }
      else if (sz === 2) gain(s, Math.max(1, Math.round(q.n * 0.3)), x, p.z, 'crate');
      else { if (q.tier < tierMax(s)) raiseWeaponTier(s,Infinity); else gain(s, Math.max(1, Math.round(q.n * 0.3)), x, p.z, 'crate'); gain(s, Math.max(1, Math.round(q.n * (p.lg ? LANES.big : 0.4))), x, p.z, 'crate'); }
      emit(s, { t: 'crate', type: 'lucky', size: sz, tier: q.tier, big: p.lg ? LANES.big : 0.4, x, z: p.z });
      return;
    }
    if (r.type === 'gun' || r.type === 'gunx') {   // 48절: 다른 총 상자(gunx)는 없앴다 — 남은 것은 보통 무기 상자
      if (q.tier < tierMax(s)) { raiseWeaponTier(s,Infinity); emit(s, { t: 'crate', type: 'gun', tier: q.tier, x, z: p.z }); }
      else { gain(s, crateMen(q.n, r), x, p.z, 'crate'); emit(s, { t: 'crate', type: 'men', x, z: p.z }); }
    } else if (r.type === 'men') {
      gain(s, r.v, x, p.z, 'crate');
      emit(s, { t: 'crate', type: 'men', v: r.v, x, z: p.z });
    } else {
      countBattleStat(s,'coins',r.v);
      emit(s, { t: 'crate', type: 'coin', v: r.v, x, z: p.z });
    }
  }

  function roadFire(s, zn) {
    const q = s.squad, F = TRAP3.fire, R = radiusFor(s);
    if (zn.z + zn.len / 2 < q.z - 12) { zn.t = 0; return; }
    if (zn.arm > s.t) return;   // 83절 보스 불 뿌리기: 예고(warn초) 동안은 안 탄다
    for (const f of s.foes) if (f.alive && !(f.elite && eliteBehavior(f.elite) === 'fire') && inFire(zn, f.x, f.z)) hitFoe(s, f, f.max * F.foe * DT, 'fire');   // 81절: 불 좀비는 불에 안 탄다
    const on = Math.abs(q.x - zn.x) < zn.w / 2 + hitHalf(R) * 0.6 && Math.abs(q.z - zn.z) < zn.len / 2 + SQUAD_DEPTH * R * 0.5 && (s.phase === 'run' || s.phase === 'arena');
    if (!on || q.n <= 0) return;
    if (wardBlock(s, 'road', zn.id ?? 0, q.x, q.z)) return;   // 84절 방패막: 구간마다 처음 닿은 길의 불 한 곳(닿아 있는 동안 통째로)
    let k = q.n * F.rate * DT;
    if (!zn.bit) { zn.bit = 1; k += q.n * F.hit; emit(s, { t: 'fireHit', x: q.x, z: q.z }); }
    q.fireFrac = (q.fireFrac || 0) + k;
    const n = Math.floor(q.fireFrac);
    if (n > 0) { q.fireFrac -= n; lose(s, n, 'fire', q.x, q.z); }
  }

  function rocksUpdate(s) {
    const q = s.squad, K = TRAP3.rock, R = radiusFor(s), v = Math.max(1, q.vz || s.speed || 10);
    for (const o of s.rocks) {
      if (o.st === 0 && o.z - q.z <= v * K.warn + 0.5 && o.z > q.z - 2) { o.st = 1; o.t = s.t + K.warn; emit(s, { t: 'rockWarn', x: o.x, z: o.z, T: K.warn }); }
      else if (o.st === 1 && s.t >= o.t) {
        o.st = 2;
        emit(s, { t: 'rockFall', x: o.x, z: o.z, r: K.r });
        for (const f of s.foes) if (f.alive && Math.hypot(f.x - o.x, f.z - o.z) < K.r + f.r) hitFoe(s, f, f.kind === 'brute' ? f.max * K.brute : f.hp + 1, 'rock');
        for (const p of s.props) if (p.kind === 'drum' && p.alive && !p.passed && Math.abs((p.x0 + p.x1) / 2 - o.x) < K.r + 0.45 && Math.abs(p.z - o.z) < K.r + 0.45) hitProp(s, p, p.hp + 1);
        if ((s.phase === 'run' || s.phase === 'arena') && Math.abs(q.x - o.x) < K.r + hitHalf(R) && Math.abs(q.z - o.z) < K.r + SQUAD_DEPTH * R && q.n > 0 && !wardBlock(s, 'rock', o.id ?? 0, o.x, o.z)) lose(s, Math.max(1, Math.round(q.n * K.hit)), 'rock', o.x, o.z);   // 84절 방패막: 구간마다 낙석 한 번
      }
    }
  }

  function mineBoom(s, m) {
    if (!m.alive) return;
    m.alive = false;
    const K = TRAP3.mine, q = s.squad, d = OBSTACLES.drum.dmg * dps(Math.max(1, q.n), q.tier, s.fireLv) * 0.5;
    emit(s, { t: 'blast', x: m.x, z: m.z, r: K.r, by: 'mine', n: 0, lost: 0 });
    for (const f of s.foes) if (f.alive && Math.hypot(f.x - m.x, f.z - m.z) < K.r) blastFoe(s, f, m.x, m.z, K.r, d, 'drum');
    blastWorld(s, m.x, m.z, K.r, d, 'mine');
  }

  function minesUpdate(s) {
    const q = s.squad, K = TRAP3.mine, R = radiusFor(s), H = hitHalf(R);
    let hit = false;
    for (const m of s.mines) {
      if (!m.alive) continue;
      if (m.z < q.z - 8) { m.alive = false; continue; }
      if ((s.phase === 'run' || s.phase === 'arena') && Math.abs(m.x - q.x) < H && Math.abs(m.z - q.z) < SQUAD_DEPTH * R * 0.5) { hit = true; mineBoom(s, m); continue; }
      for (const f of s.foes) if (f.alive && Math.abs(f.x - m.x) < f.r + 0.3 && Math.abs(f.z - m.z) < f.r + 0.3) { mineBoom(s, m); break; }
    }
    if (hit && q.n > 0 && !(s.mineAt > s.t) && !wardBlock(s, 'mine', Math.round(q.z), q.x, q.z)) { s.mineAt = s.t + 1; lose(s, Math.max(1, Math.round(q.n * K.hit)), 'mine', q.x, q.z); }
    s.mines = s.mines.filter((m) => m.alive);
    if (!s.mines.length) delete s.mines;
  }

  function rollingDrums(s) {
    if (!physOf(s)) return;
    const z=s.squad.z;
    for (const p of s.props) if (p.roll && p.alive && !p.passed && p.z-z<TRAP3.roll.near && p.z>z-4) p.z-=p.roll*DT;
  }

  function pushedDrums(s) {
    if (!physOf(s) || !PHYS.blast) return;
    for (const f of s.foes) {
      if (!f.alive || !(f.pushT > s.t)) continue;
      for (const p of s.props) if (p.kind === 'drum' && p.alive && !p.passed && Math.abs(p.z - f.z) < 0.6 + f.r && f.x + f.r > p.x0 && f.x - f.r < p.x1) { consumePush(f); meshAdd(s, 'push', f.x, f.z); hitProp(s, p, p.hp + 1); break; }
    }
  }

  function pullGate(s) {
    const q = s.squad;
    let row = null;
    for (const r of s.rows) if (!r.done && r.z > q.z + 1 && (!row || r.z < row.z)) row = r;
    if (!row) return;
    for (const c of row.cells) {
      if (c.op !== 'add' || c.v >= c.cap) continue;
      const was = c.v, x = (c.x0 + c.x1) / 2;
      c.v = c.cap; c.acc = 0; c.hitT = s.t;
      emit(s, { t: 'tick', row: row.id, v: c.v, x, z: row.z });
      if (was <= 0 && c.v > 0 && c.v0 < 0) { countBattleStat(s,'flips'); emit(s, { t: 'flip', row: row.id, v: c.v, cap: c.cap, x, x0: c.x0, x1: c.x1, z: row.z }); }
      if (c.v0 < 0 && c.cap > 0) emit(s, { t: 'capped', row: row.id, v: c.v, x, z: row.z });
    }
    emit(s, { t: 'paper', row: row.id, x: q.x, z: row.z });
  }

  function spawnProp(s,prop) {
    s.props.push(prop);
  }

  function fogTick(q, rate, lose) {
    q.fogAcc=(q.fogAcc||0)+rate*q.n*DT;
    if(q.fogAcc>=1){const n=Math.floor(q.fogAcc);q.fogAcc-=n;lose(n);}
  }

  function acidProp(prop, stacks, until) {
    prop.acid=stacks;
    if(until!==undefined)prop.acT=until;
  }

  function spawnPool(s,pool) {
    (s.pools||(s.pools=[])).push(pool);
  }

  // B03 owns fuse timing; the caller chooses the original collision position.
  function igniteDrum(prop,until) { prop.fuse=until; }
  // B03 owns gate cells; B04 thieves request the drain and read back the value.
  function drainCell(cell,k) { cell.v-=k; return cell.v; }
  return Object.freeze({drainCell,igniteDrum,spawnPool,fogTick,acidProp,pullGate,spawnProp,zonesUpdate, pickCell, rowsUpdate, marksUpdate, obstacleSeen, propsUpdate, sawsUpdate, poolsUpdate, cellShot, raiseCell, hitProp, drumBlast, blastWorld, crateGive, openCrate, roadFire, rocksUpdate, mineBoom, minesUpdate, pushedDrums, rollingDrums});
}
