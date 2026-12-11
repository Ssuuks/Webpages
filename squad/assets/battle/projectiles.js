import {allocateBattleId} from './state.js';
import {clamp, overlap} from '../kernel/math.js';
import {DT} from '../kernel/contracts.js';
import {rand} from '../kernel/rng.js';
import {runBattleSlot,turnContext} from './turn-context.js';

// B02 rule execution. Bound once at the composition root; no reverse import into core.
export function createProjectiles(rules, ports) {
  const {catalog, eliteBehavior, BOSS_HIT, BUILD, BULLET_RANGE, BULLET_SPEED, COMBOS, ENH, FX_CHAIN, FX_CHAIN_MAX, FX_HEAT, FX_NEW, OBSTACLES, PET_CRIT, PET_FAR, PET_FAR_AVG, PET_WIDE, PET_WIDE_AVG, PHYS, PIERCE_MAX, RELICS, VOLLEY_HZ, WEAPON, comboV, enhStr, facilitySupplyRate, fx2Val, fxVal, gunVal, legK}=rules;
  const {stunFoe, bossAcidDamage, incrementProc, pushTarget,blastPushTarget,frostTarget,acidTarget,acidProp,acidPoolCooldown,bossProjectileBase,bossProjectileFlash,blastWorld, bldOf, cellShot, chargeHero, comboK, comboOn, openCureWindow, creditCure, tickBolt, spawnFlame, dmgLog, doorMul, emit, enhN, enhV, fxBossK, fxOf, fxV, gain, heroDmg, heroRange, hitBossBonus, hitFoe, hitProp, inFire, legK2, legKs, legOn, meshAdd, mkMuzzleZ, petBy, petOver, petPr, physOf, relicOn, shieldMul, shutOpen}=ports;
  const ammo = new Map(catalog.list('ammo').map(({id,data})=>[id.slice('ammo:'.length),data]));
  const weapons = new Map(catalog.list('weapon').map(({id,data})=>[id.slice('weapon:'.length),data]));

  function gunOf(s) {
    const B = s && s.endless && s.endless.bld;
    if (!B) return null;
    const id = weapons.has(B.gt) ? B.gt : 'rifle';
    const {pattern, upgradeCurve} = weapons.get(id);
    const lv = (B.gl && B.gl[id]) || 1;
    const v = { ...gunVal(upgradeCurve, lv) };
    const r = enhV(s, id, 'r'), ln = enhN(s, id, 'l'), lk = legK(ln);
    if (pattern === 'uniform') {
      if (r) v.hz = Math.round(v.hz * (1 + (ENH.rifle.rare.v - 1) * r) * 1000) / 1000;
      void ln; void lk;   // 34절: 소총 전설은 '집중 사격'(hitFoe)
    } else if (pattern === 'pellets') {
      if (r) { v.spread += ENH.shotgun.rare.v * r; v.pel *= 1 + (ENH.shotgun.rare.pel - 1) * r; }
      // 34절: 산탄총 전설은 '밀쳐내기'(총알이 좀비를 맞힐 때)
    } else {
      if (r) v.aim += ENH.marksman.rare.v * r;
      // 34절: 저격총 전설은 '처형'(hitFoe)
    }
    return { id, lv, v };
  }

  function dps(n, tier = 0, fireLv = 0) {
    if (n <= 0) return 0;
    return 6 * Math.pow(n, 0.8) * WEAPON[clamp(tier, 0, WEAPON.length - 1)] * (1 + 0.05 * fireLv);   // 캠페인 단계는 3을 넘지 않는다(값 그대로)
  }

  function volleySize(n) { return Math.min(12, 2 + Math.floor(Math.sqrt(Math.max(1, n)))); }

  function gunAims(s, R, gv, k) {
    const q = s.squad, out = [], used = new Set(), z0 = mkMuzzleZ(q, R), sl = gv.slope || Infinity;
    const cand = [];
    for (const f of s.foes) if (f.alive && f.z > q.z + 0.5 && f.z - q.z <= gv.range && Math.abs(f.x - q.x) <= R + gv.aim && Math.max(0, Math.abs(f.x - q.x) - R) <= sl * (f.z - z0)) cand.push(f);
    cand.sort((a, c) => c.hp - a.hp || a.id - c.id);
    for (const f of cand) { if (out.length >= k) break; if (!used.has(f.id)) { used.add(f.id); out.push({ x: f.x, z: f.z, id: f.id }); } }
    const bo = s.boss;
    while (out.length < k) {
      if (bo && bo.hp > 0 && bo.z - q.z <= gv.range) out.push({ x: clamp(bo.x + (out.length % 2 ? 0.5 : -0.5) * (out.length > 0 ? 1 : 0), bo.x - BOSS_HIT + 0.1, bo.x + BOSS_HIT - 0.1), z: bo.z - 1, id: 0 });
      else out.push({ x: q.x + (out.length === 0 ? 0 : (out.length % 2 ? 0.6 : -0.6)), z: null, id: 0 });
    }
    return out;
  }

  function fire(s, R) {
    const q = s.squad;
    if (q.n <= 0) return;
    const FXR = s.endless && s.endless.bld && s.endless.fx && s.endless.fx.rapid ? fx2Val('rapid', s.endless.fx.rapid) : null;   // 속사(개편 판): 쏘는 속도·보스 피해·과열
    if (FXR && FXR.heat > 1) {
      const engaged = !!s.boss || s.foes.some((f) => f.alive && f.z > q.z && f.z - q.z < BULLET_RANGE);
      q.heat = engaged ? (enhN(s, 'rapid', 'l') ? Math.max(q.heat || 0, FX_HEAT) : q.heat || 0) + DT : 0;   // 전설 강화 '즉시 과열': 맞서자마자 과열
    } else if (q.heat) q.heat = 0;
    let rateK = FXR ? FXR.rate : 1;
    const rr = enhV(s, 'rapid', 'r'), fr = enhV(s, 'flame', 'r');
    if (rr && q.rushT > s.t) rateK *= 1 + (ENH.rapid.rare.v - 1) * rr;   // 희귀 강화 '신바람': 좀비를 잡으면 잠깐 더 빨리
    if (fr && s.flames && s.flames.some((zn) => inFire(zn, q.x, q.z))) rateK *= 1 + (ENH.flame.rare.v - 1) * fr;   // 희귀 강화 '뜨거운 기운': 불 지대 위에서 더 빨리
    if(s.raid?.facilityState)rateK*=facilitySupplyRate(s);
    q.fireAcc += DT * rateK;
    // 총 종류(개편 판 — 21절): 초당 일제 사격(hz)·발 수·퍼짐·사거리. 소총 Lv1은 예전 총과 똑같다(hz 10 · volleySize · ±(R + 0.3) · 30m)
    const G = gunOf(s), gv = G ? G.v : null;
    const HZ = gv ? gv.hz : VOLLEY_HZ;
    const per = 1 / HZ;
    while (q.fireAcc >= per) {
      q.fireAcc -= per;
      q.volley++;
      const b = !gv ? volleySize(q.n) : gv.rounds ? (q.n >= 4000 ? 3 : q.n >= 400 ? 2 : 1) : gv.pel ? Math.min(gv.pelMax, Math.round(volleySize(q.n) * gv.pel)) : volleySize(q.n);
      const hm = heroDmg(s);
      let dmg = (dps(q.n, q.tier, s.fireLv) * hm) / (HZ * b) * (gv ? gv.dmg : 1);
      const bst = gv && gv.burst && q.volley % gv.burst.every === 0 ? gv.burst : null;   // 소총 Lv5 점사: every번째 일제 사격마다 ×k
      if (bst) dmg *= bst.k;
      const A = s.ammo ? ammo.get(s.ammo) : null;
      const FX = s.endless && s.endless.fx;
      if (FX) {
        // 2단계: 출격 탄종의 약점(한 발 피해 −)은 그대로, 속사 효과의 좋은 점(화력 +)은 그 레벨만큼. 개편 판은 약점이 없다(ENDGAME.md 18.2)
        if (A && A.dmg < 1 && !s.endless.bld) dmg *= A.dmg;
        if (FX.rapid) dmg *= fxV(s, 'rapid', FX.rapid).dmg * (FXR && FXR.heat > 1 && q.heat >= FX_HEAT ? FXR.heat : 1);
      } else if (A && A.dmg) dmg *= A.dmg;
      const B = s.endless && s.endless.bld;
      if (B && B.gun) dmg *= 1 + BUILD.gun * B.gun;   // 무기 개조(옛 저장의 값만 — 총 ★로 합쳐졌다)
      const rng0 = gv ? (gv.range !== BULLET_RANGE ? gv.range : 0) : A && A.range && !(FX && s.endless.bld) ? A.range : 0;   // 탄종의 사거리(없으면 기본 — 개편 판은 약점이 없어 총의 사거리)
      const rng = heroRange(s) > 1 ? (rng0 || BULLET_RANGE) * heroRange(s) : rng0;   // 단계 4 방울 '좌표 수신'(그 id일 때만 — 아니면 그대로)
      const span = R + (gv ? gv.spread : 0.3);
      const aims = gv && gv.rounds ? gunAims(s, R, gv, b) : null;   // 저격총: 한 발마다 조준한 표적
      // 펫의 확률 효과(크리티컬은 총알마다, 멀리·넓게 쏘기는 일제 사격마다 굴린다 — 펫 전용 난수). avg면 기대값만큼 피해를 고르게 올린다
      // 여러 마리면 효과마다 그 펫이 따로 굴린다(한 마리 판은 예전과 같은 난수 순서)
      const pCrit = petBy(s, 'crit'), pFar = petBy(s, 'far'), pWide = petBy(s, 'wide');
      const ppC = pCrit ? petPr(s, pCrit) : 0;
      let far = false;
      let wide = false;
      let crits = 0;
      if (pCrit && pCrit.avg) dmg *= 1 + ppC;
      if (pFar) { const pp = petPr(s, pFar); if (pFar.avg) dmg *= s.phase === 'run' ? 1 + PET_FAR_AVG * pp : 1; else far = rand(pFar) < pp; }
      if (pWide) { const pp = petPr(s, pWide); if (pWide.avg) dmg *= 1 + PET_WIDE_AVG * pp; else wide = rand(pWide) < pp; }
      const rLeg = FXR ? enhN(s, 'rapid', 'l') : 0;
      const split = rLeg ? legK(rLeg) - 1 : FXR && FXR.evo2 && q.heat >= FX_HEAT ? 0.6 : 0;
      for (let i = 0; i < b; i++) {
        // 고르게 퍼뜨리되 매번 조금씩 어긋나게(황금비 수열 — 난수를 쓰지 않는다)
        const j = ((q.volley * 0.618034 + i * 0.381966) % 1) - 0.5;
        let x = q.x - span + ((i + 0.5 + j * 0.8) / b) * 2 * span;
        if (aims) x = clamp(aims[i].x, q.x - R, q.x + R);   // 43절: 저격총은 분대 앞(몸 폭 안)에서 쏜다 — 표적 자리에서 총알이 생기지 않게
        const bl = { x, z: mkMuzzleZ(q, R), d: 0, dmg, hm };
        if (far || rng) bl.r = (rng || BULLET_RANGE) * (far ? PET_FAR : 1);
        if (gv && (gv.pel || gv.rounds)) {
          if (gv.pel) { bl.g = 's'; bl.base = dmg; if (gv.slug) bl.slug = gv.slug / b; }   // 산탄: 거리로 줄어드는 피해(bulletsUpdate), 슬러그는 펠릿마다 나눠 민다
          else { bl.g = 'm'; if (gv.thru) bl.thru = 1; const a = aims[i]; if (a.z != null && a.x !== x) bl.dx = clamp((a.x - x) / Math.max(0.5, a.z - bl.z), -gv.slope, gv.slope); }   // 63절: 저격 — 표적이 그 순간 있던 자리로 곧게(기울기 dx, 따라가지 않는다 — 움직인 적은 빗나간다) · 넘침 관통은 Lv5(진화)부터(48절)
        }
        if (bst && bst.thru) bl.thru = 1;   // 소총 Lv10 관통 점사
        if (pCrit && !pCrit.avg && rand(pCrit) < ppC) { bl.dmg = dmg * (s.res ? 1 + (PET_CRIT - 1) * petOver(s, pCrit) : PET_CRIT); bl.c = 1; crits++; }
        s.bullets.push(bl);
        if (split > 0) s.bullets.push({ ...bl, x: bl.x + (i % 2 ? 0.3 : -0.3), dmg: bl.dmg * split });   // 속사 Lv10 쌍갈래 과열: 과열 중 총알이 둘로 갈라진다 · 전설 강화 '탄막 폭풍': 늘
      }
      if (wide) {
        // 양옆에 총알을 더: 가운데 밀도는 그대로, 폭만 PET_WIDE배(옆에 뭔가 있을 때만 맞는다)
        const ex = Math.max(2, 2 * Math.round(b / 4));
        for (let i = 0; i < ex; i++) {
          const sd = i % 2 ? 1 : -1;
          const u = (Math.floor(i / 2) + 0.5) / (ex / 2);
          const wb = { x: q.x + sd * span * (1 + (PET_WIDE - 1) * u), z: q.z + 0.4 * R, d: 0, dmg, hm, w: 1 };
          if (rng) wb.r = rng;
          s.bullets.push(wb);
        }
      }
      if (far) { incrementProc(pFar,1); emit(s, { t: 'pet', fx: 'far', n: 0, x: q.x, z: q.z }); }
      if (wide) { incrementProc(pWide,1); emit(s, { t: 'pet', fx: 'wide', n: 0, x: q.x, z: q.z }); }
      if (crits) { incrementProc(pCrit,crits); emit(s, { t: 'pet', fx: 'crit', n: crits, x: q.x, z: q.z }); }
      emit(s, { t: 'shot', b });
    }
  }

  // Existing direct-impact boundary: called after base hit and before any
  // subsequent projectile effects, only when a provider is actually registered.
  // Contract (proposed B02 projectile.impact, see AR-B02-B05-WORKBOARD):
  // - facts are frozen and carry the target state after the base hit (alive/hp);
  // - commands.damage(amount) returns the amount actually applied and is a no-op
  //   (0) once the target is dead/destroyed, so death/open effects never repeat;
  // - overflow bullets (first:false) keep the 39.1 no-ammo-effect rule for
  //   provider damage too;
  // - provider damage never changes the base hit's kill/penetration outcome;
  // - boss damage is extra damage and stays inside the existing bonus budget.
  // The target-specific command cannot expose a writable target or BattleState.
  const hpDrop=(o,apply)=>{const before=Math.max(0,o.hp);apply();return before-Math.max(0,o.hp);};
  function projectileImpact(s,b,kind,target,applyDamage) {
    if(!turnContext(s).slots?.has('projectile.impact'))return;
    const alive=()=>kind==='boss'?target.hp>0:kind==='gate'?!target.done:!!target.alive;
    let active=true;
    const damage=amount=>{
      if(!active)throw new Error('expired projectile impact command');
      if(!Number.isFinite(amount)||amount<0)throw new TypeError('invalid projectile impact damage');
      if(amount===0||!alive())return 0;
      const context=turnContext(s), previous=context.noFx;
      if(kind==='foe'&&b.th)context.noFx=1;
      try {return applyDamage(amount);} finally {context.noFx=previous;}
    };
    try {runBattleSlot(s,'projectile.impact',undefined,Object.freeze({
      targetKind:kind,targetId:target.id??null,
      ...(kind==='foe'?{foeId:target.id}:{}),
      alive:alive(),hp:kind==='gate'?null:Math.max(0,target.hp),
      ...(kind==='boss'?{budget:Math.max(0,target.bonus||0)}:{}),
      damage:b.dmg,x:b.x,z:b.z,first:!b.th,
      commands:Object.freeze({damage})
    }));} finally {active=false;}
  }

  function bulletsUpdate(s) {
    const q = s.squad;
    const adv = BULLET_SPEED * DT;
    const list = s.bullets;
    // 총알이 이번 틱에 닿을 수 있는 적만 미리 고른다(순서 그대로 — 결과는 같고 빠르다)
    const GU = gunOf(s), gw = GU ? GU.v : null;   // 총 종류(21절): 사거리·벽·보스 배수, 산탄 감쇠, 저격 관통 예산·헤드샷
    const zMax = q.z + Math.max(BULLET_RANGE, gw ? gw.range : 0) * (petBy(s, 'far') ? PET_FAR : 1) * heroRange(s) + 4;
    const near = [];
    if (list.length) for (const f of s.foes) if (f.alive && f.z - f.r < zMax) near.push(f);
    const FX = s.endless && s.endless.fx;
    // 개편 판: 관통·작렬 효과가 벽·장갑문·보스에도 든다(wallK — 덧효과가 좀비에만 들면 벽 앞에서 빌드가 꺼진다), 빙결은 언 적이 받는 총알 피해를 키운다
    const B2 = FX && s.endless.bld ? FX : null;
    const wallK = (B2 && B2.pierce ? fx2Val('pierce', B2.pierce).wall * legKs(s, 'pierce') : 1) * (1 + ENH.pierce.rare.v * enhV(s, 'pierce', 'r'));   // 전설 강화 '벽 뚫기': ×legK   // 관통 Lv3+: 벽·장갑문 피해 +50%, 희귀 강화 '터지는 총알': +30%
    const bossK = (B2 && B2.rapid ? fx2Val('rapid', B2.rapid).boss : 1) * (gw ? gw.boss : 1);   // 속사 Lv3+: 보스에게 +30%, 저격총 ×1.3~
    const gWall = gw ? gw.wall : 1, gCrate = gw && gw.crate ? gw.crate : 1;   // 58절: 총의 벽·장갑문 · 상자·철창 배수 — 산탄총 ×2.5~ · ×1.5, 저격총은 화력 D의 obst(총알 피해 배수를 되돌린다)
    const gateK = B2 && B2.cure ? fx2Val('cure', B2.cure).gate : 1;   // 치료 Lv3+: 덧셈 칸 쏘아 올리는 폭 +25%(24절)
    const hornOff = !!(s.endless && s.endless.bld);   // 46.7: 개편 판의 돌격 나팔(총알 b.hm)은 덧셈 칸에 안 든다
    const acidArm = !!(B2 && B2.acid && fx2Val('acid', B2.acid).arm) || !!(B2 && relicOn(s, 'ap'));   // 부식 Lv4+ · 철갑탄(77절): 장갑·방패도 제 피해
    const acidBoss = B2 && B2.acid && fx2Val('acid', B2.acid).melt;   // 부식 Lv5: 보스는 겹마다 받는 총알 피해 +boss
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.g === 's' && gw) b.dmg = b.base * (b.d <= gw.near ? 1 : 1 - (1 - gw.fall) * Math.min(1, (b.d - gw.near) / Math.max(1, gw.range - gw.near)));   // 산탄: near m 뒤로 range에서 fall까지 준다
      if (b.dx) b.x += b.dx * adv;   // 63절: 저격 총알은 쏠 때 정한 기울기(앞으로 1m에 옆 dx m)로 곧게 — 표적을 따라가지 않는다(예전 43절: 틱마다 표적 x로 0.6씩 휘었다)
      const z0 = b.z;
      const z1 = z0 + adv;
      let bestZ = Infinity;
      let hitKind = 0;
      let hitObj = null;
      let hitCell = null;
      // 게이트(덧셈 칸만 총알을 받는다)
      for (const row of s.rows) {
        if (row.done || row.z <= z0 || row.z > z1 + 0.0001) continue;
        for (const c of row.cells) {
          if (c.op !== 'add' || b.x < c.x0 || b.x >= c.x1) continue;
          if (row.z < bestZ) { bestZ = row.z; hitKind = 1; hitObj = row; hitCell = c; }
        }
      }
      for (const p of s.props) {
        if (!p.alive || p.passed || p.z <= z0 - 0.4 || p.z > z1 + 0.4 || b.x < p.x0 || b.x > p.x1) continue;
        if (p.shut && shutOpen(s, p)) continue;   // 83절: 열린 셔터는 총알이 지나간다
        if (p.z < bestZ) { bestZ = p.z; hitKind = 2; hitObj = p; }
      }
      for (const f of near) {
        if (!f.alive || f.z < z0 - f.r || f.z > z1 + f.r) continue;
        if (Math.abs(f.x - b.x) > f.r + 0.12) continue;
        if (f.elite && !f.up && eliteBehavior(f.elite) === 'burrow') continue;   // 83절: 땅속 땅굴 좀비는 총알이 지나간다
        if (b.ph && b.ph.includes(f.id)) continue;   // 58절: 관통 탄 몫을 받은 좀비는 넘침이 건너뛴다(한 총알이 한 좀비를 두 번 치지 않는다)
        if (f.z < bestZ) { bestZ = f.z; hitKind = 3; hitObj = f; }
      }
      const bo = s.boss;
      if (bo && bo.hp > 0 && bo.z - 1 <= z1 && Math.abs(bo.x - b.x) < BOSS_HIT && bo.z - 1 < bestZ) { bestZ = bo.z - 1; hitKind = 4; hitObj = bo; }

      if (hitKind === 1) { cellShot(s, hitObj, hitCell, (hornOff && b.hm > 1 ? b.dmg / b.hm : b.dmg) * gateK, b.x); projectileImpact(s,b,'gate',hitObj,d=>(cellShot(s,hitObj,hitCell,d,b.x),d)); continue; }   // 치료 Lv3+: 쏘아 올리는 폭 +25% · 개편 판 돌격 나팔은 게이트에 안 든다(46.7)
      // 장갑문은 총알 종류만큼(doorMul), 방패 정예는 정면 총알을 막는다(shieldMul — 관통 효과면 제 피해). 둘 다 2단계 판의 4구간부터만 있다
      if (gw && hitKind === 2) {   // 개편 판(총 종류): 벽·장갑문 × 총의 벽 배수, 산탄 Lv10 파편(부순 벽 뒤 4m에 벽 체력의 몫)
        const wd = hitObj.kind === 'wall' || hitObj.kind === 'door', was = hitObj.alive;
        if (wd && B2 && B2.acid) acidAdd(s, hitObj, B2);   // 부식: 벽·장갑문에도 겹
        hitProp(s, hitObj, (hitObj.kind === 'door' ? b.dmg * doorMul(s) : b.dmg) * (wd ? wallK * gWall : hitObj.kind === 'drum' ? 1 : gCrate));   // 드럼통은 장애물이 아니다(터뜨리는 것)
        projectileImpact(s,b,'prop',hitObj,d=>hpDrop(hitObj,()=>hitProp(s,hitObj,d)));
        if (wd && was && !hitObj.alive && b.g === 's' && gw.shard) fxBoom(s, (hitObj.x0 + hitObj.x1) / 2, hitObj.z + 2.5, 3, hitObj.max * gw.shard);
        if (wd && B2 && B2.pierce && B2.pierce >= 10) wallThru(s, b, hitObj, near, B2.pierce);
        if (wd && legOn(s, 'pierce')) ricochet(s, b, hitObj);   // 34절 관통 전설 '도탄'
        continue;
      }
      if (gw && hitKind === 3) {   // 개편 판(총 종류): 저격·관통 점사는 남는 피해가 같은 줄 뒤로 이어 간다(관통 예산), 저격 헤드샷·터지는 한 발, 산탄 슬러그
        const f = hitObj, hp0 = f.hp, mul = (eliteBehavior(f.elite) === 'shield' && !acidArm ? shieldMul(s) : 1) * (f.arm && !((fxOf(s) && fxOf(s).pierce) || acidArm) ? f.arm : 1);
        if (b.th) turnContext(s).noFx = 1;   // 39.1: 넘침 관통으로 이어 간 총알(둘째 좀비부터)은 피해만 — 맞을 때·쓰러질 때 탄 효과는 처음 맞힌 좀비에게만
        let kill = hitFoe(s, f, b.dmg * mul, 'gun');
        turnContext(s).noFx = 0;
        projectileImpact(s,b,'foe',f,d=>hpDrop(f,()=>hitFoe(s,f,d,'gun')));
        if (!b.th) { if (FX) fxHit2(s, b, f, near, FX); else if (s.ammo) ammoHit(s, b, f, near); }   // 탄 효과가 없는 개편 판(1단계)은 출격 탄종 그대로
        if (!kill && b.g === 'm' && gw.head && f.alive && f.kind !== 'brute' && !f.elite && f.hp <= gw.head * f.max) { if (b.th) turnContext(s).noFx = 1; kill = hitFoe(s, f, f.hp, 'gun'); turnContext(s).noFx = 0; }   // 헤드샷(둘째부터는 쓰러질 때 탄 효과 없이)
        if (kill && b.g === 'm' && gw.pop) fxBoom(s, f.x, f.z, 1.6, f.max * gw.pop, f);   // 터지는 한 발(41절: 저격총 자체의 능력이라 넘침으로 쓰러뜨린 적도 터진다 — 탄 효과만 첫 상대에게)
        if (b.slug && f.alive) pushTarget(f,0,b.slug);   // 슬러그: 맨 앞(맞은) 적을 밀어낸다
        const left = kill && b.thru ? b.dmg - hp0 / mul : 0;
        if (left > b.dmg * 0.02) { b.th = 1; b.dmg = left; if (b.g === 's') b.base = left; b.z = f.z + 0.01; list[w++] = b; }   // 남은 피해로 계속 날아간다(저격은 같은 기울기로 — 63절)
        continue;
      }
      if (B2 && hitKind === 2) { const wd = hitObj.kind === 'wall' || hitObj.kind === 'door'; if (wd && B2.acid) acidAdd(s, hitObj, B2, acidProp); hitProp(s, hitObj, (hitObj.kind === 'door' ? b.dmg * doorMul(s) : b.dmg) * (wd ? wallK : 1)); projectileImpact(s,b,'prop',hitObj,d=>hpDrop(hitObj,()=>hitProp(s,hitObj,d))); if (wd && B2.pierce && B2.pierce >= 10) wallThru(s, b, hitObj, near, B2.pierce); if (wd && legOn(s, 'pierce')) ricochet(s, b, hitObj); continue; }   // 관통 Lv10 · 전설 강화 '벽 뚫기'
      if (B2 && hitKind === 3) { hitFoe(s, hitObj, (eliteBehavior(hitObj.elite) === 'shield' && !acidArm ? b.dmg * shieldMul(s) : b.dmg) * (hitObj.arm && !((fxOf(s) && fxOf(s).pierce) || acidArm) ? hitObj.arm : 1), 'gun'); projectileImpact(s,b,'foe',hitObj,d=>hpDrop(hitObj,()=>hitFoe(s,hitObj,d,'gun'))); fxHit2(s, b, hitObj, near, FX); continue; }
      if (hitKind === 2) { hitProp(s, hitObj, hitObj.kind === 'door' ? b.dmg * doorMul(s) : b.dmg); projectileImpact(s,b,'prop',hitObj,d=>hpDrop(hitObj,()=>hitProp(s,hitObj,d))); continue; }
      if (hitKind === 3) { hitFoe(s, hitObj, eliteBehavior(hitObj.elite) === 'shield' ? b.dmg * shieldMul(s) : b.dmg, 'gun'); projectileImpact(s,b,'foe',hitObj,d=>hpDrop(hitObj,()=>hitFoe(s,hitObj,d,'gun'))); if (FX) fxHit(s, b, hitObj, near, FX); else if (s.ammo) ammoHit(s, b, hitObj, near); continue; }
      if (hitKind === 4) {
        // 뭉치 스킬로 늘어난 몫은 특수병·영웅 보너스 예산에서만 들어간다(보스가 너무 빨리 녹지 않게)
        const ak = (acidBoss ? 1 + FX_NEW.acid.boss * Math.min(15, bo.acid | 0) : 1) * fxBossK(s, bo, B2);   // 91절 관통 · 빙결 Lv3+ 보스 피해(fxBossK) · 부식 Lv5 녹아내림: 보스는 겹마다 +1%(15겹까지)
        if (B2 && B2.acid) acidAdd(s, bo, B2);
        if (B2 && B2.frost) frostTarget(bo,s.t+fx2Val('frost',B2.frost).T);   // 91절: 빙결탄은 보스도 느리게(bossChill)
        const base = (b.hm > 1 ? b.dmg / b.hm : b.dmg) * bossK * ak * (bo.markT > s.t ? 1 + ENH.sniper.legend.v * legK2(s, 'sniper') : 1);   // 34절 저격수 전설 '약점 표시'
        bossProjectileBase(s,bo,base);
        if (base < b.dmg * bossK * ak) hitBossBonus(s, b.dmg * bossK * ak - base, 'hero');
        bossProjectileFlash(bo,s.t);
        projectileImpact(s,b,'boss',bo,d=>hitBossBonus(s,d,'gun'));
        continue;
      }
      b.z = z1;
      b.d += adv;
      if (b.d < (b.r || BULLET_RANGE)) list[w++] = b;
    }
    list.length = w;
  }

  function ricochet(s, b, w) {
    const L = ENH.pierce.legend, n = Math.round(L.n * legK2(s, 'pierce'));
    const q = s.squad, list = [];
    for (const f of s.foes) { if (!f.alive || f.z > w.z || f.z < q.z || w.z - f.z > L.reach || Math.abs(f.x - b.x) > L.side) continue; list.push(f); }
    if (!list.length) return;
    list.sort((a, c) => (w.z - a.z) + Math.abs(a.x - b.x) - (w.z - c.z) - Math.abs(c.x - b.x) || a.id - c.id);
    for (let i = 0; i < Math.min(n, list.length); i++) { const f = list[i]; emit(s, { t: 'ricochet', x0: b.x, z0: w.z, x1: f.x, z1: f.z }); hitFoe(s, f, b.dmg, 'gun', 'pierce'); }
  }

  function shockChain(s, b, f, near, fx) {
    const v = fx2Val('shock', fx.shock);
    const n = v.n + Math.round(enhV(s, 'shock', 'r') * ENH.shock.rare.n);
    const d = b.dmg * v.chain * legKs(s, 'shock');
    const seen = new Set([f.id]);
    const pts = [f.x, f.z];
    let cur = f, r2 = v.r * v.r;
    for (let i = 0; i < n; i++) {
      let best = null, bd = r2;
      for (const o of near) { if (!o.alive || seen.has(o.id)) continue; const dx = o.x - cur.x, dz = o.z - cur.z, dd = dx * dx + dz * dz; if (dd <= bd) { bd = dd; best = o; } }
      if (!best) break;
      seen.add(best.id);
      pts.push(best.x, best.z);
      hitFoe(s, best, d, 'chain', 'shock');
      if (best.alive && legOn(s, 'shock')) stunFoe(best, s.t + ENH.shock.legend.T * legK2(s, 'shock'));   // 34절 전설 '감전'
      cur = best;
    }
    if (v.conduct) {   // 전도: 사슬 끝에서 가까운 덧셈 칸
      for (const row of s.rows) {
        if (row.done || Math.abs(row.z - cur.z) > v.r) continue;
        let c = null;
        for (const cc of row.cells) if (cc.op === 'add' && (!c || Math.abs((cc.x0 + cc.x1) / 2 - cur.x) < Math.abs((c.x0 + c.x1) / 2 - cur.x))) c = cc;
        if (c) { cellShot(s, row, c, d, (c.x0 + c.x1) / 2); pts.push((c.x0 + c.x1) / 2, row.z); }
        break;
      }
    }
    if (pts.length > 2) emit(s, { t: 'zap', pts });
  }

  function acidAdd(s, o, fx, apply=acidTarget) {
    const v = fx2Val('acid', fx.acid);
    apply(o,Math.min(v.max,(o.acid|0)+1),s.t+Math.max(v.T,enhN(s,'acid','r')?ENH.acid.rare.T*enhStr(enhN(s,'acid','r')):0));
  }

  function acidPer(s) {
    const q = s.squad, fx = s.endless.fx, G = gunOf(s);
    return fx2Val('acid', fx.acid).dot * dps(q.n, q.tier, s.fireLv) * (G ? G.v.dmg : 1) * legKs(s, 'acid');
  }

  function acidPool(s, x, z) {
    const fx = s.endless.fx;
    if (!fx || !fx.acid || !fx2Val('acid', fx.acid).pool) return;
    const A = FX_NEW.acid;
    if ((s.acids || (s.acids = [])).length >= 8) return;
    s.acids.push({ x, z, r: A.poolR, t: A.poolT });
    emit(s, { t: 'acidPool', x, z, r: A.poolR, T: A.poolT });
  }

  function cureKill(s, f) {
    const e = s.endless, fx = e.fx;
    const v = fx2Val('cure', fx.cure);
    if (s.phase === 'arena' && !v.mass) return;
    const {basis, credited, carry} = openCureWindow(s);
    const cap = basis * v.cap;
    if (credited >= cap) return;
    const big = f.kind === 'brute' || !!f.elite;
    const w = (f.kind === 'brute' ? v.brute : 1) * (big && enhN(s, 'cure', 'r') ? ENH.cure.rare.n * enhStr(enhN(s, 'cure', 'r')) : 1);
    const p = v.p * legKs(s, 'cure') * (comboOn(s, 'cureMedic') ? 1 + comboV('cureMedic', !!bldOf(s)) * comboK(s, 'cureMedic') : 1);
    const next = carry + p * w;
    if (next < 1) { creditCure(s, next, null); return; }
    const k = Math.floor(next);
    const n = Math.max(1, Math.min(k * Math.max(1, Math.round(basis * FX_NEW.cure.unit)), Math.ceil(cap - credited)));
    creditCure(s, next - k, credited + n);
    gain(s, n, f.x, f.z, 'cure');
    if (s.hero && legOn(s, 'cure')) chargeHero(s, ENH.cure.legend.v * legK2(s, 'cure'));   // 34절 전설 '영웅의 귀환'
    emit(s, { t: 'cure', n, x: f.x, z: f.z });
  }

  function fxNewUpdate(s) {
    const e = s.endless, fx = e.fx;
    if (fx.acid || s.acids) {
      const per = fx.acid ? acidPer(s) : 0, v = fx.acid ? fx2Val('acid', fx.acid) : null;
      if (per > 0) {
        for (const f of s.foes) {
          if (!f.acid) continue;
          if (!f.alive || f.acT <= s.t) { acidTarget(f,0); continue; }
          hitFoe(s, f, f.acid * per * DT, 'acid');
        }
        for (const p of s.props) {
          if (!p.acid) continue;
          if (!p.alive || p.acT <= s.t) { acidProp(p,0); continue; }
          hitProp(s, p, p.acid * per * v.wall * DT);
          if (p.alive && v.melt && p.acid >= 15 && p.hp < p.max * FX_NEW.acid.melt) { emit(s, { t: 'melt', x: (p.x0 + p.x1) / 2, z: p.z }); hitProp(s, p, p.hp + 1); }   // 녹아내림
        }
        const b = s.boss;
        if (b && b.acid && b.hp > 0) { if (b.acT <= s.t) acidTarget(b,0); else bossAcidDamage(s,b,b.acid*per*DT); }
      }
      if (s.acids) {
        for (const pl of s.acids) {
          pl.t -= DT;
          if (!fx.acid) continue;
          for (const f of s.foes) if (f.alive && (f.acP || 0) <= s.t && (f.x - pl.x) ** 2 + (f.z - pl.z) ** 2 <= pl.r * pl.r) { acidAdd(s, f, fx); acidPoolCooldown(f,s.t+0.5); }
        }
        s.acids = s.acids.filter((pl) => pl.t > 0);
        if (!s.acids.length) delete s.acids;
      }
    }
    // 뇌운(Lv10 · 전설 '천둥 신'): boltCd초마다 가장 촘촘한 무리에 벼락.
    if (fx.shock && fx2Val('shock', fx.shock).bolt && tickBolt(s, FX_NEW.shock.boltCd, DT)) {
      const q = s.squad, R2 = FX_NEW.shock.boltR ** 2;
      const live = s.foes.filter((f) => f.alive && f.z > q.z && f.z - q.z < 30);
      let best = null, bn = 0;
      for (const f of live) { let n = 0; for (const o of live) if ((o.x - f.x) ** 2 + (o.z - f.z) ** 2 <= R2) n++; if (n > bn) { bn = n; best = f; } }
      if (best) {
        const G = gunOf(s), d = dps(q.n, q.tier, s.fireLv) * (G ? G.v.dmg : 1) * legKs(s, 'shock');
        const x = best.x, z = best.z;
        for (const o of live) if (o.alive && (o.x - x) ** 2 + (o.z - z) ** 2 <= R2) hitFoe(s, o, d, 'chain', 'shock');
        emit(s, { t: 'bolt', x, z, r: FX_NEW.shock.boltR });
      }
    }
  }

  function ammoHit(s, b, f, near) {
    const A = ammo.get(s.ammo);
    if (A.pierce) {
      const left = (b.r || BULLET_RANGE) - b.d;
      let g = null;
      for (const o of near) {
        if (!o.alive || o === f || o.z <= f.z || o.z - b.z > left) continue;
        if (Math.abs(o.x - b.x) > o.r + 0.12) continue;
        if (!g || o.z < g.z) g = o;
      }
      if (g) { emit(s, { t: 'pierce', x: b.x, z0: f.z, z1: g.z }); hitFoe(s, g, b.dmg * A.pierce, 'gun', 'pierce'); }
    } else if (A.splash) {
      const r2 = A.r * A.r;
      let n = 0;
      for (const o of near) {
        if (!o.alive || o === f) continue;
        const dx = o.x - f.x, dz = o.z - f.z;
        if (dx * dx + dz * dz > r2) continue;
        hitFoe(s, o, b.dmg * A.splash, 'gun', 'splash');
        n++;
      }
      if (n) emit(s, { t: 'splash', x: f.x, z: f.z, r: A.r, n });
    } else if (A.slow && f.alive) frostTarget(f,s.t+A.T);
  }

  function fxHit(s, b, f, near, fx) {
    let g = null;
    if (fx.pierce) {
      const left = (b.r || BULLET_RANGE) - b.d;
      for (const o of near) {
        if (!o.alive || o === f || o.z <= f.z || o.z - b.z > left) continue;
        if (Math.abs(o.x - b.x) > o.r + 0.12) continue;
        if (!g || o.z < g.z) g = o;
      }
      if (g) { emit(s, { t: 'pierce', x: b.x, z0: f.z, z1: g.z }); hitFoe(s, g, b.dmg * fxVal('pierce', fx.pierce).pierce, 'gun', 'pierce'); }
    }
    if (fx.burst) {
      const v = fxVal('burst', fx.burst);
      fxSplash(s, b, f, near, v);
      if (g) fxSplash(s, b, g, near, v);
    }
    if (fx.frost && f.alive) frostTarget(f,s.t+fxVal('frost',fx.frost).T);
  }

  function wallThru(s, b, w, near, lv) {
    const v = fx2Val('pierce', lv);
    const line = near.filter((o) => o.alive && o.z > w.z && o.z - w.z < 12 && Math.abs(o.x - b.x) <= o.r + 0.12).sort((a, c) => a.z - c.z || a.id - c.id).slice(0, 3);
    const pv = v.pierce;
    for (const o of line) hitFoe(s, o, b.dmg * pv, 'gun', 'pierce');
    if (line.length) emit(s, { t: 'pierce', x: b.x, z0: w.z, z1: line[line.length - 1].z });
  }

  function fxHit2(s, b, f, near, fx) {
    const hits = [];
    if (fx.pierce) {
      const v = fx2Val('pierce', fx.pierce);
      const left = (b.r || BULLET_RANGE) - b.d;
      const line = [];
      for (const o of near) {
        if (!o.alive || o === f || o.z <= f.z || o.z - b.z > left) continue;
        if (Math.abs(o.x - b.x) > o.r + 0.12) continue;
        line.push(o);
      }
      line.sort((a, c) => a.z - c.z || a.id - c.id);
      const n = Math.min(v.n, line.length, PIERCE_MAX);
      const pv = v.pierce;
      for (let i = 0; i < n; i++) { hits.push(line[i]); hitFoe(s, line[i], b.dmg * pv * (1 + v.ramp * i), 'gun', 'pierce'); }   // Lv5: 뚫을 때마다 다음 대상 피해 +ramp
      if (n && b.thru) b.ph = line.slice(0, n).map((o) => o.id);   // 58절: 넘침 관통 총알(저격총 Lv5 · 소총 Lv10 점사)은 이 좀비들을 건너뛰고 그 뒤로 — 관통 탄 몫과 넘침이 한 좀비에 겹치지 않는다
      if (n) emit(s, { t: 'pierce', x: b.x, z0: f.z, z1: line[n - 1].z });
    }
    if (fx.burst) {
      const v = fx2Val('burst', fx.burst);
      fxSplash(s, b, f, near, v);
      for (let i = 0; i < hits.length && i < 2; i++) fxSplash(s, b, hits[i], near, v);
    }
    if (fx.shock) shockChain(s, b, f, near, fx);   // 전격(24절)
    if (fx.acid && f.alive) acidAdd(s, f, fx);   // 부식(24절)
    if (fx.frost && f.alive) {
      frostTarget(f,s.t+fx2Val('frost',fx.frost).T*legKs(s,'frost'),s.t);   // 전설 강화 '절대 영도': 느려지는 시간 ×legK
    }
  }

  function fxSplash(s, b, f, near, v) {
    const r2 = v.r * v.r;
    const leg = legOn(s, 'burst'), BL = ENH.burst.legend;
    const lk = leg ? BL.mul * legK2(s, 'burst') : 1;   // 34절 전설 '끌어모으기': 둘레 피해 ×mul
    if (leg) {   // 둘레 2배 반경 안 좀비를 가운데로 pull m(보스·거구는 반) — 다음 폭발에 더 많이 맞는다
      const R2 = 4 * r2;
      for (const o of near) {
        if (!o.alive || o === f) continue;
        const dx = o.x - f.x, dz = o.z - f.z, dd = dx * dx + dz * dz;
        if (dd > R2 || dd < 0.01) continue;
        const d = Math.sqrt(dd), m = Math.min(d * 0.8, BL.pull * (o.kind === 'brute' ? 0.5 : 1));
        pushTarget(o,-(dx/d)*m,-(dz/d)*m);
      }
    }
    let n = 0;
    for (const o of near) {
      if (!o.alive || o === f) continue;
      const dx = o.x - f.x, dz = o.z - f.z;
      if (dx * dx + dz * dz > r2) continue;
      blastFoe(s, o, f.x, f.z, v.r, b.dmg * v.splash * lk, 'gun', 'splash');
      n++;
    }
    blastWorld(s, f.x, f.z, v.r, b.dmg * v.splash * lk, 'splash');
    if (n || leg) emit(s, { t: 'splash', x: f.x, z: f.z, r: v.r, n, pull: leg ? v.r * 2 : 0 });
    const rb = enhV(s, 'burst', 'r');
    if (rb && (!s.flames || s.flames.length < 12)) {   // 희귀 강화 '불씨 폭발': 폭발한 자리에 잠깐 불
      const zn = { id: allocateBattleId(s), x: f.x, z: f.z, w: v.r * 1.4, len: v.r * 1.4, t: ENH.burst.rare.t, T: ENH.burst.rare.t, d: b.dmg * v.splash * 2 * rb, lv: 1, src: 'ember' };
      spawnFlame(s, zn);
      emit(s, { t: 'flame', id: zn.id, x0: f.x, z0: f.z, x: zn.x, z: zn.z, w: zn.w, len: zn.len, T: zn.T, lv: 1, boss: false });
    }
  }

  function blastFoe(s, o, x, z, r, d, by, tag) {
    const B = physOf(s) && PHYS.blast;
    if (B && PHYS.shatter > 1 && eliteBehavior(o.elite) === 'freeze') { d *= PHYS.shatter; meshAdd(s, 'shatter', o.x, o.z); }   // 81절 얼음 좀비: 늘 얼어붙은 몸
    if (B && PHYS.shatter > 1 && o.freezeT > s.t) { d *= PHYS.shatter; emit(s, { t: 'shatter', x: o.x, z: o.z, r: 0.8, k: 1 }); meshAdd(s, 'shatter', o.x, o.z); }
    s.blastNow = true;
    const kill = hitFoe(s, o, B && relicOn(s, 'resonator') ? d * RELICS.resonator.v : d, by, tag);   // 77절 공명기: 맞물림 ×1.3
    s.blastNow = false;
    if (B && !kill && o.alive && PHYS.push > 0 && o.kind !== 'brute') {
      const dx = o.x - x, dz = o.z - z, dd = Math.hypot(dx, dz);
      if (dd > 0.05) { const m = PHYS.push * Math.max(0, 1 - dd / r); blastPushTarget(o,(dx/dd)*m,(dz/dd)*m,s.t+0.6); }
    }
    return kill;
  }

  function fxBoom(s, x, z, r, d, except) {
    if (turnContext(s).fxChainN >= FX_CHAIN_MAX) return 0;
    const r2 = r * r;
    let n = 0;
    turnContext(s).fxChainN++;
    for (const o of s.foes) {
      if (!o.alive || o === except) continue;
      const dx = o.x - x, dz = o.z - z;
      if (dx * dx + dz * dz > r2) continue;
      n++;
      blastFoe(s, o, x, z, r, d, 'chain', 'pop');
    }
    blastWorld(s, x, z, r, d, 'pop');
    turnContext(s).fxChainN--;
    if (n) emit(s, { t: 'splash', x, z, r, n });
    return n;
  }

  function fxDeath(s, f, by) {
    const fx = s.endless.fx;
    if (by === 'flame' && comboOn(s, 'burstFlame') && turnContext(s).fxChainN < FX_CHAIN_MAX) {   // 기름불(작렬 + 화염병): 불 지대에서 죽은 좀비가 터진다
      const C2 = COMBOS.burstFlame, r2 = C2.r * C2.r, d = f.max * comboV('burstFlame', true) * comboK(s, 'burstFlame');
      turnContext(s).fxChainN++;
      for (const o of s.foes) {
        if (!o.alive || o === f) continue;
        const dx = o.x - f.x, dz = o.z - f.z;
        if (dx * dx + dz * dz <= r2) blastFoe(s, o, f.x, f.z, C2.r, d, 'chain', 'burst');
      }
      blastWorld(s, f.x, f.z, C2.r, d, 'burst');
      turnContext(s).fxChainN--;
      emit(s, { t: 'splash', x: f.x, z: f.z, r: C2.r, n: 1 });
    }
    const bLeg = false;   // 34절: 작렬 전설은 '끌어모으기'(fxSplash)   // 전설 강화 '대폭발': 레벨과 상관없이 유폭 + 벽·보스 유폭, 연쇄 ×legK
    if ((fx.burst >= BUILD.evo || bLeg) && turnContext(s).fxChainN < FX_CHAIN_MAX) {
      const v = fx2Val('burst', fx.burst);
      const r2 = v.r * v.r, d = f.max * (v.chain || FX_CHAIN) * legKs(s, 'burst');
      let n = 0;
      turnContext(s).fxChainN++;
      for (const o of s.foes) {
        if (!o.alive || o === f) continue;
        const dx = o.x - f.x, dz = o.z - f.z;
        if (dx * dx + dz * dz > r2) continue;
        n++;
        blastFoe(s, o, f.x, f.z, v.r, d, 'chain', 'burst');
      }
      if (PHYS.blast) blastWorld(s, f.x, f.z, v.r, d, 'burst');
      turnContext(s).fxChainN--;
      if (!(PHYS.blast && bldOf(s)) && (v.evo2 || bLeg)) {   // 72절: 개편 판은 규칙 1(blastWorld)이 벽 · 보스를 맡는다   // 작렬 Lv10 · 전설 강화: 연쇄 폭발이 벽·보스에도 든다
        for (const p of s.props) if (p.alive && !p.passed && (p.kind === 'wall' || p.kind === 'door') && Math.abs(p.z - f.z) < v.r && overlap(f.x - v.r, f.x + v.r, p.x0, p.x1) > 0) hitProp(s, p, d);
        const bo = s.boss;
        if (bo && bo.hp > 0 && Math.abs(bo.z - 1 - f.z) < v.r + 1 && Math.abs(bo.x - f.x) < v.r + bo.r) hitBossBonus(s, d, 'boom', 'burst');
      }
      if (n) emit(s, { t: 'splash', x: f.x, z: f.z, r: v.r, n });
      if (PHYS.blast && bldOf(s) && v.evo2 && (f.kind === 'brute' || f.elite) && turnContext(s).fxChainN < FX_CHAIN_MAX) {   // 88절(66.6): 2차 진화 '큰 유폭' — 거구 · 정예가 죽으면 드럼통처럼(반경 · 피해 = OBSTACLES.drum, 분대는 안 다친다)
        const O = OBSTACLES.drum, q = s.squad, dB = O.dmg * dps(Math.max(1, q.n), q.tier, s.fireLv);
        const e = { t: 'blast', x: f.x, z: f.z, r: O.r, by: 'burst', n: 0, lost: 0 };
        emit(s, e);
        turnContext(s).fxChainN++;
        for (const o of s.foes) if (o.alive && o !== f && (o.x - f.x) ** 2 + (o.z - f.z) ** 2 <= O.r * O.r) { e.n++; blastFoe(s, o, f.x, f.z, O.r, dB, 'chain', 'burst'); }
        blastWorld(s, f.x, f.z, O.r, dB, 'burst');
        turnContext(s).fxChainN--;
      }
    }
    if (fx.frost >= BUILD.evo && f.slowT > s.t) {
      const v = fx2Val('frost', fx.frost);
      for (const o of s.foes) if (o.alive && o !== f && (o.x - f.x) ** 2 + (o.z - f.z) ** 2 <= 2.25) frostTarget(o,s.t+v.T);
    }
  }

  // B02 owns weapon tier, including upgrades requested by gates/crates.
  function raiseWeaponTier(s, maximum) {
    return s.squad.tier=Math.min(maximum,s.squad.tier+1);
  }

  function rushShots(s, until) {
    s.squad.rushT=until;
  }

  function rescheduleVolley(s, amount) {
    const q=s.squad;
    q.fireAcc=Math.min(q.fireAcc+amount,2*amount);
  }

  return Object.freeze({raiseWeaponTier,rushShots,rescheduleVolley,gunOf, dps, volleySize, gunAims, fire, bulletsUpdate, ricochet, shockChain, acidAdd, acidPer, acidPool, cureKill, fxNewUpdate, ammoHit, fxHit, wallThru, fxHit2, fxSplash, blastFoe, fxBoom, fxDeath});
}
