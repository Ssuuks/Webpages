# AR-BASELINE-REPORT — T01 (v1.2; 독립 Node 실행 검증 완료 — 아래 v1.2가 v1.1의 DEFERRED/BLOCKED 진술을 대체)

제품 main `c8e037a9b3da520f09ee154a573154ffab7cd5df`, 설계 #279 `c1d8352c5446b86383fa69a156ada36ef6b3d210`; #275/#277 merged. #276 분석용 제외. main exact SHA PR/push/dispatch workflow run 조회 모두 0. 로컬 Node v22.16.0 설치되어 있으나 GitHub DNS/clone 불가. V8 connector isolate에서 고정 blob 6개를 가져와 import/export만 adapter로 연결, structuredClone plain object/array shim 사용(원본 structuredClone 미제공). 제품 로직 변경 없이 수행; 정규 Node TAP과 구분한다. 전체 테스트 미실행을 PASS로 승격하지 않는다.

## 실행 결과
| ID | 범위 | 실제 결과 |
|---|---|---|
| E-CAMP | endgame 첫 SIM11 case와 동일한 L1,4,...58 x 두 봇; tick 200마다 해시 누적 | 40판; 37승 3패; 합성 4115398684 = 기존 literal; V8 재현 PASS |
| E-GATE | run 첫 gate case 6 vectors + unknown op, 0, unit 3 vectors | 9개 측정, 기존 6 기대값 일치; V8 재현 PASS |
| E-RNG | seed 9, rand 8 draw/cursor | 8개 실측; Node 확인 필요 |
| E-TAPE | endless seed21, raid k3/c1/n30/gun3 fixed/legacy/repair; tx -2 180틱 +2 180틱; restore at 180; 60틱 checkpoints | 4개 x 7 checkpoint; 복원 뒤 매 틱 stateHash 일치. 4개 모두 360틱 시점 run 상태, terminal/보상 미검증 |

실측 JSON tests/ar-t01/baseline.json. V8 2 기존 assertion 그룹 재현, 추가 2 실측 그룹; 기존 Node suite PASS 0/FAIL 0/BLOCKED(미실행) 29. 초기 V8 structuredClone 부재 오류는 환경 오류; shim 후 재현. Node 결과는 별도 exact-SHA CI로 확인 필요. Gate sub는 실제 뺄셈 opcode 아님(add 음수), 미등록 op는 div 분기. L1~60 문구는 전수 60이 아니라 20 레벨 표본.

## 실행 가능 자산 인벤토리
`node --test squad/tests/<name>.mjs` (Node 22, 브라우저 제외). 현재 main 디렉터리에서 실파일 확인. 29 test entrypoints 및 bots.mjs(봇 헬퍼, 독립 assertion suite 아님). 기존 squad-tests.yml standard의 unit, more, town-flow jobs; full manual workflow_dispatch full=true. 현재 connector에는 workflow dispatch 호출 없음. PR 생성으로 기존 CI 실행 가능. 아래 모두 Node 실행 미완료(BLOCKED), V8 부분 재현 별도.

| 실제 파일 | 실행 방법/의존 | 상태 |
|---|---|---|
| art.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| bond.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| bosses.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| deco.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| defense.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| dr-mobile.mjs | Playwright 1.63.0 + Chromium, 390x844 | BLOCKED |
| drfacilities.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| drgrowth.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| economy.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| endgame.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| field-flow.mjs | Playwright 1.63.0 + Chromium, 390x844 | BLOCKED |
| finale.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| guard.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| guard2.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| heroines.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| kits.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| lab.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| learn.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| mates.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| quest.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| raidfront.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| recovery.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| run.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| scar.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| skins.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| sound.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| story.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |
| town-flow.mjs | Playwright 1.63.0 + Chromium, 390x844 | BLOCKED |
| town.mjs | Node 22; 일부 bench worker/FS 및 장시간 통계 | BLOCKED |

추가 tools 실파일(기존 코드 재사용 후보, 이 목록은 실행 결과 아님): bench.mjs/benchlib.mjs/bench-worker.mjs, caltable.mjs, cyctable.mjs, cycbench.mjs, endless.mjs, raidtable.mjs, dr3-runner.mjs, recovery.mjs, economy.mjs, coinflow.mjs, herobench.mjs, ammobench.mjs, petbench.mjs, fairprobe.mjs, stakes.mjs. CLI 플래그/실행 비용은 각 owner가 확인. D8 raidfront.mjs는 fixed front, 400 seeds partition, 36 runtime rows 및 legacy/repair 검증 포함; tools/raidfront-verified-36.json에 36개 보정 파라미터 존재. 보정표 존재는 통계 재실행 PASS가 아니다. 고정 해시 명령: node --test --test-name-pattern='^1회차 캠페인의 stateHash' squad/tests/endgame.mjs. 브라우저: npm install --no-save --package-lock=false playwright@1.63.0; npx playwright install --with-deps chromium; node --test squad/tests/{town-flow,field-flow,dr-mobile}.mjs. 전체 node --test --test-concurrency=2 squad/tests/*.mjs.

## 재현
PR worktree에서 git worktree add --detach /tmp/ar-legacy c8e037a9b3da520f09ee154a573154ffab7cd5df; node squad/tests/ar-t01/capture.mjs /tmp/ar-legacy. Script는 SHA/clean/source blobs 확인, actual stdout 기록 후 expected와 strict compare; 자동 업데이트 안 함. 별도 workflow는 pinned legacy checkout에서 실행하며 기존 standard CI 유지. 향후 신규 adapter는 JSON columns/tape를 읽고 legacy projection으로 비교하되 새 엔진을 legacy checkout으로 위장하지 않는다. V8에서 나온 값은 Node 결과 확인 전 잠정 baseline이다.

## 범위/차단
ID 247/247, {"VERIFIED":0,"PARTIAL":19,"STATIC":199,"MISSING":0,"BLOCKED":29}. 상세 매핑은 AR-FEATURE-EVIDENCE. K01/C01의 분석/fixture 준비는 가능하지만 제품 구현 착수/완료는 #279 승인, target path/language 결정과 Node oracle 확인 필요. D8 36셀 통계, 60 레벨 전수, mode terminal, settlement, 경제/저장/브라우저 및 생성 순서/난수 소비 전수 미검증. 기존 버그 미수정. 현재 T01 partial; PR draft. PLAN 변경 없음.

## v1.1 인수 및 실제 Node 결과 (supersedes earlier pending/blocked execution statements)
설계 #279 4bd604cee875a3cf8a8733196c7820a1a4150466; product unchanged c8e037a9b3da520f09ee154a573154ffab7cd5df. 기존 PR head 2cba6adb1d966f4da436af2e60f65e0a5dad8b23. [Exact native oracle run 48797814283](https://github.com/Ssuuks/Webpages/actions/runs/48797814283), job 150027523110, Node 22.23.5, SHA/clean/blob checks and all JSON comparison PASS (aggregate 4115398684). V8 historical measurement is not counted twice.
[Standard run 48797813695](https://github.com/Ssuuks/Webpages/actions/runs/48797813695) checked out merge 8ae25db of old head into exact product SHA; only test/doc additions. 15 executed jobs success, full-integration skipped. 28 complete test files + endgame single SIM11 test; 430 test cases, 407 pass, 23 todo, 0 fail, 0 skip/cancel in executed TAP. run.mjs 61 pass/23 todo; endgame 1 pass (other cases DEFERRED); art 34; combined heroines/skins/bosses 26; sound 6; town 23; browser town-flow 11/field-flow 6/dr-mobile 17; guard 16/economy 4/recovery 4/raidfront 11/drfacilities 16/drgrowth 4; kits 10/learn 12/mates 16/deco 11/story 15/guard2 4/scar 7/finale 6/bond 33/lab 24/defense 20/quest 9. D8 36 runtime rows/400 seed partition tests PASS; not independent 400-seed x36 runtime statistical rerun. No per-ID verification inferred. Remaining long endgame, X-T4 full and exact per-feature fixtures deferred to owners.
[Seam run 48800981512](https://github.com/Ssuuks/Webpages/actions/runs/48800981512), job 150038595778, head 5387740f2f4fd406d4feae9ba37c251aac2633de: native oracle PASS, unchanged shell and independent candidate full state parity through actual gate tick 452, +1 mutation detected in state AND events, input tape and checkpoint event/hash/RNG replay PASS. Actual pre/post full state and boundary calls artifact. This is first reachable seam, not whole extraction. Original module stays separate and pinned. AR-T01-INVENTORY records call order, mutable state and RNG.

### Reward finding (static; targeted browser test added)
core 5696–5745 banks coins and emits segClear once per b.dead state; main 3430–3455 immediately draws egg (super short-circuits) and grants parts/signal/pick, saves permanent data then checkpoint separately. main 3037–3065 checkpoint does not persist run.eggs, snapshot clears events; resume cannot replay already-dead boss in ordinary successful checkpoint. main 2042–2082 settlement reads fresh save, lastRunId protects repeat payout in ordinary serial case; abandon 1331–1341 restores then settles, restart 4253; Web Lock only ordinary finish 3596–3620, not blanket transactional guarantee. store 438–450 and save 11–26 separate keys, failed checkpoint can leave stale state after reward. No per-segment durable dedup in grantBoss 161–167. Do NOT assume immediate vs terminal payout parity; mid-run persisted data observable from other tab/storage, final settlement omits those awards. Candidate interrupted checkpoint duplicate is a hypothesis until browser result; no product fix in this PR. reward.mjs uses actual pinned browser modules, test-only HTTP hook, forced terminal HP for reproducible boundary; normal reload, abandon, repeated settlement, storage failure/reload, no fake reward reducer. King/bag branches static/legacy evidence only unless separately executed.

## v1.2 독립 Node 실행 검증 (Claude Code, 2026-12-11; supersedes v1.1 DEFERRED long endgame / BLOCKED statements)

제품 main `c8e037a9b3da520f09ee154a573154ffab7cd5df`, 설계 #279 `4bd604cee875a3cf8a8733196c7820a1a4150466`(미머지; 기능 배정은 c1d8352와 동일). #276 미사용. 제품 코드·규칙·기대값·PLAN 불변. 최초 baseline(ChatGPT, V8 adapter)은 2026-12-11 Claude Code 독립 검증에서 **실제 Node로 재현**되었다. V8 adapter와 Node 결과 차이 0.

### 실행 환경
- Linux, Node v22.23.5(CI pin 22), Playwright 1.63.0(CI pin 동일) + Chromium headless, 4 core.
- 고정 SHA를 별도 detached worktree로 checkout(`git worktree add --detach <dir> c8e037a…`), `git status --porcelain --untracked-files=no` 비어 있음 확인. 시험은 그 worktree에서 실행. 브라우저 시험만 `playwright` 해석을 위해 untracked `node_modules` symlink 추가(추적 파일 불변), `CI=1`로 모듈 부재 시 skip 대신 실패하도록 강제.
- assertion 건수는 `node:assert/strict` 메서드 호출을 세는 preload(`--import`, 제품/시험 파일 불변)로 측정. 시험 코드에 bare `assert(...)` 호출 0건이라 누락 없음. 루프 내부 assertion 포함이므로 art/town 수치가 크다.

### A. 기준선 재현 (tests/ar-t01)
| ID | 범위 | Node 결과 |
|---|---|---|
| E-CAMP | L1,4,…,58(20레벨) × reference/human 봇 = 40판, 200틱마다 해시 누적 | 40판 37승 3패, 합성 **4115398684** 일치 |
| SIM11 | 기존 `endgame.mjs` literal `BASE_HASH = 4115398684` 시험 | 별도 Node 실행 PASS(독립 확인) |
| E-GATE | gate 9 vectors | 9/9 일치 |
| E-RNG | seed 9, rand 8회 값·cursor | 8/8 일치 |
| E-TAPE | endless / raid-fixed / raid-legacy / raid-repair × 7 checkpoint, restore@180 후 매틱 해시 | 4×7 일치, 복원 매틱 일치 |

명령: `node squad/tests/ar-t01/capture.mjs <legacy-worktree>` → exit 0, 2.6s, `AR-T01 exact legacy oracle comparison PASS`. 두 번 실행한 actual stdout byte 동일(프로세스 간 결정론). PR #280 head `2cba6ad` CI `AR-T01 pinned legacy oracle` run 48797814283 job `oracle` success(동일 결과).

**불일치 검출(변이 시험, 임시 복사본; 저장소 기대값 불변)**: campaignAggregate+1, campaign 한 행 해시, gate 기대값, rng cursor, tape checkpoint 해시, productSha, sourceBlob(raidtable.js), legacy 추적 파일 수정(roster.js) 8종 모두 exit 1로 검출, 원복 대조군 PASS. sourceBlobs 6개는 core.js의 전체 import 폐포(facilities/roster/caltable/cyctable/raidtable)와 일치.

### B. 기존 시험 실행 (고정 SHA worktree)
명령: 파일별 `node --import <assert-counter> --test --test-concurrency=1 --test-reporter=tap squad/tests/<f>.mjs`(4개 병렬), 브라우저는 `CI=1 SQUAD_BROWSER_ARTIFACTS=… node --test squad/tests/{town-flow,field-flow,dr-mobile}.mjs`. 추가로 CI unit의 문법 검사 55 파일 PASS.

| 파일 | 환경 | tests | pass | fail | todo | assertion 호출 | 초 | 결과 |
|---|---|---:|---:|---:|---:|---:|---:|---|
| art.mjs | Node | 34 | 34 | 0 | 0 | 3484124 | 13 | PASS |
| bond.mjs | Node | 33 | 33 | 0 | 0 | 337 | 1 | PASS |
| bosses.mjs | Node | 10 | 10 | 0 | 0 | 2950 | 1 | PASS |
| deco.mjs | Node | 11 | 11 | 0 | 0 | 146 | 1 | PASS |
| defense.mjs | Node | 20 | 20 | 0 | 0 | 586 | 0 | PASS |
| dr-mobile.mjs | Chromium 390×844 | 17 | 17 | 0 | 0 | 2051 | 277 | PASS |
| drfacilities.mjs | Node | 16 | 16 | 0 | 0 | 2458 | 0 | PASS |
| drgrowth.mjs | Node | 4 | 4 | 0 | 0 | 52 | 56 | PASS |
| economy.mjs | Node | 4 | 4 | 0 | 0 | 930 | 1 | PASS |
| endgame.mjs | Node | 233 | 231 | 0 | 2 | 530152 | 891 | PASS |
| field-flow.mjs | Chromium 390×844 | 6 | 6 | 0 | 0 | 56 | 18 | PASS |
| finale.mjs | Node | 6 | 6 | 0 | 0 | 46 | 0 | PASS |
| guard.mjs | Node | 16 | 16 | 0 | 0 | 524 | 4 | PASS |
| guard2.mjs | Node | 4 | 4 | 0 | 0 | 29 | 1 | PASS |
| heroines.mjs | Node | 5 | 5 | 0 | 0 | 2528 | 0 | PASS |
| kits.mjs | Node | 10 | 10 | 0 | 0 | 276 | 17 | PASS |
| lab.mjs | Node | 24 | 24 | 0 | 0 | 1595 | 1 | PASS |
| learn.mjs | Node | 12 | 12 | 0 | 0 | 7809 | 10 | PASS |
| mates.mjs | Node | 16 | 16 | 0 | 0 | 420 | 1 | PASS |
| quest.mjs | Node | 9 | 9 | 0 | 0 | 243 | 4 | PASS |
| raidfront.mjs | Node | 11 | 11 | 0 | 0 | 481 | 1 | PASS |
| recovery.mjs | Node | 4 | 4 | 0 | 0 | 58 | 0 | PASS |
| run.mjs | Node | 84 | 61 | 0 | 23 | 48816 | 427 | PASS |
| scar.mjs | Node | 7 | 7 | 0 | 0 | 56 | 0 | PASS |
| skins.mjs | Node | 11 | 11 | 0 | 0 | 2730 | 0 | PASS |
| sound.mjs | Node | 6 | 6 | 0 | 0 | 4652 | 0 | PASS |
| story.mjs | Node | 15 | 15 | 0 | 0 | 912 | 0 | PASS |
| town.mjs | Node | 23 | 23 | 0 | 0 | 706302 | 6 | PASS |
| town-flow.mjs | Chromium 390×844 | 11 | 11 | 0 | 0 | 4319 | 276 | PASS |
| **합계 29 파일** | | **662** | **637** | **0** | **25** | **4,805,638** | | **29 PASS / 0 FAIL / 0 BLOCKED** |

(bots.mjs는 helper라 실행 대상 아님. 첫 시도 BLOCKED 29 → 0.) PR #280 head CI squad-tests(unit, more 13 matrix, town-flow) 모두 success로 같은 결론.

우선 영역 대응: SIM11 캠페인·결정론(endgame 1번, run 결정성, ar-t01), 전투·게이트·공격·충돌(run, learn, endgame), 영웅·특수병·보스(heroines, kits, bosses, run 특수병), 무한 생성·시드·복구(endgame 무한, lab, run 이어하기), D8 방어전 36셀·기존 방어전(raidfront, guard, guard2, defense, town-flow 10-U6), 시설·성장·경제(drfacilities, drgrowth, economy, deco, mates), 저장·정산·중복 보상(recovery, drfacilities claim, dr-mobile race, town-flow BR5/6).

### 기존 제품의 알려진 실패(신규 도구 결함 아님)
기존 시험 FAIL 0. 신규 경계 시험(reward.mjs)이 기록한 legacy 동작: 무한 보스 즉시 보상(부품·신호)은 영구 저장 후 run checkpoint 전에 하드 중단되면 재접속 시 다시 지급된다(정상 종료는 pagehide가 방지). 사용자 승인 예외(2026-12-11, #279 AR-03, 프로토콜 a9b628f): 신규 목표는 판 종료 시 1회 정산이며 이 중복은 drift로 계산하지 않고 재현 금지. T01에서 제품 수정 없음 → G02/M04/P01/A01. 기존 `# TODO`(README 알려진 차이) 25건은 실패로 집계하지 않으며 수정하지 않았다: run 23(난이도 구간 승률·오판·내려찍기 적중·겉보기 최선·L1~4 서서 쏘기 exploit), endgame 2(3회차 sloppy0.1 super 29% vs 46%, think +2.3구간 < 목표). G01/B03/B04 담당이 리팩토링 후 동일 TODO 값 재현을 차등 기준으로 쓴다.

### 장시간·통계 시험
endgame 전체 891s, run 427s, dr-mobile/town-flow 각 약 277s — 모두 실행. **D8 36셀은 `raidfront` #11이 런타임 36행 = `tools/raidfront-verified-36.json` 및 legacy/repair 분리를 assert**하며 400 seed 통계 재탐색(tools 러너)은 재실행하지 않았다 → G03 이관(DEFERRED, 기존 보정값 불변). 60레벨 전수 SIM 표본은 endgame/run의 기존 표본(L1~306 기준 봇 등)으로 PASS.

### C. 247 기능 증거
완전성: ID 247/247 고유, #275 ASIS-FEATURE-MAP ID 집합과 일치, #279 AR-FEATURE-OWNERSHIP과 목표 모듈·담당 247/247 일치, 후보 시험 basename 모두 실존(단 bots는 helper), 앵커 심벌 437개 중 436개 고정 SHA 해당 모듈에 존재(`sw.VERSION`은 assets가 아닌 `squad/sw.js`에 존재).
상태: **VERIFIED 11 / PARTIAL 24 / STATIC 188 / BLOCKED 24 / MISSING 0**(이전 0/19/199/29). VERIFIED: F03-01, F03-02, F12-04, F13-03, F15-13, F17-05, F18-01, F22-02, F35-01, F36-02, F38-01 — assertion 본문을 직접 읽고 기능 설명 전체를 검증할 때만 승격. 신규 PARTIAL: F06-05, F18-02, F35-03, F36-01, F36-03, F29-01, F29-07, F30-01, F30-04, F32-01. 매핑 보정: F36-01/02/03 후보에 직접 시험이 없어 실제 근거 파일로 교체. 잔여 BLOCKED는 표현 판정(시각/소리/진동/Wake Lock) 필요 → U01/U02/U03.

### D. 검증 도구 검토
- capture.mjs: 기준 SHA/clean/source blob 검증, baseline(JSON)과 실행 인터페이스 분리, actual 선출력 후 strict 비교·자동 갱신 없음, 결정론 해시·입력 테이프 재현, 불일치 검출 모두 정상 → 수정 없음. baseline.json `provenance`(V8) 문자열은 이력 메타데이터로 유지(기대값 불변).
- seam.mjs(v1.1): 로컬 Node 실행 PASS(tick 452, 실제 rowsUpdate→applyOp 경계, +1 변이 발산, 테이프·checkpoint 재현) → 수정 없음.
- **reward.mjs(v1.1) 결함 → 4ad5d44에서 수정됨(독립 확인)**: 7c5883b/6ba05c0 버전은 CI run 48801407238 job `reward-boundary`와 로컬 모두 `existing torn-checkpoint duplicate behavior 0 !== 10`으로 결정적 실패. 독립 원인 분석: `page.reload()`는 정상 종료라 제품 `pagehide` 핸들러(main.js:256 `saveRunNow`)가 복원된 `setItem`으로 checkpoint를 다시 저장 → 재접속 상태가 이미 보스 처치 후(bosses 1, dead) → 재지급 0. 즉 시험이 하드 중단을 모사하지 못한 도구 결함(제품 결함 아님). 동시 작업 커밋 4ad5d44가 같은 원인으로 주입 실패를 pagehide까지 유지하도록 수정했고 CI `reward-boundary` success; 이 브랜치는 그 버전을 채택(별도 수정 중복 없음). 로컬 관찰: 정상 재접속은 재지급 0, 하드 중단은 부품 +10·신호 +1 재지급.
- CI: oracle workflow는 `squad/tests/ar-t01/**` 변경 PR에서만 실행(legacy 고정, 의도대로).

### 후속 패키지 이관
- K01: F38-01 VERIFIED legacy 기준 + E-RNG/E-CAMP; 신규 hash/rand가 동일 값을 내는 차등 시험과 두 세션 interleave.
- C01: 기능 ID 0건; registry 참조 무결성 시험은 신규 작성(legacy expected 없음).
- B01~B05, G01: run/learn/endgame 기존 assertion + 25 TODO 값 재현.
- G02: endgame 무한·lab 결정론 + E-TAPE endless.
- G03: raidfront 36행 + E-TAPE raid 3종; 400 seed 통계 재탐색 실행 비용 확인 후 수행.
- M01~M05, P01: 각 VERIFIED/PARTIAL 행의 근거 시험을 차등 기준으로, F36-01 무한 정산·F35-03 가져오기 적용 보완.
- U01~U03, P03: 브라우저 3종 시험 재사용 + 실기기 시각/청각 판정(BLOCKED 24).
- 재현: 위 A/B 명령을 그대로 사용. 각 패키지는 AR-VERIFICATION-PROTOCOL 3절 표를 PR에 작성.

### 판정
- T01: **완료**(완료 기준 1~6 충족). 핵심 기준선 Node 재현, 29/29 시험 결과 기록, 기존 TODO와 도구 결함(0) 구분, 247 ID 증거·담당 연결, 차단 사항 식별, 후속 자체 검증 명령 제공.
- 리팩토링 착수 차단(검증 측면): 없음. 남은 착수 게이트는 검증 외 결정 — #279 승인/머지 및 target path·language 결정(설계 총괄/사용자).
- K01·C01: 검증 기준선 측면 **착수 가능**. 제품 구현 착수는 #279 승인 게이트를 따른다.
