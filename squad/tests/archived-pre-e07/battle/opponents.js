import {allocateBattleId} from './state.js';
import {DT} from '../../../assets/kernel/contracts.js';
import {divAt, laneAt, laneBounds, laneCell, LANE_X} from '../../../assets/battle/terrain.js';
import {clamp, overlap} from '../../../assets/kernel/math.js';
import {touches, hitHalf, SQUAD_DEPTH, SOLDIER_HP, REACT_FAR, VMAX, ACCEL, EDGE, moveTimeFrom, ROAD, slamFairWarn} from '../../../assets/battle/geometry.js';
import {runBattleSlot,runActionSlot,hasBattleSlot,commandAmount,turnContext} from './turn-context.js';
import {rand} from '../../../assets/kernel/rng.js';

// B04 rule execution. Bound once at the composition root; no reverse import into core.
export function createOpponents(rules, ports) {
  const {eliteBehavior, specialBehavior, kitKeyOf, bossPatternBehavior, basePattern, AMMO, BONUS_CAP, BOSS_FIRST_SLAM, BOSS_FLOOR, BOSS_GAP, BOSS_KNOCK, BOSS_PAT, BOSS_PAT_UPTEXT, BOSS_TRACK, BUILD, ELITE, ENH, FOE2, FOE_BASE, FOE_HX, FX_BOSS, FX_FREEZE, FX_NEW, HEROES, kitBehaviorOf, opponentBehavior, MUTATIONS, NABI_CAP, OBSTACLES, PET_CHEER, PET_CHEER_CD, PET_CHEER_E, POOL_LIFE, POOL_R, POOL_T, RELICS, SLAM_HIT, SLAM_OTHER, SPIT_LANE_Z, SPIT_OVER, SPIT_R, SPIT_T, SPIT_WAIT, SP_EVO, SP_LV_CAP, SUMMON_FIRST, SUMMON_FLANK_HP, SUMMON_FLANK_Z, SUMMON_HP, TRAP3, UNLOCK, WAKE, awk, facilityMoveRate, fx2Val}=rules;
  const {finishBattle, recordBossTime, drainCell, beginArena, countBattleStat, recordArenaEntry, recordArenaHealing, recordKill, rushShots, rescheduleVolley, spawnProp, spawnFlame, spawnPool, finishEndlessBoss,acidPool, blastFoe, blastWorld, bldBossHp, bldOf, bldSpeed, bossChill, bossPats, chargeHero, crateHitOf, cureKill, cycBoss, dmgLog, dps, drumBlast, emit, enhN, foeLeftover, fxBoom, fxDeath, fxV, gain, heroDmg, heroV, inFireAt, knS, lanes, legK2, legOn, lose, lxAt, meshAdd, mutLv, patFree, patOn, petBy, petEnd, petOver, petPr, physOf, radiusFor, rageCd, relicOn, sawAt, segAcc, segInfo, shieldMul, slamHits, spLv, spLvBy, specialsOn, upOf, wardBlock}=ports;

  function legacyBossBonus(s) { const q=s.squad;
      // 특수병·영웅이 보스에게 더 줄 수 있는 몫: 병사 화력의 +BONUS_CAP까지(나비는 레벨마다 +NABI_CAP, 저격수·로켓병·화염병은 Lv1 위 레벨마다 +SP_LV_CAP)
      let up = 0;
      for (const m of q.sp) if (specialBehavior(m.k) !== 'medic') up += (m.lv || 1) - 1;
      const Bb = s.endless && s.endless.bld;
      const cap = BONUS_CAP + (s.hero && kitBehaviorOf(s.hero) === 'support-marksman' ? NABI_CAP * (Math.min(5, s.hero.lv) - 1) : 0) + (Bb ? BUILD.spBoss : SP_LV_CAP) * up
        + (Bb && spLvBy(q, 'marksman') >= BUILD.evo ? SP_EVO.sniper.cap : 0);   // 저격수 Lv5 거물 사냥: 보스전 추가 피해 한도
      const base = runBattleSlot(s,'boss.bonusCap',cap,{units:q.n,tier:q.tier}) * dps(q.n, q.tier, s.fireLv);
      s.boss.bonus = Math.min(s.boss.bonus + base * DT, base * 1.5);
  }

  function enterArena(s) {
    beginArena(s);
    recordArenaEntry(s);
    const p = s.params;
    const rg = mutLv(s, 'rage');
    const hp = Math.round((s.bossHp > 0 ? s.bossHp : Math.round(dps(s.bossRef, 0, s.refFire || 0) * p.bossKill)) * (rg ? MUTATIONS.rage.hp[rg - 1] : 1) * (s.endless && s.endless.bld ? bldBossHp(s.endless.seg) : 1));
    s.boss = {
      z: s.stopZ + BOSS_GAP, x: 0, hp, max: hp, r: 2.5, walk: (p.bossWalk || 1.3) * (s.endless && s.endless.bld ? Math.pow(bldSpeed(s.endless.seg), BUILD.speed.boss) : 1), hitT: -9,   // 76절: 개편 판 보스는 배속^0.5로 걷는다
      slam: null, slamCd: BOSS_FIRST_SLAM, summonCd: SUMMON_FIRST, enraged: false, clashCd: 0, clash: false, t: 0, bonus: 0,
    };
    const pats = bossPats(s);
    if (pats.length) {   // 개편 판 보스 패턴(23절 — roster.BOSS_PAT): all = 이 보스가 쓰는 패턴 전부(이름표 아이콘), up = 패턴마다 강화 비트, pat = 지금 켜진 것,
      // pcd = 패턴마다 다음까지 초, seen = 알린 패턴. 대왕(king)은 체력 문턱(ph)마다 특수 패턴 하나를 더하고 셋째가 들어오면 가장 오래된 것이 빠진다(동시 둘까지)
      const b = s.boss;
      b.all = pats.map((p) => p.k);
      b.up = {};
      for (const p of pats) b.up[p.k] = p.up;
      b.pcd = {};
      for (const k of b.all) if (BOSS_PAT[k].first) b.pcd[k] = BOSS_PAT[k].first;
      b.seen = [];
      b.ps = -9;
      if (s.endless ? segInfo(s.endless.seg).tag === 'super' && knS(s, 'king') : cycBoss(s).king) { b.king = 1; b.ph = 0; b.pat = kingPats(b, 0); }   // 72절: 대왕 문턱은 배운 뒤(캠페인 2회차부터 cycBoss)
      else b.pat = b.all.slice();
    }
    recordArenaHealing(s);
    // 경기장 입장 +0.5 — 스킬이 켜져 있어도 쌓아 두고, 끝나면 이어서 찬다
    const h = s.hero;
    if (h && h.charge < 1) {
      h.charge = Math.min(1,h.charge+runBattleSlot(s,'boss.entryCharge',relicOn(s,'drum')&&bldOf(s)?1:0.5,{heroId:h.id,charge:h.charge}));   // 진격 북(24절): 보스전에 들어가면 가득
      if (h.charge >= 1 && h.act <= 0) emit(s, { t: 'heroReady', id: h.id });
    }
    // 남은 잡몹은 정리한다(경기장에서는 보스에게 집중)
    if (!s.raid?.front) for (const f of s.foes) if (f.alive && f.z > s.stopZ + 4) f.alive = false;
    runBattleSlot(s,'arena.entry',undefined,{bossHp:s.boss.hp,unitCount:s.squad.n});
    emit(s, { t: 'boss' });
  }

  function foesUpdate(s, R, contact) {
    const q = s.squad;
    const fx = s.endless && s.endless.fx;
    const slowK = fx ? (fx.frost ? fxV(s, 'frost', fx.frost).slow : 0) : AMMO.frost.slow;
    const rl = mutLv(s, 'rush'), rushK = rl ? MUTATIONS.rush.v[rl - 1] : 1;
    const frostLeg = false;   // 34절: 빙결 전설은 '얼음 갑옷'(닿을 때)   // 전설 강화 '절대 영도': 2차 진화를 앞당겨(after초) 더 오래(T초) 얼어붙는다
    const frostEvo2 = !!(fx && s.endless.bld && fx.frost >= 10) || frostLeg;
    const frzAfter = frostLeg ? ENH.frost.legend.after : FX_FREEZE.after, frzT = frostLeg ? ENH.frost.legend.T : FX_FREEZE.T;
    for (const f of s.foes) {
      if (!f.alive) continue;
      const dz = f.z - q.z;
      if (!f.awake) {
        if (dz < WAKE) f.awake = true;
        else continue;
      }
      if (opponentBehavior(f.kind) === 'ranged') {
        if (s.phase === 'run' && dz < ((f.elite && eliteBehavior(f.elite) === 'cannon') ? TRAP3.cannon.ahead + 5 : 32) && dz > 6 && !(s.divs && divAt(s, s.speed * (SPIT_T + 0.3)))) {   // 갈림길 안(과 떨어질 때 안에 있을 거리)에서는 쏘지 않는다 — 옆으로 못 피한다
          f.cd -= DT;
          // 공정성(P14, 3단계): 피할 쪽(가장자리·반대로 가던 속도·그 길을 막은 적·벽·톱날)이 없으면 쏘지 않고 잠깐 기다린다
          if (f.cd <= 0 && !spitEscape(s, R)) f.cd = SPIT_WAIT;
          else if (f.cd <= 0 && eliteBehavior(f.elite) === 'cannon') {   // 81절 대포 좀비: 포탄(빨간 고리 T초 — 독침 공정성 그대로), 터지면 반경 r
            const K = TRAP3.cannon;
            f.cd = K.cd;
            s.spits.push({ id: allocateBattleId(s), x: q.x, z: q.z + q.vz * K.T, sx: f.x, sz: f.z, t: K.T, T: K.T, r: K.r, shell: 1 });
            emit(s, { t: 'spitFire', x: f.x, z: f.z, shell: 1 });
          }
          else if (f.cd <= 0) {
            f.cd = 2.4;
            const T = SPIT_T;
            s.spits.push({ id: allocateBattleId(s), x: q.x, z: q.z + q.vz * T, sx: f.x, sz: f.z, t: T, T });
            emit(s, { t: 'spitFire', x: f.x, z: f.z });
          }
        }
        if (s.raid?.front && f.spd > 0) f.z -= f.spd * DT * (s.raid.facilityState?facilityMoveRate(s,f):1);
      } else {
        if (frostEvo2 && f.slowT > s.t && !(f.freezeT > s.t) && s.t - (f.slowFrom ?? s.t) >= frzAfter) { f.freezeT = s.t + frzT; f.slowFrom = s.t + frzT; }   // 빙결 Lv10: 느려진 채 3초가 지나면 1초 얼어붙는다
        if (f.freezeT > s.t) continue;
        if (frostLeg && f.slowT > s.t && s.foes.some((o) => o !== f && o.alive && o.slowT > s.t && o.z < f.z && f.z - o.z < 0.9 && Math.abs(o.x - f.x) < 0.9)) continue;   // 전설 강화 '얼음 정체': 앞의 느려진 좀비에 막혀 멈춘다
        const fx0 = f.x;
        if (f.stunT > s.t) continue;   // 34절 전격 전설 '감전': 멈춰 있다(닿기 판정은 안 한다 — 멈춘 자리에서 그대로)
        if ((f.elite && eliteBehavior(f.elite) === 'steal')) thiefDrain(s, f, dz);   // 게이트 도둑(46.6): 서서 칸을 빨아 먹는다
        if (f.holdT > s.t) { /* 46.7 돌격 나팔에 밀려 멈춘 동안: 걷지 않는다(닿으면 그대로 문다) */ }
        else if ((f.elite && eliteBehavior(f.elite) === 'leap') && f.lp !== 3 && leapStep(s, f, dz)) { /* 도약 좀비(46.6): 웅크리기·뛰기 동안은 걷지 않는다 */ }
        else {
          f.z -= (f.slowT > s.t ? f.spd * (1 - slowK) : f.spd) * rushK * DT * (s.raid?.facilityState?facilityMoveRate(s,f):1);   // 빙결탄에 맞은 동안 느리다(slowT가 없으면 그대로), 질주(변이)면 더 빠르다
          if (dz < f.homeDist) {
            const d = q.x - f.x;
            const m = f.home * DT;
            f.x += d > m ? m : d < -m ? -m : d;
          }
        }
        if (s.lanes) { const l = laneAt(s, f.z); if (l) { const [lo, hi] = laneBounds(l, laneCell(fx0), f.z, f.r); f.x = clamp(f.x, lo, hi); } }   // 칸막이(22절): 좀비도 칸을 못 넘는다
      }
      if (f.elite && !f.up && eliteBehavior(f.elite) === 'burrow') { if (f.z < q.z - 6) f.alive = false; continue; }   // 83절: 땅속 땅굴 좀비는 물지 않는다(지나가면 사라진다)
      const breach = !!s.raid?.front && f.z <= s.raid.front.lineZ;
      if (breach || touches(f.x - q.x, f.z - q.z, hitHalf(R), SQUAD_DEPTH * R, f.r * FOE_HX, f.r)) {
        contact({s,f,q,fx,breach,R});
        continue;
      }
      if (f.z < q.z - 4) f.alive = false;   // 지나쳐 갔다
    }
    // 죽은 적은 가끔 걸러낸다
    if ((s.tick & 63) === 0) s.foes = s.foes.filter((f) => f.alive || f.z > q.z + 60);
  }

  function leapStep(s, f, dz) {
    const L = FOE2.leap, q = s.squad;
    if (!f.lp) {
      if (s.phase !== 'run' || dz > L.at || dz < 2) return false;
      f.lp = 1; f.lpT = s.t + L.crouch;
      emit(s, { t: 'leapWarn', id: f.id, x: f.x, z: f.z });
      return true;
    }
    if (f.lp === 1) {
      if (s.t < f.lpT) return true;
      f.lp = 2; f.lpT = s.t; f.lz0 = f.z; f.lx0 = f.x; f.lx1 = clamp(q.x + clamp(f.x - q.x, -0.6, 0.6), -4.6, 4.6);
      emit(s, { t: 'leap', id: f.id, x: f.x, z: f.z, x1: f.lx1, z1: f.z - L.dist });
    }
    const u = Math.min(1, (s.t - f.lpT) / L.T);
    f.z = f.lz0 - L.dist * u;
    f.x = f.lx0 + (f.lx1 - f.lx0) * u;
    if (u >= 1) { f.lp = 3; f.pushT = s.t + 0.3; }   // 73절 규칙 4: 뛰어내린 자리의 드럼통
    return true;
  }

  function thiefDrain(s, f, dz) {
    if (s.phase !== 'run' || dz > FOE2.thief.near) return;
    const row = s.rows.find((r) => r.id === f.row);
    if (!row || row.done) return;
    const c = row.cells[f.ci];
    if (!c || c.op !== 'add') return;
    f.acc = (f.acc || 0) + FOE2.thief.drain * Math.max(2, Math.abs(c.v0)) * DT;
    if (f.acc < 1) return;
    const k = Math.floor(f.acc);
    f.acc -= k;
    const v = drainCell(c, k);
    f.drainT = s.t;
    emit(s, { t: 'drain', row: row.id, ci: f.ci, v, x: f.x, z: f.z });
  }

  function bombBlast(s, f, touch) {
    const q = s.squad, B = FOE2.bomb, R = radiusFor(s), r2 = B.r * B.r;
    const dmg = B.dmg * dps(q.n, q.tier, s.fireLv) * heroDmg(s);
    const e = { t: 'bomb', x: f.x, z: f.z, r: B.r, n: 0, touch: !!touch };
    emit(s, e);
    for (const o of s.foes) {
      if (!o.alive || o === f) continue;
      const dx = o.x - f.x, dz = o.z - f.z;
      if (dx * dx + dz * dz > r2) continue;
      e.n++;
      blastFoe(s, o, f.x, f.z, B.r, dmg, 'drum', 'bomb');
    }
    blastWorld(s, f.x, f.z, B.r, dmg, 'bomb');
    if (!touch && !turnContext(s).hornSafe && (s.phase === 'run' || s.phase === 'arena') && Math.abs(f.x - q.x) < B.r + hitHalf(R) && Math.abs(f.z - q.z) < B.r + SQUAD_DEPTH * R) {
      const k = Math.max(1, Math.round(q.n * B.near));
      e.near = k;
      lose(s, k, 'bomb', f.x, f.z);
    }
  }

  function spitEscape(s, R) {
    const q = s.squad;
    const d = R + SPIT_R + 0.05;
    const D = dps(q.n, q.tier, s.fireLv);
    const vz = Math.max(1, q.vz);
    const span = R + 0.3;
    const sk = shieldMul(s);   // 방패 정예는 총알이 덜 든다(2단계 장애물 — 그만큼 단단하게 본다)
    const here = foeLeftover(s.foes, q.x, R, span, D, vz, q.z, sk);
    const slack = Math.max(2, 0.05 * q.n) * SOLDIER_HP;
    // 반응하는 동안(REACT_FAR초)은 하던 쪽을 계속 누른다고 본다(공정성 갈라 보기와 같은 가정): 0.5m/s 넘게 가던 쪽으로 ACCEL로 빨라져 VMAX까지, 길 끝에서 멈춘다
    let xr = q.x + q.vx * REACT_FAR;
    let vr = q.vx;
    if (Math.abs(q.vx) > 0.5) {
      const sg = Math.sign(q.vx);
      const v0 = Math.abs(q.vx);
      const tAcc = Math.max(0, Math.min(REACT_FAR, (VMAX - v0) / ACCEL));
      const vEnd = Math.max(v0, Math.min(VMAX, v0 + ACCEL * REACT_FAR));
      xr = q.x + sg * (v0 * tAcc + 0.5 * ACCEL * tAcc * tAcc + vEnd * (REACT_FAR - tAcc));
      vr = sg * vEnd;
    }
    if (xr < -EDGE) { xr = -EDGE; vr = 0; } else if (xr > EDGE) { xr = EDGE; vr = 0; }
    for (const dir of [-1, 1]) {
      const xt = q.x + dir * d;
      if (xt < -EDGE || xt > EDGE) continue;
      const tGo = REACT_FAR + (dir * (xr - xt) >= 0 ? 0 : moveTimeFrom(xt - xr, vr));
      if (tGo > SPIT_T) continue;
      let blocked = false;
      for (const p of s.props) {
        if (!p.alive || p.passed || p.z < q.z || p.z - q.z > SPIT_LANE_Z || (p.kind === 'drum' && !physOf(s))) continue;   // 드럼통은 앞 단계 판에선 닿아도 안 다친다(개편 판은 60절부터 벽처럼)
        const cost = p.kind === 'wall' || p.kind === 'door' || p.kind === 'drum' ? p.hp : p.hp * crateHitOf(s.params);
        if (cost > slack && overlap(xt - R - SPIT_OVER, xt + R + SPIT_OVER, p.x0, p.x1) > 0) { blocked = true; break; }
      }
      if (!blocked) {
        for (const w of s.saws) {
          const dz = w.z - q.z;
          if (dz < -0.5 || dz > SPIT_LANE_Z) continue;
          if (Math.abs(sawAt(w, Math.max(0, dz / vz)) - xt) < R + w.w / 2 + 0.25 + SPIT_OVER) { blocked = true; break; }
        }
      }
      if (blocked) continue;
      // 이미 날아가는 다른 독침이 떨어질 자리면 그쪽으로는 못 피한다
      for (const sp of s.spits) {
        if (sp.t > 0 && Math.abs(sp.x - xt) < R + (sp.r || SPIT_R) + 0.1) { blocked = true; break; }
      }
      if (blocked) continue;
      // 피하는 동안(반응 + 이동) 쏘지 못하고 곧 닿는 적: 도착한 뒤에야 쏜다고 본다(독침 좀비도 — 쏘는 자신을 포함해 — 부딪히면 잃는다)
      // 비켜선 자리(넘쳐 가는 SPIT_OVER m 포함)에서 닿을 적들의 못 잡는 몫을 더해 slack의 60%를 넘으면 막힌 길
      let leftSum = 0;
      for (const f of s.foes) {
        if (!f.alive) continue;
        const dz = f.z - q.z;
        if (dz < -0.5 || dz > SPIT_LANE_Z) continue;
        const tc = Math.max(0, dz) / (vz + f.spd);
        const reach = f.home * Math.max(0, tc - Math.max(0, (dz - f.homeDist) / (vz + f.spd)));
        if (Math.abs(xt - f.x) - reach >= R + f.r * 0.8 + SPIT_OVER) continue;
        leftSum += Math.max(0, (f.elite && eliteBehavior(f.elite) === 'shield') ? f.hp - D * sk * 0.85 * Math.max(0, tc - tGo) : f.hp - D * 0.85 * Math.max(0, tc - tGo));
        if (leftSum > 0.6 * slack) { blocked = true; break; }
      }
      if (blocked) continue;
      if (foeLeftover(s.foes, xt, R, span, D, vz, q.z, sk) - here > slack) continue;
      return true;
    }
    return false;
  }

  function spitsUpdate(s, R) {
    const q = s.squad;
    for (const sp of s.spits) {
      sp.t -= DT;
      if (sp.t > 0) continue;
      const H = hitHalf(R);
      const sr = sp.r || SPIT_R;   // 보스 독침 범위 강화(23절)면 넓다
      const ov = overlap(q.x - H, q.x + H, sp.x - sr, sp.x + sr) / (2 * H);
      const hit = ov > 0 && Math.abs(sp.z - q.z) < R + 1.5;
      emit(s, { t: 'spitHit', x: sp.x, z: sp.z, hit });
      if (sp.shell) {   // 81절 포탄: 둘레 좀비 · 드럼통 · 벽도(규칙 1), 맞은 분대 hit
        const K = TRAP3.cannon, d = OBSTACLES.drum.dmg * dps(Math.max(1, q.n), q.tier, s.fireLv) * 0.5;
        emit(s, { t: 'blast', x: sp.x, z: sp.z, r: K.r, by: 'shell', n: 0, lost: 0 });
        for (const f of s.foes) if (f.alive && Math.hypot(f.x - sp.x, f.z - sp.z) < K.r) blastFoe(s, f, sp.x, sp.z, K.r, d, 'drum');
        blastWorld(s, sp.x, sp.z, K.r, d, 'shell');
        if (hit && !wardBlock(s, 'spit', sp.id ?? 0, sp.x, sp.z)) lose(s, Math.max(1, Math.ceil(K.hit * ov * q.n)), 'spit', sp.x, sp.z, 'shell');   // 90절: 기록에는 '대포 포탄'(spit:shell — 의무병 · 방패막은 독침과 같게)
        continue;
      }
      if (hit && !wardBlock(s, 'spit', sp.id ?? 0, sp.x, sp.z)) lose(s, Math.max(1, Math.ceil((sp.boss ? BOSS_PAT[patKey(s.boss, 'barrage')].hit : 0.3) * ov * q.n), sp.boss ? Math.floor(bossLoss(s, 0, 'spit') * ov) : 0), 'spit', sp.x, sp.z);   // 보스 독침 세례는 덜 아프다   // 방패막(유물): 구간마다 처음 맞은 독침
    }
    if (s.spits.length) s.spits = s.spits.filter((sp) => sp.t > 0);
  }

  function eliteDeath(s, f) {
    const q = s.squad, kind = eliteBehavior(f.elite);
    if (kind === 'toxic') {
      if (s.phase !== 'run') return;
      // 갈림길 안(과 해로워질 때 분대가 안에 있을 거리)에는 남기지 않는다 — 옆으로 못 피한다
      if (s.divs) for (const d of s.divs) if (f.z >= d.z0 - s.speed * (POOL_T + 0.3) && f.z <= d.z1 + 2) return;
      // 예고 = POOL_T초, 큰 분대가 멀리 비켜서야 하면 그만큼 더(공정성 P14: 이동 시간 + 반응 0.45초 — 반대로 가던 중이면 돌아서는 시간까지)
      const need = hitHalf(radiusFor(s)) + POOL_R;
      const dx = f.x - q.x;
      // side 쪽으로 비켜서는 데 드는 초(웅덩이 옆 f.x ± need까지 — 길 밖이면 못 간다, 이미 비켜서 있으면 0)
      const go = (side) => {
        if (Math.abs(f.x + side * need) > EDGE) return Infinity;
        const d = need + side * dx;
        return d <= 0 ? 0 : moveTimeFrom(side * d, q.vx) + REACT_FAR;
      };
      const tl = go(-1), tr = go(1);
      const T = Math.max(POOL_T, Math.min(tl, tr, 3));
      spawnPool(s,{ id: allocateBattleId(s), x: f.x, z: f.z, t: T, T, life: POOL_LIFE, hit: 0 });
      emit(s, { t: 'pool', x: f.x, z: f.z });
    } else if (kind === 'explode') {
      bombBlast(s, f, false);   // 46.6 자폭 좀비: 쓰러지면 둘레 좀비를 날린다
    } else if (kind === 'split') {
      const K = ELITE.split;
      const hp = Math.max(1, Math.round(f.max * K.kidHp));
      // 갈림길 안이면 제 차선에 남는다
      let side = 0;
      if (s.divs) for (const d of s.divs) if (f.z >= d.z0 && f.z <= d.z1) side = f.x >= 0 ? 1 : -1;
      for (let i = 0; i < K.kids; i++) {
        let x = clamp(f.x + (i - (K.kids - 1) / 2) * 1.6, -4.6, 4.6);
        if (side) x = side * clamp(side * x, 0.5, 4.6);
        s.foes.push({ id: allocateBattleId(s), kind: 'runner', x, z: f.z + 0.4 * i, hp, max: hp, alive: true, awake: true, hitT: -9, cd: 0, seed: (f.seed + 7 * (i + 1)) % 1000, ...FOE_BASE.runner, kid: 1 });
      }
      emit(s, { t: 'split', x: f.x, z: f.z, n: K.kids });
    }
  }

  function cartBlast(s, f) {
    if (f.cartDone) return;
    f.cartDone = 1;
    drumBlast(s, { id: -f.id, kind: 'drum', x0: f.x - 0.45, x1: f.x + 0.45, z: f.z, hp: 0, max: 5, alive: true, hitT: -9 }, 'shot');
  }

  function hitFoe(s, f, dmg, by, tag) {
    const eliteKind = f.elite ? eliteBehavior(f.elite) : undefined;
    if (eliteKind === 'burrow' && !f.up && !s.blastNow) return false;   // 83절: 땅속에서는 폭발만 든다(규칙 1)
    if (by!=='facility' && f.markT > s.t) dmg *= 1 + ENH.sniper.legend.v * legK2(s, 'sniper');   // 34절 저격수 전설 '약점 표시'
    if (eliteKind === 'freeze') { if (by === 'gun') dmg *= TRAP3.ice.gun; }   // 81절 얼음 좀비: 총알 ×0.7(폭발 ×2는 blastFoe)
    if (by === 'gun') {
      const B = bldOf(s);
      if (s.hero && kitBehaviorOf(s.hero) === 'contact-counter' && f.z - s.squad.z <= HEROES[kitKeyOf(s.hero)].num.reach) dmg *= heroV(s, kitKeyOf(s.hero), 'near', s.hero.lv);   // 단계 4 모루 '원투'
      if (B && B.gt === 'rifle' && legOn(s, 'rifle')) { const L = ENH.rifle.legend; f.stk = Math.min(L.max * legK2(s, 'rifle'), (f.stk || 0) + L.step); dmg *= 1 + f.stk; }   // 34절 소총 전설 '집중 사격'
    }
    dmg=runBattleSlot(s,'damage.hit',dmg,{targetId:f.id,targetKind:f.kind,hp:f.hp,source:by,tag});
    dmgLog(s, tag || by, Math.min(dmg, Math.max(0, f.hp)), f);
    f.hp -= dmg;
    f.hitT = s.t;
    if (f.hp > 0) return false;
    f.alive = false;
    if (eliteKind === 'cart' && physOf(s)) cartBlast(s, f);   // 78절 수레 좀비: 등의 드럼통이 터진다
    if (eliteKind === 'freeze' && physOf(s)) for (const o of s.foes) if (o.alive && Math.hypot(o.x - f.x, o.z - f.z) < TRAP3.ice.r) o.slowT = Math.max(o.slowT || 0, s.t + TRAP3.ice.slow);   // 81절: 얼음 조각이 둘레를 느리게
    if (eliteKind === 'fire' && physOf(s) && (!s.flames || s.flames.length < 40)) spawnFlame(s,{ id: allocateBattleId(s), x: f.x, z: f.z, w: 3, len: 3, d: 0, t: 2, T: 2, lv: 0, src: 'road', road: 1 });   // 81절: 불 좀비가 죽으면 둘레 불
    recordKill(s,tag||by||'?',f.max);
    emit(s, { t: 'kill', kind: f.kind, x: f.x, z: f.z, by, elite: f.elite });
    if (f.elite) eliteDeath(s, f);
    if (s.endless && s.endless.bld && enhN(s, 'rapid', 'r')) rushShots(s,s.t+ENH.rapid.rare.T);   // 신바람
    if (by === 'gun' && s.endless && s.endless.bld) {
      const B = s.endless.bld, q = s.squad;
      if (B.gt === 'marksman' && legOn(s, 'marksman')) rescheduleVolley(s,ENH.marksman.legend.v);   // 36절 저격총 전설 '연발': 쓰러뜨리면 다음 발이 바로
      else if (B.gt === 'shotgun' && legOn(s, 'shotgun') && f.z - q.z < ENH.shotgun.legend.near) { const SL = ENH.shotgun.legend; fxBoom(s, f.x, f.z, SL.r, f.max * SL.v * legK2(s, 'shotgun'), f); emit(s, { t: 'boom', x: f.x, z: f.z, r: SL.r, small: 1 }); }   // 36절 산탄총 전설 '산탄 폭발'
    }
    if (!turnContext(s).noFx && f.acid > 0 && f.acT > s.t && legOn(s, 'acid')) {   // 34절 부식 전설 '전염': 죽은 좀비의 부식 겹이 둘레 좀비에게 그대로 옮는다
      const r2 = ENH.acid.legend.r * ENH.acid.legend.r; let n = 0;
      for (const o of s.foes) { if (!o.alive || o === f) continue; const dx = o.x - f.x, dz = o.z - f.z; if (dx * dx + dz * dz > r2) continue; o.acid = Math.max(o.acid | 0, f.acid); o.acT = Math.max(o.acT || 0, f.acT); if (++n >= 12) break; }
      if (n) emit(s, { t: 'acidSpread', x: f.x, z: f.z, r: ENH.acid.legend.r });
    }
    if (s.endless && s.endless.bld && s.endless.fx && !turnContext(s).noFx) {
      fxDeath(s, f, by);   // 작렬 Lv5 유폭 · 빙결 Lv5 번지는 얼음 · 기름불(작렬 + 화염병)
      if (s.endless.fx.cure) cureKill(s, f);   // 치료(24절)
      if (opponentBehavior(f.kind) === 'heavy' && s.endless.fx.acid) acidPool(s, f.x, f.z);   // 산성 웅덩이(부식 Lv10)
    }
    chargeHero(s, 0.01);
    // 펫 '기운 내': 처치마다 확률로 영웅 게이지 +PET_CHEER
    // 무한모드는 한 번 차면 PET_CHEER_CD초 쉰다(처치가 아주 잦아 스킬이 거의 늘 켜져 있었다 — 쉬는 동안은 굴리지도 않는다). 캠페인은 그대로
    const pc = s.hero ? petBy(s, 'cheer') : null;
    const bldCheer = !!(s.endless && s.endless.bld);   // 쉬는 시간·작은 몫은 개편 판만(앞 단계 판의 지문 그대로)
    if (pc && !(bldCheer && pc.cdT > s.t)) {
      const p = petPr(s, pc);
      if (pc.avg) chargeHero(s, PET_CHEER * p);
      else if (rand(pc) < p) { pc.procs++; chargeHero(s, (bldCheer ? PET_CHEER_E : PET_CHEER) * (s.res ? petOver(s, pc) : 1)); if (bldCheer) pc.cdT = s.t + PET_CHEER_CD; emit(s, { t: 'pet', fx: 'cheer', x: f.x, z: f.z }); }
    }
    return true;
  }

  function hitBossBonus(s, dmg, by = '?', tag) {
    const b = s.boss;
    if (!b || b.hp <= 0) return 0;
    const d = Math.min(dmg, b.bonus);
    if (d <= 0) return 0;
    dmgLog(s, tag || by, Math.min(d, b.hp));
    b.bonus -= d;
    b.hp -= d;
    b.hitT = s.t;
    return d;
  }

  function kingPats(b, ph) {
    const sp = b.all.filter((k) => bossPatternBehavior(k) !== 'slam');
    return sp.slice(Math.max(0, ph - 1), ph + 1);
  }

  // First pattern ID of a behavior kind in a boss list; params/cooldowns stay keyed by that content ID.
  const patIn = (list, kind) => list?.find((k) => bossPatternBehavior(k) === kind);
  const patKey = (b, kind) => patIn(b?.all, kind) ?? basePattern(kind);

  function patCd(s, b, k) {
    const P = BOSS_PAT[k];
    const base = upOf(b, k) & 1 && P.cd2 ? P.cd2 : P.cd;
    return Math.max(P.cd * BUILD.bossPat.cdFloor, base * rageCd(s));
  }

  function patSay(s, b, k) {
    if (b.seen.includes(k)) return;
    b.seen.push(k);
    const u = upOf(b, k);
    emit(s, { t: 'bossPat', k, up: u, name: BOSS_PAT[k].name + (u ? ' ' + '+'.repeat(u === 3 ? 2 : 1) : ''), text: u && BOSS_PAT_UPTEXT[k] ? [1, 2].filter((x) => u & x).map((x) => BOSS_PAT_UPTEXT[k][x]).join(' · ') : BOSS_PAT[k].text() });
  }

  function kingPhase(s, b) {
    const th = BUILD.bossPat.phase;
    let ph = 0;
    for (const x of th) if (b.hp < b.max * x) ph++;
    if (ph <= (b.ph | 0)) return;
    const before = b.pat.slice();
    b.ph = ph;
    b.pat = kingPats(b, ph);
    const P = BUILD.bossPat;
    b.calm = P.calm;
    const fresh = b.pat.filter((k) => !before.includes(k));
    if (fresh.some((k) => { const kind = bossPatternBehavior(k); return kind === 'barrage' || kind === 'wall'; })) b.holdSlam = b.t + P.calm + P.first + 1.2;   // 독침·장벽은 내려찍기 예고 중에는 못 시작한다 — 새 패턴이 제때 보이게 바탕 내려찍기를 잠깐 미룬다
    for (const k of fresh) {
      if (BOSS_PAT[k].cd) b.pcd[k] = P.calm + P.first;
      if (bossPatternBehavior(k) === 'wide-slam') { b.nSlam = 1; b.slamCd = Math.min(b.slamCd, P.calm + P.first); }
    }
    emit(s, { t: 'bossPhase', ph, pat: b.pat.slice(), fresh });
  }

  function bossPatUpdate(s, R, b) {
    // boss.pattern: delay(sec) pushes back every active pattern cooldown; it cannot fire a pattern.
    if (hasBattleSlot(s,'boss.pattern')) runActionSlot(s,'boss.pattern',{time:s.t,phase:b.ph??0,hp:b.hp,patterns:Object.freeze(b.pat.slice())},{
      delay:sec=>{ commandAmount(sec,'boss pattern delay'); for (const k of b.pat) if (b.pcd[k] != null) b.pcd[k] += sec; },
    });
    const q = s.squad;
    if (b.calm > 0) b.calm -= DT;
    const chill = bossChill(s, b);
    for (const k of b.pat) if (b.pcd[k] > 0) { const kind = bossPatternBehavior(k); if (kind !== 'roll' && kind !== 'spray') b.pcd[k] -= DT * chill; }   // 길의 것 둘은 아래에서 따로 센다(72절: 캠페인은 패턴으로 든다)
    // 독침 세례: n발을 gap초마다 — 던지는 그때 분대가 선 자리에
    const vk = patKey(b, 'barrage'), vOn = patIn(b.pat, 'barrage');
    if (b.vol) {
      b.vol.t -= DT;
      if (b.vol.t <= 0 && !b.slam) {
        const V = BOSS_PAT[vk], T = SPIT_T + 0.2, u = upOf(b, vk);
        const sp = { id: allocateBattleId(s), x: q.x, z: q.z, sx: b.x, sz: b.z - 1, t: T, T, boss: 1 };
        if (u & 2) sp.r = SPIT_R * V.r2;   // 범위 확대: 떨어지는 폭이 넓다
        s.spits.push(sp);
        emit(s, { t: 'spitFire', x: b.x, z: b.z, boss: true });
        b.vol.n--;
        b.vol.t = u & 1 ? V.gap2 : V.gap;
        if (b.vol.n <= 0) b.vol = null;
      }
    } else if (vOn !== undefined && b.pcd[vOn] <= 0 && !b.slam && b.slamCd > 1 && patFree(b)) {
      b.vol = { n: upOf(b, vOn) & 2 ? BOSS_PAT[vOn].n2 : BOSS_PAT[vOn].n, t: 0 };
      b.pcd[vOn] = patCd(s, b, vOn);
      b.ps = b.t;
      patSay(s, b, vOn);
    }
    // 돌진(93절 — 예전 42절의 '1.5초 서 있다 2m 뛰기'는 공짜로 쏘는 때였다): 분대가 선 칸을 겨누고(warn — 비키는 데 드는 시간이 길면 공정성 규칙 P14만큼 늘린다,
    //   주황 띠) → dash초 동안 그 칸을 따라 분대 앞까지 들이받는다. 못 막으면 보스는 그대로 분대 앞에 남는다(넉백 BOSS_KNOCK으로 떼어 낸다):
    //   끝에 분대 중심이 띠(± SLAM_EDGE·R) 안이면 받힘 — 병력 hit(바닥 BOSS_FLOOR.charge) · 곧바로 붙는다. 비켰으면 빗나감 — 분대 바로 앞(near m)에서 miss초 비틀거린 뒤 붙으러 온다.
    //   겨누는 동안 최대 체력의 block을 깎으면 막는다 — push m 뒤로 밀려나 blockStun초 비틀(되돌아간다)
    const reach = q.z + 0.55 * R + b.r * 0.6;
    const ck = patKey(b, 'dash'), cOn = patIn(b.pat, 'dash'), CH = BOSS_PAT[ck];
    if (b.dash) {
      b.dash.t -= DT;
      if (!b.dash.go && b.dash.need > 0 && b.dash.hp0 - b.hp >= b.dash.need) {   // 42절: 겨누는 동안 보스를 세게 쏘면 돌진을 막는다 — 비틀거린다
        b.dash = null;
        b.stun = CH.blockStun;
        b.z += CH.push;
        emit(s, { t: 'bossBlock', x: b.x, z: b.z, stun: CH.blockStun });
      } else if (!b.dash.go) {
        if (b.dash.t <= 0) { b.dash.go = true; b.dash.t = CH.dash; b.dash.zs = b.z; emit(s, { t: 'bossCharge', x: b.x, z: b.z, x0: b.dash.x0, x1: b.dash.x1 }); }
      } else {
        const k = 1 - Math.max(0, b.dash.t) / CH.dash;
        b.z = Math.max(reach, b.dash.zs + (reach - b.dash.zs) * k);
        b.x += (b.dash.bx - b.x) * Math.min(1, 12 * DT);
        if (b.dash.t <= 0) {
          const d = b.dash;
          b.dash = null;
          if (slamHits(q.x, R, d)) {   // 받힘: 보스가 분대에 붙는다(다음 틱 clash)
            b.z = reach;
            emit(s, { t: 'bossRam', x: q.x, z: q.z, hit: true, x0: d.x0, x1: d.x1 });
            lose(s, bossLoss(s, Math.ceil(CH.hit * q.n) + 1, 'charge'), 'boss', q.x, q.z, 'charge');
          } else {   // 빗나감: 분대 바로 앞에서 비틀 → 붙으러 온다
            b.z = reach + CH.near;
            b.stun = CH.miss;
            emit(s, { t: 'bossRam', x: b.x, z: b.z, hit: false, x0: d.x0, x1: d.x1 });
          }
        }
      }
    } else if (cOn !== undefined && b.pcd[cOn] <= 0 && !b.slam && b.z - reach > CH.minD && patFree(b)) {
      const ln = lanes(3);
      let idx = 0;
      for (let i = 0; i < 3; i++) if (q.x >= ln[i].x0) idx = i;
      let x0 = ln[idx].x0, x1 = ln[idx].x1;
      if (upOf(b, cOn) & 2) { x0 = Math.max(-ROAD, x0 - CH.ext2); x1 = Math.min(ROAD, x1 + CH.ext2); }   // 범위 확대: 띠가 칸 경계를 넘는다
      const warn = Math.max(CH.warn, slamFairWarn(q.x, q.vx, R, x0, x1, (2 * ROAD) / 3));
      b.dash = { t: warn, T: warn, go: false, x0, x1, z0: b.z, bx: clamp((ln[idx].x0 + ln[idx].x1) / 2, -2.5, 2.5), hp0: b.hp, need: CH.block * b.max };
      b.pcd[cOn] = patCd(s, b, cOn);
      {   // 42절: 질주 좀비가 보스와 함께 몰려온다(보스 앞을 가린다 — 막으려면 뚫고 보스를 쏴야 한다)
        const n = upOf(b, cOn) & 2 ? CH.n2 : CH.n;
        const hp = Math.max(1, Math.round(CH.hp * SUMMON_HP * dps(s.bossRef, 0, s.refFire || 0) * (s.refMul || 1)));
        for (let i = 0; i < n; i++) {
          const x = clamp(b.x - 3 + (6 * (i + 0.5)) / n + (rand(s) - 0.5) * 0.6, -EDGE, EDGE);
          s.foes.push({ id: allocateBattleId(s), kind: 'runner', x, z: b.z - 1.5 - rand(s) * 1.5, hp, max: hp, alive: true, awake: true, hitT: -9, cd: 0, seed: (rand(s) * 1000) | 0, ...FOE_BASE.runner, home: 0, homeDist: 0, charge: 1 });
        }
        emit(s, { t: 'summon', n, charge: true });
      }
      b.ps = b.t;
      emit(s, { t: 'bossChargeWarn', x: b.x, z: b.z, warn, x0, x1 });
      patSay(s, b, cOn);
    }
    // 83절 길의 것을 쓰는 보스(개편 판 13 · 18구간부터 — 패턴 배정과 따로 얹는다): 드럼통 굴리기 · 불 뿌리기
    const eSeg = s.endless && s.endless.bld ? s.endless.seg : 0, TR = TRAP3;
    const rk = patKey(b, 'roll'), fk = patKey(b, 'spray');
    const rollOn = s.endless ? eSeg >= TR.bossRoll.from && knS(s, rk) : patOn(b, 'roll'), fireOn = s.endless ? eSeg >= TR.bossFire.from && knS(s, fk) : patOn(b, 'spray');   // 72절: 캠페인은 패턴으로(cycBoss)
    if (rollOn && !b.slam && patFree(b)) {
      if (b.pcd[rk] == null) b.pcd[rk] = TR.bossRoll.first;
      b.pcd[rk] -= DT;
      if (b.pcd[rk] <= 0 && b.z - q.z > 12) {
        b.pcd[rk] = TR.bossRoll.cd * rageCd(s); b.ps = b.t;
        for (let i = 0; i < TR.bossRoll.n; i++) { const x = ((i % 3) - 1) * (2 * ROAD) / 3; spawnProp(s,{ id: allocateBattleId(s), kind: 'drum', x0: x - 0.45, x1: x + 0.45, z: b.z - 2 - i * 1.5, hp: 5, max: 5, alive: true, hitT: -9, roll: TR.roll.v }); }
        emit(s, { t: 'bossRoll', x: b.x, z: b.z, n: TR.bossRoll.n });
        patSay(s, b, rk);
      }
    }
    if (fireOn && !b.slam && patFree(b)) {
      if (b.pcd[fk] == null) b.pcd[fk] = TR.bossFire.first;
      b.pcd[fk] -= DT;
      if (b.pcd[fk] <= 0) {
        const F = TR.bossFire;
        b.pcd[fk] = F.cd * rageCd(s); b.ps = b.t;
        const x = (q.x < LANE_X[0] ? -1 : q.x < LANE_X[1] ? 0 : 1) * (2 * ROAD) / 3;   // 분대가 선 칸의 가운데
        spawnFlame(s,{ id: allocateBattleId(s), x, z: q.z + 1, w: F.w, len: F.len, d: 0, t: F.T + F.warn, T: F.T + F.warn, lv: 0, src: 'road', road: 1, arm: s.t + F.warn });
        emit(s, { t: 'bossFire', x, z: q.z, warn: F.warn });
        patSay(s, b, fk);
      }
    }
    // 좀비 장벽: 길을 가로지르는 졸개 줄, 빈틈 하나(분대에서 먼 쪽 절반 안 — 걸어서 닿는 거리)
    const lOn = patIn(b.pat, 'wall');
    if (lOn !== undefined && b.pcd[lOn] <= 0 && !b.slam && b.z - q.z > 10 && patFree(b)) {
      const L = BOSS_PAT[lOn];
      b.pcd[lOn] = patCd(s, b, lOn);
      b.ps = b.t;
      const hp = Math.max(1, Math.round(L.hp * SUMMON_HP * dps(s.bossRef, 0, s.refFire || 0) * (s.refMul || 1)));
      const gx = clamp(q.x + (q.x > 0 ? -1 : 1) * (2 + rand(s) * 2.5), -EDGE + L.gap / 2, EDGE - L.gap / 2);
      const z = Math.max(q.z + 0.55 * R + 7, b.z - 2.5);
      // 범위 확대: 줄 둘(뒤 줄은 row2 m 뒤), 뒤 줄의 빈틈은 앞 줄 빈틈의 옆 칸(가운데 쪽으로 한 칸 — 빈틈 폭은 그대로)
      const rows = upOf(b, lOn) & 2 ? [[z, gx], [z + L.row2, clamp(gx + (gx > 0 ? -1 : 1) * (2 * ROAD) / 3, -EDGE + L.gap / 2, EDGE - L.gap / 2)]] : [[z, gx]];
      let n = 0;
      for (const [rz, rx] of rows) for (let i = 0; i < L.n; i++) {
        const x = -ROAD + 0.6 + (i * (2 * ROAD - 1.2)) / (L.n - 1);
        if (Math.abs(x - rx) < L.gap / 2) continue;
        const f = { id: allocateBattleId(s), kind: 'grunt', x, z: rz + rand(s) * 0.6, hp, max: hp, alive: true, awake: true, hitT: -9, cd: 0, seed: (rand(s) * 1000) | 0, ...FOE_BASE.grunt, home: 0, homeDist: 0, line: 1 };
        s.foes.push(f);
        n++;
      }
      emit(s, { t: 'summon', n, line: true });
      patSay(s, b, lOn);
    }
  }

  function bossLoss(s, a, k) {
    if (!s.endless || !s.endless.bld || !(s.bossRef > 0)) return a;
    return Math.max(a, Math.ceil(BOSS_FLOOR[k] * s.bossRef));
  }

  function fxBossK(s, bo, F) {
    if (!F) return 1;
    let k = 1;
    if (F.pierce >= 3) k *= 1 + FX_BOSS.pierce * awk(F.pierce);
    if (F.frost >= 3 && bo.slowT > s.t) k *= 1 + FX_BOSS.frost * awk(F.frost);
    return k;
  }

  function bossUpdate(s, R) {
    const q = s.squad;
    const b = s.boss;
    const p = s.params;
    if (b.hp <= 0 && s.endless) {
      const first=!b.dead;
      if (first) { b.dead=true; b.slam=null; }
      finishEndlessBoss(s,b,first);
      return;
    }
    if (b.hp <= 0) {
      if (s.phase !== 'won') {
        finishBattle(s, 'won');
        recordBossTime(s, b.t);
        petEnd(s);
        emit(s, { t: 'bossDead', x: b.x, z: b.z });
        emit(s, { t: 'win' });
      }
      return;
    }
    b.t += DT;
    if (!b.enraged && b.hp < b.max * 0.5) { b.enraged = true; emit(s, { t: 'enrage' }); }
    if (b.king && b.pat) kingPhase(s, b);
    // 분대 쪽으로 천천히 따라온다(피하면 한동안 총알이 덜 맞는다)
    const d = q.x - b.x;
    const m = BOSS_TRACK * DT;
    b.x = clamp(b.x + (d > m ? m : d < -m ? -m : d), -2.5, 2.5);
    const reach = q.z + 0.55 * R + b.r * 0.6;
    // 넉백 뒤 비틀거리는 동안(개편 판): 걷지도 찍지도 않는다
    if (b.stun > 0) { b.stun -= DT; if (b.stun > 0) return; b.stun = 0; }
    const hold = !!b.dash;   // 돌진을 겨누는 동안은 멈춰 서고, 들이받는 동안은 돌진이 자리를 정한다(93절)
    if (b.z > reach) {
      if (!hold) b.z = Math.max(reach, b.z - b.walk * (b.enraged ? 1.25 : 1) * bossChill(s, b) * DT);
    } else if (!b.clash && !(b.dash && b.dash.go)) {   // 93절: 들이받는 중이면 돌진이 끝을 정한다(받힘이면 다음 틱에 붙는다)
      b.clash = true;
      b.touch = 1;   // 74절: 이번 보스전에 한 번이라도 붙었나(bossClear.touch — 기록용)
      b.slam = null;
      b.clashCd = 0.3;
      b.clashHp = b.hp;
      emit(s, { t: 'clash' });
    }
    if (b.clash) {
      // 넉백(개편 판 보스): 붙은 뒤 최대 체력의 BOSS_KNOCK.hp를 깎으면 뒤로 튕겨 나간다
      if (b.pat && b.clashHp - b.hp >= BOSS_KNOCK.hp * b.max) {
        b.clash = false;
        b.dash = null;
        b.z = reach + BOSS_KNOCK.dist;
        b.stun = BOSS_KNOCK.stun;
        emit(s, { t: 'bossKnock', x: b.x, z: b.z, stun: BOSS_KNOCK.stun });
        return;
      }
      b.clashCd -= DT;
      if (b.clashCd <= 0) {
        b.clashCd = 0.5;
        emit(s, { t: 'stomp', x: b.x, z: b.z });
        lose(s, bossLoss(s, Math.ceil(0.12 * q.n) + 1, 'stomp'), 'boss', undefined, undefined, 'stomp');
      }
      return;
    }
    // 내려찍기
    if (b.slam) {
      b.slam.t -= DT;
      if (b.slam.t <= 0) {
        const hit = slamHits(q.x, R, b.slam);
        emit(s, { t: 'slam', x0: b.slam.x0, x1: b.slam.x1, hit });
        if (hit) lose(s, bossLoss(s, Math.ceil(SLAM_HIT * q.n), 'slam'), 'boss', q.x, q.z, 'slam');
        const one = !b.slam.wide && !b.slam.dbl;
        const wide1 = b.slam.wide && !b.slam.w2 ? b.slam.safe : -1;
        b.slam = null;
        b.slamCd = p.slamEvery * (b.enraged ? 0.8 : 1) * rageCd(s) * (specialsOn(b) >= 2 ? BUILD.bossPat.slam2 : 1);   // 대왕: 특수 패턴이 둘 켜진 동안 바탕 내려찍기는 느리게
        const slamK = patKey(b, 'slam'), wk = patIn(b.pat, 'wide-slam');
        if (one && (patOn(b, 'double-slam') || (patOn(b, 'slam') && upOf(b, slamK) & 1))) { b.slamCd = BOSS_PAT[slamK].then; b.dblNext = 1; }   // 내려찍기 간격 강화(예전 연속 내려찍기): 곧바로 지금 선 칸을 한 번 더
        else if (wide1 >= 0 && wk !== undefined && upOf(b, wk) & 2) { b.slamCd = BOSS_PAT[wk].then2; b.wide2 = 2 - wide1; }   // 넓은 내려찍기 범위 강화: 안전 칸이 반대쪽으로 옮겨 한 번 더
      }
    } else {
      b.slamCd -= DT * bossChill(s, b);
      // 개편 판 패턴: 독침이 날아가는 동안·돌진 숨 고르기 중에는 내려찍지 않는다(피할 곳이 남게)
      const busy = b.pat && (b.vol || s.spits.some((sp) => sp.t > 0) || b.dash || b.calm > 0 || b.holdSlam > b.t);
      if (b.slamCd <= 0 && !busy) {
        const dbl = !!b.dblNext;
        b.dblNext = 0;
        const w2 = b.wide2 != null ? b.wide2 : -1;
        b.wide2 = null;
        const slamK = patKey(b, 'slam'), wk = patIn(b.pat, 'wide-slam');
        const wide = !dbl && wk !== undefined && (w2 >= 0 || upOf(b, wk) & 1 || ((b.nSlam = (b.nSlam | 0) + 1) % 2 === 0));   // 간격 강화면 매번
        const parts = wide || p.slamThird ? 3 : 2;
        const ln = lanes(parts);
        let idx = 0;
        for (let i = 0; i < parts; i++) if (q.x >= ln[i].x0) idx = i;
        let x0, x1, pad = 0;
        let safe = -1;
        if (wide) {   // 넓은 내려찍기: 세 칸 중 가장자리 한 칸만 남기고(분대에서 먼 쪽이 될 수도 있다 — 무작위). 범위 강화의 둘째는 반대쪽이 안전
          safe = w2 >= 0 ? w2 : rand(s) < 0.5 ? 0 : 2;
          x0 = ln[safe === 0 ? 1 : 0].x0; x1 = ln[safe === 0 ? 2 : 1].x1; pad = BOSS_PAT[wk].pad;
          patSay(s, b, wk);
        } else {
          if (!dbl && rand(s) < SLAM_OTHER) idx = (idx + 1 + Math.floor(rand(s) * (parts - 1))) % parts;
          x0 = ln[idx].x0; x1 = ln[idx].x1;
          if (patOn(b, 'slam') && upOf(b, slamK) & 2) { x0 = Math.max(-ROAD, x0 - BOSS_PAT[slamK].ext); x1 = Math.min(ROAD, x1 + BOSS_PAT[slamK].ext); }   // 범위 강화: 띠가 칸 경계를 넘는다
          if (dbl) patSay(s, b, patIn(b.pat, 'double-slam') ?? slamK);
          else if (b.pat && b.all && b.all.length === 1 && bossPatternBehavior(b.all[0]) === 'slam') patSay(s, b, b.all[0]);
        }
        // 공정성(P14): 피하는 데 드는 이동이 길면 예고를 늘린다(옆 칸 회피는 WARN_MIN, 한 칸 넘게면 이동 시간 + REACT_FAR).
        // 반대쪽으로 움직이던 분대는 멈추고 돌아서는 시간도 더한다(3단계)
        const need = slamFairWarn(q.x, q.vx, R, x0, x1, (2 * ROAD) / parts);
        const warn = Math.max(p.slamWarn, need) + pad;
        b.slam = { x0, x1, t: warn, T: warn };
        if (wide) { b.slam.wide = 1; b.slam.safe = safe; if (w2 >= 0) b.slam.w2 = 1; }
        if (dbl) b.slam.dbl = 1;
        emit(s, { t: 'slamWarn', x0, x1, warn });
      }
    }
    if (b.pat) bossPatUpdate(s, R, b);
    // 졸개 소환
    if (s.L >= UNLOCK.summon) {
      b.summonCd -= DT;
      if (b.summonCd <= 0 && b.z - q.z > 9) {
        b.summonCd = 5.5 * rageCd(s);
        const m = Math.min(8, 3 + Math.floor(s.L / 5));
        const hp = SUMMON_HP * dps(s.bossRef, 0, s.refFire || 0) * (s.refMul || 1);
        // L4+: 둘은 길 양 가장자리를 따라 달려와 마지막에 파고드는 질주 좀비(정면 사격에 늦게 들어온다 — 막으려면 옆으로 가서 쏴야 한다)
        const flank = s.L >= UNLOCK.runner ? 2 : 0;
        for (let i = 0; i < m; i++) {
          const side = i < flank;
          const f = side
            ? { id: allocateBattleId(s), kind: 'runner', x: (i % 2 ? -1 : 1) * (4.4 + rand(s) * 0.2), z: q.z + 0.55 * R + SUMMON_FLANK_Z + rand(s) * 3, hp: Math.max(1, Math.round(hp * SUMMON_FLANK_HP)), max: 0, alive: true, awake: true, hitT: -9, cd: 0, seed: (rand(s) * 1000) | 0, ...FOE_BASE.runner, home: 4.5, homeDist: 4, flank: true }
            : { id: allocateBattleId(s), kind: 'grunt', x: clamp(b.x + (rand(s) - 0.5) * 7, -4.4, 4.4), z: Math.max(q.z + 0.55 * R + 5, b.z - 2 - rand(s) * 3), hp: Math.max(1, Math.round(hp)), max: 0, alive: true, awake: true, hitT: -9, cd: 0, seed: (rand(s) * 1000) | 0, ...FOE_BASE.grunt };
          f.max = f.hp;
          s.foes.push(f);
        }
        emit(s, { t: 'summon', n: m });
      }
    }
  }

  function elites81(s) {
    const q = s.squad, K = TRAP3;
    for (const f of s.foes) {
      if (!f.alive || !f.awake || !f.elite) continue;
      const kind = eliteBehavior(f.elite);
      if (kind === 'burrow' && !f.up) {   // 83절 땅굴 좀비: 곧게 기어 오다 분대 rise m 앞에서 warn초 들썩이고 튀어나온다
        const M = K.mole;
        if (f.mx == null) f.mx = f.x;
        f.x = f.mx;
        if (f.riseT == null && f.z - q.z < Math.max(M.rise, ((q.vz || s.speed || 10) + (f.spd || 0)) * (M.warn + 0.25))) { f.riseT = s.t + M.warn; emit(s, { t: 'moleWarn', x: f.x, z: f.z, warn: M.warn }); }   // 들썩임이 분대 앞 rise m(빠르면 warn + 0.25초 거리)에서
        else if (f.riseT != null && s.t >= f.riseT) {
          f.up = 1;
          emit(s, { t: 'moleUp', x: f.x, z: f.z, r: M.r });
          const R = radiusFor(s);
          f.z = Math.max(f.z, q.z + SQUAD_DEPTH * R * 0.5 + 0.5);   // 분대 바로 앞에서 튀어나온다
          if (q.n > 0 && Math.abs(f.x - q.x) < hitHalf(R) + M.r) lose(s, Math.max(1, Math.round(q.n * M.hit)), 'mole', f.x, f.z);
        }
        continue;
      }
      if (kind === 'heal') { for (const o of s.foes) if (o !== f && o.alive && o.hp < o.max && Math.abs(o.x - f.x) < K.heal.r && Math.abs(o.z - f.z) < K.heal.r) o.hp = Math.min(o.max, o.hp + o.max * K.heal.v * DT); }
      else if (kind === 'fire') {
        f.slowT = 0; f.freezeT = 0;
        if (!(f.fzT > s.t) && f.z - q.z < 40 && (!s.flames || s.flames.length < 40)) { f.fzT = s.t + K.firez.every; spawnFlame(s,{ id: allocateBattleId(s), x: f.x, z: f.z, w: K.firez.w, len: K.firez.len, d: 0, t: K.firez.T, T: K.firez.T, lv: 0, src: 'road', road: 1, bit: 1 }); }   // 자취는 첫 hit 없이 초당만
      } else if (kind === 'freeze' && s.flames && inFireAt(s, f.x, f.z)) { f.elite = undefined; meshAdd(s, 'thaw', f.x, f.z); emit(s, { t: 'shatter', x: f.x, z: f.z, r: 1.2, k: 1 }); }
    }
  }

  function pushFoeByWind(foe, delta) {
    if (opponentBehavior(foe.kind) !== 'ranged') foe.x = clamp(foe.x + delta, -4.6, 4.6);
  }

  function clearForSegmentTransition(s) {
    for(const f of s.foes)f.alive=false;
    s.spits=[];
  }

  function disruptByHorn(foe, displacement, now, stun) {
    if(!(foe.elite && eliteBehavior(foe.elite) === 'steal')){foe.z+=displacement;foe.pushT=now+0.6;}
    foe.holdT=now+stun;
    if(foe.lp===1||foe.lp===2)foe.lp=3;
  }

  function stunBoss(boss, seconds) {
    boss.stun=Math.max(boss.stun||0,seconds);
  }

  function markSawContact(foe, id) {
    const saws=foe.sawB||(foe.sawB=[]);
    if(saws.includes(id))return false;
    saws.push(id);
    return true;
  }

  function pushTarget(target, dx, dz, pushUntil) {
    if (dx) target.x += dx;
    target.z += dz;
    if (pushUntil !== undefined) target.pushT=pushUntil;
  }

  function blastPushTarget(target, dx, dz, pushUntil) {
    target.x=clamp(target.x+dx,-4.6,4.6);
    target.z+=dz;
    target.pushT=pushUntil;
  }

  function frostTarget(target, until, now) {
    if (now !== undefined && !(target.slowT>now)) target.slowFrom=now;
    target.slowT=until;
  }

  function acidTarget(target, stacks, until) {
    target.acid=stacks;
    if(until!==undefined)target.acT=until;
  }

  function acidPoolCooldown(target, until) {
    target.acP=until;
  }

  function bossProjectileBase(state, boss, damage) {
    dmgLog(state,'gun',Math.min(damage,Math.max(0,boss.hp)));
    boss.hp-=damage;
  }

  function bossProjectileFlash(boss, time) {
    boss.hitT=time;
  }

  function thawTarget(foe) { foe.slowT=0;foe.freezeT=0; }
  // B04-owned target status commands requested by B02/B05 (same values, same call positions).
  function stunFoe(foe,until) { foe.stunT=until; }
  function counterPush(foe,z,until) { foe.z=z; foe.holdT=until; if (foe.lp === 1 || foe.lp === 2) foe.lp = 3; }
  function markTarget(target,until) { target.markT=until; }
  function clearAcid(foe) { foe.acid=0; }

  function consumePush(foe) { foe.pushT=0; }

  function facilityBossDamage(s,boss,damage,id) {
    // Facility shots intentionally bypass the per-frame boss bonus budget.
    dmgLog(s,id,Math.min(damage,boss.hp));
    boss.hp-=damage;
    boss.hitT=s.t;
  }

  function bossAcidDamage(s,boss,damage) {
    dmgLog(s,'acid',Math.min(damage,boss.hp));
    boss.hp-=damage;
    boss.hitT=s.t;
  }

  return Object.freeze({stunFoe,counterPush,markTarget,clearAcid,thawTarget,bossAcidDamage,facilityBossDamage,consumePush,pushFoeByWind,clearForSegmentTransition,disruptByHorn,stunBoss,markSawContact,pushTarget,blastPushTarget,frostTarget,acidTarget,acidPoolCooldown,bossProjectileBase,bossProjectileFlash, legacyBossBonus, enterArena, foesUpdate, leapStep, thiefDrain, bombBlast, spitEscape, spitsUpdate, eliteDeath, cartBlast, hitFoe, hitBossBonus, kingPats, patCd, patSay, kingPhase, bossPatUpdate, bossLoss, fxBossK, bossUpdate, elites81});
}
