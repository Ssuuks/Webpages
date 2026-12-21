# BR-C 상세설계 — 구현 작업 분할(C00~C10 × V0~V3)과 모델별 프롬프트

> **착수 게이트**: 이 문서는 작업 정의다. 각 작업의 실제 코드 작성은 BR-C-DELIVERY-PLAN §0.1의 **별도 사용자 착수 승인 범위** 안에서만 한다. 설계 완료 ≠ 구현 승인. S-DONE/A-DONE은 전체 콘텐츠 통합·출시 게이트이며 개별 작업의 선행 조건이 아니다.

## 0. 모든 작업 공통

**먼저 읽기(공통, 이 순서)**: `AGENTS.md` → `squad-next/AGENTS.md` → [README](README.md) → [00-architecture](00-architecture.md) → 작업 카드의 DIP 절 → 카드의 계약 파일. 다른 BR-C 문서·레거시 코드는 카드가 지정한 줄만.

**금지(공통)**
- `squad-next/src/contracts/**`, `tests/boundaries.test.mjs`, `squad/work/base-remaster/br-c-design/**` 수정(설계 총괄 소유 — 필요하면 반환).
- `squad/` 런타임 import, 레거시 저장/키/캐시 접근, 레거시 ID·해시 호환 코드.
- 수치·장면·캐릭터 id·stage 번호를 코드에 하드코딩(테스트 fixture 제외). 데이터가 없으면 HOLD로 기록.
- 순수 층(contracts/content/domain/battle)에서 `Math.random`/`Date`/`performance`/DOM/storage/타이머.
- production mock, 가짜 성공, 미구현 기능을 성공처럼 보이게 하는 스텁(미구현은 `unsupported` 거절 또는 기능 잠금).
- 이미지 원본·갤러리·base64/RLE/픽셀 배열을 모델 컨텍스트에 넣기(manifest 행·자동화 도구 텍스트 결과만).
- 직접 머지, 역할명 GitHub 멘션.

**반환 조건(공통, 설계 총괄에게 PR `## 요청`으로)**: 계약 타입으로 표현할 수 없는 요구 / DIP 알고리즘과 레거시 동작이 달라 의도가 불명확 / 성능·메모리 목표 때문에 구조 변경이 필요 / 데이터 계약에 없는 새 종류(Fact·KitEffect·Hazard·Command 등)가 필요. 반환해도 독립 부분은 계속한다.

**구현자 재량(공통)**: 같은 층 안의 파일 분할·함수 이름·내부 자료구조, 테스트 보조 함수, UI 문구·배치·애니메이션(UX), 성능 최적화(결과 동일성 유지 시).

**검증(공통)**: `cd squad-next && npm run verify`(tsc + node:test) 필수 — 직접 실행 또는 그 head의 CI(`squad-next-contracts`) 결과. 둘 다 없으면 HOLD. 카드의 추가 명령. PR 본문에 head SHA, 명령, 결과 수, 미실행 항목(HOLD/DEFERRED)을 적는다. todo/skip은 PASS가 아니다.

**PR**: 역할 브랜치·제목 머리(AGENTS §1, 예 `[엔진] BR-C V0-04`), 본문 4절(변경 사항/검증/요청/직접 확인). 이어 쌓기 시 “앞 PR #n이 먼저 머지되어야 한다”.

## 1. 의존 그래프와 병렬성

```
V0:  V0-01 ─┬─ V0-03 (C01) ─────────────┐
            ├─ V0-04 (C02) ──┬──────────┼─ V0-08 (C03/C04) ─┐
            │                └─ V0-09 (C02/C08) ────────────┤
            └─ V0-05 (C05) ── V0-06 (C05) ── V0-07 (UX) ────┴─ V0-10 (C09) ─ V0-11 ─ V0-12 ─ V0-13
            (V0-02 계약 = 본 설계 PR로 완료)
V1:  V1-01(데이터) ∥ V1-02(전투 확장) ∥ V1-03(NPC·규칙 지급) → V1-04(마을 도메인) → V1-05(마을 UI)
     V1-06(성장) → V1-07(성장 UI);  V1-08(사건 전체) → V1-09(인연·모닥불·광장), V1-10(장면 확장)
     전부 → V1-11(통합·인수)
V2:  V2-01(방어 도메인) ∥ V2-02(방어 세션) ∥ V2-04(데이터) ∥ V2-05(경제) ∥ V2-08(P02·P03 전투 메커닉)
     → V2-03(방어 UI), V2-06(경제 UI) → V2-07
V3:  V3-01(무한) → V3-02(무한 UI);  V3-03(연구·개발·무기 전체) ;  V3-04(도감·다시보기)
     V3-10(C1-P04~P06 메커닉) ∥ V3-11(C2 메커닉) ∥ V3-09(C1-P04~P06·C1 엔딩 데이터) → V3-05(C2/C3 데이터·엔딩)
     V3-06(에셋 채택·release check) ; V3-07(성능·장시간) → V3-08(최종 인수)
```
같은 열의 `∥`는 병렬 가능(파일이 겹치지 않음). 화살표는 인터페이스가 아니라 **실행 코드**가 필요할 때만 걸었다 — 인터페이스는 계약으로 이미 고정되어, 선행이 머지되기 전에도 합성 fixture로 개발·테스트할 수 있다(이어 쌓기).

모델 배정: **코드** = 코드 모델 단독, **코드+검토** = 코드 모델 구현 후 최고 모델 리뷰(판단 개입 지점 명시), **준비** = 준비 모델이 레거시 증거(줄 범위·입출력 사례)를 텍스트로 추출해 코드 모델에 전달. 실행 도구(Claude Code · Codex · ChatGPT 채팅 — 무료 플랜 고추론 설정 포함, 셋 다 저장소·커밋·PR 가능) 배정, 병행 가능한 일, 권장 환경·모델 등급·추론 강도, 다음 세션 시작 프롬프트는 [§7](#7-실행-도구-배정과-병행-운영).

### 1.1 의존 세 종류 (병렬 판단표)

- **계약 의존**: 카드가 쓰는 타입·명령·쿼리·데이터 종류. **모든 카드가 이 설계 PR로 충족**(`src/contracts/*`). 계약 의존 때문에 기다리는 카드는 없다.
- **구현 선행**: 카드가 *실행*해야 하는 다른 카드의 코드. 머지 전에는 선행 PR 브랜치 위에서 이어 쌓기(AGENTS §5) 또는 합성 fixture로 개발한다. “—”는 즉시 착수 가능.
- **인수 선행**: 카드의 합격(PASS)을 판정하는 데 필요한 것 — 승인 데이터·원고·납품 binding·다른 카드. 없으면 엔진은 합성 fixture로 PASS, 실데이터 인수 항목은 HOLD로 기록하고 다음 카드로 넘어간다.

| 카드 | 구현 선행 | 인수 선행 |
|---|---|---|
| V0-01 | — | — |
| V0-03 | V0-01(빌드 스크립트) | 프롤로그·join_mungchi runtime 블록(서사), V0 필수 HOLD 슬롯 5의 binding(아트 — 나머지 18은 #248로 승인), V0 수치(provisional 허용 — UD-01) |
| V0-04 | V0-01 | 실제 IDB 브라우저 실행(Playwright) |
| V0-05 | — | 레거시 증거 표(준비) — 없으면 DIP-04 상수표·합성 사례 |
| V0-06 | V0-05 | — |
| V0-07 | V0-01, V0-06(투영) | 390×844 화면 확인 |
| V0-08 | V0-04 | V0-03 실데이터(장면 실재생) |
| V0-09 | V0-04 | — |
| V0-10 | V0-03·04·06·07·08·09 | V0-03 인수 선행 전부 |
| V0-11 | V0-10 | 뭉치 키트 수치(provisional 허용) |
| V0-12 | V0-10 | — |
| V0-13 | V0-12 | 실기기 1대(사람) |
| V1-01 | V0-03 | P01 L1~15 승인 데이터·runtime 블록 |
| V1-02 | V0-05, V0-06 | — |
| V1-03 | V0-09 | 해금 장면 runtime 블록(feature-unlocked, 서사 — 없으면 notice만) |
| V1-04 | V1-03 | 마을 서비스·건물 승인 데이터 |
| V1-05 | V1-04, V0-07 | 마을 아트 binding(없으면 builtin) |
| V1-06 | V0-09 | 성장 수치(provisional 허용) |
| V1-07 | V1-06, V0-10 | — |
| V1-08 | V0-08 | 일상 장면 runtime 블록 |
| V1-09 | V1-08 | 인연·모닥불 승격 원고 |
| V1-10 | V1-08, V0-08 | — |
| V1-11 | V1-01~10 | V1 인수 선행 전부 |
| V2-01 | V1-03 | — |
| V2-02 | V0-06, V2-01 | — |
| V2-03 | V2-01, V2-02, V0-07 | — |
| V2-04 | V1-01 | P02·P03 승인 데이터, 첫 경보(mandatory) 원고 |
| V2-05 | V1-06 | 상점·호출·파견 수치 |
| V2-06 | V2-05 | — |
| V2-07 | V2-01~06, V2-08 | V2 인수 선행 전부 |
| V2-08 | V1-02 | — (P02·P03 실데이터 인수는 V2-04) |
| V3-01 | V0-06 | 무한 카드·유물·시너지 데이터 |
| V3-02 | V3-01, V0-07 | — |
| V3-03 | V1-02, V1-06 | 탄종·연구 데이터 |
| V3-04 | V1-10 | CG·도감 binding(공개 규칙) |
| V3-05 | V2-04, V3-09 | C2·C3 원고·엔딩 변형·딸깍 규칙 승인, C2 분량 |
| V3-06 | V0-03 | 아트 binding 전 범위(release scope) |
| V3-07 | V3-01~05 | 실기기 측정 |
| V3-08 | 전부 | 전부 |
| V3-09 | V2-04 | C1-P04~P06·C1 엔딩 승인 데이터·원고(P06 길이 HOLD) |
| V3-10 | V2-08 | — (실데이터 인수는 V3-09) |
| V3-11 | V3-10 | — (실데이터 인수는 V3-05) |

### 1.2 콘텐츠 범위 대조 (V0~V3 × 월드)

기준: [BR4-CONTENT-PROGRESSION](../BR4-CONTENT-PROGRESSION.md) 월드 표(2026-12-11, #232·#246 반영). 엔진 요소는 계약 종류 이름(catalog.ts). 데이터 상태는 이 PR 시점 — “승인”은 소유 원본 승인, “HOLD”는 미승인·분량 미정.

| 월드 | 콘텐츠 | 엔진 요소(적 / 칸·위험물 / 기타) | 계약 | 엔진 카드 | 데이터 카드 · 상태 |
|---|---|---|---|---|---|
| C1-P01 모래 고개 L1~15 | 뭉치·모루·보리, 첫 마을 | walker·runner·brute / gate add·mul, wall, fire-gate, crate, cage / medic | ✔ | V0-05·V0-06·V1-02 | V0-03(L1·L2), V1-01 · 승인(수치 provisional) |
| C1-P02 눈보라 기지 L1~20 | 첫 방어(mandatory)·촌장, 나비·방울 | shield·ice / gate div, 3칸 행, door, fork / 방어전·sniper | ✔ | V2-01·V2-02·V2-08 | V2-04 · 승인(상세 후보 일부 HOLD) |
| C1-P03 무너진 도시 L1~20 | 쪽지, 행정부·종탑·중화기조 | bomber·cart / drum, saw / rocket, 산탄총 | ✔ | V2-08 | V2-04 · 승인 |
| C1-P04 버섯 숲 (20판 설계) | 이슬, 채집·추모비·의무실·정찰조 | spitter·poison·splitter / pool, rock | ✔ | V3-10 | V3-09 · 설계(승인 대기) |
| C1-P05 용암 협곡 L1~20 | 영차, 작업장·공병조·발전소·탄약고 | burner / fire, shutter | ✔ | V3-10 | V3-09 · 승인(#232) |
| C1-P06 놀이공원 (길이 TBD) | 짤랑, 상점·파티 | 기존 조합 / lucky | ✔ | V3-10 | V3-09 · HOLD(분량) |
| C1 엔딩 | 공학자 NPC 정착 | 장면·NPC grant만 | ✔ | V1-03·V3-04 | V3-09 · HOLD(제품 ID) |
| C2-P01 미러 모래 고개 | 우락이 회복, 딸깍 발견, 관통·작렬탄 | leaper / pad | ✔ | V3-11·V3-03 | V3-05 · 방향 승인, 분량 HOLD |
| C2-P02 미러 눈보라 | 파견, 빙결탄 | cannon / mine, wind | ✔ | V3-11 | V3-05 · 〃 |
| C2-P03 미러 버섯 숲 | 유물 소개, 부식탄 | healer·digger / fog | ✔ | V3-11 | V3-05 · 〃 |
| C2-P04 미러 용암 | 지원3칸, 작렬탄·화염병 체험 | 복합 정예(tier elite 조합) / 겹침(행·위험물 데이터 중첩 — 새 종류 없음) | ✔ | V3-11 | V3-05 · 〃 |
| C2-P05 미러 도시 | 연구소·박격포, 전격탄 | thief / lanes | ✔ | V3-11 | V3-05 · 〃 |
| C2-P06 미러 놀이공원 | 최종 보스, 치료탄 | 보스 패턴·복합 편성 / 종합전 | ✔ | V0-05 boss·V3-03 | V3-05 · 〃 |
| C2 엔딩 | 으뜸 합류, 딸깍 히든, 무한 개방 | stage-set complete, grant rule, feature endless | ✔ | V1-03·V3-01 | V3-05 · 방향 승인 |
| C3 | 순찰(무한·반복) | endless segment | ✔ | V3-01 | V3-05 · HOLD |

마을 후반 요소는 새 서비스 종류 없이 기존 `SERVICE_KINDS`·데이터로 매핑한다(V1-04 게이트표 사용): 행정부 → notice, 종탑 → broadcast(경보 표시), 채집 → dispatch 목적지, 추모비 → decor·건물 외형, 의무실 → medical, 작업장 → facility·development, 탄약고 → loadout 공급 건물 외형, 발전소 → visualTier(야간 외형). 수비대 병과(중화기조·정찰조·공병조)는 `GuardClass` 데이터. 이 매핑으로 표현 못 하는 요구가 나오면 V3-09가 반환한다.

## 2. V0 작업 카드

### V0-01 신규 앱 골격 (C00 · 엔진/UX 공동 · 코드)
- 목적: Vite+TS 앱 골격, 빌드·테스트 스크립트, CI 확장. 기능 없음.
- 읽기: 00 §2, DIP-10 §1, `squad-next/package.json`, `.github/workflows/squad-next-contracts.yml`.
- 생성/수정: `squad-next/index.html`, `src/main.ts`(빈 composition root: catalog 적재 → 오류 화면/“준비 중” 화면), `vite.config.ts`(base `./`, outDir dist), package.json scripts(`dev`, `build`, `verify:battle`, `verify:content`, `e2e`), devDependencies(vite 정확 버전 고정, @playwright/test — 사전 설치된 Chromium 사용), CI에 `npm run build` 추가.
- 금지: SW 등록, 기존 배포 경로/파일 변경, `squad-` 캐시 접두사.
- 합격: `npm run verify && npm run build` 성공, `boundaries.test` 통과, dist에 tests/fixtures 없음.
- 재량: 디렉터리 내 초기 파일 구성. 반환: Vite 설정이 tsconfig 계약(NodeNext/strip-types)과 충돌할 때.

### V0-02 공통 계약 ✔ (본 설계 PR)
`src/contracts/*` + 계약 테스트. 이후 변경은 decisions §3 절차.

### V0-03 콘텐츠 컴파일러 + V0 데이터 (C01 · 엔진(콘텐츠) · 코드 / 데이터 초안은 준비+검토)
- 목적: DIP-01 §4 컴파일러(write/check), `content/sources.json`, V0 데이터 파일(L1/L2 stage·encounter·enemy·boss·gun·ammo·kit mungchi·growth 최소·reward table).
- 읽기: DIP-01 전부, 01 §5·§7, `catalog.ts`, `tests/fixtures/catalog-fixture.mjs`, [납품 계약](../ART-HANDOFF-CONTRACT.md) §3·§7과 [스키마](../ART-HANDOFF-SCHEMA.json); 납품 행은 `node squad/work/base-remaster/inspect-design-data.mjs delivery-demands|delivery-assets|delivery-bindings --match …`로만 조회(이미지 열람 금지); 레거시 수치는 준비 모델이 추출한 표(roster.js HEROES.mungchi, core.js starsFor/coinsFor/dps 줄)만.
- 생성: `tools/content/compile.mjs`, `tools/content/lib/*.mjs`(납품 → registry는 `lib/assets.mjs` `compileAssets`, DIP-01 §4-4), `tools/content/asset-audit.mjs`, `content/data/*.json`(+ `audio-cues.json`), `content/sources.json`, 생성물 `content/build/asset-report.json`, `tests/content-compiler.test.mjs`(합성 MD·합성 delivery fixture: DT01-a~e, AS01-a, Q07).
- 고정 인터페이스: 출력은 `parseCatalog`를 통과하는 JSON, `catalog.lock.json` 형식(DIP-01 §4 9단계).
- 데이터 규칙: 레거시 유래 값은 `status:"provisional"` + dev profile에서 사용(UD-01 결정: 개발 빌드 허용). release profile은 provisional 0건(컴파일러 7c)이 합격 조건. `catalogId`는 ENGINE_RULES_VERSION 포함 전체 해시(DIP-01 §4-8, rulesId 없음).
- 합격: 컴파일러 테스트 전부, `compile --check` 재현성, release profile에서 provisional 거부. 프롤로그/join_mungchi runtime 블록 미공급 시 “approved-without-runtime” 보고가 나오고 V01/V18 HOLD 기록.
- 재량: MD 파싱 구현(YAML 파서 라이브러리 추가는 devDependency만, 정확 버전 고정).
- 반환: 서사 원본 블록 구조가 DIP-01 §2와 달라 매핑 불가할 때.

### V0-04 IDB 저장소·새 게임·명령 파이프라인 골격 (C02 · 엔진(상태) · 코드)
- 목적: DIP-02 §2 어댑터, §3 새 게임, §3.1 버전 경계(`op:discard-active`), 00 §5.3 파이프라인(handler 등록표, 직렬 큐, 캐시, subscribe), 부팅 상태(00 §5.1: `new-game-required` reason no-save/other-version, `ready.discarded`).
- 읽기: DIP-02 §1~3, §6, 00 §5.1/5.3, `state.ts`, `save.ts`, `commands.ts`, `query.ts`(BootState/GameApplication), `tests/save-contract.suite.mjs`.
- 생성: `platform/idb-repository.ts`, `platform/entropy.ts`, `app/application.ts`, `app/ops.ts`(new-game만), `app/handlers.ts`(등록표: 미구현 kind → `unsupported`), `tests/app-pipeline.test.mjs`(가짜 repository는 tests/ 안에만), e2e `save-contract` 브라우저 실행.
- 상태 전이: revision+1/epoch 고정, takeOver, stale/storage-error 처리(00 §5.3 11).
- 합격: `registerSaveContract` 브라우저 PASS, 파이프라인 단위(재전송 replay, stale, busy, storage-error 무변경), 구 키 무접근, Q07-a(`tests/version-boundary.test.mjs`: 다른 catalogId → active 버림·지급 0·catalogId 갱신, 선택 적용 장면 skipped 종결, 같은 catalogId 미실행, 다른 schemaVersion 저장 무변경). 변환·마이그레이션 코드 0(검토 지점).
- 재량: IDB 래퍼 구조. 반환: IDB 동작이 계약(commit 의미)과 다르게 관찰될 때.

### V0-05 전투 공통 계산 이식 (C05 · 엔진(전투) · 준비+코드)
- 목적: DIP-04 §2 상수, move.ts, fire.ts(squadDps, 일제사격, 탄 이동/명중; 탄종은 none만), enemy.ts(walker + V0 데이터가 쓰는 행동만), boss.ts(phase·slam/charge 등 V0 보스가 쓰는 패턴), kit.ts(damage-mul, gate-add-mul), stars.ts.
- 읽기: DIP-04 §1~7, `battle/common/math.ts`, 준비 모델이 제공한 레거시 줄(core.js L105~150, L246~315, L4241~4300, L4366~, L4687~, L4774~, L5316~, L5696~, L5886~5920, L7430~7450)과 입출력 사례.
- 생성: `battle/common/{constants,move,fire,enemy,boss,kit,stars}.ts`, `tests/battle-common.test.mjs`.
- 금지: 전역 mutable(RCAP 등), cue 외 부작용.
- 합격: 각 함수의 레거시 사례 재현(준비 모델 표), 경계값, 순수성(입력 불변).
- 재량: 함수 분해. 반환: 레거시 사례가 DIP 의미표와 충돌할 때(예: 반올림).

### V0-06 Runner 세션 (C05 · 엔진(전투) · 코드+검토)
- 목적: DIP-04 §4 tick 순서, §5 보스, §8 결과/투영, snapshot/restore, `RunnerFactory`.
- 읽기: DIP-04 전부, `battle.ts`, DIP-10 §2.
- 생성: `battle/runner/{session,course,state}.ts`, `tests/runner.test.mjs`, `tests/bots/*.mjs`, `tests/determinism-runner.test.mjs`.
- 합격: BT02-a/b, BT04-a, BT06-a, V07, V09(가짜 프레임), V10, SV02-b, V22(봇 종료) — 합성 encounter fixture.
- 검토 지점(최고 모델): tick 순서와 RNG 호출 위치가 결정론 규칙을 지키는지.
- 반환: 투영 타입이 렌더 요구를 못 담을 때.

### V0-07 전투 화면 (C04 · UX · 코드)
- 목적: Canvas 렌더러(투영 보간), HUD, 입력 어댑터, 일시정지/포기, 전투 cue → 사운드.
- 읽기: DIP-09 §1~2, §5~6, `battle.ts`(Projection/Cue), `ports.ts`(InputPort/AudioPort/FrameClockPort); 레거시 render.js/atlas.js/audio.js는 준비 모델이 지정한 줄만.
- 생성: `render/battle/*`(고정 슬롯 표 `render/battle/slots.ts` 포함 — DIP-09 §4, DD34), `render/atlas/*`(V0에 필요한 것만), `ui/battle-hud/*`, `platform/input.ts`, `platform/audio.ts`, `app/loop.ts`(00 §5.4 — 엔진과 공동, 루프 규칙 변경 금지).
- 에셋: V0 전투/HUD 슬롯은 #248 기준 게이트·탄·vfx·HUD가 승인 대체 neutral, 분대·졸개·뭉치·보스 스프라이트는 HOLD → 렌더는 `AssetPort.resolve`(`platform/assets.ts`, DIP-09 §4 표)의 builtin `neutral`(벡터 도형·숫자 라벨)로 완결하고, 슬롯이 공급되면 코드 변경 없이 image로 바뀐다. 크기·충돌은 투영 값만.
- 합격: 390×844 Playwright에서 이동/사격/게이트 표시, V09/V10 Node 검사, 렌더가 snapshot hash 불변, AS01-c(고정 슬롯 표가 모든 칸·위험물 kind를 덮음).
- 재량: 시각 표현 전부. 반환: 투영에 없는 정보가 필요할 때(계약 변경 요청).

### V0-08 장면 실행 최소 + 장면 플레이어 (C03 · 엔진(콘텐츠) + C04 · UX · 코드)
- 목적: DIP-03 §3(before-stage/after-win/grant 트리거), §4(필수 큐), §5(start/advance/skip/choose/complete, formal first만), `app/scene-controller.ts`, `ui/scene-player/*`(DIP-09 §3).
- 생성: `domain/story/{triggers,session}.ts`, `domain/facts.ts`, `content/assets.ts`(`resolveAsset`, DIP-01 §5), `platform/assets.ts`(AssetPort: 적재·preload), `app/scene-controller.ts`, `ui/scene-player/*`(DIP-09 §4 builtin 표현 포함), `tests/story.test.mjs`, `tests/assets.test.mjs`(AS01-b 합성 registry).
- 합격: EV01-a, EV02-a, EV03-a, EV07-a(스킵 부분), VN02-a, SV02-a, VN03-a(CG absent 완료).
- 반환: runtime 블록 데이터로 표현 불가한 연출.

### V0-09 정산·reconcile·지급 (C02/C08 · 엔진(상태) · 코드+검토)
- 목적: DIP-02 §4~5, `domain/grants.ts`, `domain/progress.ts`, `domain/roster.ts`(`buildLoadoutSnapshot` V0 범위: leader 키트, gun, ammo, startTroops, fireMul=1, supplyMul=1, coinGainPct=0), op:terminal/op:settle, start-stage handler(DIP-04 §3).
- 생성: `domain/{settlement,reconcile,grants,progress,roster,facts}.ts`, `tests/settlement.test.mjs`, `tests/reconcile.test.mjs`.
- 합격: `assertSettlement` 오라클(win/loss/aborted × 첫승/반복/재시도), SV01-c/d, ST04-a/b(합성 규칙), BT06-a, V05/V06의 정산 부분.
- 검토 지점: 순서 고정(§4.1)과 grantKey 사용.
- 반환: 결과 필드 부족(계약).

### V0-10 수직 통합 (C09 · 엔진+UX · 코드)
- 목적: `ui/shell.ts`(BootState 화면), 허브 최소(stage 목록, 필수 장면 진입, ack), 흐름: 새 게임 → 프롤로그(before-stage) → L1 → 정산 → join_mungchi → L2.
- 합격: I01(V0 범위), V01~V06, V11~V15, V20 Playwright.
- 반환: 흐름 상태기계(00 §5.2)와 실제 동작 불일치.

### V0-11 L2 스킬 실제 효과 (C05/C08 · 엔진 · 코드)
- 목적: 뭉치 소유 후 L2 출격 snapshot에 leader 키트 반영, 스킬 버튼, 효과 증거.
- 합격: V06 — 같은 seed·입력에서 스킬 사용/미사용 결과 차이 > 0, uses ≥ 1 기록.

### V0-12 실패 주입 (C09 · 테스트 · 코드)
- 목적: DIP-10 §3 래퍼, DIP-02 §7 표 전부 e2e.
- 생성: `squad-next/e2e/**`(테스트 소유), 테스트 빌드 플래그.
- 합격: V11~V16, Q02, Q06 PASS; 출시 번들에 래퍼 없음.

### V0-13 독립 검수 (C09 · 테스트 · 별도 세션)
- exact head에서 L0~L5 + 실기기 V21. 결과를 PR 댓글로. V01~V22 판정표 작성.

## 3. V1 작업 카드 (마을 최초 개방)

| ID | C | 역할·모델 | 목적/범위 | 읽기(DIP) | 생성/수정 | 합격 |
|---|---|---|---|---|---|---|
| V1-01 | C01 | 엔진 데이터·준비+검토 | P01 L1~L15 stage/encounter/enemy/boss(우락이)/키트(뭉치·모루·보리)/특수병(medic) 데이터, 장면 runtime 블록 반영(공급분) | 01 §5·§8, DIP-01 | `content/data/*`, sources | compile check, release는 HOLD 표기 |
| V1-02 | C05 | 엔진 전투·코드+검토 | P01 위험물·적 행동·knockback/heal-recent/share-heal 키트·medic | DIP-04 §4~7 | `battle/common/*`, runner | BT02/BT03/BT04 확장 테스트, 봇 종료 |
| V1-03 | C02/C08 | 엔진 상태·코드 | npc grants, grant rules(별50), feature latch 알림 + `feature-unlocked` 장면 occurrence(reconcile 1단계), 마일스톤 트리거 장면 | DIP-02 §5, DIP-03 §3, DIP-07 §2, DIP-08 §7 | domain/grants·reconcile·roster, domain/story/triggers(매칭 1줄) | ST01-a/b, ST04-a, EV01-f, I05(합성) |
| V1-04 | C07 | 엔진 마을·코드 | 서비스 자격·게이트표, 외형 단계, `town()` TownView·공개 규칙 | DIP-07 §3~5 | domain/village, app/query | TW01-a, TW02-a, V20 |
| V1-05 | C07 | UX·코드 | 마을 지도·동선·NPC·서비스 패널(레거시 townworld 이식) | DIP-07 §6, DIP-09 | render/town, ui/town | Playwright 마을 진입·의료 서비스 |
| V1-06 | C08 | 엔진 성장·코드 | upgrade-track, hero-level/rank, gun-level, set-loadout, snapshot 전체(fireMul/supplyMul/coinGainPct) | DIP-08 §2~4 | domain/growth·roster·economy(pay) | GR02-a/b, GR04-a |
| V1-07 | C08 | UX·코드 | 강화·영웅·편성 패널 | DIP-09 | ui/panels | 패널 명령 e2e |
| V1-08 | C03 | 엔진 콘텐츠·코드 | 선택 목록·강조·stale/latePolicy·town-pool·반응(ambient) | DIP-03 §4, §6.1, §7 | domain/story/* | EV04-a/b, EV05-a, EV08 |
| V1-09 | C03 | 엔진 콘텐츠·코드 | 인연 점수·공개, 모닥불, 광장 | DIP-03 §6.2~6.4 | domain/relationship | EV06-a/b, GR01 |
| V1-10 | C04 | UX·코드 | 선택지 UI, 형식 재열람, 다시보기(로컬), 알림 ack | DIP-03 §5, DIP-09 §3 | ui/scene-player, ui/hub | VN02-a, EV07-a, ST03-a |
| V1-11 | C09 | 엔진+UX+테스트 | V1 통합·회귀 | DIP-10 §6 | e2e | I02, I03, I05, A101~A112 |

## 4. V2 작업 카드 (첫 방어)

| ID | C | 역할·모델 | 목적/범위 | 읽기 | 생성/수정 | 합격 |
|---|---|---|---|---|---|---|
| V2-01 | C06 | 엔진 방어·코드+검토 | 경보 생성/만료/3경로/실패 효과, 필수 경보(mandatory → auto/delegate locked, UD-02), 경보별 수동 위임(UD-07), day 불변(UD-06), 수비대·시설·장비 명령, guard snapshot | DIP-06 §2~4 | domain/defense | DF01-a/b/c, DF02-a, DF04-a~e, Q03 |
| V2-02 | C06 | 엔진 방어·코드+검토 | 방어 세션(웨이브·시설·돌파), 결과 ledger | DIP-06 §5, DIP-04 공통 | battle/defense/* | DF03-a/b, 결정론(V07 동형) |
| V2-03 | C06 | UX·코드 | 경보 표시·방어 준비(슬롯 배치)·방어 HUD | DIP-09 | ui/defense, render/defense | e2e 첫 방어 |
| V2-04 | C01 | 엔진 데이터·준비+검토 | P02/P03 stage(÷ 게이트·3칸·장갑문·갈림길·드럼통·톱날), 경보 정의(P02 L5 첫 경보 `mandatory:true`, UD-02), 방어 encounter, 시설8·병과5 수치, 나비·펭귄·냥 키트, P02/P03 해금 장면 연결(`feature-unlocked`) | DIP-01, DIP-06 §6, DIP-04 §4.1~4.2 | content/data | compile check |
| V2-05 | C08 | 엔진 경제·코드 | 상점·호출·파견(귀환은 settlement) | DIP-08 §5~6 | domain/economy | GR04-a~c |
| V2-06 | C08 | UX·코드 | 상점·호출·파견 화면 | DIP-09 | ui/panels | e2e |
| V2-07 | C09 | 통합 | V2 통합·회귀 | DIP-10 §6 | e2e | I04, Q03, A201~A212 |
| V2-08 | C05 | 엔진 전투·코드+검토 | P02·P03 전투 메커닉: 적 shield·ice·bomber·cart, 칸 div·3칸 행, 위험물 door·fork·drum·saw | DIP-04 §2(DRUM_*·DOOR_*), §4.1~4.2 | battle/common/enemy·hazard, battle/runner/course | BT02-c/d(해당 kind), V07·V22 회귀 |

## 5. V3 작업 카드 (본편 기능 완성)

| ID | C | 역할·모델 | 목적/범위 | 읽기 | 생성/수정 | 합격 |
|---|---|---|---|---|---|---|
| V3-01 | C05 | 엔진 전투·코드+검토 | 무한 세션·구간 생성·제시/리롤·시너지·정산 | DIP-05 | battle/endless, domain/collection | BT05-a~e |
| V3-02 | C04 | UX·코드 | 카드/유물 선택 UI, 무한 HUD | DIP-09 | ui/endless | e2e |
| V3-03 | C08/C05 | 엔진·코드 | 연구·보장 개발·탄종 8 효과·총기 3·특수병 4 | DIP-08 §4, DIP-04 §7 | domain/growth, battle/common | GR03-a, I08, BT03 확장 |
| V3-04 | C08/C04 | 엔진+UX·코드 | 도감·지난 이야기·CG 공개 | DIP-08 §8, DIP-09 §3~4 | domain/collection, ui/codex | GR05-a, VN05 누출 검사 |
| V3-05 | C01 | 엔진 데이터+서사 공급 | C2/C3 stage·장면·엔딩 변형·딸깍 규칙(stage-set complete)·으뜸 지급·무한 개방 | DIP-01, DIP-08 §7 | content/data | I09, I10 |
| V3-06 | C10 | 엔진+아트 공급 | 납품 binding 전 범위 연결, asset-report(scope별 required 미해소 0)·release-check | DIP-01 §4-4, DIP-09 §4, DIP-10 §4·§7 | tools/content, release-check | AS01-a/b, A310 |
| V3-07 | C10 | 엔진+UX·코드+검토 | 성능·메모리·장시간 측정과 최적화 | DIP-10 §5 | 측정 스크립트 | A311 |
| V3-08 | C09/C10 | 테스트 | 최종 통합 회귀·출시 후보 | DIP-10 §6~7 | — | A312, 42개 추적 PASS/HOLD 판정 |
| V3-09 | C01/C07 | 엔진 데이터·준비+검토 | C1-P04~P06·C1 엔딩 데이터: stage·encounter·적, 이슬(sprite)·영차(newt)·짤랑(puppy) actor/npc·grant 시점, 공학자 NPC 정착, 후반 마을 서비스 매핑(§1.2 끝), 병과 중화기조·정찰조·공병조, 해금 장면(`feature-unlocked`) | DIP-01, DIP-07 §2~5, §1.2 | content/data | compile check, ST01(합성) |
| V3-10 | C05 | 엔진 전투·코드+검토 | C1-P04~P06 메커닉: 적 spitter·poison·splitter·burner, 위험물 pool·rock·fire·shutter, 칸 lucky | DIP-04 §2(LUCKY_*·SPIT_WARN), §4.1~4.2 | battle/common/enemy·hazard, battle/runner/course | BT02-c/d(해당 kind), V07·V22 회귀 |
| V3-11 | C05 | 엔진 전투·코드+검토 | C2 메커닉: 적 leaper·cannon·thief·healer·digger, 위험물 pad·mine·wind·lanes·fog, 복합 정예·겹침은 데이터 조합 회귀 | DIP-04 §4.1~4.2 | battle/common/enemy·hazard, battle/runner/course | BT02-c/d(해당 kind), 겹침 합성 encounter 결정론, V22 |

V1~V3 카드의 공통 필드(금지·반환·재량·검증)는 §0을 따른다. 각 카드의 “상태 전이·알고리즘”은 표의 DIP 절이 정본이다. 카드별 선행·확정 인터페이스·참조·테스트 명령·카드 고유 재량/반환은 아래 §5.1.

### 5.1 V1~V3 카드 보충 필드

공통: 테스트 명령 앞에 `cd squad-next &&`, 마지막에 항상 `npm run verify`. `verify:battle`·`verify:content`·`e2e`는 V0-01이 만드는 스크립트다. 인수 ID의 판정 기준은 DIP-10 §6.1. “합성”은 승인 데이터가 없을 때 엔진을 판정하는 합성 fixture(실데이터 인수는 HOLD로 따로 기록).

| ID | 선행(실행 코드) | 확정 인터페이스(계약) | 참조 함수·데이터 | 테스트 명령 | 카드 고유 재량 / 반환 |
|---|---|---|---|---|---|
| V1-01 | V0-03 | catalog.ts Stage/Encounter/Enemy/Boss/Kit/Special/Actor, SourceRef.status | 준비 세션 레거시 증거 표, `inspect-design-data.mjs campaign-cal`, 승인 runtime 블록 | `npm run verify:content` | 데이터 파일 분할 재량 / 승인 원본에 값이 없으면 지어내지 말고 HOLD |
| V1-02 | V0-05, V0-06 | catalog KitEffect·Hazard·EnemyDef.behavior, battle.ts ResolvedKitEffect·Projection | `battle/common/*`, DIP-04 §4 tick 번호 | `npm run verify:battle && node --test tests/runner.test.mjs tests/determinism-runner.test.mjs` | 내부 자료구조 / 새 효과·위험물 종류 필요 → 계약 변경 요청 |
| V1-03 | V0-09 | state.ts grants·npc, catalog Grant·GrantRule, condition feature/npc facts | `settleRun`, `reconcile` 2~5단계, `applyGrant` | `node --test tests/reconcile.test.mjs tests/settlement.test.mjs` | — / grant key가 01 §3 닫힌 목록 밖이면 반환 |
| V1-04 | V1-03 | query.ts TownView·ServiceView·HubView, catalog services·buildings·visualTiers·locations·townRules, command `service-action` | DIP-07 §3 게이트표, `isPresent` | `node --test tests/village.test.mjs` | — / 서비스 종류 enum 밖 요구 → 반환 |
| V1-05 | V1-04, V0-07 | TownView, AssetPort(DIP-09 §4), UiCommand `service-action` | 레거시 townworld 이식 줄(준비 세션 지정분만) | `npm run e2e -- --grep "V1-05"` | 시각 표현 전부 / TownView에 없는 정보 필요 → 반환 |
| V1-06 | V0-09 | commands `upgrade-track`·`hero-level`·`hero-rank`·`gun-level`·`set-loadout`, query GrowthView·LeveledView·ActionView, catalog GrowthRules·CostTable·CapRule, battle LoadoutSnapshot | `pay`, `scalarAt`, `buildLoadoutSnapshot` | `node --test tests/growth.test.mjs tests/roster.test.mjs` | — / Price 밖 비용 요구 → 반환 |
| V1-07 | V1-06, V0-10 | GrowthView·ActionView(reason 코드) | — | `npm run e2e -- --grep "V1-07"` | 패널 배치 / 명령 결과 표시에 필요한 필드 부족 → 반환 |
| V1-08 | V0-08 | SceneDef(trigger town-pool·latePolicy·stale·priority), Occurrence, HubView.items·mandatory | `createOccurrences`, `townpool.ts`, `unitRoll(…,"pool",day)` | `node --test tests/story.test.mjs tests/townpool.test.mjs` | — / 새 트리거 종류 → 반환 |
| V1-09 | V1-08 | RelationshipRules, metric bond-level, choice effect bond-points, command `plaza-tap`, AmbientLine | `relationship.ts`, reconcile 4·5단계 | `node --test tests/relationship.test.mjs` | — / 점수 외 효과 요구 → 반환 |
| V1-10 | V1-08, V0-08 | SceneView·PendingSceneView, `sceneAdvance`·`replayFrame`, commands `scene-choose`·`ack-grants` | `frameAt`, DIP-03 §5 | `npm run e2e -- --grep "V1-10"` | 연출 표현 / runtime step으로 못 담는 연출 → 반환 |
| V1-11 | V1-01~10 | 전 계약 | DIP-10 §6·§6.1 | `npm run verify && npm run build && npm run e2e` | — / 흐름 상태기계(00 §5.2)와 실제 불일치 → 반환 |
| V2-01 | V1-03 | state.ts AlarmRecord·guard, catalog AlarmDef·DefenseRules(`oddsAt`)·GuardClass·Equipment·Facility·Slot, commands `start-defense`·`auto-defend`·`delegate-defense`·`guard-class-up`·`facility-*`·`equipment-up` | reconcile 3단계, settlement 5d, `penalty`·`buildGuardSnapshot` | `node --test tests/defense.test.mjs` | — / DIP-06 §3에 없는 경합 경우 → 반환 |
| V2-02 | V0-06, V2-01 | battle.ts DefenseConfig·DefenseResult·BattleFactory | `battle/common/*`, `facility.ts` | `npm run verify:battle && node --test tests/defense-session.test.mjs` | 내부 / 시설 효과 6종 밖 요구 → 반환 |
| V2-03 | V2-01, V2-02, V0-07 | DefensePrepView·AlarmView, BattleProjection | DIP-09 §4 builtin 표현 | `npm run e2e -- --grep "V2-03"` | 시각 / view 부족 → 반환 |
| V2-04 | V1-01 | catalog alarms·defenseEncounters·facilities·guardClasses·equipment·kits | `inspect-design-data.mjs raid-d8`·`dr3-config`(레거시 = provisional) | `npm run verify:content` | — / 승인 값 없음 → HOLD |
| V2-05 | V1-06 | catalog Shop·CallPool·DispatchRules·Destination, commands `buy`·`call`·`dispatch`, EconomyView | `pay`·`credit`, `unitRoll` 용도 키 "call"·"dispatch" | `node --test tests/economy.test.mjs` | — / 호출이 소유권을 줘야 하는 요구 → 반환(GR04 위반) |
| V2-06 | V2-05 | EconomyView·ActionView | — | `npm run e2e -- --grep "V2-06"` | 시각 / — |
| V2-07 | V2-01~06, V2-08 | 전 계약 | DIP-10 §6.1 A201~A212 | `npm run verify && npm run build && npm run e2e` | — / 흐름 불일치 → 반환 |
| V2-08 | V1-02 | catalog EnemyBehavior·`ENEMY_PARAM_KEYS`·Cell(div)·Hazard(door·fork·drum·saw), battle.ts Projection·VisualCue | `stepEnemy`, DIP-04 §4 tick 3·4·6·11, 레거시 줄(DIP-04 §4.1~4.2 표의 L 번호만) | `npm run verify:battle && node --test tests/runner.test.mjs tests/enemies.test.mjs tests/hazards.test.mjs` | 내부 자료구조·cue 이름 / 표의 의미와 레거시 사례가 다르면 반환(표가 정본) |
| V3-01 | V0-06 | battle.ts EndlessConfig·EndlessResult, catalog EndlessRules·Card·Relic·Synergy·Mutator, command `start-endless` | `generateSegment`, `offer.ts`, `domain/collection.ts` | `npm run verify:battle && node --test tests/endless.test.mjs` | 내부 / 카드 효과 kind 밖 → 반환 |
| V3-02 | V3-01, V0-07 | BattleProjection(endless), drainCues | — | `npm run e2e -- --grep "V3-02"` | 시각 / 투영 부족 → 반환 |
| V3-03 | V1-02, V1-06 | catalog ResearchNode·Development·Ammo·Gun·Special, commands `research`·`develop` | `growth.ts`, `fire.ts` 탄종 | `node --test tests/growth.test.mjs tests/runner.test.mjs` | — / 개발이 쪽지·소유·인연에 막히는 데이터 → 반환(GR03) |
| V3-04 | V1-10 | CodexView, `replayFrame`, AssetDef.reveal | `collection.ts`, DIP-10 §4 누출 검사 | `node --test tests/collection.test.mjs && npm run e2e -- --grep "V3-04"` | 배치 / 공개 근거 없는 항목 → 반환 |
| V3-05 | V2-04 | StageSet(complete), GrantRule, feature endless | 승인 runtime 블록 | `npm run verify:content` | — / 미승인 반전·후반 캐릭터 → HOLD |
| V3-06 | V0-03 | AssetDef(슬롯 registry), `content/build/asset-report.json` | `compileAssets`, asset-audit | `npm run verify:content -- --profile release --scope V3 && npm run release-check` | — / 납품 스키마 밖 필드 필요 → [아트 총괄] 요청 |
| V3-07 | V3-01~05 | — | DIP-10 §5 절차 | DIP-10 §5 측정 + 실기기 | 최적화 방법(결과 동일 유지) / 구조 변경 필요 → 반환 |
| V3-08 | 전부 | 전 계약 | DIP-10 §6~7 | `npm run verify && npm run build && npm run e2e && npm run release-check` | — / — |
| V3-09 | V2-04 | catalog Stage·Encounter·EnemyDef(params 키 집합)·Actor·NpcDef·GrantRule·GuardClass·Service·Building·VisualTier, SceneTrigger `feature-unlocked` | 승인 runtime 블록, `inspect-design-data.mjs`(공급 행만), §1.2 매핑 | `npm run verify:content` | 데이터 분할 / 승인 없는 분량(P06 길이)·제품 ID(공학자)는 HOLD, 매핑 밖 서비스 → 반환 |
| V3-10 | V2-08 | catalog EnemyBehavior(spitter·poison·splitter·burner)·Hazard(pool·rock·fire·shutter)·Cell(lucky) | V2-08 산출, DIP-04 §2 LUCKY_*·SPIT_WARN | `npm run verify:battle && node --test tests/enemies.test.mjs tests/hazards.test.mjs` | 내부 / 공정 예고 불가 배치(피할 공간 없음)는 발사 보류 규칙으로 처리, 그래도 불가하면 반환 |
| V3-11 | V3-10 | catalog EnemyBehavior(leaper·cannon·thief·healer·digger)·Hazard(pad·mine·wind·lanes·fog) | V2-08·V3-10 산출 | `npm run verify:battle && node --test tests/enemies.test.mjs tests/hazards.test.mjs tests/determinism-runner.test.mjs` | 내부 / 겹침 조합이 tick 순서상 비결정이면 반환 |

## 6. 모델별 프롬프트

### 6.1 코드 모델 — 공통 머리말 (모든 카드 앞에 붙인다)
```
Ssuuks/Webpages 최신 main(또는 지정 선행 PR head)에서 작업한다. 이 작업은 BR-C 신규 제품(squad-next/)의 구현이며,
사용자 착수 승인 범위: <사용자가 승인한 범위를 그대로 적는다>.
읽기 순서: AGENTS.md → squad-next/AGENTS.md → squad/work/base-remaster/br-c-design/README.md → 00-architecture.md →
work-packages.md의 카드 <ID> → 카드가 지정한 DIP 절과 squad-next/src/contracts 파일.
규칙: contracts/·boundaries 테스트·설계 문서는 수정하지 않는다. 수치·장면·캐릭터·stage 번호를 코드에 넣지 않는다(데이터 또는 HOLD).
순수 층에서 Math.random/Date/DOM/storage 금지. 가짜 성공·production mock 금지. 이미지 원본을 열지 않는다(manifest 행만).
squad/ 런타임 import·레거시 저장 접근 금지. 계약이 부족하면 멈추지 말고 PR '요청' 절에 [설계 총괄] 계약 변경 요청을 적고 독립 부분을 계속한다.
완료 조건: 카드의 합격 테스트 + `cd squad-next && npm run verify`. PR 본문 4절(변경 사항/검증(head SHA·명령·개수·미실행)/요청/직접 확인).
직접 머지하지 않는다. 역할명 GitHub 멘션을 쓰지 않는다.
```

### 6.2 카드별 본문 (머리말 뒤에 붙인다)
- **V0-01**: “카드 V0-01을 수행하라. Vite 정확 버전을 고정하고 빌드 산출물에 tests/fixtures가 없음을 검사하는 스크립트를 포함하라. 기능 화면은 만들지 않는다.”
- **V0-03**: “카드 V0-03을 수행하라. DIP-01 §2 runtime 블록 형식과 §4 알고리즘을 그대로 구현하라. 서사 원본에 runtime 블록이 아직 없으면 합성 MD fixture로만 검증하고 실제 데이터 미공급을 PR에 HOLD로 적어라. 레거시 수치는 준비 모델 표의 값만 provisional로 쓴다(UD-01 승인 여부를 PR에 명시).”
- **V0-04**: “카드 V0-04를 수행하라. save.ts의 의미 주석과 DIP-02 §2를 정확히 지켜라. 명령 handler 등록표에서 아직 없는 kind는 unsupported로 거절한다. registerSaveContract를 실제 브라우저 IndexedDB로 실행한 결과를 첨부하라.”
- **V0-05**: “카드 V0-05를 수행하라. 준비 모델이 제공한 레거시 줄 범위와 입출력 사례를 테스트로 먼저 옮긴 뒤 구현하라. 전역 상태를 매개변수로 바꾼 지점을 PR에 표로 적어라.”
- **V0-06**: “카드 V0-06을 수행하라. DIP-04 §4의 tick 순서와 RNG 호출 위치를 주석으로 번호까지 맞춰라. 결정론 하네스(DIP-10 §2)를 함께 만든다.”
- **V0-07**: “카드 V0-07을 수행하라(UX). 투영과 cue만 소비한다. 390×844 스크린샷은 지정된 화면 검증 담당이 확인하므로 너는 Playwright 동작 검사와 hash 불변 검사만 자동화하라.”
- **V0-08**: “카드 V0-08을 수행하라. DIP-03 §3~5 중 before-stage/after-win/grant 트리거와 formal first 세션만 구현한다. 선택 목록·인연·모닥불은 V1이다.”
- **V0-09**: “카드 V0-09를 수행하라. settleRun §4.1 단계 번호를 코드 주석에 맞추고, assertSettlement 오라클의 기대값은 테스트에서 보상표로 직접 계산하라.”
- **V0-10~V0-13**: “카드 <ID>를 수행하라. 00 §5.2 흐름 상태기계를 기준으로 실제 브라우저에서 검증하고 V0 인수 ID별 PASS/HOLD 표를 PR에 남겨라.”
- **V1~V3 카드**: “카드 <ID>를 수행하라. 표의 DIP 절이 알고리즘 정본이다. 데이터가 공급되지 않은 부분은 합성 fixture로 엔진을 검증하고 실제 콘텐츠 인수는 HOLD로 남겨라.”

### 6.3 준비 모델 프롬프트 (레거시 증거 추출)
```
squad/ 레거시 코드는 pin 750602fb368266199fee85a6b9f1f95bf94d0d76 기준으로만 읽는다. 카드 <ID>가 지정한 줄 범위에서
(1) 함수 시그니처와 입력/출력 사례 5개 이상(경계값 포함) (2) 사용하는 상수와 그 값 (3) 전역 상태 의존 목록을
텍스트 표로 추출하라. 코드를 새 제품에 쓰지 않는다. 이미지/픽셀 데이터는 열지 않는다.
결과는 코드 모델 프롬프트에 그대로 붙일 수 있는 Markdown 표로만 낸다.
```

### 6.4 최고 모델 검토 프롬프트 (코드+검토 카드)
```
PR <번호>(카드 <ID>)의 exact head를 검토한다. 기준: br-c-design의 해당 DIP 절과 contracts.
확인: 결정론(RNG 호출 위치·순서, 순수 층 금지 API), 상태 전이 순서, grantKey/멱등, 계약 밖 필드 추가 여부,
하드코딩된 콘텐츠/수치. 발견은 PR 댓글로만(브랜치에 커밋 금지). 설계 변경이 필요하면 [설계 총괄] 반환으로 분류.
```

### 6.5 테스트 세션 프롬프트
```
PR <번호> exact head에서 DIP-10 §1의 해당 층을 실행하고(명령·SHA·개수·실패 원문), 카드 합격 기준별 PASS/FAIL/HOLD 표를
PR 댓글로 남긴다. todo/skip은 PASS로 세지 않는다. 남의 브랜치에 커밋하지 않는다.
```

### 6.6 ChatGPT 채팅 세션 프롬프트 (저장소 연결·커밋·PR)
ChatGPT 채팅은 저장소 읽기·편집·커밋·PR이 가능하다(사용자 확인, 2026-12-11). 다른 실행 도구와 같은 카드·단위를 같은 규칙으로 맡는다. 셸 실행 여부는 환경마다 다르므로 **완료 판정은 직접 실행 결과 또는 그 head의 CI 결과**다.
```
너는 BR-C 신규 제품(squad-next)의 [엔진|UX] 구현 세션이다. 저장소 Ssuuks/Webpages에 직접 커밋하고 PR을 연다.
사용자 착수 승인 범위: <그대로 적는다>. 기준: 최신 main SHA(또는 지정 선행 PR head)를 PR 본문 첫 줄에 적는다.
브랜치: chat/<engine|ux>-br-c-<카드 또는 단위 ID 소문자>. 같은 단위를 다른 세션이 맡고 있으면(열린 PR 제목) 시작하지 않는다.
읽기: AGENTS.md → squad-next/AGENTS.md → br-c-design/work-packages.md §0·§7 → 카드/단위가 지정한 DIP 절과 계약 파일만.
범위: 카드 <ID> / 단위 <U..>의 출력 파일만 만들거나 고친다. src/contracts/**·tests/boundaries.test.mjs·br-c-design/** 수정 금지
(부족하면 PR '요청'에 [설계 총괄] 계약 변경 요청을 적고 독립 부분을 계속). 새 런타임 의존 금지. 수치·장면·캐릭터 id 하드코딩 금지.
순서: 합격 사례를 tests/*.test.mjs로 먼저 커밋 → 구현 커밋. 실행할 수 있으면 `cd squad-next && npm ci && npm run verify`,
없으면 PR의 squad-next-contracts CI 결과를 기다려 실패 원문을 보고 고친다. CI 결과 전에는 '완료'라고 쓰지 않는다(HOLD).
PR: 제목 `[엔진] BR-C <ID>`, 본문 4절(변경 사항/검증(head SHA·명령 또는 CI run·결과 수·미실행)/요청/직접 확인).
직접 머지 금지. 역할명 GitHub 멘션 금지. 이미지 원본 열람 금지(에셋은 inspect-design-data.mjs art-* 행만).
끝 보고: PR 링크, CI 결과, HOLD, 다음 세션에 넣을 프롬프트(§7.6 꼴).
```
**대체(패킷) 방식** — 저장소 연결이 끊겼거나 문맥 한도로 파일을 직접 다룰 수 없을 때만: 출력 경로·계약 발췌·DIP 절·테스트 전문을 붙여 파일 전문을 `=== <경로> ===` 꼴로 받고, 저장소 실행 가능한 세션이 적용·실행한다. 두 번 고쳐도 실패하면 그 단위는 저장소 세션으로 넘긴다.

## 7. 실행 도구 배정과 병행 운영

사용자 방향(2026-12-11): 구현은 Claude Code · Codex · ChatGPT 채팅(무료 플랜 고추론 설정 포함)을 함께 쓴다. 세 도구 모두 저장소 연결·커밋·PR이 가능하다. 원칙: **어느 카드도 특정 도구를 선행 조건으로 삼지 않는다**(AGENTS.md: X-T4 전 Codex/Claude Code 필수 절차 금지). 같은 카드의 구현과 검토는 서로 다른 세션. 완료는 exact head의 `npm run verify`(직접 실행 또는 CI) 결과로만 판정한다. 무료 플랜의 사용량·문맥 한도는 이 설계가 보장하지 않는다 — 단위를 작게 나눠 끊겨도 같은 브랜치에서 이어 간다.

### 7.1 능력 구분과 맡길 일

| 실행 도구 | 능력(가정) | 잘 맞는 일 | 맡기지 않을 일 |
|---|---|---|---|
| Claude Code(클라우드 세션) | 저장소, 셸, `npm`·Playwright(사전 설치 Chromium), GitHub REST로 PR | 골격·빌드·CI, IDB·브라우저·e2e, 앱 파이프라인·루프, 통합, 성능 측정, 검토, 계약 변경(설계 총괄) | — |
| Codex | 저장소, 샌드박스 셸, PR | 다파일 순수 구현(전투 공통·세션), 테스트 작성, 결정론 하네스 반복 실행 | 실기기·화면 시각 판정 |
| ChatGPT 채팅(저장소 연결, 무료 고추론 포함) | 저장소 읽기·편집·커밋·PR. 셸은 환경에 따라 다름 → 검증은 CI | 순수 함수 단위(§7.4), 데이터 파일 초안, 문서·계약 대조 리뷰 | 브라우저·IDB·성능처럼 실행해야 아는 일의 최종 판정, 여러 층을 한 번에 잇는 큰 카드 |
| 테스트 세션 / CI | exact head 실행 | DIP-10 층 판정(§6.5), 독립 검수 | 남의 브랜치 커밋 |

### 7.2 병행 가능한 일

**(a) 지금 바로 — 코드가 아니어서 구현 착수 승인과 무관**

| 일 | 담당 | 산출 | 풀리는 것 |
|---|---|---|---|
| ~~설계 승인·UD-01~08 결정~~ ✔ 2026-12-11(decisions §2) → **구현 착수 승인 범위 지정**(BR-C-DELIVERY-PLAN §0.1) | 사용자 | 착수 승인 기록 | §7.2(b) 전부 |
| V0 납품 binding: #248로 23 중 승인 17(asset 5·fallback 12). 남은 HOLD 6(표지판·분대·졸개·뭉치 전투체·보스 normal 필수 5, 보스 rage 선택)의 채택 또는 APPROVED_FALLBACK, 해석 3건(DIP-09 §4, UD-05로 승인) 반영 | 아트 총괄 | `ART-DELIVERY.json` PR | V0 release, V18/V19 |
| 프롤로그·join_mungchi runtime 블록과 승인 기록(DIP-01 §2 꼴) | 서사 총괄(단일 진입점 경유) | 소유 원본 PR | V01/V18, V0-08 실데이터 |
| 해금 설명 장면(`feature-unlocked` 트리거) runtime 블록 — #246 P01~04 해금 대사가 첫 입력 | 서사 총괄 | 소유 원본 PR | V1-03·V2-04·V3-09 실데이터 |
| 레거시 증거 표(L1/L2 stage·encounter·enemy·boss, mungchi 키트, starsFor/coinsFor/dps 줄) | 준비 세션(읽기 전용) | 텍스트 표(이슈 또는 PR 댓글) | V0-03 데이터, V0-05 테스트 |
| V0 수치 승인(HL01) | 사용자·밸런스 | provisional → approved | V0 release |

**(b) 구현 착수 승인 후 — 동시에 돌릴 수 있는 묶음(출력 파일이 겹치지 않음)**

| 시점 | 동시에 진행 | 근거 |
|---|---|---|
| 착수 즉시 | V0-01 골격 · B 레인 순수 단위(U09·U08·U03·U04) · V0-05 전투 공통 | 계약이 고정돼 있고, 순수 층은 지금 패키지(tsc + node:test)만으로 검증된다. V0-01만 `package.json`·CI를 바꾼다 |
| V0-01 머지 후 | V0-03 컴파일러 · V0-04 저장/파이프라인 · V0-06 Runner · V0-07 전투 화면 | 빌드·Playwright가 필요해지는 시점 |
| V0-04 머지 후 | V0-08 앱 연결 · V0-09 앱 연결(U09 산출물을 handler에 등록) | 파이프라인·IDB 필요 |
| V0-06 + V0-07 + V0-08 + V0-09 | V0-10 수직 통합 → V0-11 → V0-12 | 실제 흐름 |
| 항상 병렬 | 검토 세션(V0-06·V0-09·계약 변경 PR), 테스트 세션(각 PR head) | 구현과 다른 세션 |

**충돌 규칙**: 단위·카드는 시작할 때 초안 PR(제목 `[엔진] BR-C <ID>`)로 선점한다. 같은 파일을 두 세션이 동시에 바꾸지 않는다. 공유 지점은 한 줄 추가만 한다 — `app/handlers.ts` 등록표(kind당 한 줄, 그 kind의 카드가 추가), `content/data/*.json`(섹션별 파일), `package.json`·CI(V0-01과 테스트 담당만). 뒤에 머지되는 쪽이 최신 main을 합친다(강제 푸시 금지).

### 7.3 V0 레인 (권장 배정)

| 레인 | 역할 | 권장 도구 | 순서 |
|---|---|---|---|
| A 골격·상태·통합 | 엔진 | Claude Code | V0-01 → V0-04 → V0-03 연결 → V0-10 → V0-11 |
| B 순수 단위 | 엔진 | ChatGPT 채팅(무료 고추론) | U09-grants → U09-reward → U09-facts → U09-loadout → U09-settle → U09-reconcile → U08-occ → U08-session → U08-assets → U03-ids → U03-block → U03-assets → U04-handlers → U04-discard |
| C 전투 | 엔진(전투) | Codex | V0-05(U05-* 포함) → V0-06 → 결정론 하네스 |
| D 화면 | UX | Claude Code(다른 세션) 또는 Codex | V0-07 → V0-08 장면 플레이어 UI → V0-10 화면 |
| 검토 | 설계 총괄 대리 | A~D와 다른 도구·세션 | V0-06·V0-09 검토(§6.4), 계약 변경 요청 처리 |
| 테스트 | 테스트 | 별도 세션 + CI | 각 PR head 판정(§6.5) → V0-12 → V0-13 |

C 레인이 밀리면 U05-* 단위를 B 레인으로 넘길 수 있다(같은 단위를 두 레인이 동시에 하지 않는다).

### 7.4 순수 단위(unit) 목록 — 테스트 먼저

각 단위 = 출력 파일 1~2개 + 그 단위 테스트 1개 = 작은 PR 1개(또는 같은 레인 브랜치의 커밋 묶음). 테스트를 먼저 커밋한다. 적용된 head의 `npm run verify` 결과로만 완료를 판정한다.

| 단위 | 카드 | 출력 | 읽을 것 |
|---|---|---|---|
| U05-move | V0-05 | battle/common/move.ts (+ tests/move.test.mjs) | DIP-04 §2·§4-1, 레거시 증거(core.js L105~150) |
| U05-fire | V0-05 | battle/common/fire.ts(squadDps·volley 분배·탄 이동/명중, 탄종 none) | DIP-04 §4-10~11·§7, battle.ts LoadoutSnapshot, math.ts 시그니처 |
| U05-enemy | V0-05 | battle/common/enemy.ts(V0 데이터가 쓰는 행동만 — 나머지 behavior는 `unsupported` 거절이 아니라 카드 V1-02/V2-08/V3-10/V3-11에서 추가) | DIP-04 §4-6·§4.1, catalog EnemyDef·`ENEMY_PARAM_KEYS`, 레거시 증거 |
| U05-boss | V0-05 | battle/common/boss.ts | DIP-04 §5, catalog BossDef, 상수 표 |
| U05-kit | V0-05 | battle/common/kit.ts(damage-mul, gate-add-mul + 합성 규칙) | DIP-04 §6, ResolvedKitEffect |
| U05-stars | V0-05 | battle/common/stars.ts | DIP-02 §4.3 |
| U03-block | V0-03 | tools/content/lib/runtime-block.mjs(MD runtime 블록 추출·검증) | DIP-01 §2~4, 합성 MD 사례 |
| U03-ids | V0-03 | tools/content/lib/ids.mjs(catalogId = ENGINE_RULES_VERSION + catalog 해시, sourceDigest) | DIP-01 §4-8, determinism.ts 시그니처 |
| U03-assets | V0-03 | tools/content/lib/assets.mjs `compileAssets`(합성 delivery fixture) | DIP-01 §4-4, 01 §7, catalog.ts AssetDef, 납품 스키마 |
| U09-grants | V0-09 | domain/grants.ts | 01 §3, DIP-02 §1, state.ts |
| U09-reward | V0-09 | domain/settlement.ts 중 보상·별 기록 함수 | DIP-02 §4.1~4.2, RewardTable |
| U09-settle | V0-09 | domain/settlement.ts `settleRun` | DIP-02 §4.1 전체(단계 번호 주석), U09-grants·U09-reward 시그니처 |
| U09-reconcile | V0-09 | domain/reconcile.ts(1~2단계 + 3~5는 주입 함수) | DIP-02 §5 |
| U09-facts | V0-09 | domain/facts.ts `buildFactReader`(이름 충돌 방지: condition.factsOf와 다름) | 01 §4, condition.ts |
| U09-loadout | V0-09 | domain/roster.ts `buildLoadoutSnapshot` | DIP-08 §3, battle.ts |
| U08-occ | V0-08 | domain/story/triggers.ts `createOccurrences` | DIP-03 §3~4, 01 §1.1 |
| U08-session | V0-08 | domain/story/session.ts(start/advance/choose/skip/complete/cancel-start) | DIP-03 §5 |
| U08-assets | V0-08 | content/assets.ts `resolveAsset`(합성 registry) | DIP-01 §5, ports.ts ResolvedAsset, DIP-09 §4 |
| U04-handlers | V0-04 | app/handlers.ts 등록표(미구현 kind → unsupported) | commands.ts, 00 §5.3 |
| U04-discard | V0-04 | domain/discard.ts `discardActive(game, active, catalog): {game, discarded}` 순수 함수(+ tests/version-boundary.test.mjs; app/ops.ts는 이 함수를 부르는 한 줄) | DIP-02 §3.1, state.ts Active, DIP-03 §5 op:scene-complete |

V1~V3도 같은 규칙: `domain/*`·`battle/common/*`·`battle/<mode>/segment|offer|facility`·`content/*` 순수 파일은 단위로, `app/*`·`platform/*`·`render/*`·`ui/*` 연결·브라우저 확인·성능은 셸 실행 가능한 세션으로. 단위 ID `U<카드 번호>-<이름>`을 PR 제목·`## 변경 사항`에 적는다.

### 7.5 권장 환경 · 모델 등급 · 추론 강도

모델 이름은 저장소에 적지 않는다(등급만). 등급: **최상위**(가장 강한 추론 모델), **코드**(코드 특화·표준 모델), **경량**(빠르고 싼 모델), **무료 고추론**(ChatGPT 무료 플랜의 고추론 설정).

| 작업 종류 | 예 | 환경 | 모델 등급 | 추론 강도 |
|---|---|---|---|---|
| 저장·명령 파이프라인·정산·reconcile | V0-04, V0-09 앱 연결, U09-settle/reconcile | 셸 실행(IndexedDB는 Playwright) | 최상위 | 높음 |
| 전투 결정론·tick 순서·세션 | V0-05 조립, V0-06 | 셸(하네스 반복 실행) | 최상위 또는 코드 + 최상위 검토 | 높음 |
| 순수 단위 | §7.4 표 | 저장소 연결이면 충분(CI로 검증) | 무료 고추론 또는 코드 | 높음 |
| 컴파일러·데이터 연결 | V0-03, U03-* | 셸(`compile --check`) | 코드 | 중간 |
| 골격·빌드·CI | V0-01 | 셸 | 코드 | 중간 |
| 화면·Canvas·입력·장면 플레이어 | V0-07, V0-08 UI | 셸 + Playwright(390×844) | 코드 | 중간 |
| 통합·실패 주입 | V0-10, V0-12 | 셸 + Playwright | 코드(통합 판단은 최상위 검토) | 중간~높음 |
| 레거시 증거 추출·데이터 초안 | 준비(§6.3) | 저장소 읽기 + `inspect-design-data.mjs` | 경량 | 낮음 |
| 검토 | §6.4 | 저장소 읽기 | 최상위(구현과 다른 도구·세션) | 높음 |
| 독립 검수 | V0-13 | 셸 + Playwright + 실기기(사람) | 코드 | 중간 |
| 계약 변경 | decisions §3 | 셸 | 최상위 | 높음 |

환경 공통: Node 22.16 이상, `cd squad-next && npm ci`(의존: zod·typescript, V0-01 뒤 vite·@playwright/test 정확 버전). 클라우드 세션은 기본 패키지 레지스트리 접근이면 충분하고 외부 호스트를 더 열 필요가 없다. Playwright는 세션에 설치된 Chromium을 쓴다(재설치 금지).

### 7.6 다음 세션 시작 프롬프트 (설계 확정 후, 2026-12-11)

상세설계는 사용자 승인으로 확정·종료되었다. 아래 프롬프트는 **사용자가 구현 착수를 승인한 뒤** 각 세션에 그대로 넣는다. `<범위>`에는 승인된 카드·단위를 그대로 적는다(예: “V0 전체”). 착수 승인 전에는 (a) 표의 비코드 일만 한다.

- **레인 A(엔진, 셸 실행 세션)**: “AGENTS.md와 br-c-design work-packages §0·§1.1·§6.1을 읽고 승인 범위 `<범위>` 안에서 카드 V0-01을 수행하라. 머지되면 V0-04(U04-handlers·U04-discard 포함)를 이어 하라(이어 쌓기 허용, 본문 첫 줄에 선행 PR). 버전 간 변환·마이그레이션 코드는 만들지 않는다(UD-03). 끝 보고에 레인 B·C·D가 쓸 수 있게 된 것(빌드·Playwright·handlers 등록표)과 다음 카드를 적어라.”
- **레인 B(엔진 순수 단위, 저장소 연결 채팅 세션)**: “work-packages §6.6 프롬프트 + §7.3 레인 B 순서의 첫 미착수 단위 하나를 수행하라(승인 범위 `<범위>`). 단위마다 PR 하나, 테스트 먼저. 검증은 그 head의 CI(`squad-next-contracts`) 결과로 적는다. 끝 보고에 다음 단위 ID와 남은 목록.”
- **레인 C(엔진 전투, 셸 실행 세션)**: “§6.1 머리말 + 카드 V0-05 → V0-06을 수행하라. 적·위험물 의미는 DIP-04 §4.1~4.2 표가 정본이고 params 키는 계약 `ENEMY_PARAM_KEYS`가 강제한다. 레거시 증거 표가 없으면 DIP-04 상수표·합성 fixture로 진행하고 증거 대기를 HOLD로 적어라. V0 뒤 순서: V1-02 → V2-08 → V3-10 → V3-11.”
- **레인 D(UX)**: “§6.1 머리말 + 카드 V0-07을 수행하라(V0-01 머지 후). 투영과 cue만 소비하고, 에셋은 AssetPort builtin 표현(DIP-09 §4)으로 완결하라. 이미지 원본은 열지 않는다. 부팅 화면은 DIP-09 §7 표(other-version·discarded 안내 포함).”
- **검토 세션**: “§6.4 프롬프트로 PR #<n>(카드 <ID>)의 exact head를 검토하라. 계약 위반·결정론·정산 순서·변환 코드 유입(UD-03 위반)을 우선하고 결과는 PR 댓글로만 남겨라.”
- **테스트 세션**: “§6.5 프롬프트로 열린 BR-C 구현 PR들의 head를 판정하라. 실행 못 한 필수 항목은 HOLD로 적는다.”
- **준비 세션(읽기 전용)**: “§6.3 프롬프트로 V0-03·V0-05에 필요한 레거시 증거 표(DIP-04 §2·§4.1의 상수와 사례)를 만들어 이슈 `[엔진 요청] BR-C V0 레거시 증거`에 올려라. 코드·문서는 바꾸지 않는다.”
- **아트 총괄**: “최신 main의 ART-PIPELINE·ART-HANDOFF-CONTRACT와 br-c-design work-packages §8.2를 읽고, 그 표의 V0 행(남은 HOLD 6의 binding)부터 ART-DELIVERY.json PR로 공급하라. 해석 3건과 선택 필드 `render.hitArea`는 UD-05로 승인된 설계대로 반영한다. 개발 모델에는 manifest 행과 도구 검증 결과만 넘긴다.”
- **서사 총괄**: “AGENTS.md 0절대로 BR4-NARRATIVE-INDEX에서 시작해 br-c-design work-packages §8.1의 V0 행(프롤로그·join_mungchi runtime 블록)부터, 이어서 `feature-unlocked` 해금 장면 블록(#246 대사 기반)을 소유 원본 PR로 공급하라. 대사·설정은 바꾸지 않고 신규 사실을 확정하지 않는다.”

### 7.7 기록 규칙

- PR 본문 `## 검증`에 “구현 도구 / 실행 근거(직접 실행 또는 CI run) / head SHA / 명령 / 결과 수”를 적는다. 실행 근거 없는 항목은 HOLD.
- 단위 산출물이 계약 타입 밖의 필드·새 의존·하드코딩 수치를 넣었으면 검토 세션이 거절하고 같은 단위를 다시 맡긴다(다른 단위 경계를 넘어 고쳐 넣지 않는다).
- 같은 단위를 두 세션에 동시에 맡기지 않는다(초안 PR로 선점). 끊긴 단위는 같은 브랜치에서 이어 간다.

## 8. 서사·아트 총괄 공급 요구 (구현과 병행, 소유 원본의 승인 게이트를 따른다)

엔진은 아래가 없어도 합성 fixture로 카드를 진행한다. 공급이 오면 코드 변경 없이 데이터로 반영된다(DIP-01 §9). 형식: 서사 = DIP-01 §2 runtime 블록 + 승인 기록, 아트 = 납품 계약 v1(#242, UD-05)의 demand/asset/binding 행.

### 8.1 서사 총괄

| 단계 | 공급 | 형식·위치 | 풀리는 인수 |
|---|---|---|---|
| V0 | 프롤로그(P01 L1 before-stage), join_mungchi(after-win) runtime 블록 | 소유 원본 MD의 `runtime` 블록 | V01, V18, I01 |
| V1 | P01 L5 모루·L10 보리·L15 마을 장면, 일상(town-pool)·반응(ambient), 인연·모닥불 승격분, **해금 설명 장면**(`feature-unlocked`: 마을·성장·편성 등 P01 해금 — #246 대사가 첫 입력) | 〃 | I02, I03, I05, A101~A112 |
| V2 | P02 L5 첫 경보 장면(alarm created/resolved, raid_form)·촌장, P02·P03 사건, 방어·상점·호출·파견 해금 설명 장면 | 〃 | I04, A201~A212 |
| V3 | C1-P04~P06·C1 엔딩(공학자 정착), C2 전 월드·엔딩 변형(으뜸·딸깍), 무한·연구·개발 해금 설명 장면, 55 인연 장면 매핑 | 〃(P06 분량·C2 분량은 HOLD 해제 후) | I06~I10, A301~A307 |

### 8.2 아트 총괄

| 단계 | 공급 | 형식 | 풀리는 인수 |
|---|---|---|---|
| V0 | #248로 V0 23 중 17 승인(뭉치 초상·배경 4 asset, 프롤로그 CG portrait_text·게이트·탄·vfx·HUD neutral). 남은 HOLD 6의 binding: `prop.c1-p01.sign`·`battle.ally.soldier.default`·`battle.foe.grunt.default`·`battle.hero.mungchi.default`·`battle.boss.basic.normal`(필수), `battle.boss.basic.rage`(선택). 선택 `render.hitArea`(충돌 정렬 확인용) | ART-DELIVERY.json | V18, V19, V0 release |
| V1 | P01 배경·초상(모루·보리)·마을 건물/NPC·서비스 아이콘·fire-gate/crate/cage/medic 스프라이트 | 〃 | A101~A112, V1 release |
| V2 | P02·P03 배경, shield·ice·bomber·cart·door·fork·drum·saw·방어 시설8·병과5 스프라이트, 경보·방어 HUD | 〃 | A201~A212 |
| V3 | C1-P04~P06·C2 월드 배경, spitter·poison·splitter·burner·leaper·cannon·thief·healer·digger, pool·rock·fire·shutter·lucky·pad·mine·wind·lanes·fog, CG·도감 공개분(visibilityRef), 무한 카드·유물 아이콘 | 〃 | A301~A310 |

- **#250 이후 확인(main ea19e31).** 후반 적·장애물·위험물 demand가 등록됐다: V1 runner·brute·wall·shot-gate·crate·cage, V2 shield·ice·armored-door, V3 suicide(bomber)·cart·spit·contaminated(poison)·split·fire(burner)·drum·drum-roll·saw·boulder·poison-pool·fire·shutter. 전부 계약 종류에 대응한다(DIP-09 §4 고정 슬롯 표, 계약 변경 없음).
- **[아트 총괄] 요청 2건.** (1) 단계 정합: 제품 V2는 P02 첫 방어와 **P03 자동 연계**까지다(BR-C-DELIVERY-PLAN §1.1 마일스톤 표, 위 V2-04·V2-08). manifest는 P03 전투 슬롯(suicide·cart·drum·drum-roll·saw)과 P03 CG를 V3로 두었다. V2 release에서 P03을 그림으로 보이려면 이 슬롯들의 scope를 V2로 옮겨야 한다. 옮기지 않으면 V2는 neutral 도형으로 출시 가능하다(필수 판정 대상 아님). (2) demand 미등록 종류: gate div(V2), fork(V2), lucky·lanes·pad·mine·wind·fog(V3) — 등록 전에는 neutral.

수치(밸런스)는 서사·아트 공급이 아니다: provisional 값은 개발 빌드에서 쓰고(UD-01), 승인은 사용자·밸런스 검토(HL01)가 단계별 release 전에 한다.

## 9. 백로그 (P2 — 설계 확정 범위 밖, 필요 시 decisions §3 절차로)

- 레거시 보조 기능(UD-08 제외): 3패 지원 병력, 방어 소모품·침식 흔적·잠든 주민, 숙소 꾸미기 인연 보너스, 무한 각성/숙련.
- 상시 자동 위임 설정(UD-07은 경보별 수동만).
- 클라우드 동기화·정상 저장 내보내기(DIP-02 §9), PWA/SW 등록(00 §8).
- 생성형 campaign encounter(`campaign-v1`, DIP-04 §9) — 승인 스테이지가 authored로 충분하면 불필요.
- lucky·드럼·문 상수의 데이터화(현재 DIP-04 §2 엔진 상수 — 밸런스 승인 시 계약 변경).
- 해금 장면과 notice의 표시 세부(UX 재량 범위 안에서 개선).

