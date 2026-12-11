# BR-C 전체 제품 상세설계 (V0~V3) — 색인

상태(2026-12-11): **상세설계 사용자 승인·확정, 설계 작업 종료 — 구현 착수 승인 대기.** UD-01~08 결정과 최종 보완 5건을 반영했다([decisions](decisions.md) §2, [traceability](traceability.md) §5). 이후 변경은 decisions §3 계약 변경 절차로만 한다. 42개 요구사항 전부를 DIP-01~10에 배정했고, 공통 계약(타입·schema·검증·순수 함수)을 `squad-next/src/contracts/`에 실행 가능한 형태로 고정했다. 실제 제품 기능은 구현하지 않았다(설계 완료 ≠ 구현 완료). 서사·아트 미완료 항목은 catalog 데이터 공급으로 들어오며 엔진 구조 변경을 요구하지 않는다.

기준: main `5600186`(PR #227/#231/#233/#234/#235/#236/#238 머지 포함) 이후 main `eb63768`까지 합침(#239~#243 서사 정비·아트 납품 manifest 계약 #242·요구 색인 #243, #232 C1-P05 용암 협곡, #246 P01~04 해금 대사), 레거시 pin `750602fb`. D01~D08 재논의 없음.

## 읽는 순서

| 순서 | 문서 | 언제 |
|---|---|---|
| 1 | [00-architecture](00-architecture.md) | 모든 작업 — 디렉터리, 상태 소유, 의존 방향, 생명주기, 흐름, 오류 |
| 2 | [01-data-contract](01-data-contract.md) | 상태/데이터를 읽거나 바꾸는 모든 작업 |
| 3 | 해당 DIP | 작업 카드가 지정한 절만 |
| 4 | [work-packages](work-packages.md) | 작업 카드·의존 그래프·프롬프트. §1.1 계약/구현/인수 의존 구분, §1.2 월드별 콘텐츠 범위 대조, §7 실행 도구 배정·병행·권장 환경·시작 프롬프트, §8 서사·아트 공급 요구, §9 P2 백로그 |
| 5 | [traceability](traceability.md) | 요구 ID → 작업 → 테스트, 레거시 A01~A21 처리 |
| 6 | [decisions](decisions.md) | 설계 결정(DD), 사용자 결정(UD), 계약 변경 절차 |

## DIP

| DIP | 문서 | 단계 |
|---|---|---|
| DIP-01 | [콘텐츠 컴파일러·런타임 데이터](DIP-01-content-compiler.md) | V0 |
| DIP-02 | [상태·저장·원자적 정산·reconcile](DIP-02-state-save-settlement.md) | V0 |
| DIP-03 | [사건·장면·인연·모닥불](DIP-03-events-scenes-bond.md) | V0 최소 → V1 |
| DIP-04 | [일반 전투·보스·키트](DIP-04-runner-boss-kits.md) | V0 → V3 |
| DIP-05 | [무한모드](DIP-05-endless.md) | V3 |
| DIP-06 | [방어전·수비대·시설·자동/위임](DIP-06-defense.md) | V2 |
| DIP-07 | [마을·NPC·서비스](DIP-07-village-npc-services.md) | V1 → V3 |
| DIP-08 | [성장·경제·연구/개발·호출/파견·도감](DIP-08-growth-economy.md) | V0 → V3 |
| DIP-09 | [UI·렌더·아트·음향·입력](DIP-09-ui-render-art-audio-input.md) | V0 → V3 |
| DIP-10 | [통합·검증·출시](DIP-10-integration-verification-release.md) | V0 → V3 |

## 코드 계약 (`squad-next/src/contracts/`)

| 파일 | 내용 | 테스트 |
|---|---|---|
| schema.ts | Id/숫자/경로 schema, 참조 수집, deepFreeze | catalog.test |
| determinism.ts | hash32, deriveSeed, unitRoll, pickWeighted, canonicalJson, stateHash | determinism.test(골든 값) |
| condition.ts | 조건 AST(삼값), Fact/Metric 어휘 | condition.test |
| catalog.ts | 전체 제품 catalog schema + `parseCatalog` 의미 검증 + `scalarAt`/`oddsAt`. 에셋 = 아트 납품 슬롯 registry(DD30), 음향 cue | catalog.test |
| state.ts | GameState/SaveEnvelope/Active/Notice/receipt, `emptyGameState`, `guardOf` | state.test |
| commands.ts | UiCommand schema, InternalOp, 거절 사유, handler 계약, ADMISSION | commands.test |
| battle.ts | 모드별 Config/Input/Result/Projection/Cue/Checkpoint/Session(같은 버전 restore만) | (구현 시 결정론 하네스) |
| scene.ts | beatsOf/frameAt | scene.test |
| query.ts | 화면별 read model(Hub/Town/Growth/Economy/DefensePrep/Codex/Scene/Settlement), ActionView, GameApplication, BootState | (구현 시) |
| save.ts / ports.ts | 저장소 의미 계약 / 플랫폼 포트 | save-contract.suite |
| (아키텍처) | 층 방향·순수 층 금지 API | boundaries.test |

`cd squad-next && npm run verify` — 현재 38 pass, 0 fail, 78 todo(todo = 인수 HOLD 목록, PASS 아님).

## 기술 확정 vs 데이터 공급

- **기술 확정(이 설계)**: 모듈·데이터 소유, 상태 구조·전이, schema, 인터페이스, 전투·사건 알고리즘, 조건/트리거 표현, 저장·정산, 에셋 연결·대체, 해금·성장·보상 구조, 오류·복구, 테스트.
- **데이터 공급(소유 원본 승인 후, 코드 변경 없음)**: 시나리오 문장·대사, 트리거 값, 스테이지 구성, 보스 패턴 값, 스킬 수치, 가격·보상, 아트 납품 binding(이미지/음향) — [01 §7·§8](01-data-contract.md).

## 독립 정합성 점검 (2026-12-11)

별도 검토 세션이 계약 ↔ 문서, 추적표, 알고리즘 빈칸, 결정론·정책을 대조했다(파일 수정 없이 지적만). 반영 결과:

| 등급 | 지적 | 반영 |
|---|---|---|
| P0 | 필수 큐 차단 규칙이 문서마다 달라 교착 가능 | 앞 발생 건이 *시작 가능*할 때만 차단(commands.ts, 00 §5.2, DD05) |
| P0 | 선택지가 있는 형식 재열람이 끝나지 않음 | 기록된 답은 탭으로 통과(DIP-03 §5, query.sceneAdvance, DD25) |
| P0 | 메모리 커서 때문에 scene 명령이 stale | scene 명령 전 `op:scene-progress` 선저장(DD24) |
| P0 | catalog 불일치 복구 연산 없음·판정 키 불일치 | 당시 `op:abandon-run`(DD23)로 반영 → 설계 확정 때 UD-03에 따라 `op:discard-active` + catalogId 단일 버전 키로 대체(DD31) |
| P1 | 정산 통지 소실, runSeq 소유, 정산/reconcile 순서·종료 판정, 만료 auto 실패, 방어 보상 표, 데이터 출처 없는 값, 스냅숏 의미, 주석 불일치, starRules 위치, 오라클 과엄격, Date 검사 누락, V1~V3 read model 부재, cancel-start/abort-battle/ack-grants 알고리즘, 인연 단계 식 | 전부 반영(DD26~DD29, query.ts 화면별 view, DIP-02/04/05/06/08 갱신, 테스트 추가) |
| P2 | 작업 ID 표기, 필드명 오타, 버전 해시 식, 주석, notice 발생 지점, 이름 충돌, 단계 순서 | 반영(01 §3.1 notice 표 등) |

**후속 정렬(같은 날, main #242):** 아트 납품 manifest 계약과 에셋 계약을 맞췄다 — 슬롯(assetKey) registry, binding 기반 대체, hitbox 제거, 음향 cue 분리(DD30), 컴파일 규칙(DIP-01 §4-4), 표현 표(DIP-09 §4), UD-05 재정의. 설계 입력 도구에 `delivery-demands`·`delivery-assets`·`delivery-bindings` 조회를 쓴다(아트 측 #247 명칭으로 통일)(DIP-01·DIP-09 패킷).

**설계 확정(같은 날, 사용자 승인):** UD-01~08 결정 반영 — 첫 방어 필수(`mandatory`), 버전 간 호환·마이그레이션 제거(rulesId·abandon 경로 삭제, `op:discard-active`, DD31), 해금 설명 장면 트리거 `feature-unlocked`(DD32), 후반 월드 메커닉 계약(cart·burner·shutter·lucky, behavior별 params 키 집합 DD33)과 DIP-04 §4.1~4.2 의미표, V2-08·V3-09~11 카드, 의존 3종 표·콘텐츠 범위 표·공급 요구(work-packages §1.1·§1.2·§8). 설계 작업은 여기서 종료한다.


**main #250 통합(같은 날):** 아트 demand 135(후반 적·장애물·위험물 추가)를 확인했다. 전부 기존 계약 종류에 대응해 계약 변경은 없다. 칸·위험물 슬롯 선택 규칙을 렌더 고정 슬롯 표로 못박았다(DD34, DIP-09 §4, 시험 AS01-c). P03 슬롯 scope(V3)와 제품 V2(P03 자동 연계)의 단계 차이, demand 미등록 종류는 [아트 총괄] 요청으로 남긴다(work-packages §8.2).
