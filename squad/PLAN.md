# 숫자부대 돌격 — 구조 완성 작업판

**현재 최우선 목표: UX-E 기능 완성 → 실제 게임 제품 통합 → UX-P 최종 디자인.** 2026-12-16 사용자 결정: 시각 디자인보다 실제 기능 완성을 먼저 확보한다. [UX-E/UX-P 기능 우선 실행 계획](work/product-design/UX-FUNCTION-FIRST-PLAN.md)이 UX 작업 순서·합격 기준의 최신 정본이며 기존 UX-R의 디자인 선행 요구보다 우선한다. 기존 AR 및 도메인 소유권·잔여 작업은 유지한다.

**이전 구조 완성 기준 및 인수 기록:** 2026-12-13 #343 머지 및 사용자 AR 재개 지시. CD-E01~08 전투 시스템은 완료 기반으로 인수하고 B01~05 실행 구현은 대체 완료한다. 최종 밸런싱은 구조·실제 콘텐츠 통합 후 별도 단계. [AR 재개 작업판](work/base-remaster/br-c-functional-analysis/AR-RESUME-WORKBOARD.md). 2026-12-11 사용자 방향. 11인 캐릭터 원고와 C1 6지역 115판의 상세 서사는 1차 완료(#249). C2의 큰 방향은 확보했으나 상세 원고/해금·전체 분량은 미결이다. 지금은 서사를 계속 늘리기보다 승인된 서사와 아트로 필요한 게임 구조를 완성하는 데 집중한다.

기본 설계는 [데이터 주도형 모듈러 아키텍처](work/base-remaster/br-c-functional-analysis/TOBE-ARCHITECTURE.md)와 [AGENTS.md](../AGENTS.md)의 필수 원칙을 따른다. 엔진은 규칙/효과 실행, 콘텐츠는 ID/변수/조건/참조, 상태와 표현은 별도 책임. 기존 게임의 재미/검증된 규칙을 임의로 삭제하지 않는다.

**제품 경계 (확정):** 2026-12-11 사용자 결정: 운영 배포판 없음. `main`의 `squad/`가 유일한 활성 제품 개발 경로이며 기존 JavaScript ESM·무빌드 구조를 유지한다(JSDoc/checkJs 등 개발 전용 검증 허용). `squad-v2/` 신설 및 장기 통합 브랜치 불필요; 작업별 PR을 main에 순차 반영한다. #276(`852774c98665797137cc8087a9433403dfa4b3c1`)은 분석 전용 동결 정본으로 머지/개발 금지, #280의 제품 SHA `c8e037a9b3da520f09ee154a573154ffab7cd5df`는 독립 실행 oracle, `squad/archive/squad-next/`(옛 `squad-next/`)는 동결된 선택적 재사용 자산이다. 기존 기능·규칙·검증 기준은 보존하되 파일/함수/상태 구조는 재편하고 대체 완료 코드는 제거한다. 구 저장 마이그레이션·하위호환·병행 운영 불필요; 신규 저장/복구 계약은 유지한다. 구현 착수 및 최종 출시 승인은 별도.

**2026-12-14 제품 완성 3트랙:** 마을(VD)·비주얼노벨(VN)·전투(BT)를 독립 설계/제품 작업으로 분리하고 공통 AR/저장·경제·진행도 및 최종 통합 게이트는 유지한다. [3트랙 관리·소유권·착수 설계안](work/product-design/PRODUCT-TRACKS.md)을 트랙 공통 진입점으로 사용한다. 세부 상태는 각 소유 작업판에서 관리한다. #389의 개발 브랜치 승계와 #390 기술 규격 분리, AR-EQ/S9~S10 잔여는 총괄이 확인하며 설계 병렬화가 제품 구현/출시 승인을 대체하지 않는다.

## 0. 작업판

**2026-12-16 추가 사용자 결정 — 기능 프론트엔드 정본:** UX-E에서 현재 사용 중인 기능 목업/제품 프론트엔드를 앞으로 유지할 단일 제품 정본으로 채택한다. #451은 현재 기능 개선 후보이며 머지 후 main의 squad/가 유일한 실행·개발 경로다. UX-P는 이 정본의 표현 계층만 개선한다. 별도 최종 프론트엔드 재개발, 구 UI 병행 운영, 구 UI 호환·복원 의무는 없다. 과거 UI 구현·시안은 Git 백업/참조 자료로만 관리하며 승인된 기능·엔진·콘텐츠·아트 정본은 보존한다. 기능이 섞인 과거 PR은 필요한 승인 기능만 선별 이관하며 디자인 전체 머지를 선행 조건으로 삼지 않는다.

이 표는 전체 프로젝트의 **현재 할 일과 게이트만** 관리한다. 세부 진척/수치/원고/테스트는 해당 소유 정본에서 관리하고 여기에 복제하지 않는다. 모든 세션은 착수 전 최신 main의 AGENTS.md와 이 표를 확인하고 열린 PR/담당 중복을 확인한다. 명시된 사용자 지시가 있는 경우 해당 승인 범위가 우선한다.

| ID | 할 일 / 종료 산출물 | 역할 | 선행 | 상태 | PR·정본 |
|---|---|---|---|---|---|
| UX-E | 기능적 프론트엔드 완성 — E01 화면·계약 확인, E02 공통 기능, E03 목업, E04 실제 연동, E05 기능 검수 | 공통 U01/U03 및 VD/VN/BT·기존 owner | 기존 구현/엔진 계약 인수 | 최우선 착수 — E01부터; P01 수직 슬라이스 후 승인 C1/P0/P1 확대 | [기능 우선 계획](work/product-design/UX-FUNCTION-FIRST-PLAN.md) |
| UX-P | P01 공통 디자인, P02 최종 배치, P03 시각/통합 검수 | 기존 UX-R 및 화면 owner | UX-E05 | 후순위 — 기존 시안·어셋 보존. 2026-12-20 사용자 지시로 #613 SSD7의 화면 단위 제품 적용 착수: 첫 화면 #617 → 마을 홈 #618 → 훈련소·출격 정비·마을 기록·모닥불 #620 → 전투 결과·보상 선택·무한 정비 보고·일시정지·설정·세이브 관리·기록·패치 노트·밤 행렬 브리핑·막사·시설 복구·지역 선택·출격 카드·전투 대장 스킬 표시 #625(#627의 캠페인 브리핑·해금·엔딩·백업 연동). 전체 순서는 #617 본문; 2026-12-22 후반부 화면(훈련소·수비대·방어 시설·게시판 등) 공통 틀·안내 문구 정리, 2장 의뢰 실제 맵 정합(머지 대기); 2026-12-25 #707 상반신을 전투 결과·훈련소·무전탑·방어 화면에 적용하고 무전탑·방어 화면 구성 변경(v2.143.6); 모닥불 첫 이미지를 모션과 잇고 전신 표정 5종 적용, 받아 둔 모션을 업데이트 뒤에도 이어 쓰기(v2.143.7, 머지 대기) | [기능 우선 계획](work/product-design/UX-FUNCTION-FIRST-PLAN.md) · [디자인 표준](work/product-design/UX-DESIGN-STANDARD.md) |
| CD-BAL | 최종 수치·성장·난이도 밸런싱 | 설계/엔진 | AR 구조 및 실제 콘텐츠 통합, 별도 승인 | 진행 — 사용자 지시(2026-12-19) 전체 설계 v1. 1단계 적 추적 P0·P1(v2.115.0 머지), 2~4단계 교전 재측정·첫 보스 0.7·무한 적 공격력 성장(v2.116.0), 5단계 V3 제품 전환(새 1회차 P01 캠페인·새 무한, 기준 0.7·상한 1·게이트/장애물 환산·대왕 공격 등급·영웅 계수 모루·나비·짤랑 1.5·영차 2) 및 영웅·무기·탄종 프리셋 밸런스, `?v3=1` 시험 출격 Test Lab 메모리 프로필 격리(독립검증 P1) PR(v2.117.0, 머지). 6단계(사용자 결정 2026-12-20) P02 V3 적용(L16~35) + 캠페인 성장 기준(5처치·100m마다 +10%, 환산 기준 min(par,150)×0.7, 무한 그대로) + L15·L18 증원 게이트 앞당기기(v2.118.0). 검증은 실제 가능한 수준(대장 필수·강화 진행) 시뮬레이션 — 재현 도구 `combat-balance-matrix.mjs`·결과 `cd-bal-v2.118.0/`·요구사항 추적은 CD-BAL §3.7. 보스 대결(v2.123.0, 사용자 지시 2026-12-22): 지역 보스 6종 고유 싸움 + 기존 공격, 대왕 연속기, 무한 대왕 3막 — [구조·봇 결과](work/combat-design/boss-duel-2026-12-22/README.md), 재현 도구 `boss-duel-check.mjs`. V3 본편 전체(1장 115판·2장 90판) + 으뜸·딸깍 성장·지원 + 보스 체력 재조정(v2.127.0) — CD-BAL §3.8, PR #645 독립검증 대기. 총 선택을 캠페인으로 확대하고 총·탄종·짤랑 값을 두 모드 공통으로 보정(v2.129.0, 2026-12-22 사용자 결정, §3.9, PR 검토). 맵 유형 5종 생성기와 2장 모래 고개 5판(v2.129.0, §3.10, PR 검토). 동료 지원 강화(v2.130.0, §3.11, #661 머지). 정수 병력 효과의 % 전환과 지원<패시브 원칙(v2.133.0, §3.12, PR #674 검토). 영웅 특성 강화: 나비·영차·쪽지·짤랑(v2.134.0, §3.13, PR 검토). 으뜸 밀치기가 대량발생에서 이득이 없는 원인 확인. 설인·석탄 노동 거인·악단 지휘자 고유 행동(v2.130.2, #665). 다음: 다른 지역과 1장 L39·42·59·74·110설인·석탄 노동 거인·악단 지휘자 고유 행동(v2.130.2, #665). 1장 115판을 생성기 길로 재배치하고 5판마다·지역 대장 판은 #667 이야기에 맞춘 특수 유형이자 어려운 판으로 정리(v2.136.0, §3.14, 2026-12-23 사용자 지시, 브랜치 검토 대기, 위험물 비율 피해로 이슬을, 보급로로 짤랑을 살리고 적은 체력 대신 속도·추적·머릿수로 조절). L1~15는 정착 전이라 강화 0단계로 맞춤. 균사 좀비는 L70부터(사용자 승인), 도약 좀비의 1장 배치는 결정 대기. 1장 숫자 게이트를 빨강·파랑 모두 쏘면 오르게 하고 다 오른 칸은 총알 통과(v2.143.0, §3.15, 2026-12-25 사용자 결정, PR 검토). 다음: 2장 나머지 지역에 유형 적용 → 최종 밸런싱(별 기준·모루·짤랑). 남음: 무한 지역 보스 체력 곡선, L35 대왕·평범 V3 전용 패배 4건 판 단위 검토, 실기기 연속 플레이, 영웅별 전체 조합, 시너지, 강제 게이트 상한 | [CD-BAL 전체 설계](work/combat-design/CD-BAL-DESIGN.md) · [전환 전략 §2](work/combat-design/COMBAT-TRANSITION.md#2-확정-추진-방향-2026-12-12-사용자-후속-결정) |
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
| BR-A1/A2/A3 · BR8/9 | 재사용 우선 에셋 확보·채택·납품, 필수 결손 및 표시 규격 대응. 실제 제품 적용은 별도 | 아트 총괄/전담 | 승인 원고 및 AP 게이트 | 진행 | [ART-PIPELINE](work/base-remaster/ART-PIPELINE.md), [#254](https://github.com/Ssuuks/Webpages/pull/254), [#258](https://github.com/Ssuuks/Webpages/pull/258); 신규 보스 리마스터와 정합 · [모루 L5 모션 배경](work/base-remaster/wiki/art.md) |
| VD | 마을 제품 완성 — P01 최초 정착 우선, 이후 영역 확장·생활 | VD 총괄/UX/엔진, VN·BT 연계 | 공통 진행·정착 query, M/N/A01; 구버전 호환 제외 | P01 실행판·PR 인수 통합 및 격리 미리보기; VD04 #405 채택 → 제품 지도 검수 옵션 착수 | [P01 실행판](work/village-design/VD-FIRST-VILLAGE-SLICE.md) · [VD04 지도 제품 PILOT](work/village-design/VD04-PRODUCT-PILOT.md) · [기존 계획](work/village-design/VD-REMASTER-PLAN.md) |
| VN | 비주얼노벨 표현 리마스터 — 기존 N01~03/C01 인수, 대화·스프라이트·CG·서사 데이터 통합 | 설계 총괄/UX/서사/엔진/테스트 | #357/#363, U02-N, 승인 원고 및 ST-04/06·BR10 | #599 본편 9장면 이행. [#612](https://github.com/Ssuuks/Webpages/pull/612) 후속: 본편·선택 장면과 실제 발생 순서 재검수, [사건·인물 상태표](work/base-remaster/wiki/narrative-continuity.md) 연계 | [#452 제품 작업판](work/base-remaster/VN-I02-OMISSIONS.md) · [3트랙 §5](work/product-design/PRODUCT-TRACKS.md#5-vn--비주얼노벨-리마스터-소중) |
| VN-TALK | 대사를 앞말에 대한 반응으로 다시 쓰고, 해금이 얽힌 생활 이야기는 마을 귀환 장면으로 분리 | 서사/엔진/UX | 2026-12-23 사용자 지시 | L15~L35와 L50 행정부, 다섯 지역 대장의 첫 만남과 결전, 해금에 거는 장면 10개 PR 검토. 2026-12-25 사용자 지시로 재생 순서를 전투 → 이야기 → 메뉴로 변경하고, 밤 행렬을 막아야 다음 레벨로 나가게 변경(머지 대기). 후속: P03~P06(L95 귀환, L55 귀환, 작업장·기술 전수 장면) | [집필 기준](work/base-remaster/WRITING-GUIDE.md#대사-디렉팅--처음-보는-플레이어-기준) · [마을에서](lore/SCENARIO.md#마을에서--p01-정착-뒤부터-p02까지) |
| BT | 전투 제품 완성 — CD/AR 잔여 인수, 표현·UX·에셋·판 콘텐츠·성능 | 설계 총괄/UX/엔진/아트/테스트 | CD-E08, S9 승계, #390 U02-B 및 ST-04/06·BR10 | 진행 — #446 최신 main 동기화 후 CI 610/610 PASS. D–F 23종 제품 재생(정속/저속)과 S06-B 모바일 120조합·6지역 보스 검수 완료, 화면 캡처 보존. 실제 화면에서 기존 탄환/VFX·월드 어셋을 재사용. 고정 방어전과 피격·사망·승격 별도 재생 장면은 Test Lab fixture 부재로 HOLD; #446 사용자 머지 검토 대기.| [BT 작업판](work/product-design/BT-COMBAT-PRODUCT-PLAN.md) · [BT-S 실행 계획](work/product-design/BT-COMBAT-PRODUCT-PLAN.md#4-bt-s--전투-스프라이트-표준-선행-및-비주얼-완성-2026-12-15-kst) · [3트랙 §6](work/product-design/PRODUCT-TRACKS.md#6-bt--전투-제품-완성-중) |
| CG-01·02 | 전투 성장 V3 계산·거리·유효 처치·저장 | 엔진 | V3 설계 지시 | 구현·검증 완료. v2.127.0부터 1장·2장 본편과 새 무한 출격 전체에 적용(학습·순찰·방어전은 기존, 이전 버전에서 하던 전투는 이어지지 않음) | [엔진 설계서 §전투 성장 V3](ENGINE.md#전투-성장-v3-cg-0102-집계-기반) |
| CG-05·06 | 무한모드 성장 카드, 성장 HUD | 엔진·UX | CG-01~04 | v2.117.0 새 무한 출격 기본 적용. V3로 시작하지 않은 체크포인트 이어하기는 기존 유지 | [엔진 설계서](ENGINE.md#전투-성장-v3-cg-0102-집계-기반) |
| HUD-4 | 전투 HUD를 네 구역으로 재배치(위 주요 정보·영구 성장, 왼쪽 임시 성장, 오른쪽 영웅, 아래 비중요) | UX | — | 2026-12-23 사용자 결정. v2.134.1 PR 검토. 실기기 확인 남음 | [HUD 위키](work/base-remaster/wiki/objects/systems/battle-hud.md) · [전후 화면](work/combat-design/hud-four-areas-2026-12-23/before-after.jpg) |
| HERO-AUTO | 기존 대장 자동 발동을 상황 판단으로 연결 | 엔진/테스트 | 기존 BR 스킬·사용자 설정 | 2026-12-20 사용자 요청. 11인 정책과 기존 수동 발동, BR 입장·제품 해금·지원 효과·저장 계약 보존. 출시 판정은 별도 | [영웅 스킬 자동 발동](work/combat-design/CD-HR2-HERO-REWORK.md#대장-스킬-자동-발동-제품-옵션) |
| CG-07 | P01~P02 스테이지 제작 흐름: 레시피 → 생성 → 비교 → 승인 → 본편 경로 데이터 | 설계·엔진 | CG-01~06, #575 구조 초안 | 유형·경로 레버 일괄 입력, 표준 세 편성 별 비교, 승인 후보만 `stage-routes.js`로 내보냄. 예제 L10 첫 파동 간격·L14 첫 증원·L15 증원 230m·L18 증원 312m(`moveSupply`, P02 계획 파일 추가, v2.118.0) 승인(V3 출격 범위). 일반 출격 V3 연결은 v2.117.0(CD-BAL 5단계). 공격·방어 성장 문턱, 별 3개 정밀 조정, 영웅별 조합은 후속 | [엔진 설계](ENGINE.md#cg-07-맵-후보-검증) |
| OPT/LOAD | 공통 엔진 최적화·로딩 엔진 — 측정 기반, 결과 동일 | 엔진 | 2026-12-17 사용자 지시 | 진행 — #498/#499/#502/#504 머지 | [ENGINE-PERF](work/ENGINE-PERF.md) |
| ARCHIVE-01 | 안 쓰는 제품 코드·옛 마을 이미지·1회성 도구·`squad-next`를 보관 영역으로 분리 | 통합 | 2026-12-22 사용자 지시 | PR 검토 — UI 후속 어셋, 아트 원본, 구 시험 기대값 갱신은 범위 밖 | [보관 목록](archive/README.md) |
| GUIDE | 전투 안내 — 보면 아는 것은 빼고 이 게임만의 규칙을 처음 만날 때 짚어서 설명(표시 전용) | UX | 2026-12-25 사용자 지적 | v2.142.0 PR 검토. 후속: 일시정지에서 본 안내 다시 보기, 실기기 확인 | [전투 안내 위키](work/base-remaster/wiki/objects/systems/battle-guides.md) · `assets/battle/guides.js` · [전후 화면](work/combat-design/battle-guides-2026-12-25/before-after.jpg) |
| HIT-FEEL | 전투 타격감 — 피격 위치·병종별 탄·전 대열 사격·손실 연출·끊긴 전투 소리 복구(표시·소리 전용) | UX | 2026-12-22 사용자 지시 | PR 검토. 후속: 배경음악과 음량 맞추기, 회복·화염병·독침·게이트 피격음, 샷건·특수 탄종 전용 명중, 실기기 성능 | `assets/render.js` `squadMarch`·`BODY_SHOT`, [시험](tests/ar-hit-feel/unit.mjs) |
| RAID-2 | 방어전 개편: 특색은 남기고 계산과 뒤처리만 없앤다. 수비대는 원정대와 별도로 마을과 함께 성장 | 엔진/UX | 2026-12-26 사용자 결정 | 1단계(홀린 주민 합류·건물 화력) PR 검토. 후속: 방어 준비 화면 통합, 전술 장비·분대 등급 정리, 수비대 성장을 마을에 연결 | [방어전 개편](work/defense-remaster/RESCUE-JOIN.md) |
| BOSS-ADVANCE | 보스전에 공짜 시간을 없앤다: 예고가 빌 때마다 빠른 던지기, 원·중·근을 오가는 동선 | 엔진/UX | 2026-12-23~24 사용자 지시 | v2.135.0 머지, 후속 PR 검토(v2.140.0). 후속: 무한모드·방어전 승률과 실기기 체감은 최종 밸런싱에서 확인 | `assets/battle/boss-duel.js` · `assets/catalog/battle-foes.js` `ADVANCE`·`jab` · [기록](work/combat-design/boss-duel-2026-12-22/README.md) |
| ALLY-FORM | 아군 시인성 — 병력 500명부터 전차 선두 대형, 차량 사이 병사 채움, 탄·깃발·특수병 가림 해소(표시 전용) | UX | 2026-12-22~23 사용자 지시·대형 확정 | PR 검토. 작은 폰(320px·DPR1) 보스전의 전차·트랙터 겹침은 줄별 실제 투영 폭으로 해소. 후속: 실기기 확인 | `assets/render.js` `packVehicleRows`·`packFillers`, [시험](tests/ar-ally-readability/unit.mjs) |
| TOPBAR | 전 메뉴 공통 상단(뒤로 · 이름 · 자원 한 줄), 아래 줄에 홈 추가(4칸), 영웅 상세·레벨업을 모닥불 ‘성장’으로 이동, 본 소식 자동 정리와 꾸미기 소식 제거 | UX·엔진 | 2026-12-23 사용자 지시 | PR 검토(#670). 후속: 실기기 확인 | `assets/topbar.js` · [시험](tests/ar-topbar/unit.mjs) · [SSD §6](work/product-design/SSD.md#6-ssd7-적용-기준) |
| ALERT-PATH | 알림을 주요 소식(점)과 레벨업·강화 가능(화살표)으로 나누고 메뉴 끝까지 이어 표시, 일을 마쳐야 꺼짐, 부대 강화·탄종·지원 자리는 마을 알림에서 빼고 탄종 소개 장면과 함께 출격 준비로 이동 | UX·엔진 | 2026-12-24 사용자 지시 | PR 검토. 후속: 실기기 확인 | `assets/alerts.js` · [시험](tests/ar-alerts/unit.mjs) · [SSD §6](work/product-design/SSD.md#6-ssd7-적용-기준) |
| SCENE-COVER | 화면 전환 가림막 — 이야기·마을·출격 전환 때 뒤 전투 화면이 비치지 않게 공통 로딩 + 다음 이야기 그림을 앞 화면에서 미리 받기(표시 전용, 조회만) | UX | 2026-12-22 사용자 지시 | 머지 완료(#657). 열린 #508의 진입 로딩 범위를 대체. 후속: 실기기 확인 | `assets/scene-cover.js` · [시험](tests/ar-scene-cover/unit.mjs) · [ENGINE-PERF §4](work/ENGINE-PERF.md) |
| TERM-LINE | 화면 용어를 용어사전 한 말로 통일(동료·대장, 전투 손실 등)하고 320px 줄바꿈 정리(표시 전용) | UX | 2026-12-25 사용자 지시 | PR 검토 — 일시정지·카드 선택·2장 화면은 미확인 | [용어사전](lore/GLOSSARY.md#화면-표준-용어) · [전후 캡처](work/product-design/term-linebreak-2026-12-25/before-after.jpg) · [소수점](work/product-design/term-linebreak-2026-12-25/decimals.jpg) |
| DRAW-HUD | HUD 숫자 서식기 재사용(결과 동일, 프로파일 4.3%) | UX | — | 제안 | [ENGINE-PERF §3](work/ENGINE-PERF.md#3-소유자-제안) |
| DRAW-VFX | 산탄 투사체 그림 캐시(픽셀 동일 확인 후 채택) | BG3/UX | — | 제안 | [ENGINE-PERF §3](work/ENGINE-PERF.md#3-소유자-제안) |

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

- [ ] **AP-VN-DIRECTION — 캐릭터 전신 이미지 좌·우 방향 버전 추가** (2026-12-16 사용자 요청, 보류): 기존 승인 VN 캐릭터 이미지별 반대 방향 버전을 1개씩 추가하여 좌·우 배치에 대응한다. 원본과 캐릭터 고유 비대칭 요소를 보존하며, 구체 제작 범위·감정별 적용 여부·제품 연결은 착수 시 확정한다. 담당: 아트/VN. 현재 VN 및 BG3 작업의 완료 조건에 포함하지 않으며 별도 사용자 승인 전 제작하지 않는다.

## 1. 지키는 것

| 약속 | 어떻게 지키나 |
|---|---|
| 판 규칙 | 전투는 `assets/battle/`이 실행하고 수치는 `assets/catalog/`가 가진다. `core.js`의 `SIM = 11` · `VERSION`은 레벨 배치와 보정 표의 기준이라 그대로 둔다 |
| 결정론 | 같은 입력은 같은 판이고, 도중에 저장했다가 이어도 끝이 같다. 새 규칙은 이 시험을 함께 넣는다 |
| 저장 | `assets/persistence/repository.js`가 맡고, 바꾸는 길은 `assets/app/commands.js`의 명령뿐이다. 옛 저장(`squad.v1`)은 읽지 않는다 |
| 가진 것 | 별 · 산 강화 · 레벨 · 성 · 공명 · 주민 · 수비대는 줄지 않는다. 옮기기 시험으로 확인한다 |
| 글 | 한국어는 DOM에서만. 판 안(캔버스)에는 글이 없다. 대사는 `assets/story.js` 한 곳에 |
| 빌드 없음 | ES 모듈 그대로, GitHub Pages에서 돈다. `main.js`(4천 줄 남짓)에 몰지 않고 새 모듈로 나눈다 |
| 버전 | PR마다 머지 직전에 `assets/patch.js`의 `PATCH.ver` · `sw.js`의 `VERSION` · `RULES.md` 머리를 함께 올린다(`AGENTS.md` 4절 — 기능은 가운데 자리, 고침은 끝자리. `tests/ar-product-rules/rules.mjs`가 본다). 패치 노트는 이번 판에 바뀐 것만 |

운영 배포판은 없으며 구 저장 호환은 요구하지 않는다. 저장 및 구조 계약은 AR 상세 설계가 우선한다. 승인한 판정 변경은 기대값과 이유를 함께 바꾼다. 옛 엔진과 비교하는 시험은 2026-12-24 사용자 지시로 정리했으며 커밋 `fa2ba31e`에 남아 있다.

## 2. 지금 코드 지도

현재 코드 사실은 고정 기준 AS-IS 분석에서 관리한다. [#276 분석용 코드 지도](https://github.com/Ssuuks/Webpages/blob/28f242b5306650b6f7ebbf2010989cf5365165b8/squad/work/base-remaster/br-c-functional-analysis/ASIS-CODE-MAP.md) 및 [#275 기능맵](https://github.com/Ssuuks/Webpages/pull/275) 참조. [ENGINE.md](ENGINE.md)와 [이전 코드 지도](PLAN-ARCHIVE-20261211.md#2-지금-코드-지도)는 비교 참고이며 현재 코드와 충돌 시 고정 SHA의 코드 근거 우선. 분석용 #276 SHA를 제품 소스 또는 출시 근거로 사용하지 않는다. 구조 확정 후 모듈 지도는 승인된 상세 설계/실제 코드로 갱신한다.

## 3. 진척과 남은 일

- 구조 분석/설계: 0절 ST-01~06 및 각 연결 PR이 정본.
- 서사: [BR4-NARRATIVE-INDEX](work/base-remaster/BR4-NARRATIVE-INDEX.md), [SCENARIO](lore/SCENARIO.md), [성장 정책](work/base-remaster/BR4-CONTENT-PROGRESSION.md). 캐릭터·장면의 단일 원본 및 인연 계약 유지.
- 아트: [ART-PIPELINE](work/base-remaster/ART-PIPELINE.md), [ART-DELIVERY.json](art-concepts/ART-DELIVERY.json), [아트 작업판](art-concepts/br-character/ART-DIRECTOR-BOARD.md). 후보/채택/납품/제품 적용을 구분.
- 이전 단계의 진행·사용자 결정·측정·시각 리마스터 기록은 [직전 계획 아카이브 §3](PLAN-ARCHIVE-20261211.md#3-진척과-남은-일) 및 [기존 1차 아카이브](PLAN-ARCHIVE.md)에 보존. 옛 문서의 PLAN §3.1~3.5 참조는 직전 계획의 해당 절로 연결한다.

## 4. 측정 — 도구와 판정

[AGENTS.md 6절](../AGENTS.md#6-시험) 변경 범위 검증과 독립 리뷰를 따른다. 자동 시험은 `squad-ar-light`가 PR마다 전부 돌린다. 시험은 지금 게임이 지나가는 코드만 본다(2026-12-24 사용자 지시). 합격을 위해 시험을 지우거나 기능을 비우지 않는다. 과거 수치·표본·도구·판정은 [이전 측정 계약 §4](PLAN-ARCHIVE-20261211.md#4-측정--도구와-판정)와 해당 작업의 소유 문서, 옛 도구는 커밋 `fa2ba31e`를 참조한다.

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


**2026-12-21 마을 범위 결정:** 모래 고개 B안은 정착 후 기존 마을 단계에 맞춰 정지 배경 한 장만 바뀐다. 시설 해금과 직접 누르는 기능 메뉴는 유지한다. 지도 이동·줌·시설 좌표·오브젝트 배치와 회수는 제품 범위 외다. 생활시설 자동 성장·수집 보상·경제·방어시설 규칙은 바꾸지 않는다. [마을 배경 정본](work/village-design/VD06.md#모래-고개-b안-제품-배경)


**2026-12-20 사용자 결정 — 마을 정보구조:** 마을 HOME의 기능군은 작전본부·훈련소·모닥불이다. 주민 명부(지역 선택의 중복 버튼 포함), 생활 시설, 만족도 화면은 현행 제품 UI에서 사용하지 않는다. 쪽지의 행정부는 서사 속 주민 운영 모임으로, 제거하거나 별도 UI·직책·경제 시스템에 연결하지 않는다. 기존 주민·세이브·만족도 계산과 실제 보상은 보존한다. 수비대·방어 시설·호출/파견은 기존 해금과 알림을 유지해 작전본부에서 열고, 기존 습격 브리핑 경로는 유지한다. 기존 해금 조건에 따라 내부 탭만 추가한다. 즉시 출격과 설정은 공통 접근이다. 기존 기능 화면 및 엔진 명령을 재사용하며 새 프레임워크·라우터·지도 엔진·저장 원장을 만들지 않는다. 모닥불의 인연 표시와 일상 대화는 기존 N01/N02 경로를 재사용한다. 최종 시각 디자인은 UX-P 후속.
