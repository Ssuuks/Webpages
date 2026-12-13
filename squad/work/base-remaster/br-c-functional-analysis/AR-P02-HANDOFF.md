# AR-I-P02 — S6 인수 (후보, 독립 GO 전 머지 금지)

기준 main `0343c4aa7601970e9d01803b967200406e730d49` (#355, v2.105.0). AGENTS/PLAN §0, AR-RESUME-WORKBOARD S6, AR-ARCHITECTURE P02, ASIS-FEATURE-MAP F37-01~03, AR-FEATURE-OWNERSHIP, CD-AR 및 G01~03/M01~05 인수 계약. S5 공유 파일, main/store/save/SW/버전 변경 없음. 제품 연결 및 기존 observer 해제는 A01.

## 공개 계약

- `assets/domain/telemetry.js::terminalEntry({facts,result,screen?,context?,action?})`: G01/G03 terminal facts + 같은 BR result (runId/outcome/kind 확인), G02 endless facts/result. action=abandon/restart는 실제 A01 요청에서만 전달. 그 외 aborted는 구체적 행위를 추정하지 않음. attract 제외. context에는 버전(v), sim, 실제 경과 seconds, sup, wall, bot 등 관측한 값만 전달. screen은 실제 종료 표시의 build metadata 용도, BR 수치 대체 금지. 측정 불가 키는 누락 또는 missing으로 구별. 원천별 피해와 처치, 대상별 피해, 획득/손실/회복, questFacts, 시설 scope, 보스 원장 원본을 보존. 보스 원장 parts는 미확정 보상이며 실제 경제 기록으로 사용하지 않는다. 기존 legacy fmt3 조회/요약 함수 재사용; fmt4 추가. 원본에 없는 death arena/타임라인/간접 기여를 추정하지 않는다. BR의 wipe는 legacy 마지막 피해 원인이 아니다. G02 squad.retireTroops의 settled는 원장 감소로만 보존하고 실제 전투 손실/비율에서는 제외한다.
- `createTelemetry(storage)`는 localStorage-compatible 진단 전용 adapter. 기존 squad-playlog/partslog는 조회/삭제에 재사용하고 신규 commit fence+rows는 단일 squad-telemetry.v1 값. P01 영구 저장과 별도이며 기존 제품 writer/저장 포맷 교체 없음. run 300 / 상세 30 / parts 600 / owner event refs 600. quota 시 오래된 데이터 우선 제거, 실패 반환. clear는 진단만 제거하고 재생 방지 fence 유지. 손상 데이터 자동 초기화 금지. A01 single writer 및 lineage/revision 순서 필수.
- `publishCommitted({committed:true,lineage,revision,receiptId,at,run?,events})`는 실제 P01 CAS 성공 뒤에만 A01 호출. 동일 lineage revision 이하 재생은 무효, 동일 receiptId/runId 및 lineage 보존 범위 중복 방지. A01은 이미 지급된 run의 receipt를 다른 revision으로 다시 publish하면 안 됨; authoritative receipt가 정본이며 P02가 지급 판정을 하지 않음. receiptId는 실제 canonical run/source 또는 command ID; at은 확정 clock. events 순서 전체에 대해 {owner:'M01'...'M05',event,reason?,meta?}; M04 CurrencyChanged의 id='currency:parts', delta/before/after 및 owner reason/meta 검증, 다른 재화는 부품 기록 제외. 원본 owner event의 순서 및 유형을 가볍게 보존; 전체 owner 상태는 복제하지 않음. event index는 전체 확정 event 배열의 ordinal; zero delta 생략된 실제 events와 owner reason/meta를 대응시키고 raw 변경 배열 index 사용 금지. 각 batch는 일괄 기록, 신규 revision fence와 rows는 같은 진단 value에 저장. 미확정 호출은 reject; A01이 성공 flag를 실제 CAS에서만 만들 책임.
- `query/clear/summarizeTelemetry`: legacy 기록 합산, 무한모드 기존 빌드 요약 재사용, 방어/복구 별도 집계, 측정 없는 행은 피해/손실 평균에서 제외하고 coverage 제공. `sortieAdvice`: insight 기존 규칙/도움 함수 재사용, 보스 접근 시간 및 레거시 반사실 추정 구분. gate alternatives 없는 경우 추정 opt-in. near miss HP 비율은 관측, 추가 병력 수는 opt-in legacy 추정으로 분리.
- A01: admission clock/loadout snapshot + immutable BR result 및 G terminal facts 확보→ M01~05 ordered plan/reducer→ P01 실제 CAS/receipt 성공→ committed batch 호출. 캠페인 포기 RunAbandoned에는 G facts 별도 전달; 직접/복구는 G03 result 및 terminal facts, 무한은 G02 terminalClock과 actual settlement clock 구별. settlement retry는 신규 run으로 기록 금지. 실패·포기·재시작은 실제 commit이 있을 때만 발행. 저장 거절 또는 pending 중 호출 금지. adapter 실패/예외를 catch하여 UI/정산 결과에 영향 금지. 이전 legacy logRun/addPartsLog observer와 이중 연결 금지. 동시 탭 및 BFCache, 새 lineage/restore, 중복 cmdId, 오류/권한/쿼터 실제품 통합은 A01/AR-EQ 게이트. 제품의 legacy 로그 UI 및 copy/clear는 U01/A01 query로 연결. SW/버전은 총괄 순차 반영.

## 요구사항 추적 및 검증

| 요구(ASIS §F37) | 심벌 | 시험/판정 |
|---|---|---|
| F37-01 전투 기록/요약 | terminalEntry/createTelemetry/query/summarizeTelemetry | ar-p02/unit.mjs actual G01/G02/G03, legacy parity, missing, retention, replay; CI 결과 및 독립 검토 전 증거 부족 |
| F37-02 부품 경제 기록 | publishCommitted/partsRow/summarizeParts | owner events, signed delta, balance, reason/meta, replay, reject; CI 결과 및 독립 검토 전 증거 부족 |
| F37-03 출격 도움 | sortieAdvice + 기존 insight | rule/estimate/observed boundary; 실제 표시 A01/U01 이관; CI 결과 및 독립 검토 전 증거 부족 |
| BR 비간섭 | P02는 결과만 읽음, RNG/step/command import 없음 | actual G01 parallel checkpoint equality, G02/G03 unchanged; CI/독립 검토 필요 |

시험: `node --test squad/tests/ar-p02/unit.mjs`; 전체 `node --test squad/tests/ar-*/unit.mjs` (squad-ar-light). 직접 로컬 clone 불가한 환경에서 GitHub CI로 증거 확보 예정; 실행하지 않은 시험 PASS 선언 금지. #280 frozen oracle 직접 실행 미검증, 기존 함수 직접 재사용 비교와 구분. A01/AR-EQ 실제 제품 wiring 및 oracle gate 정상 이관. P0/P1 발견 시 해결, P2만 이관, 30→80. 독립 검토 전 Draft 유지.

## 독립 검증 P1 수정 (2026-12-13)

- [독립 검증](https://github.com/Ssuuks/Webpages/pull/356#issuecomment-7671219437): `bab6bb2`, P0 0/P1 1, F37-01 실제 G02 6보스 후 변이 rage 미집계. 기존 CI 492/492 및 독립 P02 8/8은 직전 HEAD 증거.
- `playlog.js::summarize`가 fmt4 확정 `mutations` ID 배열을 소비한다. 배열이 존재하면 빈 배열도 확정값, 없는 경우에만 기존 관측 `mut` 사용. 판별 동일 ID 1회 집계, 구간 번호 합성 금지. 기존 fmt3 이하 집계 유지. 전투/G02/저장/제품 writer 변경 없음.
- 회귀 시험: 구/신 혼용, 중복/빈 배열/누락/유효하지 않은 ID, 버전 필터, 실제 seed 531 6보스→7구간→포기 및 rage 평균 6, checkpoint 불변. 최신 HEAD CI 및 독립 재검증 전 HOLD.
