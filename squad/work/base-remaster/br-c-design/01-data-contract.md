# BR-C 상세설계 01 — 데이터 계약 (영구 상태·전투 상태·catalog·지급·저장)

정본 코드: `squad-next/src/contracts/state.ts`(영구), `battle.ts`(전투 I/O), `catalog.ts`(실행 데이터), `condition.ts`(조건), `commands.ts`(명령). 이 문서는 필드의 **의미·범위·소유·변경 조건·검증**을 고정한다. 타입은 코드가 정본이다.

표기: `Id` = `^[a-z][a-z0-9_]*([.:@-][a-z0-9_]+)*$`, 최대 96자(정의 id는 `@` 불가). `Nat` ≥0 정수, `Pos` ≥1 정수, `Frac` 0..1 실수. 모든 객체는 strict(모르는 필드 거부), 생략 대신 명시적 `null`.

## 1. 영구 상태 `GameState` (SV01/ST01~04)

| 경로 | 타입·범위 | 의미 | 변경 조건(소유) | 검증·불변 |
|---|---|---|---|---|
| `saveSeed` | uint32 | 유일한 엔트로피. 새 게임에서 1회 | 불변(app new-game) | — |
| `counters.day` | Nat | 논리 날짜 = 정산된 출격 수(campaign/patrol/endless의 win/loss) | settlement만 +1. aborted·defense는 증가 없음 | 단조 증가 |
| `counters.runSeq` | Nat | 전투 시작 일련번호. `runId = "run-" + runSeq`(모든 모드 공통) | 출격 handler(start-stage/endless/defense)가 launch를 만드는 같은 outcome에서 +1 | 단조 |
| `counters.callSeq/dispatchSeq/alarmSeq` | Nat | 호출·파견·경보 인스턴스 일련번호(키드 롤과 id에 사용) | 해당 domain | 단조 |
| `campaign.stages[stageId]` | `{bestStars 0..3, wins, losses}` | 실제 결과만. 없음 = 미도전 | settlement(win: wins+1, bestStars=max; loss: losses+1; aborted: 무변경) | bestStars>0 ⇒ wins>0 |
| `campaign.milestones[id]` | `{day}` | 사건 앵커(예: P01 엔딩, 촌장 취임) | settlement(stage.winMilestones), 경보 성공(successMilestones) | 한 번 기록되면 불변 |
| `roster[actorId]` | `{level≥1, rank≥1, shards}` | **전투 소유**(키 존재=소유). NPC 상태와 독립 | grants(actor)로만 생성. growth가 level/rank, economy가 shards | 생성 후 삭제 없음. catalog actor에 kitId 필수 |
| `npc[actorId]` | `{stage: discovered|accompanying|settled}` | NPC 생애주기(없음=모름) | grants(npc-stage)로만, 단조 전진 | 역행 grant는 무시(키만 기록) |
| `loadout` | `{leader, supports[], gunId, ammoId}` | 다음 출격 편성 | roster(set-loadout). 지급 시 빈 슬롯 자동 채움 없음(UD 없음: 첫 지급 캐릭터는 leader 비어 있으면 leader로) | 모두 소유·해금·슬롯 수(supportSlots cap) 충족. 위반 상태는 snapshot 생성 시 무시 |
| `wallet[currencyId]` | Nat | 재화 | economy·grants | 음수 불가(schema). 지불은 전부 아니면 무 |
| `items[itemId]` | Nat | 설계도/쪽지/재료/소모품 | economy·grants | 음수 불가 |
| `upgrades[trackId]` | Nat | 영구 강화 단계(0=미구매) | growth | ≤ 유효 cap |
| `gunLevels[gunId]` | Pos | 총기 보유+레벨(키 존재=보유) | growth·grants(경로 없음 시 기본 총기는 new-game) | ≤ gun.maxLevel |
| `research[nodeId]` | Nat | 반복 연구 단계 | growth | ≤ maxLevel |
| `developments[devId]` | `{day}` | 보장형 개발 완료(탄종 해금) | growth(develop) | 1회 |
| `dispatch[]` | `{id, actorId, destinationId, startDay, returnDay}` | 진행 중 파견 | economy(dispatch 생성, settlement에서 귀환 처리) | actor 소유, 중복 파견 없음, 슬롯 cap |
| `village.decor[decorId]` | `{spotId|null}` | 보유 장식과 배치 | village | spot ∈ decor.spots, 한 spot 1개 |
| `guard.classes[classId]` | `{level, injuredUntilDay|null}` | 수비대 병과 | defense | level ≤ maxLevel |
| `guard.facilities[facilityId]` | `{level, slotId|null}` | 시설 보유·레벨·배치(영구) | defense | slot.kind = facility.slotKind, slot당 1개 |
| `guard.equipment[equipmentId]` | Pos | 장비 레벨 | defense | ≤ maxLevel |
| `alarms[alarmId]` | AlarmRecord(§1.2) | 경보 인스턴스 | defense | §1.2 상태기계. 닫힌 기록은 closedDay 기준 최근 32개만(open은 보존) |
| `alarmClock[alarmDefId]` | `{anchorDay, lastDay|null}` | 경보 정의별 생성 시계(milestone 경보는 존재 = 이미 생성) | defense | 생성 후 삭제 없음 |
| `counters.alarmsResolved` | Nat | 성공적으로 해결된 경보 누계(metric alarms-resolved) | defense | 단조 |
| `relationship[actorId]` | `{points, revealed, campIndex, plazaDay|null}` | 인연 점수·공개된 인연 단계·다음 모닥불 순번·광장 탭한 날 | relationship | 소유 캐릭터에만 생성 |
| `camp.nextDay` | Nat|null | 다음 모닥불 가능 날(null=모닥불 미해금/미초기화) | relationship(reconcile) | — |
| `content.queue` | occurrenceId[] | 필수 장면 대기열(앞부터) | story | 모두 `occurrences`에 존재, required=true |
| `content.occurrences[id]` | Occurrence(§1.1) | 생성됐지만 아직 끝나지 않은 발생 건(필수+선택) | story | 끝나면 history로 이동 |
| `content.history[id]` | SceneHistory | 끝난 발생 건: read/skipped/omitted, 선택 | story | 반복 장면은 sceneId당 최근 8개만 보존(REPEAT_HISTORY_KEEP), once는 영구 |
| `content.acks[grantKey]` | `true` | 지급/해금 알림 확인 | ack-grants | 지급과 독립(ST03) |
| `collection.relics[relicId]` | `{firstDay, count}` | 유물 수집(무한모드 종료 시 기록) | collection(settlement) | — |
| `collection.endlessBest/endlessRuns` | Nat | 무한 최고 구간·횟수 | collection | 단조(best) |
| `purchases[key]` | Nat | 상점 구매 횟수 `shop:offer`(total), `shop:offer@day`(per-day) | economy | per-day 키는 day가 지나면 다음 정산에서 삭제 |
| `receipts.grants[grantKey]` | `{day, source, ref}` | 1회성 지급/latch 원장(가지치기 없음) | grants만 | §3 |
| `receipts.runs[runId]` | RunReceipt | 정산 결과(멱등 근거) + `notices`(settleRun과 뒤이은 reconcile이 낸 통지 전부 — 정산 화면 `settlement(runId)`의 유일한 출처) | settlement | 최근 64개 유지, 이전은 `runFloor`로 요약 |
| `receipts.commands[commandId]` | CommandReceipt | UI 명령 멱등 | app | 최근 256개(revision 오름차순 가지치기) |
| `receipts.runFloor` | Nat | 가지친 run 중 최대 runSeq. `runSeq ≤ runFloor`인 runId는 이미 정산된 것으로 간주 | settlement | — |

### 1.1 Occurrence / SceneHistory (EV01/EV05/ST03)

- `Occurrence.id`: `once` 장면은 `sceneId`, `repeat` 장면은 `sceneId@triggerKey`. triggerKey는 트리거 종류별 결정적 문자열: `after-win`→runId, `alarm`→alarmId, `camp`→`<actorId>.<index>`, `town-pool`→`d<day>`, `milestone/grant/npc-stage/bond-stage/before-stage/feature-unlocked`→`once`(이 트리거들은 once 장면만 허용 — compiler 검증).
- 생성 시 고정: `variantId`(variants를 순서대로 평가해 첫 true; 기본 variant는 마지막 `always`), `context`(runId/stageId/alarmId/outcome/participants), `required`, `createdDay`. 이후 재평가하지 않는다(당시 결과 보존 EV05).
- `SceneHistory`: `read`(형식 세션에서 마지막 beat까지 진행), `skipped`(스킵으로 종료), `omitted`(latePolicy omit 또는 stale), `choices[beat]=optionId`. read와 skipped는 동시에 true가 될 수 없다.

### 1.2 AlarmRecord 상태기계 (DF01/DF04, Q03)

```
            start-defense ─► open(activeRunId=runId, attempts+1) ─ settle win ─► resolved(direct)
open ──────┼ auto-defend(roll) ── success ─► resolved(auto)
            │                     └ failure ─► penalty(1회) → retryAfterFailure ? open : failed(auto)
            ├ delegate-defense ─► resolved(delegate)  (비용 지불, 항상 성공)
            └ settlement에서 day ≥ createdDay+expireAfterDays and activeRunId=null
                  onExpire pass ─► resolved(expire) (보상 없음)
                  onExpire fail ─► penalty(1회) → expired
                  onExpire auto ─► auto 판정(비용 없음): 성공 → resolved(closedBy auto, rewardMul.auto)
                                                     실패 → penalty(1회) → expired(closedBy expire) — 기한이 지났으므로 retryAfterFailure 무시
direct 패배 → penalty(1회) → retryAfterFailure ? open : failed(direct);  aborted → activeRunId=null만
```
- `alarmId = <alarmDefId>@<alarmSeq>`. 같은 def의 open 인스턴스는 최대 1개.
- `activeRunId ≠ null`인 동안 auto/delegate/만료 처리는 거절(busy) 또는 보류.
- `def.mandatory`(UD-02, 첫 방어전): direct만 가능 — auto-defend/delegate-defense는 `locked`. parseCatalog가 mandatory ⇒ blocking ∧ 만료 없음 ∧ retryAfterFailure를 강제하므로 해결 전까지 출격이 막히고 패배해도 다시 열린다.
- penalty(`failureEffects`)는 인스턴스당 최대 1회(`penalized`).
- 성공 지급 키: `alarm:<alarmId>:success`(1회).

## 2. 활동 슬롯 `Active`와 저장 봉투 (SV01/SV02)

`SaveEnvelope = {schemaVersion:1, catalogId, revision≥1, writerEpoch≥1, game, active}`. catalogId = 버전(00 §5.5). 버전 간 변환 필드·이관 이력 없음(UD-03).

| Active | 필드 | 생성 | 종료 | 복구 |
|---|---|---|---|---|
| battle | mode, runId, checkpoint(config, tick, rngState, state, hash) | launch(start-stage/defense/endless) | op:terminal → settlement | `factory.restore` 후 일시정지 |
| settlement | runId, result | op:terminal | op:settle(같은 commit에서 active=null) | 부팅 즉시 op:settle |
| scene | occurrenceId, beat, choices(beat→optionId: 첫 열람은 응답 시 기록, 재열람은 history.choices로 시작), formal(first|reread), continuation(start-stage|hub) | start-scene 또는 before-stage | op:scene-complete / scene-skip 끝 | beat에서 재개(cue 없음) |

- `checkpoint.hash = stateHash(state)`. restore는 **catalogId** 일치와 hash를 검증한다(같은 버전 재개 전용). 다른 버전의 active는 부팅 때 `op:discard-active`가 버리므로 restore에 오지 않는다. hash 불일치 = 손상(00 §5.5).
- `continuation.start-stage`: 장면 종료 후 그 stage를 다시 `start-stage` 규칙으로 평가(잠금/큐/경보 재확인).

## 3. 지급(Grant)과 grantKey 원장 (ST03/GR04, Q02)

모든 소유·NPC 단계·1회성 보상은 `domain/grants.apply(game, grant, key|null, source)` 한 경로로만 적용한다.

| grantKey | 의미 | 1회성 |
|---|---|---|
| `actor:<actorId>` | 전투 소유 획득(출처 무관 1회) | ✔ |
| `npc:<actorId>:<stage>` | NPC 단계 도달 | ✔ |
| `first-win:<stageId>` | 첫 승리 묶음 처리 표시 | ✔ |
| `rule:<grantRuleId>` | 조건형 지급 규칙(별50 보리, 올3성 딸깍 등) | ✔ |
| `alarm:<alarmId>:success` | 경보 성공 보상 | ✔ |
| `dev:<developmentId>` | 보장 개발 완료 | ✔ |
| `feature:<featureId>` | 기능 해금 latch(조건 첫 참) | ✔ |
| (키 없음) | 정산 보상·구매·파견 보상·호출 조각 등 수량 지급 | run receipt/command receipt로 멱등 |

규칙: key가 이미 있으면 **아무것도 바꾸지 않는다**(지급·통지 모두). actor 지급은 roster 생성(level 1, rank 1) + relationship 생성(points 0) + leader가 비어 있으면 leader 지정. ack 대상 키 접두사: `actor:`, `npc:`, `rule:`, `dev:`, `feature:`.

`HubView.notices` = `receipts.grants` 중 ack 대상 접두사이고 `content.acks`에 없는 키(day 오름차순, 같은 day는 키 사전순). 각 키의 Notice는 키에서 재구성한다: `actor:<id>`→actor-joined, `npc:<id>:<stage>`→npc-stage, `rule:<id>`→그 규칙의 첫 actor/npc grant의 Notice(없으면 currency/item 첫 항목), `dev:<id>`→development-done, `feature:<id>`→feature-unlocked. `ack-grants`(DIP-02 §6)가 acks를 기록한다.

### 3.1 Notice 발생 지점(닫힌 목록)

| kind | 발생 | 영구 기록 |
|---|---|---|
| actor-joined / npc-stage | grants.apply(새 key) | grant key(ack 대상) |
| currency / item | settleRun 보상, 수량 grant, 실패 효과(lose-currency는 음수 delta) | run/command receipt의 notices |
| feature-unlocked | reconcile 1단계 latch(같은 latch가 `feature-unlocked` 장면 트리거 이벤트도 낸다 — 해금 설명은 그 장면이 맡는다, DIP-02 §5·DIP-03 §3) | `feature:` key |
| bond-stage | reconcile 4단계 revealed 증가 | receipt notices |
| dispatch-return | settlement 5a | run receipt notices |
| alarm | createAlarms(created), success/failure/expire(resolved/failed/expired) | receipt notices |
| development-done | develop 명령 | `dev:` key |
| research-level | research 명령 | command receipt notices |
| camp-due | reconcile 5단계가 camp occurrence를 만들 때 | receipt notices |

## 4. 조건 어휘 (EV02, `condition.ts`)

삼값 평가: reader가 답할 수 없으면 unknown, unknown은 NOT/AND/OR 어디서든 전체 unknown, 자격은 확정 true뿐. `domain/facts.ts`의 정의:

| Fact | true 조건 | unknown |
|---|---|---|
| stage-cleared | stages[id].wins>0 | catalog에 없는 id |
| milestone | milestones[id] 존재 | 〃 |
| actor-owned | roster[id] 존재 | 〃 |
| actor-discovered/accompanying/settled | npc[id].stage ≥/=/= | 〃 |
| actor-present | npc settled ∧ 파견 중 아님 | 〃 |
| scene-read / scene-finished | history 중 sceneId의 read / (read∨skipped) | 〃 |
| feature | `feature:<id>` latch 존재 | — |
| ammo-unlocked | acquire default→true, condition→그 조건, development→developments[dev] | 조건 unknown |
| development-done / facility-owned / relic-collected | 해당 섹션 존재 | 〃 |
| stage-set-complete(minStars) | 모든 멤버 bestStars ≥ minStars | **set.complete=false면 unknown**(I09 미완료 catalog 허위 지급 0) |
| alarm-open / alarm-blocking | open 인스턴스 존재 / blocking def의 open 존재 | — |
| context-* | 트리거 context 값 일치 | context 없음(트리거 밖) |

| Metric | 값 |
|---|---|
| total-stars(setId) | set 멤버(또는 setId=null이면 mode=campaign 전체) bestStars 합. set.complete=false면 unknown |
| stage-stars / actor-level / actor-rank / upgrade-level / research-level / guard-class-level / facility-level | 해당 값, 미보유=0 |
| bond-level | `count(t ∈ thresholds : t ≤ points)` — thresholds[0]=0(schema 검사)이므로 소유 즉시 1, 미소유=0 |
| day / alarms-resolved / owned-actors / endless-best-segment | 카운터 |

## 5. Catalog (DT01/AS01) — 섹션별 의미와 공급자

| 섹션 | 공급(소유 원본) | 엔진이 쓰는 곳 | 비어 있을 때 |
|---|---|---|---|
| features | 성장/공개 정책(서사 총괄·성장 정책) | facts(feature), query | 그 기능 잠김(locked) |
| milestones, worlds, stages, stageSets, hints | 시나리오 runtime 블록 / 스테이지 설계 | progress, runner | 출격 불가 |
| encounters, enemies, bosses | 전투 데이터(밸런스) | battle | 해당 stage 컴파일 실패 |
| guns, ammo, specials, kits, actors, speakers | 캐스트·키트 정책 | roster/battle | 미보유/미해금 |
| growth(baseTroops, heroLevel{rankCap}, heroRank, supportSlots, upgradeTracks), starRules(최상위) | 성장 정책(HL01 수치) | growth/runner | stages가 있으면 growth 필수(baseTroops). heroLevel/heroRank=null → 해당 명령 locked, supportSlots=[] → 지원 0칸. starRules는 stage가 참조(V0도 공급) |
| currencies, items, rewardTables, grantRules, shops, callPools, research, developments, dispatch, destinations | 경제 정책 | economy/growth | 해당 기능 locked |
| locations, visualTiers, buildings, services, decor, townRules | 마을 정책·아트 | village/query | 마을 locked |
| guardClasses, facilities, slots, equipment, alarms, defenseEncounters, defenseRules | 방어 정책 | defense | 방어 locked |
| endless, cards, relics, synergies, mutators | 무한 정책 | endless | 무한 locked |
| relationship, ambient | 인연 정책·캐스트 원고 | relationship | 인연/광장 locked |
| scenes | 서사 소유 원본(runtime 블록) | story | 장면 없음 |
| assets, audioCues | 아트 총괄 납품 manifest(`squad/art-concepts/ART-DELIVERY.json`, 승인 binding만) / 합성음 cue 표 | content registry(슬롯 = assetKey) | HOLD 슬롯은 registry에 없음: dev는 참조를 null로, release는 실패(필수 demand 미해소 포함) |

검증(`parseCatalog` + compiler): 유일 id(actor·speaker 공유 namespace), 모든 참조 해소·종류 일치, release profile은 `source.status=approved`만, context fact는 장면 트리거 조건/variant에만, stage 위치 유일·world cycle 일치, actor 지급은 kit 필수·npc 지급은 npc 정의 필수, 장면 정책 불변식(마지막 variant always, required ⇒ once∧finishable, recall ⇒ recallVariantId, camp/bond 트리거 ↔ system), 에셋 alias 대상 존재·호환 종류(`ASSET_ALIAS_COMPAT`)·비순환, crop/frame rect가 이미지 안, clip은 등록 frame만, 오디오 cue는 synth/assetKey 중 하나, 기능 조건 비순환, 상점 offer/세트 멤버 중복 금지, 상점은 actor/npc 지급 불가(GR04), shards 가격은 성급 비용에서만, 보장 개발 비용에 쪽지(note) 아이템 금지(GR03), repeat 장면은 이벤트별 트리거만. compiler 추가 검증은 DIP-01.

수치 표현: `Scalar = number | {lerp:[a,b]} | {table:[...]}`(레벨 1..maxLevel). `Cost = Price[]`(전부 지불; Price = currency | item | shards — shards는 해당 캐릭터 조각이며 영웅 성급 비용에서만 허용). `CostTable.steps[k]` = 레벨 k+1→k+2 비용. `CapRule[]` = 참인 규칙 중 최대값(없으면 0).

## 6. 전투 일시 상태 (battle.ts, BT01~06)

공통 구조(각 모드 `S`는 JSON 직렬화 가능, checkpoint에 그대로 저장):

| 그룹 | runner | endless | defense |
|---|---|---|---|
| 진행 | tick, phase(run/arena/won/lost), squadZ, speed | tick, segment, segmentZ, phase(run/offer/lost) | tick, waveIndex, elapsed |
| 분대 | x, vx, count, cap, specials[{id, level, hp}], recentLoss(링버퍼) | 동일 + 카드 스택 | 방어선 병력, 병과별 수 |
| 스킬 | charge 0..1, activeLeft, uses | 동일 | 동일 |
| 사격 | cooldown, bullets[] (id, x, z, vz, dmg, pierceLeft, effect) | 동일 | 동일 + 시설 투사체 |
| 코스 | rows[](소비 여부), hazards[] 상태(shutter hp·파괴), cages/crates/lucky hp, lucky 봉인 group | 생성 구간 큐(예산 기반) | — |
| 적 | foes[](id, enemyId, x, z, hp, state, statusTimers) | 동일 | 동일 |
| 보스 | hp, phase, patternTimers, warn | 구간 보스 | 웨이브 보스 |
| 시설 | — | — | facilities[](id, slot, hp, cooldown, broken) + ledger |
| 결과 누적 | kills, collectedCoins, lossByCause, skillUses | + cardsTaken, relics | + breaches |
| 엔티티 id | nextId(단조) | 〃 | 〃 |

- 상태에는 함수·Map·Set·클래스 인스턴스 금지(평범한 객체/배열/숫자). 실수는 그대로 저장(결정론은 같은 JS 엔진 산술에 의존; 다른 엔진 간 동일성은 목표 아님).
- RNG 상태는 `rngState`(mulberry32 uint32) 하나. 렌더 효과용 난수는 render에서 별도.
- `project()`는 상태를 바꾸지 않는다(호출 횟수와 무관하게 결과 동일 — Q01 테스트).
- 결과(`*Result`)는 세션만 만든다. `finalHash = stateHash(terminal state)`.

## 7. 에셋·렌더 데이터 (AS01/VN01/VN03)

입력은 아트 총괄 단일 소유의 납품 manifest(`squad/art-concepts/ART-DELIVERY.json`, 계약 [ART-HANDOFF-CONTRACT](../ART-HANDOFF-CONTRACT.md)·[SCHEMA](../ART-HANDOFF-SCHEMA.json))다. 기존 제작 manifest(br-character·remaster·B02 등)는 후보 재고이고 compiler 입력이 아니다.

- **슬롯 = 실행 id.** 런타임 `AssetDef.id` = delivery `assetKey`(예 `portrait.mungchi.default.neutral`, `scene.c1-p01.start.cg.main`). catalog의 모든 에셋 참조(`portraitId`·`spriteId`·`backgroundId`·`iconId`·장면 step `assetId`·`unlocksCgIds`)는 이 슬롯 id다. 파일명·delivery `assetId`(rendition)를 코드/데이터에서 참조하지 않는다. rendition id는 `use.renditionId`에 추적용으로만 남는다.
- **registry에 들어가는 것.** binding `APPROVED_ASSET`(rendition의 review.adoption=APPROVED ∧ artReview=PASS) → `use.kind=asset`(file·render·animation·semantic). `APPROVED_FALLBACK` → `alias`(다른 슬롯) 또는 renderer 기본 표현 `portrait_text`/`silhouette`/`neutral`, `omit`. `OMIT_APPROVED` → `omit`. `HOLD`·후보·미승인 rendition은 제외.
- **HOLD/미등록 참조.** catalog 데이터가 registry에 없는 슬롯을 참조하면 dev profile은 참조를 null로 바꾸고 `asset-report.json`에 기록(미등록 슬롯은 [아트 총괄] demand 등록 요청 목록), release profile은 실패. release는 추가로 `scope ≤ --scope`인 `required` demand가 전부 해소(registry에 있음)여야 한다(DIP-01 §4, DIP-10 §4).
- **좌표·단위(납품 계약 §3).** rect는 원본 좌상단 기준 정수 px `[x,y,w,h]`, anchor/focalPoint는 rect 내 정규화 `[x,y]`, textSafeArea는 표시 이미지 정규화 rect, `worldSize.unit`: `world-m` = 전투/마을 투영의 월드 단위(DIP-04 x·z와 같음), `css-px` = UI.
- **충돌 판정은 아트 데이터가 아니다.** 충돌 크기는 전투 규칙(적/보스/키트 수치, 투영 radius)이 소유한다. registry의 `render.hitArea`(정규화 rect, 선택)는 그림의 몸통을 그 충돌 크기에 **맞춰 그리기 위한 정렬 영역**일 뿐 시뮬레이션은 읽지 않는다(납품 계약 §3 “anchor·시각 범위는 hitbox를 자동 결정하지 않는다”와 정합). 현재 납품 스키마에는 이 필드가 없어 null — [아트 총괄]에 선택 필드 추가 요청. 프레임 duration도 표시용이며 발사/피격 타이밍은 전투 규칙이다.
- **공개.** `reveal`은 binding `visibilityRef`를 조건으로 컴파일한 값(DIP-01 §4 문법). 도감/갤러리는 reveal 참일 때만, 장면 재생 중 표시는 장면 자체가 근거.
- **음향.** 장면 `sound`/`music` step은 `audioCues`의 cue id를 참조한다. cue는 합성음 기호(`synth`, A16 이식 표) 또는 승인 오디오 슬롯(`assetKey`, kind audio) 중 하나. 합성음은 납품 manifest 대상이 아니다(납품 계약 §4).
- **현황(납품 v1, main #250 이후).** demand 135(V0 23 — 프롤로그 CG·뭉치 초상 + 전투/HUD 21: 분대·졸개·보스 normal/rage·뭉치 전투체·스킬 vfx·게이트 3종·탄·피격/보스 경고 vfx·원경/중경 배경·도로/모래 지형·HUD·스킬 아이콘·결과·조작 UI; V1 12, V2 15, V3 85 — #250에서 후반 적·위험물 demand 추가, 모두 계약 종류로 매핑(DIP-09 §4 고정 슬롯 표, DD34): suicide→bomber, spit→spitter, contaminated→poison, split→splitter, fire→burner, cart, poison-pool→pool, fire), asset 5, V0 binding 23(#248): APPROVED_ASSET 5(뭉치 초상·배경 4), APPROVED_FALLBACK 12(프롤로그 CG → portrait_text, 게이트·탄·vfx·HUD·결과·조작 → neutral), HOLD 6(표지판·분대·졸개·뭉치 전투체·보스 normal = 필수 5, 보스 rage = 선택). 종류는 모두 `ASSET_KINDS` 안(cg·portrait·sprite·background·vfx·ui·icon). 필수 HOLD 5가 남아 V0 release는 HOLD이고, 그 슬롯은 dev에서 null(renderer 기본 표현)로 끝까지 진행한다(VN03). 모델은 manifest 행만 조회한다(이미지 열람 금지, `inspect-design-data.mjs delivery-demands|delivery-assets|delivery-bindings`).

## 8. 수치·콘텐츠 중 “데이터 공급” 항목 (코드 변경 없이 들어오는 것)

시나리오 문장·대사·화자·초상 지정, 트리거/조건 값, 스테이지 구성(rows/hazards/spawns/par/maxTicks), 보스 패턴 값, 키트 효과 수치, 가격·보상·cap·확률 곡선, 시설/병과 수치, 무한 카드·유물·시너지, 인연 임계·점수, 모닥불 질문/답, 채택 에셋 행. 이 항목은 catalog 데이터이며, 새 **종류**(새 KitEffect kind, 새 Fact kind, 새 Hazard kind 등)가 필요할 때만 계약 변경(설계 총괄)이다.
