# AR-I-P01 저장 계약

기준 main: `0d2b1a136f823cd34d0abd27f4ac7c6398ef9927` (#282/#284/#285 포함). 분석 정본 #276 `852774c98665797137cc8087a9433403dfa4b3c1`, T01 실행 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df` 그대로. P01은 모듈만 제공한다. 기존 store/save/main·보상·oracle 미변경, A01 제품 연결 전에는 새 DB를 열지 않는다.

## API와 계약

- IndexedDB `numbers-squad.ar.save.v1`, 버전 1, store `saves`, `current` 및 `before-restore` 슬롯. `createIndexedDbAdapter()`와 저장소 로직을 분리한다. IDB 단일 readwrite transaction 내 비교·교체를 수행하며 요청 완료가 아닌 transaction complete에서 성공을 반환한다. JS ESM·무빌드, 추가 런타임 의존성 없음.
- Envelope: `schemaVersion:1, rulesVersion, catalogHash, catalogDigest, revision, writerEpoch, writerId, lineage, game, active, receipts, recoveryIntegrity, integrity`. 도메인 상태는 JSON 객체; 내부 schema는 각 owner 소유. `active`는 null 또는 `battle | scene | pending-settlement`; runId/source/payload, pending은 cmdId, battle은 K01 stream→`{rs}`(reward RNG 포함)를 보존한다.
- `productIdentity(catalog, descriptor)`는 C01의 32비트 fingerprint를 유지하고 승인된 전체 콘텐츠/registry descriptor로 별도 SHA-256을 만든다. Fixture profile 금지. A01은 승인된 production assembly에서 정확한 descriptor를 전달한다. 규칙 의미가 바뀌면 versions/descriptor를 갱신한다. schema, rules, catalogHash, catalogDigest 중 하나라도 다르면 재개/복구하지 않는다. Envelope·receipt floor·backup checksum은 각각 목적이 분리되며 로컬 악의적 편집에 대한 인증은 아니다.
- `createRepository({adapter,identity,writerId})`: read/create/update/start/checkpoint/clearActive/stageSettlement/settle/recovery/takeover/exportBackup/exportPreviousBackup/restoreBackup/repairToken/reset. 성공은 `{ok:true,envelope,token,readOnly}` 또는 backup, 실패는 `{ok:false,code}`. A01이 writer마다 고유 ID를 발급한다. CAS token은 revision+epoch+writerId. 오래된 writer의 저장은 readOnly 상태로 실패, 명시 takeover에서 epoch 증가. 전투/장면 이어하기 판단은 각 모드 owner가 한다.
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
