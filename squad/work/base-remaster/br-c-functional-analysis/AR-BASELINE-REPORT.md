# AR-BASELINE-REPORT — T01 (Node 독립 실행 검증 완료)

제품 main `c8e037a9b3da520f09ee154a573154ffab7cd5df`, 설계 #279 `c1d8352c5446b86383fa69a156ada36ef6b3d210`(미머지; 소유권만 인수). #276 미사용. 제품 코드·규칙·기대값·PLAN 불변. 최초 baseline(ChatGPT, V8 adapter)은 2026-12-11 Claude Code 독립 검증에서 **실제 Node로 재현**되었다. V8 adapter와 Node 결과 차이 0.

## 실행 환경
- Linux, Node v22.23.5(CI pin 22), Playwright 1.63.0(CI pin 동일) + Chromium headless, 4 core.
- 고정 SHA를 별도 detached worktree로 checkout(`git worktree add --detach <dir> c8e037a…`), `git status --porcelain --untracked-files=no` 비어 있음 확인. 시험은 그 worktree에서 실행. 브라우저 시험만 `playwright` 해석을 위해 untracked `node_modules` symlink 추가(추적 파일 불변), `CI=1`로 모듈 부재 시 skip 대신 실패하도록 강제.
- assertion 건수는 `node:assert/strict` 메서드 호출을 세는 preload(`--import`, 제품/시험 파일 불변)로 측정. 시험 코드에 bare `assert(...)` 호출 0건이라 누락 없음. 루프 내부 assertion 포함이므로 art/town 수치가 크다.

## A. 기준선 재현 (tests/ar-t01)
| ID | 범위 | Node 결과 |
|---|---|---|
| E-CAMP | L1,4,…,58(20레벨) × reference/human 봇 = 40판, 200틱마다 해시 누적 | 40판 37승 3패, 합성 **4115398684** 일치 |
| SIM11 | 기존 `endgame.mjs` literal `BASE_HASH = 4115398684` 시험 | 별도 Node 실행 PASS(독립 확인) |
| E-GATE | gate 9 vectors | 9/9 일치 |
| E-RNG | seed 9, rand 8회 값·cursor | 8/8 일치 |
| E-TAPE | endless / raid-fixed / raid-legacy / raid-repair × 7 checkpoint, restore@180 후 매틱 해시 | 4×7 일치, 복원 매틱 일치 |

명령: `node squad/tests/ar-t01/capture.mjs <legacy-worktree>` → exit 0, 2.6s, `AR-T01 exact legacy oracle comparison PASS`. 두 번 실행한 actual stdout byte 동일(프로세스 간 결정론). PR #280 head `2cba6ad` CI `AR-T01 pinned legacy oracle` run 48797814283 job `oracle` success(동일 결과).

**불일치 검출(변이 시험, 임시 복사본; 저장소 기대값 불변)**: campaignAggregate+1, campaign 한 행 해시, gate 기대값, rng cursor, tape checkpoint 해시, productSha, sourceBlob(raidtable.js), legacy 추적 파일 수정(roster.js) 8종 모두 exit 1로 검출, 원복 대조군 PASS. sourceBlobs 6개는 core.js의 전체 import 폐포(facilities/roster/caltable/cyctable/raidtable)와 일치.

## B. 기존 시험 실행 (고정 SHA worktree)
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

## 기존 제품의 알려진 실패(신규 도구 결함 아님)
FAIL 0. 기존 `# TODO`(README 알려진 차이) 25건은 실패로 집계하지 않으며 수정하지 않았다: run 23(난이도 구간 승률·오판·내려찍기 적중·겉보기 최선·L1~4 서서 쏘기 exploit), endgame 2(3회차 sloppy0.1 super 29% vs 46%, think +2.3구간 < 목표). G01/B03/B04 담당이 리팩토링 후 동일 TODO 값 재현을 차등 기준으로 쓴다.

## 장시간·통계 시험
endgame 전체 891s, run 427s, dr-mobile/town-flow 각 약 277s — 모두 실행. **D8 36셀은 `raidfront` #11이 런타임 36행 = `tools/raidfront-verified-36.json` 및 legacy/repair 분리를 assert**하며 400 seed 통계 재탐색(tools 러너)은 재실행하지 않았다 → G03 이관(DEFERRED, 기존 보정값 불변). 60레벨 전수 SIM 표본은 endgame/run의 기존 표본(L1~306 기준 봇 등)으로 PASS.

## C. 247 기능 증거
완전성: ID 247/247 고유, #275 ASIS-FEATURE-MAP ID 집합과 일치, #279 AR-FEATURE-OWNERSHIP과 목표 모듈·담당 247/247 일치, 후보 시험 basename 모두 실존(단 bots는 helper), 앵커 심벌 437개 중 436개 고정 SHA 해당 모듈에 존재(`sw.VERSION`은 assets가 아닌 `squad/sw.js`에 존재).
상태: **VERIFIED 11 / PARTIAL 24 / STATIC 188 / BLOCKED 24 / MISSING 0**(이전 0/19/199/29). VERIFIED: F03-01, F03-02, F12-04, F13-03, F15-13, F17-05, F18-01, F22-02, F35-01, F36-02, F38-01 — assertion 본문을 직접 읽고 기능 설명 전체를 검증할 때만 승격. 신규 PARTIAL: F06-05, F18-02, F35-03, F36-01, F36-03, F29-01, F29-07, F30-01, F30-04, F32-01. 매핑 보정: F36-01/02/03 후보에 직접 시험이 없어 실제 근거 파일로 교체. 잔여 BLOCKED는 표현 판정(시각/소리/진동/Wake Lock) 필요 → U01/U02/U03.

## D. 검증 도구 검토
기준 SHA/clean/source blob 검증, baseline(JSON)과 실행 인터페이스(capture.mjs) 분리, actual 선출력 후 strict 비교·자동 갱신 없음, 결정론 해시와 입력 테이프 재현, 불일치 검출, CI(PR head에서 pinned legacy worktree 실행·actual artifact 보존) 모두 정상. **결함 없음 → 도구 수정 없음.** baseline.json의 `provenance`(V8) 문자열은 이력 메타데이터로 유지(기대값 불변 원칙). 참고: oracle workflow는 `squad/tests/ar-t01/**` 변경 PR에서만 돈다(legacy 고정이라 제품 PR과 무관, 의도대로).

## 후속 패키지 이관
- K01: F38-01 VERIFIED legacy 기준 + E-RNG/E-CAMP; 신규 hash/rand가 동일 값을 내는 차등 시험과 두 세션 interleave.
- C01: 기능 ID 0건; registry 참조 무결성 시험은 신규 작성(legacy expected 없음).
- B01~B05, G01: run/learn/endgame 기존 assertion + 25 TODO 값 재현.
- G02: endgame 무한·lab 결정론 + E-TAPE endless.
- G03: raidfront 36행 + E-TAPE raid 3종; 400 seed 통계 재탐색 실행 비용 확인 후 수행.
- M01~M05, P01: 각 VERIFIED/PARTIAL 행의 근거 시험을 차등 기준으로, F36-01 무한 정산·F35-03 가져오기 적용 보완.
- U01~U03, P03: 브라우저 3종 시험 재사용 + 실기기 시각/청각 판정(BLOCKED 24).
- 재현: 위 A/B 명령을 그대로 사용. 각 패키지는 AR-VERIFICATION-PROTOCOL 3절 표를 PR에 작성.

## 판정
- T01: **완료**(완료 기준 1~6 충족). 핵심 기준선 Node 재현, 29/29 시험 결과 기록, 기존 TODO와 도구 결함(0) 구분, 247 ID 증거·담당 연결, 차단 사항 식별, 후속 자체 검증 명령 제공.
- 리팩토링 착수 차단(검증 측면): 없음. 남은 착수 게이트는 검증 외 결정 — #279 승인/머지 및 target path·language 결정(설계 총괄/사용자).
- K01·C01: 검증 기준선 측면 **착수 가능**. 제품 구현 착수는 #279 승인 게이트를 따른다.
