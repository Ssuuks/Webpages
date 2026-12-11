# AR-VERIFICATION-PROTOCOL — T01 handoff

1. 각 AR-I owner는 #275 기능 ID와 #279 소유권, AR-FEATURE-EVIDENCE를 인수하고 main 고정 SHA의 실제 심벌/호출/상수/조건을 확인. 테스트 후보를 assertion 단위로 좁혀 실행, 기존 기대값과 신규 기대값 분리. STATIC/BLOCKED/PARTIAL은 PASS 아님.
2. 먼저 legacy expected를 고정한다. 동일 입력/시드/난수 cursor/옵션/실행 순서, 타입 및 rounding, state projection, event order 및 terminal/reward deltas; literal 기대값을 구현과 동시에 생성 금지. 새 엔진 adapter와 legacy capture를 분리. 틱 divergence 최초 발생과 필요한 상태/순서만 기록; 전체 프레임 덤프 금지. 승인 없는 차이는 결함. Legacy migration-only 제외, 저장/복구 계약은 유지.
3. 각 패키지 PR에 ID→fixture→legacy source/expected→actual→status→head→차이/승인 필요를 작성. 해당 패키지의 모든 ID를 확인하고 예외 승인 없이는 미검증을 완료로 간주하지 않는다. 독립 exact-head review, P0/P1 0; P2 이연. 기존 실패는 별도 ID/재현/환경으로 분리.

| 패키지 | ID 수 | 추가 검증 책임 |
|---|---:|---|
| AR-I-A01 | 3 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-B01 | 15 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-B02 | 11 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-B03 | 23 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-B04 | 28 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-B05 | 8 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-G01 | 8 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-G02 | 10 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-G03 | 12 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-K01 | 1 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-M01 | 14 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-M02 | 14 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-M03 | 21 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-M04 | 1 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-M05 | 18 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-N01 | 6 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-N02 | 6 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-N03 | 4 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-P01 | 10 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-P02 | 3 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-P03 | 2 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-T01 | 1 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-U01 | 12 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-U02 | 12 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-U03 | 4 | 해당 ledger ID의 assertion/legacy expected/신규 비교 및 경계 케이스 |
| AR-I-C01 | 0 | 정의/ID/참조/조건/compiler 오류 및 신규 ID 데이터 실행 |

K01: hash/rand/DT/caps/rounding 및 두 session interleave; C01: registry reference integrity. B01~05: tick order, 동시 collision, 게이트/피해/스킬별 fixture. G01: campaign 60 stage + bots; G02: seeds/card/offer/restore; G03: D8 36-cell verified statistical config + legacy/repair + 시설 ledger. M04/M02/M01/M03/M05: 비용·보상·성장/마을/방어 및 실제 정산 순서, duplicate/invalid no mutation. N01~03: runtime condition/occurrence/read/ack; 콘텐츠 재분석 금지. P01: 저장/복원, quota/corrupt/retry/CAS; P02: log & advice no RNG side effects; A01: lifecycle/receipt/atomic orchestration. U01~03: 실제 터치/키보드/일시정지/오디오 및 390x844. P03: cache/offline/patch/deployment. AR-EQ cross-module: 캠페인 승/패/포기→정산→마을→재출격; endless card→pause→restore→terminal→reward; fixed/legacy/repair raid with facilities/guard/settlement; duplicate settlement & crash recovery; independent sessions interleave; mobile input/projection/offline. 기존 legacy hash/threshold 수정 금지. Node oracle은 2026-12-11 확인 완료(AR-BASELINE-REPORT v1.1/v1.2); 남은 착수 게이트는 #279 승인 및 target 확정.


## v1.1 extraction gate
Independent pinned native legacy oracle: capture.mjs. Test-only isolated unchanged shell and actual rowsUpdate → applyOp replacement: node squad/tests/ar-t01/seam.mjs /tmp/ar-legacy; outputs complete pre/post state, input tape, boundary I/O, events and RNG cursor; candidate must match state at every tick until reached boundary and injected +1 mutant must diverge. No production source modifications. B01 owns sequential shell wiring/slot contract; each subsequent extraction must compare accumulated substitutions, applicable fixed hashes and relevant suites before acceptance. First seam PASS at tick 452, full-step shell replacement not proven. K01/C01 may prepare fixtures; implementation requires separate architecture/target stack/user approval. B01 additionally requires K01/C01 and reviewed slot contracts; reward discrepancy routed to G02/M04/P01/A01, not fixed in T01. Browser reward test command after existing Playwright setup: node squad/tests/ar-t01/reward.mjs /tmp/ar-legacy. Do not regenerate expected on divergence.

**승인된 예외 — 무한모드 보스 보상 지급 시점 (사용자 결정 2026-12-11, #279 AR-03):** legacy는 보스 처치마다 알 부품·동료 신호·고르는 신호를 영구 데이터에 즉시 넣고 저장한다(`main.handleEvents` → `mates.grantBoss`, `data.parts += CALL.egg`). `tests/ar-t01/reward.mjs`는 이 AS-IS를 그대로 기록하는 oracle이며 수정하지 않는다(torn-checkpoint 중복 포함). 신규 목표는 판 동안 run ledger에 담아 두고 포기·사망 종료 정산에서 한 번에 지급한다. 비교 기준: ① 같은 seed·입력·RNG에서 정산 후 영구 delta가 legacy 보스별 즉시 지급의 합과 일치(신호 `runSig`, 고르는 신호 `lapPick(판 전 best, bosses)`, 알은 처치 시점 `eggP`·판정 결과 ledger 합산); ② runId당 정확히 1회 지급(포기/사망/이어하기/중복 탭); ③ 정산 전 영구 delta 0. 지급 시점 차이와 legacy torn-checkpoint 중복 지급은 drift로 계산하지 않는다(중복은 신규 목표에서 재현 금지).

## v1.2 자체 검증 절차
고정 SHA detached worktree에서 `node squad/tests/ar-t01/capture.mjs <worktree>`(기준선), `seam.mjs`(경계), 브라우저 `reward.mjs`(Playwright 1.63.0; 로컬은 `playwright`가 ESM으로 해석되도록 하고 `CI=1`로 skip 방지) 및 담당 근거 시험 `node --test squad/tests/<f>.mjs`를 실행해 legacy 결과를 기록하고, 신규 구현은 같은 입력으로 비교한다. 상태 규칙: VERIFIED=실행 assertion이 기능 전체를 직접 검증, PARTIAL=일부 관찰, STATIC=정적 근거만, BLOCKED=판정 수단 부재. 시험 파일 존재·후보 연결만으로 승격 금지. 기존 `# TODO` 25건은 실패가 아닌 알려진 차이로 같은 값을 재현한다. reload 기반 중단 시험은 제품 pagehide 저장(main.js:256)이 checkpoint를 복구하므로 주입한 쓰기 실패를 페이지 종료까지 유지해야 하드 중단을 모사한다(reward.mjs 4ad5d44).
