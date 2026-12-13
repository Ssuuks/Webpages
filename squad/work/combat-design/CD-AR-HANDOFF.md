# CD → AR 인수 계약 (E08 HOLD)

기술 기준선은 #340 머지 `9f4d6aff6014de67a01ef7a8cd5b6ade10ba80cf`의 `squad/`와 E08 검토 변경이다. 동시 반영된 #338/#341은 아트 정본 변경으로 실행 기준에 영향 없다. 제품 v2.102.0, Battle rules 10/state 4, L2 rules 11. 고정 AS-IS oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df`는 과거 참고 테스트 전용, 신규 기대값으로 사용하지 않는다. 독립 기준 Catalog BR hash `e6394a5b`, L2 hash `404cc6eb`; 동등성 판단은 SHA-256 identity를 사용한다. E08 종료 기준 SHA는 차단 수정 후 실제 성공한 HEAD로 확정. [E08 결과·차단](CD-E08-RESULT.md) 해소와 사용자 승인 전 AR 개발 재개·머지·출시는 하지 않는다.

## 공통 계약

- `battle/product.js:createProductBattleContent()` 정본을 최초 한 번 조립. `runtime.js:createBattle({config,content,ports})` 또는 `restoreBattle({checkpoint,content,ports})`. `step({dir,tx,skill})` 고정 tick, `command` 명시적 변경, `facts/view/cues/result` 읽기. `state/l2view`는 진단·시험용; UI가 판정 및 RNG를 복제하지 않는다. `result`는 terminal에서만 읽고, 영구 보상은 runtime에서 계산/지급하지 않는다.
- E03 §10 checkpoint는 JSON, rules·두 catalog identity·resolved config·mode 상태·L2 상태·RNG·큐·tombstone 포함. 명령/틱 경계에서만 저장. 메타데이터, BR checkpoint와 모드의 ledger/stamp/offer는 함께 보존; 소비 전 fact/partial FFI 상태를 보상 지급으로 해석 금지. 구 저장 migration 없음.
- 구 활성 판 UUID·Web Lock은 현재 `squad.run.v1`의 공유 writer 경계, 영구 `squad.v1`은 마지막 성공 receipt를 확인 후 판 정리. P01/A01의 브라우저 저장소·CAS/epoch·cmdId receipt로 후속 통합할 때 성공, 재시도, 손상, 이중 지급, BFCache, 오래된 탭을 독립 시험. 읽기 가능한 기기의 쓰기 거부는 메모리 저장 성공과 구분.
- `productRequiredAhead`는 실 stage/시설/무기의 범위에서 계산; 고정 숫자를 복제하지 않는다. D01 처리 전에는 신규 생성 밀도나 wave/child의 안전 상한을 확정하지 않는다. L2 형상 cap을 올리면서 문제를 숨기지 않는다. D02 후반 p95/긴 프레임과 함께 인수.

## 담당별 읽기·쓰기

| 담당 | 인수 및 경계 |
|---|---|
| G01 | `campaign-session/projectCampaignStage`의 기존 60×회차 및 학습·순찰·시연 입력을 유지. L1–60 배치/등급/해금/학습 선택은 G01; gate/foe/boss 판정은 BR/L2. 종료는 `campaignSettlementFacts`/result. 포효·페이즈·시각 장식은 신규 카탈로그; 등급은 일반/정예/대왕. 배치 후보는 FOE §5의 승인만. |
| G02 | `makeEndlessProduct/createEndlessSession`: 도로 구간 stamp와 arena epoch 구분. `onFact` bossDown → deterministic reward RNG/ledger, offer ID·후보 표, reroll/choose; scope 공급은 같은 원자 적용·소비 뒤 stamp 유지. 구 `cure` 소유/해금은 보존하되 실제 엔진 `execute`, 총 ★/Lv 별도. 최종 한 번의 정산은 M01/A01. 시작 보급 전액/무료권/선택을 최신 저장에서 검증. C01/C02와 G02-FUT 두 과제는 E06 정본을 별도로 인수. |
| G03 | `createRaidSession`: 직접/복구의 StageSpec·시간 전선·레이아웃, 시설 8종 기여/판 내 파손, 공병 등 run-only 시설을 영구 시설과 구분. 직접 방어 일반 이어하기 없음. 자동/위임 추정은 M03 기존 경제·권리. 결과 write 실패는 S04 독립 닫힘 후 확정. |
| M01/M02/M03/M04/M05 | M02의 영구 성장·편성을 launch projection으로 제공(영웅·지원/레벨/능력 참조). M04는 실제 차감·지급, M01은 결과→성장/별/보상 ledger 계획. M03은 시설 소유·침식·복구/경보에 대한 영구 영수증; M05는 순수 진행 query 및 마을 일수/의뢰/연구. BR은 이 영구 상태를 직접 쓰지 않음. |
| N01/N02/N03 | 장면/인연/정착의 event·fact는 M01/M02/M05/P01과 연계. `cue`는 효과 표시일 뿐 영구 권리를 인정하지 않음. 완료/확인 기록은 idempotent cmdId. |
| P01/P02/A01 | 전체 제품 변경은 A01 단일 writer 조립. P01은 run state·ledger·receipt 원자 commit과 version/hash/CAS; P02는 result.stats·이벤트의 읽기 전용 로그, 기록 오류가 판정을 변경하지 않음. 권한/쿼터, 새 버전, 전원 중단, 동시 탭, 활성 판과 보상 실패를 분리. |
| U01/U02/U03 | Battle View/cue에서 기하/actor/ability/HP/경고를 읽고 플레이 입력만 전달. UI 시간·카메라·속도나 이펙트는 RNG/판정 권한 없음. 실제 열고 쓰는 카드/보급/시설 설명은 승인 Catalog/모드 정책에서 읽음. |

**재개 권고 순서(아직 미승인):** E08 D01/D02 및 저장 실패 차단의 정확한 HEAD 재검증 → 사용자 승인 → 기존 K01/C01/M02/M04/P01 재사용, G01/G02/G03 독립 착수 → 결과 계약을 쓰는 M01/M03 및 P02 → M05/N01–03의 선행 계약 순 → A01 → U01–03 → AR-EQ. CD-BAL, 서사/아트, 승인된 신 콘텐츠는 각각 별도 게이트. 기술 차단을 수치 밸런스나 아트 단계로 미루지 않는다.

**E08 보완 중간 인수:** D01은 입장과 동적 활성창에서 기존 L2 복합 원 예산을 검사한다(상한/전투 수치 불변). S04는 직접/복구의 확정 종료 정보만 별도 `squad.raid.result.v1`에 staging하고 `squad.v1`의 동일 run receipt commit 뒤 UI/삭제를 수행한다. 활성 판 이어하기는 도입하지 않으며 기존 캠페인 checkpoint와 독립이다. A01/P01 인수 시 같은 단일 writer/receipt 정책으로 통합할 것. D02 파생 캐시는 저장/hash 밖에 있고 기존 기여 순서를 유지한다. 이 변경들의 정확한 HEAD 검증 및 실측이 남아 있으며 AR 재개 승인 전 계약을 최종 확정하지 않는다.

**외부 최종 교차검증 후속:** [보고서](https://github.com/Ssuuks/Webpages/pull/343#issuecomment-7668256710)는 아키텍처/AR 인수 가능, D01 및 결정론/최적화 안전성 충족, 종료 차단 P1 1건(shot gate 전멸)과 관련 P2 1건을 보고했다. R3 전멸 barrier와 terminal checkpoint 예외 처리를 최소 보완했다. 기존 D02 CPU4× 목표 충족 및 S04~S06 증거는 변경 영향에 따라 인수. 수정 HEAD의 좁은 회귀와 사용자 승인 전에는 HOLD. Galaxy 실기 이관은 사용자 승인 대상.
