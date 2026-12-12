# 숫자부대 돌격 — 신규 제품의 실행 가능한 계약

기준 main `5600186`(#227/#231/#233/#234/#235/#236/#238 포함), 레거시 비교 pin `750602fb`. **전체 제품(V0~V3) 기술 상세설계 완료, 구현 착수 승인 대기.** 설계 정본: [br-c-design](../squad/work/base-remaster/br-c-design/README.md). 실제 게임 기능·빌드·배포는 없다(설계 완료 ≠ 구현 완료).

## 에이전트 진입
AGENTS.md → [br-c-design/README](../squad/work/base-remaster/br-c-design/README.md) → [work-packages](../squad/work/base-remaster/br-c-design/work-packages.md)의 작업 카드 → 카드가 지정한 DIP 절과 계약 파일. 요구 ID 탐색은 requirements-map.json. 승인된 원고·아트 소유권은 서사 단일 진입점과 아트 파이프라인에 있다.

| 파일 | 의미 |
|---|---|
| src/contracts/schema.ts | 공통 schema(Id·숫자·경로), 참조 수집, deepFreeze |
| src/contracts/determinism.ts | hash32·deriveSeed·unitRoll·pickWeighted·canonicalJson·stateHash (골든 값 고정) |
| src/contracts/condition.ts | 유한 조건 AST(삼값, unknown fail closed), Fact/Metric 어휘 |
| src/contracts/catalog.ts | 전체 제품 catalog schema + parseCatalog 의미 검증 + scalarAt/oddsAt (에셋 = 아트 납품 슬롯 registry, 음향 cue) |
| src/contracts/state.ts | GameState·SaveEnvelope·Active·Notice·receipt, emptyGameState, guardOf |
| src/contracts/commands.ts | UiCommand schema, 내부 op, 거절 사유, handler 계약, 진입 표 |
| src/contracts/battle.ts | 모드별 전투 Config/Input/Result/Projection/Cue/Checkpoint/Session(같은 버전 restore만 — 버전 간 호환 없음) |
| src/contracts/scene.ts | 장면 beat 전개·frameAt(순수 fold) |
| src/contracts/query.ts | 화면별 read model(Hub/Town/Growth/Economy/DefensePrep/Codex/Scene/Settlement), ActionView, GameApplication, BootState |
| src/contracts/save.ts / ports.ts | 저장소 의미 계약 / 플랫폼 포트(entropy·clock·lifecycle·asset·audio·input) |
| src/battle/common/math.ts | A01 RNG/게이트/반지름/volley/contact 추출(일부 이식) |
| tests/*.test.mjs | 계약 테스트(실행 assertion) + 층 경계 검사(boundaries) |
| tests/save-contract.suite.mjs | 실제 adapter에 연결할 저장 계약·정산 오라클 |
| tests/v0-acceptance.test.mjs, acceptance-registry.test.mjs | V01~22, I/Q/A1xx~3xx 인수 HOLD 등록 (todo — PASS 아님) |
| tests/fixtures/ | 합성 catalog fixture (런타임 포함 금지) |
| src/platform/idb-repository.ts | SaveRepository 유일 구현(IDB `squad-next-save`/`slots`/`main`), CAS 판정 순수 함수 export (V0-04) |
| src/platform/entropy.ts | 새 게임 saveSeed 1회 추출 (V0-04) |
| src/app/application.ts | 명령 파이프라인(00 §5.3)·직렬 큐·캐시·subscribe·부팅(00 §5.1)·버전 경계(00 §5.5) (V0-04) |
| src/app/handlers.ts | UiCommand kind별 handler 등록표 — null = `unsupported` (카드가 자기 줄만 교체) |
| src/app/ops.ts / src/domain/discard.ts | op:new-game, op:discard-active(`discardActive` 순수) — 변환·마이그레이션 없음(UD-03) |
| tests/support/ | 테스트 전용 메모리 repository·합성 catalog 변형 |
| e2e/*.spec.mjs, e2e/*.node.mjs, e2e/harness/ | L4 브라우저: 부팅 smoke, 실제 IndexedDB `registerSaveContract`(node:test + Playwright + Vite dev) |

## 실행
Node 22.16 이상, `npm ci --ignore-scripts` 후 아래 스크립트. TypeScript 5.8.3, zod 3.25.76(유일한 런타임 의존), vite 8.4.2, @playwright/test 1.63.0 정확 고정, `package-lock.json` 커밋(V0-01).

| 스크립트 | 층(DIP-10 §1) | 내용 |
|---|---|---|
| `npm run verify` | L0+L1 | tsc --noEmit + node:test `tests/*.test.mjs` (CI 필수) |
| `npm run build` | — | `asset-audit --sync`(lock의 채택 파일을 sha 재확인 후 `public/assets/`로 복사, gitignore) + `vite build`(base `./`, `dist/`) + `tools/check-dist.mjs`(fixture·테스트 문자열·SW 등록 0건, catalog가 가리키는 파일 sha 일치, `SQUAD_NEXT_RELEASE=1`이면 release profile catalog 필수). CI 필수 |
| `npm run dev` / `preview` | — | 개발 서버 / 빌드 미리보기(4173) |
| `npm run verify:battle` | L2 | `tests/determinism-*.test.mjs`(V0-06부터). 없으면 exit 1(HOLD) — 빈 PASS 없음 |
| `npm run content` | — | `tools/content/compile.mjs --profile dev --scope V0`: `content/sources.json`의 원본(서사 MD의 승인 runtime 블록, `content/data/*.json`, 아트 `ART-DELIVERY.json`) → `public/catalog.json` + `content/catalog.lock.json` + `content/build/asset-report.json`(gitignore). 실패 시 아무것도 쓰지 않음 |
| `npm run verify:content` | L3 | 위 컴파일을 `--check`로 재계산해 커밋된 catalog.json·lock과 비교(Q07 stale). `--profile release --scope Vn`은 provisional·runtime 없는 승인 장면·HOLD/미등록 슬롯 참조·미해소 required demand 0건 요구 |
| `npm run e2e` | L4 | Playwright(`e2e/*.spec.mjs`, 390×844, 빌드+preview 서버). 세션에 설치된 Chromium 사용(`playwright install` 금지), `--grep` 전달 가능 |

`index.html` → `src/main.ts`(composition root): 현재는 `catalog.json` 적재(`src/content/load.ts`, release 빌드는 dev catalog 거부) → `data-error` 또는 `ready`(“준비 중”) 화면뿐이다. `public/catalog.json`은 컴파일러 생성물이며 V0 데이터·장면 runtime 블록이 공급되기 전까지 없다(HOLD). 슬롯 해석은 `src/content/assets.ts`.

## 경계 및 미결
- IndexedDB adapter·application·정산(DIP-02), 전투·장면 런타임, 렌더러, 실제 모바일 검증은 **미구현**. 각 작업 카드의 합격 테스트로 TODO를 실제 실행으로 대체한다.
- parseCatalog는 구조·참조·정책을 검사하며 status 문자열만으로 원본 승인 증거를 보장하지 않는다 — sourceDigest 대조는 컴파일러 몫.
- A01 산식 출처: squad/assets/core.js L255–315 at 750602fb. legacy hash 호환 의무 없음.
- 사용자 결정 대기 UD-01~UD-08: [decisions](../squad/work/base-remaster/br-c-design/decisions.md) §2. 원고·수치·아트·기존 제품 수정 없음.
