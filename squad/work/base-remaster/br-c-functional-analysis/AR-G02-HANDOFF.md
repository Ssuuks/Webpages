# AR-I-G02 S2 — 인수 (검증 완료 사용자 확인, 머지 대기)

기준 #348 merge c8fe8e7fed45791e384075fcf1ce944b64d9b903, #349 선행 HEAD c0d03d1885feb1a36caa6895acabf7a3550fcd83 (문서만, #349 머지 확인). v2.103.0→2.104.0; 사용자 승인 FUT-REVIVE에 한해 BR rules 11/schema 6/state 5, L2 rules 11 불변. 회복 카탈로그 3종·공통 BS/BR 계약만 변경. AR-RESUME-WORKBOARD §4.1 및 AR-ARCHITECTURE G02, #262 승인(포기/전멸 보상 동일 종료 1회), #280 oracle 인수. 구 PR 전체 머지 금지.

## 제품 책임 및 결과
- mode/endless.js: 기존 newEndless/nextSegment, 유물·카드 생성/선택/재굴림, mutRoll/mutSeg, trimB/startSegmentB, 상자·보스 정책을 명시 포트로 추출. core의 공개 façade 및 공용 buildSegment/planChunks/primitive와 기존 숫자·RNG 순서 유지. 기존 BR E07 endless-product의 scratch→typed command→checkpoint/stamp 경계 유지.
- endless-session은 논리 구간과 BR epoch를 구분한다. offer ID는 BR과 동일; mode.offerGeneration을 선택/재굴림 성공 때 증가시킨 offerToken으로 오래된 UI 요청을 거부한다. 소비된 공급 stamp는 활성 modifier와 별도이며 같은 논리 구간/arena/reload에서 재지급 금지. mode와 BR checkpoint 동시 저장. 초기 출격 권리/비용/무료권/S05/S06 기존 writer 유지. 끝난 판의 새 지급 경로 금지.
- recordEndlessBoss는 처치 시 base coin·parts/egg roll 1회; creditEndlessBoss는 기존 완벽 bonus·정비 trimCoin·bankDelta만 같은 행에 확정. bankDelta=coin+bonus+trimCoin. 전체 bank는 원장 합. egg는 bag 보유 시점의 확률로 기록, final relic 상태로 재굴림 금지. G02는 영구 재화에 쓰지 않는다.
- endlessSettlementFacts terminal-only: runId/kind/outcome/cause, segment/bosses/kings, ledger/baseBossCoins/bank/parts/crateCoins/kills/troops/specials/stats/tick/seconds/coinMultiplier, policy(해금/화염/유물/변이/선택/완벽/아슬아슬), deck(coin 지원만이 아닌 전체 출격 동료), contribution. terminalClock은 실제 종료 최초 시점에 고정하고 JSON checkpoint에 보존한다. 기존 writer의 정산 시점 st.t(종료 연출 시간 포함)는 변경하지 않음; M01/A01은 legacy 이정표와 동등성을 위해 실제 내구 settlement checkpoint clock을 별도 입력으로 사용. JSON 재개 및 읽기 전용 deep freeze. 포기 시 기존 저장 checkpoint 복원→BR abort→기존 settleEndless, 같은 runId receipt. 기존 영구 지급 금액 계산은 이번에 바꾸지 않음.
- M01: 위 bank/parts를 **한 번만** 소비; 기존 endlessCoins = round((bank+floor(kills/10))*(1+현재 승인 coinPct/100))+crateCoins, 기존 supportCoinMultiplier·milestoneMul 적용. M01이 prevBest, grantBoss(deck,segment,prevBest), milestone 최초/횟수, 부품/신호/코인/기록·통계를 기존 정책으로 계획. M03은 G03 ledger와 별개(원정 종료 마을 이벤트만 기존 owner 명령). A01/P01/M04 단일 writer/receipt/CAS, start 비용·무료권 최신 권리, S05/S06, 손상/탭/저장 실패. P02는 결과/원장 읽기 전용.
- endlessOptionsFromRoster(M02, admission): 시작/화력/영웅·지원·탄종(소유 cure, 엔진 execute)·총·공명·최종 강화/시작 방호. 승인된 admission은 실제 보급 적용 start, 전체 판내 탄 후보(기본 AMMO_IDS2)와 별 권리, 유물/학습/해금 제공. 영구 M02 소비 연결은 A01, 상세 kit/stat/cooldown/coinPct는 A01/AR-EQ; 기존 실제 제품 경로 불변.

## FUT 의사결정 (사용자 승인)
- G02-FUT-REVIVE: 공통 loss.revive 확장 승인. 기존 정수 목표/문턱 호환; 기준 runStart/segmentStart/segmentFloor/segmentPeak/runPeak/current/recoverable, fixed/ratio target/add/deficit, 독립 threshold basis/ratio 및 lt/lte, minTroops, 명부 한도 선택. 임의 수식 없음. 실제 구간 시작/최대 병력은 BR checkpoint, 바닥선은 G02 StageSpec에서 주입; 첫 구간은 실제 시작 병력 fallback. beginSegment만 초기화, arena/reload 불변. 명부 우선 소진/특수병 사망·중복 사용·기존 순서 유지; 산술 게이트는 기존 별도 경계. 불굴 100%/출격 1회, 마지막 응급 50%/구간 1회, 수혈 1명 이상 및 시작 병력 50% 미만에서 부족분 30%/구간 1회(명부 한도). 수치는 catalog/combat-tuning.js RECOVERY_TUNING의 공유 정본, 카탈로그/roster 표시가 동일 값 참조. basis/method/threshold/uses는 battle-growth.js 데이터. CD-BAL provisional, 사용자 승인 없이 최종 조정하지 않음.
- G02-FUT-RESONATOR: 사용자 결정 현행 유지·CD-BAL 이관 확정. 원천 증폭 미구현. 현행 12%/30%/1.5m/0.6초 유지.
- 진격 북 drum, 폭약 배낭 charge, 사다리 ladder: ENDLESS_DEFERRED_RELICS/RELIC_CUT 유지. 기존 소유/해금 목록 삭제하지 않음, 현재 개편 판 신규 공급 제외. 이유: CD에서 기존 행동 원천·공급을 보류했으므로 효과를 임의 복원하면 승인 밖 전투/경로 변경. FOE §5.4: 기존 12행 인수, 신규 배치 미승인; ST-03R/SCENARIO→BR10/AP/U02.

## 요구→심벌→증거
| ID | 정본/구현 | 시험/판정 |
|---|---|---|
| F10-01/03/04 | core.buildSegment, modeNewEndless/modeNextSegment, endlessSession | multi-seed/실제 road→boss→offer→restore→road, terminal; 경량 CI 실제 도로/아레나/offer/복원 통과 |
| F11-01~05/07 | modeMakeOffer3/modeRelicOfferB/modePickCardB/modeRerollCards/modeTrimB/modeStartSegmentB, planEndlessLoadout | 기존 E07 + 신규 stale/구간·arena stamp/roster, 보류 유물; 경량 CI 통과 |
| F11-06 | modeMutRoll/modeMutSeg, 기존 catalog | 다중 시드 대왕 정책(유물/변이/재굴림/다음 구간 공급) 및 기존 회귀; 고정 oracle 차등은 독립 검토 필요 |
| #262/ledger | recordEndlessBoss/creditEndlessBoss/endlessSettlementFacts, main.abandonRun | 신규 immutable ledger/abort restore, 기존 S05/S06 경량 회귀 통과 |
| FUT 두 건 | 사용자 승인 recovery 계약/카탈로그, 공명기 현행 유지 | 상대 회복 구현·범위 시험, CD-BAL 수치/공명기 정상 이관 |
| M01/M03/A01/P02 | 위 결과·입력 및 영구 owner | 정상 이관 |
명령: node --test squad/tests/ar-*/unit.mjs (경량 CI), 관련 E07/08 실제 제품·저장, #280 oracle 및 main 차등. 개발자는 실행 전 결과를 PASS로 표기하지 않는다. 실제 제품/브라우저 및 oracle 차등은 개발자 직접 재실행하지 않음; 사용자가 독립 검증 완료를 전달했으나 상세 보고서/판정별 증거는 PR에서 확인되지 않음. 30→80, P0/P1 해결, P2 이관, 사용자만 머지.

## S2 종료 기록 (2026-12-13)
- 제품 검증 HEAD f1e1e973534de1dab40b4c245ed3186ec1b1ba42: [CI #49090552949](https://github.com/Ssuuks/Webpages/actions/runs/49090552949) 464/464, 실패/skip/todo 0. 최초 463/463에서 회복 신규 시험 추가. 사용자 독립 검증 완료 통보 수신. 개발자가 별도 브라우저/oracle 독립 시험을 수행했다는 의미는 아니다.
- #349 머지 완료. 최신 main 86a148f9ea013387eb2e136d801ffb65e9eb4485의 변경과 S2 변경의 blob-level 3-way 비교 결과 충돌 0. 동기화는 S2 제품 blob 그대로 유지하고 main 아트 변경 보존. #351 머지 후 S3 M01/M03 착수. S3는 위 terminal/ledger 계약만 소비하고 전투 변경/기존 전체 재검증 금지.
