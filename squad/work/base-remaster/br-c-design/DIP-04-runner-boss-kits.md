# DIP-04 — 일반 전투(campaign/patrol)·보스·캐릭터 키트

요구: BT01, BT02, BT03, BT04, BT06, GR02(편성 snapshot), ST02, SV02(결정론) · 단계: V0(L1 +/− 게이트·자동사격·일반 적·실제 보스, L2 뭉치 스킬) → V1(P01 전 구간, 특수병·보리/모루 키트) → V2/V3(전 적/보스/탄종/총기) · 코드 계약: `battle.ts`, `catalog.ts`(Encounter/Enemy/Boss/Gun/Ammo/Special/Kit), `battle/common/math.ts`

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `battle/common/constants.ts` | 엔진 물리 상수(ENGINE_RULES). 값 변경 = `ENGINE_RULES_VERSION` 증가(rulesId에 포함) |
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
| ACCEL / VMAX / DECEL / TURN | 80 / 11 / 100 / ACCEL+60 | L129~140, step |
| CONTACT_GRACE / SQUAD_DEPTH / SOLO_HALF | 0.12 / 0.55 / 0.34 | L105~108 |
| TROOP_EXPONENT | 0.8 (`dps ∝ n^0.8`) | L267 dps |
| SLAM_EDGE / SLAM_HIT 기본 | 0.4 / (데이터 cost로 대체) | L118~124 |
| WARN_MIN / REACT_FAR | 0.7 / 0.45 (공정 예고 하한) | L127~128, L139~150 fairWarn |
| SPAWN_AHEAD | 45 m (분대 앞 이 거리 안의 spawn을 생성 — 레거시 WAKE) | L91 |
| SLAM_OTHER | 0.1 (slam이 분대가 없는 칸을 노리는 확률) | L119 |
| FRAC_CAP | 0.95 (frac 합산 효과 상한: loss-reduction·heal-recent 등) | L5914 |

`ENGINE_RULES_VERSION`(정수)은 위 값 중 하나라도 바뀌면 +1(rulesId에 포함, DIP-01 §4).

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
    config = {mode: stage.mode, runId, rulesId, catalogId, seed, loadout, stageId, encounterId: stage.encounterId,
              par: stage.par, starTwoFrac: star.twoFrac, starThreeFrac: star.threeFrac,
              maxTicks: stage.maxTicks, troopCap: stage.troopCap}
    return {launch: config}
```

## 4. Runner 상태와 tick 순서 (레거시 core.step 순서 보존, 전역 mutable 제거)

상태 `RunnerState`(JSON): `tick, phase('run'|'arena'|'won'|'lost'), z, x, vx, count, recent[](최근 5초 손실 링버퍼 300칸 합계 방식), specials[], skill{charge, activeLeft, uses, boostRows}, fire{cooldown}, bullets[], rows[](done, cells 상태: fire-gate 현재값, wall/crate/cage hp), hazards[], foes[], boss|null, stats{kills, collectedCoins, lossByCause}, nextId`.

```
step(input):                                   // 정확히 1 tick
  if phase ∈ {won, lost}: return
  tick += 1
  1 이동: target = input.move
        axis a(-1..1): 목표 속도 a*VMAX, 가속 ACCEL(반대 방향이면 TURN), 입력 0이면 DECEL로 정지
        target x: 남은 거리 기준 동일 가속 규칙으로 접근(오버슈트 없음)
        x = clamp(x + vx*DT, -edge, +edge)
  2 전진: phase run이면 z += speed*DT; z ≥ arenaZ → phase arena, 보스 생성(boss.ts init), 남은 코스 적 제거
  3 행 통과: done 아닌 row 중 row.z ≤ z → done, idx = pickCell(row, x)(경계는 왼쪽 칸 — 레거시 L4241)
        gate: before=count; value' = kit 수정(gate-add-mul, gate-boost); count = applyGate(count, op, value', troopCap)
              count < before → lossByCause.gate += before-count; recent에 기록
        fire-gate: count = applyGate(count, add, 현재값, cap)
        wall(hp>0): 손실 contactCost(hp, soldierHp) [cause wall], kit loss-reduction 적용
        crate/cage(hp>0): 효과 없음(쏴서 열어야 보상)
        count == 0 → lost
  4 위험물 update(hazards 각 kind의 순수 step; 피해는 cause별 손실)
  5 등장: spawns 중 spawn.z ≤ z + SPAWN_AHEAD → foes 생성(x="spread"면 rng로 균등 분산, 생성 순서 = spawns 순서)
  6 적 update: foes 순서대로 stepEnemy[def.behavior](foe, def, ctx) → {foe', squadLoss, spawned[], projectiles[]}
        분대 접촉(touches) → 손실 contactCost(foe.hp, soldierHp) [cause foe], foe 제거
  7 적 투사체/장판 update
  8 count == 0 → lost
  9 스킬: activeLeft > 0 → activeLeft -= DT(0 되면 skill-end cue)
        activeLeft == 0 ∧ charge < 1 → charge = min(1, charge + DT/cooldownSec)   (cooldownSec는 snapshot에 레벨 반영됨)
        input.skill ∧ charge ≥ 1 ∧ activeLeft == 0 → cast: charge=0, activeLeft=durationSec, uses+1, 즉발 효과 실행(§6)
 10 사격: cooldown -= DT; cooldown ≤ 0 → volley = volleySize(count); 탄 volley개를 분대 폭에 균등 배치
        탄 피해 = squadDps(count) * interval / volley; cooldown += interval / fireRateMul
 11 탄 update: 전진, 첫 충돌 대상(앞쪽 z 순: foe/boss/fire-gate/wall/crate/cage) 처리, 탄종 효과, pierce 소모
        foe hp ≤ 0 → kills+1, 처치 cue; crate 파괴 → count += troops; cage 파괴 → special 합류
 12 특수병 update(medic/sniper/rocket/flame — §7)
 13 보스 update(arena): §5
 14 종료: boss.hp ≤ 0 → won(stars = starsFor(count, par, rule)); count == 0 → lost; tick ≥ maxTicks → lost(시간 초과)
```

`squadDps(n) = loadout.gun.damage * n^TROOP_EXPONENT * loadout.fireMul * kitDamageMul(active/passive)`
- `loadout.gun.damage`는 snapshot이 이미 레벨 반영(`gun.damage × (1 + damagePerLevel × (level−1))`, DIP-08 §3). 세션은 레벨을 다시 곱하지 않는다. `loadout.fireMul`은 영구 강화/연구 곱.
- 레거시 `dps = 6*n^0.8*WEAPON[tier]*(1+0.05*fireLv)`와 같은 형태(6*WEAPON[tier]는 gun.damage, 0.05*fireLv는 fire 트랙 perLevel 데이터).

결정론 규칙: RNG 호출은 위 순서의 고정 위치에서만(5 등장 분산, 6 행동 분산, 13 보스 대상 선택, 탄종 확률). `project()`·`drainCues()`는 RNG를 쓰지 않는다. 엔티티 처리 순서 = 배열 순서(생성 순).

## 5. 보스 (BT04)

```
init: hp = boss.hp, phaseIndex = 0, timers[pattern] = pattern.everySec (첫 발동은 BOSS_FIRST 지연 = phase 첫 패턴 everySec)
update:
  phaseIndex = 마지막 phase 중 hp/maxHp ≤ belowHpFrac (phases는 belowHpFrac 내림차순 정렬 검증 — compiler)
  phase 변경 → boss-phase cue
  for p in phase.patterns (순서):
    timers[p] -= DT
    if timers[p] ≤ 0 ∧ !warning[p]: 예고 시작 warn = p.warnSec (≥ fairWarn 하한 검증: compiler가 warnSec ≥ WARN_MIN 검사)
          대상 x: 분대 위치 또는 rng로 다른 칸(slam: 확률 SLAM_OTHER — §2 엔진 상수)
    warning 종료 → 판정(slam: 구역 안이면 손실 cost [cause boss]; charge/barrage 동일; summon: 적 생성; shield: absorbFrac 지속)
          timers[p] = p.everySec
  crownBreak = true: hp가 50% 이하가 되는 첫 tick에 crown-break cue(표현 전용)
처치: hp ≤ 0 → boss-defeat cue, phase won
```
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
- 투영: 분대(x,z,radius,count,specials), 엔티티 목록(적·보스·게이트·구조물·위험물·탄), HUD(troops/cap/progress/skill/boss). 렌더는 이 값만 사용(그림-충돌 일치: 반경/폭은 투영 값 그대로).
- abort: phase lost가 아닌 `aborted` 결과(stars 0, 보상 없음, day 증가 없음). `abort-battle(runId)`은 app이 처리한다(00 §5.3): runId 일치 확인 → `session.abort()` → 같은 명령 commit에서 active = settlement → op:settle. 세션이 없으면(복원 실패) catalog-mismatch 경로의 `abandonedResult`를 쓴다.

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
| BT02-a | 합성 encounter: add +5 행 통과 → count+5; add −(count) → 0 → lost |
| BT02-b | 이동: axis 1 유지 시 x는 edge에서 멈춤; 가속 곡선 = moveTime 표와 ±1 tick |
| BT04-a | 보스 hp 0 → won, stars 계산; 예고 중 구역 밖 이동 → 손실 0 |
| BT06-a | loss → stars 0; aborted → aborted 결과 |
| BT03-a | 스킬: 충전 전 입력 무시, cast 후 duration 동안 피해 ×value, uses 집계 |
| V07/Q01 | 같은 config+입력열 → 같은 result·finalHash; A/B 세션 tick 교차 진행 = 각각 단독 결과 |
| V09 | 같은 tick 입력열을 프레임 묶음 1/2/5로 공급해도 동일 결과 |
| V10 | project()/drainCues() 100회 호출 전후 snapshot().hash 동일 |
| SV02-b | snapshot→restore→계속 = 중단 없는 실행과 동일 결과 |
| V22 | 모든 encounter는 maxTicks 안에 종료(무입력 봇·오른쪽 고정 봇) |
