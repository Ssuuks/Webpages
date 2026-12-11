# DIP-03 — 공통 사건 실행·일상·모닥불·인연

요구: EV01~EV08, ST03, GR01(인연), TW03(진입), VN02(선택) · 단계: V0(시나리오 장면 최소: 프롤로그 before-stage, join_mungchi after-win) → V1(일상·인연·모닥불·광장) → V2/V3(경보 반응·엔딩 변형) · 코드 계약: `catalog.ts`(SceneDef, RelationshipRules, AmbientLine), `state.ts`(content/relationship/camp, Active.scene), `scene.ts`, `commands.ts`

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `domain/story/triggers.ts` | `createOccurrences(game, events, catalog)` |
| `domain/story/session.ts` | start/skip/choose/dismiss/complete 순수 전이, latePolicy/stale |
| `domain/story/townpool.ts` | 일일 장면 materialize |
| `domain/relationship.ts` | 점수 가산, 인연 공개, 모닥불, 광장 |
| `app/scene-controller.ts` | 활성 장면의 메모리 cursor, 저장 주기, 완료 op, continuation 실행 |
| `ui/scene-player/*` | `SceneView.frame` 표시(DIP-09) |

## 2. 네 가지 정책(EV01)과 공통 실행

| system | 트리거 | 기본 정책(데이터로 지정) |
|---|---|---|
| scenario | before-stage, after-win, milestone, grant, npc-stage, alarm, feature-unlocked | 대부분 required=true, once, skip finish |
| daily | town-pool, after-win(반응), alarm | optional, repeat 가능, latePolicy omit |
| camp | camp | optional, once(인덱스별 장면), 선택지 필수 |
| bond | bond-stage | optional, once, 실제 열람(read) 기록이 후속 조건 |

모든 system은 같은 occurrence/큐/세션 코드를 쓴다. system별 분기는 §6의 생성 규칙뿐.

## 3. 발생 건 생성 `createOccurrences(game, events, catalog)` (EV01/EV02/EV05)

```
TriggerEvent = {kind, keys, context: TriggerContext}     // context: runId, stageId, alarmId, outcome, participants
for ev in events (입력 순서 유지):
  cands = scenes.filter(s => matches(s.trigger, ev)).sort(priority desc, id asc)
  for s in cands:
    occId = s.repeat == "once" ? s.id : `${s.id}@${triggerKey(ev)}`      // §01 1.1
    if occurrences[occId] or history[occId]: continue                    // 동일 발생 건 1회
    F = facts(game, catalog, ev.context)
    if !eligible(s.condition, F): continue                               // 기록 없음(이 이벤트에 해당 안 함)
    variant = first v in s.variants with eligible(v.when, F)             // 마지막은 always → 항상 존재
    occurrences[occId] = {id, sceneId, triggerKey, createdDay: day, variantId: variant.id, required: s.required, context}
    if s.required: queue.push(occId)
```
- 트리거 매칭: `before-stage`/`after-win`→stageId, `milestone`→milestoneId, `grant`→actorId, `npc-stage`→actorId+stage, `alarm`→alarmDefId(=`alarmId`의 `@` 앞)+on, `bond-stage`→actorId+stage, `camp`→actorId+index, `town-pool`→항상, `feature-unlocked`→featureId.
- `after-win`은 outcome=win일 때만 이벤트가 생긴다(패배/재시도에서 승리 후 사건 미발생 — EV03). 패배 반응은 daily 장면의 `context-outcome` 조건으로 표현.
- variant와 context는 생성 시 고정(당시 결과가 없으면 단정 발화 없음 — EV05는 데이터가 variant `when`으로 표현).
- **기능 해금 설명(`feature-unlocked`)**: reconcile 1단계가 `feature:<id>`를 처음 기록하는 순간 이벤트 `{kind:"feature-unlocked", featureId, context: 비어 있음(participants [])}`를 낸다(DIP-02 §5). 트리거 키 `feature:<id>`, once 전용(repeat 금지 — parseCatalog). 해금을 서사로 설명할 장면은 이 트리거의 일반 장면으로 작성한다: 필수(required)면 큐에 들어가 다음 출격 전에 보이고, 선택이면 허브 목록·강조에 올라간다. 새 시스템·새 화면 없음 — 기존 장면 플레이어와 `feature-unlocked` notice(01 §3.1)를 그대로 쓴다. 같은 기능에 notice와 장면이 함께 있으면 UI는 장면이 끝난 뒤 notice를 ack 대상으로 남긴다(중복 강조 금지, DIP-09 §3). 장면 원고는 서사 총괄 공급(#246 P01~04 해금 대사가 첫 입력).

## 4. 큐·선택 목록·차단 (EV03/EV04/TW03)

- **필수 큐**: `content.queue`(생성 순). 앞의 발생 건이 *시작 가능*(startGuard 참 + stale 처리 후 남아 있음)하면 `start-stage`/`start-endless`는 `blocked`. 시작 불가하면 출격을 막지 않고 대기(이월) — 교착 방지.
- **선택 목록**: required=false 발생 건. 허브는 `startGuard` 참인 것만 표시, priority desc → createdDay asc → id. 상위 `townRules.maxHighlights`개만 강조(나머지는 목록). 같은 귀환에서 강제 표시되는 것은 필수 큐뿐(EV04).
- **stale/latePolicy**(reconcile와 start 시 평가, s.stale ≠ null이고 참일 때):
  - defer: 그대로 유지(원래 variant).
  - recall: `variantId = recallVariantId`로 교체(회상 변형, 상태 변경 없음).
  - omit: 큐/목록에서 제거 → history `{omitted:true, read:false, skipped:false}`.
- 경보/파견/부재 가드(EV04/TW03): 데이터의 `startGuard`에 `alarm-blocking`, `actor-present` 등으로 표현. 엔진은 특정 캐릭터/경보를 알지 못한다.

## 5. 세션 전이 (ST03/EV07/VN02)

```
start-scene(occId)                                  [ADMISSION free]
  o = occurrences[occId]
    → 없고 history[occId]가 있으며 scene.allowFormalReread ∧ !history.read : 형식 재열람(formal="reread")
    → 없으면 invalid
  required이면 queue[0] == occId 이어야 함(아니면 blocked)
  stale 처리 후 omitted면 invalid
  !eligible(startGuard) → locked
  active = {scene, occurrenceId, beat:0, choices: reread ? history.choices : {}, formal, continuation: hub}

before-stage (start-stage handler 내부, DIP-04 §3): before-stage 이벤트로 createOccurrences →
  queue 앞이 이 stage의 before-stage occurrence이고 시작 가능하면 active = scene(continuation start-stage)

sceneAdvance(occId, beat)  (UI 탭, 메모리)
  beat == cur ∧ (wait ≠ choice ∨ choices[cur] 있음) → cur+1      // 기록된 답(재열람·복구)은 탭처럼 지나간다(UI는 기록된 선택지를 표시)
  cur == beats.length → op:scene-complete
  cur % PERSIST_EVERY == 0 ∨ hidden → op:scene-progress(beat=cur)
  scene 명령(choose/skip) 직전: cur ≠ active.beat → op:scene-progress(cur) 먼저 commit(신선도 비교값 일치, 00 §5.3)

scene-choose(occId, beat, optionId)                  [ADMISSION scene]
  beat == cur, frame.wait.kind == choice, choices[beat] 없음, optionId ∈ options (아니면 invalid)
  choices[beat] = optionId
  formal == "first" → option.effects(bond-points) 즉시 적용(relationship.addPoints)
  formal == "reread" → 효과 없음(재열람 전에 없던 choice beat — catalog 개정으로 생긴 경우 — 만 여기 온다)
  cur+1, commit(같은 commit에 효과+choices+cursor)

cancel-start()                                       [ADMISSION scene]
  active.continuation.kind == start-stage → continuation = hub(장면은 계속, 끝나면 허브로 — 출격만 취소)
  그 외 → invalid.  history·큐·효과는 바꾸지 않는다

scene-skip(occId, beat)                              [ADMISSION scene]
  skipPolicy forbid → locked
  다음 미응답 choice beat가 있으면 cur = 그 beat (commit)            // 선택은 절대 자동 응답하지 않는다
  없으면 complete(skipped=true)

scene-dismiss(occId)                                 [ADMISSION free]
  optional ∧ skipPolicy == dismiss → occurrences 삭제, history {omitted:true}
  (모닥불은 dismiss 불가: 답할 때까지 남는다 — 데이터 skipPolicy finish)

op:scene-complete(occId) / skip 완료:
  formal first: history[occId] = {sceneId, variantId, finishedDay: day, read: !skipped, skipped, omitted:false, choices}
  formal reread: history.read = true, history.choices = active.choices(새로 생긴 beat만 추가됨). 스킵으로 끝나면 변화 없음
  occurrences/queue에서 제거; system별 후처리(§6.3 모닥불)
  unlocksCgIds는 read=true일 때만 도감 공개 근거(fact scene-read)
  active = null; continuation이 start-stage면 같은 commit 안에서 start-stage 규칙 재평가(다른 필수 장면이 앞이면 그 장면, 아니면 launch)
  reconcile
```
- 스킵은 `read`를 만들지 않는다. 실제 열람이 필요한 선택 장면(조건 `scene-read`)은 스킵으로 열리지 않는다(ST03/EV07).
- 재생/스킵은 지급·해금을 만들지 않는다: choice 효과(bond-points)만 예외이며 발생 건당 1회.
- 다시보기(replay, 도감): history의 sceneId/variantId로 `frameAt`을 UI가 로컬로 진행. 명령 없음, 상태 불변(VN05/SV02).

## 6. system별 생성 규칙

### 6.1 일상(town-pool) — `domain/story/townpool.ts`
settlement의 하루 경과 마지막 단계(DIP-02 §4.1 5e), reconcile 전에 실행:
```
이전 날의 미시작 town-pool 발생 건 → latePolicy(기본 omit) 적용
pool = town-pool scenes, eligible(condition, F), once는 history 없음, repeat는 sceneId@d<newDay> 없음
pick = pool을 priority desc로 정렬 후 같은 priority 안에서 unitRoll(saveSeed,"daily",newDay,sceneId) 오름차순
상위 townRules.dailyPerVisit개 → occurrence(sceneId@d<newDay>, optional)
```

### 6.2 인연 공개 (EV06/GR01) — reconcile 4단계
```
for actorId in roster(정렬):
  r = relationship[actorId]; lv = bondLevel(r.points, thresholds)
  while r.revealed < lv:
     s = bond scene with trigger {bond-stage, actorId, stage: r.revealed+1}
     if !s: break                                       // 데이터 없음 = 멈춤(fail closed)
     ev = {kind:bond-stage, actorId, stage}; createOccurrences([ev])
     if occurrence 생성 실패(조건 false): break         // 닫힌 단계 앞에서 그 캐릭터만 멈춤
     r.revealed += 1
```
`addPoints(actorId, n)`: roster에 없으면 무시(소유 전 인연 금지 — GR01). 점수는 단조 증가.

### 6.3 모닥불 (EV06) — reconcile 5단계
```
feature camp latch 없음 → 아무것도 안 함
camp.nextDay == null → nextDay = day + campEveryDays
day ≥ nextDay ∧ 열린 camp 발생 건 없음:
   pool = roster 중 camp scene {camp, actorId, index = relationship[a].campIndex} 존재 ∧ condition eligible
   pool 비면 종료(다음 reconcile에서 재확인)
   q = min campIndex; first = campIndex==q 인 actor들(id 정렬)
   a = first[floor(unitRoll(saveSeed,"camp",day) * first.length)]
   createOccurrences([{camp, actorId:a, index:q}])
완료 시(op:scene-complete, system camp): relationship[a].campIndex += 1; camp.nextDay = day + campEveryDays
```
답변 점수는 선택지 `effects`(데이터: 작게/크게). 답변 보상 1회 = choices[beat] 1회 기록.

### 6.4 광장 (TW03) — 조회 + `plaza-tap`
```
visitors(day) = feature plaza latch ∧ 후보 = roster ∩ (actor-present ∨ npc 정의 없음) 정렬
  count = min(len, maxCap(plazaPerDay))
  i=0..count-1: idx = floor(unitRoll(saveSeed,"plaza",day,i) * remaining.length) → 꺼냄
plaza-tap(actorId): actorId ∈ visitors(day) ∧ relationship.plazaDay ≠ day → points += plazaTap, plazaDay = day
대사: ambient(kind plaza, actorId, when eligible) 중 unitRoll(saveSeed,"pline",day,actorId)로 1개(표시 전용 — 재렌더에도 같은 줄이 나와야 하므로 키드 롤 사용; 커서가 없어 게임 롤에 영향 없음, determinism.ts 참고)
```

## 7. 전투 전후·스킬·성장 반응 (EV08)

- 전투 중 장문 모달 금지. 반응은 `AmbientLine`(kind win/shout) 한 줄 토스트. 선택: 참가자 중 eligible 라인, `unitRoll(saveSeed,"react",runId,kind)`; 같은 run에서 같은 kind 1회.
- 결과 기반 장면(승리 후 짧은 반응)은 daily system의 after-win 장면으로 데이터화(실제 참가자 `context-participant`).

## 8. 레거시 자산

| 자산 | 판정 | 사용 |
|---|---|---|
| bond.js BOND(need/lead/sup/plaza/campEvery/camp/raid) | P(수치→데이터) | RelationshipRules 초기값(provisional, UD-01) |
| bond.js syncBond/campWho/answerCamp/plazaInfo | P(알고리즘) | §6.2~6.4가 동일 동작(키드 롤로 교체) |
| story.js BOND_LINES/CAMP_LINES/PLAZA_LINES | X(대사 출처 아님) | 대사는 owner MD에서. 비교 감사용 |
| br.js storyGuard/bondEpisode | R | 가드 사례만 참고 → startGuard 데이터 |

## 9. 테스트 명세

| ID | 검증 |
|---|---|
| EV01-a | 같은 이벤트 두 번 → 발생 건 1개; repeat는 triggerKey별 1개 |
| EV02-a | unknown fact가 있는 condition → 발생 없음 |
| EV03-a | loss 결과 → after-win 장면 없음; win → 생성, 큐 앞이면 출격 blocked |
| EV04-a | 필수 2개 + 선택 3개 생성 시 강제 표시는 필수 큐만, 강조 ≤ maxHighlights |
| EV04-b | startGuard false인 큐 앞은 출격을 막지 않음(교착 없음) |
| EV05-a | variant는 생성 시 고정: 이후 상태 변화에도 같은 variant; stale+recall → recall variant |
| EV06-a | 인연: 점수 임계 넘어도 다음 bond 장면 조건 false면 revealed 정지 |
| EV06-b | 모닥불: nextDay 규칙, 최소 campIndex 우선, 동률 키드 롤 재현, 답변 1회 |
| EV07-a | 스킵 → read=false, skipped=true; scene-read 조건 미충족; 형식 재열람 후 read=true, 효과 재지급 없음 |
| ST03-a | ack는 지급과 독립: ack 없이도 소유 유지, ack 후 notice 사라짐 |
| VN02-a | 선택 beat에서 skip은 선택 beat에서 멈춤, choose 두 번째는 invalid |
| Q04 | 같은 트리거 재전송/이월/부재 가드/선택 중 스킵/다시보기 불변 |
| SV02-a | beat 재개: 저장된 beat에서 frameAt 동일, cue 미재생 |

## 10. 데이터 공급 대기

모든 장면 runtime 블록, 인연 55개의 승인 상태 전환(현재 reference_only), 모닥불 원고(draft), RelationshipRules 수치, TownRules, AmbientLine. 미공급 시 해당 기능은 잠김/빈 목록으로 동작하며 PASS로 보고하지 않는다.
