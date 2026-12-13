# AR-I-M05 — 마을·서비스 인수인계

## 1. 기준과 상태

- Base: `7bff41c9b8ad1cbf2e8911711bf4392bbd63cd9b` (v2.104.0, #351/#353 merged).
- 범위: M05 후보 구현. 기존 제품 경로는 유지. 저장/commit, N01~03 구현 및 엔진 수정 없음.
- 사용자 결정(2026-12-13): 원인별 의뢰를 판정 가능한 의뢰로 재설계. P1 attribution 요구를 제거하고 전투 엔진은 유지한다. 독립 검증 1ee4cdb: 경량 484/484 및 19개 실제 전투 저장·복원 일치, P1 L35 강화 불가능 발견. 사용자 승인에 따라 로켓병 상자 개봉으로 교체. 수정 HEAD CI 확인 필요.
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

사용자 후속 결정(2026-12-13): 병력 유지·총 처치 수로 단순 치환하는 안은 폐기. 새 BR의 기존 durable 활동/원장/기여도/대상 ID를 활용해 다양성을 높인다. 기존 원인별 18개 레벨만 재구성하고 나머지 42개, 레벨 ID, 보상(노트 1/구조 3/인연 2), 연구 해금, 게시판 조건 및 기존 달성 기록 유지.

| L | 의뢰 | 기존 원천 |
|---|---|---|
| 4 | 장애물 충돌로 병력 손실 0 | troops.byCause.prop |
| 9 | 폭발 좀비 손실 0 | troops.byCause.bomb |
| 13 | 드럼통 폭발 손실 0 | troops.byCause.drum |
| 17 | 특수병 좀비 처치 1 | stats.kills special:* → bfoe:* |
| 20 | 대장 기술 1회 | terminal view.hero.uses |
| 25 | 특수병 우두머리 피해 1 이상 | contributions.byRole special:* → bboss:* |
| 27 | 드럼통 1개 파괴 | kills.byDef bprop:drum/roll, bfoe:rolling-drum |
| 29 | 불로 병력 손실 0 | troops.byCause.fire |
| 30 | 우두머리 일반 공격/충돌 손실 최대 병력 10% 이하 | troops.byCause boss + boss-clash |
| 33 | 벽·문·셔터 1개 파괴 | kills.byDef bprop:wall/door/shutter |
| 34 | 땅굴 공격 손실 0 | troops.byCause.mole |
| 35 | 로켓병 상자를 열고 승리 | claimed reward receipt + G01 descriptor type=unit,k=rocket |
| 39 | 잃은 병력 1명 이상 회복 | troops.healed (실제 회복량) |
| 50 | 대장/지원 동료 우두머리 피해 1 이상 | contributions.byRole hero:*/support:* → bboss:* |
| 52 | 게이트 병력 증가 10명 | troops.byCause.gate.gained |
| 55 | 대장 기술 2회 | terminal view.hero.uses |
| 57 | 지뢰 손실 0 | troops.byCause.mine |
| 60 | 대장·지원·특수병 우두머리 피해 기여도 5% | contributions.byRole, bboss:* 대상 전체 대비 |

원인 구분이 가능한 기존 회피 의뢰는 유지 또는 정확한 엔진 분류로 표현하고, 불가능한 벽/개별 보스 패턴/드럼통 처치 출처 판정만 실제 기록 가능한 목표로 교체. 드럼통 **폭발** 손실과 장애물 **충돌** 손실은 구별한다. boss/boss-clash는 화염 등 별도 cause를 포함하지 않는다. 기여도는 기록된 대상별 피해 기준이며 킬 수, 보조 효과 또는 간접 기여를 추정하지 않는다. 대장 스킬은 기존 checkpoint의 hero.uses에서 파생된 terminal view 값이다. 목표 수치 및 조합은 제안된 초기값이며 실플레이 달성률/난이도 검증 별도. 전투 runtime, rules, RNG, checkpoint schema 변경 없음.

`battle/campaign-quest-facts.js::questFactsFromBattle(result,rewardInfo,{heroUses})` → 기존 8개 fact 및 위 원장/활동/대상별 파생 지표. G01 `campaignSettlementFacts` 및 실제 session.settlementFacts()가 questFacts를 제공하고 M01이 우선 전달. 기존 제품은 campaign-view 종료 projection에서 동일 questFacts와 상자/행운/보물 집계를 공급. M05 평가에서는 필요한 사실 누락을 MISSING_QUEST_FACTS로 거절. 원인별 기록을 새로 만들어야 하는 의뢰는 없음. 레거시 safe/kill predicate는 과거 비교용으로만 유지; 활성 QUESTS는 loss/bossLoss/metric 및 기존 keep/sp/flip/crate/treasure/luck.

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
| F24-01~02 | questDecision, terminal projection, notes/once-only, N02 trigger | 60 predicates, native metric boundaries, target availability, G01→M01 terminal facts, board boundary, missing facts, duplicate; diverse redesign |
| F25-01~02 | research choose/labOpt/labMeta ordered grant | unlock/choice/switch, rounding/actual M02/M04 |

Test entry: `node --test squad/tests/ar-m05/unit.mjs`; existing AR light workflow. Same-source legacy policy comparison is not independent frozen-oracle execution. Final evidence must use exact tested HEAD and CI results; do not mark unexecuted tests PASS. Existing product writer not replaced before A01; terminal projection supplies missing quest metrics. No combat balance, permanent storage or N01~03 change. Product version advanced to v2.105.0 at merge. The 18 quest targets are the user-approved exception to legacy equality. No merge before current HEAD verification and independent GO.

## 7. P2 / normal downstream handoff

- A01 actual end-to-end commit/retry, event publishing and UI binding follow owner plan; S5 consumes N02/N03 contracts.
- Existing UI query ID presentation versus stable domain IDs: resolve at A01 adapter, no migration in M05.
- Independent oracle / product regression and full lightweight CI are verification requirements, not waived P2.
