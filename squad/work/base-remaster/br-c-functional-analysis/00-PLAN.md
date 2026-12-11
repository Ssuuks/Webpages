# BR-C AS-IS 소스코드 역설계 및 분석 관리 계획 (제안)

2026-12-11 사용자 방향: AS-IS 소스코드를 먼저 구조화하고 기능으로 매핑한 뒤 TO-BE 필요 기능을 정의하여 기존 자산으로 충족 가능한지 판단하고 신규 개발을 선정한다. 한 세션 전수 분석을 목표로 하지 않는다. 실제 필요한 경우에만 범위별 분할한다. 최신 §11 실용 기능맵 기준이 기존 상세 절차보다 우선한다. 이 문서는 분석 운영 제안이며 제품 기능/수치/서사/기술 계약 변경, 머지 또는 개발 착수 승인이 아니다.

## 0. 기준선 및 범위

- AS-IS 원본: main `119467e74e241a9af175cdd9c31f68a92defe037`, 기존 `squad/` v2.101.0. 분석용 고정 SHA: `852774c98665797137cc8087a9433403dfa4b3c1` (#276, AST/토큰 및 표준 CI PASS). 탐색 지도: `c92da9b2d6199f512e8ccbb0d46a8d9de646f3bc`의 ASIS-CODE-MAP.md. 변경 중인 main과 혼합하지 않는다. 기준 SHA 변경은 총괄이 delta 목록과 재분석 필요 단위를 기록한 뒤 별도 승인한다.
- C1 상세 원고 #249 머지(115판)는 이후 TO-BE의 기준. AS-IS 사실과 현재 서사 설정은 분리한다.
- #274(현재 미머지)의 LEGACY-FEATURE-CATALOG 및 BR-C-ENGINE-PRESERVATION은 선행 조사/대조 자료로만 사용한다. 코드/기능 근거는 직접 확인한다. main의 #273 방향과 #274 철회안의 상충은 총괄/사용자가 별도 정리한다. 본 계획은 어느 쪽 코드에도 변경을 가하지 않는다.
- 신규 `squad-next/` 및 모든 열린 PR은 별도 개발 인벤토리(DV)로 추적; 기존 제품 기능에 혼입하지 않는다. 미머지 PR의 개발 결과는 별도 head SHA, CI/독립 검증/의존/HOLD로 기록. 테스트 전용 PR은 결과만 인수. 일괄 머지 금지.
- 범위: squad 실행 소스(HTML, JS, CSS, SW/manifest), 참조 데이터 및 실제 공급 자산 메타데이터, tests/helpers, tools 및 측정 결과, 관련 workflow/설계 문서. 이미지 원본 직접 모델 컨텍스트 입력 금지(AGENTS). 생성 데이터/바이너리/비제품 연구 원본/과거 문서는 역할 분류 및 필요 근거 추적만 수행, 일일이 본문 분석하지 않음. 제외 경로와 이유 명시.
- 기준 인벤토리 관측값: squad/assets 직하 JS 41개, 1,871,508 bytes; core 534,281, render 316,807, main 273,738 bytes(세 파일 60.1%). PLAN §2/ENGINE §0~2는 지도 참고. ENGINE의 core 의존 서술은 실제 imports(facilities, roster, CAL/CYC/RAID)와 차이가 있으므로 코드 우선.

## 1. 단계 및 게이트

| 단계 | 일 | 산출 | 게이트 |
|---|---|---|---|
| S0 | 분석 규격/역할/기준 고정 | 본 계획 | 사용자 승인 |
| S1 | 파일·구문·심벌·참조 자동 추출, 수동 보완 | inventory/files, symbols, edges, units | 분모 확정 및 누락 0/예외 명시 |
| S2 | 분석 단위 분할 및 owner 지정 | work-board | 모든 대상 unit에 owner 1개 |
| S3 | 코드 정적 역설계 및 근거 확인 | analysis/<unit>.md, mappings | 모든 unit 분석/예외 판정 |
| S4 | 기능 정의 및 양방향 매핑 | features, links, feature-catalog | 코드→기능/기능→코드 연결 |
| S5 | 통합, 독립 표본·고위험 전수 검토 | review-log, discrepancy-log | 미분류·dangling 0; 중대 누락 0 |
| S6 | AS-IS 기준선 인수 | ASIS-BASELINE.md | 총괄 검수 및 사용자 확인 |

S1/S2는 먼저 수행한다. S3의 독립 unit은 병렬 가능하며 S4의 임시 매핑은 S3에서 함께 제출 가능. 정본 기능 ID 할당/병합과 최종 카탈로그 생성은 통합 담당만 수행. S6 전 TO-BE의 기능 채택/제외/개발 여부를 확정하지 않는다. C2 집필, 기존 PR 검증, 승인 아트 작업은 각 소유 범위에서 별도 병행 가능. 새 분석 계획 자체는 V0/V1~V3 개발 승인 범위를 변경하지 않는다.

## 2. 저장 구조와 SSOT

```
br-c-functional-analysis/
  00-PLAN.md                  # 운영 계약
  inventory/
    files.json                 # 파일 경로/blob/크기/종류/범위
    symbols.json               # 함수·상수·데이터·이벤트·구문 범위
    edges.json                 # import/call/read/write/event/test 연결
    units.json                 # 분석 단위 및 심벌 소유권
    coverage.json              # 기계 생성 커버리지
  work-board.md                # 총괄 소유, 단위별 상태·PR·HOLD
  analysis/<unit-id>.md         # 전담 소유, 코드 사실과 근거
  mappings/<unit-id>.json       # 전담 소유, 기능 후보 및 심벌/테스트 매핑
  features.json                # 총괄 소유, 확정 ASIS 기능 레지스트리
  feature-links.json            # 통합 양방향 관계
  review-log.md                 # 독립 검수/보정
  discrepancy-log.md            # 문서↔코드/도달성/검증 충돌
  ASIS-FEATURE-CATALOG.md        # 위 자료에서 생성/검수한 사람용 목록
  ASIS-BASELINE.md               # S6 인수 및 잔여 미검증
```

본 PR은 00-PLAN만 생성한다. 나머지 파일은 해당 단계에서 실제 데이터와 함께 작성하며 빈 완료 문서를 양산하지 않는다. #274의 기존 카탈로그와 중복 정본을 만들지 않도록 S4에서 총괄이 연결/대체 정책 확정. JSON은 권위 데이터, MD는 설명/근거. 생성물 직접 편집 금지. 자동 추출 도구는 별도 문서/분석 도구 영역에서 작성, 제품 빌드/런타임 변경 금지.

## 3. S1 추출 및 코드 맵

1. 기준 SHA의 Git tree/소스 bytes 기반 파일 인벤토리. 유형 runtime/data/test/tool/asset/doc/generated/other, 범위 in/excluded 및 이유, 경로/blob SHA/size/라인 수.
2. JS 모듈 AST 또는 동등한 구문 분석으로 함수 선언, 함수 표현식/화살표, 메서드, 상수/데이터 테이블, import/export, 최상위 실행 코드, 이벤트 등록/DOM handler, 동적 참조를 추출한다. HTML inline script/style과 CSS도 별도 구간 등록. parser 오류/동적 호출/별칭 미해결은 HOLD/unknown. 정규식만으로 완전하다고 주장하지 않는다. 생성 데이터/대형 literal은 테이블 또는 의미 있는 구간으로 묶는다.
3. 정적 호출 관계와 데이터 참조/읽기·쓰기, 상태 소유, UI 입력/이벤트, 테스트 참조를 구분한다. 확정/추정/동적 미해결 표기. import와 call은 별개. 외부 API/브라우저 API는 external로 분류한다.
4. 대형 함수의 하위 논리 구간 및 미포함 실행 문장을 분석 단위에 포함. 심벌 없는 실행 코드도 pseudo-symbol로 등록. 중복 구간은 부모/자식 관계로 표시하고 분모 중복 제거.
5. 실제 코드와 PLAN/ENGINE 문서 지도 비교. 경로/심벌/라인은 SHA에 고정. 코드 이동 시 같은 식별자 유지 가능 여부를 총괄 검토.
6. 파일 커버리지와 구문/단위 커버리지를 별도로 집계. 바이트 비율을 기능 커버리지로 해석하지 않는다.

식별자: FILE-<path>, CODE-<stable path+qualified symbol key>, UNIT-<package>-<seq>, ASIS-<domain>-<seq>, TEST-<path+case key>. 표시 라인 범위는 증거이며 ID 그 자체가 아니다. 추출기가 동명 심벌을 구분할 수 있어야 한다. CODE key 예: `squad/assets/core.js::step`; top-level 구간은 고정 ordinal/구문 범위를 함께 기록.

## 4. S2 작업 패키지 초안

아래 13개는 초기 소유 분류이며 실제 심벌 분포를 보고 총괄이 S2에서 분할/확정한다. 큰 파일의 전체를 한 세션에 넘기지 않는다. 한 작업은 단일 분석 unit 또는 소수의 일관된 작은 unit만 맡고 완료 후 PR을 제출한다. 한 unit의 본문을 읽을 수 없는 경우 추가 분할 요청 및 HOLD. 파일이 아니라 심벌/구간 단위로 담당을 고정한다.

| PKG | 분석 분야 | 우선 소스 및 경계 |
|---|---|---|
| P01 | 전투 공통 계산 | core: RNG/tick/이동/병력/사격/충돌/게이트 산식 |
| P02 | 판 생성·진행 | core: buildLevel/buildSegment, CHUNK/LANES/RUSH/GAUNT, 캠페인/회차/학습/난이도 배치; 보정표 |
| P03 | 적·함정·보스 | core: 적/함정/보스 런타임, 물리 상호작용/공정 예고; 필요시 적·함정·보스 분리 |
| P04 | 아군·판 내 성장 | core/roster: 총기/탄종/특수병/영웅·지원 효과/카드/유물/변이/시너지/무한 보급 |
| P05 | 방어전·시설 | core의 raid 구간, facilities/guard/defense/raidtable: 경보/정산/소모품·전술장비 구분/복구 |
| P06 | 영구 성장·경제 | mates, roster/store의 관련 데이터·산식, 강화/편성/호출/재화/보상 |
| P07 | 마을·생활·서비스 | town/village/deco/send/quest/lab/bond: 상태/주민/일상/연구/의뢰/파견; 인연 산식 |
| P08 | 서사·발생 | chronicle/story/br/brstate 및 관련 함수; scene 발생/열람/보상/알림/인연 콘텐츠 |
| P09 | 앱 흐름·입력 | main: 부팅/화면 전환/출격/틱 루프/입력/일시정지/정산 호출/재개 |
| P10 | UX 화면 | index, view, *view, settlement.css, main의 해당 UI 구간; 접근성 |
| P11 | 렌더·음향 | render/townworld/townscene/townart/settlementart/audio/music/pix/town; 애셋 메타데이터 |
| P12 | 저장·공통 기반 | store/save/playlog/insight/patch/sw/manifest, main의 저장/락/정산 구간, 결정론 근거 |
| P13 | 검증·측정 자산 | tests/helpers, tools/측정 데이터, workflow; 테스트 기대값·시드·표본·기존 검증 기록 |

공유 core/main/roster/store/bond/brstate는 심벌 owner 한 명만 지정하고 소비자 분석은 외부 CODE ID로 참조. P02는 생성 시 배치, P03은 런타임 동작, P04는 성장 효과, P05는 방어 전용 실행, P12는 공통 저장/정산 보장으로 분리. 테스트 자체의 owner는 P13, 각 기능 담당은 대응 테스트 ID 참조. 기능 owner는 통합에서 확정하고 여러 코드/화면이 한 기능을 지원할 수 있다.

## 5. S3 분석 양식 (단위별)

- Header: unit/owner 역할/기준 SHA, 정확한 범위(CODE ID/경로:라인), 관련 참조, 이전 PR 의존성, 제외 경계.
- 각 코드 블록: 하는 일/호출 진입/입력/출력/상태 read-write/분기/예외/부작용/수치(단위·모드)/호출 관계/관련 테스트.
- 기능 후보: 플레이어에게 제공하는 동작 또는 기술적 능력, 발동/해금/실패/정산/모드/예외, 구현과 UI·데이터 연결, CODE ID·TEST ID, 관찰 상태.
- 구현 관찰 상태: implemented-reachable / implemented-reachability-unknown / partial / dormant-or-unreachable (근거 필수) / doc-only / unknown. 코드 존재만으로 사용자 도달 가능 단정 금지. static-confirmed / existing-test-evidence / executed-at-baseline 등 증거 종류를 별도 기록. 실행하지 않은 것은 PASS 아님.
- 이슈: 문서 불일치/미확인 동적 호출/다른 unit 요청/재검토 사유. 해소되지 않은 경우 HOLD.
- 완료 보고: 처리 unit/심벌 수, 매핑 수, 미해결, 다음 대상, PR SHA. 신규 기능 제안·삭제 판단·제품 코드 수정 금지.

## 6. S4 기능 구조 및 양방향 매핑

L1 영역 → L2 시스템 → L3 기능. L3은 독립적으로 유지·변경·검증 판단할 수 있는 단위. 함수 하나=기능 하나 아님. 수치/발동 조건/모드/연출은 독립 검증 가치가 있을 때만 별도 기능. 예: 보스 분노와 분노 변이는 별도, 방어 소모품과 전술 장비는 별도. 코드 map과 기능 map은 분리한다.

features.json 최소 필드: featureId, parent, name, definition, modes, trigger, behavior, inputsOutputs, rules, unlock, failure, dependencies, evidenceState, reachability, codeRefs, testRefs, notes. 정본에 없는 수치/조건은 unknown.
feature-links.json: featureId, codeId, role (implements/configures/triggers/presents/persists/settles/verifies), evidence path/line/SHA, confidence. M:N 허용. 한 기능에 UI/계산/저장/검증이 나뉘면 함께 연결. 각 runtime 분석 unit은 기능에 매핑되거나 공통 기반/데이터/외부 연결/미사용/unknown으로 근거를 갖고 분류. 데이터/테스트는 기능에 직접 매핑 또는 공통 근거 연결. code→feature와 feature→code 두 방향 조회를 지원한다. 기능 카탈로그에는 TO-BE 판단을 섞지 않는다.

## 7. 작업판 및 상태 관리

총괄 work-board 한 곳에서 관리:
| Unit | Owner | Base SHA | Scope | Dependencies | Status | PR/head | Code coverage | Feature mapping | Open findings | Reviewer |
|---|---|---|---|---|---|---|---|---|---|---|

상태: READY → CLAIMED → ANALYZING → SUBMITTED → REVIEWED → ACCEPTED. HOLD(사유/해결자)와 재작업 REWORK 별도. PR 미머지와 분석 승인도 분리한다. 착수 직전 최신 main/열린 PR/작업판 확인; 같은 unit 중복 착수 금지. 단위별 파일만 전담 수정, 공유 인벤토리/작업판/feature IDs는 총괄만 수정. 총괄은 정확 head 기준 독립 리뷰 확인 후 ACCEPTED. 코드/기능 상태의 unknown을 억지로 제거하지 않고 근거와 담당을 남긴다.

진척 지표(분모는 S1/S2 고정, 변경 이력 포함):
- 파일 분류율 = 분류된 범위 내 파일 / 전체 대상 파일
- 단위 분석율 = ACCEPTED unit / 전체 unit; 제출·검수 대기·HOLD 별도
- 코드 분류율 = 분석 및 분류된 CODE / 전체 분석 대상 CODE
- 기능 증거율 = 코드 근거가 있는 기능 / 구현이라고 분류된 기능
- 매핑 무결성: dangling refs, owner 중복, 누락 unit, unresolved refs 각각 건수
- 검증 근거: 기존 테스트 연결/기준선 실제 실행/미실행을 별도 집계. 전체 기능 수 자체는 목표가 아님.

## 8. S5~S6 검증 및 인수

기계 검증: 유일 ID, 파일/blob/라인/심벌 유효성, unit 소유권, 모든 분석 대상 분류, 양방향 링크, 테스트 참조, 생성 자료 재현성. 정적 확인과 실제 실행의 구분.
독립 검수: P01~P05/저장·정산·해금의 핵심 동작 전수 교차 확인, 나머지 단위별 대표 함수/화면·실패 경로·경계 조건 표본 확인. 표본의 근거와 선정 기준 기록; 발견한 누락의 영향 범위는 확대 확인. #274 카탈로그, PLAN/ENGINE, RULES/ENDGAME/STORY, 테스트 목록 및 과거 실측을 대조하되 현재 코드 사실 우선. 사용자 동의 없이 기존 수치/기능을 개선/삭제하지 않는다.
완료 게이트: 대상 코드의 미분류 0, 중복 owner/dangling 0, 기능의 코드 근거 누락 0(문서 전용 후보 별도), 중대한 누락/분류 충돌 0. 미실행 테스트/동적 호출 등 잔여 unknown은 구체적으로 열거하고 사용자/총괄 인수 조건으로 남긴다. 범위 밖 전체 회귀 실행을 새로 의무화하지 않는다. 30→80/P0·P1 원칙에 따라 단순 문구 차이 반복 검토 금지.

## 9. 후속 단계 (이번 분석 이후)

AS-IS 기준선 → C1 승인 서사/C2 승인 방향 및 게임 필수 요구로 TO-BE 정의 → ASIS 기능 M:N 매핑(충족/변경/미충족) → 잔여 ASIS 가치 검토(유지/이관/통합/제외, 중요한 제외/축소 사용자 승인) → 최종 TO-BE → squad-next 및 PR/DIP/테스트 현황 매핑 → 기존 활용/추가 개발/통합 검증 계획. 기존 42개 요구 ID 및 신규 제안 ID는 추적하되 상위 요구와 L3 기능을 동일시하지 않는다. 개발 자산/기능 요구/실제 구현은 서로 다른 축이다.

## 10. 다음 세션 착수 지시 (S1/S2 전담)

Ssuuks/Webpages의 AGENTS.md 및 본 계획을 읽고 사용자 승인 범위 안에서 S1 인벤토리와 S2 분할만 수행하라. AS-IS 기준 SHA 119467e74e241a9af175cdd9c31f68a92defe037의 squad/ 전체 실행 소스 및 검증 자산을 읽기 전용으로 추출하라. 현재 main과 열린 PR을 확인하되 코드 기준을 혼합하지 말라. 파일, 심벌, 참조, 분석 단위, 제외/unknown, 작업판 및 검증 결과를 제출하라. 큰 파일은 실제 심벌/논리 구간 경계로 분할하고 공유 심벌의 단일 owner를 지정하라. 자동 추출의 한계·미해결을 기록하라. S3 기능 분석·TO-BE 설계·제품 코드 수정·머지는 하지 않는다. 독립 PR 제출, exact head와 후속 작업 지시 보고.

## 11. 최신 사용자 방향 — 실용 기능맵 우선 (2026-12-11)
이 절은 §1~10의 상세 운영 요구와 충돌할 때 우선한다. 최종 목적은 TO-BE와 비교 가능한 AS-IS 기능맵이다. 코드 전수 역설계·형식적 인벤토리 완성·100% 커버리지 자체가 목표가 아니다.

- S1/S2: #276의 파일 인벤토리 및 ASIS-CODE-MAP을 인수한다. 심벌/호출 그래프 전수 추출, 별도 owner/단위/JSON 파일 세트는 기능 누락을 줄이는 실익이 있는 경우만 만든다. 이 작업 때문에 기능 파악을 지연하지 않는다.
- S3/S4: 통합하여 기능 목록을 먼저 작성한다. `ASIS-FEATURE-MAP.md`가 작업 정본(초안에서 검수본으로 갱신). L1 영역→L2 시스템→L3 기능. 각 기능은 명칭/하는 일/모드 또는 조건/대표 코드 앵커/근거 상태만 필수. 수치·예외·저장/정산·데이터 연결은 TO-BE 판단에 중요한 경우 추가한다. 함수 하나=기능 하나가 아니다. 필요시 기계 사용을 위해 JSON을 생성하되 독립 수동 정본을 중복 작성하지 않는다.
- #274의 카탈로그는 빠른 누락 확인 자료로 재사용한다. 코드와 충돌하면 코드 우선. 기능별 완전한 검증을 가정하지 않는다.
- S5/S6: 기능 영역 누락, 중복, 중요 동작·모드 오분류, 대표 코드 근거, 불명확한 사실만 검토한다. 핵심 전투/성장/방어/정산 우선. P0/P1 해소 후 종료; P2와 불확실성은 기록하고 반복 검수하지 않는다. 별도 독립 검토, 전수 심벌 매핑, 전체 장시간 회귀는 필수 아님. 코드 존재/도달성/실행 확인을 구분한다.
- 완료 산출물은 기능맵과 간단한 미확인 목록, 기준 SHA. 기능맵이 TO-BE와 비교 가능한 수준이면 완료로 본다. 실제 중요 누락 발견 시 해당 기능만 보완한다. TO-BE 채택/제외 판단은 후속 단계. #276/main 변경 및 머지 금지.
- 다음 작업: ASIS-FEATURE-MAP의 초안 범위를 바탕으로 #274 및 고정 소스를 대조하여 L3 기능을 구체화한다. 수치 자체의 전수 복사보다 기능 차이를 파악한다. 우선 전투·캠페인·무한모드·방어·성장·마을/서사, 이후 UX·기반. 단일 세션에서 가능한 만큼 통합 수행하며 필요 시만 나눈다.

## 12. L3 기능맵 1차 작성 실적
- ASIS-FEATURE-MAP.md: L2 38개, L3 247개. 모든 기능군 세부 항목 존재. 대표 선언 앵커 확인 및 핵심 동작 표본 본문 확인. 전수 도달성·개별 실행 시험은 미실행.
- S1/S2: #276 인수로 실용 기준 충족. S3/S4: 1차 기능맵 작성 완료. S5: 표의 구조/앵커/핵심 표본 확인, 잔여 위험 기록. S6: TO-BE 비교 입력으로 사용 가능; 사용자 최종 인수/채택 판단 별도. 추가 분석은 중요한 누락/불일치에 한정한다.
