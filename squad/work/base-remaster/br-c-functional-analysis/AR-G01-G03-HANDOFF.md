# AR-I-G01/G03 — S1 인수 (검증 전 HOLD)

기준 main 61e425a32fb149476e57e7c189dcc27a13cd9398, #346 및 #343 E08 GO. v2.102.1 → v2.103.0, BR rules 10/L2 rules 11 그대로. AGENTS 및 AR-RESUME-WORKBOARD §4 적용.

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
| F03-07/08 F08-01/02 F38-03/04 | campaignLearning/createCampaignGenerator | 신규 unit 보정표·cache·누락 및 L1~60, 기존 E07 240 layout; 실행 전 증거 부족 |
| F09-02/03 | campaignLaunchOptions, main/attract | 신규 unit 종류·M02·JSON 및 E07 terminal/restore; GUI 미실행 |
| F12-03/04/05 | selectRaidRow/Mix/Plan, prepareRaidScreen | D8 36행 및 legacy/repair; E07 실제 BR 시험; 이전 #130 D8 증거 인수 |
| F15-03~11 | 기존 BR 8시설 및 raidSettlementFacts | 신규 중복 barricade/INACTIVE/BROKEN/실행 원장; #145/#146 기존 증거 인수 |
| M01/M03/A01/P02 | 결과/입력 포트, S04 보존 | 정산 재개발 제외, 후속 owner 정상 이관 |
| FOE §5/5.2 | FOE-BOARD §5.3 | 12행 기록; 신규 배치 보류 |
| G02 | 공용 생성 façade 및 projectCampaignStage 불변 | 기존 E07 G02 회귀, S2 인수 |

명령: node --test squad/tests/ar-*/unit.mjs (squad-ar-light), 신규 ar-g01-g03/unit.mjs. #261 Runner 계약/시험은 terminal/JSON/공정성 인수 증거, 구 PR 전체 머지 금지. #280 고정 oracle c8e037a9b3da520f09ee154a573154ffab7cd5df 비교 재실행 필요. #289 M02 인수. E08 전투/정산/성능 무변경 증거 재사용; 새 HEAD 합격으로 표기 금지. 로컬 clone DNS 제한으로 직접 실행·브라우저·고정 oracle 재실행 미확보. CI 및 필수 검증·독립 리뷰 전 HOLD. 사용자만 머지.

## G02 인수
S1 머지 뒤 최신 main 확인. core.prepareLevel/buildRaid/newRaid/raidRow/raidMix/raidPlan façade 및 shared buildSegment/planChunks, projectCampaignStage(content,level,{scope,endless}) 유지. 공용 생성부를 재추출할 경우 S1 mode 정책 복제 금지. G02 도로/arena epoch, reward ledger/offer/reroll, FUT-REVIVE/RESONATOR 및 보류 유물, FOE §5.3 필수 인수. G02 전체, 영구 정산 및 밸런싱은 S1 범위 밖. 기존 후보를 실제 배치로 승인하지 않음.
