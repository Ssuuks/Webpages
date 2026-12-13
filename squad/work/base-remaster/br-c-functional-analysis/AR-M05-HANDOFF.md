# AR-I-M05 — 마을·서비스 인수인계

## 1. 기준과 상태

- Base: `7bff41c9b8ad1cbf2e8911711bf4392bbd63cd9b` (v2.104.0, #351/#353 merged).
- 범위: M05 후보 구현. 기존 제품 경로는 유지. 저장/commit, N01~03 구현 및 엔진 수정 없음.
- **HOLD**: 실제 의뢰 피해/처치 원인 attribution 미완성(P1), 경량 CI 및 독립 검증 필요. 기능 수치·설계 변경 승인 요청 없음.
- 독립 frozen oracle: #280 `c8e037a9b3da520f09ee154a573154ffab7cd5df`. 기존 정책 원문을 재사용했지만 frozen oracle 실행 증거는 아직 없음.

## 2. 소유 및 공개 API

`squad/assets/domain/village.js`:
- `createVillage()` → immutable `{town,send,quest,lab}`. town owns day/place/found/mig/wait/fest/got/joy. 상점 구매 개수는 M04만, bond/news는 N02/N03만 소유.
- `villageFacts(state)` → town/quest/day/phase/radioDecor/away/notes/lodgeDecor/placement. away는 stable mate IDs.
- `villageQuery(state,ctx,wallet,{cycle,level,dots})` → population/stage/nextStage/day/phase/buildings/dots/decor/joy/dawn/dispatch/quest/notes/research/labOpt/joyPct/scars. 레거시 UI 표기는 기존 ID 유지. ctx.progress=M01, ctx.roster=M02, ctx.defense=M03, ctx.bond=N02의 legacy key {p} projection. Wallet port M04 balance/plan.
- `reduceVillage(state,ctx,cmd,wallet)` → success {ok,already,village,steps,events,outcome} 또는 reject. ctx.receipt는 A01/P01의 확정 receipt 조회 boolean; 임의 UI 입력 금지. wallet.plan은 총 ordered delta의 사전 검증만 수행. 별도 wallet 후보를 반환하지 않으므로 중복 지급 금지.
- Commands: advance-day(runId,mode,expectedDay), buy-decor(id,expectedCount), place-decor(id,building), unplace-decor(building,index,expectedId), dispatch(id,to), choose-research(row,id), campaign-finished, endless-finished, DefenseVillageResult, boot-village, after-talk, sync-village.
- 기존 dayDeco/daySend/labMeta는 기본 호출 동작 불변. 선택적 grant callback만 추가해 도메인 후보에서 전역 observer/재화 직접 변경 방지.

## 3. 통합 순서 — A01

1. command ID / run admission 또는 settlement receipt 중복 검사; 최신 provisional M01~04/N02를 context로 공급.
2. 비방어 출격만 advance-day, 기대 일수 검증 → M05 day 증가 → M03 heal-sortie → festival/migration → 파견 복귀(M04 coin, M02 grant-resolved, M04 parts) → N02 village-day / sync-relationship → M05 sync-village. 순차 owner steps를 같은 provisional envelope에서 실행. M02의 파견 제한은 villageFacts.away를 참조하고 send 상태는 M05만 갱신.
3. campaign-finished: M01 기본 보상/진행 반영 후 M05 소비. M01 joyPct 보상에 D.coinPct(만족도+depot)를 1회 사용하며 M05에서 다시 지급하지 않는다. N02 init-camp → sortie-completed → 의뢰 성립시 quest-completed → sync-relationship → M05 sync-village.
4. endless-finished: M01 정산 coins를 연구 coin 보상의 기준으로 사용. 연구 신호는 M02 grant-resolved로 1회 지급. 연구 선택 labOpt는 출격 admission에 반영.
5. DefenseVillageResult: 직접 방어 결과의 won/lead 사용; 승리시 N02 defense-completed, 항상 sync-relationship → sync-village. 자동/위임은 기존 제품에서 onRaid를 직접 부르지 않으므로 동일 처리 유지.
6. 모든 후보와 steps가 성공한 경우에만 P01 원자적 commit, receipt 기록, 확정 event 발행. 재시도 시 모든 미확정 후보 폐기. 파견/구매/연구/배치 명령도 고유 command ID receipt 적용. 중첩 sync-village에는 최상위 command의 중복 여부가 아닌 내부 실행 context(receipt:false) 전달. Observer/로그는 committed wallet event에서만 실행.

## 4. 실제 questFacts

`questFactsFromLegacy(s)`는 완전한 기존 terminal snapshot adapter. `questFactsFromBattle(result,rewardInfo,attribution)`은 BR result/확정 reward descriptor로 end,peak,specials,flips,crates,luck,treasure를 구성. G01 campaign-session은 lucky descriptor에 treasure boolean 보존. 전투 수치 변경 없음. M01의 campaign-finished.questFacts에 공급.

keep/sp/flip/crate/treasure/luck/kill/safe는 기존 questDone 조건 그대로 적용. 승리, 유료 정산, C2, 미달성, 게시판 열림 조건을 먼저 판정. 필요한 metric이 누락되면 MISSING_QUEST_FACTS reject; 0으로 추정하거나 의뢰를 자동 완료하지 않는다.

**P1 / G01·전투 telemetry owner 협업, A01 연결 필수**: BR troops.byCause는 wall/drum contact를 prop, boss 개별 공격을 boss 등으로 합산한다. stats.kills는 creditRole 우선이라 drum-caused kill과 직접 처치가 분리되지 않는다. 따라서 현재 terminal aggregate만으로 safe/kill 의뢰 동등성을 보장할 수 없다. legacy stats.lostBy/stats.kb 의미와 일치하는 durable attribution maps(lossesByCause/killsByCause)를 실제 전투→checkpoint→restore→result까지 공급해야 한다. L27 drum kill 및 safe 의뢰별 positive/negative trace, 동일 checkpoint 복원 해시 검증 필요. M05 범위에서 전투 엔진을 수정하지 않는다. 실측 결과 없는 빈 map 금지. 이 결함은 A01에서 추측 adapter로 덮거나 P2로 내리지 말 것.

## 5. S5 N01~03 계약

- N01: committed VillageDayAdvanced, DispatchStarted/Returned, QuestCompleted, DecorChanged, ResearchChanged와 villageFacts의 day/phase/stage projection을 장면/행동 조건에 이용. 장면 재생 자체는 N01.
- N02 commands: init-camp, village-day(runId,day), sortie-completed(runId,mode,lead,supports), quest-completed(runId,lead,level), defense-completed(runId,lead), sync-relationship. 기존 bond 계산을 N02에서 수행; M05는 그 결과 read projection으로 sync-village 실행. 대화 후 after-talk. 인연 점수 계산/장면 재생/확인 UI는 M05 소유 아님.
- N03: 확정 VillageNotice {item} (기존 news payload 그대로), 상기 행동 이벤트를 소비. 알림 원장/확인/소거는 N03. 중복 방지 identity는 상위 committed command/run receipt 및 event index를 사용. M05 임시 news 배열 저장 금지.

## 6. 요구사항 추적 및 시험

| Ownership | 후보 구현 | 시험 |
|---|---|---|
| F20-01~05, F21-02~03 | town/population/stage/day/phase/facts | legacy query parity, day, migration |
| F22-01~05 | decor purchase/place/unplace, joy, festival, migration, coinPct | wallet ownership, stale/shortage/overflow, legacy query |
| F23-01~02 | dispatch / return / away | actual M02/M04, legacy daySend, observer silence |
| F24-01~02 | questDecision, terminal projection, notes/once-only, N02 trigger | 60 predicates, board boundary, missing facts, duplicate; actual safe/kill attribution HOLD |
| F25-01~02 | research choose/labOpt/labMeta ordered grant | unlock/choice/switch, rounding/actual M02/M04 |

Test entry: `node --test squad/tests/ar-m05/unit.mjs`; existing AR light workflow. Same-source legacy policy comparison is not independent frozen-oracle execution. Final evidence must use exact tested HEAD and CI results; do not mark unexecuted tests PASS. Existing product call path not replaced before A01. No change to game balance, version, permanent storage or N01~03 implementation. No merge before independent verification and P1 closure.

## 7. P2 / normal downstream handoff

- A01 actual end-to-end commit/retry, event publishing and UI binding follow owner plan; S5 consumes N02/N03 contracts.
- Existing UI query ID presentation versus stable domain IDs: resolve at A01 adapter, no migration in M05.
- Independent oracle / product regression and full lightweight CI are verification requirements, not waived P2.
