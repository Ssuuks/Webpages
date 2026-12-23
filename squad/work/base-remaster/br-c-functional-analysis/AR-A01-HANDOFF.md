# AR-I-A01 인수 (S7 전체 애플리케이션 통합)

기준 main `752597731b167be9f136f459ab0e5bb49397175b`(v2.106.0) → 이 PR v2.107.0. 설계·대응표·트랜잭션 순서는 [AR-A01-WORKBOARD](AR-A01-WORKBOARD.md).

## 1. 결과 요약

- 제품(main.js와 village·mates·story·raid·fort·field·deco·town view)이 P01 repository 하나만 정본으로 쓴다. 모든 영구 변경은 `app.dispatch`·`app.settle`·`app.checkpoint` 세 진입점과 명령 하나당 CAS 한 번으로 확정된다.
- 옛 저장(`squad.v1`·`squad.run.v1`·`squad.raid.result.v1`)은 제품이 읽지도 쓰지도 않는다. 옛 저장 이전은 기존 사용자 결정대로 하지 않는다.
- 전투 엔진·RNG·카탈로그·수치는 바꾸지 않았다. 판 안 계산은 그대로이고, 판 밖 영구 반영만 owner 명령으로 옮겼다.
- 직접 배정 기능:
  - F30-03(일시정지·저장 후 나가기·다시 시작): 실제 main.js 경로 시험에서 확인.
  - F30-04(이어하기·포기): 실제 main.js 경로 시험에서 확인.
  - F35-01(checkpoint): battle active checkpoint를 P01에 묶어 쓰고, 이어하기가 같은 run으로 끝나는 것을 확인.

## 2. 단계별 커밋

| 단계 | 커밋 | 내용 |
|---|---|---|
| A01-1 | dc61e5f, 30a88b3, aeb02ad | P01 command receipt·원자적 출격 admission(저장 schema 2), application service, 단일 writer, 새로 시작, 백업 코드, 저장 장애 상태 |
| A01-2~5 | 937959f | 화면 전부를 app 명령으로 연결, 기존 writer 제거, P02 기록, raid 보관함 v2 |
| A01-5 | d1ca051 | 실제 main.js 경로 시험, 연결 오류 2건 수정(raid 시트의 장면 포트, 수비대 설계도·소모품 투영) |
| A01-4 | f42a1dd | 제품 경로 시험에 인연·모닥불·무한 종료 정산 추가 |
| A01-4 | 054c14f | 부팅 맞추기(`app.boot`)가 제품에서 한 번도 불리지 않던 것을 연결 |
| 마감 | 이 PR 끝 커밋 | 복구전 제품 경로 시험, 화면 writer 정적 시험, 문서, v2.107.0 |

## 3. S8(U01~03·P03)을 위한 공개 API

화면은 아래만 써야 한다. 정본을 직접 고치면 다음 커밋에서 버려진다(`app.view()`는 분리된 투영).

- 명령: `app.dispatch(cmd)` → `{ok, value?, code?, why?, duplicate?}`.
  - owner 명령: `{type:'owner', owner, command}`. 허용 목록은 `UI_OWNER_COMMANDS`(app/commands.js).
  - 앱 명령: `app.settings{key,value}`, `app.tips{keys}`, `app.codex{kind,ids}`, `app.heroes-seen{ids}`, `app.marks{seenSim,nagged,backupAt}`, `app.supply{supply}`, `campaign.ending{cycle}`, `app.boot`, `run.launch`, `run.discard{runId,source}`, `scene.enqueue{where}`, `scene.finish{id,sessionId,read}`, `progress.resumed`, `defense.terminal`.
- 전투 수명: `app.checkpoint(active)`, `app.settle({runId,source,payload,cmdId?})`, `app.active()`, `app.hasReceipt(runId,source)`.
- 조회: `app.view()`, `app.freshView()`, `app.game()`, `app.receipts()`, `app.commandIds()`, `sceneNow(catalog,game)`, `storageModeOf(app)`, `app.status`·`app.code`·`app.readOnly`·`app.saveFault`·`app.durable`·`app.revision`·`app.lineage`.
- 구독: `app.subscribe(fn)`. `fn(why)`의 why는 boot·commit·remote·takeover·restore·lost-writer·stale·duplicate 등.
- 저장 관리: `app.takeover()`, `app.exportBackup()`, `app.restoreBackup(backup)`, `app.replaceFromBackup(backup,{confirm:'discard-current-progress'})`, `app.exportPreviousBackup()`, `app.startOver(...)`, 손상 저장용 `app.exportRaw`·`resetDamaged`·`restoreDamaged`, 정산 재시도 `app.retryPending()`, `encodeBackupCode`·`decodeBackupCode`·`peekBackup`(app/backup.js).
- 표시 묶음: `createMarks(app)`(product.js)가 팁·도감·본 영웅 같은 표시를 0.8초 단위로 묶어 `app.*` 명령 하나로 보낸다.
- main.js 안의 `act(cmd)`·`ownerAct(owner,command)`가 거절 문구 토스트와 저장 장애 안내를 함께 처리한다. 새 화면도 이 둘을 쓰면 된다.
- 시험 표면 `window.__squad`: 화면 버튼이 부르는 함수를 그대로 노출한다(deco·village·screen·title·upgrade·fort.build·fort.fix·app 조회). 새 상태 변경 경로는 없다.

S8에 남기는 범위: 화면 흐름·튜토리얼·뒤로가기·입력 중복 방지(U01), 표현·에셋(U02), 설정·음향·진동·저사양(U03), 오프라인 캐시·PWA·버전(P03). 이 PR은 SW SHELL에 app/*.js 9개를 넣고 버전만 올렸다.

## 4. 검증

| 항목(지시 6절) | 근거 | 결과 |
|---|---|---|
| 1 캠페인·무한·직접 방어·복구전 출격~정산 | product.mjs 1~4, 7, 10, 11 | PASS (DOM 대역) |
| 2 소환·편성·강화·재화 소비 | ar-m02/m04 unit, product.mjs 8(강화), unit(소환 seed 재전달) | PASS |
| 3 마을 성장·파견·의뢰·연구·시설 구매·수리 | product.mjs 6~8·11, ar-m05/m03 unit | PASS |
| 4 서사·선택·인연·알림·마을 복귀 | product.mjs 9, unit(N03 같은 커밋) | PASS |
| 5 전투·장면 중 새로고침·재접속 | product.mjs 3(저장 후 나가기→이어하기), reload.mjs(프롤로그 중 새로고침: 두 프로세스가 같은 파일 저장으로 main.js 부팅), unit(재부팅 복구) | Node만 PASS, 실제 브라우저 새로고침 미검증 |
| 6 정산 직전·직후 저장 실패·재시도 | unit 43·71(쿼터·settle 실패 주입), savefail.mjs(main.js를 파일 저장 위에서 부팅하고 보관 전·보관 후에 저장 공간 오류 주입 → 안내 문구, 창 닫고 다시 열기, 다시 저장 1회 지급) | PASS (Node) |
| 7 동시 탭·낡은 writer·중복 명령·receipt | unit 95·107·124, ar-p01 201 | PASS (Node) |
| 8 백업·복원·손상·권한·쿼터 | ar-p01, unit 154·189, product.mjs 5·7 | PASS (Node) |
| 9 기존 관측 기록과 P02 중복 | playlog 관측 제거, P02 커밋 뒤 기록, unit 148 | PASS |
| 10 영구 writer 단일 진입·의존 | unit 249(정적), 작업판 7절 | PASS |

- `node --test squad/tests/ar-*/unit.mjs` 전체, `squad/tests/ar-a01/product.mjs` 12/12, `squad/tests/ar-a01/reload.mjs` 1/1, `squad/tests/ar-a01/savefail.mjs` 4/4.
- 사용자가 실제 Chromium에서 찾은 문제(프롤로그 중 새로고침하면 저장에는 장면이 남는데 다시 열리지 않음)를 고쳤다. 원인: 진행 중 장면을 다시 여는 `story.resume`을 아무도 부르지 않았고, N01은 진행 중 장면이 있으면 다음 장면을 주지 않아 이후 장면도 막혔다. `playWhere`가 먼저 진행 중 장면을 다시 열고, 첫 출격 자동 시작은 진행 중 장면이 있으면 하지 않는다.
- 사용자 검토의 두 번째 지적: 결과를 보관하기 전에 저장이 실패해도 '창을 닫아도 다음에 열 때 같은 결과로 정산돼요'라고 안내했다. 이제 판 끝 저장 실패 안내는 결과가 저장소에 보관됐는지(정산 대기 단계, 방어전 보관함)에 따라 나뉜다. 보관 전 실패면 '아직 보관하지 못했어요 … 지금 창을 닫으면 이번 판 결과가 남지 않을 수 있어요'(방어전은 '정산되지 않아요')라고만 말한다.
- 기존 시험(squad-tests 행렬)은 같은 시험을 main 7525977에서도 돌려 비교했다. 실패는 모두 main에도 같은 이름으로 있는 기존 실패다(art 31, story 1, bond 21, lab 20·21, quest 2건). run.mjs는 SW 목록을 고친 뒤 main과 같다.
- 실제 브라우저 E2E(town-flow·field-flow·dr-mobile, P01 브라우저 시험)는 이 환경에 Chromium이 없어 실행하지 않았다. PASS로 적지 않는다.

## 5. 남은 일(P2·이관)

- pagehide checkpoint는 최선 노력이다. 탭이 바로 죽으면 마지막 묶음 이후 몇 초가 사라질 수 있다(이어하기는 마지막 checkpoint에서).
- N03 `projectedReceipts`가 계속 늘어난다. 상한·정리는 N03 담당.
- 메모리 모드(IndexedDB 없음)에서는 저장 후 나가기 토스트가 "저장하지 못했어요"로 뜬다. 문구는 U01.
- 장면은 줄 단위 checkpoint가 없다. 새로고침하면 같은 장면이 처음 줄부터 다시 열린다.
- save.js의 run v1·raid v1 함수와 store.js 쓰기 함수는 제품이 부르지 않는 남은 코드다. 기존 시험이 참조해서 남겼다.
- M03/N02 거절 중 owner가 이유를 주지 않는 경우 일반 문구가 뜬다.
- raid `plays` 집계는 옮기지 않았다(쓰는 곳 없음).
- P02 기록에 화면 빌드 메타가 빠진다.
- raid 보관함 v2는 localStorage에 있다. 정본이 아니며 receipt가 중복 정산을 막는다.
- town.got/joy 정규화는 두 번째 부팅의 boot-village에서만 일어난다(첫 부팅 새 게임에는 쓰지 않으려는 의도).
- 실제 브라우저·Galaxy 실기기의 새로고침·동시 탭·IndexedDB 쿼터 시험은 S8/P03 또는 독립 검증으로 넘긴다.

### #363 최종 독립 리뷰 후속 (fee48fb 기준)
- 손상 저장: 설정에서 원본 JSON 로컬 내보내기, 백업 확인 후 명시 복구, 명시 초기화를 노출한다. 검증 가능한 영수증 이력이 있으면 같은 계보의 receipt floor를 충족하는 백업만 허용한다. 검증 불능 이력은 P01 quarantine API에 맡기며 자동 초기화하지 않는다. 별도 새 게임 슬롯까지 읽지 못하면 사용자가 확인한 뒤 `app.restartDamaged({confirm:'discard-current-progress'})`로 그 슬롯에서 새 계보로 시작한다. 이때는 영수증 이력과 무관하게 허용하고 읽지 못한 원본은 quarantine에 남긴다. 지갑·명단 정의를 바꾸면 저장 식별값이 바뀌므로 이전 값을 `app/catalog.js`의 `PRE_*_IDENTITY`로 등록한다(ar-a01 unit이 누락을 검출).
- 직접 방어/복구전: launch 계보를 outbox에 기록하고, P01이 M03 결과와 비보존기간 run receipt를 한 CAS로 확정한다. 64개 일반 명령 창 만료 또는 과거 백업으로 재지급하지 않는다. 계보를 확인할 수 없는 임시 outbox는 적용하지 않는다. 직접 방어·복구 중단 시 판 재개 불가 정책은 변경하지 않는다.
- N01: 카드/엔딩/마을 route는 장면 종료와 같은 저장에 기록한다. 화면으로 넘긴 후 해당 route ID로 확인하고, 확인 전 재접속 시 동일 화면을 다시 연다. 카드 재표시는 출격 비용을 지불하지 않고, 엔딩 지급은 기존 멱등 M01 계약을 사용한다. 줄별 저장은 후속 과제다.
- P02: 캠페인·원정의 pending 및 직접 방어·복구 outbox에 종료 Runtime 결과를 포함하고, CAS 성공 시에만 1회 투영한다. 세부 UI 계측/메타데이터는 별도 이관한다.

- 후속 확인 저장에 실패하면 다음 출격/장면을 열기 전에 같은 route ID의 저장을 다시 시도한다. 같은 탭의 재시도는 이미 표시한 카드·엔딩을 다시 실행하지 않으며, 새로고침은 아직 확인되지 않은 목적지를 복구한다.
