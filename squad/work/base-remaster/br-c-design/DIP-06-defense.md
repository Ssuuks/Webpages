# DIP-06 — 방어전·수비대·시설·자동/위임

요구: DF01, DF02, DF03, DF04, TW01(안전/경보 상태), Q03 · 단계: V2(P02 L5 첫 경보·직접 방어, P03 자동, 승인된 위임) · 코드 계약: `state.ts`(alarms/alarmClock/guard), `catalog.ts`(AlarmDef/DefenseEncounter/DefenseRules/GuardClass/Facility/Slot/Equipment, `oddsAt`), `battle.ts`(DefenseConfig/Result)

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `domain/defense.ts` | 경보 생성/만료, 자동/위임 판정, 실패 효과, 수비대·시설·장비 명령, `buildGuardSnapshot` |
| `battle/defense/session.ts` | `DefenseSession`: 방어선, 웨이브, 시설, 돌파, 시간 제한 |
| `battle/defense/facility.ts` | FacilityEffect 6종 적용, 판 내 hp·파손 ledger |
| `battle/common/*` | 이동·사격·적·보스(DIP-04) |

## 2. 경보 생성·만료 (reconcile 3단계, settlement 하루 경과 5d)

```
createAlarms(game):                                        // reconcile에서 호출(멱등)
  for def in catalog.alarms (순서):
    clock = alarmClock[def.id]
    milestone 트리거: milestones[def.trigger.milestoneId] ∧ !clock → instantiate(def); alarmClock = {anchorDay: day, lastDay: day}
    rhythm 트리거:   !clock ∧ eligible(after) → alarmClock = {anchorDay: day, lastDay: null}
                     clock ∧ (until == null ∨ !eligible(until)) ∧ def의 open 인스턴스 없음
                       ∧ day ≥ (clock.lastDay ?? clock.anchorDay) + everyDays → instantiate(def); lastDay = day
instantiate(def): alarmSeq += 1; id = `${def.id}@${alarmSeq}`
                  alarms[id] = {defId, createdDay: day, state: open, attempts:0, activeRunId:null, penalized:false, closedBy:null, closedDay:null}
                  트리거 이벤트 alarm(created) → createOccurrences (raid_form 등 장면은 데이터)

expireAlarms(game, newDay):                                // settlement 하루 경과에서만
  for open a (id 순), def.expireAfterDays ≠ null ∧ a.activeRunId == null ∧ newDay ≥ a.createdDay + expireAfterDays:
     pass → close(resolved, "expire") (보상 없음, alarmsResolved 증가 없음)
     fail → penalty(a); close(expired, "expire")
     auto → 비용 없이 판정(resolveAuto와 같은 R·odds·unitRoll 키): 성공 → success(a, "auto")
             실패 → penalty(a); close(expired, "expire")   // 기한이 지났으므로 retryAfterFailure와 무관하게 닫는다
```
- 같은 def의 open 인스턴스는 1개. blocking def의 open 인스턴스가 있으면 출격 `blocked`(fact alarm-blocking).
- **필수 경보(UD-02, 2026-12-11 결정)**: P02 L5 첫 경보는 `mandatory:true`. parseCatalog가 mandatory ⇒ blocking ∧ expireAfterDays=null ∧ retryAfterFailure를 강제한다 → 해결 전 출격 차단, 만료 없음, 패배해도 다시 열림. 이후 주기 경보는 데이터(대개 비차단·비필수).

## 3. 대응 3경로 (DF04, Q03)

```
start-defense(alarmId):            feature defense-direct, a.state open, a.activeRunId null
  runSeq += 1; runId; a.attempts += 1; a.activeRunId = runId
  launch DefenseConfig{mode:"defense", runId, catalogId, seed: deriveSeed(saveSeed, "run", runSeq),
         alarmId, encounterId: def.encounterId, guard: buildGuardSnapshot(game), loadout: buildLoadoutSnapshot(game),
         maxTicks: encounter.maxTicks}

auto-defend(alarmId):              def.mandatory → locked(UD-02: 직접 방어만); feature defense-auto, open, activeRunId null, pay(defenseRules.autoCost)
  resolveAuto(a, paid=true)
resolveAuto(a):
  R = (guardPower(game) + facilityPower(game)) / def.threat
  p = oddsAt(defenseRules.oddsCurve, R)
  u = unitRoll(saveSeed, "auto-defense", alarmId, a.attempts); a.attempts += 1
  u < p → success(a, "auto")   else failure(a, "auto")

delegate-defense(alarmId):         def.mandatory → locked; feature defense-delegate, open, activeRunId null, pay(defenseRules.delegateCost)
                                   // 위임은 경보별 수동 명령만(UD-07). 상시 자동 위임 설정 없음
  success(a, "delegate")

settlement(defense result):        a.activeRunId = null
  win → success(a, "direct");  loss → failure(a, "direct");  aborted → (attempts 유지, 효과 없음)
  defense lead 인연 +defenseLead (win)

success(a, route): close(resolved, route); alarmsResolved += 1
   successGrants: 재화/아이템 수량 × rewardMul[route] (floor, 0이면 생략); actor/npc 지급은 배수 무관, key `alarm:<id>:success`
   successMilestones 기록 → 트리거 이벤트; 이벤트 alarm(resolved)
failure(a, route): penalty(a)(1회); retryAfterFailure ? 유지(open) : close(failed, route); 이벤트 alarm(failed)
penalty(a): a.penalized ? 무시 : 효과 적용, penalized=true
   injure{count, days}: 부상 아닌 병과를 level desc, id asc로 count개 → injuredUntilDay = day + days
   lose-currency{currencyId, frac, max}: wallet -= min(max, floor(wallet × frac))
close: state, closedBy, closedDay = day; 닫힌 기록 32개 초과 시 closedDay asc 삭제
```
시간(UD-06): 방어전·자동 방어·위임은 day를 소비하지 않는다(DD21) — 방어 결과 정산은 day를 올리지 않고, auto/delegate는 명령이라 settlement를 거치지 않는다.
경합(Q03): `activeRunId ≠ null`이면 auto/delegate는 busy, 만료는 보류. 같은 경보 해결은 1회(open 상태에서만 전이). 비용 지불은 성공/실패와 무관하게 1회(명령 receipt로 멱등). 재화 부족 = insufficient(상태 무변경).

`guardPower = Σ_{classes, injuredUntilDay==null} class.power[level-1] × (1 + Σ equipment(defense-power).perLevel × level)`
`facilityPower = Σ_{placed facilities} level × defenseRules.facilityPowerPerLevel`

## 4. 수비대·시설·장비 명령 (DF02)

| 명령 | 조건 | 효과 |
|---|---|---|
| (reconcile) | feature guard ∧ eligible(unlock)인 병과·장비는 미보유면 level 1로 생성(무료, 레거시 open/기본 1단계) | classes[id]={level:1, injuredUntilDay:null}, equipment[id]=1 |
| guard-class-up(classId) | 보유, level < maxLevel, 미부상, pay(levelCost.steps[level-1]) | level+1 |
| facility-buy(facilityId) | feature facilities, eligible(unlock), 미보유, pay(buyCost) | facilities[id] = {level:1, slotId:null} |
| facility-upgrade | 보유, level < maxLevel, pay(upgradeCost.steps[level-1]) | level+1 |
| facility-place(facilityId, slotId|null) | 보유, slot.kind == facility.slotKind, eligible(slot.unlock), 슬롯 비어 있음(다른 시설이면 limit) | slotId 설정/해제 |
| equipment-up | 보유, level < maxLevel, pay(cost.steps[level-1]) | level+1 |
| service-action(heal-injuries) | DIP-07 서비스 | 모든 부상 해제 |

“8시설 실제 접근·구매·슬롯 검증, 두 후기 시설 C2 확보”: 시설 목록·해금 조건·슬롯은 데이터(mg_tower/mortar는 C2 조건). 재화 중복 없음 = 모든 비용은 `pay` 단일 경로.

## 5. 방어 전투 세션 (DF03)

상태: `tick, elapsed, waveIndex, squad(x, vx, count, specials, skill, fire), foes[], boss|null, facilities[]{facilityId, slotId, level, hp, maxHp, cooldown, broken, dealt, taken}, breaches, stats`.

```
init: count = encounter.startTroops (직접 방어의 병력은 encounter 데이터. 수비대 병과 power는 자동 판정용이며 직접 방어에는 guard snapshot의 classes가 특수 효과 없이 표시만 된다 — 병과별 직접 방어 효과가 승인되면 KitEffect처럼 계약 확장)
      facilities = guard.facilities 중 encounter.slotIds에 배치된 것, hp = scalarAt(facility.hp, level)
step(input):
  1 이동(가로, DIP-04 move, clamp ±encounter.edge), 전진 없음(방어선 z = lineZ 고정)
  2 웨이브: elapsed ≥ waves[waveIndex].atSec → spawns 생성(z = encounter.spawnZ, x="spread"면 rng 균등), waveIndex+1; bossAtSec 도달 → 보스(z = spawnZ)
  3 적 update: lineZ 방향으로 이동. 앞 슬롯(front) 시설과 같은 칸이면 시설 공격(taken += , hp ≤ 0 → broken)
     barrier 시설이 칸을 막으면 적 정지·공격. 방어선 도달 → breaches += 1, 손실 contactCost(foe.hp, encounter.soldierHp) [cause breach](DIP-04 공통), 적 제거
  4 시설 update(broken 제외): turret(사격), light(사거리 내 적 표시·명중 보정), alarm-bell(첫 돌파 시 slow), supply(분대 fireMul), heal(perSec 회복)
  5 스킬·분대 사격·탄·특수병(DIP-04 9~12)
  6 보스 update(DIP-04 §5)
  7 종료: breaches ≥ breachLimit ∨ count == 0 → loss; elapsed ≥ timeLimitSec ∧ 모든 웨이브 등장 ∧ (보스 없음 ∨ 보스 처치) ∧ 화면 적 0 → win
          tick ≥ config.maxTicks(= encounter.maxTicks) → loss
결과: DefenseResult{breaches, remainingTroops, facilities ledger(dealt/taken/broken)}
```
- 시설 파손은 **판 안에서만**(DF03). 영구 level은 정산에서 바뀌지 않는다. 방어 실패의 영구 피해는 `failureEffects`(부상/재화)뿐이며 데이터로만 정의된다.
- 레거시 D8 방어선(36셀)·웨이브·시설 8종 검증 기준(A05/A06)은 `defenseEncounters`/`facilities` provisional 데이터와 봇 측정으로 재검증(DIP-10 §5).

## 6. 레거시 이식

| 대상 | 판정 |
|---|---|
| defense.js L20 DEF(odds/auto/hire/reward/deep/facCost), L90 raidOdds | P(수치 → DefenseRules/AlarmDef provisional, 곡선은 `oddsAt`) |
| defense.js L168 autoCalc, L210 applyLoss, L243 autoDefend, L272 hireDefend, L291 syncDefense | R(§3으로 재표현, Math.random 기본 인자 제거 → unitRoll) |
| guard.js L86 raidDue, L95 claimDirectRaidSettlement, L253 winRaid, L288 loseRaid, L317 formGuard | R(경보 상태기계·정산으로) |
| facilities.js L2~37 시설 스펙·피해 ledger | P/R(§5 facility.ts) |
| core.js L3285 raidRow~L3504 newRaid, raidtable.js | P/R(DefenseEncounter 데이터와 웨이브 루프) |
| 소모품(임시 경비/탄약/조명탄) | **포함**(2026-12-11 사용자 결정, DF05 — 서사 성장 계약 §6 전술장비 앵커; BR-C-P1에서 명령 확장) |
| 침식 흔적·잠든 주민 | 제외 유지(UD-08) |

## 7. 테스트 명세

| ID | 검증 |
|---|---|
| DF01-a | milestone 경보: 마일스톤 직후 1개 생성, 재정산/재부팅에도 1개; 장면 트리거 alarm created |
| DF01-b | blocking 경보 open 동안 start-stage blocked, 해결 후 허용 |
| DF01-c | mandatory 경보(UD-02): auto-defend·delegate-defense → locked(상태·재화 무변경), AlarmView.auto/delegate = null, 직접 패배 → open 유지·재도전, 만료 없음; parseCatalog가 mandatory ∧ (비차단 ∨ 만료 ∨ 재도전 불가) 거절(계약 테스트 존재) |
| DF04-e | 방어 정산·auto·delegate 전후 counters.day 불변(UD-06) |
| DF02-a | 시설 슬롯 종류 불일치 거절, 슬롯 1개 1시설, 비용 1회 차감 |
| DF03-a | 판 내 시설 hp 0 → broken·효과 정지, 다음 방어전 시작 시 hp 최대(영구 level 불변) |
| DF04-a | auto: 같은 alarmId·attempts → 같은 결과(키드 롤), R과 곡선 경계값 |
| DF04-b | delegate: 항상 성공, rewardMul 적용, 비용 부족 insufficient |
| DF04-c | failure: penalty 1회(두 번 실패해도 1회), retryAfterFailure false면 failed로 닫힘 |
| DF04-d | 만료 pass/fail/auto, activeRunId 있으면 보류 |
| Q03 | start-defense 중 auto/delegate busy; 재화 음수 0; 해결 1회 |
| DF03-b | 웨이브 봇: 무입력/고정 봇이 timeLimit 내 종료, 시설 효과 on/off 차이 > 0 |
