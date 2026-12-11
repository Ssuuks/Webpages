# DIP-04 — 일반 전투(campaign/patrol)·보스·캐릭터 키트

요구: BT01, BT02, BT03, BT04, BT06, GR02(편성 snapshot), ST02, SV02(결정론) · 단계: V0(L1 +/− 게이트·자동사격·일반 적·실제 보스, L2 뭉치 스킬) → V1(P01 전 구간, 특수병·보리/모루 키트) → V2/V3(전 적/보스/탄종/총기) · 코드 계약: `battle.ts`, `catalog.ts`(Encounter/Enemy/Boss/Gun/Ammo/Special/Kit), `battle/common/math.ts`

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `battle/common/constants.ts` | 엔진 물리 상수(ENGINE_RULES). 값 변경 = `ENGINE_RULES_VERSION` 증가(catalogId에 포함 = 새 버전) |
| `battle/common/math.ts` | (기존) RNG, radius, volleySize, applyGate, contactCost |
| `battle/common/move.ts` | 좌우 이동(가속/감속/선회), 가장자리 clamp, `touches` 타원-사각 충돌 |
| `battle/common/fire.ts` | squadDps, 발사 간격, 일제사격 분배, 탄 이동/명중, 탄종 효과 |
| `battle/common/enemy.ts` | 행동별 순수 step(`stepEnemy[behavior]`) |
| `battle/common/boss.ts` | 페이즈 선택, 패턴 타이머/예고/판정 |
| `battle/common/kit.ts` | KitEffect 적용(패시브 수정자, 액티브 발동/지속) |
| `battle/common/special.ts` | 특수병 4역할 |
| `battle/common/stars.ts` | 별 계산 |
| `battle/runner/session.ts` | `RunnerSession` 구현: 상태, tick 순서, 승패 |
| `battle/runner/course.ts` | authored/generated encounter → 코스(rows/hazards/spawns) 구성 |
| `domain/roster.ts` `buildLoadoutSnapshot` | GameState+Catalog → `LoadoutSnapshot`(DIP-08) |

## 2. 엔진 물리 상수 (레거시 `core.js` @750602fb에서 이식, 데이터 아님)

| 상수 | 값 | 출처 |
|---|---|---|
| TICK_HZ / DT | 60 / 1/60 | step |
| ACCEL / VMAX / DECEL / TURN | 80 / 11 / 100 / ACCEL+60 | L125~135; DECEL은 step L4065의 `100 * DT` 리터럴 |
| CONTACT_GRACE / SQUAD_DEPTH / SOLO_HALF | 0.12 / 0.55 / 0.34 | L105~108 |
| HIT_HALF_SCALE / HIT_HALF_BASE_R | 1.5 / 0.53 — `hitHalf(R) = min(R − CONTACT_GRACE, SOLO_HALF + HIT_HALF_SCALE × (R − HIT_HALF_BASE_R))` | L109 |
| FOE_HX | 0.8 (적 접촉 타원 x 반폭 = radius × FOE_HX) | L698 |
| BULLET_SPEED / BULLET_HALF / MUZZLE_FRAC | 48 m/s / 0.12 m (적 탄 피격 반폭 radius에 더함) / 0.4 (총구 z = 분대 z + 0.4R) | L84, L4815, L4673 |
| RADIUS_CAP | 2.4 m (일반 Runner 반경 상한; 좁은 차선·무한모드는 별도 승인 규칙) | L274~277 R_MAX/RCAP |
| RECENT_SEC / RECENT_TICKS | 5 s / RECENT_SEC × TICK_HZ = 300 (최근 손실 창) | §4 상태 계약 |
| TROOP_EXPONENT | 0.8 (`dps ∝ n^0.8`) | L267 dps |
| SLAM_EDGE / SLAM_HIT 기본 | 0.4 / (데이터 cost로 대체) | L118~124 |
| WARN_MIN / REACT_FAR | 0.7 / 0.45 (공정 예고 하한) | L127~128, L139~150 fairWarn |
| SPAWN_AHEAD | 45 m (분대 앞 이 거리 안의 spawn을 생성 — 레거시 WAKE) | L91 |
| SLAM_OTHER | 0.1 (slam의 대체 조준 확률; 반드시 무피해라는 뜻은 아님) | L119; 신규 연속 좌표 해석 §5 |
| FRAC_CAP | 0.95 (frac 합산 효과 상한: loss-reduction·heal-recent 등) | 신규 엔진 안전 상한으로 명시 채택; L5914는 보리 heal에만 적용된 리터럴로 범용 레거시 근거가 아님 |
| DRUM_R / DRUM_DMG_SEC / DRUM_NEAR_FRAC | 2.5 m / 1.5 (현재 화력 × 초) / 0.03 (분대가 반경 안이면 병력 몫) | roster.js L436 OBSTACLES.drum, L5182 drumBlast |
| DOOR_GUN_MUL / DOOR_PIERCE_MUL / DOOR_BLAST_MUL | 0.5 / 1 / 1.5 (door·shutter가 받는 탄 피해 배수: 일반·관통·폭발/로켓) | roster.js L435 OBSTACLES.door |
| LUCKY_TRAP_FRAC / LUCKY_SMALL_COINS / LUCKY_SMALL_FRAC / LUCKY_MID_FRAC / LUCKY_BIG_FRAC_GROUP / LUCKY_BIG_FRAC_SOLO | 0.3 / 13 / 0.1 / 0.3 / 0.6 / 0.4 | L1040 LANES.trap·big, L5392~5408, L5444 (campaign에서도 `10 + 3 × (seg 또는 1)` = 13); 무한 seg 증가 보상은 V3 별도 계약 없이는 이식하지 않음 |
| SPIT_WARN | 1.0 s (적 투사체 착지 예고 하한 — spitter/cannon 공통) | L4508 SPIT_T |
| BOSS_TRACK / BOSS_X_MAX | 0.6 m/s (보스 x가 분대 x를 따라가는 속도) / 2.5 m (보스 x 한계, ±edge와 작은 쪽) | L100, L5763~5765 |
| BOSS_REACH_FRAC | 0.6 (충돌 거리 reach = 분대 z + SQUAD_DEPTH·R + 0.6·보스 radius) | L5766 |
| CLASH_FIRST / CLASH_EVERY / CLASH_FRAC / CLASH_ADD | 0.3 s / 0.5 s / 0.12 / 1 (붙은 뒤 첫 밟기, 이후 간격, 손실 `ceil(0.12·n)+1`) | L5776, L5792~5794 |
| CHARGE_MIN_DIST / CHARGE_NEAR / CHARGE_MISS_STUN | 4 m / 0.8 m / 0.4 s (돌진 시작 최소 거리, 빗나감 정지 거리, 빗나감 비틀 시간) | roster.js L602 BOSS_PAT.charge, core.js L5593~5611 |

보스 걷기·충돌·돌진 상수 5행(BOSS_TRACK~CHARGE_MISS_STUN)은 **2026-12-11 사용자 확인**(PR #261, 레거시 전투 감각 보존 방향)으로 추가했다. V0 규칙 판(`ENGINE_RULES_VERSION` 1)은 아직 출시·저장된 catalog가 없어 같은 판에 추가하며, 이후 값 변경은 아래 규칙대로 +1 한다.

**설계 총괄 결정(2026-12-11, #261 요청 1, #267 §6-2):** 표 밖 8개 값 채택, hitHalf 두 리터럴은 이름을 부여하고 ENGINE_RULES 골든 표에 추가한다. DECEL은 출처만 정정, FRAC_CAP은 신규 설계 의도로 유지, LUCKY_SMALL_COINS는 13으로 정정(V0 미사용). 출시·저장된 V0 catalog가 없다는 #268 전제에서 이번 정정까지 version 1을 유지한다. 엔진 PR에서 상수·골든 테스트를 함께 맞춘다. 이후 `ENGINE_RULES_VERSION`(정수)은 위 값 중 하나라도 바뀌면 +1(catalogId에 포함, DIP-01 §4).

스테이지별 값(길이·속도·edge·soldierHp·rows·spawns·보스)은 `EncounterDef` 데이터.

## 3. 출격 준비 (start-stage handler, domain)

```
start-stage(stageId):
  stage = catalog.stages[stageId]; 없으면 invalid
  !eligible(stage.unlock) → locked;  stage.mode == patrol ∧ !feature(patrol) → locked
  NEEDS_CLEAR_FLOW(app)가 큐/경보 차단을 이미 검사
  before-stage 이벤트 → createOccurrences (DIP-03 §3)
  queue[0]이 시작 가능하면 → active = scene(continuation start-stage stageId), launch=null
  아니면 launch:
    runSeq += 1; runId = `run-${runSeq}`
    seed = deriveSeed(saveSeed, "run", runSeq)
    loadout = buildLoadoutSnapshot(game, catalog)       // 미소유·미해금 편성 항목은 제외(GR02)
    star = starRule(stage.starRuleId)
    config = {mode: stage.mode, runId, catalogId, seed, loadout, stageId, encounterId: stage.encounterId,
              par: stage.par, starTwoFrac: star.twoFrac, starThreeFrac: star.threeFrac,
              maxTicks: stage.maxTicks, troopCap: stage.troopCap}
    return {launch: config}
```

## 4. Runner 상태와 tick 순서 (레거시 core.step 순서 보존, 전역 mutable 제거)

상태 `RunnerState`(JSON): `tick, phase('run'|'arena'|'won'|'lost'), z, x, vx, count, recent[](최근 5초 손실 링버퍼 300칸 합계 방식), specials[], skill{charge, activeLeft, uses, boostRows}, fire{cooldown}, bullets[], rows[](done, cells 상태: fire-gate 현재값, wall/crate/cage hp), hazards[], foes[], boss|null, stats{kills, collectedCoins, lossByCause}, nextId`.

```
step(input):                                   // 정확히 1 tick
  if phase ∈ {won, lost}: return
  input.tick != tick + 1 → reject (상태 무변경)
  tick += 1
  1 이동: target = input.move
        axis a(-1..1): 목표 속도 a*VMAX, 가속 ACCEL(반대 방향이면 TURN), 입력 0이면 DECEL로 정지
        target x: 남은 거리 기준 동일 가속 규칙으로 접근(오버슈트 없음)
        x = clamp(x + vx*DT, -edge, +edge)
  2 전진: phase run이면 z += speed*DT; z ≥ arenaZ → z = arenaZ, phase arena, 보스 (x=0,z=lengthM) 생성, 남은 코스 적 제거
        arena 동안 분대 z는 arenaZ에 고정; x 이동은 계속
  3 행 통과: done 아닌 row 중 row.z ≤ z → done, idx = pickCell(row, x)(경계는 왼쪽 칸 — 레거시 L4241)
        gate: before=count; value' = kit 수정(gate-add-mul, gate-boost); count = applyGate(count, op, value', troopCap)
              count < before → lossByCause.gate += before-count; recent에 기록
        fire-gate: count = applyGate(count, add, floor(현재값), cap)
        wall(hp>0): 손실 contactCost(hp, soldierHp) [cause wall], kit loss-reduction 적용
        crate/cage(hp>0): 효과 없음(쏴서 열어야 보상)
        count == 0 → lost
  4 위험물 update(hazards 각 kind의 순수 step; 피해는 cause별 손실)
  5 등장(run만): spawns 중 spawn.z ≤ z + SPAWN_AHEAD → foes 생성(x="spread"면 적마다 rng 1회로 균등 분산, 숫자 x이면 count마리 모두 같은 x, 생성 순서 = spawns 순서)
  6 적 update: foes 순서대로 stepEnemy[def.behavior](foe, def, ctx) → {foe', squadLoss, spawned[], projectiles[]}
        분대 접촉(touches) → 손실 contactCost(foe.hp, soldierHp) [cause foe], foe 제거
        미접촉 적이 foe.z + foe.radius < squad.z − squadHalfDepth이면 제거(처치·보상 없음)
  7 적 투사체/장판 update
  8 count == 0 → lost
  9 스킬: activeLeft > 0 → activeLeft -= DT(0 되면 skill-end cue)
        activeLeft == 0 ∧ charge < 1 → charge = min(1, charge + DT/cooldownSec)   (cooldownSec는 snapshot에 레벨 반영됨)
        input.skill ∧ charge ≥ 1 ∧ activeLeft == 0 → cast: charge=0, activeLeft=durationSec, uses+1, 즉발 효과 실행(§6)
 10 사격: cooldown -= DT; cooldown ≤ 0 → volley = volleySize(count); 탄 volley개를 분대 폭에 균등 배치
        탄 피해 = squadDps(count) * interval / volley; cooldown = max(0, cooldown + interval / fireRateMul)
        tick당 최대 1회 일제사격(초과분 누적 금지, 종료 보장)
 11 탄 update: 전진, 첫 충돌 대상(앞쪽 z 순, 동률은 고정 배열 순) 처리, 탄종 효과
        행 칸은 zNear=zFar=row.z인 얇은 선; V0 fire-gate/wall/crate 및 boss는 탄을 흡수(파괴/상한 여부 무관)
        V0 pierce는 일반 적(foe)에만 적용: 최초 명중 + 최대 pierce회 추가 명중, 같은 id 재명중 없음
        foe hp ≤ 0 → kills+1, 처치 cue; crate 파괴 → count = min(troopCap, count + floor(troops × supplyMul)); cage 파괴 → special 합류
 12 특수병 update(medic/sniper/rocket/flame — §7)
 13 보스 update(arena): §5
 14 종료: boss.hp ≤ 0 → won(stars = starsFor(count, par, rule)); count == 0 → lost; tick ≥ maxTicks → lost(시간 초과)
```

**설계 총괄 결정(#261 요청 3):** 초기 tick=0, skill.charge=0, fire.cooldown=0(첫 tick 즉시 발사 가능: 레거시 누산기 시작 시점과는 의도적 차이). authored는 `0 < arenaZ < lengthM`, 모든 row.z ≤ arenaZ; 같은 z 행은 데이터 순서로 처리, arenaZ의 행도 진입 tick에 처리한다. 숫자 spawn x 겹침은 의도적; 배치 다양화가 필요하면 데이터에 별도 spawn을 쓰거나 spread 사용. row의 얇은 선은 V0 단순화(레거시 gate는 선, prop은 ±0.4). 관통을 모든 대상에 적용하는 현재 구현은 불채택: 레거시 L4808~4867에서 게이트/구조물/보스는 탄을 소비하므로 V0도 흡수한다. 특수 관통/넘침 피해는 V3-03에서 별도 설계한다. `floor`에 부동소수 정수 경계 오차 보정(기존 EPS)은 허용한다.

`squadDps(n) = loadout.gun.damage * n^TROOP_EXPONENT * loadout.fireMul * kitDamageMul(active/passive)`
- `loadout.gun.damage`는 snapshot이 이미 레벨 반영(`gun.damage × (1 + damagePerLevel × (level−1))`, DIP-08 §3). 세션은 레벨을 다시 곱하지 않는다. `loadout.fireMul`은 영구 강화/연구 곱.
- 레거시 `dps = 6*n^0.8*WEAPON[tier]*(1+0.05*fireLv)`와 같은 형태(6*WEAPON[tier]는 gun.damage, 0.05*fireLv는 fire 트랙 perLevel 데이터).

### 4.1 적 행동 의미 (`EnemyDef.behavior`, params 키는 계약 `ENEMY_PARAM_KEYS`가 정확히 강제)

공통: `speed`/`radius`/`hp`/`armor`는 EnemyDef 필드. homing = `dz < homeDist`일 때 x를 분대 쪽으로 초당 `home` m 접근(레거시 foesUpdate L4404~4409). 접촉 = `touches`(L112) → 손실 `contactCost(foe.hp)` 후 제거(6단계). 상태이상(slow/freeze)은 탄종 효과(§7). 값 출처는 레거시 표(`FOE_BASE` L704, `FOE2` L1066, `TRAP3` L25, `ELITE` L1102, roster.js `OBSTACLES` L434) — 개발 빌드에서는 provisional 데이터로 사용(UD-01).

| behavior | 의미(이 순서대로 구현) | params | 레거시 |
|---|---|---|---|
| walker / runner / brute | 전진 + homing. 차이는 데이터(speed·radius·hp) | home, homeDist | FOE_BASE grunt/runner/brute |
| shield | walker + 정면 탄(관통·폭발·저격·로켓 아닌 일반 탄) 피해 × frontGunMul | +frontGunMul(0.3) | L4839, roster OBSTACLES.shield |
| ice | walker. 총탄 피해 × gunMul, 폭발 피해 × blastMul. 처치 시 slowRadius 안 적에 slowSec 둔화(같은 편 지원). fire 장판/hazard 위에 서면 ice 특성 해제(일반 walker) | +gunMul(0.7), blastMul(2), slowRadius(1.5), slowSec(1.5) | TRAP3.ice, L5236, L5319, L5331, elites81 L6418 |
| bomber | walker(runner 속도). 접촉 시 추가 손실 `max(1, round(count × touchLossFrac))` + 폭발. 처치 시 폭발(반경 blastRadius 적에 화력 × blastDmgSec, 분대가 반경 안이면 nearLossFrac) | +touchLossFrac(0.08), blastRadius(2.2), blastDmgSec(1.5), nearLossFrac(0.03) | FOE2.bomb, L4487 bombBlast |
| leaper | walker. `dz < triggerM` 첫 진입 시 crouchSec 정지(예고 cue) → leapSec 동안 leapM 앞으로, x는 분대 x±0.6로 보간 → 이후 walker | +triggerM(11), crouchSec(0.45), leapM(6), leapSec(0.35) | FOE2.leap, L4451 leapStep |
| spitter | 정지. `6 < dz < rangeM`이면 everySec마다 분대 예상 위치(z + vz·flightSec)에 착탄 표식 → flightSec 후 반경 내 손실. 피할 공간이 없으면 발사 보류(공정성: L4517 spitEscape, 호출 L4385) | rangeM(32), everySec(2.4), flightSec(≥SPIT_WARN) | L4381~4398, L4581 spitsUpdate |
| thief | 정지. 분대가 nearM 안이고 지정 행이 아직이면, 같은 열의 add 게이트 값을 초당 `drainPerSec × max(2, abs(초기값))`씩 깎는다(음수 가능). 행 통과 후 정지. 대상 행·열 = 생성 시 자기 z 바로 뒤의 첫 add 게이트 행, 자기 x의 열 | nearM(40), drainPerSec(0.35) | FOE2.thief, L4471 thiefDrain |
| healer | walker. 매 tick healRadius 안 다른 적 hp += max·healFracPerSec·DT(최대 max) | +healRadius(3), healFracPerSec(0.15) | TRAP3.heal, elites81 L6414 |
| digger | 땅속(x 고정 직진, 탄·접촉 무시, 폭발만 피격). 분대 앞 riseM(또는 이동 거리 기준) 안이면 warnSec 예고 → 분대 바로 앞에 솟으며 분대가 x 범위 안이면 `round(count × lossFrac)` 손실 → 이후 walker. 땅속으로 분대를 지나치면 소멸 | +riseM(6), warnSec(0.9), riseRadius(1.2), lossFrac(0.05) | TRAP3.mole, elites81 L6400~6413, L4419, L4820, L5317 |
| cannon | spitter의 변형: `dz < aheadM+5`, everySec마다 포탄(예고 flightSec), 착탄 반경 blastRadius 안 분대 `count × lossFrac` | aheadM(35), everySec(2.5), flightSec(1.2), blastRadius(2), lossFrac(0.1) | TRAP3.cannon, L4385~4390 |
| poison | walker. 처치 위치에 웅덩이: warnSec 예고(무해) → lifeSec 동안 처음 밟을 때 1회 `ceil(lossFrac × 겹친 폭 비율 × count)`. 갈림길 안에서는 생성하지 않음 | +warnSec(1.0), poolRadius(1.2), lifeSec(4), lossFrac(0.2) | ELITE.toxic, L4626 eliteDeath, L4605 poolsUpdate |
| splitter | walker. 처치 시 kids마리 runner 생성(hp = max × kidHpFrac, x 간격 1.6 m, 갈림길 안이면 같은 차선) | +kids(2), kidHpFrac(0.3) | ELITE.split, L4645 |
| cart | walker. 처치 또는 접촉 시 그 자리에서 drum 폭발 1회(DRUM_* 상수) | home, homeDist | TRAP3.cart, L4427(접촉)·L5330(처치), L5177 cartBlast |
| burner | walker. fire 면역(fire 장판/hazard 피해 0), slow/freeze 즉시 해제. 분대와 `dz < nearM`이면 everySec마다 자기 자리에 불 장판(patchWidth × patchLength, patchSec, 분대 손실 patchLossPerSec × DT × count — fire hazard와 같은 판정) | +nearM(40), everySec(0.6), patchWidth(1.4), patchLength(1.6), patchSec(2), patchLossPerSec | TRAP3.firez, elites81 L6415~6417, L6421 flamesUpdate |

boss summon(§5)은 같은 behavior 표를 쓴다. 웨이브 방어전(DIP-06 §5)도 같은 stepEnemy를 쓰되 homing 목표는 방어선.

### 4.2 행 칸·위험물 의미 (`Cell`, `Hazard`)

| kind | 의미 | 레거시 |
|---|---|---|
| gate add/mul/div | 3단계 applyGate(div는 올림(ceil) — 설계 총괄 승인 2026-12-11, PR #261 B안; 0 나눗셈 금지 — value ≥ 1 데이터) | L293~299 applyOp |
| fire-gate | 탄 명중마다 value += perHit(≤ max), 상한에서도 탄 흡수, 통과 시 floor(value)를 add | L4247 rowsUpdate |
| wall / crate / cage | wall: 접촉 손실 contactCost(hp); crate: 파괴 시 floor(troops × supplyMul), troopCap 적용; cage: 파괴 시 special 합류 | L4318, L5418 openCrate |
| lucky | 파괴 시 size별: 0 → 손실 `round(count × LUCKY_TRAP_FRAC)`; 1 → collectedCoins += LUCKY_SMALL_COINS, 병력 +round(count × LUCKY_SMALL_FRAC); 2 → +round(count × LUCKY_MID_FRAC); 3 → +round(count × (group ? LUCKY_BIG_FRAC_GROUP : LUCKY_BIG_FRAC_SOLO)). 모두 max(1, ·). group이 같은 나머지 lucky는 즉시 봉인(파괴 불가·보상 없음, cue). 레거시의 총기 단계 상승은 없음(무기는 loadout 고정) | L5392~5408 |
| saw | z0~z1, x±width/2 구역: 처음 닿을 때 cost, 이후 닿아 있는 동안 손실(데이터 cost 기준) | L4333 sawsUpdate, SAW2 L703 |
| drum | speed로 분대 쪽 굴러옴(0 = 정지). 탄으로 hp 0 또는 explode=true이고 분대 접촉 → DRUM_* 폭발(적·벽·상자 피격, 분대 반경 안 DRUM_NEAR_FRAC) | L5182 drumBlast, TRAP3.roll |
| pool / fire | 구역 안에 있는 동안 lossPerSec × DT × count(fire는 적에게도 피해, burner 면역, ice 해제) | L4605, L6421 |
| fog | z0~z1 동안 시야 제한(투영에 fog 플래그, 판정 무관) | L2734 fogUpdate |
| mine | 분대 접촉 → 손실 cost, 적 접촉 → 폭발(적 피해). 1초 내 중복 손실 없음 | L6371 minesUpdate |
| rock | 분대가 warnSec 앞 거리에 오면 그림자 예고 → 낙하: 분대 x 범위면 cost, 적 깔림(brute는 hp 절반), 드럼 폭발 | L6347 rocksUpdate, TRAP3.rock |
| pad | 분대 중심이 x 범위 안에서 지나가면 전진 속도 × mul(구역 끝까지) | L4162 padsUpdate |
| wind | z0~z1 동안 분대·적 x += push·DT(edge clamp) | L6385 windsUpdate |
| fork | z0~z1 갈림길: 분대는 한쪽 차선(x 부호)으로만, riskySide는 데이터 의미(보상·위험 배치는 rows/spawns가 표현). 안에서는 spitter/poison 생성 보류 | L1115 divAt |
| lanes | z0~z1 칸막이: openings의 x 사이만 통과, 분대·적 모두 칸 넘기 불가 | L1080 laneAt |
| door | 탄 피해 × DOOR_*_MUL, hp 0 전 접촉 시 wall과 같은 손실 | L1403, L4832 |
| shutter | 열림 = `((t/periodSec + phase) mod 1) < openSec/periodSec`. 열림: 분대·탄 통과. 닫힘: door와 같음(hp, DOOR_*_MUL). hp 0 → 영구 개방 | L6370 shutOpen, TRAP3.shutter |

결정론 규칙: RNG 호출은 위 순서의 고정 위치에서만(5 등장 분산, 6 행동 분산, 13 보스 대상 선택, 탄종 확률). `project()`·`drainCues()`는 RNG를 쓰지 않는다. 엔티티 처리 순서 = 배열 순서(생성 순).

## 5. 보스 (BT04)

**2026-12-11 사용자 확인**(PR #261: "지나친 정교화보다 기존 게임에서 검증된 전투 감각을 보존하고, 종료 보장과 공격 판정의 공정성을 확보"): 보스는 레거시처럼 분대 쪽으로 걸어와 붙고, 공격은 한 번에 하나, 예고 시간은 공정성 규칙 이상, 판정은 보여 준 대로 한다. 출처: 레거시 `bossUpdate`(core.js @750602fb L5755~5860), `bossPatUpdate`(L5555~5625), `spitsUpdate`(L4581), roster.js L600~602 `BOSS_PAT`.

데이터: `BossDef.walkSpeed`(m/s, ≥ 0; 레거시 기본 1.3 — L4211), `hitHalfWidth`, 패턴 `slam{width}`, `charge{speed}`(돌진 m/s, > 0), `barrage{shots, gapSec, radius}`(발 수, 간격 s, 착탄 반폭 m — 레거시 volley n 3 / gap 0.7 / SPIT_R 1.2), `summon`, `shield`. 모든 공격의 `warnSec`·`cost`·`everySec`.

```
init: hp = boss.hp, phase 0, timers[p] = p.everySec, attack = null, spits = [], clash = false, stun = 0
update (tick 13, 보스 생존 시):
  phase = 마지막 phase 중 hp/maxHp ≤ belowHpFrac (phases는 belowHpFrac 내림차순 정렬 검증 — compiler)
  phase 변경 → boss-phase cue, 새 phase의 timers = everySec (진행 중인 attack은 유지 — 보여 준 대로 판정)
  shield 남은 시간 -= DT
  x += clamp(분대 x − x, ±BOSS_TRACK·DT), |x| ≤ min(BOSS_X_MAX, edge)
  날아가는 탄(spits): left -= DT, 0 → 분대 몸(±hitHalf(R))이 x ± r과 겹치면 손실 cost [cause boss] (기절·충돌 중에도)
  reach = 분대 z + SQUAD_DEPTH·R + BOSS_REACH_FRAC·radius
  stun > 0 → stun -= DT, 남았으면 끝(걷기·패턴 없음)
  z > reach: 돌진(예고·질주) 중이 아니면 z = max(reach, z − walkSpeed·DT)
  아니고 충돌 전이며 질주 중이 아님 → clash 시작: 진행 중 attack 취소, clashCd = CLASH_FIRST
  clash: clashCd -= DT, 0 → stomp 손실 ceil(CLASH_FRAC·count) + CLASH_ADD [cause boss], clashCd = CLASH_EVERY; 끝(패턴 정지)
  진행 중 attack:
    slam: left -= DT, 0 → 분대 중심이 slamZone(x0, x1, R) 안이면 손실 cost
    charge 예고: left -= DT, 0 → 질주 시작(보스는 예고 동안 멈춰 선다)
    charge 질주: z = max(reach, z − speed·DT); 도착 → slamZone 안이면 손실 cost, z = reach(다음 tick clash)
                 아니면 빗나감: z = reach + CHARGE_NEAR, stun = CHARGE_MISS_STUN
    barrage: 시작 다음 tick부터 gapSec마다 분대 현재 x에 한 발(예고 = max(warnSec, 공정 예고)), 다 쏘고 모두 떨어지면 끝
    attack 끝 → 그 패턴 timers = everySec (같은 phase일 때)
  for p in phase.patterns (데이터 순서; 진행 중이거나 이번 tick에 끝난 패턴은 건너뜀):
    timers[p] -= DT; ≤ 0이면
      slam/charge/barrage: tick 시작에 attack이 있거나 탄이 날아가면 대기(레거시 busy L5815) — 공격은 한 번에 하나
        slam: 대상 x = 분대 x; rng < SLAM_OTHER이면 clamp(분대 x + (분대 x > 0 ? −1 : 1) × (width + SLAM_EDGE·R), −edge, edge) (slam 1회당 rng 1번)
              구역 = 대상 x ± width/2, 예고 = max(warnSec, slamFairWarn(분대 x, vx, R, 구역, 구역 폭, edge))
        charge: z − reach > CHARGE_MIN_DIST일 때만; 구역 = 분대 x ± hitHalfWidth, 예고는 slam과 같은 공정 규칙
        barrage: attack 시작
      summon: 보스 앞(z − radius)에 count마리, x = rng 균등(±edge); shield: durationSec 동안 피해 × (1 − absorbFrac)
      (summon·shield는 attack과 무관하게 자기 타이머로)
  crownBreak = true: hp가 50% 이하가 되는 첫 tick에 crown-break cue(표현 전용)
처치: hp ≤ 0 → boss-defeat cue, phase won
```
**설계 총괄 결정(#261 요청 2):** 위 연속 좌표 조준 및 charge 기본 반폭 = `BossDef.hitHalfWidth` 채택(레거시 칸 맞춤을 단순화한 의도적 차이). slam/charge 판정은 고정된 원구역 [x0,x1]을 판정 시점 분대 R로 `SLAM_EDGE × R`만큼 좌우 확장한 구간에 분대 중심 x가 포함되면 명중(양끝 포함). 화면 warnZones도 동일 구간을 길 끝으로 자른 값이며 현재 R과 동기화한다. 공격 구역·비용은 예고 시점에 고정, phase 변경으로 취소/재조준하지 않는다(기존 근접 전환 등 §5의 명시적 취소는 유지). 다른 공격 진행/판정 tick에 새 공격을 시작하지 않고 summon/shield는 독립. 예고는 max(warnSec, 공정 회피 시간). 양쪽 출구가 없는 폭은 예고 연장으로 해결할 수 없으므로 실제 encounter/병력 범위로 회피 가능성을 데이터 인수 시 검증한다(HL01/V04 HOLD); 현재 합성 테스트 통과만으로 실제 폭의 공정성을 승인하지 않는다.

- 레거시에서 옮기지 않는 것: 분노 ×1.25 걷기·×0.8 내려찍기(카탈로그 필드 없음), 개편 판 넉백(BOSS_KNOCK)·돌진 막기(CH.block/push), 칸(lane) 맞춤 구역(구역 폭은 데이터), 질주 중 칸 중앙으로의 x 이동.
- 회피 가능성(2026-12-11, PR #261·#268 ⑦ 검토 P1-5; 사용자 방향 "공격 판정의 공정성"): 예고 시간이 길어도 출구가 없으면 피할 수 없다. 레거시는 칸 구조로 늘 한 칸을 남겼다(넓은 내려찍기도 가장자리 한 칸, L5826~5841). 새 제품은 폭이 데이터이므로, 위 설계 총괄 결정의 데이터 인수 검증(HL01/V04)과 별도로 엔진도 runner factory(create·restore 공통)에서 시작 전에 검사한다(이 엔진 검사 통과가 실제 데이터의 공정성 승인은 아니다). troopCap 병력의 R(최대 몸 크기)에서 각 공격의 분대 중심 피격 폭 W가 `W + 2·0.01 ≤ 2·edge`(fairWarn 출구 여유 0.01 m, L166~180)가 아니면 그 코스를 거절한다. W = slam `width + 2·SLAM_EDGE·R`, charge `2·hitHalfWidth + 2·SLAM_EDGE·R`, barrage `2·(radius + hitHalf(R))`. 이 폭이면 구역이 길 어디에 놓여도 한쪽 출구가 길 안에 남는다(대상 x가 길 끝으로 잘려도 성립). R은 병력에 따라 커지기만 하므로 최댓값 하나로 충분하다. 콘텐츠 검사는 같은 판정을 R = RADIUS_CAP으로 쓸 수 있다.
- 종료 보장: walkSpeed > 0이면 보스가 반드시 분대에 붙어 밟기로 병력이 줄고, maxTicks도 있다. walkSpeed = 0인 보스는 분대 총의 사거리가 `lengthM − arenaZ − radius` 이상이어야 시작한다(runner factory 거절).
- 투영(§8): 보스 엔티티에 `warn`(예고 중인 공격 종류), `warnZones`(분대 중심 기준 맞는 범위 [x0, x1]를 ±edge로 자른 것과 판정까지 남은 초 — charge 예고 중에는 남은 예고 + 지금 분대 기준 질주 거리 / speed, 질주 중에는 남은 거리 / speed로 끊김 없이 줄어든다; slam/charge 1개, barrage 날아가는 탄마다 1개; 레거시 slamZone L150 "화면도 이 범위를 그린다"), `shield`(남은 초, absorbFrac) 또는 null, `action`(walk/hold/dash/stun/clash).
- 보스 이름/외형/컷인은 표현(DIP-09). 처치 후 연출 장면은 after-win scene(데이터)이며 전투는 결과만 만든다(BT04: “실제 보스 상태/격파 결과와 후속 컷 일치”).

## 6. 키트 효과 의미 (BT03/GR01) — 수치는 데이터, 의미는 여기서 고정

패시브는 전투 시작부터, 액티브는 `activeLeft > 0` 동안(즉발형은 cast 시 1회) 적용. 출처: leader의 kit.passive·kit.active, 각 support의 kit.supportPassive(snapshot에서 해석됨). 같은 kind가 여러 출처면 곱(mul류) 또는 합(frac류, 상한 FRAC_CAP).

| kind | 의미 |
|---|---|
| damage-mul | 분대 탄 피해 ×value(includeGateFire면 fire-gate 상승량에도) |
| gate-add-mul | add 게이트 **양수** 값 ×value(올림). 음수 add·div에는 무효 |
| loss-reduction | causes의 손실 L → L − floor(L·frac) |
| heal-recent | cast 시 floor(frac × recent 5초 손실) 회복(cap 이하), recent 초기화 |
| share-heal | medic 특수병의 회복량 +frac 배 |
| knockback | cast 시 앞 reach m·옆 side m 안 적을 push m 뒤로, stunSec 정지; 보스는 bossStunSec |
| snipe | 지속 중 intervalSec마다 hp 최대 적(보스 우선) 1회, 피해 damageFrac × squadDps |
| artillery | cast 후 delaySec 뒤 shells발, 적 밀집 중심(최다 적 x 구간)에 radius 범위 피해 damageFrac × squadDps |
| gate-boost | 다음 rows개 게이트 행: add 양수 ×2, mul +1, div 무효 |
| spawn-supply | cast 시 aheadM 앞에 보급 상자(통과 시 floor(troopFrac × count)) |
| special-fire-mul / fire-rate-mul / range-mul | 특수병 사격 속도 / 분대 발사 간격 ÷value / 탄 사거리 × |
| boss-bonus-cap | 보스 대상 피해 ×value |
| ammo-effect-mul | 탄종 효과 크기 ×value |

V0 L2 뭉치(데이터 예): active = [damage-mul {lerp:[1.12,1.25]}, gate-add-mul {lerp:[1.2,1.4]}], cooldown 16, duration 5 — 레거시 HEROES.mungchi(roster.js L82~)에서 provisional로 이식(UD-01). “실제 효과” 검증 = 같은 seed/입력에서 스킬 사용 vs 미사용의 처치 시간/병력 차이가 0이 아님(V06).

새 효과 종류가 필요하면 계약 변경(설계 총괄). 캐릭터 11인 키트 배정은 HL01(데이터 승인 후 공급).

## 7. 특수병·탄종

특수병(SpecialDef.role): medic(주기 회복 params.healPerSec), sniper(params.interval, damageFrac), rocket(params.interval, radius, damageFrac), flame(params.range, dps). 레벨 scalar는 `scalarAt`. 합류 = cage 파괴. 생존 수 → `specialsAlive`(보상 perSpecial).
탄종 효과(AmmoEffect): none/pierce/explode/freeze/shock/corrode/rapid/heal — 탄 명중 시 적용, 크기 × ammoEffectMul. heal: 탄 피해의 convertFrac만큼 recent 손실 회복(치료탄; 공개 가드는 DIP-08).

## 8. 결과·투영

- 결과: `RunnerResult`(battle.ts). stars는 세션이 계산(DIP-02 §4.3). `finalHash = stateHash(state)`.
- 투영: 분대(x,z,radius,count,specials), 엔티티 목록(적·보스(§5 warnZones·shield·action 포함)·게이트·구조물·위험물·탄), HUD(troops/cap/progress/skill/boss). 렌더는 이 값만 사용(그림-충돌 일치: 반경/폭은 투영 값 그대로).
- abort: phase lost가 아닌 `aborted` 결과(stars 0, 보상 없음, day 증가 없음). `abort-battle(runId)`은 app이 처리한다(00 §5.3): runId 일치 확인 → `session.abort()` → 같은 명령 commit에서 active = settlement → op:settle. 복원 실패(손상 checkpoint)는 부팅 때 `op:discard-active(restore-failed)`가 판을 버린다(정산 없음, 00 §5.1).

## 9. 생성형 encounter (campaign-v1) — HOLD 경계

레거시 `buildLevel`(L1737)·caltable/cyctable은 A03(H). 승인된 스테이지 구성이 오기 전까지 V0~V1은 **authored** encounter 데이터만 사용한다. 생성기를 쓰려면 params 이름·범위와 공정 예고 규칙을 이 문서에 추가하는 계약 변경을 먼저 한다.

## 10. 레거시 이식표

| 대상 | 판정 | 이식 단위 |
|---|---|---|
| core.js L112 touches, L129 moveTime, L146 fairWarn, L255 rand, L267 dps, L293 applyOp | P | move.ts/fire.ts/math.ts(이미 일부) |
| L4045 step 순서, L4241 pickCell, L4247 rowsUpdate, L4366 foesUpdate, L4687 fire, L4774 bulletsUpdate, L5316 hitFoe, L5696 bossUpdate, L5886 heroUpdate, L5898 castHero, L6499 specialsUpdate | P/R | 단위 함수로 추출, 전역 `RCAP`/emit 대신 매개변수·cue 버퍼 |
| L7443 starsFor, L7452 coinsFor | P(산식) | stars.ts / DIP-02 보상표 |
| roster.js HEROES/UNITS/GUNS/AMMO/BOSS_PAT | P/H | 데이터(provisional) |
| endless/raid/pet/combo/build 분기 | X(runner) | 다른 모드 또는 제외 |

## 11. 테스트 명세

| ID | 검증 |
|---|---|
| BT02-a | 합성 encounter: add +5 행 통과 → count+5; add −(count) → 0 → lost; arenaZ 행 포함/초과 거절; fire-gate floor(음수 포함), crate 공급 floor, 상한 적용, pierce 일반 적만·행/보스 흡수 |
| BT02-b | 이동: axis 1 유지 시 x는 edge에서 멈춤; 가속 곡선 = moveTime 표와 ±1 tick |
| BT04-a | 보스 hp 0 → won, stars 계산; 예고 중 구역 밖 이동 → 손실 0; 대체 조준 RNG 1회, slam/charge 경계 포함·투영 동일, phase 전환 유지, 공격 중복 금지; 실제 데이터 회피 가능성은 V04 |
| BT06-a | loss → stars 0; aborted → aborted 결과 |
| BT03-a | 스킬: 충전 전 입력 무시, cast 후 duration 동안 피해 ×value, uses 집계 |
| V07/Q01 | 같은 config+입력열 → 같은 result·finalHash; A/B 세션 tick 교차 진행 = 각각 단독 결과; 중복/건너뛴 live tick 거절 및 상태 무변경, 초기 cooldown/charge 0 |
| V09 | 같은 tick 입력열을 프레임 묶음 1/2/5로 공급해도 동일 결과 |
| V10 | project()/drainCues() 100회 호출 전후 snapshot().hash 동일 |
| SV02-b | snapshot→restore→계속 = 중단 없는 실행과 동일 결과 |
| V22 | 모든 encounter는 maxTicks 안에 종료(무입력 봇·오른쪽 고정 봇) |
| BT02-c | §4.1 behavior별 합성 encounter 1개씩: 예고(leaper crouch·digger warn·spitter/cannon 착탄 표식) 동안 회피 이동 → 손실 0, 무회피 → 표의 손실식과 일치; splitter kids·cart 폭발·poison 웅덩이 1회 판정 |
| BT02-d | §4.2 kind별 합성 encounter: lucky size 0~3 결과식·group 봉인, shutter 열림/닫힘 경계 tick(phase 포함)에서 탄·분대 통과 여부, door 배수, fork/lanes 칸 넘기 불가, wind clamp, pad 배수 |
