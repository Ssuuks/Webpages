# AR-I-G01/G03 — S1 인수 (GO · #348 머지 완료)

기준 main 61e425a32fb149476e57e7c189dcc27a13cd9398, #346 및 #343 E08 GO. v2.102.1 → v2.103.0, BR rules 10/L2 rules 11 그대로. AGENTS 및 AR-RESUME-WORKBOARD §4 적용.

2026-12-13 #348 merged, main `c8fe8e7fed45791e384075fcf1ce944b64d9b903`. 제품 증거는 아래 기존 SHA를 인수하며 재실행하지 않음. S2 착수는 [작업판 §4.1](AR-RESUME-WORKBOARD.md#41-s1-종료-및-s2-실행-프롬프트-2026-12-13) 참조.

## 제품 경계
- mode/campaign.js: createCampaignGenerator, campaignLearning. 기존 CAL/CYC 선택, attempt/bare, 실제 회차별 캐시 및 4회차 표 재사용, 누락 표 RangeError 유지. core.prepareLevel façade와 공용 buildLevel0/배치 primitive 유지; G02 buildSegment/RNG 변경 없음.
- main.campaignScreen → campaignLaunchOptions → 기존 E07 createCampaignSession. 1회차 캠페인/2회차 학습/3+ 순찰/명시 attract, 영웅 Lv/charge·지원·탄종 정규화 그대로. 해금/입장 및 지원 비용 기존 app/writer 보존, A01 이관.
- mode/defense.js: selectRaidRow/Mix/Plan 및 prepareRaidScreen. 기존 표/외삽, 청크, 수비대·장비·공병·소모품·Lv3 리더, D8 전선 시간표/도둑 전환/8시설 배치 추출. core API 호환, shared buildRaid0/raidTwist 및 screen shell은 명시 포트로 재사용. E07 raid adapter/BR 전투 실행 유지.
- M02 projectLoadout은 아직 영구 상태 통합 전: campaignOptionsFromRoster(snapshot,{support}) → campaignLaunchOptions, raidOptionsFromRoster(snapshot,garrison) → newRaid. 실제 제품 legacy 입력은 같은 정규화/생성 경로 사용. M02의 hero/support ID·level, 시작/화력·ammo·star charge는 소비 포트 제공. defense leaderRef만, 고정 Lv3 보존. E06 kit scaling에 M02 stat을 중복 적용하지 않음; click G02, cure→execute 승인 차이 유지. coinPct, permanent state/admission 및 M02 kit/stat/cooldown/passive 효과 상세 대조는 A01/M01/AR-EQ.

## 결과 계약
- campaignSettlementFacts: terminal-only runId/kind/level/cycle/tag/grade/outcome/cause/troops/kills/crateCoins/specials/unresolved. BR result.stats/kill/contribution 읽기. M01은 기존 launch par·지원·별·coinsFor·supportCoinMultiplier·이전 진행으로 delta 계획; learning/attempt/bare는 level/checkpoint input. attract 정산 금지.
- raidSettlementFacts: terminal-only runId/kind/level/cycle/k/fix/grade/outcome/cause/troops/kills, facility 원장(index/def/id/scope/lv/state/dur/durMax/broke/damage/absorbed/breach/healed/acts). townFacilities와 runOnlyFacilities 분리. 공병 및 legacy wall은 run-only, 동일 barricade def도 index 분리. INACTIVE(침식/미활성)와 BROKEN(판내 파손)은 별개. renderer는 town prefix index 사용. M03이 영구 scar/수리 및 receipt 결정; 판내 파손을 자동 영구 파손으로 승격하지 않음.
- 기존 S04 main.finishNow → raid journal → applyRaidSettlement → receipt 그대로. 신규 ledger 영구 지급 경로 없음. 직접/복구 일반 checkpoint API 없음. 캠페인 기존 checkpoint version/저장 보호 유지. M03/A01/P01은 repository/receipt 단일 통합 책임, P02는 read-only 결과/통계.

## 요구사항·검증
| ID | 구현/정본 | 증거 및 판정 |
|---|---|---|
| F03-07/08 F08-01/02 F38-03/04 | campaignLearning/createCampaignGenerator | 신규 unit 보정표·cache·누락 및 L1~60, 기존 E07 240 layout; CI 신규 6/6 및 독립 캠페인 생성 420건 동등; 충족 |
| F09-02/03 | campaignLaunchOptions, main/attract | 신규 unit 종류·M02·JSON 및 E07 terminal/restore; Chromium 캠페인 패배·이어하기 확인; 충족(전체 GUI는 AR-EQ) |
| F12-03/04/05 | selectRaidRow/Mix/Plan, prepareRaidScreen | D8 36행 및 legacy/repair; E07 실제 BR 시험; D8 11/11, 독립 방어 상태 672건 동등 및 Chromium 직접 방어/복구 확인; 충족 |
| F15-03~11 | 기존 BR 8시설 및 raidSettlementFacts | 신규 중복 barricade/INACTIVE/BROKEN/실행 원장; #145/#146 기존 증거 인수, 독립 시설/침식·중복 정산 확인; 충족 |
| M01/M03/A01/P02 | 결과/입력 포트, S04 보존 | 정산 재개발 제외, 후속 owner 정상 이관 |
| FOE §5/5.2 | FOE-BOARD §5.3 | 12행 기록; 신규 배치 보류 |
| G02 | 공용 생성 façade 및 projectCampaignStage 불변 | 기존 E07 G02 회귀, S2 인수 |

검증 기준 제품 HEAD `834b4990051938f937c7aec44304580d054af97d`, 독립 비교 main `83be45922b1984a552e280ddcae2c26f85b2ff84`. 개발 CI [#49086021524](https://github.com/Ssuuks/Webpages/actions/runs/49086021524/job/150991535457): 457/457, 신규 6/6, fail/skipped/todo 0. 명령: node --test squad/tests/ar-*/unit.mjs. #261 Runner 계약/시험은 terminal/JSON/공정성 인수 증거, #289 M02 인수. 구 PR 전체 머지 금지.

**독립 검증 인수(사용자 전달 보고, 2026-12-13)**: 캠페인 생성 420건, 방어 상태 672건, 실제 전투 34,404틱 최신 main과 일치. #280 고정 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df` 배치/방어 표 일치, 캠페인 게이트 속성 차이는 기존 main 변경. Chromium 캠페인 패배·이어하기, 직접 방어 보상 1회, 무료 복구 침식 한 곳만 해제, 새로고침 중복 정산 없음. 독립 로컬 457/457 및 D8 11/11. P0/P1/P2 0건, GO. 개발자가 직접 재실행한 결과가 아닌 별도 검증 보고의 인수이며, 개발 시 clone 제한은 독립 증거로 해소. 종료 문서 갱신은 제품 코드/시험/버전 무변경; 기존 검증 SHA 증거 재사용. 전체 AR-EQ 및 실기 게이트는 유지. 사용자만 머지.

## G02 인수
S1 머지 뒤 최신 main 확인. core.prepareLevel/buildRaid/newRaid/raidRow/raidMix/raidPlan façade 및 shared buildSegment/planChunks, projectCampaignStage(content,level,{scope,endless}) 유지. 공용 생성부를 재추출할 경우 S1 mode 정책 복제 금지. G02 도로/arena epoch, reward ledger/offer/reroll, FUT-REVIVE/RESONATOR 및 보류 유물, FOE §5.3 필수 인수. G02 전체, 영구 정산 및 밸런싱은 S1 범위 밖. 기존 후보를 실제 배치로 승인하지 않음.
