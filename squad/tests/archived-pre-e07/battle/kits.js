import {allocateBattleId} from './state.js';
import {rand} from '../../../assets/kernel/rng.js';
import {DT} from '../../../assets/kernel/contracts.js';
import {runActionSlot,hasBattleSlot,commandAmount,turnContext} from './turn-context.js';
import {SQUAD_DEPTH, ROAD, EDGE} from '../../../assets/battle/geometry.js';
import {clamp, overlap} from '../../../assets/kernel/math.js';

// B05 rule execution. Bound once at the composition root; no reverse import into core.
export function createKits(rules, ports) {
  const {eliteBehavior, specialBehavior, BUILD, COMBOS, ENH, HEROES, HORN, legacyKit, kitBehaviorOf, kitKeyOf, LAB, OBSTACLES, PETS, PET_CHEER_DUR, PHYS, RELICS, RES, ROAD_CAUSE, SNIPE_W, SP, SP_EVO, SP_EVO2, SP_MAX, STAR_TRAIT, TRAP3, UNITS, awk, comboV, fx2Val, heroEff, legK, lvNext, petP, synergyOf, unitVal}=rules;
  const {counterPush, markTarget, clearAcid, clearDownedSpecial, takeRecentLoss, takeWholeLoss, countBattleStat, disruptByHorn,stunBoss,pullGate,spawnProp,igniteDrum,thawTarget,acidPer, blastFoe, bldOf, bossInFire, comboEmit, comboK, comboOn, combosBy, dps, elites81, emit, enhN, enhV, fxBoom, fxHit2, fxOf, gain, hasSp, heroUpOf, heroV, hitBossBonus, hitFoe, hitProp, inFire, labOn, legK2, legKs, legOn, meshAdd, minesUpdate, nice, physOf, pickCell, pushedDrums, rollingDrums, radiusFor, relicOn, resN, roadFire, rocksUpdate, spEscort, spLvMax, spMax, windsUpdate}=ports;

  const supportEffect=p=>p.projectedSupport?.effect ?? PETS[p.id]?.fx;
  const supportParams=p=>p.projectedSupport?.params ?? PETS[p.id];
  function petBy(s, fx) {
    const p = s.pet;
    if (!p) return null;
    if (supportEffect(p) === fx) return p;
    if (s.pets) for (const o of s.pets) if (supportEffect(o) === fx) return o;
    return null;
  }

  function petPr(s, p) { const v = p.projectedChance ?? petP(p.id, p.lv), n = resN(s, p.id); return n ? Math.min(1, v * (1 + RES.sup * n)) : v; }

  function petOver(s, p) { const n = p ? resN(s, p.id) : 0; return n ? Math.max(1, (p.projectedChance ?? petP(p.id, p.lv)) * (1 + RES.sup * n)) : 1; }

  function petEnd(s) {
    const p = petBy(s, 'coin');
    if (!p || p.avg || p.done) return;
    p.done = 1;
    if (rand(p) < petPr(s, p)) { p.double = 1; p.procs++; emit(s, { t: 'pet', fx: 'coin', x: s.squad.x, z: s.squad.z }); }
  }

  function spLv(q, k) { for (const m of q.sp) if (m.k === k) return m.lv || 1; return 0; }
  // Level of the first special whose Catalog behavior is kind (R07); 0 when none.
  function spLvBy(q, kind) { for (const m of q.sp) if (specialBehavior(m.k) === kind) return m.lv || 1; return 0; }

  function spDrop(s, cause) {
    const q = s.squad;
    const m = q.sp.pop();
    if (!m) return;
    // 개편 판: 쓰러진 특수병은 보스를 잡으면 레벨의 일부로 돌아온다(spBack)
    const B = s.endless && s.endless.bld;
    if (B && !B.down.some((d) => d.k === m.k)) B.down.push({ k: m.k, lv: m.lv || 1 });
    countBattleStat(s,'spLost');
    emit(s, { t: 'spLose', k: m.k, cause, x: q.x, z: q.z });
  }

  function escort(s) {
    const q = s.squad;
    const need = spEscort(s) * (s.hero && kitBehaviorOf(s.hero) === 'unit-chorus' ? 1 - heroV(s, kitKeyOf(s.hero), 'song', s.hero.lv) / 2 : 1);   // 단계 4 영차 '노동요': 호위 병사가 덜 든다
    while (q.sp.length && q.n < need * q.sp.length) spDrop(s, 'escort');
  }

  function addSpecial(s, k, via, x, z, mul = 0) {
    const q = s.squad;
    const h = s.hero;
    const m = q.sp.find((o) => o.k === k);
    if (m && (m.lv || 1) < spLvMax(s)) {
      m.lv = bldOf(s) ? Math.min(spLvMax(s), lvNext(m.lv || 1)) : (m.lv || 1) + 1;   // 75절
      countBattleStat(s,'spUp');
      emit(s, { t: 'spUp', k, lv: m.lv, id: m.id, via, x: x ?? q.x, z: z ?? q.z });
      if (h && HEROES[h.projected?.kitKey??h.id].match === k) chargeHero(s, 0.25);
      return;
    }
    const cap = spMax(s);   // 넷째 자리(유물)면 4자리·호위 병사 6명
    if (m || q.sp.length >= cap || q.n < spEscort(s) * (q.sp.length + 1)) {
      const n0 = Math.max(5, nice(0.12 * q.n));
      const n = mul ? Math.max(1, Math.round(n0 * mul)) : n0;   // mul: 나침반(유물)이 실은 갈림길 위험한 쪽 철창의 병사 배수
      gain(s, n, x, z, 'spFull');
      emit(s, { t: 'spFull', k, n, why: m ? 'max' : q.sp.length >= cap ? 'full' : 'escort', x: x ?? q.x, z: z ?? q.z });
      return;
    }
    const on = combosBy(s, k);   // 2단계 판: 이 특수병으로 켜지는 시너지(1단계·캠페인 판은 늘 빈 목록)
    q.sp.push({ id: allocateBattleId(s), k, cd: 0.6, lv: bldOf(s) && relicOn(s, 'fourth') && q.sp.length === SP_MAX ? RELICS.fourth.lv : labOn(s, 'sp2') && (s.stats.spGot | 0) < LAB.spN ? LAB.sp : 1 });   // 77절: 넷째는 Lv2(표 3)로 · 8-E3: 처음 얻는 특수병 LAB.spN명
    countBattleStat(s,'spGot');
    emit(s, { t: 'spGet', k, via, x: x ?? q.x, z: z ?? q.z });
    if (h && HEROES[h.projected?.kitKey??h.id].match === k) chargeHero(s, 0.25);
    if (on.length) comboEmit(s, on, x, z);
    if (s.endless && s.endless.bld) clearDownedSpecial(s, k);
  }

  function chargeHero(s, a) {
    const h = s.hero;
    if (!h || h.act > 0 || h.charge >= 1) return;
    const B = s.endless && s.endless.bld;
    h.charge = Math.min(1, h.charge + a);
    if (h.charge >= 1) emit(s, { t: 'heroReady', id: h.id });
  }

  function heroDmg(s) {
    const h = s.hero;
    return h && kitBehaviorOf(h) === 'charge-horn' && h.act > 0 ? heroV(s, kitKeyOf(s.hero), 'dmg', h.lv) : 1;
  }

  function heroUpdate(s, input) {
    const h = s.hero;
    const H = HEROES[h.projected?.kitKey??h.id];
    if (h.act > 0) {
      h.act -= DT;
      if (h.act <= 0) { h.act = 0; emit(s, { t: 'heroEnd', id: h.id }); }
    }
    // 쿨다운은 유효 레벨로(Lv5 너머는 줄어드는 폭 — 가장 짧아도 기본의 52%)
    if (h.act <= 0 && h.charge < 1) chargeHero(s, DT / ((h.projected?.cd ?? H.skill.cd) * (1 - 0.06 * (heroEff(h.lv) - 1)) * (h.projected?.cdMultiplier ?? (h.star >= STAR_TRAIT.quick.star ? STAR_TRAIT.quick.cd : 1))));   // 5성 '손발'(단계 4): 스킬 대기 ×cd
    if (input && input.skill && h.charge >= 1 && h.act <= 0) castHero(s);
  }

  function castHero(s) {
    const h = s.hero;
    const q = s.squad;
    const H = HEROES[kitKeyOf(h)];
    h.charge = 0;
    const duration=h.projected?.duration ?? H.skill.dur;
    h.T = kitBehaviorOf(h) === 'charge-horn' && fxOf(s) && comboOn(s, 'rapidMungchi') ? duration + (comboV('rapidMungchi', !!bldOf(s)) - duration) * comboK(s, 'rapidMungchi') : duration;   // 긴 나팔(속사 + 뭉치)
    const B = s.endless && s.endless.bld;
    { const pc = !s.endless && petBy(s, 'cheer'); if (pc) h.T *= 1 + PET_CHEER_DUR * (pc.projectedChance ?? petP(pc.id, pc.lv)); }   // 92절(캠페인): 불도롱뇽 '기운 내' — 스킬이 발동 확률의 DUR배만큼 오래(처치가 드물어 게이지 몫만으로는 약했다)
    h.act = h.T;
    h.shot = 0;
    countBattleStat(s,'heroUses');
    emit(s, { t: 'heroCast', id: h.id, x: q.x, z: q.z });
    {   // skill.cast: extend(sec) lengthens this cast, at most doubling the duration it started with.
      const base = h.T;
      let added = 0;
      runActionSlot(s,'skill.cast',{heroId:h.id,behavior:kitBehaviorOf(h),duration:base,level:h.lv},{
        extend:sec=>{ const x=Math.min(commandAmount(sec,'skill extension'),base-added); added+=x; h.T+=x; h.act+=x; return x; },
      });
    }
    if (kitBehaviorOf(h) === 'charge-horn' && B) hornWave(s);   // 46.7 개편 판: 나팔 충격파
    if (legacyKit(h)) kitCast(s, h);   // 단계 4: 고개 길 여섯
    if (kitBehaviorOf(h) === 'triage') {
      const med = spLvBy(q, 'medic');
      const k = Math.round(Math.min(0.95, heroV(s, kitKeyOf(s.hero), 'heal', h.lv) * (med ? synergyOf(med) : 1)) * takeRecentLoss(s));
      if (k > 0) {
        q.pool = Math.max(0, q.pool - k);
        countBattleStat(s,'healed',k);
        gain(s, k, q.x, q.z, 'hero');
        emit(s, { t: 'heal', n: k, x: q.x, z: q.z });
      }
    }
  }

  function hornWave(s) {
    const q = s.squad, R = radiusFor(s);
    const reach = HORN.reach + (s.hero ? heroUpOf(BUILD.hornLv, s.hero.lv) : 0);   // 71절: Lv6~9 +2m씩
    let n = 0;
    const bombs = [];
    for (const f of s.foes) {
      if (!f.alive) continue;
      const dz = f.z - q.z;
      if (dz < -0.5 || dz > reach || Math.abs(f.x - q.x) > R + HORN.side || f.kind === 'spit') continue;
      n++;
      disruptByHorn(f,HORN.push,s.t,HORN.stun);
      if ((f.elite && eliteBehavior(f.elite) === 'explode')) bombs.push(f);
    }
    turnContext(s).hornSafe = true;
    for (const f of bombs) if (f.alive) hitFoe(s, f, f.hp + 1, 'hero');
    turnContext(s).hornSafe = false;
    const b = s.boss;
    if (b && b.hp > 0 && b.z - q.z < reach + b.r) stunBoss(b,HORN.boss);
    emit(s, { t: 'horn', x: q.x, z: q.z, reach, w: R + HORN.side, n });
  }

  function cutK(s, k, f) { return takeWholeLoss(s, k * f); }

  function kitLoss(s, h, k, cause) {
    if (kitBehaviorOf(h) === 'gate-pull' && cause === 'gate') return cutK(s, k, 1 - heroV(s, kitKeyOf(s.hero), 'paper', h.lv));
    if (kitBehaviorOf(h) === 'road-aegis' && ROAD_CAUSE.has(cause)) {
      if (h.act > 0) { emit(s, { t: 'rope', n: k, x: s.squad.x, z: s.squad.z }); return 0; }   // 끌어올려: 2초 동안 길의 것 손실 0
      return cutK(s, k, 1 - heroV(s, kitKeyOf(s.hero), 'rope', h.lv));
    }
    if (kitBehaviorOf(h) === 'unit-chorus' && h.act > 0 && (cause === 'wall' || cause === 'boss')) return cutK(s, k, HEROES[kitKeyOf(s.hero)].num.cut);
    return k;
  }

  function songKeep(s, h) {
    h.keep = (h.keep ?? 0.5) + heroV(s, kitKeyOf(s.hero), 'song', h.lv);
    if (h.keep < 1) return false;
    h.keep -= 1;
    emit(s, { t: 'song', x: s.squad.x, z: s.squad.z });
    return true;
  }

  function counterHit(s, f, R) {
    const q = s.squad, K = HEROES[kitKeyOf(s.hero)].num;
    if ((f.elite && eliteBehavior(f.elite) === 'explode')) { turnContext(s).hornSafe = true; hitFoe(s, f, f.hp + 1, 'hero'); turnContext(s).hornSafe = false; return; }
    counterPush(f, q.z + SQUAD_DEPTH * R + f.r + K.push, s.t + K.stun);
    emit(s, { t: 'counter', x: f.x, z: f.z });
  }

  function kitCast(s, h) {
    const q = s.squad, D = dps(q.n, q.tier, s.fireLv) * heroDmg(s);
    if (kitBehaviorOf(h) === 'contact-counter') {
      const b = s.boss;
      if (b && b.hp > 0 && b.z - q.z < HORN.reach + b.r) stunBoss(b, HEROES[kitKeyOf(s.hero)].num.boss);
    } else if (kitBehaviorOf(h) === 'targeted-shells') shellsCall(s, h, D);
    else if (kitBehaviorOf(h) === 'gate-pull') pullGate(s);
    else if (kitBehaviorOf(h) === 'road-aegis') {
      const k = Math.round(Math.min(0.95, heroV(s, kitKeyOf(s.hero), 'pull', h.lv)) * takeRecentLoss(s));
      if (k > 0) { q.pool = Math.max(0, q.pool - k); countBattleStat(s,'healed',k); gain(s, k, q.x, q.z, 'hero'); emit(s, { t: 'heal', n: k, x: q.x, z: q.z }); }
    } else if (kitBehaviorOf(h) === 'crate-deal') saleCrate(s, h, D);
  }

  function shellsCall(s, h, D) {
    const q = s.squad, K = HEROES[kitKeyOf(s.hero)].num, b = s.boss && s.boss.hp > 0 ? s.boss : null;
    let cz = q.z + 13, cx = q.x;
    if (b) { cz = b.z - 1; cx = b.x; }
    else {
      let best = 0;
      for (let z0 = q.z + 10; z0 <= q.z + 28; z0 += 2) {
        let hp = 0, sx = 0;
        for (const f of s.foes) if (f.alive && f.z >= z0 && f.z < z0 + 6) { hp += f.hp; sx += f.x * f.hp; }
        if (hp > best) { best = hp; cz = z0 + 3; cx = sx / hp; }
      }
    }
    const dmg = heroV(s, kitKeyOf(s.hero), 'shell', h.lv) * D;
    for (let i = 0; i < K.shells; i++) {
      const x = clamp(cx + ((i % 3) - 1) * 2.6, -ROAD + 0.5, ROAD - 0.5), z = cz + (i < 3 ? -1.6 : 1.6), T = K.delay + 0.07 * i;
      const rk = { id: allocateBattleId(s), x0: q.x, z0: q.z + 0.5, x, z, t: T, T, r: K.r, dmg, fid: -1, shell: 1 };
      s.rockets.push(rk);
      emit(s, { t: 'rocket', id: rk.id, x0: rk.x0, z0: rk.z0, x, z, shell: 1 });
    }
    emit(s, { t: 'shells', x: cx, z: cz, T: K.delay });
  }

  function saleCrate(s, h, D) {
    const q = s.squad, K = HEROES[kitKeyOf(s.hero)].num;
    const cx = clamp(q.x, -EDGE + 0.6, EDGE - 0.6), hp = Math.max(1, Math.round(D * 0.5));
    const v = Math.max(5, nice(q.n * heroV(s, kitKeyOf(s.hero), 'sale', h.lv)));
    const p = { id: allocateBattleId(s), kind: 'crate', x0: cx - 1.1, x1: cx + 1.1, z: q.z + K.ahead, hp, max: hp, alive: true, hitT: -9, reward: { type: 'men', v }, sale: true };
    spawnProp(s,p);
    emit(s, { t: 'sale', x: cx, z: p.z, v });
  }

  function kitWants(s, h, q, boss) {
    const R = radiusFor(s), D = dps(q.n, q.tier, s.fireLv);
    if (kitBehaviorOf(h) === 'road-aegis') {
      if (q.recent >= Math.max(4, 0.12 * q.n) || (s.boss && s.boss.clash)) return true;
      for (const p of s.props) if (p.alive && !p.passed && ROAD_CAUSE.has(p.kind) && p.z > q.z && p.z - q.z < 7 && p.x1 > q.x - R && p.x0 < q.x + R) return true;   // 끌어올려 2초로 길의 것을 넘는다
      return false;
    }
    if (kitBehaviorOf(h) === 'gate-pull') {
      if (boss) return false;
      let row = null;
      for (const r of s.rows) if (!r.done && r.z > q.z + 1 && (!row || r.z < row.z)) row = r;
      return !!row && row.z - q.z >= 6 && row.z - q.z <= 32 && row.cells.some((c) => c.op === 'add' && c.cap - c.v >= 3);
    }
    if (kitBehaviorOf(h) === 'crate-deal') return !boss && s.phase === 'run' && s.arenaZ - q.z > HEROES[kitKeyOf(s.hero)].num.ahead + 10;
    if (kitBehaviorOf(h) === 'unit-chorus' && boss) return !!(s.boss.clash || (s.boss.slam && s.boss.slam.t < 1.5) || q.sp.length >= 2);   // 영차!: 보스가 붙거나 내려찍을 때
    if (boss) return true;
    if (kitBehaviorOf(h) === 'contact-counter') {
      let t = 0;
      for (const f of s.foes) if (f.alive && f.kind !== 'spit' && f.z > q.z && f.z - q.z < 10 && Math.abs(f.x - q.x) < R + 1.5) t += f.hp;
      return t >= 0.5 * D;
    }
    if (kitBehaviorOf(h) === 'targeted-shells') {
      let t = 0;
      for (const f of s.foes) if (f.alive && f.z - q.z > 10 && f.z - q.z < 32) t += f.hp;
      return t >= 1.5 * D;
    }
    if (kitBehaviorOf(h) === 'unit-chorus') {
      for (const p of s.props) if (p.alive && !p.passed && p.kind === 'wall' && p.z > q.z && p.z - q.z < 14 && p.x1 > q.x - R && p.x0 < q.x + R) return true;
      if (q.sp.length >= 2) return true;
      let t = 0;   // 영차! 화력 배수는 싸움에도 — 앞 20m 좀비 체력이 분대 화력을 넘으면
      for (const f of s.foes) if (f.alive && f.z > q.z && f.z - q.z < 20 && Math.abs(f.x - q.x) < R + 1.5) t += f.hp;
      return t >= D;
    }
    return false;
  }

  function rallyMore(s, g) {
    const p = petBy(s, 'rally');
    if (!p || g <= 0) return 0;
    const P = supportParams(p), pr = petPr(s, p);
    if (p.avg) return Math.round(g * (P.mul - 1) * pr);
    if (rand(p) >= pr) return 0;
    p.procs++;
    const more = Math.max(1, Math.round(g * (P.mul - 1) * (s.res ? petOver(s, p) : 1)));
    emit(s, { t: 'pet', fx: 'rally', n: more, x: s.squad.x, z: s.squad.z });
    return more;
  }

  function petSnipe(s, D) {
    const p = petBy(s, 'snipe');
    if (!p) return;
    const P = supportParams(p);
    p.acc += DT;
    if (p.acc < P.every) return;
    p.acc -= P.every;
    const pr = petPr(s, p);
    if (p.avg) { snipe(s, P.dmg * D * pr, 'pet'); return; }
    if (rand(p) >= pr) return;
    if (snipe(s, P.dmg * D * (s.res ? petOver(s, p) : 1), 'pet')) { p.procs++; emit(s, { t: 'pet', fx: 'snipe', x: s.squad.x, z: s.squad.z }); }
  }

  function heroWants(s) {
    const h = s.hero;
    if (!h || h.charge < 1 || h.act > 0 || (s.phase !== 'run' && s.phase !== 'arena')) return false;
    const q = s.squad;
    const boss = s.boss && s.boss.hp > 0;
    if (kitBehaviorOf(h) === 'triage') return q.recent >= Math.max(4, 0.12 * q.n) || !!(s.boss && s.boss.clash);
    if (legacyKit(h)) return kitWants(s, h, q, boss);   // 단계 4: 고개 길 여섯(옛 셋의 규칙은 그대로)
    if (boss) return true;
    if (kitBehaviorOf(h) === 'charge-horn') {
      const D = dps(q.n, q.tier, s.fireLv);
      const R = radiusFor(s);
      let threat = 0;
      for (const f of s.foes) if (f.alive && f.z > q.z && f.z - q.z < 25 && Math.abs(f.x - q.x) < R + 1.5) threat += f.hp;
      if (threat >= 1.2 * D) return true;
      if (s.endless && s.endless.bld) return false;   // 46.7: 개편 판 돌격 나팔은 게이트에 안 든다 — 싸움에만
      for (const row of s.rows) {
        const dz = row.z - q.z;
        if (row.done || dz < 10 || dz > 30) continue;
        const c = row.cells[pickCell(row, q.x)];
        if (c.op === 'add' && c.v < c.cap) return true;
      }
      return false;
    }
    if (kitBehaviorOf(h) === 'support-marksman') {
      for (const f of s.foes) if (f.alive && (f.kind === 'spit' || f.kind === 'brute') && f.z - q.z > 2 && f.z - q.z < 36) return true;
    }
    return false;
  }

  function heroWantsAuto(s) {
    const h = s.hero;
    if (!h || kitBehaviorOf(h) !== 'charge-horn') return heroWants(s);
    if (h.charge < 1 || h.act > 0 || (s.phase !== 'run' && s.phase !== 'arena')) return false;
    if (s.boss && s.boss.hp > 0) return true;
    const q = s.squad;
    const D = dps(q.n, q.tier, s.fireLv);
    const R = radiusFor(s);
    let threat = 0, near = 0, big = false;
    for (const f of s.foes) {
      if (!f.alive) continue;
      const dz = f.z - q.z;
      if (dz <= 0 || dz > 40 || Math.abs(f.x - q.x) > R + 2.5) continue;
      if (dz < 25) { threat += f.hp; if (f.kind === 'brute' || f.elite) big = true; }
      else if (f.kind === 'brute' || f.elite || f.hp >= 2 * D) return false;   // 센 적이 곧 온다 — 아껴 둔다
      near += f.hp;
    }
    if (threat >= 1.2 * D || (big && threat >= 0.6 * D)) return true;
    // 앞을 막은 벽·장갑문(무한모드)도 몰아 쏠 거리
    for (const p of s.props || []) {
      if (!p.alive || (p.kind !== 'wall' && p.kind !== 'door')) continue;
      const dz = p.z - q.z;
      if (dz > 0 && dz < 22 && q.x + R > p.x0 && q.x - R < p.x1 && p.hp >= 1.5 * D) return true;
    }
    if (near >= 0.3 * D || (s.endless && s.endless.bld)) return false;   // 좀비가 오고 있으면 게이트에 쓰지 않는다 · 개편 판은 게이트에 안 든다(46.7)
    for (const row of s.rows) {
      const dz = row.z - q.z;
      if (row.done || dz < 12 || dz > 25) continue;
      const c = row.cells[pickCell(row, q.x)];
      if (c.op === 'add' && c.v > 0 && c.cap - c.v >= 0.3 * Math.abs(c.cap)) return true;   // 꽤 덜 찬 덧셈 칸만
    }
    return false;
  }

  function bldProp(s, near, far) {
    if (!bldOf(s)) return null;
    const q = s.squad, R = radiusFor(s);
    let best = null;
    for (const p of s.props) {
      if (!p.alive || p.passed || (p.kind !== 'crate' && p.kind !== 'cage')) continue;
      const dz = p.z - q.z;
      if (dz < near || dz > far || overlap(q.x - R, q.x + R, p.x0, p.x1) <= 0) continue;
      if (!best || p.z < best.z) best = p;
    }
    return best;
  }

  function snipeTarget(s, near, far) {
    const q = s.squad;
    let best = null;
    let bestScore = -1;
    for (const f of s.foes) {
      if (!f.alive) continue;
      const dz = f.z - q.z;
      if (dz < near || dz > far) continue;
      const sc = f.hp * (SNIPE_W[f.kind] || 1) * (s.raid?.facilityState&&f.facMarkUntil>s.tick?2:1);
      if (sc > bestScore || (sc === bestScore && f.id < best.o.id)) { bestScore = sc; best = { kind: 'foe', o: f }; }
    }
    if (best) return best;
    // 상자·철창: 앞 단계 판은 쏘지 않는다(보상은 분대가 직접 쏴서 얻는 것). 개편 판(37절)은 쏠 좀비가 없을 때 분대가 지나갈 길의 상자·철창을 거든다 —
    // 특수병 위주 빌드에서 상자·철창이 안 깎이던 것(총이 피해의 1할 남짓). 드럼통·옆 칸 상자는 안 쏜다(고르는 것은 분대)
    const bp = bldProp(s, near, far);
    if (bp) return { kind: 'prop', o: bp };
    if (s.boss && s.boss.hp > 0 && s.boss.z - q.z < far) return { kind: 'boss', o: s.boss };
    return null;
  }

  function snipe(s, dmg, src, big = 1, boom = false) {
    const q = s.squad;
    const t = snipeTarget(s, SP.sniper.near, SP.sniper.far);
    if (!t) return false;
    let kill = false;
    let x1;
    let z1;
    // 2단계 시너지(저격수의 저격만): 얼음 조준 — 느려진 적에게 위력 +, 꿰뚫는 저격 — 일직선 뒤 표적 하나를 더
    const fx = src === 'sniper' && fxOf(s);
    const ice = fx && comboOn(s, 'frostSniper') ? 1 + comboV('frostSniper', !!bldOf(s)) : 1;
    // big(개편 판 '거물 사냥'): 보스·정예·거구에게 위력 ×big
    if (big > 1 && (t.kind === 'boss' || (t.kind === 'foe' && (t.o.elite || t.o.kind === 'brute' || t.o.kind === 'spit')))) dmg *= big;
    const dmgAt = (o) => (ice > 1 && o.slowT > s.t ? dmg * ice : dmg);
    if (t.kind === 'foe') {
      x1 = t.o.x; z1 = t.o.z;
      const hp0 = t.o.hp, dUse = fx ? dmgAt(t.o) : dmg;
      kill = hitFoe(s, t.o, dUse, src === 'hero' ? 'hero' : src === 'pet' ? 'pet' : 'sniper');
      const fxs = s.endless && s.endless.bld && PHYS.snipe && fxOf(s);
      if (fxs && Object.keys(fxs).length) { fxHit2(s, { dmg: Math.min(dUse, Math.max(0, hp0)), x: x1, z: z1, d: 0, r: 20 }, t.o, s.foes, fxs); }
      if (!kill && src === 'sniper' && legOn(s, 'sniper')) { markTarget(t.o, s.t + ENH.sniper.legend.T); emit(s, { t: 'mark', id: t.o.id }); }   // 34절 전설 '약점 표시'
      if (!kill && fx && t.o.acid > 0 && bldOf(s) && fx.acid && comboOn(s, 'acidSniper')) {   // 녹이는 저격(부식 + 저격수): 쌓인 부식을 한 번에
        const left = t.o.acid * acidPer(s) * Math.max(0, t.o.acT - s.t) * comboV('acidSniper', true);
        clearAcid(t.o);
        kill = hitFoe(s, t.o, left, 'sniper');
        emit(s, { t: 'melt', x: x1, z: z1 });
      }
    }
    else if (t.kind === 'prop') { x1 = (t.o.x0 + t.o.x1) / 2; z1 = t.o.z; hitProp(s, t.o, t.o.kind === 'crate' || t.o.kind === 'cage' ? dmg * BUILD.spCrate : dmg); kill = !t.o.alive; }   // 37절: 상자·철창에는 저격 몫만
    else { x1 = t.o.x; z1 = t.o.z - 1; hitBossBonus(s, dmg, src); if (src === 'sniper' && legOn(s, 'sniper')) markTarget(t.o, s.t + ENH.sniper.legend.T); }
    emit(s, { t: 'snipe', x0: q.x, z0: q.z, x1, z1, src, kill });
    if (boom && kill && t.kind === 'foe') fxBoom(s, x1, z1, 1.6, t.o.max * SP_EVO2.sniper.v, t.o);   // 저격수 Lv10 터지는 저격
    if (kill && src === 'sniper' && s.hero && enhN(s, 'sniper', 'r')) { chargeHero(s, ENH.sniper.rare.v * enhV(s, 'sniper', 'r')); emit(s, { t: 'morale', x: x1, z: z1, k: enhN(s, 'sniper', 'r') }); }   // 희귀 강화 '사기 충전'(그림: 빛 알갱이가 영웅에게)
    if (t.kind === 'foe' && ((fx && comboOn(s, 'pierceSniper')) || false)) {   // 관통 + 저격수 짝(하나), 전설 강화 '꿰뚫는 저격'(n마리)
      const nThru = 1;
      let from = t.o, fx1 = x1, fz1 = z1;
      for (let k = 0; k < nThru; k++) {
        const g = snipeThru(s, from, fx1, fz1);
        if (!g) break;
        const gk = hitFoe(s, g, dmgAt(g) * (bldOf(s) ? comboV('pierceSniper', true) : 1), 'sniper');   // 74절: 개편 판은 뚫린 표적에 50%
        emit(s, { t: 'snipe', x0: fx1, z0: fz1, x1: g.x, z1: g.z, src, kill: gk, thru: true });
        if (boom && gk && nThru > 1) fxBoom(s, g.x, g.z, 1.6, g.max * SP_EVO2.sniper.v, g);   // 전설: 뚫린 표적도 터진다
        from = g; fx1 = g.x; fz1 = g.z;
      }
    }
    return true;
  }

  function snipeThru(s, f, x1, z1) {
    const q = s.squad;
    const dx = x1 - q.x, dz = z1 - q.z;
    const L = Math.hypot(dx, dz);
    if (!(L > 0)) return null;
    let g = null, best = Infinity;
    for (const o of s.foes) {
      if (!o.alive || o === f) continue;
      const ox = o.x - q.x, oz = o.z - q.z;
      const u = (ox * dx + oz * dz) / L;
      if (u <= L || u > SP.sniper.far || Math.abs(ox * dz - oz * dx) / L > o.r + 0.12) continue;
      if (u < best || (u === best && o.id < g.id)) { best = u; g = o; }
    }
    return g;
  }

  function crowdAt(s, D, rx, rz, near, far, min = 0.3) {
    const q = s.squad;
    let best = null;
    let bestHp = min * D;
    for (const f of s.foes) {
      if (!f.alive) continue;
      const dz = f.z - q.z;
      if (dz < near || dz > far) continue;
      let sum = 0;
      for (const g of s.foes) if (g.alive && Math.abs(g.x - f.x) < rx && Math.abs(g.z - f.z) < rz) sum += g.hp;
      if (sum > bestHp) { bestHp = sum; best = { x: f.x, z: f.z, fid: f.id }; }
    }
    return best;
  }

  function rocketTarget(s, D, r = SP.rocket.r, wallFirst = 0) {
    const q = s.squad;
    const R = radiusFor(s);
    let best = null;
    if (wallFirst > 0) {   // 개편 판: 분대 통로를 막은 벽·장갑문이 wallFirst m 안이면 무리보다 먼저(로켓병이 길을 뚫는다 — ENDGAME.md 20절)
      for (const p of s.props) {
        if (!p.alive || p.passed || (p.kind !== 'wall' && p.kind !== 'door')) continue;
        const dz = p.z - q.z;
        if (dz < 3 || dz > wallFirst || overlap(q.x - R, q.x + R, p.x0, p.x1) <= 0) continue;
        if (!best || p.z < best.z || (p.z === best.z && p.hp > best.hp)) best = { x: clamp(q.x, p.x0, p.x1), z: p.z, fid: -1, hp: p.hp };
      }
      if (best) return best;
    }
    best = crowdAt(s, D, r, r, SP.rocket.near, SP.rocket.far);
    if (best) return best;
    { const bp = bldProp(s, 4, SP.rocket.far); if (bp) return { x: clamp(q.x, bp.x0, bp.x1), z: bp.z, fid: -1 }; }   // 37절: 개편 판은 무리가 없으면 길의 상자·철창
    for (const p of s.props) {
      if (!p.alive || p.passed || (p.kind !== 'wall' && p.kind !== 'door')) continue;
      const dz = p.z - q.z;
      if (dz < 4 || dz > SP.rocket.far || overlap(q.x - R, q.x + R, p.x0, p.x1) <= 0) continue;
      if (!best || p.z < best.z) best = { x: clamp(q.x, p.x0, p.x1), z: p.z, fid: -1 };
    }
    if (best) return best;
    if (s.boss && s.boss.hp > 0) return { x: s.boss.x, z: s.boss.z - 1, fid: -1 };
    return null;
  }

  function flameTarget(s, D, w, len) {
    const b = s.boss;
    if (b) return b.hp > 0 ? { x: b.x, z: b.z, boss: true } : null;
    return crowdAt(s, D, w / 2, len / 2, SP.flame.near, SP.flame.far, SP.flame.min);
  }

  function flamesUpdate(s) {
    const ice = fxOf(s) && comboOn(s, 'frostFlame') ? 1 + comboV('frostFlame', !!bldOf(s)) : 1;
    const b = s.boss;
    for (const zn of s.flames) {
      if (zn.follow !== undefined) { zn.x = s.squad.x; zn.z = s.squad.z + zn.follow; }   // 화염병 Lv10 따라오는 불: 지대가 분대를 따라온다
      const d = zn.d * DT;
      if (zn.road) roadFire(s, zn);   // 78절 길의 불: 누구든 탄다
      for (const f of s.foes) if (f.alive && inFire(zn, f.x, f.z)) {
        const cryo = s.endless && s.endless.bld && relicOn(s, 'cryo');   // 77절 냉각 코일: 반대 규칙 A를 끄고, 느려진 좀비는 불에서 ×v
        if (!cryo && physOf(s) && PHYS.melt && (f.slowT > s.t || f.freezeT > s.t)) { thawTarget(f); meshAdd(s, 'thaw', f.x, f.z); }
        hitFoe(s, f, (ice > 1 && f.slowT > s.t ? d * ice : d) * (cryo && f.slowT > s.t ? RELICS.cryo.v : 1), 'flame', zn.src);
      }
      if (physOf(s) && PHYS.fire) for (const p of s.props) if (p.kind === 'drum' && p.alive && !p.passed && p.fuse == null && Math.abs((p.x0 + p.x1) / 2 - zn.x) < zn.w / 2 + (p.x1 - p.x0) / 2 && Math.abs(p.z - zn.z) < zn.len / 2) { igniteDrum(p,s.t+PHYS.fuse); meshAdd(s, 'fuse', (p.x0 + p.x1) / 2, p.z); }
      if (b && b.hp > 0 && bossInFire(zn, b)) hitBossBonus(s, d, 'flame', zn.src);
      zn.t -= DT;
    }
    s.flames = s.flames.filter((zn) => zn.t > 1e-9);
    if (!s.flames.length) delete s.flames;
    if (physOf(s) && PHYS.fire) for (const p of s.props) if (p.kind === 'drum' && p.alive && p.fuse != null && p.fuse <= s.t) hitProp(s, p, p.hp + 1);
  }

  function specialActB(s, m, lv, D, B) {
    const q = s.squad, h = s.hero;
    const P = BUILD.sp[m.k];
    const L5 = Math.min(lv, BUILD.evo);   // 정해진 값(간격·범위·위력 식)은 Lv5까지, 그 위는 각성·숙련 배수(a)로 — 18.4
    const a = awk(lv);
    const pow = P ? P.dmg * (1 + P.lv * (L5 - 1)) * a : 1;
    const evo = lv >= BUILD.evo;   // Lv5 고유 능력(roster.SP_EVO)
    const evo2 = lv >= 10;   // Lv10 2차 진화(roster.SP_EVO2)
    const fx = !!fxOf(s), kind = specialBehavior(m.k);
    if (kind === 'marksman') {
      const nabiBoost = h && kitBehaviorOf(h) === 'support-marksman' ? 1 + heroV(s, kitKeyOf(s.hero), 'boost', h.lv) * synergyOf(lv) : 1;
      const sLeg = 0;   // 34절: 저격수 전설은 '약점 표시'(snipe)
      const dmg = unitVal(m.k, 'dmg', L5) * D * nabiBoost * pow * legK(sLeg);
      const big = evo ? SP_EVO[m.k].v : 1;
      const ok = snipe(s, dmg, 'sniper', big, evo2 || sLeg > 0);
      m.cd = ok ? unitVal(m.k, 'every', L5) : 0.25;
    } else if (kind === 'rocket') {
      const k = 1;
      const r = unitVal(m.k, 'r', L5) * k;
      const t = rocketTarget(s, D, r, BUILD.rocket.wallZ);
      if (!t) { m.cd = 0.25; return; }
      const T = Math.max(0.15, (t.z - q.z) / BUILD.rocket.speed);   // 개편 판: 빨리 날아간다
      const rk = { id: allocateBattleId(s), x0: q.x, z0: q.z + 0.5, x: t.x, z: t.z, t: T, T, r, dmg: SP[m.k].dmg * D * pow * k * legKs(s, m.k), fid: t.fid };   // 전설 강화 '융단 폭격': 피해 ×legK
      rk.wk = BUILD.rocket.wall; rk.ck = BUILD.rocket.crate;   // 개편 판: 벽·장갑문에 로켓 피해 ×wall, 상자·철창 ×crate(58절 — 산탄/로켓류)
      if (evo2) rk.fire = true;
      if (legOn(s, m.k)) rk.cluster = 1;   // 34절 전설 '집속탄': 터질 때 작은 폭탄이 흩어진다   // 로켓병 Lv10 불씨 로켓(전설 강화면 바로): 떨어진 자리에 불 지대
      if (enhN(s, m.k, 'r')) rk.again = ENH[m.k].rare.v * enhV(s, m.k, 'r');   // 희귀 강화 '이어 터짐': 한 번 더 터진다
      s.rockets.push(rk);
      emit(s, { t: 'rocket', id: rk.id, x0: rk.x0, z0: rk.z0, x: rk.x, z: rk.z });
      if (evo) {   // 로켓병 Lv5 쌍발: 한 발 더(조금 늦게 같은 자리에)
        const r2 = { ...rk, id: allocateBattleId(s), t: T + 0.15, T: T + 0.15, dmg: rk.dmg * BUILD.rocket.twin, small: 1, fire: false };   // 둘째 로켓은 twin 몫, 불은 첫 발만(33·34절)   // 둘째 로켓은 twin 몫(33절)
        s.rockets.push(r2);
        emit(s, { t: 'rocket', id: r2.id, x0: r2.x0, z0: r2.z0, x: r2.x, z: r2.z });
      }
      m.cd = unitVal(m.k, 'every', L5) * BUILD.rocket.cd * (fx && comboOn(s, 'rapidRocket') ? Math.max(0.3, 1 - (1 - comboV('rapidRocket', true)) * comboK(s, 'rapidRocket')) : 1);   // 개편 판: 간격 ×cd(발동이 너무 느렸다)
    } else if (kind === 'flamer') {
      const w = unitVal(m.k, 'w', L5) * (h && kitBehaviorOf(h) === 'charge-horn' && h.act > 0 ? 1 + UNITS[m.k].horn * synergyOf(lv) : 1);
      const len = unitVal(m.k, 'len', L5) * (evo ? SP_EVO[m.k].v : 1);   // 화염병 Lv5 불바다: 불 지대 길이 ×2
      const t = flameTarget(s, D, w, len);
      if (!t) { m.cd = 0.25; return; }
      const T = unitVal(m.k, 'T', L5);
      const zn = { id: allocateBattleId(s), x: t.x, z: t.z, w, len, t: T, T, follow: evo2 ? t.z - q.z : undefined,   // 화염병 Lv10 · 전설 강화 '따라오는 불'
      d: unitVal(m.k, 'dmg', L5) * D * pow * legKs(s, m.k), lv };   // 전설 강화 '불의 행진': 불 피해 ×legK
      (s.flames || (s.flames = [])).push(zn);
      emit(s, { t: 'flame', id: zn.id, x0: q.x, z0: q.z, x: zn.x, z: zn.z, w, len, T, lv, boss: !!t.boss });
      m.cd = unitVal(m.k, 'every', L5);
    } else m.cd = 1;
  }

  function specialsUpdate(s, R) {
    // special.update: haste(sec) shortens every special's pending cooldown (never below 0).
    if (hasBattleSlot(s,'special.update')) runActionSlot(s,'special.update',{time:s.t,count:s.squad.sp.length,units:s.squad.n},{
      haste:sec=>{ commandAmount(sec,'special haste'); for (const m of s.squad.sp) m.cd = Math.max(0, m.cd - sec); },
    });
    const q = s.squad;
    if (q.n <= 0) return;
    const D0 = dps(q.n, q.tier, s.fireLv) * heroDmg(s);
    const D = s.hero && kitBehaviorOf(s.hero) === 'unit-chorus' && s.hero.act > 0 ? D0 * heroV(s, kitKeyOf(s.hero), 'fire', s.hero.lv) : D0;   // 단계 4 영차 '영차!': 특수병 화력 ×
    // 회복 풀(의무병·보리)
    q.recent *= 1 - DT / 4;
    if (q.pool > 0) {
      const medLv = s.endless && s.endless.bld ? spLvBy(q, 'medic') : 0;   // 개편 판: 의무병 레벨마다 회복이 50% 빨라진다
      q.healAcc += Math.max(1.5, 0.35 * q.pool) * DT * (medLv ? (1 + 0.5 * medLv) * legKs(s, 'medic') : 1);   // 전설 강화 '기적의 손': 회복 ×legK
      const k = Math.floor(Math.min(q.healAcc, q.pool));
      if (k >= 1) {
        q.pool -= k;
        q.healAcc -= k;
        countBattleStat(s,'healed',k);
        gain(s, k, q.x, q.z, 'heal');
        emit(s, { t: 'heal', n: k, x: q.x, z: q.z });
        const mr = enhV(s, 'medic', 'r');
        if (mr) { for (const m of q.sp) m.cd = Math.max(0, m.cd - ENH.medic.rare.v * mr); emit(s, { t: 'breath', k: enhN(s, 'medic', 'r') }); }   // 희귀 강화 '숨 돌리기': 회복할 때마다 특수병이 숨을 돌린다(그림: 특수병이 반짝)
      } else if (q.pool < 1) q.healAcc = 0;   // 1명이 안 되는 몫은 남겨 두고 다음 손실과 합친다
    }
    const h = s.hero;
    const B = s.endless && s.endless.bld;
    const drum = B && s.phase === 'arena' && relicOn(s, 'drum') ? 1 / RELICS.drum.cd : 1;   // 진격 북: 보스전 동안 쿨다운 ×cd
    for (const m of q.sp) {
      m.cd -= DT * drum;
      if (m.cd > 0) continue;
      const lv = m.lv || 1;
      if (B) { specialActB(s, m, lv, D, B); continue; }
      const kind = specialBehavior(m.k);
      if (kind === 'marksman') {
        // 저격수: 레벨마다 더 자주·더 세게. 나비가 있으면 위력 +boost — 저격수 레벨만큼 더(짝 효과)
        const nabiBoost = h && kitBehaviorOf(h) === 'support-marksman' ? 1 + heroV(s, kitKeyOf(s.hero), 'boost', h.lv) * synergyOf(lv) : 1;
        m.cd = snipe(s, unitVal(m.k, 'dmg', lv) * D * nabiBoost, 'sniper') ? unitVal(m.k, 'every', lv) : 0.25;
      } else if (kind === 'rocket') {
        // 로켓병: 레벨마다 더 자주·더 넓게
        let r = unitVal(m.k, 'r', lv);
        if (fxOf(s) && comboOn(s, 'burstRocket')) r += COMBOS.burstRocket.v;   // 대폭발(작렬 + 로켓병): 폭발 반경 +
        const t = rocketTarget(s, D, r);
        if (!t) { m.cd = 0.25; continue; }
        const T = Math.max(0.25, (t.z - q.z) / SP[m.k].speed);
        const rk = { id: allocateBattleId(s), x0: q.x, z0: q.z + 0.5, x: t.x, z: t.z, t: T, T, r, dmg: SP[m.k].dmg * D, fid: t.fid };
        s.rockets.push(rk);
        emit(s, { t: 'rocket', id: rk.id, x0: rk.x0, z0: rk.z0, x: rk.x, z: rk.z });
        m.cd = unitVal(m.k, 'every', lv);
      } else if (kind === 'flamer') {
        // 화염병(4단계): 레벨마다 더 자주·더 오래·더 세게(Lv3은 더 넓게). 짝 영웅 뭉치의 돌격 나팔 동안 폭 +horn(화염병 레벨만큼 ×1·×1.25·×1.5).
        // 피해는 놓는 순간의 D(로켓처럼 — 뭉치 스킬 배수 포함)로 정해 지대에 싣는다. 그 틱부터 태운다(flamesUpdate)
        const w = unitVal(m.k, 'w', lv) * (h && kitBehaviorOf(h) === 'charge-horn' && h.act > 0 ? 1 + UNITS[m.k].horn * synergyOf(lv) : 1);
        const len = unitVal(m.k, 'len', lv);
        const t = flameTarget(s, D, w, len);
        if (!t) { m.cd = 0.25; continue; }
        const T = unitVal(m.k, 'T', lv);
        const zn = { id: allocateBattleId(s), x: t.x, z: t.z, w, len, t: T, T, d: unitVal(m.k, 'dmg', lv) * D, lv };
        (s.flames || (s.flames = [])).push(zn);
        emit(s, { t: 'flame', id: zn.id, x0: q.x, z0: q.z, x: zn.x, z: zn.z, w, len, T, lv, boss: !!t.boss });
        m.cd = unitVal(m.k, 'every', lv);
      } else m.cd = 1;
    }
    // 영웅 나비: 패시브 직접 저격(저격수가 없을 때), 스킬 중에는 연속 저격
    if (h && kitBehaviorOf(h) === 'support-marksman') {
      if (h.act > 0) {
        h.shot -= DT;
        if (h.shot <= 0) { h.shot = HEROES[kitKeyOf(s.hero)].skill.dur / (bldOf(s) ? heroUpOf(BUILD.nabiShots, h.lv) : HEROES[kitKeyOf(s.hero)].num.shots); snipe(s, heroV(s, kitKeyOf(s.hero), 'shot', h.lv) * D, 'hero'); }
      } else if (!spLvBy(q, 'marksman')) {
        h.cd -= DT;
        if (h.cd <= 0) h.cd = snipe(s, heroV(s, kitKeyOf(s.hero), 'snipe', h.lv) * D, 'hero') ? HEROES[kitKeyOf(s.hero)].num.every : 0.25;
      }
    }
    if (s.pet) petSnipe(s, D0);   // 단계 4 지원 나비 '먼 저격'(그 지원이 있을 때만)
    // 날아가는 로켓
    if (s.rockets.length) {
      for (const rk of s.rockets) {
        if (rk.fid >= 0) {
          const f = s.foes.find((g) => g.id === rk.fid);
          if (f && f.alive) { rk.x = f.x; rk.z = f.z; }
        }
        rk.t -= DT;
        if (rk.t > 0) continue;
        const zapFrom = [];
        for (const f of s.foes) if (f.alive && Math.abs(f.x - rk.x) < rk.r + f.r && Math.abs(f.z - rk.z) < rk.r + f.r) { blastFoe(s, f, rk.x, rk.z, rk.r + f.r, rk.ice && f.slowT > s.t ? rk.dmg * rk.ice : rk.dmg, 'rocket'); if (zapFrom.length < comboV('shockRocket', true)) zapFrom.push(f); }
        if (zapFrom.length && s.endless && s.endless.bld && s.endless.fx && s.endless.fx.shock && comboOn(s, 'shockRocket')) {   // 폭풍 포격(전격 + 로켓병): 폭발 안 좀비마다 사슬 한 번
          const v = fx2Val('shock', s.endless.fx.shock), r2 = v.r * v.r, d = rk.dmg * v.chain * comboK(s, 'shockRocket');
          for (const f of zapFrom) {
            let best = null, bd = r2;
            for (const o of s.foes) { if (!o.alive || o === f) continue; const dd = (o.x - f.x) ** 2 + (o.z - f.z) ** 2; if (dd <= bd) { bd = dd; best = o; } }
            if (best) { hitFoe(s, best, d, 'chain', 'shock'); emit(s, { t: 'zap', pts: [f.x, f.z, best.x, best.z] }); }
          }
        }
        for (const p of s.props) {
          if (!p.alive || p.passed || Math.abs(p.z - rk.z) > rk.r || overlap(rk.x - rk.r, rk.x + rk.r, p.x0, p.x1) <= 0) continue;
          hitProp(s, p, (p.kind === 'door' ? rk.dmg * OBSTACLES.door.rocket : rk.dmg) * (p.kind === 'wall' || p.kind === 'door' ? rk.wk || 1 : p.kind === 'drum' ? 1 : rk.ck || 1));   // 장갑문에는 로켓이 잘 든다(개편 판은 벽·문 모두 ×wk — 37절: 상자·철창은 ×wk 없이, 58절: 대신 ×ck)
        }
        const b = s.boss;
        if (b && b.hp > 0 && Math.abs(b.z - 1 - rk.z) < rk.r + 1 && Math.abs(b.x - rk.x) < rk.r + b.r) hitBossBonus(s, rk.dmg, 'rocket');
        emit(s, { t: 'boom', x: rk.x, z: rk.z, r: rk.r, small: rk.small });
        if (rk.again) s.rockets.push({ ...rk, id: allocateBattleId(s), t: 0.4, T: 0.4, dmg: rk.dmg * rk.again, again: 0, fire: false, fid: -1 });
        if (rk.cluster) {   // 34절 전설 '집속탄': 둘레에 작은 폭탄 n개(반경 ×0.45, 피해 ×v) — 굴림은 판 난수
          const CL = ENH.rocket.legend, n = Math.round(CL.n * legK2(s, 'rocket'));
          for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rand(s) * 0.8, d = rk.r * (0.7 + 0.5 * rand(s)); s.rockets.push({ ...rk, id: allocateBattleId(s), x: rk.x + Math.cos(a) * d, z: rk.z + Math.sin(a) * d, t: 0.18 + 0.06 * i, T: 0.18 + 0.06 * i, r: rk.r * 0.45, dmg: rk.dmg * CL.v, again: 0, fire: false, cluster: 0, small: 1, fid: -1 }); }
        }
        if (rk.fire) {   // 불씨 로켓(Lv10): 떨어진 자리에 불 지대(2초)
          const F = BUILD.rocket.fire, zn = { id: allocateBattleId(s), x: rk.x, z: rk.z, w: rk.r * F.w, len: rk.r * F.w, t: F.T, T: F.T, d: rk.dmg * F.d, lv: 1, src: 'rocket' };   // 34절: 예전 폭 ×1.6 · 2초 · ×0.4 — 쌍발·잦은 로켓에 겹쳐 길을 덮었다
          (s.flames || (s.flames = [])).push(zn);
          emit(s, { t: 'flame', id: zn.id, x0: rk.x, z0: rk.z, x: zn.x, z: zn.z, w: zn.w, len: zn.len, T: zn.T, lv: 1, boss: false });
        }
      }
      s.rockets = s.rockets.filter((rk) => rk.t > 0);
    }
    if (s.flames) flamesUpdate(s);   // 불 지대(화염병 줄을 연 판에만 생긴다)
    pushedDrums(s);   // 73절 규칙 4
    if (s.rocks) rocksUpdate(s);   // 78절 낙석
    if (s.mines) minesUpdate(s);   // 81절 지뢰
    if (s.winds) windsUpdate(s);   // 81절 옆바람
    if (physOf(s)) elites81(s);   // 81절 치유 · 불 · 얼음 좀비(72절: 2회차부터도)
    rollingDrums(s);   // 78절 굴러오는 드럼통
    void R;
  }

  function incrementProc(pet,count) {
    pet.procs+=count;
  }

  function spawnFlame(s, flame) {
    (s.flames||(s.flames=[])).push(flame);
  }

  return Object.freeze({incrementProc,spawnFlame,petBy, petPr, petOver, petEnd, spLv, spLvBy, spDrop, escort, addSpecial, chargeHero, heroDmg, heroUpdate, castHero, hornWave, cutK, kitLoss, songKeep, counterHit, kitCast, shellsCall, saleCrate, kitWants, rallyMore, petSnipe, heroWants, heroWantsAuto, bldProp, snipeTarget, snipe, snipeThru, crowdAt, rocketTarget, flameTarget, flamesUpdate, specialActB, specialsUpdate});
}
