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

**검증(공통)**: `cd squad-next && npm run verify`(tsc + node:test) 필수. 카드의 추가 명령. PR 본문에 head SHA, 명령, 결과 수, 미실행 항목(HOLD/DEFERRED)을 적는다. todo/skip은 PASS가 아니다.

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
V2:  V2-01(방어 도메인) ∥ V2-02(방어 세션) ∥ V2-04(데이터) ∥ V2-05(경제) → V2-03(방어 UI), V2-06(경제 UI) → V2-07
V3:  V3-01(무한) → V3-02(무한 UI);  V3-03(연구·개발·무기 전체) ;  V3-04(도감·다시보기) ;  V3-05(C2/C3 데이터·엔딩)
     V3-06(에셋 채택·release check) ; V3-07(성능·장시간) → V3-08(최종 인수)
```
같은 열의 `∥`는 병렬 가능(파일이 겹치지 않음). 화살표는 인터페이스가 아니라 **실행 코드**가 필요할 때만 걸었다 — 인터페이스는 계약으로 이미 고정되어, 선행이 머지되기 전에도 합성 fixture로 개발·테스트할 수 있다(이어 쌓기).

모델 배정: **코드** = 코드 모델 단독, **코드+검토** = 코드 모델 구현 후 최고 모델 리뷰(판단 개입 지점 명시), **준비** = 준비 모델이 레거시 증거(줄 범위·입출력 사례)를 텍스트로 추출해 코드 모델에 전달. 실행 도구(Claude Code · Codex · ChatGPT 채팅 — 무료 고추론 설정 포함) 배정과 채팅 단위 분할은 [§7](#7-실행-도구-배정--claude-code--codex--chatgpt-채팅).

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
- 읽기: DIP-01 전부, 01 §5, `catalog.ts`, `tests/fixtures/catalog-fixture.mjs`; 레거시 수치는 준비 모델이 추출한 표(roster.js HEROES.mungchi, core.js starsFor/coinsFor/dps 줄)만.
- 생성: `tools/content/compile.mjs`, `tools/content/lib/*.mjs`, `tools/content/asset-audit.mjs`, `content/data/*.json`, `content/sources.json`, `tests/content-compiler.test.mjs`(합성 MD fixture: DT01-a~e, AS01-a, Q07).
- 고정 인터페이스: 출력은 `parseCatalog`를 통과하는 JSON, `catalog.lock.json` 형식(DIP-01 §4 9단계).
- 데이터 규칙: 레거시 유래 값은 `status:"provisional"` + dev profile(UD-01 승인 전에는 fixture로만 검증하고 실제 데이터 파일은 HOLD 표기).
- 합격: 컴파일러 테스트 전부, `compile --check` 재현성, release profile에서 provisional 거부. 프롤로그/join_mungchi runtime 블록 미공급 시 “approved-without-runtime” 보고가 나오고 V01/V18 HOLD 기록.
- 재량: MD 파싱 구현(YAML 파서 라이브러리 추가는 devDependency만, 정확 버전 고정).
- 반환: 서사 원본 블록 구조가 DIP-01 §2와 달라 매핑 불가할 때.

### V0-04 IDB 저장소·새 게임·명령 파이프라인 골격 (C02 · 엔진(상태) · 코드)
- 목적: DIP-02 §2 어댑터, §3 새 게임, 00 §5.3 파이프라인(handler 등록표, 직렬 큐, 캐시, subscribe), 부팅 상태(00 §5.1).
- 읽기: DIP-02 §1~3, §6, 00 §5.1/5.3, `state.ts`, `save.ts`, `commands.ts`, `query.ts`(BootState/GameApplication), `tests/save-contract.suite.mjs`.
- 생성: `platform/idb-repository.ts`, `platform/entropy.ts`, `app/application.ts`, `app/ops.ts`(new-game만), `app/handlers.ts`(등록표: 미구현 kind → `unsupported`), `tests/app-pipeline.test.mjs`(가짜 repository는 tests/ 안에만), e2e `save-contract` 브라우저 실행.
- 상태 전이: revision+1/epoch 고정, takeOver, stale/storage-error 처리(00 §5.3 11).
- 합격: `registerSaveContract` 브라우저 PASS, 파이프라인 단위(재전송 replay, stale, busy, storage-error 무변경), 구 키 무접근.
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
- 생성: `render/battle/*`, `render/atlas/*`(V0에 필요한 것만), `ui/battle-hud/*`, `platform/input.ts`, `platform/audio.ts`, `app/loop.ts`(00 §5.4 — 엔진과 공동, 루프 규칙 변경 금지).
- 합격: 390×844 Playwright에서 이동/사격/게이트 표시, V09/V10 Node 검사, 렌더가 snapshot hash 불변.
- 재량: 시각 표현 전부. 반환: 투영에 없는 정보가 필요할 때(계약 변경 요청).

### V0-08 장면 실행 최소 + 장면 플레이어 (C03 · 엔진(콘텐츠) + C04 · UX · 코드)
- 목적: DIP-03 §3(before-stage/after-win/grant 트리거), §4(필수 큐), §5(start/advance/skip/choose/complete, formal first만), `app/scene-controller.ts`, `ui/scene-player/*`(DIP-09 §3).
- 생성: `domain/story/{triggers,session}.ts`, `domain/facts.ts`, `app/scene-controller.ts`, `ui/scene-player/*`, `tests/story.test.mjs`.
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
| V1-03 | C02/C08 | 엔진 상태·코드 | npc grants, grant rules(별50), feature latch 알림, 마일스톤 트리거 장면 | DIP-02 §5, DIP-07 §2, DIP-08 §7 | domain/grants·reconcile·roster | ST01-a/b, ST04-a, I05(합성) |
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
| V2-01 | C06 | 엔진 방어·코드+검토 | 경보 생성/만료/3경로/실패 효과, 수비대·시설·장비 명령, guard snapshot | DIP-06 §2~4 | domain/defense | DF01-a/b, DF02-a, DF04-a~d, Q03 |
| V2-02 | C06 | 엔진 방어·코드+검토 | 방어 세션(웨이브·시설·돌파), 결과 ledger | DIP-06 §5, DIP-04 공통 | battle/defense/* | DF03-a/b, 결정론(V07 동형) |
| V2-03 | C06 | UX·코드 | 경보 표시·방어 준비(슬롯 배치)·방어 HUD | DIP-09 | ui/defense, render/defense | e2e 첫 방어 |
| V2-04 | C01 | 엔진 데이터·준비+검토 | P02/P03 stage(÷ 게이트), 경보 정의(UD-02), 방어 encounter, 시설8·병과5 수치, 나비·펭귄·냥 키트 | DIP-01, DIP-06 §6 | content/data | compile check |
| V2-05 | C08 | 엔진 경제·코드 | 상점·호출·파견(귀환은 settlement) | DIP-08 §5~6 | domain/economy | GR04-a~c |
| V2-06 | C08 | UX·코드 | 상점·호출·파견 화면 | DIP-09 | ui/panels | e2e |
| V2-07 | C09 | 통합 | V2 통합·회귀 | DIP-10 §6 | e2e | I04, Q03, A201~A212 |

## 5. V3 작업 카드 (본편 기능 완성)

| ID | C | 역할·모델 | 목적/범위 | 읽기 | 생성/수정 | 합격 |
|---|---|---|---|---|---|---|
| V3-01 | C05 | 엔진 전투·코드+검토 | 무한 세션·구간 생성·제시/리롤·시너지·정산 | DIP-05 | battle/endless, domain/collection | BT05-a~e |
| V3-02 | C04 | UX·코드 | 카드/유물 선택 UI, 무한 HUD | DIP-09 | ui/endless | e2e |
| V3-03 | C08/C05 | 엔진·코드 | 연구·보장 개발·탄종 8 효과·총기 3·특수병 4 | DIP-08 §4, DIP-04 §7 | domain/growth, battle/common | GR03-a, I08, BT03 확장 |
| V3-04 | C08/C04 | 엔진+UX·코드 | 도감·지난 이야기·CG 공개 | DIP-08 §8, DIP-09 §3~4 | domain/collection, ui/codex | GR05-a, VN05 누출 검사 |
| V3-05 | C01 | 엔진 데이터+서사 공급 | C2/C3 stage·장면·엔딩 변형·딸깍 규칙(stage-set complete)·으뜸 지급·무한 개방 | DIP-01, DIP-08 §7 | content/data | I09, I10 |
| V3-06 | C10 | 엔진+아트 공급 | 채택 manifest 연결, 필수 사용처 보고, release-check | DIP-09 §4, DIP-10 §7 | tools/content, release-check | AS01-b, A310 |
| V3-07 | C10 | 엔진+UX·코드+검토 | 성능·메모리·장시간 측정과 최적화 | DIP-10 §5 | 측정 스크립트 | A311 |
| V3-08 | C09/C10 | 테스트 | 최종 통합 회귀·출시 후보 | DIP-10 §6~7 | — | A312, 42개 추적 PASS/HOLD 판정 |

V1~V3 카드의 공통 필드(금지·반환·재량·검증)는 §0을 따른다. 각 카드의 “상태 전이·알고리즘”은 표의 DIP 절이 정본이다.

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

### 6.6 ChatGPT 채팅 단위 패킷 프롬프트 (저장소·셸 없이 구현, §7.3)
```
너는 BR-C 신규 제품(squad-next)의 단위 구현자다. 저장소와 셸은 없다고 가정한다. 아래 붙인 자료만 근거로 쓴다.
[붙인 자료] 1) 단위 ID와 출력 파일 경로 2) 고정 계약 발췌(타입·함수 시그니처) 3) DIP 해당 절 원문 4) (있으면) 레거시 증거 표
5) 이 단위의 테스트 파일 전문(또는 테스트 사례 표) 6) 이미 있는 보조 함수 시그니처.
규칙: 출력 파일 경로 밖의 파일을 만들거나 바꾸지 않는다. 새 패키지를 쓰지 않는다. 순수 층이면 Math.random/Date/DOM/storage/타이머 금지.
계약 타입을 바꾸지 않는다(부족하면 구현을 멈추지 말고 끝에 "[설계 총괄] 계약 변경 요청"으로 적는다). 수치·장면·캐릭터 id를 하드코딩하지 않는다.
테스트를 통과하도록 작성하고, 각 테스트 사례를 손으로 추적한 결과를 표로 붙인다(실행했다고 쓰지 않는다 — 실행은 적용 담당이 한다).
출력 형식: 파일마다 "=== <경로> ===" 다음에 파일 전문. 마지막에 가정·미결·계약 변경 요청 목록.
```
적용 담당(저장소 실행 가능한 도구 또는 사람)의 후속 프롬프트: “아래 실행 결과(명령·head SHA·실패 원문)를 보고 같은 출력 형식으로 해당 파일 전문만 다시 내라.” 두 번 고쳐도 실패하면 그 단위는 저장소 실행 도구로 넘긴다.

## 7. 실행 도구 배정 — Claude Code · Codex · ChatGPT 채팅

사용자 방향(2026-12-11): 구현은 Claude Code, Codex, ChatGPT 채팅(무료 플랜의 고추론 설정 포함)을 함께 쓸 수 있어야 한다. 원칙: **어느 카드도 특정 도구를 선행 조건으로 삼지 않는다**(AGENTS.md: X-T4 전 Codex/Claude Code를 필수 절차로 두지 않음). 도구는 아래 능력 구분에 따라 고르고, 같은 카드의 구현과 검토는 서로 다른 세션이 맡는다. 무료 플랜의 사용량·문맥 한도는 이 설계가 보장하지 않는다 — 단위를 작게 나눠 중간에 끊겨도 같은 패킷으로 다시 시작할 수 있게 했다.

### 7.1 능력 구분과 맡길 일

| 실행 도구 | 가정하는 능력 | 맡길 일 | 맡기지 않을 일 |
|---|---|---|---|
| 저장소 실행형(Claude Code, Codex, 또는 저장소·실행 도구가 연결된 ChatGPT) | checkout, 파일 편집, `npm run verify`·Playwright 실행, 브랜치·PR | 골격·빌드·CI, IDB·브라우저, 앱 파이프라인·루프, 통합·e2e, 채팅 산출물 적용·검증, 성능 측정 | — |
| ChatGPT 채팅(무료 고추론 포함, 저장소·셸 없음) | 붙인 자료만 읽고 파일 전문 출력 | **순수 함수 단위**(domain·battle/common·content lib·query 조립): 입력·출력이 계약 타입으로 닫히고 테스트가 먼저 있는 1~2개 파일 | 여러 층에 걸친 연결, 실행해야만 맞는지 아는 일(IDB·브라우저·성능), 계약 변경 |
| 최고 모델 검토 세션(도구 무관) | diff·계약·DIP 대조 | 코드+검토 카드의 검토(§6.4) | 같은 카드의 구현 |
| 테스트 세션 / CI | exact head 실행 | DIP-10 층 실행·판정(§6.5) | 남의 브랜치 커밋 |

### 7.2 V0 병렬 레인 (권장안)

| 레인 | 도구 | 순서 |
|---|---|---|
| A 통합 | 저장소 실행형 1 | V0-01 → V0-04 → (B·C 산출물 적용·검증) → V0-10 → V0-11 → V0-12 |
| B 순수 단위 | ChatGPT 채팅(무료 고추론 가능) | 아래 7.3 단위들 — V0-01 머지 전에도 패킷만으로 진행 |
| C 전투·화면 | 저장소 실행형 2(다른 도구 또는 다른 세션) | V0-06(세션 조립·결정론 하네스) → V0-07 |
| 검토 | 구현과 다른 세션 | V0-06, V0-09 검토(§6.4), V0-13 독립 검수 |

### 7.3 채팅 단위(unit) 목록 — 테스트 먼저

각 단위 = 출력 파일 1~2개 + 그 단위 테스트 1개. 테스트는 (a) 레인 A가 먼저 커밋하거나 (b) 단위 패킷에 사례 표로 넣어 채팅이 테스트 파일까지 쓴다. 적용 후 `npm run verify` 결과로만 완료를 판정한다(채팅의 손 추적은 보조 근거, PASS 아님).

| 단위 | 카드 | 출력 | 붙일 자료 |
|---|---|---|---|
| U05-move | V0-05 | battle/common/move.ts (+ tests/move.test.mjs) | DIP-04 §2·§4-1, 레거시 증거(core.js L105~150) |
| U05-fire | V0-05 | battle/common/fire.ts(squadDps·volley 분배·탄 이동/명중, 탄종 none) | DIP-04 §4-10~11·§7, battle.ts LoadoutSnapshot, math.ts 시그니처 |
| U05-enemy | V0-05 | battle/common/enemy.ts(walker 등 V0 행동) | DIP-04 §4-6, catalog EnemyDef, 레거시 증거 |
| U05-boss | V0-05 | battle/common/boss.ts | DIP-04 §5, catalog BossDef, 상수 표 |
| U05-kit | V0-05 | battle/common/kit.ts(damage-mul, gate-add-mul + 합성 규칙) | DIP-04 §6, ResolvedKitEffect |
| U05-stars | V0-05 | battle/common/stars.ts | DIP-02 §4.3 |
| U03-block | V0-03 | tools/content/lib/runtime-block.mjs(MD runtime 블록 추출·검증) | DIP-01 §2~4, 합성 MD 사례 |
| U03-ids | V0-03 | tools/content/lib/ids.mjs(rulesId/catalogId/sourceDigest) | DIP-01 §4-8, determinism.ts 시그니처 |
| U09-grants | V0-09 | domain/grants.ts | 01 §3, DIP-02 §1, state.ts |
| U09-reward | V0-09 | domain/settlement.ts 중 보상·별 기록 함수 | DIP-02 §4.1~4.2, RewardTable |
| U09-settle | V0-09 | domain/settlement.ts `settleRun` | DIP-02 §4.1 전체(단계 번호 주석), U09-grants·U09-reward 시그니처 |
| U09-reconcile | V0-09 | domain/reconcile.ts(1~2단계 + 3~5는 주입 함수) | DIP-02 §5 |
| U09-facts | V0-09 | domain/facts.ts `buildFactReader`(이름 충돌 방지: condition.factsOf와 다름) | 01 §4, condition.ts |
| U09-loadout | V0-09 | domain/roster.ts `buildLoadoutSnapshot` | DIP-08 §3, battle.ts |
| U08-occ | V0-08 | domain/story/triggers.ts `createOccurrences` | DIP-03 §3~4, 01 §1.1 |
| U08-session | V0-08 | domain/story/session.ts(start/advance/choose/skip/complete/cancel-start) | DIP-03 §5 |
| U04-handlers | V0-04 | app/handlers.ts 등록표(미구현 kind → unsupported) | commands.ts, 00 §5.3 |

V1~V3 카드도 같은 규칙으로 나눈다: `domain/*`·`battle/common/*`·`battle/<mode>/segment|offer|facility` 같은 순수 파일은 채팅 단위, `app/*`·`platform/*`·`render/*`·`ui/*`의 연결·브라우저 확인·성능은 저장소 실행형. 단위 ID는 `U<카드 번호>-<이름>`으로 PR 본문 `## 변경 사항`에 적는다.

### 7.4 기록 규칙

- PR 본문 `## 검증`에 단위별로 “구현 도구 / 적용·실행 도구 / head SHA / 명령 / 결과 수”를 적는다. 채팅 산출물은 적용한 브랜치의 실행 결과가 있어야 완료다.
- 채팅 산출물이 계약 타입 밖의 필드·새 의존·하드코딩 수치를 넣었으면 적용 담당이 거절하고 패킷을 다시 보낸다(직접 고쳐 넣지 않는다 — 단위 경계 유지).
- 같은 단위를 두 도구에 동시에 맡기지 않는다(중복 구현 금지). 끊긴 단위는 같은 패킷으로 다시 시작한다.
