# AR-I-A01 통합 작업판 (A01-0)

기준: main `752597731b167be9f136f459ab0e5bb49397175b`(v2.106.0, BR rules 10 / L2 rules 11), 브랜치 `chat/engine-ar-a01`. 결과와 남은 범위는 [AR-A01-HANDOFF](AR-A01-HANDOFF.md)에 적는다. 이 판은 통합 설계와 실행 경로의 정본이다.

## 1. 착수 시 확인한 사실

- 착수 시점에 `domain/*`·`persistence/*`는 제품(main.js·각 view)에서 import되지 않았다. 제품은 localStorage `squad.v1`(store.js) · `squad.run.v1`(save.js) · `squad.raid.result.v1` 세 저장과 Web Lock으로 돌았다.
- 열린 PR 중 A01과 겹치는 담당은 없었다.

## 2. 상태 소유권과 writer

영구 정본은 P01 repository 봉투 하나다(IndexedDB, `persistence/idb.js`). 봉투의 `game`은 아래 9칸이고, 각 칸은 해당 owner만 바꾼다.

| 칸 | owner | 바꾸는 길 |
|---|---|---|
| progress | M01 | `owner` 명령 M01, 정산 계획(settlement.js), `editProgress`(M01 `replace-progress`, 내부 전용) |
| roster | M02 | `owner` 명령 M02(강화·소환·편성·지원·탄·총), 정산 계획의 M02 단계 |
| wallet | M04 | 다른 owner가 만든 비용/보상 changes를 M04가 같은 후보에 합성 |
| defense | M03 | `owner` 명령 M03, `defense.terminal`, `app.boot`(sync-defense) |
| village | M05 | `owner` 명령 M05, 정산 계획, `app.boot`(boot-village) |
| relationship | N02 | `owner` 명령 N02(광장·모닥불), 정산 계획 |
| scene | N01 | `scene.enqueue`·`scene.finish`, `owner` 명령 N01, `app.boot`(reconcile-scenes) |
| notice | N03 | 같은 트랜잭션 안의 확정 이벤트로 `projectNotices`가 만든다, `owner` 명령 N03(ack) |
| app | A01 | `app.*` 명령(설정·팁·도감·본 영웅·표시·보급), `run.launch`·`run.discard`의 active 표시 |

writer는 탭 하나다. `app/writer.js`가 Web Lock(`numbers-squad.ar.writer`)으로 자문 잠금을 잡고, 실제 권한은 repository CAS(revision·epoch·writerId·lineage)가 가진다. 잠금을 못 잡은 탭은 읽기 전용으로 열리고, 사용자가 "이 탭에서 계속하기"를 누를 때만 `app.takeover()`로 넘겨받는다.

## 3. 기존 경로 → 신규 경로 대응표

| 기존 제품 경로(v2.106.0 main.js 등) | 신규 경로 |
|---|---|
| store.js `save/load`(squad.v1) | `bootProductApp` → P01 repository, `app.view()` 읽기 투영 |
| save.js `createRunWriter`·`saveRun`·`loadRun`·`launchIsCommitted`·`clearRun` | `run.launch`(start CAS) · `app.checkpoint`(battle active) · `run.discard`(clear CAS) |
| finish/finishNow의 보상 쓰기, `recordSettle`·`grantBoss`·`onFinish`·`onEndless` | `app.settle({runId,source,payload})` → pending-settlement 적재 → settler(campaign/endless)가 owner 계획 실행 → receipt와 함께 한 번 확정 |
| `commitRaidResult`·`applyRaidSettlement`·`stageRaidSettlement`(raid v1) | raid 보관함 v2(`squad.raid.result.v2`, 재시도용, 정본 아님) → `defense.terminal`(cmdId `raid:<판>`) |
| `autoDefend`·`hireDefend`·`buildFac`·`syncDefense` 직접 호출 | M03 `auto`·`hire`·`build-facility`·`sync-defense` 명령 |
| `bumpDay`·`healSortie`·`beginFirstSortie`·`onBegin` | `run.launch` 안의 M01/M03/M05 단계(출격 일수·회복·첫 출격) |
| `onBoot` | `app.boot`(M03 sync-defense → M05 boot-village → N01 reconcile-scenes) |
| `setLead`·`toggleSup`·강화 구매 | M02 `set-lead`·`toggle-support`·`raise-*` |
| `tapPlaza`·`answerCamp` | N02 `tap-plaza`·`answer-camp` |
| `dispatch`(send.js)·`chooseLab`·deco `buy/place/unplace` | M05 `dispatch`·`choose-research`·`buy-decor`·`place-decor`·`unplace-decor` |
| storyview의 직접 seen/read 쓰기 | `scene.enqueue`·`scene.finish`(N01) |
| playlog.js `addLog`·`setPartsObserver` 관측 | P02 `domain/telemetry.js`, 커밋이 끝난 뒤 `publishCommitted`로만 기록 |
| 백업 `encodeBackup/decodeBackup`(옛 저장 문자열) | `app.exportBackup`·`restoreBackup`(같은 진행)·`replaceFromBackup`(다른 진행, 확인 필요, 이전 저장 보존) + `app/backup.js` 코드 |

## 4. command / query / event 계약

- 명령: `app.dispatch({type, cmdId?, ...})`. `cmdId`가 없으면 새로 만든다. 같은 `cmdId`가 다시 오면 receipt 창(최근 64개, 무결성 포함)에서 처음 결과를 돌려주고 효과를 다시 실행하지 않는다.
- 화면이 보낼 수 있는 owner 명령은 `UI_OWNER_COMMANDS`(app/commands.js) 화이트리스트뿐이다. 그 밖은 `NOT_ADMISSIBLE`.
- 조회: `app.view()`(옛 화면용 분리 투영, 쓰기는 버려짐), `app.game()`(얼린 정본), `app.active()`, `app.receipts()`, `app.commandIds()`, `sceneNow()`.
- 이벤트: owner 이벤트는 트랜잭션 안에서 모이고, N03 알림 후보는 같은 후보 안에서 `projectNotices`가 만든다. 커밋이 성공한 뒤에만 구독자(`subscribe`)와 P02가 결과를 받는다.

## 5. 공통 트랜잭션 순서

1. 큐에 넣는다(명령은 한 번에 하나).
2. 쓰기 가능 상태를 확인한다(readOnly·damaged·unavailable이면 거절).
3. 같은 cmdId receipt가 있으면 그 결과를 돌려준다.
4. 얼린 정본을 복사한 후보 위에서 handler가 owner 단계를 순서대로 실행한다. 어느 단계든 거절하면 후보 전체를 버린다.
5. N03 알림을 같은 후보에 투영한다.
6. repository CAS 한 번(`update`·`start`·`clearActive`·`settle`)으로 후보와 receipt를 함께 쓴다.
7. 성공했을 때만 정본·화면·P02를 바꾼다. 실패하면 `saveFault`를 남기고 화면에는 성공을 보이지 않는다.

## 6. 생명주기

- 전투(캠페인·학습·순찰·무한): `run.launch`가 비용·일수·runId·seed·loadout과 active 표시를 한 CAS로 확정한다. 진행 중에는 `app.checkpoint`(battle)로 묶어 쓴다. 종료 시 `app.settle`이 pending-settlement를 먼저 적재(revision +1)하고 정산(revision +1)한다. 정산이 실패해도 pending이 남아 다음 부팅이나 재시도에서 같은 cmdId로 한 번만 끝난다.
- 직접 방어·복구전: 기존 정책대로 이어하기가 없다. 종료 사실을 보관함 v2에 먼저 남기고 `defense.terminal` 한 번으로 확정한다. 판내 파손과 영구 침식은 M03이 가른다(S04 정책 그대로).
- 장면: `scene.enqueue`가 대기열에 넣고 `scene.finish`가 읽음·선택을 확정한다. 보류 장면은 마을 복귀를 막지 않는다(N01 runnable/deferred).
- 부팅: writer가 되면 `app.boot`를 한 번 실행한다. 한 번도 쓴 적 없는 새 게임에는 쓰지 않는다. 넘겨받기·복원 뒤에도 다시 실행한다.

## 7. 제거한 기존 writer

main.js와 각 view는 위 3절의 기존 writer를 더는 import하지 않는다. `tests/ar-a01/unit.mjs`의 정적 시험이 화면 파일의 기존 writer import와 storage 직접 쓰기를 막는다. 남은 직접 쓰기는 두 가지다.
- raid 보관함 v2: 재시도용, 정본 아님, receipt가 중복 정산을 막는다.
- playlog 업로드 표시(`UP_KEY`): 진단용.

store.js·save.js의 옛 run v1·raid v1 함수는 다른 기존 시험이 참조해서 남겨 두었다. 제품은 부르지 않는다.

## 8. 장애·중복·복구 검증 계획과 결과

| 항목 | 시험 | 결과 |
|---|---|---|
| 같은 cmdId 재전달, 낡은 token, 중복 settlement | ar-p01·ar-a01 unit | PASS |
| 오래된/구버전 탭 쓰기 거절, 명시 takeover | ar-a01 unit | PASS |
| 손상·쿼터·권한·identity 불일치 | ar-p01 unit, ar-a01 unit | PASS (Node) |
| 저장 실패 시 결과 비공개·재시도 | ar-a01 unit(저장 실패 주입 adapter) | PASS (Node) |
| 실제 main.js 경로: 출격·정산·이어하기·다시 시작·직접 방어·복구전·위임·상점·강화·시설·광장·모닥불·무한 종료·백업·기기 이동 | ar-a01 product(DOM 대역, 브라우저 아님) | PASS 12/12 |
| 실제 브라우저 새로고침·동시 탭·IndexedDB | — | 미검증(Chromium 없음) |
