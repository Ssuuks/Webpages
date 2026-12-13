# AR-I-G02 S2 — 인수 (HOLD: exact HEAD 실행/독립 검증 전)

기준 #348 merge c8fe8e7fed45791e384075fcf1ce944b64d9b903, #349 선행 HEAD c0d03d1885feb1a36caa6895acabf7a3550fcd83 (문서만, 먼저 머지). v2.103.0→2.104.0; BR rules 10/L2 11, 카탈로그·공용 전투 불변. AR-RESUME-WORKBOARD §4.1 및 AR-ARCHITECTURE G02, #262 승인(포기/전멸 보상 동일 종료 1회), #280 oracle 인수. 구 PR 전체 머지 금지.

## 제품 책임 및 결과
- mode/endless.js: 기존 newEndless/nextSegment, 유물·카드 생성/선택/재굴림, mutRoll/mutSeg, trimB/startSegmentB, 상자·보스 정책을 명시 포트로 추출. core의 공개 façade 및 공용 buildSegment/planChunks/primitive와 기존 숫자·RNG 순서 유지. 기존 BR E07 endless-product의 scratch→typed command→checkpoint/stamp 경계 유지.
- endless-session은 논리 구간과 BR epoch를 구분한다. offer ID는 BR과 동일; mode.offerGeneration을 선택/재굴림 성공 때 증가시킨 offerToken으로 오래된 UI 요청을 거부한다. 소비된 공급 stamp는 활성 modifier와 별도이며 같은 논리 구간/arena/reload에서 재지급 금지. mode와 BR checkpoint 동시 저장. 초기 출격 권리/비용/무료권/S05/S06 기존 writer 유지. 끝난 판의 새 지급 경로 금지.
- recordEndlessBoss는 처치 시 base coin·parts/egg roll 1회; creditEndlessBoss는 기존 완벽 bonus·정비 trimCoin·bankDelta만 같은 행에 확정. bankDelta=coin+bonus+trimCoin. 전체 bank는 원장 합. egg는 bag 보유 시점의 확률로 기록, final relic 상태로 재굴림 금지. G02는 영구 재화에 쓰지 않는다.
- endlessSettlementFacts terminal-only: runId/kind/outcome/cause, segment/bosses/kings, ledger/baseBossCoins/bank/parts/crateCoins/kills/troops/specials/stats/tick/seconds/coinMultiplier, policy(해금/화염/유물/변이/선택/완벽/아슬아슬), deck(coin 지원만이 아닌 전체 출격 동료), contribution. terminalClock은 실제 종료 최초 시점에 고정하고 JSON checkpoint에 보존한다. 기존 writer의 정산 시점 st.t(종료 연출 시간 포함)는 변경하지 않음; M01/A01은 legacy 이정표와 동등성을 위해 실제 내구 settlement checkpoint clock을 별도 입력으로 사용. JSON 재개 및 읽기 전용 deep freeze. 포기 시 기존 저장 checkpoint 복원→BR abort→기존 settleEndless, 같은 runId receipt. 기존 영구 지급 금액 계산은 이번에 바꾸지 않음.
- M01: 위 bank/parts를 **한 번만** 소비; 기존 endlessCoins = round((bank+floor(kills/10))*(1+현재 승인 coinPct/100))+crateCoins, 기존 supportCoinMultiplier·milestoneMul 적용. M01이 prevBest, grantBoss(deck,segment,prevBest), milestone 최초/횟수, 부품/신호/코인/기록·통계를 기존 정책으로 계획. M03은 G03 ledger와 별개(원정 종료 마을 이벤트만 기존 owner 명령). A01/P01/M04 단일 writer/receipt/CAS, start 비용·무료권 최신 권리, S05/S06, 손상/탭/저장 실패. P02는 결과/원장 읽기 전용.
- endlessOptionsFromRoster(M02, admission): 시작/화력/영웅·지원·탄종(소유 cure, 엔진 execute)·총·공명·최종 강화/시작 방호. 승인된 admission은 실제 보급 적용 start, 전체 판내 탄 후보(기본 AMMO_IDS2)와 별 권리, 유물/학습/해금 제공. 영구 M02 소비 연결은 A01, 상세 kit/stat/cooldown/coinPct는 A01/AR-EQ; 기존 실제 제품 경로 불변.

## FUT 의사결정 (현행 잠정값 유지; 승인 전 구현 금지)
- 불굴: 출격 1회 전멸 시 20명, 마지막 응급: 논리 구간 1회 전멸 시 10명, 수혈: 구간 1회 9명 이하에서 15명. 명부 우선 회복 후 부족분 증원 허용, 순서 마지막 응급→불굴→수혈, arena/reload는 초기화 아님. 고성장 구간에서 10~20명은 화력 급락으로 보험 가치가 작다. 권고 A: 불굴은 기존 역할대로 기존 구간 바닥선 segFloor(k) 100%의 복구(출격 1회), 마지막 응급 바닥선 50%(구간 1회). 1구간은 실제 시작 병력으로 대체(제안). B(k)는 바닥선×1.5인 별도 생성 기준이므로 혼용하지 않음, 수혈은 실제 구간 시작 병력 50% 미만에서 부족분 일부(구간 1회)로 전멸과 구분; 현재 병력/바닥선/실제 시작/peak/회복 명부 분리, 회복 가능한 명부 우선·증원 상한과 특수병 자동 복귀 금지, 전멸 보호 우선순위 유지. 동적 비율·명부/중복 조건에 새 엔진 규칙 필요할 수 있어 사용자 승인 후 별도 CD 구현. 대안 B 현행 고정량 유지/수치만 CD-BAL(후반 보험 가치 낮음). A 승인 없이는 현행 유지.
- 공명기: 현행 본대·공격 특수병 적중 12% → 공격력 30% 반경 1.5 광역, 같은 대상 0.6초 제한·공격당 1회. 원본 시너지·폭발·톱날 피해 ×1.3은 조합을 노린 전문 유물, 원천 구분/오폭/재귀/중복 제한 필요. 권고: 현행 유지(범용 유물), 조합 특화가 필요하다는 사용자 결정 시 원본 방향의 원천별 강화(일반 공격에 미적용, 후속 재귀 금지, 적 대상만) 별도 승인/실측. 새 공통 규칙 및 최종 수치 CD-BAL 전 임의 변경 금지.
- 진격 북 drum, 폭약 배낭 charge, 사다리 ladder: ENDLESS_DEFERRED_RELICS/RELIC_CUT 유지. 기존 소유/해금 목록 삭제하지 않음, 현재 개편 판 신규 공급 제외. 이유: CD에서 기존 행동 원천·공급을 보류했으므로 효과를 임의 복원하면 승인 밖 전투/경로 변경. FOE §5.4: 기존 12행 인수, 신규 배치 미승인; ST-03R/SCENARIO→BR10/AP/U02.

## 요구→심벌→증거 (실행 전)
| ID | 정본/구현 | 시험/판정 |
|---|---|---|
| F10-01/03/04 | core.buildSegment, modeNewEndless/modeNextSegment, endlessSession | multi-seed/실제 road→boss→offer→restore→road, terminal; 증거 부족(미실행) |
| F11-01~05/07 | modeMakeOffer3/modeRelicOfferB/modePickCardB/modeRerollCards/modeTrimB/modeStartSegmentB, planEndlessLoadout | 기존 E07 + 신규 stale/구간·arena stamp/roster, 보류 유물; 증거 부족 |
| F11-06 | modeMutRoll/modeMutSeg, 기존 catalog | 다중 시드 대왕 정책(유물/변이/재굴림/다음 구간 공급) 및 기존 회귀; 고정 oracle 차등은 독립 검토 필요 |
| #262/ledger | recordEndlessBoss/creditEndlessBoss/endlessSettlementFacts, main.abandonRun | 신규 immutable ledger/abort restore, 기존 S05/S06; 증거 부족 |
| FUT 두 건 | 위 사용자 결정 제안, 현행 유지 | 승인 전 기능 변경 금지; CD-BAL/별도 승인 정상 이관 |
| M01/M03/A01/P02 | 위 결과·입력 및 영구 owner | 정상 이관 |
명령: node --test squad/tests/ar-*/unit.mjs (경량 CI), 관련 E07/08 실제 제품·저장, #280 oracle 및 main 차등. 개발자는 실행 전 결과를 PASS로 표기하지 않는다. 필수 실제 loss/aborted·다중 시드 생성/카드/유물/변이·supply arena/재진입·캠페인/방어 회귀·저장/브라우저 및 독립 검토 전 HOLD. 30→80, P0/P1 해결, P2 이관, 사용자만 머지.
