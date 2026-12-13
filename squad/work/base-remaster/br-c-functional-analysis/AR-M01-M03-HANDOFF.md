# AR S3 — M01 진행·정산 / M03 방어 경제 인수

- 기준 main: ea7c1d950c136545af412b8c127bcece456346f5 (#351 merge, v2.104.0).
- 선행 #348/#351 G01~03 terminal facts; #286 M04 wallet; M02 roster contracts.
- 범위: domain 계획/후보 및 query. main 제품 writer, 전투 엔진, save, battle rules/state/L2 rules 변경 없음. A01까지 기존 제품 경로 유지.
- 상태: #353 최초 HEAD 3c87f0f 독립 검증 HOLD (P0 0 / P1 1). 474/474 및 CI 49096337101 PASS, 자동/위임 120건 및 실제 3모드 결과 정산 동등 확인은 사용자 전달 독립 보고 인수. P1 수정 HEAD는 신규 CI와 독립 재확인 전 HOLD.

## M01 계약

`domain/progress.js`: createProgress, progressFacts, cycleProgress, reduceProgress. 별/실패/최고/회차/학습·해금/무한 기록과 최초 엔딩 수령 flag. 조회는 불변.
`domain/settlement.js`: planCampaignSettlement, planEndlessSettlement, planEnding. 기존 core/roster/mates의 정책 함수를 재사용. 입력은 현재 snapshot + terminal facts + A01 admission에서 확정한 terms. 순서 있는 owner command와 events를 반환하고 저장하지 않는다.

- campaign/learning/patrol: par, support, coinPct, coinMultiplier, joyPct, activity, deck(legacy IDs), runLead(null 가능), currentLead, anyInput, restartCounts, receipt. questFacts는 실제 의뢰 평가 projection을 A01/M05가 제공. runLead와 currentLead는 서로 다른 개념. 포기 시 첫 gate 이후 실패 기록만, 지급/출격 효과 없음. 별/최초 부품/별 증가 보상/만족도 보너스 및 B 기록의 기존 순서 보존. 동일 run receipt이면 지급하지 않는다.
- endless: 보스 원장과 bank 합을 검증하고 한 번의 종료 계획에서 소비. 보스별 부품 및 M02 grant-resolved 신호/선택권, 기존 반올림, 시간 이정표의 최초 권리, 최고 기록. A01은 durable clock 및 terminal 원장을 확정하고 재시도 시 동일 입력을 사용한다.
- 최초 엔딩 gift는 진행 flag와 M04 grant가 함께 커밋되어야 한다.
- M05 campaign-finished/endless-finished는 result, runId, stable deck IDs, lead/supports, facts를 전달한다. 의뢰, 인연, 연구(labMeta), 마을 효과는 M05 owner. 기존 research bonus/조건을 재산정해야 하는 후속 책임이며 지금 별도 지급하지 않는다. record/log owner에도 committed events만 전달.

## M03 계약

`domain/defense.js`: createDefense, defenseFacts, defenseLaunchFacts, reduceDefense.
- ctx.progress=M01 snapshot, town/quest=M05 facts. wallet.balance/plan=M04 read/plan 포트. guard/raid/fort만 소유; bp 및 kits는 조회 projection에서만 주입. 기존 계산 함수를 재사용하되 임시 후보에서만 호출한다.
- 브리핑 조회: `defenseFacts(state,ctx,wallet,pick={})`에 UI의 현재 소모품 선택을 전달한다. `odds`는 실제 실행과 같은 `autoCalc` (정규화된 `cons` 포함), `briefing`은 `raidInfo`, `raidTwistInfo`, `raidScout`의 결과와 `showPlan`, 조건부 표시용 `plan`, `cons`, `consCost`, `autoCost`, `hireCost`를 반환한다. 정찰조가 다치거나 감시탑이 침식된 경우 기존 노출 정책 유지. 경보가 없으면 `odds`/`briefing`은 null. 기존 table/cache 참조는 복제 후 freeze한다. 선택 변경 시 같은 snapshot으로 조회를 다시 계산하고 A01 admission에서 같은 선택을 재검증한다.
- command: record-settle, sync-defense, heal-sortie, take-news, recruit, gear, hire-unit, promote, train, craft-kit, equip-kit, build-facility, repair-pay, direct-cons, auto, hire, terminal.
- 자동/위임은 현재 경보 c/k 확인, 비용 선검사 후 확정 roll tape 사용. 비용과 보상은 ordered delta로 M04 검증. 부족/낡은 target/누락 roll은 후보 반환 금지. RNG 생성·저장 및 admission은 A01.
- 시설 8종, 전용 슬롯, Lv 1~3, 설계도 0/1 보유 권리 및 승급 조건. 유료 수리는 scar/sleep target 확인. 무료 복구전의 admission 및 terminal target 확인. run-only/town ledger는 판내 정보이며 BROKEN을 영구 scar로 승격하지 않음. 기존 직접 패배 부상 정책, 자동 패배 침식 정책 유지.
- 직접 terminal은 G03 facts + rec/lead/receipt/rolls + 복구 target. 이미 커밋된 receipt는 무효과. DefenseVillageResult/DefenseTerminal/DefenseChanged는 commit 이후 전달. 직접 소모품 비용은 출격 admission에 결합.

## A01 필수 통합

1. 현재 durable snapshot과 revision에 대한 owner plans 생성. M04/M02/M03 및 M05 순서대로 후보를 축적하고 실패 시 전부 폐기. 실제 receipt는 동일 runId/attempt/command ID의 P01 단일 원장으로 확인한다(호출자가 임의 true/false 생성 금지).
2. G01~03 terminal facts와 admission terms, RNG tape, clock, repair target을 같은 복구 계약으로 보존. 재시도 시 새 난수/보상 생성 금지. 직접전 입장 비용도 원자적 admission.
3. CAS 성공 시에만 state/receipt/events 공개. S04~S06 복구/저장 보호 유지. 기존 main writer 교체는 이 단계에서 단 한 번 수행. S3 모듈 자체는 writer가 아님.
4. M05/기록/UI는 committed events 및 owner query 소비. 의뢰의 실제 전투 지표, 인연 및 연구 보너스 입력·순서 보존. 제품 E2E와 중복/충돌/재시도 저장 검증은 A01에서 수행.

## 요구 추적 / 실행 증거

| ID (AR-FEATURE-OWNERSHIP 기준) | 구현·기존 정책 | 신규 시험 |
|---|---|---|
| F08-03, F09-01, F10-02 | M01 progress/settlement: 별·학습·회차·순찰·해금 | campaign vectors, ending/learning/cycle |
| F18-01~06 | M01 campaign/endless/ending: 승패·최초·기록·이정표·포기 | first clear/replay/loss/quit, endless vectors |
| F19-01~05 | M01 ordered settlement/M04/M02, receipt 경계 | boss ledger, retry, first milestone, real reducers |
| F12-01/02/06 | M03 raidDue/raidNext/sync-defense, launch/briefing facts | alarm/direct admission, scout/tower visibility |
| F13-01~04 | M03 auto/hire, sideReward, cost/roll | auto/hire success/failure/shortfall, selection-aware quote vs execution |
| F14-01~09 | M03 recruit/gear/unit/train/promote/kit/heal | guard growth, kit inventory, healing |
| F15-01/02/12/13 | M03 build-facility/repair-pay/terminal | eight facilities x 3 levels, slots, repair |
| F19-07 | M03 terminal and ordered wallet plan | direct win/loss/blueprint/retry |

기존 #262 종료 정책 결정 및 #255 grant, #286 M04 검증(31/31 및 17 oracle vectors), S1 #348 인수 문서의 방어 검증 증거를 재사용한다. #145/#146은 테스트용 PR이고 별도 머지 대상이 아니다. 이번 신규 코드는 `squad/tests/ar-m01-m03/unit.mjs`의 보상/비용 비교, 부족/최초/재시도 및 파손/복구 경계 시험으로 검증한다. 기존 증거는 신규 시험 PASS로 간주하지 않는다. CD-BAL 수치 조정은 범위 밖.
