# BR-C — 개발 인계 및 실행 계획 (Phase 5)

기준 main 6705221, [목표 요구사항](BR-C-REQUIREMENTS.md) → [현행/GAP/인터페이스](BR-C-IMPLEMENTATION.md). 본 문서는 작업 분할 제안이며 [PLAN](../../PLAN.md) §0 작업판을 대체하지 않는다. 현재 BR-C 설계 선행분만 작성; S-DONE/A-DONE 및 사용자 BR-C/제품 착수 승인, G1 등 기존 게이트는 유지. 상세 원고/아트가 미완이므로 BR-C 최종 종료나 자동 제품 구현 승인이 아니다. 코딩 모델 종류 선택은 사용자가 결정하며 AGENTS의 기존 역할 경계/검증 계약을 적용한다.

## 1. 실행 순서 및 작업 단위

| 작업 | Req ID | 목표/수정 후보 및 재사용 | 선행 | 담당/병렬 | 완료·검증 / 위험 |
|---|---|---|---|---|---|
| C00 | HL01/02,SV03,AS01 | 최신 정본·승인 범위·기존 가드/ID/실제 자산 인수; stage/legacy mapping 의사결정, 미결 목록 | 사용자 승인, 서사/아트 총괄 | 총괄+서사+아트, 코드 조사와 병렬 | 승인 앵커/가드/asset 계약 문서화; 후보 자동 채택 0 |
| C01 | DT01,EV01,EV02 | 기존 build-content-index.mjs 재사용, 승인 runtime manifest/조건 스키마/alias/validator | C00 중 승인 P01 표본 | 엔진 A + 콘텐츠 총괄, C02/C03과 인터페이스 합의 후 병렬 | 606 ID inventory 유지; runtime은 채택 분량만, unknown/hold/duplicate 차단, --check fixture |
| C02 | ST01/02/03/04,SV01/02/03 | store/brstate/chronicle 진행 adapter, NPC 독립·read/skip·legacy rights; stage catalog/정산 ID; schema/migration | C00, 공통 schema 합의 | 엔진 B (store, brstate 단일 소유), C01 병렬 | 새/구 저장 fixture, 멱등/복구, 기존 권리/해시 유지, allStars 분리. 정확 맵 없으면 관련 적용 HOLD |
| C03 | EV01~08,ST03 | chronicle/br/bond/village 기존 실행/가드/선택 큐 확장, main 연결 최소화 | C01/02 계약, 합류 시점 필요 | 엔진 C, C04 UI와 API 합의 | prologue, before/after, camp q/두 답, 일상/공동·read/skip/이월, replay 무변경; story,bond 테스트 |
| C04 | VN01~05,AS01,EV07 | storyview/기존 WHO/CG/음향/HTML/CSS 확장, 모바일 연출·fallback; 브라우저 실제 연결 | C03 인터페이스; mock 개발 가능 | UX A, C03 및 C05 계산과 병렬 | 복수 화자/CG/지문/선택/회상, missing asset 안전, 390×844 등; story/art/sound/town-flow |
| C05 | BT01~06,GR02,ST02/04 | core/roster/store/main 전투 API 재사용, stage mapping/정산 어댑터, 기존 시드 및 실제 레벨 데이터 | C02, 승인 P01~03 stage catalog | 엔진 전투, C06 병렬(공통 main/store 변경 총괄) | P01 15/P02·03 20, 새 진행의 기능 노출, 기존 L1~60 해시 검증, 캠페인 최저 완주; run/endgame/kits/bosses |
| C06 | DF01~04 | guard/defense/facilities/core 기존 고정 방어/자동/위임/시설 및 경제 유지, 앵커/가드 조정 | C02, C05 stageRef 계약 | 엔진 방어, C05 병렬 | 첫 경보 P02 L5, 직접/자동/위임, 시설8 효과 및 파손 복구, 기존 DR/D8 테스트/통계 영향 확인 |
| C07 | TW01~03,ST01,GR03/04 | town/br.lifeSnapshot/bond의 NPC/시설 query; townview/townworld/townscene 등 기존 외형 활용; BR5~8 #166/#173/#174 차이 검토 | C02/03 계약, C06 alarm query | 엔진 마을→UX B (분리 PR); C04 병렬 | 마을 P01 L15, 보리·쪽지 등 미소유 서비스, 경보/파견 가드, 외형/상한 분리, 신규 경제 없음; town-flow/deco |
| C08 | GR01~05,BT03/05,ST04 | 기존 roster/mates/lab/send/quest/deco/도감, 보장형 탄종 서비스/2인 소유/히든 가드. 정확 키트는 HOLD | C02,C05,C07, C2 승인 | 엔진 성장→UX, C06 독립 가능 | 호출/선택 우회 0, 연구소 노트 보존, 으뜸 미소유 개발, 두 회차 실제 3성, 신규 C2 무한/legacy 접근; mates/bond/lab/endgame |
| C09 | EV/VN/TW/BT/DF 통합 | 승인 P01/P02 및 대표 C2 fixture 수직 통합(미집필은 실제 제품 채택 금지); 기존 UI/엔진 연결 | C01~07, C08은 해당 부분만 | 통합 총괄 + 독립 Test A | 아래 통합 시나리오, 실제 플레이, 재접속, 저장/해시; P0/P1 해결 |
| C10 | DT01,AS01,SV03 및 전체 | 승인 원고·아트 전체 공급/생성/적용; 후보/미결 처리; G1 및 기존 BR10/BR11/X-T4 게이트 | C09 PASS, S-DONE/A-DONE, 사용자 승인 | 콘텐츠/아트 총괄→엔진/UX→독립 테스트 | 승인 범위 전체 coverage, 실제 브라우저·변경 회귀·최종 통합, 성능/캐시/결정론/정산, 사용자 머지 |

작업 ID는 분할안이며 상위 PLAN 승인/작업판 등록 후 사용. 선행 미승인 사항은 HOLD; 독립된 승인 범위는 진행 가능. 공통 store/main/roster/chronicle 소유는 총괄이 한 번에 조율한다. C02가 state/adapter 소유, C03이 이벤트 런타임, C05/C06/C08은 각 도메인, C04/C07 UX는 read-only. 코드 에이전트가 공유 파일 충돌을 해결하기 위해 남의 브랜치 강제 수정하지 않는다. AGENTS에 따라 엔진 PR의 최소 연결 이후 UX PR, 테스트는 exact head 독립 리뷰. 테스트 기대 변경은 정당한 정책 변경만, legacy 보호용 테스트 삭제 금지.

## 2. 대표 통합 인수 테스트

| ID | 흐름 | 필수 판정 및 negative/recovery case |
|---|---|---|
| I01 | P01 프롤로그→L1 | 새 저장만 출격 전 표시, skip 후 실제 L1 시작; 중간 재접속/기존 보유자/CG 누락; 강제 재지급 없음 |
| I02 | P01 L5 모루 | 발견→전투→승리 정산/소유→합류 카드→마을; 패배·스킵·다른 탭 중복 정산·늦은 회상 |
| I03 | P01 L15 최초 마을 | 보스 승리·dawn1_1→정착→마을/영구 성장; 마을 이전 잠금, 선택 컷 미열람 무관; 보리 NPC 독립 |
| I04 | P02 L5 첫 방어 | 실제 경보→결성→직접 방어→안전 복귀/촌장; 실패/미실시/재도전 정책, 기존 DR 효과/정산 |
| I05 | 보리 별50 / 쪽지 L5~10 | 보리 정착·별49 의료 가능, 실제 별50 지급1회; 쪽지 L5 NPC L10 소유; 구 소유자 유지 |
| I06 | 공동 이벤트 | 방울/나비 재회·복수 화자, 부재/경보/소유/현장 조건, 실제 재회 1회, 미열람 이월 |
| I07 | 인연·모닥불 | 이전 단계 잠김/점수 누적, q 순번 및 두 응답/보상 기존 유지, expanded와 compact 하나, read vs skip, 재접속/재생 멱등 |
| I08 | C2 탄종 개발 | 으뜸 NPC 미소유·미편성·노트0·인연0에서도 보장형 서비스; 기존 연구와 독립, 치료탄 공개 가드 |
| I09 | 딸깍 히든 | 양 회차 actual stage set 모두 별3일 때만 신규 지급1회; C1만/C2만/별2/누락/미확정 catalog 실패, C3 무관, NPC 서비스 유지, 호출/선택/키트/도감 선공개 없음 |
| I10 | C2 엔딩 | 실제 완결→승인 연출/관계 변형→으뜸 지급/무한모드; 선택 인연 미열람/skip으로 진행 막힘 없음; 상세 원고 HOLD 동안 synthetic fixture만 |
| I11 | 기존 저장 이행 | old save/backup/9인/신호·별·연구·시설·무한 접근 권리 유지; 기존 tape/scene ID와 구 seen의 unknown 처리; migration 2회 동일 |
| I12 | 재접속 및 다시보기 | 장면 진행/답변 후/정산 전후/CG 실패 중 재접속, 읽기 전용 replay, 게임 state/hash 및 재화·권리 동일 |

I01~07은 승인된 앵커 중심 최초 수직 통합, I08~10은 확정 정책 기반 테스트 fixture까지만 가능; 실제 상세 콘텐츠는 승인 원고 도착 후. I11/12는 모든 단계의 필수 안정성. 대체 tape 앵커가 미결이면 해당 공개 흐름 HOLD. 606개를 전부 만들기 전에 대표 흐름의 실제 플레이로 인터페이스를 확정하되 구현 승인 필요.

## 3. 검증 실행 계약

- AGENTS §6: 변경 범위 시험 먼저, 저장/보상/공통 규칙/난수/해시/통계 변경은 관련 정밀 회귀 즉시. 예: `node --test squad/tests/story.mjs squad/tests/bond.mjs squad/tests/mates.mjs`; 방어 `node --test squad/tests/drfacilities.mjs squad/tests/raidfront.mjs squad/tests/recovery.mjs`; 브라우저 `node --test squad/tests/town-flow.mjs` (환경 및 기존 test 계약 확인). `node squad/work/base-remaster/build-content-index.mjs --check` 및 신규 compiler fixtures. 명령은 제안, 이번 실행 아님.
- 테스트 담당은 실제 head에서 실행 결과/환경/케이스/증거/미실행을 기록. 관련 필수 미실행=HOLD, 무관한 전체 회귀=DEFERRED(X-T4), 최종 `node --test squad/tests/*.mjs` 및 모바일 실제 확인. 기존 SIM11/hash 변경 시 사용자가 승인할 수 있도록 원인·영향·legacy 결과 명시. 기존 검증을 재작성 대신 활용.
- 30→80: P0/P1 차단/핵심 플레이·표현만 해결, P2 및 전수 CG/모든 조합 정밀 수치 반복은 백로그. 현재 제품에서 만족하는 기능을 신규 과제로 재구현하지 않는다.

## 4. 미결 및 승인 게이트

| 미결 | 소유자 | 막히는 범위 |
|---|---|---|
| C1 전체/C2 각 월드 길이, 실제 stage mapping 및 legacy credit | 서사 총괄+엔진+사용자 | C02/05 전체 캠페인·올3성 |
| 38 legacy 메인 ID / tape 목적별 대체 앵커·requiredSeen 이행 | 서사 총괄+엔진 | C01/02/03 공개 전환 |
| P04 세부 검수, P05/06 및 C2 상세, 정확한 탄종·병과·시설·마을 앵커 | 서사/성장 총괄 | 각 실제 제품 적용 |
| 으뜸/딸깍 키트 및 신규 ID/수치, 이슬/쪽지 변경 후보 | 엔진+사용자 | C08 상세 전투 |
| 일상 빈도/쿨다운·성급 문턱, 기존 독립 조건 충돌 | EP/서사 총괄+사용자 | C03 채택, 수직 표본은 승인 범위만 |
| 실제 manifest 파일/채택/원고 의미·공개 정합, G1 | 아트/UX 총괄 | C04/07/10 전체 적용 |
| 새 제품 구현 시작 및 S-DONE/A-DONE | 사용자 | 제품 수정/머지 승인; 이 PR은 문서 전용 |
| 현행 코드 전체 호출 및 테스트 재실행 | 엔진/테스트 | 개별 구현의 REUSE 확인·인수 PASS |

## 5. 코딩 모델 공통 인수 프롬프트

> Ssuuks/Webpages 최신 main과 AGENTS §0의 BR4-NARRATIVE-INDEX부터 확인한다. BR-C-REQUIREMENTS의 ID는 목표 계약, BR-C-IMPLEMENTATION은 6705221 정적 평가 및 구현 제안, BR-C-DELIVERY-PLAN은 실행 분할이다. 이번 맡은 Cxx의 승인 범위와 현재 코드/선행 PR/검증 상태를 확인하고 기존 구현을 먼저 재사용한다. 미승인 원고·후보·DLC/구설정은 런타임에 넣지 않는다. 데이터 기반 공통 이벤트/연출 경로를 우선하고 전투/방어/저장/결정론·기존 권리 보존. 파일 소유권 및 main/store 공유 변경은 총괄 조율. 승인된 작업만 실제 제품 변경, 테스트와 최소 연결까지 완료. exact head에서 관련 시험/실제 모바일 검증 또는 명시적 HOLD를 기록하고 사용자 머지 전 PR 제출. 요구사항 ID별 인수 결과, 코드 경로/테스트, 잔여 GAP·위험, 다음 역할 인계 프롬프트를 보고한다. 외부 계정 멘션 및 직접 머지 금지.

## 6. 설계 PR 자체의 검증 상태

기준 main/#227 및 AGENTS/서사 진입점 확인, 11 cast 606 ID 집계, Phase1 선행 커밋, 현행 소스/호출부·테스트 정의 정적 조사. 전체 원고 의미/조건 및 에셋/CI/제품 실행 전수 검증은 하지 않았다. 신규 제품 코드/시험/저장/버전/에셋/서사 원문 변경 없음. 미완 범위와 HOLD 명시. 본 PR은 개발 모델의 인계 베이스이며 BR-C 전체 종료/사용자 구현 승인/테스트 PASS 선언이 아니다.


## 최신 main 증분 인수 (설계 이후)
db2f791ffe265e4f12a40f8333108954e6a68e4c의 #227 이후 확인된 변경은 PLAN/BR4-NARRATIVE-INDEX/BR4-ROADMAP 문서 3개뿐이다. ROADMAP R04/R08/R09는 딸깍 개정·공개 매체/등장 및 나이 후보 HOLD, S-DONE/A-DONE과 구현 승인 유지. 현재 CP12의 두 회차 실제 전체 3성 및 소유 이후 인연 가드는 유지하며 등장 앵커는 후보로 취급한다. 신규 제품 코드나 승인 원고 변경 없음; 기존 요구사항 ID/내용 유지. 이번 사용자 직접 지시로 현행 정적 조사와 구현방안까지 선행 작성했으나 착수 게이트는 변경하지 않는다.
