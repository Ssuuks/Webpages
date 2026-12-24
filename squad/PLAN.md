# 숫자부대 돌격 — 구조 완성 작업판

**현재 최우선 목표: UX-E 기능 완성 → 실제 게임 제품 통합 → UX-P 최종 디자인.** 2026-12-16 사용자 결정: 시각 디자인보다 실제 기능 완성을 먼저 확보한다. [UX-E/UX-P 기능 우선 실행 계획](work/product-design/UX-FUNCTION-FIRST-PLAN.md)이 UX 작업 순서·합격 기준의 최신 정본이며 기존 UX-R의 디자인 선행 요구보다 우선한다. 기존 AR 및 도메인 소유권·잔여 작업은 유지한다.

**이전 구조 완성 기준 및 인수 기록:** 2026-12-13 #343 머지 및 사용자 AR 재개 지시. CD-E01~08 전투 시스템은 완료 기반으로 인수하고 B01~05 실행 구현은 대체 완료한다. 최종 밸런싱은 구조·실제 콘텐츠 통합 후 별도 단계. [AR 재개 작업판](work/base-remaster/br-c-functional-analysis/AR-RESUME-WORKBOARD.md). 2026-12-11 사용자 방향. 11인 캐릭터 원고와 C1 6지역 115판의 상세 서사는 1차 완료(#249). C2의 큰 방향은 확보했으나 상세 원고/해금·전체 분량은 미결이다. 지금은 서사를 계속 늘리기보다 승인된 서사와 아트로 필요한 게임 구조를 완성하는 데 집중한다.

기본 설계는 [데이터 주도형 모듈러 아키텍처](work/base-remaster/br-c-functional-analysis/TOBE-ARCHITECTURE.md)와 [AGENTS.md](../AGENTS.md)의 필수 원칙을 따른다. 엔진은 규칙/효과 실행, 콘텐츠는 ID/변수/조건/참조, 상태와 표현은 별도 책임. 기존 게임의 재미/검증된 규칙을 임의로 삭제하지 않는다.

**제품 경계 (확정):** 2026-12-11 사용자 결정: 운영 배포판 없음. `main`의 `squad/`가 유일한 활성 제품 개발 경로이며 기존 JavaScript ESM·무빌드 구조를 유지한다(JSDoc/checkJs 등 개발 전용 검증 허용). `squad-v2/` 신설 및 장기 통합 브랜치 불필요; 작업별 PR을 main에 순차 반영한다. #276(`852774c98665797137cc8087a9433403dfa4b3c1`)은 분석 전용 동결 정본으로 머지/개발 금지, #280의 제품 SHA `c8e037a9b3da520f09ee154a573154ffab7cd5df`는 독립 실행 oracle, `squad-next/`는 동결된 선택적 재사용 자산이다. 기존 기능·규칙·검증 기준은 보존하되 파일/함수/상태 구조는 재편하고 대체 완료 코드는 제거한다. 구 저장 마이그레이션·하위호환·병행 운영 불필요; 신규 저장/복구 계약은 유지한다. 구현 착수 및 최종 출시 승인은 별도.

**2026-12-14 제품 완성 3트랙:** 마을(VD)·비주얼노벨(VN)·전투(BT)를 독립 설계/제품 작업으로 분리하고 공통 AR/저장·경제·진행도 및 최종 통합 게이트는 유지한다. [3트랙 관리·소유권·착수 설계안](work/product-design/PRODUCT-TRACKS.md)을 트랙 공통 진입점으로 사용한다. 세부 상태는 각 소유 작업판에서 관리한다. #389의 개발 브랜치 승계와 #390 기술 규격 분리, AR-EQ/S9~S10 잔여는 총괄이 확인하며 설계 병렬화가 제품 구현/출시 승인을 대체하지 않는다.

## 0. 작업판

**2026-12-16 추가 사용자 결정 — 기능 프론트엔드 정본:** UX-E에서 현재 사용 중인 기능 목업/제품 프론트엔드를 앞으로 유지할 단일 제품 정본으로 채택한다. #451은 현재 기능 개선 후보이며 머지 후 main의 squad/가 유일한 실행·개발 경로다. UX-P는 이 정본의 표현 계층만 개선한다. 별도 최종 프론트엔드 재개발, 구 UI 병행 운영, 구 UI 호환·복원 의무는 없다. 과거 UI 구현·시안은 Git 백업/참조 자료로만 관리하며 승인된 기능·엔진·콘텐츠·아트 정본은 보존한다. 기능이 섞인 과거 PR은 필요한 승인 기능만 선별 이관하며 디자인 전체 머지를 선행 조건으로 삼지 않는다.

이 표는 전체 프로젝트의 **현재 할 일과 게이트만** 관리한다. 세부 진척/수치/원고/테스트는 해당 소유 정본에서 관리하고 여기에 복제하지 않는다. 모든 세션은 착수 전 최신 main의 AGENTS.md와 이 표를 확인하고 열린 PR/담당 중복을 확인한다. 명시된 사용자 지시가 있는 경우 해당 승인 범위가 우선한다.

| ID | 할 일 / 종료 산출물 | 역할 | 선행 | 상태 | PR·정본 |
|---|---|---|---|---|---|
| UX-E | 기능적 프론트엔드 완성 — E01 화면·계약 확인, E02 공통 기능, E03 목업, E04 실제 연동, E05 기능 검수 | 공통 U01/U03 및 VD/VN/BT·기존 owner | 기존 구현/엔진 계약 인수 | 최우선 착수 — E01부터; P01 수직 슬라이스 후 승인 C1/P0/P1 확대 | [기능 우선 계획](work/product-design/UX-FUNCTION-FIRST-PLAN.md) |
| UX-P | P01 공통 디자인, P02 최종 배치, P03 시각/통합 검수 | 기존 UX-R 및 화면 owner | UX-E05 | 후순위 — 기존 시안·어셋 보존, 디자인 구현 대기 | [기능 우선 계획](work/product-design/UX-FUNCTION-FIRST-PLAN.md) · [디자인 표준](work/product-design/UX-DESIGN-STANDARD.md) |
| CD-BAL | 최종 수치·성장·난이도 밸런싱 | 설계/엔진 | AR 구조 및 실제 콘텐츠 통합, 별도 승인 | 정상 이관 (BR10 실제 콘텐츠 통합 후 별도 승인) | [전환 전략 §2](work/combat-design/COMBAT-TRANSITION.md#2-확정-추진-방향-2026-12-12-사용자-후속-결정) |
| AR-I | 기존 기능 보존 리팩토링 및 순차 통합 | 엔진/UX | CD-E08 완료 및 재개 승인 | 재개 — 계획 머지 후 패키지별 착수; 기반 재사용, B01~05 대체 완료 | [AR 상세](work/base-remaster/br-c-functional-analysis/AR-ARCHITECTURE.md), [247 배정](work/base-remaster/br-c-functional-analysis/AR-FEATURE-OWNERSHIP.md) |
| AR-I-G01 | 캠페인·학습·순찰·스테이지 생성; FOE-BOARD §5 관련 배치 후보 검토 | 엔진 | CD-E08 신규 전투 계약 | 완료 — S1 #348 머지, 독립 GO | [S1 인수](work/base-remaster/br-c-functional-analysis/AR-G01-G03-HANDOFF.md) |
| AR-I-G02 | 무한모드·카드·유물·변이·보스 보상 ledger; FOE-BOARD §5 관련 배치 후보 검토; 부활·응급 회복 통폐합 및 공명기 재설계 필수 인수 | 엔진 | CD-E08 신규 전투 계약 | 완료 — S2 #351 머지 | AR 상세 G02, [G02-FUT-REVIVE / RESONATOR](work/combat-design/CD-E06-T-RESULT.md#미래-할-일--ar-i-g02-무한모드-설계-착수-시-필수-인수) |
| AR-I-G03 | 방어전·전선·시설 효과/파손 ledger; FOE-BOARD §5 관련 배치 후보 검토 | 엔진 | CD-E08 신규 전투 계약 | 완료 — S1 #348 머지, 독립 GO | [S1 인수](work/base-remaster/br-c-functional-analysis/AR-G01-G03-HANDOFF.md) |
| AR-I-M01 | 진행·별·기록·정산 | 엔진 | M04/M02, G01~03 결과 계약 | 완료 — S3 #353 머지 | [S3 인수](work/base-remaster/br-c-functional-analysis/AR-M01-M03-HANDOFF.md) |
| AR-I-M03 | 방어 관리·경보·자동/위임·시설/수비대 | 엔진 | M04/C01, G03 결과 계약 | 완료 — S3 #353 머지 | [S3 인수](work/base-remaster/br-c-functional-analysis/AR-M01-M03-HANDOFF.md) |
| AR-I-M05 | 마을·시간·파견·의뢰·연구·꾸미기 | 엔진 | M04/M02/M03 query 계약 | 완료 — #355 머지, S5 인수 가능 | [S4 인수](work/base-remaster/br-c-functional-analysis/AR-M05-HANDOFF.md) |
| AR-I-N01 | 장면·occurrence·선택·재열람 | 엔진 | C01/M01 query 계약 | S5 진행 — 후보/독립검증 HOLD | [S5 인수](work/base-remaster/br-c-functional-analysis/AR-N01-N03-HANDOFF.md) |
| AR-I-N02 | 인연·모닥불·관계 트리거 | 엔진 | M02/M05 query 계약 | S5 진행 — 후보/독립검증 HOLD | [S5 인수](work/base-remaster/br-c-functional-analysis/AR-N01-N03-HANDOFF.md) |
| AR-I-N03 | 알림·읽음·정산 receipt projection | 엔진 | M01/M02/N01 event 계약 | S5 진행 — 후보/독립검증 HOLD | [S5 인수](work/base-remaster/br-c-functional-analysis/AR-N01-N03-HANDOFF.md) |
| AR-I-P02 | 플레이로그·분석/조언 | 엔진 | B/G 결과, M04 event 계약 | 완료 — S6 #356 머지 | [S6 인수](work/base-remaster/br-c-functional-analysis/AR-P02-HANDOFF.md) |
| AR-I-A01 | 단일 writer·command/query·세션/저장/정산 통합 | 엔진 | G/M/N/P01 계약 | S7 통합 PR — 독립 검증 후 사용자 머지 대기; 실제 브라우저·실기기 시험 이관 | [A01 작업판](work/base-remaster/br-c-functional-analysis/AR-A01-WORKBOARD.md), [A01 인수](work/base-remaster/br-c-functional-analysis/AR-A01-HANDOFF.md) |
| AR-I-U01 | 화면 흐름·입력·튜토리얼 | UX | A01 projection/command 계약 | 보류 — A01 머지 후 착수(공개 API는 A01 인수 §3) | AR 상세 U01 |
| AR-I-U02 | 전투/마을/장면 표현·에셋 | UX | A01/C01 계약 | 보류 — 선행 계약/착수 게이트 | AR 상세 U02 |
| AR-I-U03 | 설정·음향·진동·저사양 | UX | A01 설정 계약 | 보류 — 선행 계약/착수 게이트 | AR 상세 U03 |
| AR-I-P03 | 오프라인·캐시·PWA·버전 통합 | UX/통합 | A01/U01~03 및 최종 모듈 목록 | 보류 — S8 | AR 상세 P03 |
| AR-EQ | 247 기능 동등성·독립 검증 및 통합 | 테스트/총괄 | AR-I | 보류 — S9 고급 모델 독립 검증 안내 | AR 상세 검증 게이트 |
| ST-03R | 동등성 검증 후 TO-BE 80개 재매핑 및 잉여 기능 활용 검토 | 설계 총괄 | AR-EQ | 보류 | #278 예비 매핑 보존 |
| ST-04/06 | 잉여/부족 기능·신규 구현/콘텐츠 통합 범위 확정 | 총괄/사용자 | ST-03R | 보류 | 승인/미결 및 작업 분할 |
| BR10 | 승인 범위의 엔진·UX 구현 및 실제 통합. 최초 플레이부터 수직 슬라이스 검증 | 엔진/UX | ST-04/06 및 사용자 착수 승인 | 보류 | 제품 경로 확정, 신규 범위는 ST-04/06에서 정합 |
| BR11 | 최종 기술·플레이·출시 검증 | 테스트/총괄 | BR10, CD-BAL, S-DONE/A-DONE, G1/G2 | 보류 | P0/P1 해결, 사용자 출시 승인 |
| BR4 | C2 상세 분량·공개/해금 앵커 및 승인 원고, 필수 정합만 보완 | 서사 총괄 | 정본의 승인 게이트 | 진행 | [서사 진입점](work/base-remaster/BR4-NARRATIVE-INDEX.md), [ROADMAP](work/base-remaster/BR4-ROADMAP.md) |
| BR-A1/A2/A3 · BR8/9 | 재사용 우선 에셋 확보·채택·납품, 필수 결손 및 표시 규격 대응. 실제 제품 적용은 별도 | 아트 총괄/전담 | 승인 원고 및 AP 게이트 | 진행 | [ART-PIPELINE](work/base-remaster/ART-PIPELINE.md), [#254](https://github.com/Ssuuks/Webpages/pull/254), [#258](https://github.com/Ssuuks/Webpages/pull/258); 신규 보스 리마스터와 정합 |
| VD | 마을 제품 완성 — P01 최초 정착 우선, 이후 영역 확장·생활 | VD 총괄/UX/엔진, VN·BT 연계 | 공통 진행·정착 query, M/N/A01; 구버전 호환 제외 | P01 실행판·PR 인수 통합 및 격리 미리보기; VD04 #405 채택 → 제품 지도 검수 옵션 착수 | [P01 실행판](work/village-design/VD-FIRST-VILLAGE-SLICE.md) · [VD04 지도 제품 PILOT](work/village-design/VD04-PRODUCT-PILOT.md) · [기존 계획](work/village-design/VD-REMASTER-PLAN.md) |
| VN | 비주얼노벨 표현 리마스터 — 기존 N01~03/C01 인수, 대화·스프라이트·CG·서사 데이터 통합 | 설계 총괄/UX/서사/엔진/테스트 | #357/#363, U02-N, 승인 원고 및 ST-04/06·BR10 | #452 후속 수정 중 — 304 장면/1,310 프레임. 출격·승리·합류 시점, 집필 지문, P01 실제 진행 수정 및 재검증; 최신 CI 대기 | [#452 제품 작업판](work/base-remaster/VN-I02-OMISSIONS.md) · [3트랙 §5](work/product-design/PRODUCT-TRACKS.md#5-vn--비주얼노벨-리마스터-소중) |
| BT | 전투 제품 완성 — CD/AR 잔여 인수, 표현·UX·에셋·판 콘텐츠·성능 | 설계 총괄/UX/엔진/아트/테스트 | CD-E08, S9 승계, #390 U02-B 및 ST-04/06·BR10 | 진행 — #446 최신 main 동기화 후 CI 610/610 PASS. D–F 23종 제품 재생(정속/저속)과 S06-B 모바일 120조합·6지역 보스 검수 완료, 화면 캡처 보존. 실제 화면에서 기존 탄환/VFX·월드 어셋을 재사용. 고정 방어전과 피격·사망·승격 별도 재생 장면은 Test Lab fixture 부재로 HOLD; #446 사용자 머지 검토 대기.| [BT 작업판](work/product-design/BT-COMBAT-PRODUCT-PLAN.md) · [BT-S 실행 계획](work/product-design/BT-COMBAT-PRODUCT-PLAN.md#4-bt-s--전투-스프라이트-표준-선행-및-비주얼-완성-2026-12-15-kst) · [3트랙 §6](work/product-design/PRODUCT-TRACKS.md#6-bt--전투-제품-완성-중) |

### 0.1 완료 작업 기록 (재착수 금지)

2026-12-13, main `2b172c105fef861780c8305669b109a77236194c` 기준 #343 머지 확인. 완료는 해당 모듈/검증 산출물의 인수이며 모든 제품 연결·247 ID 동등성·출시 완료가 아니다.

| ID | 완료 PR·인수 정본 |
|---|---|
| AR-01~04 | #279; AR-ARCHITECTURE/AR-FEATURE-OWNERSHIP |
| 제품 경로·CI | #281 단일 squad/ ESM, #283 경량 CI |
| AR-I-T01 | #280 Node 기준선·고정 oracle·247 증거판 |
| AR-I-K01 | #282, #285 요구사항 보완; [K01 인수](work/base-remaster/br-c-functional-analysis/AR-K01-HANDOFF.md) |
| AR-I-C01 | #284, #285 조건 타입 보완; [C01 인수](work/base-remaster/br-c-functional-analysis/AR-C01-HANDOFF.md), [기반 요구 추적](work/base-remaster/br-c-functional-analysis/AR-FOUNDATION-REQUIREMENTS.md) |
| AR-I-M04 | #286; [M04 인수](work/base-remaster/br-c-functional-analysis/AR-M04-HANDOFF.md) |
| AR-I-B01 | #287; [B01 인수](work/base-remaster/br-c-functional-analysis/AR-B01-HANDOFF.md), 실행 구조 CD 대체 완료; 기존 계약/기능 ID 증거 보존 |
| AR-I-P01 | #288; [P01 인수](work/base-remaster/br-c-functional-analysis/AR-P01-HANDOFF.md), A01 구버전 탭 쓰기 차단 필수 |
| AR-I-M02 | #289, 머지 head `730ed885dc72755287b4af851e87dfb3c33385f0`; [M02 인수](work/base-remaster/br-c-functional-analysis/AR-M02-HANDOFF.md), 제품 연결·실제 소비·정산 별도 |
| AR-I-B02~05 | #290/#294 머지 완료. 검증된 계약/코드/증거는 CD 인수; 전투 판정 실행 경로는 CD-E03~08로 대체 완료 |
| CD01 | #296 기본 설계 머지. #295 AS-IS open 고정 head `e19dd0fe07553035610945bfa664dd2a9b4237c8` 인수; 별도 머지 여부 미결 |
| CD-E01/E02 | #297 머지 `274c30c770deaa1651fb12dda15a6ccd7c863df0`; L2 rules/state 5, schema 4. 최종 head 개발자 unit 52/52, AR 140/140, CI 성공. 직전 head 독립 HOLD의 V5-01 수정은 E03 착수 시 집중 재현; 최종 독립 PASS로 오인 금지. [인수](work/combat-design/CD-E01-HANDOFF.md) |
| CD-E03 | #308 머지 `d6a9e7b`(설계 v4.3 동결); [E03-C 인수](work/combat-design/CD-E03-C-HANDOFF.md) |
| CD-E04 | #312 머지 `58b8567`; [E04 인수](work/combat-design/CD-E04-HANDOFF.md) |
| CD-E05-A | #315 머지 `10b2d7c`; [E05-A 인수](work/combat-design/CD-E05-A-HANDOFF.md) |
| CD-E05-B/C | #324 머지 `95b42f3`; [E05-B/C 인수](work/combat-design/CD-E05-BC-HANDOFF.md) |
| CD-E06 | #337 머지 `d6d61de`; 237+12 등록/이관; [T 결과](work/combat-design/CD-E06-T-RESULT.md) |
| CD-E07 | #340 머지 `9f4d6aff`; 제품 단일 실행 경로 전환; [결과](work/combat-design/CD-E07-RESULT.md) |
| CD-E08 | #343 머지 `2b172c1`; GO, P0/P1/P2 0, 451/451 기존 증거, v2.102.1, BR rules 10/L2 rules 11; [종료 결과](work/combat-design/CD-E08-RESULT.md), [AR 인수](work/combat-design/CD-AR-HANDOFF.md). B01~05 대체 완료. |

### 0.2 후속 패키지별 인수 메모 및 프롬프트 전달 계약

**착수 게이트:** CD-E01~08 종료·머지 및 AR 재개 사용자 지시 확인. [AR 재개 작업판](work/base-remaster/br-c-functional-analysis/AR-RESUME-WORKBOARD.md)의 실제 구현 범위, S1~S10 묶음과 의존성, 담당별 이관·첫 프롬프트를 따른다. S1 #348, S2 #351, S3 #353, S4 #355 머지 완료. S5 N01~03 #357 후보/독립검증 HOLD, S6 P02 #356 병렬 진행. 고급 모델 투입 안내는 S7 착수 전/머지 전 검증 및 S9 종료 직전, [작업판 §4.2](work/base-remaster/br-c-functional-analysis/AR-RESUME-WORKBOARD.md#42-고급-모델-투입-알림-게이트-사용자-요청). 나머지는 선행 owner 계약 및 해당 착수 지시 이후 실행. 기존 K01/C01/M02/M04/P01을 재사용하며 제품 연결 여부와 모듈 완료를 분리한다. CD 전체 재검증·구 전투 실행 코드 복원 금지. 미결 후보·수치는 후속 owner/CD-BAL로 이관한다.

| 인수 담당 | 기존 PR/자료 및 확인할 범위 |
|---|---|
| CD-E03~08 / B01~05 대체 (완료·역사 참조) | [#261](https://github.com/Ssuuks/Webpages/pull/261) 공통 전투·Runner 및 수정된 돌진 경고/회피 가능성 시험, [#268](https://github.com/Ssuuks/Webpages/pull/268) 보스 계약, #272 설계 해석, [#271](https://github.com/Ssuuks/Webpages/pull/271) 스킬 효과 테스트; 현행 AR 계약과 oracle에 부합하는 증거만 참고. 머지된 #290/#294의 계약 및 증거 재사용; 현재 제품의 판정 실행은 신규 런타임으로 대체 |
| G01 | #261의 Runner 구성/시험 중 관련 부분, #280 기준선, B01~05와 #289 출격 입력 인수 |
| G02 | #262 무한모드 loss/aborted 사용자 결정 및 기존 보상 증거, 실제 판내 ledger는 G02, 영구 정산은 M01/A01 |
| G03 | [#130](https://github.com/Ssuuks/Webpages/pull/130), [#145](https://github.com/Ssuuks/Webpages/pull/145), [#146](https://github.com/Ssuuks/Webpages/pull/146) D8/시설/파손/복구 검증; #289 loadout 실제 소비. 구 테스트 증거와 고정 oracle 비교 |
| M01/M03 | [#262](https://github.com/Ssuuks/Webpages/pull/262) 정산·종료 시점 사용자 결정/시험, #255 grants 및 #286 Wallet; M03은 G03 ledger·#145/#146의 영구 수리/방어 관련 증거 |
| N01 | [#265](https://github.com/Ssuuks/Webpages/pull/265) 장면 세션: 거절 시 입력 상태 불변, stale omit/큐 진행, choice/continuation·재열람 계약 관련 리뷰. #263 reconcile과 역할 분리 |
| N02/N03 | #173/#174 관련 UX 증거 및 기존 서사/인연 정본만 참고; M02 획득/정산 이벤트 인수, 신규 콘텐츠 확장 금지 |
| A01 | [#263](https://github.com/Ssuuks/Webpages/pull/263) reconcile 순서·멱등·active 보호·오류 구분, #262 정산 시험. #288 P2 구버전 탭의 신버전 정상 저장 초기화 방지(rulesVersion/catalog 변경 포함), 오래된 앱 쓰기 차단/새로고침 유도는 통합 전 필수. #289 stale 계획·cmdId 결과 재전달/저장 CAS·정산 조립, 물리 기기 저장 공간 고갈/OS 종료는 해당 검증 게이트 유지 |
| U01/U02 | [#173](https://github.com/Ssuuks/Webpages/pull/173) 획득/정착 카드, [#174](https://github.com/Ssuuks/Webpages/pull/174) 생활 행동/동선, #160 마을 에셋, #129/#139/#146 모바일 UX 증거; 제품 command/query·projection 우선 |
| 아트 총괄 | #254/#258 제작 계획·기존 에셋 인수 및 신규 보스 리마스터 정합, #160 비제품 원형의 유효 파일·manifest만 선별 인수. 후보/채택/납품/적용 구분 |
| AR-EQ/BR11 | #128/#129/#130/#139/#145/#146의 정확한 SHA·검증 증거 보존 및 현행 영향 범위 선별 재사용. 이전 합격을 신규 통합 PASS로 대체 금지 |
| ST-03R/ST-04/06 | #274 참고용 계획, #275/#276/#278 분석·예비 매핑, #165/#171 비활성 백로그. 사용자 승인 전 활성화 금지 |

위 표의 구 PR은 **선택적 재사용 자료**이며 이전 브랜치 전체를 머지하거나 충돌 해결·잔여 P1 수정에 별도 착수하지 않는다. 필요한 코드/계약/시험을 현행 `squad/` 작업에 맞춰 인수하고, 불일치는 현행 AR 정본과 고정 oracle로 판단한다. #276은 동결, #274는 참고 유지, 테스트 전용 PR은 머지 금지; PR 종료/폐기는 별도 사용자 결정. 과거 지적을 현재 결함으로 자동 승격하지 않는다.

총괄이 후속 프롬프트를 작성할 때에는 해당 행의 **참고 PR 및 정확한 인수 범위, 미결/정상 이관, 선행 계약, 고정 oracle, 필수 검증**을 반드시 포함한다. 담당자는 실제 인수/미인수 및 이유·남은 owner/게이트를 PR 또는 소유 인수 문서에 기록한다. 관련 없는 과거 PR 전문·서사 원고·전체 CI 반복은 금지한다.

#275 기능맵 247개 및 #278 예비 매핑을 인수하고 완료된 CD 신규 전투 계약 기준 AR 후속 리팩토링 → 247 ID 동등성/승인 변경 검증 → TO-BE 재매핑 → 잉여 활용 → 부족 기능 → 서사·아트 통합 순서로 진행한다. 기존 저장 마이그레이션/하위호환 불필요. #276 머지 금지. 제품 경로·언어·빌드 확정, 실제 구현 착수 별도 승인. C2 상세·아트 공급은 독립 병행한다.

**운영 규칙**

- `제안` → 사용자 승인 시 `대기`(해당 범위 착수 가능) → `진행` → 필수 검증·인수·머지 후 `완료`. `보류`는 실행 금지. 명시적 착수 승인 및 선행 기술 계약이 있는 후속 PR은 병렬 진행 가능하되 필수 검증/머지 게이트는 유지한다.
- 한 역할/세션의 작업 중복은 열린 PR로 방지한다. 각 PR은 자기 작업 줄만 갱신하고 다음 일을 `제안`으로 추가한다. 총괄은 주기적으로 완료 줄을 아카이브로 옮긴다. 아카이브의 완료 ID는 유효한 선행 완료 기록으로 인정하며 재실행하지 않는다.
- 구현 완료·검증 PASS·머지·출시를 구분. 필수 검증 미실행은 HOLD, 무관한 전체 시험 이연은 DEFERRED. P0/P1 해결, P2 이연, 30→80. 세부 작업/진척이 정본 작업판에 있으면 링크만 유지한다.

**비활성 백로그:** 기존 BR0/BR5~7/BR-S1/BR-C와 X-E7/X-E8, 10-E5 및 기타 구 출시판 미완료/보류/제안은 [직전 계획 아카이브](PLAN-ARCHIVE-20261211.md#0-작업판)에 보존. 열린 #173/#174 및 squad-next PR은 개발 자산으로 AR-I에서 필요한 범위에 한해 검토하고 자동 착수/폐기하지 않는다. DLC는 [DLC-ROADMAP](work/base-remaster/DLC-ROADMAP.md). 기존 제품 긴급 P0/P1은 별도 승인 범위로 처리. 이월은 삭제 또는 완료 판정이 아니다.

### 0.3 언젠가 할 일 — 비활성 백로그 (별도 착수 승인 필요)

- [ ] **VD-CAMPFIRE-DOT — 모닥불을 동료 도트 공간으로 전환** (2026-12-24 사용자 요청, 백로그): 기본 모닥불 화면을 기존 전신 일러스트·선택 카드 중심에서 모닥불 공간 안의 합류한 영웅별 도트 캐릭터가 보이는 화면으로 전환한다. 각 영웅 도트를 누르면 해당 동료의 기존 대화·인연·성장 상세를 볼 수 있게 연결한다. 미합류자는 노출하지 않고, 기존 HD3 승인 도트/정본·알림 경로·인연/성장 규칙을 재사용한다. 새로운 걷기/상호작용이나 새 원화가 필수인 것으로 가정하지 않는다. 320/360/390px에서 여러 영웅 구분·터치·복귀 동선 확인, 먼저 화면 시안 검토. 담당: 마을 UX/아트. [마을 작업 순서](work/village-design/VD-WORK-ORDER.md) · [UX 표준](work/product-design/UX-DESIGN-STANDARD.md).

- [ ] **BT-GATE-FEEL — 게이트 역전·판내 성장 체감 회복** (2026-12-24 사용자 지적, 백로그): 최근 실제 플레이에서 마이너스 게이트 역전과 숫자 상승·성장 체감이 너무 줄었다. 현행 C01·C02·무한에서 총격 가능한 게이트 비중, 시작값/상한/증가량, 실제 사격 적중·통과 전 역전 빈도, 증원/성장 곡선을 확인하고 과거와 비교한다. 표시 누락과 판정·배치 원인을 분리한 뒤 맵별 보정 또는 사격 게이트 성장 규칙을 후보로 제시한다. 무조건 병력 보정·보스 약화는 하지 않고 별·완주·보스 진입 병력과 정상/정지 회피 시험으로 영향 검증. 담당: 전투 설계/엔진. [CD-BAL 설계](work/combat-design/CD-BAL-DESIGN.md).

- [ ] **BT-GUN-ROLES — 기본 기관단총의 차별성과 경쟁력** (2026-12-24 사용자 지적, 백로그): 산탄총 범위 공격·소총 장거리/관통 인식에 비해 기본 기관단총의 장점이 약하다. 현행 카탈로그의 사거리·공격주기·탄의 실제 관통 여부 및 탄종과의 조합을 확인하여 구분한다(소총 기본 관통은 사용자 질문이며 확정 설정 아님). 기관단총은 높은 연사·게이트/단일 표적 대응을 활용한 후보부터 비교한다. 동일 병력 및 성장 조건, 물량/정예/보급 유형, 3종 총과 탄종별 결과·보스전·초반 무해금 편성을 비교하여 역할별 장단점을 만든다. 다른 총의 고유 장점 및 초반 난이도를 무조건 낮추지 않는다. 구체 수치는 별도 승인 후 적용. 담당: 전투 설계/엔진. [CD-BAL 설계](work/combat-design/CD-BAL-DESIGN.md).

- **QA-LEGACY-C01 — 보스·첫 정착 독립 검증** (선별 보존): [#462](https://github.com/Ssuuks/Webpages/pull/462) [18종 승인 목록](https://github.com/Ssuuks/Webpages/blob/534ac524519cd2b17b41e767e217f595baf90063/squad/art-concepts/remaster/batches/BT-S-BOSS-18/manifest.json) 및 [L15 첫 정착 시험](https://github.com/Ssuuks/Webpages/blob/534ac524519cd2b17b41e767e217f595baf90063/squad/tests/ar-bt-sprite/product-village.py), [#509](https://github.com/Ssuuks/Webpages/pull/509) [동일 검증의 당시 통합본](https://github.com/Ssuuks/Webpages/blob/ded55ee43717f2f7578a0a94d72d1374b3b52425/squad/tests/ar-bt-sprite/product-village.py), [#460](https://github.com/Ssuuks/Webpages/pull/460) [P01 연속 플레이 시험](https://github.com/Ssuuks/Webpages/blob/aadb80cbfb8e395d943e74673693965dad83ca3d/squad/tests/bt-play/browser.py). 현행 main은 보스 단위·렌더 시험을 갖지만 이 두 제품 전체 경로 스크립트는 같은 경로에 없다. 테스트만 현행 출격·저장 API로 선별 이관하는 후보이며 옛 보스 에셋·엔진·실패 기대값은 이관하지 않는다. 기초 진행과 자동화 검증은 별도.

- **UX-VD-ARCHIVE — 구 마을 UI 시안·검수 자산** (이연): [#447](https://github.com/Ssuuks/Webpages/pull/447) [원본 UI 기준](https://github.com/Ssuuks/Webpages/blob/aca5fe76bcd59fa22bcc20d309e85d85bd6e118d/squad/work/product-design/UX-DESIGN-STANDARD.md)·[모바일 비교 코드](https://github.com/Ssuuks/Webpages/blob/aca5fe76bcd59fa22bcc20d309e85d85bd6e118d/squad/tests/ar-vd06/mobile.py) 및 [실패 캡처/CI](https://github.com/Ssuuks/Webpages/actions/runs/49690961299)는 현행 UI-STD(#510)와 터치·시설 안내·성장 흐름 비교 자료로 보존. [#423](https://github.com/Ssuuks/Webpages/pull/423) [원본 아트 manifest](https://github.com/Ssuuks/Webpages/blob/0a43fc27e11d401f46121c406df32dccde6ebd40/squad/art-concepts/remaster/batches/UX-R-ART-03/manifest.json)·[모바일 CI](https://github.com/Ssuuks/Webpages/actions/runs/49515369730)·[캡처](https://github.com/Ssuuks/Webpages/tree/1726794997b3886ee5faead9065a1d45e4b12dcf)는 현행에 없는 어셋만 필요시 선별. [#411](https://github.com/Ssuuks/Webpages/pull/411) [제품 전환 계획](https://github.com/Ssuuks/Webpages/blob/b87423920d6668f70177bf375241e6b3cb6835af/squad/work/village-design/VD05-PRODUCT.md)·[정착 단계 시험](https://github.com/Ssuuks/Webpages/blob/b87423920d6668f70177bf375241e6b3cb6835af/squad/tests/ar-vd05/unit.mjs)·[CI](https://github.com/Ssuuks/Webpages/actions/runs/49436508819)는 새로고침·터치 회귀 참고. 현행 첫 정착 게이트와 고정 1화면을 유지하고 V2–V4 확장 및 옛 저장 로직은 재개하지 않는다.

- **BR5–7-ARCHIVE — 획득·정착 및 생활 동선** (이연, 관계: #173 → #174): [#173](https://github.com/Ssuuks/Webpages/pull/173) [획득·정착 연결 코드](https://github.com/Ssuuks/Webpages/blob/8de93525fd1fcede1451e2b943ab9659e36226d2/squad/assets/main.js)와 [#174](https://github.com/Ssuuks/Webpages/pull/174) [생활 행동·동선 코드](https://github.com/Ssuuks/Webpages/blob/b2fe2fe69474b57ab07c3cd639224e04c57952ce/squad/assets/townworld.js)의 원본과 검증 기록을 보존한다. #176 콘텐츠 우선·현행 AR 상태 경계를 유지. 남은 후보는 획득 미확인 재진입/알림 정확한 화면 연결, 3인×2티어 60초 실동선·화면 이탈 검증이다. 제품 기능 채택·신규 이벤트·확장 승인이 아니며 오늘은 구현하지 않는다.

- **BT-LEGACY-DELTA — 최신 전투 비교 후보** (고정 원본 보존, 통째 머지 금지): [#508](https://github.com/Ssuuks/Webpages/pull/508) [진입 로딩 코드](https://github.com/Ssuuks/Webpages/blob/73e46f081718baf9b10db00b7db6b4ce4708bc85/squad/assets/main.js)의 고유 검수 항목은 **새 저장의 첫 정착에서 배경을 아직 못 받은 경우**로 좁힌다. [현행 main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4)은 이미 정착한 저장으로 시작하면 마을 그림을 예열하지만, 최초 정착 진입에는 같은 기다림 조건이 없다. 기존 `warmImage/warmImages`로 첫 마을 배경만 미리 준비하는 짧은 후보를 느린 네트워크·빈 캐시에서 비교한다(흰 화면/대체 그림과 입력까지 걸린 시간). 네트워크 실패 시 진행은 열어 두고, 일반 출격·방어·복귀를 모두 6초 막거나 옛 로더를 통째로 들여오지 않는다. 정적 비교이며 실제 느린 네트워크 재현·착수/머지 승인은 아님. [#506](https://github.com/Ssuuks/Webpages/pull/506) [전후열 실제 좌표](https://github.com/Ssuuks/Webpages/blob/6f8a00d7c713bbfea22d3ede69c973b4eb50dcc1/squad/assets/battle/geometry.js)와 [#525](https://github.com/Ssuuks/Webpages/pull/525) [화면 겹침 완화](https://github.com/Ssuuks/Webpages/blob/d14a8d58f7ecc20ce986300be75dda8b01b4eab6/squad/assets/render.js)는 이미 현행에 전후열 함수가 있으므로 새 도트와 동일 틱 50·200명에서 표시 차이만 먼저 비교. [#560](https://github.com/Ssuuks/Webpages/pull/560) [구 화력 보정/시험](https://github.com/Ssuuks/Webpages/blob/06286b6cb4b75d86d87feb531cc872e7e9b6ddaa/squad/tests/ar-cd-e06-ab/allied-balance.mjs)은 CG V3와 별도로, 투자량 대비 역할·사거리·갑작스런 진행 차단의 검수 관점만 인수하고 구 곡선 수치는 적용하지 않는다.
- **BT-HERO-ARCHIVE — 구 영웅 기본 공격·대열 통합** (대체됨): [#506 마지막 후보](https://github.com/Ssuuks/Webpages/tree/6f8a00d7c713bbfea22d3ede69c973b4eb50dcc1)에서 제안한 기본 공격·전후열 실제 원점은 [#533의 최신 제품 이관](https://github.com/Ssuuks/Webpages/pull/533)으로 들어갔다. 구 브랜치 전체를 다시 붙이지 않는다. 보병 간격 후보 #525는 독립 UX 검수로 남긴다.
- **BT-MUNGCHI-TRACER-ARCHIVE — 뭉치 권총탄 추가 연장 옵션** (별도 적용 보류): [#594 원본·320/390 비교](https://github.com/Ssuuks/Webpages/pull/594) · [코드 원본](https://github.com/Ssuuks/Webpages/blob/9bc015a61f623e8687656cf35e41f5dad864a24d/squad/assets/render.js). 꼬리 6→9 논리 픽셀 실험은 머지하지 않았다. 실제 탄을 가리던 병력 숫자판을 [#602](https://github.com/Ssuuks/Webpages/pull/602)에서 옆으로 옮겼다. 재현되는 가림이 있다면 먼저 실제 화면을 비교하고, 숫자판과 별개인 탄 길이 연장은 필요할 때만 재검토한다.
- **BT-BOSS-509-ARCHIVE — 18종 구형 통합 중복안** (대체): [#509 마지막 후보](https://github.com/Ssuuks/Webpages/tree/ded55ee43717f2f7578a0a94d72d1374b3b52425)의 22개 경로는 #462의 부분집합. 겹치는 첫 정착 실경로 시험은 [#604](https://github.com/Ssuuks/Webpages/pull/604)로 이관했다. 제품에 들어가지 않은 HD2·BG3 호환 분기, Test Lab `bossArt=1`과 구 projection 차이는 원본에만 보존하고 이전 코드를 통합하지 않는다. [#462 원안](https://github.com/Ssuuks/Webpages/pull/462)은 18종 연결 추적용으로 남기며 실제 본편 연결을 전량 검증했다는 뜻이 아니다.

- [ ] **AP-VN-DIRECTION — 캐릭터 전신 이미지 좌·우 방향 버전 추가** (2026-12-16 사용자 요청, 보류): 기존 승인 VN 캐릭터 이미지별 반대 방향 버전을 1개씩 추가하여 좌·우 배치에 대응한다. 원본과 캐릭터 고유 비대칭 요소를 보존하며, 구체 제작 범위·감정별 적용 여부·제품 연결은 착수 시 확정한다. 담당: 아트/VN. 현재 VN 및 BG3 작업의 완료 조건에 포함하지 않으며 별도 사용자 승인 전 제작하지 않는다.

- [ ] **BT-AI-FUTURE — 전투 AI·근접 교전 개선 아이디어** (2026-12-17 사용자 결정, 보류): 횡추적·이동속도 조정(#490)의 후속 후보인 가감속·선회·간격 유지·유형별 전술 이동과 일반 적 지속 근접전을 [BT 작업판 §5](work/product-design/BT-COMBAT-PRODUCT-PLAN.md#5-bt-ai-future--전투-개선-아이디어-백로그)에 보존한다. #489의 기존 확대 일정은 폐기하고 별도 착수 승인 전 구현하지 않는다. 현재 P01 제품 완성, BG3 및 #490 검증의 선행/종료 조건이 아니다. 담당: 전투 설계/엔진/테스트.

- [ ] **X-E7/X-E8 — 쪽지 능력 후속·딸깍 연구자 방향** (기존 비활성): [#165](https://github.com/Ssuuks/Webpages/pull/165)의 일반/원정 함정 해체·고정 방어 시설 활용 강화, [#171](https://github.com/Ssuuks/Webpages/pull/171)의 딸깍 공학 캐릭터성 보강 대 별도 과학자 비교를 [기존 계획 아카이브](PLAN-ARCHIVE-20261211.md#0-작업판)와 원본 PR에 보존한다. 기존 설정·수치·출시 범위 변경 없음. 담당: 서사/전투 설계.

- [ ] **BG3-09 HUD 비교 이력** (보관): Test Lab 배치 초안 [#487](https://github.com/Ssuuks/Webpages/pull/487)은 본편 HUD가 머지된 [#492](https://github.com/Ssuuks/Webpages/pull/492)로 대체. 하단 정보와 가독성 비교가 필요할 때만 [#487](https://github.com/Ssuuks/Webpages/pull/487)을 참고하며 옛 파일럿을 제품에 재적용하지 않는다. 담당: 전투 UX.

- [ ] **QA-LEGACY-REUSE — 과거 독립 시험 원본** (재사용 후보): [#139](https://github.com/Ssuuks/Webpages/pull/139)의 [모바일 마을 배경·입력 차단·출격 시험](https://github.com/Ssuuks/Webpages/blob/a5ec9aa9f6fdffde13c169e4c1701fe179fe7552/squad/tests/town-flow.mjs)은 제품 [#138](https://github.com/Ssuuks/Webpages/pull/138) 머지와 별개. [#373](https://github.com/Ssuuks/Webpages/pull/373)의 [S9 잔여 25 ID 시험](https://github.com/Ssuuks/Webpages/blob/04e2d893fba50f059e0589f20335188fce8a4d14/squad/tests/ar-s9-residual/unit.mjs) 및 [모바일 증거 스크립트](https://github.com/Ssuuks/Webpages/blob/04e2d893fba50f059e0589f20335188fce8a4d14/squad/tests/ar-s9-residual/mobile.py)는 제품 [#366](https://github.com/Ssuuks/Webpages/pull/366) 머지와 별개다. 반쪽 톱날 F04-25와 실제 화면 범위 등은 현행 계약으로 필요시 검증한다. 이관·통과를 뜻하지 않음. 담당: QA/엔진.

- **CD01/CD-E03 분석 참고** (보관): [#295](https://github.com/Ssuuks/Webpages/pull/295)의 [AS-IS 70항목 목록](https://github.com/Ssuuks/Webpages/blob/e19dd0fe07553035610945bfa664dd2a9b4237c8/squad/work/combat-design/ASIS-COMBAT-INVENTORY.md)·[전투 규칙 분석](https://github.com/Ssuuks/Webpages/blob/e19dd0fe07553035610945bfa664dd2a9b4237c8/squad/work/combat-design/ASIS-COMBAT.md), [#302](https://github.com/Ssuuks/Webpages/pull/302)의 [E03 인수 색인](https://github.com/Ssuuks/Webpages/blob/e1808e37aee521498abcf3c546594cb3d9ccf6bb/squad/work/combat-design/CD-E03-INPUT.md)을 보존한다. 과거 분석 시점의 참고이며 최신 구현 기준이나 실행 검증으로 간주하지 않는다. 담당: 전투 설계.

- **BR-C 재개발 설계·정산 초안** (비활성/참고): [#274](https://github.com/Ssuuks/Webpages/pull/274)의 [엔진·서사 요구 연결표](https://github.com/Ssuuks/Webpages/blob/9dfeb6030bb1eb3f350f4553bb713c4b9134a193/squad/work/base-remaster/BR-C-ENGINE-PRESERVATION.md)와 [#262](https://github.com/Ssuuks/Webpages/pull/262)의 [정산 코드](https://github.com/Ssuuks/Webpages/blob/0b967e59d137f2aa24bc44d83307ebc95befc867/squad-next/src/domain/settlement.ts)·[시험](https://github.com/Ssuuks/Webpages/blob/0b967e59d137f2aa24bc44d83307ebc95befc867/squad-next/tests/settlement.test.mjs)을 고정 참조로 보존한다. `squad-next/`는 동결된 선택적 재사용 자산, 활성 제품은 `main/squad/`. 정산 적용이나 설계 채택을 의미하지 않으며 필요시 현행 제품 계약에 맞게 별도 검토한다.

## 1. 지키는 것

| 약속 | 어떻게 지키나 |
|---|---|
| 판 규칙 | `core.js`의 `SIM = 11` · `VERSION = 'squad-v1'`은 그대로. 새 규칙은 새 id · 새 `mode` · 선택 필드로만 넣는다. 필드가 없으면 지금 `stateHash` 그대로 |
| 해시 시험 | `tests/endgame.mjs`의 1회차 L1~60 `stateHash` 고정값 시험이 늘 통과한다. 새 선택 필드마다 '필드가 없으면 해시가 같다' 시험을 더한다 |
| 저장 | 키 `squad.v1`, 필드 추가만. `store.js` `defaults()` · `normalize()`가 새 필드를 채운다. 옛 `heroes` · `pets`는 지우지 않는다. 백업 코드(`SQD1.`)는 통째로 실으니 따로 손대지 않는다 |
| 가진 것 | 별 · 산 강화 · 레벨 · 성 · 공명 · 주민 · 수비대는 줄지 않는다. 옮기기 시험으로 확인한다 |
| 글 | 한국어는 DOM에서만. 판 안(캔버스)에는 글이 없다. 대사는 `assets/story.js` 한 곳에 |
| 빌드 없음 | ES 모듈 그대로, GitHub Pages에서 돈다. `main.js`(4천 줄 남짓)에 몰지 않고 새 모듈로 나눈다 |
| 버전 | PR마다 머지 직전에 `assets/patch.js`의 `PATCH.ver` · `sw.js`의 `VERSION` · `RULES.md` 머리를 함께 올린다(`AGENTS.md` 4절 — 기능은 가운데 자리, 고침은 끝자리. `tests/run.mjs`가 본다). 패치 노트는 이번 판에 바뀐 것만 |

위 표는 기존 `squad/`의 AS-IS 검증 계약이다. 운영 배포판은 없으며 구 저장 호환은 요구하지 않는다. 신규 저장 및 구조 계약은 AR 상세 설계가 우선한다. 기존 기능·규칙·해시의 검증 기준은 유지한다. CD에서 승인한 구조/판정 변경은 고정 oracle을 보존하고 승인 차이 대장과 신규 rulesVersion/기대값으로 별도 검증한다. 기존 해시를 맞추기 위해 레거시 엔진을 유지하지 않는다.

## 2. 지금 코드 지도

현재 코드 사실은 고정 기준 AS-IS 분석에서 관리한다. [#276 분석용 코드 지도](https://github.com/Ssuuks/Webpages/blob/28f242b5306650b6f7ebbf2010989cf5365165b8/squad/work/base-remaster/br-c-functional-analysis/ASIS-CODE-MAP.md) 및 [#275 기능맵](https://github.com/Ssuuks/Webpages/pull/275) 참조. [ENGINE.md](ENGINE.md)와 [이전 코드 지도](PLAN-ARCHIVE-20261211.md#2-지금-코드-지도)는 비교 참고이며 현재 코드와 충돌 시 고정 SHA의 코드 근거 우선. 분석용 #276 SHA를 제품 소스 또는 출시 근거로 사용하지 않는다. 구조 확정 후 모듈 지도는 승인된 상세 설계/실제 코드로 갱신한다.

## 3. 진척과 남은 일

- 구조 분석/설계: 0절 ST-01~06 및 각 연결 PR이 정본.
- 서사: [BR4-NARRATIVE-INDEX](work/base-remaster/BR4-NARRATIVE-INDEX.md), [SCENARIO](lore/SCENARIO.md), [성장 정책](work/base-remaster/BR4-CONTENT-PROGRESSION.md). 캐릭터·장면의 단일 원본 및 인연 계약 유지.
- 아트: [ART-PIPELINE](work/base-remaster/ART-PIPELINE.md), [ART-DELIVERY.json](art-concepts/ART-DELIVERY.json), [아트 작업판](art-concepts/br-character/ART-DIRECTOR-BOARD.md). 후보/채택/납품/제품 적용을 구분.
- 이전 단계의 진행·사용자 결정·측정·시각 리마스터 기록은 [직전 계획 아카이브 §3](PLAN-ARCHIVE-20261211.md#3-진척과-남은-일) 및 [기존 1차 아카이브](PLAN-ARCHIVE.md)에 보존. 옛 문서의 PLAN §3.1~3.5 참조는 직전 계획의 해당 절로 연결한다.

## 4. 측정 — 도구와 판정

[AGENTS.md 6절](../AGENTS.md#6-시험) 변경 범위 검증과 독립 리뷰를 따른다. **AR-I 기간 CI 경량화(사용자 승인):** 제품 코드 PR은 `squad-ar-light` 1 job을 기본으로 하며 구 제품 전체 자동 CI 및 동결 설계/개발 경로 자동 검증은 중단한다. 패키지별 빠른 단위/계약 시험과 필요한 고정 oracle 차등 검증은 실제 실행 증거를 제출한다. 무관한 전수/장시간/브라우저 검증은 DEFERRED, AR-EQ에서 247 ID 및 전체 관련 통합 검증을 수행하고 BR11에서 출시 전 전체 검증을 수행한다. 테스트 파일과 기대값을 삭제하지 않으며 기존 워크플로는 수동 실행 자산으로 보존한다. 과거 자동 CI 의무보다 이 정책이 우선한다. 기존 해시·저장·정산·경제·전투 규칙의 기준/시험을 삭제하거나 합격을 위해 기능을 비우지 않는다. 구체적 과거 수치·표본·도구·판정은 [이전 측정 계약 §4](PLAN-ARCHIVE-20261211.md#4-측정--도구와-판정) 및 해당 작업의 소유 문서 참조. 현재 단계에서는 #276 동등성 증거와 #275 핵심 기능 코드 근거를 사용하고 전수 측정 반복은 요구하지 않는다. 실제 구현은 해당 영향 범위의 필수 검증 후 인수한다.

## 5. 위험과 대처

기능 누락, 콘텐츠별 전용 코드, 무의미한 추상화, 참조/상태 중복, 저장·정산/해시 회귀, 승인되지 않은 아트/서사, 현재 작업 범위 밖 변경을 핵심 위험으로 관리한다. 영향/대안/검증을 PR에 남긴다. [과거 위험 및 대처 §5](PLAN-ARCHIVE-20261211.md#5-위험과-대처)는 기존 제품 유지보수 시 참고한다.

## 6. 세션 운영 — 사람은 전달 · 머지 · 결정만

### 6.1 한 세션의 흐름

1. 최신 main/기준 SHA, AGENTS.md, 0절, 열린 PR을 확인한다. 사용자 지정 ID/PR이 우선. 미지정이면 내 역할의 승인된 `대기`와 선행을 확인하고 첫 일 선택. 중복 착수 금지. 선행 PR 기반 병렬은 의존성 명시.
2. 해당 일의 소유 정본과 필요한 경로만 읽고 실행한다. 완료 자료/구 연구/이미지 원본을 반복 투입하지 않는다. 설계는 데이터 주도 아키텍처 필수. AS-IS는 사실 분석만.
3. 변경 영향 검증·PR·끝 보고. 자기 작업 줄 또는 전담 정본만 갱신. 완료된 기록은 총괄 정리 때 아카이브로 이동한다.

### 6.2 사람에게 묻는 것

기획/승인 규칙 변경, 수치의 중대한 변경, 저장/해시/기존 권리 위험, 제품 경로·범위, 역할 경계, 되돌리기 어려운 삭제/예외만 결정 요청. 질문·대안·권고·영향을 간결히 제시. 그 밖의 승인 범위는 자율 진행하고 미결은 HOLD로 기록. 사용자 승인 없이 예외를 확정하지 않는다.

### 6.3 끝 보고

작업 ID/PR·head, 완료 내용 및 검증 증거, 미검증/HOLD·결정사항, 사람이 할 일, 다음 실행 가능한 작업/담당/선행을 PR 본문과 채팅에 남긴다. 독립 검토는 별도 세션에 인계한다. 새 프롬프트는 실제 재개/다른 역할 전달 시에만 제공한다.

### 6.4 시작 프롬프트(모든 역할 공통)

```
저장소 루트 AGENTS.md와 squad/PLAN.md를 읽고 최신 main·열린 PR을 확인한다.
이번 일: {작업판 ID | PR #n 검토 | 승인된 작업판에서 선택}
해당 작업 정본 및 승인 범위만 인수하고 중복 착수하지 않는다.
PLAN §0.2의 담당별 참고 PR·인수 범위·이관 게이트를 프롬프트와 PR에 명기한다. 구 PR은 선택적으로 인수하고 전체 머지하지 않는다.
```

### 6.5 엔진 지침

AGENTS 파일 소유권·검증 규칙, 승인된 작업 계약을 따른다. 구조 설계 승인 자체는 제품 코드 변경 승인 아님. 승인된 AR-I 개별 작업만 착수한다. 기존 제품 유지보수는 §1의 SIM/해시/저장/버전 계약을 지키며 코드와 관련 시험/측정·최소 연결을 담당한다. UX에 command/query/표현 요청을 인계한다. [CHAT-FIRST](work/CHAT-FIRST.md). 과거 작업은 [이전 §6.5](PLAN-ARCHIVE-20261211.md#65-엔진-지침chatgpt-우선) 참고.

### 6.6 UX 지침

[UX-INTEGRATION](work/UX-INTEGRATION.md) 및 AGENTS에 따라 화면/입력/표현만 담당. 판정·저장 직접 변경 금지. 실제 모바일 화면(390×844) 및 관련 테스트, 콘솔/캐시/에셋 납품·대체를 검증. 후보와 적용 구분. 과거 작업은 [이전 §6.6](PLAN-ARCHIVE-20261211.md#66-ux-지침chatgpt-자체-완결-github-actions-실행-검증) 참고.

### 6.7 테스트 지침

AGENTS 6절 및 해당 검증 계약 기준. PR 정확 head의 독립 리뷰/필수 관련 시험·브라우저/CI 증거를 확인하고 PR 댓글에 남긴다. 남의 코드 브랜치나 고정 해시 기대값을 수정하지 않는다. 전체 통합은 최종 통합 head, 미실행을 PASS로 기록하지 않는다. [이전 §6.7](PLAN-ARCHIVE-20261211.md#67-테스트-지침별도-chatgpt-세션github-actions-우선) 참고.

---

**아카이브:** [PLAN-ARCHIVE-20261211.md](PLAN-ARCHIVE-20261211.md)는 기준 main `119467e74e241a9af175cdd9c31f68a92defe037`의 기존 PLAN 원문 그대로이며 완료 작업·출시·과거 의사결정·비활성 백로그·세션 지침을 보존한다. [PLAN-ARCHIVE.md](PLAN-ARCHIVE.md)는 이전 1차 기록. 역사 자료는 현행 작업을 자동 재활성화하지 않으며, 승인된 유효 계약 및 검증 근거를 찾을 때만 조회한다.


**2026-12-16 최신 마을 범위 결정:** 고정 마을 배경 그림 + 직접 누르는 기능 메뉴만 유지한다. 기존 해금 조건 충족 시 메뉴를 추가한다. 지도 이동/줌/건물 좌표/오브젝트 배치·회수/마을 외형 단계 전환은 제품 범위 외이며 기존 코드·아트는 백업 참조로만 관리한다. 기존 생활시설 자동 성장·수집 보상·경제·방어시설 기능은 보존한다.


**2026-12-16 최종 승인 — 마을 정보구조:** 마을 HOME의 최상위 기능군은 작전본부(지역·전투·기록·의뢰·원정), 훈련소(영웅·편성·강화·탄종·연구), 모닥불(인연·일상·특별 대화), 행정부(생활 시설·주민 명부·수비대·방어시설·호출·파견) 4개로 고정한다. 기존 해금 조건에 따라 내부 탭만 추가한다. 즉시 출격과 설정은 공통 접근이다. 기존 기능 화면 및 엔진 명령을 재사용하며 새 프레임워크·라우터·지도 엔진·저장 원장을 만들지 않는다. 모닥불의 인연 표시와 일상 대화는 기존 N01/N02 경로를 재사용한다. 최종 시각 디자인은 UX-P 후속.
