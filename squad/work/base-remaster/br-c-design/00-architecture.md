# BR-C 상세설계 00 — 전체 아키텍처 (V0~V3)

상태: **기술 설계 확정(설계 총괄)**. D01~D08은 재논의하지 않는다. 이 문서는 구조·소유·의존·흐름을 고정하며, 실제 제품 구현은 별도 사용자 착수 승인 범위에서만 진행한다.
코드 계약: `squad-next/src/contracts/*.ts`(실행 가능한 타입·schema·순수 함수). 문서와 코드가 다르면 코드 계약이 우선이며 차이는 설계 총괄에게 반환한다.

## 1. 설계 원칙 (구현 모델이 판단에 쓰는 규칙)

1. **상태 하나, 쓰기 하나.** 영구 상태는 `SaveEnvelope` 1개(IndexedDB 레코드 1개). 모든 변경은 `app/`의 명령 파이프라인 → 순수 handler → `reconcile` → CAS commit 한 번으로만 일어난다.
2. **규칙은 데이터, 엔진은 해석기.** 스테이지 구성·조건·보상·가격·키트 수치·장면·에셋은 `Catalog`로만 들어온다. 코드에 stage 번호/회차 번호/캐릭터 id 분기 금지(테스트 fixture 제외).
3. **결정론.** 영구 상태에는 벽시계가 없다(`counters.day` = 정산된 출격 수). 무작위는 `saveSeed` 기반 keyed roll(경제·콘텐츠) 또는 `deriveSeed`로 시드된 mulberry32(전투)뿐. 렌더/음향만 `Math.random` 사용 가능.
4. **모드별 루프, 공통 계산.** runner/endless/defense는 각자 상태와 tick 순서를 소유하고 `battle/common`의 동일 산식만 공유한다(D05). 범용 ECS/이벤트 버스 금지.
5. **실패는 닫힌 쪽으로.** 알 수 없는 사실은 unknown → 비자격. 미승인 데이터는 catalog에 없다. 미구현 기능은 `unsupported`로 거절하고 가짜 성공을 만들지 않는다.
6. **UI는 읽고 요청만 한다.** UI는 `GameApplication`(query + `UiCommand`)만 사용한다. 결과·보상·지급·해금·장면 완료를 UI가 만들 수 없다(타입과 schema로 차단).

## 2. 디렉터리와 모듈

```
squad-next/
  src/
    contracts/        설계 총괄 소유. 타입·zod schema·순수 공통 함수. 모든 층이 import 가능
      schema.ts         Id/숫자/경로 원시 schema, ref 수집기, deepFreeze
      determinism.ts    hash32/deriveSeed/unitRoll/pickWeighted/canonicalJson/stateHash
      condition.ts      조건 AST(삼값 평가), Fact/Metric 어휘
      catalog.ts        전체 제품 Catalog schema + parseCatalog(의미 검증) + scalarAt
      state.ts          GameState/SaveEnvelope/Active/Notice/receipt schema, emptyGameState, guardOf
      commands.ts       UiCommand schema, InternalOp, RejectReason, Handler 계약, ADMISSION
      battle.ts         모드별 BattleConfig/Input/Result/Projection/VisualCue/Checkpoint/Session
      scene.ts          beatsOf/frameAt(장면 표현 순수 fold)
      query.ts          UI read model(HubView/SceneView/...) + GameApplication + BootState
      save.ts           SaveRepository 의미 계약
      ports.ts          Entropy/FrameClock/Lifecycle/Asset/Audio/Input 포트
    content/          catalog 적재(번들 JSON → parseCatalog), asset registry 해석(순수)
    domain/           순수 상태 전이. 한 섹션 = 한 소유 모듈
      facts.ts          FactReader/MetricReader (GameState+Catalog → 조건 평가 입력)
      progress.ts       campaign.stages, milestones, feature latch, stage 공개/해금 판정
      roster.ts         roster, npc 생애주기, loadout 검증, LoadoutSnapshot 생성
      story/            content.*: 트리거→occurrence, 큐, variant 고정, 읽기/스킵/선택/ack
      relationship.ts   relationship.*, camp.*, 광장
      growth.ts         upgrades, 영웅 레벨/성급, gunLevels, research, developments
      economy.ts        wallet/items/purchases, 비용 지불, 보상표, 상점, 호출, 파견
      village.ts        서비스 자격, 현장(present), 장식, 외형 단계(조회 전용 계산)
      defense.ts        alarms, guard.*, 시설 영구 상태, 자동/위임 판정
      collection.ts     collection.*(유물·무한 최고), 도감 공개 판정
      settlement.ts     settleRun(모드별 결과 → 상태 delta 합성)
      reconcile.ts      불변 규칙 고정점(grant rule, feature latch, 인연 공개, 모닥불, 트리거)
      grants.ts         Grant 적용·grantKey 원장(모든 지급의 단일 경로)
    battle/
      common/           동일 산식: rng, 이동, 반경/일제사격, 게이트, 접촉, 사격/명중, 피해,
                        적 행동 요소, 보스 패턴 요소, 키트 효과 적용, 특수병, 탄종 효과
      runner/           campaign/patrol 루프(상태·tick 순서·승패·별)
      endless/          구간 생성·카드/유물 제시·리롤·구간 보스
      defense/          고정 방어선·웨이브·시설·돌파·시간 제한
    app/              유일한 쓰기 주체. 명령 파이프라인, active 슬롯, 세션 소유, 고정 tick 루프,
                      장면 컨트롤러, query 빌더, 부팅/인계/오류 상태
    platform/         IndexedDB repository, entropy, lifecycle, asset loader, audio, 입력 어댑터
    render/           Canvas 2D 전투 렌더러(투영 소비, 읽기 전용), 아틀라스/스프라이트 캐시
    ui/               DOM 화면(허브/마을/편성/장면 플레이어/정산/패널), CSS
    main.ts           조립(composition root). 포트 생성→catalog 적재→app 부팅→UI 마운트
  tools/content/      Node 전용: owner MD runtime 블록 → catalog JSON 컴파일러, --check, asset audit
  public/             채택 에셋 복사본(자동화 도구가 복사·해시 검증), catalog JSON
  tests/              node:test 계약/단위/결정론/fixture. tests/fixtures = 합성 데이터(출시 번들 제외)
```

새 디렉터리는 위 목록 밖에 만들지 않는다. 파일 분할(예: `domain/story/queue.ts`)은 같은 층 안에서 구현자가 결정한다.

## 3. 상태 소유 (한 섹션 = 한 쓰기 모듈)

| GameState 섹션 | 쓰기 소유 | 읽기 |
|---|---|---|
| `saveSeed` | app(new-game) | 전 domain |
| `counters.runSeq` | 출격 handler(start-stage/start-endless/start-defense, domain) — launch를 만드는 같은 outcome에서 +1 | 전 domain |
| `counters.day` | domain/settlement | 전 domain |
| `counters.callSeq/dispatchSeq/alarmSeq` | economy / economy / defense | — |
| `campaign.*` | progress(settlement 경유) | facts, query |
| `roster`, `npc`, `loadout` | roster(지급은 grants 경유) | facts, growth, battle snapshot |
| `wallet`, `items`, `purchases` | economy(지급은 grants 경유) | query |
| `upgrades`, `gunLevels`, `research`, `developments` | growth | roster snapshot, facts |
| `dispatch` | economy | village(present), facts |
| `village.decor` | village | query |
| `guard.*`, `alarms` | defense | facts, story guard |
| `relationship`, `camp` | relationship | facts, query |
| `content.*` | story | facts(scene-read 등), query |
| `collection.*` | collection | facts |
| `receipts.grants` | grants(유일) | facts(feature latch), query(ack) |
| `receipts.runs` | settlement | app(멱등) |
| `receipts.commands` | app | app(멱등) |
| `Active`(envelope) | app | query |

규칙: 다른 섹션을 바꾸려면 그 섹션 소유 모듈의 **순수 함수**를 호출한다(예: settlement가 `grants.apply()`, `progress.recordResult()`를 순서대로 호출). 도메인 간 순환 import 금지(`boundaries.test.mjs`가 층 방향을, 모듈 간 순환은 구현 시 같은 시험에 추가한다).

## 4. 의존 방향 (실행 가능한 계약: `tests/boundaries.test.mjs`)

```
contracts ← content ← app → domain → contracts
                     app → battle/{runner,endless,defense} → battle/common → contracts
platform → contracts      render → contracts      ui → contracts, render
main → 전부
```

- 순수 층(contracts/content/domain/battle/*)은 `Math.random`, `Date`, `performance`, DOM, storage, `crypto`, 타이머를 쓰지 않는다(정적 검사).
- 외부 패키지는 `zod`만 허용(D02 범위 밖 라이브러리 추가는 설계 총괄 승인).
- `squad/`(기존 제품) 경로 import 금지. 이식은 코드 복사+출처 주석(`squad/... @ 750602fb Lnnn`)으로만 한다.

## 5. 실행 흐름

### 5.1 부팅·종료 생명주기

```
main.ts
 1 ports = createPlatform()                      // IDB repo, entropy, lifecycle, assets, audio, input
 2 catalog = parseCatalog(await fetch(catalog.json))  // 실패 → 치명 오류 화면(데이터 손상), 저장 접근 안 함
 3 app = createApplication(ports, catalog)
 4 boot = await app.start():
     read() → missing        → new-game-required(no-save)
            → corrupt        → corrupt(내보내기/새 게임 선택; 자동 초기화 금지)
            → incompatible   → new-game-required(other-version): 다른 schemaVersion은 읽거나 변환하지 않는다.
                               새 게임은 명시 확인 후 reset() → initialize()(자동 삭제 금지, UD-03)
            → storage-error  → storage-error(재시도)
            → found: takeOver(revision, epoch)로 이 탭의 쓰기권 획득(실패=stale → 재시도 1회 후 taken-over)
               저장 catalogId ≠ catalog.catalogId → op:discard-active(version, 아래 5.5) → ready(discarded=버린 활동)
               active 복구: battle → factory.restore(checkpoint) 후 일시정지 상태로 전투 화면
                                     (restore throw = checkpoint 손상 → op:discard-active(restore-failed))
                            settlement → 즉시 op:settle 재실행
                            scene → 해당 beat에서 장면 재개(cue 재생 없음)
 5 ui.mount(app); lifecycle.onVisibility(hidden → 전투 일시정지 + checkpoint + 장면 cursor 저장)
 6 종료: pagehide는 hidden과 같다. 별도 종료 처리 없음(마지막 commit이 정본)
```

같은 기기 두 탭: 나중에 연 탭이 `takeOver`로 epoch를 올리므로 먼저 연 탭의 다음 commit은 `stale` → 그 탭은 `taken-over` 화면(“이 탭에서 계속”=명시적 takeOver). 자동 재탈취 금지.

### 5.2 화면 흐름 상태기계 (Active 슬롯 + 큐)

```
            ┌────────────── start-scene(optional) ──────────────┐
            ▼                                                    │
  HUB(active=null) ──start-stage──► [before-stage scene?]──► BATTLE(active=battle)
     ▲   ▲   │                          │ scene(continuation=start-stage)
     │   │   │ mandatory 큐 비어있지 않음 → HUB는 해당 장면만 진행 가능
     │   │   └──start-defense/endless──► BATTLE
     │   │                                   │ terminal
     │   │                                   ▼
     │   └──settle 완료(active=null)◄── SETTLEMENT(active=settlement)
     │                                       (op:settle 자동 실행, 화면은 run receipt로 표시)
     └──── scene 완료(continuation=hub) ◄── SCENE(active=scene)
```

- `Active`는 최대 1개(battle | settlement | scene). 큐(`content.queue`)는 다음 필수 장면 occurrence id 목록.
- 필수 큐의 **앞 발생 건이 시작 가능**(stale/latePolicy 처리 후 남아 있고 startGuard 참)하면 `start-stage`/`start-endless`는 `blocked`이고 허브는 그 장면 시작만 제시한다. 앞 발생 건이 시작 불가(예: 해당 캐릭터 파견 중)하면 출격을 막지 않는다 — 출격 정산이 파견 귀환을 만들므로 교착이 생기지 않는다(DD05, `commands.ts` NEEDS_CLEAR_FLOW).
- 차단형(blocking) 미해결 경보도 같은 방식으로 출격을 막는다(데이터 `AlarmDef.blocking`).

### 5.3 명령 파이프라인 (DD04, `commands.ts`)

```
execute(cmd):                         // 탭 안에서 직렬 큐(Promise chain)로 하나씩
 1 UiCommandSchema.parse → 실패 invalid
 2 env = 캐시(마지막 commit 성공 envelope)
 3 receipts.commands[cmd.commandId] 존재 → {ok, receipt, replayed:true} (쓰기 없음)
 4 신선도: ADMISSION free/any → cmd.expectedRevision === env.revision, 아니면 stale
           scene/battle → occurrenceId+beat / runId 동일성
           (scene 명령 직전: 장면 컨트롤러의 메모리 커서 ≠ active.beat이면 같은 직렬 큐에서 op:scene-progress(커서)를 먼저 commit)
 5 ADMISSION 위반 → busy;  NEEDS_CLEAR_FLOW 위반 → blocked
 6 out = handler(game, active, cmd, {catalog});  !ok → 거절 그대로 반환(쓰기 없음)
 7 launch ≠ null → session = factory.create(launch); active = battle{checkpoint: session.snapshot()}
 8 game = reconcile(out.game) (+notices)
 9 receipt = {commandId, kind, revision: env.revision+1, notices}; receipts.commands에 기록·가지치기(256)
10 next = {...env, revision+1, game, active}; repo.commit(guardOf(env), next)
11 ok → 캐시 교체, 세션 교체, subscribe 통지, receipt 반환
   stale → read로 재동기화(epoch 변화 시 taken-over), 결과 stale 반환
   storage-error → 캐시·세션 그대로(실행 전 상태), storage-error 반환. UI는 성공 연출 금지
```

내부 op(`op:*`)는 같은 파이프라인을 쓰되 3·4·9단계 대신 active 동일성 guard를 쓰고 command receipt를 남기지 않는다(`op:settle`은 run receipt로 멱등). 정산 결과 통지는 run receipt의 `notices`에 담겨 `settlement(runId)`로 조회된다.

app이 직접 처리하는 명령(도메인 handler가 세션에 접근할 수 없으므로):
- `abort-battle(runId)` [battle]: active.runId ≠ runId → stale. `r = session.abort()` → 이 명령의 commit에서 active = settlement{runId, r}(op:terminal과 같은 전이, command receipt 기록) → 이어서 op:settle.
- `op:discard-active`(부팅 전용, 5.5): 다른 버전 저장이거나 같은 버전의 checkpoint 복원이 실패하면 세션을 만들지 않고 active를 버린 뒤 catalogId를 현재 값으로 기록 → reconcile. 정산·보상 경로를 타지 않는다.

### 5.4 전투 실행 루프 (DD09/DD10, app/loop.ts)

```
onFrame(nowMs):                               // FrameClockPort, hidden이면 호출 안 됨
  acc += min(nowMs - last, 250); last = nowMs
  n = 0
  while acc >= 1000/60 and n < MAX_TICKS_PER_FRAME(5):
      s = input.sample(); session.step({tick, move:s.move, skill:s.skill}); if s.skill: input.consumeSkill()
      acc -= 1000/60; n++
  if n == 5 and acc >= 1000/60: acc = 0        // 따라잡기 포기(저속 기기) — 시뮬 결과는 입력 기준으로 동일
  cues = session.drainCues() → audio/render
  r = session.result(); if r: 루프 정지 → op:terminal(runId, r) → 성공 시 op:settle
  else if tick - lastCkpt >= 300 and no commit in flight: op:checkpoint(session.snapshot())
  renderer.draw(session.project(), prevProjection, alpha = acc/(1000/60))
```

- 입력은 tick 단위 샘플(축/목표 x + latched 스킬 edge). 렌더 프레임률이 달라도 tick 입력열이 같으면 결과가 같다(V09/Q01).
- checkpoint 실패(storage-error)는 전투를 멈추지 않는다. 다음 주기 재시도. terminal commit 실패는 결과를 메모리에 유지하고 “저장 재시도” UI만 제시(성공 연출 금지).
- 복구 손실 상한: 마지막 checkpoint 이후 ≤ 5초(300 tick) + hidden 시점 저장으로 실제 손실은 대개 0.

### 5.5 버전 경계 (Q07, UD-03·DD31)

버전 간 하위호환·데이터 변환·마이그레이션 구조는 만들지 않는다(기존 제품·신규 제품 모두). 보장하는 것은 **같은 버전 안의 저장 무결성**과 **완료 시점의 확실한 저장**(settle/scene-complete 같은 commit)이다.

- 버전 = `catalogId`(catalog 전체 + `ENGINE_RULES_VERSION`의 해시, DIP-01 §4). 저장 envelope는 이 값 하나를 기록한다. 같은 catalogId면 진행 중 전투·정산·장면을 그대로 재개한다(`restore`는 catalogId 일치 + hash 검사).
- 저장 catalogId ≠ 현재 catalogId(부팅 시 1회): `op:discard-active(version)` — active battle/settlement는 **버린다**(세션 복원·정산 없음 → 보상·별·day·통계·run receipt 없음). active scene은 formal first이고 아직 응답한 선택이 없으면 occurrence를 그대로 두어 beat 0부터 다시, 선택 효과가 이미 적용됐으면 skip 완료와 같이 history{read:false, skipped:true, choices}로 닫는다(효과 중복 0). reread는 그냥 버린다. 이어서 catalogId를 기록하고 reconcile. UI는 `ready.discarded`로 1회 안내.
- 정산이 끝난 결과(지급·grantKey·history·통계)는 버전과 무관하게 그대로다. 새 catalog에 없는 id는 facts가 unknown, query가 숨김(무결성 방어이지 변환이 아니다 — 정리·이관 코드 없음).
- 다른 `schemaVersion` 저장은 읽지 않는다: `new-game-required(other-version)` → 명시 확인 후 새 게임(5.1). 변환 경로 없음.

## 6. 공통 vs 모드 전용 경계

| 공통(`battle/common`, `domain/*` 공용 함수) | 모드 전용 |
|---|---|
| RNG, 이동(가속/감속/선회/가장자리), 반경, 일제사격 수, 게이트 산술, 접촉 비용, dps 산식, 명중/관통/폭발/빙결/감전/부식/속사/치유 탄종 효과, 적 행동 단위(행동별 순수 step 함수), 보스 패턴 단위, 키트 효과 적용, 특수병 효과, 별 계산, 보상 계산, 지급(grants) | runner: 코스(rows/hazards/spawns), 아레나 진입, 보스전 종료/별. endless: 구간 생성, 예산, 제시/리롤, 구간 보스, 변이. defense: 방어선, 웨이브 시간표, 시설 슬롯·피해 ledger, 돌파 한도, 시간 제한 |

공통 함수 시그니처는 “상태 일부 + 매개변수 → 새 값/효과 목록”이며 모드 상태 전체를 받지 않는다. 같은 산식이 두 모드에서 다르게 필요하면 매개변수로 표현하고, 매개변수로 표현할 수 없으면 모드 전용으로 둔다(공통화 강제 금지).

## 7. 오류 분류와 표시

| 분류 | 예 | 처리 |
|---|---|---|
| 데이터 오류 | catalog parse 실패 | 시작 차단, 저장 미접근, 개발 빌드는 첫 문제 표시 |
| 명령 거절 | locked/busy/blocked/insufficient/limit/invalid | 상태 무변경, UI는 이유별 문구(문구는 UX 소유) |
| 저장 경합 | stale/taken-over | 상태 무변경, 재동기화 또는 인계 화면 |
| 저장 실패 | storage-error | 상태 무변경(메모리 캐시도 이전), 성공 연출 금지, 재시도 |
| 저장 손상 | corrupt | 자동 초기화 금지, 원문 내보내기 + 명시적 새 게임 |
| 계약 위반(버그) | handler 예외, reconcile 고정점 초과 | 명령 실패 invalid + 개발 로그, 저장 무변경 |

## 8. 하지 않는 것

서버/계정/클라우드 저장, 범용 플러그인·이벤트 버스·DI 컨테이너, ECS, 레거시 저장/ID/해시 호환, 버전 간 저장 변환·마이그레이션(UD-03), 브라우저 MD 파싱, 실행 중 자연어 조건 해석, PWA(SW)는 V3 이전 미등록(Q06 격리 검증 후 별도 결정).
