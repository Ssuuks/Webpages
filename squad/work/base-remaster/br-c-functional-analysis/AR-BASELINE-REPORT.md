# AR-BASELINE-REPORT — T01 (v1.1; execution evidence below)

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
