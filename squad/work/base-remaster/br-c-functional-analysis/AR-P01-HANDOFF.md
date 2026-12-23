# AR-I-P01 저장 계약

기준 main: `0d2b1a136f823cd34d0abd27f4ac7c6398ef9927` (#282/#284/#285 포함). 분석 정본 #276 `852774c98665797137cc8087a9433403dfa4b3c1`, T01 실행 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df` 그대로. P01은 모듈만 제공한다. 기존 store/save/main·보상·oracle 미변경, A01 제품 연결 전에는 새 DB를 열지 않는다.

## API와 계약

- IndexedDB `numbers-squad.ar.save.v1`, 버전 1, store `saves`, `current` 및 `before-restore` 슬롯. `createIndexedDbAdapter()`와 저장소 로직을 분리한다. IDB 단일 readwrite transaction 내 비교·교체를 수행하며 요청 완료가 아닌 transaction complete에서 성공을 반환한다. JS ESM·무빌드, 추가 런타임 의존성 없음.
- Envelope: `schemaVersion:1, rulesVersion, catalogHash, catalogDigest, revision, writerEpoch, writerId, lineage, game, active, receipts, recoveryIntegrity, integrity`. 도메인 상태는 JSON 객체; 내부 schema는 각 owner 소유. `active`는 null 또는 `battle | scene | pending-settlement`; runId/source/payload, pending은 cmdId, battle은 K01 stream→`{rs}`(reward RNG 포함)를 보존한다.
- `productIdentity(catalog, descriptor)`는 C01의 32비트 fingerprint를 유지하고 C01이 노출하는 정렬·동결된 실제 정의 전체와 versions/profile 및 승인된 registry descriptor로 별도 SHA-256을 만든다. 32비트 hash 재계산으로 Catalog 계약을 확인하되 강한 지문의 입력을 32비트로 축약하지 않는다. Fixture profile 금지. A01은 승인된 production assembly에서 정확한 descriptor를 전달한다. 규칙 의미가 바뀌면 versions/descriptor를 갱신한다. schema, rules, catalogHash, catalogDigest 중 하나라도 다르면 재개/복구하지 않는다. Envelope·receipt floor·backup checksum은 각각 목적이 분리되며 로컬 악의적 편집에 대한 인증은 아니다.
- `createRepository({adapter,identity,writerId})`: read/create/update/start/checkpoint/clearActive/stageSettlement/settle/recovery/takeover/exportBackup/exportPreviousBackup/restoreBackup/repairToken/reset. 성공은 `{ok:true,envelope,token,readOnly}` 또는 backup, 실패는 `{ok:false,code}`. A01이 writer마다 고유 ID를 발급한다. CAS token은 revision+epoch+writerId+lineage. 오래된 writer의 저장은 readOnly 상태로 실패, 명시 takeover에서 epoch 증가. 전투/장면 이어하기 판단은 각 모드 owner가 한다.
- G01~G03 결과/ledger → `stageSettlement`로 pending과 cmdId 보존 → M01 계획 → A01이 owner reducer들을 실행 → `settle(token,{runId,source,cmdId,game})`. 상태·runId/source receipt·active 종료 한 번에 저장. 같은 receipt 재지급 금지, 성공 시점 전 UI 지급 표시 금지. 실패하면 pending을 유지하고 같은 cmdId로 재시도. 무한 보스 보상은 G02/M01 판 종료 정산만 사용; 여기서는 보상 공식/도메인 ledger를 변경하지 않는다.
- 복구는 버전/지문/무결성 검사 후 명시 호출만, 기존 슬롯은 같은 lineage 및 동일한 기존 receipt 전부 보존 필수. 성공 시 epoch/revision이 현재와 백업 양쪽보다 증가한다. 복구 전 정상 snapshot을 같은 IDB transaction에 보관한다. 빈 DB의 백업 부팅은 지원하지만 다른 기기·사이트 데이터 강제 삭제를 넘는 전역 중복 방지는 제공하지 않는다. 손상 시 자동 wipe 없음. 복구/초기화에는 검증된 receipt floor와 writer token 필요. receipt floor 자체가 손상되면 안전하게 기존 기록을 판단할 수 없어 덮어쓰기를 거부한다. 정상 reset도 receipt를 유지한다.

## 요구사항 / 증거 / 이관

| 정본·기능 | 구현과 검증 | 판정 |
|---|---|---|
| AR-03, F34-01/02 | envelope·repo create/read/update, unit schema/rules/digest 분리 및 round-trip, Chromium 실제 IDB | 저장 계약 충족. 도메인 상세 데이터 검증 A01/owner |
| F34-03/04 | 실패 code·reset·receipt floor, 단위 손상/명시 복구·Chromium quota/permission 예외 주입 후 무변경 | 검출·응답 검증. 물리적 용량 고갈 및 OS 중단 실측 미검증 |
| F35-02 | checkpoint/clear/recovery, unit RNG 다음 추첨·pending, Chromium 두 탭 및 새로고침 | 저장 계약 충족. 재개/포기 승인과 BattleState 계약은 G01~G03/B01 |
| F35-03/04 | backup/restore/이전 백업, unit 변조·receipt 회귀 차단, Chromium 정상 복구와 이전 snapshot 보존 | 계약 충족. 사용자 화면 A01/U |
| F36-01/02/03 / T01 | settle/IDB CAS, unit source 분리 및 중복, Chromium 실제 put 성공 직후 abort→rollback→retry, 두 탭 CAS/receipt 확인 | 저장 계약 충족. A01/M01/G02·G03 제품 배선 및 실제 게임 보상 검증 이관 |

`node --test squad/tests/ar-p01/unit.mjs squad/tests/ar-k01/unit.mjs squad/tests/ar-c01/unit.mjs`. 실제 브라우저: `P01_BROWSER_DEPS=<playwright-core 설치 디렉터리> CHROMIUM_PATH=<브라우저 실행 파일> node squad/tests/ar-p01/browser.mjs` (Chromium 153.0.8010.0). Quota override가 이 실행 환경의 IDB에 강제되지 않아 용량·권한은 어댑터 예외 주입 증거로 구분한다. 독립 검토 및 최종 제품 통합 별도. 버전 3곳의 bump는 저장소 규약대로 머지 직전 수행한다.

관련 기존 회귀: `node --test --test-name-pattern=저장|백업|스냅샷|복원|정산|backup|save|restore|snapshot|settle squad/tests/run.mjs squad/tests/endgame.mjs squad/tests/defense.mjs` (패턴은 셸에서 따옴표로 감싸 실행), 24 PASS / 0 FAIL.

## #288 독립 리뷰 후속 변경 (P1-1/P1-2)
- C-14: C01 compile 결과의 immutable `definitions` 추가(기존 hash/lookup 불변). P01 `productIdentity`는 실제 canonical content + descriptor를 SHA-256한다. 리뷰의 실제 32비트 충돌(scale 549599/712382), 동일 콘텐츠 결정론 및 재개 거부 회귀를 추가했다.
- F34-03/04, F35-03/04: 정상 API의 검증은 유지한다. `exportRaw`는 비정상 원본을 structured clone으로 반환하고, `damagedToken`은 검증 불가 슬롯의 전체 snapshot을 반환한다. `resetDamaged(token,game,{confirm:'discard-unverified-history'})` / `restoreDamaged(token,backup,options)`는 명시 승인, 전체 raw CAS 및 원본 quarantine 저장을 단일 transaction에 결합한다. `exportQuarantine`으로 최신 원본 조회(이전 원본은 lineage/revision별 보관). 정상 복구 가능 floor는 기존 repairToken/restoreBackup/reset을 사용하며, 손상 원본은 복원 시 별도 보존한다. `restartDamaged(game,{confirm:'discard-current-progress',validateGame})`는 새로 시작 전용으로, 검증된 floor가 있어도 새 계보로 바꾼다. 한 번 읽은 원본이 읽을 수 없는 상태인지 확인하고 바로 그 원본만 raw CAS로 바꾸므로, 그사이 다른 탭이 복구하면 `recovery-conflict`로 끝난다. quarantine은 같다.
- 검증 불가 history의 복원 정책: 유효한 현재 identity 백업의 game과 알려진 receipts만 새 lineage에 복원하고 active는 null로 초기화한다. 검증 불가 receipt의 무손실 복구를 주장하지 않는다. 과거 pending 재생 및 이전 lineage 백업 재복원은 금지한다. UI는 진행/미정산 내역 손실을 명시해야 하며, A01은 lineage별 새로운 run ID 및 인스턴스별 고유 writer ID를 사용한다. 버전 변경 때 영구 game까지 거부하는 기존 정책은 이번에 변경하지 않으며 출시 이후 버전 정책은 설계 총괄 결정 사항이다. 구 저장 마이그레이션 없음.
- Raw CAS는 JSON envelope 및 비정규 plain record/array를 지원한다(정의 외 structured-clone 객체는 raw export 가능하나 비교 불가 시 fail closed). 원본 export/복구 UI는 A01/U 이관. P2-4 포함 수정, P2-1/2/3은 후속 A01/설계 이관.
- 추가 단위/브라우저 회귀를 등록했다. 이전 HEAD의 브라우저 스트레스 결과는 이전 증거이며 신규 HEAD 실제 실행 결과와 구분한다. 물리 기기 저장 공간 고갈/OS 종료는 A01 출시 검증 게이트로 유지한다.
