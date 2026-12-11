# BR-C 상세설계 — 설계 결정(DD)·사용자 결정 목록(UD)·계약 변경 절차

D01~D08(사용자 승인)은 다시 열지 않는다. 아래 DD는 설계 총괄이 확정한 기술 세부이며, 바꾸려면 §3 절차를 따른다. UD는 제품/UX 정책으로 2026-12-11 사용자가 모두 결정했다(§2). 상세설계는 같은 날 사용자 승인으로 확정·종료되었다 — 이후 변경은 §3 절차의 계약 변경으로만 한다.

## 1. 설계 결정 (DD)

| ID | 결정 | 근거 |
|---|---|---|
| DD01 | 게임 시간 = `counters.day`(정산된 출격 수). 벽시계는 영구 상태·규칙에 없음 | 결정론·재현, 레거시 send.js도 출격 수 기준 |
| DD02 | 경제·콘텐츠 무작위 = `unitRoll(saveSeed, purpose, ...키)`(저장 cursor 없음). 전투 = mulberry32(deriveSeed) | 재시도해도 같은 결과(Q02), 커밋된 결과 재굴림 불가 |
| DD03 | 저장 = IDB 레코드 1개(envelope), 쓰기 1회 = readwrite tx 1개, CAS(revision+epoch+active) | SV01 원자성 최소 구현. 분할은 측정상 필요할 때만 |
| DD04 | 명령 파이프라인(멱등 receipt → 신선도 → 입장 → 순수 handler → launch → reconcile → commit) | 단일 쓰기 경로, UI 위조 차단 |
| DD05 | Active 슬롯 1개(battle/settlement/scene) + 필수 큐. 시작 불가한 큐 앞은 출격을 막지 않음 | 흐름 단순화·교착 방지 |
| DD06 | 서사 owner MD에 구조화 `runtime` 블록(서사 소유)을 추가해 컴파일. 자연어 조건 해석 금지, approved만 | DT01/AGENTS 0절 |
| DD07 | 런타임 에셋 = 납품 manifest의 승인 binding만(슬롯 = assetKey). 대체는 binding(alias/builtin/omit)이 소유. release scope 내 required demand 미해소·HOLD 슬롯 참조는 release 실패 | AS01, 아트 미채택 상태에서도 dev 진행 가능 |
| DD08 | 모드별 루프 + `battle/common` 동일 산식만 공유. ECS/이벤트 버스 없음 | D05 |
| DD09 | 고정 60Hz tick, 프레임당 최대 5 tick, hidden 시 정지, tick별 입력 샘플 + latched 스킬 | V09 프레임률 불변 |
| DD10 | 전투 checkpoint 300 tick마다 + hidden + 종료. 종료는 2단계(terminal → settle) | 손실 ≤5초, 정산 재실행 안전 |
| DD11 | `settleRun` 순서 고정, `reconcile` 고정점(최대 16회, 미수렴 = 데이터 오류) | 지급 1회·결정론 |
| DD12 | grantKey 원장 영구 보존, run receipt 64 + runFloor, command receipt 256, 반복 장면 이력 8, 닫힌 경보 32 | 저장 크기 상한 + 멱등 |
| DD13 | 외부 런타임 의존은 zod 3.25.76(정확 고정) 하나. schema = 타입 = 검증 | 중복 검증 코드 제거 |
| DD14 | ~~`rulesId`~~ **폐기(UD-03)** — 버전 키는 catalogId 하나(DD31) | 섹션별 호환 판정은 호환 구조라 범위 밖 |
| DD15 | 기능 해금은 `feature:<id>` latch(첫 참 이후 영구) | 해금 역행 방지, ack 근거 |
| DD16 | 경보 = 인스턴스 기록 + 정의별 `alarmClock`. 위임은 경보별 명령(레거시 hireDefend) | Q03 경합 단순화 |
| DD17 | 스킵은 선택지를 자동 응답하지 않는다(다음 선택 beat에서 멈춤). 스킵은 read를 만들지 않는다 | ST03/EV07, 모닥불 답 1회 |
| DD18 | 해금 조건이 참인 총기·수비대 병과·장비는 reconcile이 level 1로 생성(무료) | 레거시 기본 1단계·open 동작 |
| DD19 | `stage-set-complete`/`total-stars(set)`는 set.complete=false면 unknown | I09 미완료 catalog 허위 지급 0 |
| DD20 | 승인 전에는 authored encounter만 사용(생성기 campaign-v1은 계약 확장 후) | A03 H |
| DD21 | 포기(aborted)·방어전·자동/위임은 day를 올리지 않는다 | 파견/모닥불/경보 시간 착취 방지(UD-04/06 결정) |
| DD22 | 상점은 소유/NPC 지급 불가, 호출은 소유 캐릭터 조각만, 보장 개발은 쪽지·소유·인연 조건 불가(parseCatalog) | GR03/GR04 히든 우회 0 |
| DD23 | ~~`op:abandon-run`/`abandonedResult`~~ **폐기(UD-03)** — 다른 버전의 active는 정산 없이 버린다(DD31) | 버전 간 미정산 결과 보존 안 함 |
| DD24 | 장면 커서는 메모리에서 진행하고, scene 명령 전·8 beat마다·hidden 때 `op:scene-progress`로 먼저 저장 | scene 명령 신선도 비교가 항상 같은 값 |
| DD25 | 기록된 선택이 있는 choice beat(재열람·복구)는 탭으로 지나간다. 효과는 첫 열람 응답 때만 | 재열람 완료 가능(EV07-a), 보상 1회 |
| DD26 | reconcile은 단계 안에서 즉시 occurrence를 만들고(순서 2→3→4→5), 반복 종료 판정은 상태 전체 비교 | 큐 순서 결정론, 멱등 |
| DD27 | 정산 통지는 run receipt의 `notices`에 저장해 `settlement(runId)`가 active=null 뒤에도 같은 화면을 만든다 | 재부팅 후에도 정산 화면 재현 |
| DD28 | `starRules`는 catalog 최상위, `growth.heroLevel/heroRank`는 null 허용(명령 locked). 성급 효과 = 레벨 상한(`rankCap`)뿐 | V0 catalog가 미승인 성장 수치를 요구하지 않음(HL01) |
| DD29 | 스냅숏의 `gun.damage`는 레벨 반영 완료값, support는 `kit.supportPassive`만 적용 | 이중 적용·해석 차이 제거 |
| DD30 | `AssetDef` = 아트 납품 계약(#242)의 슬롯 registry: `use` = asset(rendition·file·render·animation·semantic) / alias / portrait_text·silhouette·neutral / omit. 장면 step의 step별 fallbackId 제거, hitbox는 정렬 전용 `render.hitArea`로 축소(판정은 전투 규칙), 음향은 `audioCues`(synth 기호 또는 audio 슬롯) | 아트 단일 소유 binding과 이중 대체 정의 방지, 그림-충돌 분리, 합성음은 manifest 대상 아님(납품 계약 §4) |
| DD31 | 버전 = `catalogId`(catalog 전체 + `ENGINE_RULES_VERSION` 해시) 하나. 같은 버전 → 전투·정산·장면 그대로 재개. 다른 버전 → 부팅 시 `op:discard-active`(active 버림, 정산·보상 없음, 선택 효과가 적용된 장면은 skipped 종결) 후 새 catalogId 기록. 다른 schemaVersion → 읽지 않고 새 게임 확인. 변환·이관·호환 판정 코드 없음. 같은 op가 같은 버전의 checkpoint 복원 실패(hash 불일치)도 처리 | UD-03, 저장 무결성 단일 경로, Q07 |
| DD32 | `feature-unlocked` 장면 트리거: reconcile 1단계 feature latch가 이벤트를 내고 같은 반복에서 occurrence 생성(once, 키 `feature:<id>`). 해금 설명은 기존 장면 시스템으로만 | 주요 해금의 서사 설명(최종 보완 1), 새 시스템 0 |
| DD33 | `EnemyDef.params`는 behavior별 정확한 키 집합(`ENEMY_PARAM_KEYS`, parseCatalog 강제). 후속 월드 메커닉 cart·burner(적)·shutter(위험물)·lucky(칸) 추가, 의미·상수는 DIP-04 §4.1~4.2 | 하위 모델이 기본값을 추측하지 않음, C1-P04~P06·C2 범위 누락 해소(최종 보완 4) |
| DD34 | 칸·위험물·탄·공용 vfx·HUD의 슬롯은 렌더 고정 슬롯 표(`render/battle/slots.ts`, DIP-09 §4)가 계약 kind → 납품 assetKey로 고른다. catalog 칸/위험물에는 `spriteId`를 두지 않는다. 적·보스·키트는 데이터 `spriteId` | 하위 모델이 슬롯 이름을 지어내지 않음, 같은 kind의 변형(drum 정지/굴림)은 그림만 둘, 표 누락은 AS01-c가 잡음(#250 확인) |

## 2. 사용자 결정 (UD) — 2026-12-11 전부 결정

사용자가 상세설계·아키텍처 방향을 승인하면서 아래 8건을 결정했다(PR #244). 반영 위치는 오른쪽 열.

| ID | 결정 | 반영 |
|---|---|---|
| UD-01 | 레거시 수치(`provisional`)를 **개발 빌드에서만** 사용 허용. release profile은 provisional 0건(컴파일러 7c) | DIP-01 §4, V0-03 |
| UD-02 | P02 L5 첫 방어전은 **필수 진행**: `AlarmDef.mandatory=true` ⇒ blocking·만료 없음·재도전(parseCatalog), 자동/위임 `locked` | catalog.ts AlarmDef, DIP-06 §2~3, 01 §2, A202/I04 |
| UD-03 | 기존 제품·신규 제품 모두 **버전 간 하위호환·데이터 마이그레이션 없음**. 완료 시점의 확실한 저장과 같은 버전 안의 무결성에 집중. 버전이 바뀌면 미정산 결과·진행 중 전투·장면 진행은 보존하지 않는다(DD31) | 00 §5.5, DIP-02 §3.1, state/battle/commands/query.ts |
| UD-04 | 전투 포기: 보상·별·day·통계 없음 | DD21, DIP-02 §4, DIP-04 §8 |
| UD-05 | 아트 납품 계약 v1(#242) 승인 — 신규 제품 에셋 입력으로 확정(DD30). 해석 3건(visibilityRef 문법, builtin 의미, world-m 단위 — DIP-09 §4)은 이 설계대로 | 01 §7, DIP-01 §4, DIP-09 §4 |
| UD-06 | 방어전·자동 방어·위임은 시간(day)을 소비하지 않는다 | DD21, DIP-06 §3 |
| UD-07 | 위임 = 경보별 수동 명령(`delegate-defense`). 상시 자동 위임 설정 없음 | DD16, DIP-06 §3 |
| UD-08 | 레거시 보조 기능(3패 지원 병력, 방어 소모품·침식 흔적·잠든 주민, 숙소 꾸미기 인연 보너스, 무한 각성/숙련)은 초기 범위 제외 — 계약에 없음, 백로그. **2026-12-11 사용자 결정: 방어 소모품만 해제**(서사 성장 계약 §6 전술장비에 맞춰 DF05로 포함), 나머지는 제외 유지([원칙](../BR-C-ENGINE-PRESERVATION.md) §0 ⑤) | DIP-06 §6, DIP-05, work-packages §9 |

서사·아트 원본의 승인(장면 runtime 블록, 인연/모닥불 승격, 채택 에셋)은 UD가 아니라 각 소유 원본의 기존 승인 게이트를 따른다.

## 3. 계약 변경 절차

1. `squad-next/src/contracts/*`·`tests/boundaries.test.mjs`·이 폴더 문서는 **설계 총괄 소유**. 구현 PR은 이 파일들을 바꾸지 않는다.
2. 구현 중 계약 부족을 발견하면 작업을 멈추지 말고(임시 값·HOLD로 진행 가능한 범위까지), PR 본문 `## 요청`에 `[설계 총괄] 계약 변경: <파일>/<타입> — 사유·대안`을 적는다.
3. 계약 변경 PR은 (a) 코드 계약 + 계약 테스트 (b) 해당 DIP 문서 (c) traceability 영향 행을 같은 PR에서 바꾼다. 새 Fact/Metric/KitEffect/Hazard/Command 종류 추가는 컴파일러·facts reader·테스트 작업을 함께 지정한다.
4. 저장 형식(`state.ts`) 변경은 `SCHEMA_VERSION`을 올리는 것으로 끝난다. 이전 저장은 `other-version`(새 게임 확인)으로 처리하며 변환·마이그레이션 작업을 만들지 않는다(UD-03, DD31).
