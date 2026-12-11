# DIP-02 — 영구 상태·IndexedDB·원자적 정산·reconcile

요구: SV01, SV02, SV03, ST01~ST04, BT06, GR01(점수 일관), Q02, Q06, Q07 · 단계: V0 전체 · 코드 계약: `state.ts`, `save.ts`, `commands.ts`, `determinism.ts`

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `platform/idb-repository.ts` | `SaveRepository` 구현(유일) |
| `platform/entropy.ts` | `crypto.getRandomValues(new Uint32Array(1))[0]` |
| `app/application.ts` | 명령 파이프라인(§00 5.3), 직렬 큐, 캐시, subscribe |
| `app/ops.ts` | 내부 op handler(new-game/checkpoint/terminal/settle/scene-progress/scene-complete) |
| `domain/settlement.ts` | `settleRun(game, result, catalog): {game, notices, receipt}` 순수 |
| `domain/reconcile.ts` | `reconcile(game, catalog): {game, notices}` 순수 고정점 |
| `domain/grants.ts` | `applyGrant(game, grant, key, source, catalog)` 순수 |
| `domain/facts.ts` | `buildFactReader(game, catalog, context?) → {readFact, readMetric}` (이름은 `condition.factsOf`와 구별) |

## 2. IndexedDB 어댑터

- DB `squad-next-save`, version 1, object store `slots`(out-of-line key), key `"main"`. 구 앱(`squad` 접두) DB/localStorage/캐시는 열지 않는다(I11/V16/Q06).
- 모든 쓰기 = `db.transaction("slots","readwrite")` 1개. `tx.oncomplete`에서만 resolve, `onerror/onabort` → `storage-error`(예외는 잡아서 변환). 같은 tx 안에서 `get` → 비교 → `put`.

```
initialize(initial):  tx: cur = get("main"); cur ≠ undefined → {ok:false,"exists"}
                      validate(initial) 실패 → "invalid"; put(initial) → ok
takeOver(rev, epoch): tx: cur = get; 없으면 "missing"; cur.revision≠rev ∨ cur.writerEpoch≠epoch → "stale"
                      next = {...cur, revision: rev+1, writerEpoch: epoch+1}; put → ok(next)
commit(guard, next):  tx: cur = get; 없으면 "missing"
                      cur.revision≠guard.revision ∨ cur.writerEpoch≠guard.writerEpoch
                        ∨ !deepEqual(guardOf(cur).active, guard.active)            → "stale"
                      next.revision≠guard.revision+1 ∨ next.writerEpoch≠guard.writerEpoch → "stale"
                      SaveEnvelopeSchema.safeParse(next) 실패                       → "invalid"
                      put(next) → ok(next)
read():               cur 없음 → missing; schemaVersion≠1 → incompatible; schema 실패 → corrupt(첫 문제)
readRaw()/reset():    원문 canonical JSON / delete(명시적 사용자 확인 후만)
```
- `structuredClone`으로 저장된다(IDB). 저장 값은 JSON 호환만(검증이 보장).
- 성능: envelope ≈ 수십 KB(전투 checkpoint 포함 ≤ 수백 KB 목표). 검증 비용이 프레임에 영향을 주면 checkpoint commit에서 `game` 재검증 생략 허용(game은 이전 commit에서 검증된 동일 참조일 때만) — 구현자가 측정 후 결정, 결과를 PR에 기록.

## 3. 새 게임

```
op:new-game(saveSeed):
  game = emptyGameState(saveSeed)
  기본 지급: reconcile이 unlock 참인 총기를 gunLevels[id]=1로 생성; loadout.gunId = catalog 순서상 첫 보유 총기
             catalog.ammo 중 acquire=default → loadout.ammoId = 첫 번째
  game = reconcile(game)            // feature latch(always) — 그 latch에 연결된 feature-unlocked 장면이 있으면 여기서 생성
  초기 장면: before-stage 트리거는 start-stage에서 처리(프롤로그 = 첫 stage의 before-stage 장면)
  envelope = {schemaVersion:1, catalogId, revision:1, writerEpoch:1, game, active:null}
  repo.initialize(envelope) → exists면 부팅 흐름으로 복귀(다른 탭이 먼저 만듦)
```

### 3.1 버전 경계와 복원 실패 `op:discard-active` (UD-03, DD31, 00 §5.5)

```
부팅: takeOver 후 1회
  envelope.catalogId ≠ catalog.catalogId                       → op:discard-active(reason "version")
  같은 버전, active = battle이고 factory.restore가 throw(hash 불일치) → op:discard-active(reason "restore-failed")
op:discard-active:                      // guard: 부팅 직후 envelope 그대로(active 동일성)
  discarded = active?.kind ?? null
  active = battle | settlement → 버림(세션 생성·settleRun·run receipt 없음 → 보상·별·day·통계 0)
  active = scene:
     formal reread                         → 버림(history 불변)
     formal first ∧ choices = {}           → 버림(occurrence·큐 위치 그대로 → 다음 시작은 beat 0)
     formal first ∧ choices ≠ {}           → op:scene-complete의 skip 완료와 같은 전이:
                                              history{read:false, skipped:true, omitted:false, choices}, occurrence 제거
  next = {...envelope, catalogId: catalog.catalogId, active: null, game: reconcile(game')}
  commit → ready{discarded}
```
- 변환·정리·이관 코드는 없다. 새 catalog에 없는 id가 남아 있으면 facts unknown·query 숨김(DIP-02 §5, 01 §4)이 막는다.
- 같은 catalogId면 이 op는 실행하지 않는다(정상 재개 경로).
- 다른 schemaVersion: `read()`가 `incompatible` → `new-game-required(other-version)`; 저장을 읽거나 바꾸지 않는다. 사용자가 확인하면 `reset()` → `initialize()`.

## 4. 정산 2단계 (BT06/SV01/Q02)

```
op:terminal(runId, result):            // guard: active = battle{runId}
  assert result.runId == runId, result.catalogId == catalog.catalogId
  next.active = {kind:"settlement", runId, result}; game 무변경 → commit

op:settle(runId):                       // guard: active = settlement{runId}
  if receipts.runs[runId] ∨ runSeqOf(runId) ≤ runFloor:  next.active = null (이미 정산) → commit
  {game, notices} = settleRun(game, active.result, catalog)
  {game, notices+} = reconcile(game, catalog)
  receipts.runs[runId].notices = notices 전부(settleRun + reconcile)
  next.active = null → commit           // 정산 화면 = settlement(runId) = receipts.runs[runId](notices 포함)
```
부팅 시 active=settlement이면 즉시 `op:settle` 재실행(같은 결과, 1회만 적용 — run receipt 존재 검사).

### 4.1 `settleRun(game, result, catalog)` — 순서 고정

```
 0 key = result.runId; receipts.runs[key] 있으면 그대로 반환(무변경)
   newDay = day + (outcome≠aborted ∧ mode≠defense ? 1 : 0)      // 이후 단계가 쓰는 값(DD21)
 1 mode 분기 기록
    campaign/patrol: rec = stages[stageId] ?? {0,0,0}
        win  → wins+1, bestStars = max(bestStars, stars)
        loss → losses+1;  aborted → 무변경
    endless: collection.endlessRuns+1, endlessBest = max(·, segmentsCleared); relics 기록(collection)
    defense: 경보 처리(DIP-06 §3 settlement: win → success(direct), loss → failure(direct), aborted → activeRunId만 해제)
 2 보상(outcome ≠ aborted):
      campaign/patrol: stage.rewardTableId의 행별 금액(§4.2) → wallet +=
      endless(loss만): rewardPerSegment.amount × segmentsCleared (DIP-05 §6)
      defense: 보상 표 없음 — 보상은 경보 successGrants × rewardMul.direct(1단계에서 지급)
 3 win 후속(campaign/patrol):
      stage.winMilestones 중 없는 것 → milestones[id] = {day: newDay}
      rec.wins가 이번에 0→1 이고 grants[first-win:stageId] 없음:
         grants[first-win:stageId] 기록; stage.firstWinGrants 각각 applyGrant(key: grant 고유 키)
 4 day: counters.day = newDay
 5 newDay > day(이전 값) 이면 하루 경과 처리(순서 고정):
      a 파견 귀환: returnDay ≤ newDay 인 항목을 id 순으로 처리(DIP-08 §6)
      b 부상 회복: injuredUntilDay ≤ newDay → null
      c 상점 per-day 구매 키 중 day < newDay 인 것 삭제
      d 경보: expireAlarms(DIP-06 §2) — 새 경보 생성은 이어지는 reconcile에서
      e 일상: town-pool 발생 건 생성(DIP-03 §6.1)
 6 인연 점수(outcome≠aborted, feature bond latch 있음; addPoints는 소유 캐릭터만):
      campaign/patrol/endless: result.leaderId +sortieLead, result.supportIds(중복·leader 제외) +sortieSupport
      defense: win일 때만 result.leaderId +defenseLead(지원 점수 없음)
 7 트리거 이벤트 수집(순서대로): after-win(win, context=결과), milestone(3에서 새로 생긴 것), grant(3에서 새 actor),
      npc-stage(새 단계), alarm(created/resolved/failed) → story.createOccurrences(events)   (DIP-03 §3)
 8 receipt = {runId, mode, stageId, alarmId, outcome, stars, rewards, grantKeys(이번에 새로 생긴 키), day:newDay, resultHash: result.finalHash, notices(op:settle이 reconcile 후 채움)}
    receipts.runs[runId] = receipt; 64개 초과 시 runSeq 오름차순으로 가장 오래된 것 삭제, runFloor = max(삭제된 runSeq)
```

### 4.2 보상 계산 (레거시 `core.js` coinsFor L7452 형태, 수치는 데이터)

```
row ∈ table.win (win) 또는 table.loss (loss):
  base = row.base + (win ? row.perStar*stars : 0) + row.perKills*floor(kills/row.killDiv)
  amount = Math.round(base * (100 + result.coinGainPct) / 100)
         + (row.addCollected ? collectedCoins : 0) + (win ? row.perSpecial*specialsAlive : 0)
```
`coinGainPct`·`leaderId`·`supportIds`는 세션이 `config.loadout`에서 결과로 복사한다(`ResultBase`). 정산은 결과만 입력으로 받으며 현재 편성/성장을 다시 읽지 않는다(전투 시작 시점 값으로 고정).

### 4.3 별 계산 (레거시 starsFor L7443)
`two = max(2, round(par*twoFrac))`, `three = max(3, round(par*threeFrac))`; win: remaining ≥ three → 3, ≥ two → 2, 그 외 1; loss/aborted → 0. 세션(runner)이 계산해 결과에 넣고, settlement는 다시 계산하지 않는다.

## 5. `reconcile(game, catalog)` — 고정점

모든 명령/op 뒤에 실행. 순수·멱등(같은 입력 두 번 = 같은 출력, 두 번째는 변화 없음).

```
for iter in 1..16:
  before = game
  0 stale/latePolicy: 미시작 occurrence 중 scene.stale ≠ null ∧ eligible(stale) → defer/recall/omit(DIP-03 §4)
  1 feature latch: catalog.features 순서대로 grants[feature:id] 없고 eligible(unlock) → 기록, notice,
       즉시 story.createOccurrences([{kind:"feature-unlocked", featureId:id}])   // 해금 설명 장면(DIP-03 §3), once
  2 grant rules: catalog.grantRules 순서대로 grants[rule:id] 없고 eligible(when) → grants 적용(각 grant 고유 키도 검사);
       새 actor/npc 단계 이벤트 → 즉시 story.createOccurrences(events)
  3 경보 생성: DIP-06 §2 createAlarms(milestone/rhythm, alarmClock 기반; alarm(created) occurrence 즉시 생성);
       해금된 수비대 병과·장비·총기 level 1 생성(DIP-06 §4, DIP-08 §3)
  4 인연 공개: DIP-03 §6.2 (revealed 증가 + bond 장면 occurrence 즉시 생성)
  5 모닥불: DIP-03 §6.3 (nextDay 초기화 / due 시 occurrence 즉시 생성)
  changed = canonicalJson(game) ≠ canonicalJson(before)      // 어느 단계든 바뀌면 다시 반복(구현은 dirty flag로 대체 가능, 결과 동일)
  if !changed: return
throw ContractError("reconcile did not converge")   // 데이터 순환. 명령은 invalid로 실패, 저장 무변경
```
- 같은 반복 안에서 occurrence 생성 순서(=필수 큐 순서) = 단계 순서 1 → 2 → 3 → 4 → 5. settleRun 7단계의 이벤트는 reconcile 전에 이미 생성되어 큐 앞쪽에 있다.
- 조건 평가는 매 단계 최신 game으로 한다(같은 반복 안에서 앞 단계 결과가 보인다).
- reconcile은 day를 바꾸지 않는다(하루 경과는 settlement만).

## 6. 명령 receipt와 멱등 (Q02)

- `receipts.commands[commandId] = {commandId, kind, revision, notices}`. 같은 commandId 재전송 → 쓰기 없이 원래 receipt(`replayed:true`).
- commandId는 UI가 생성(`crypto.randomUUID()` 앞 32자 또는 카운터+탭 id). 같은 버튼 연타는 같은 commandId를 재사용하지 않으므로 두 번째는 `expectedRevision` 불일치로 `stale`(이중 구매 방지).
- 가지치기: 256 초과 시 revision 오름차순 삭제. 256개 이전 명령의 재전송은 revision 검사에서 stale로 거절된다(안전).

`ack-grants(grantKeys)` [ADMISSION any]:
```
각 key: receipts.grants[key] 없음 ∨ 접두사가 ack 대상(actor: npc: rule: dev: feature:) 아님 → 명령 전체 invalid(무변경)
        content.acks[key] 있음 → 건너뜀(멱등)
        그 외 → content.acks[key] = true
지급·해금·장면 상태는 바꾸지 않는다(ST03: ack는 표시 확인일 뿐).
```

## 7. 실패 주입 시나리오와 기대 (V11~V15, Q02, Q06)

| 시점 | 기대 |
|---|---|
| 전투 중 새로고침 | 마지막 checkpoint에서 일시정지 상태로 복구. 결과 동일성: 같은 입력을 다시 주면 같은 결과 |
| op:terminal commit 전 종료 | 전투 checkpoint에서 재개(최대 300 tick 재플레이 필요) |
| op:terminal 후·op:settle 전 종료 | 부팅 시 op:settle 1회 |
| op:settle commit 후 응답 전 종료 | active=null, receipt 존재. 재부팅 시 아무것도 다시 지급되지 않음 |
| commit storage-error | 캐시·세션 그대로, UI 성공 연출 금지, 재시도 가능 |
| 두 탭 | 나중 탭 takeOver → 이전 탭 다음 commit stale → taken-over 화면 |
| 구 앱 동일 origin | 신규 DB 이름만 접근. 구 키 읽기/쓰기 0(시험: 구 키 스냅샷 전후 비교) |

## 8. 테스트 명세

| ID | 내용 | 파일 |
|---|---|---|
| SV01-a | `registerSaveContract`(실제 IDB: fake-indexeddb는 Node 단위용 보조만, 최종은 브라우저 Playwright) | `tests/save-contract.suite.mjs` |
| SV01-b | `assertSettlement` 오라클: win/loss/aborted × 첫승/반복, 재시도 무변경 | 〃 |
| SV01-c | settleRun 순수성: 입력 불변(deepFreeze 입력), 두 번 적용 = 한 번 | `tests/settlement.test.mjs`(신규) |
| SV01-d | reconcile 멱등·수렴, 순환 데이터 → invalid | `tests/reconcile.test.mjs`(신규) |
| ST04-a | 별50 규칙: 49 미지급, 50 정확히 1회(같은 정산에서 넘는 경우 포함) | 〃 |
| ST04-b | 딸깍 규칙: stage-set complete=false → 전원 3★여도 미지급 | 〃 |
| Q02 | op:terminal/settle 사이 중단·재시도·stale snapshot | 통합(V0-12) |
| Q07-a | op:discard-active(version / restore-failed): active battle/settlement → 지급·별·day·통계·run receipt 0, catalogId 갱신; scene 선택 전 → beat 0 재시작, 선택 후 → skipped 종결(점수 중복 0); 같은 catalogId → 미실행; schemaVersion 다름 → 저장 무변경 + other-version | `tests/version-boundary.test.mjs`(신규) |
| EV01-f | feature latch 1회 → feature-unlocked 장면 occurrence 1개, 재실행·재부팅 0개 추가, 큐 순서 1→2→…→5 | `tests/reconcile.test.mjs` |

## 9. 경계

- 버전 간 하위호환·변환·마이그레이션 없음(UD-03): 저장 형식이 바뀌면 `SCHEMA_VERSION`을 올리고 이전 저장은 `other-version`(새 게임 확인)으로 처리한다. catalog 변경은 §3.1. 같은 버전 안의 무결성(원자 commit·CAS·receipt·grantKey)과 완료 시점 저장(settle·scene-complete가 같은 commit)이 보장 대상이다.
- 클라우드 동기화·백업 내보내기(정상 저장)는 범위 밖(HL02급 확장, 미정).
