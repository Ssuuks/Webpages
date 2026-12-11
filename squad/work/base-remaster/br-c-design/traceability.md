# BR-C 상세설계 — 요구사항 추적표 (42개 → DIP → 작업 → 검증)

상태 범례: **계약완료** = 타입·schema·검증이 `squad-next/src/contracts`와 L1 테스트로 고정(구현 아님) · **설계완료** = 알고리즘/상태 전이 확정, 구현 작업 대기 · **데이터대기** = 엔진 설계 완료, 소유 원본의 승인 데이터 공급 필요(HOLD 사유 아님) · **HOLD** = 요구 자체가 HOLD.
작업 ID는 [work-packages.md](work-packages.md), 검증 ID는 각 DIP §테스트와 [DIP-10](DIP-10-integration-verification-release.md) §6. 현재 실행 중인 계약 테스트 파일은 `squad-next/tests/`.

## 1. 요구사항별

| Req | 요약 | DIP | 모듈 | 단계 | 작업 | 검증(현재 계약 테스트 / 구현 후) | 상태 |
|---|---|---|---|---|---|---|---|
| EV01 | 안정 scene ID·단일 실행·4종 | 01, 03 | content compiler, domain/story | V0→V1 | V0-03, V0-08, V1-03, V1-08 | catalog.test(duplicate, policy, feature-unlocked 트리거) / EV01-a/f, DT01-c | 계약완료·설계완료 |
| EV02 | 시점·사건·복합·부정 조건 | 01, 03, 02 | condition.ts, domain/facts | V0 | V0-02✔, V0-09 | condition.test(삼값, schema), catalog.test(context, feature-unlocked 참조·once) / EV02-a, Q05 | 계약완료 |
| EV03 | 필수 순서·전투 전후 | 03, 04 | story triggers, app flow | V0 | V0-08, V0-10 | — / EV03-a, I01, V01/V02 | 설계완료 |
| EV04 | 선택 장면 노출·경합·이월 | 03 | story queue, query | V1 | V1-08 | — / EV04-a/b, I06 | 설계완료 |
| EV05 | 최초/반복/늦은 회상·생략 | 03 | story session | V1 | V1-08 | catalog.test(recall/repeat 규칙) / EV05-a | 계약완료·설계완료 |
| EV06 | 모닥불·인연1~5 | 03 | relationship | V1 | V1-09 | — / EV06-a/b, I07 | 설계완료·데이터대기(55 인연 reference_only, 모닥불 draft) |
| EV07 | 읽기 전용 다시보기·스킵/열람 | 03, 09 | story session, scene player | V0(스킵)→V1(재열람·다시보기) | V0-08, V1-10 | scene.test(frameAt 순수) / EV07-a | 계약완료·설계완료 |
| EV08 | 전투 전후·스킬·성장 반응 | 03, 09 | ambient, HUD toast | V1 | V1-08 | — / EV08 반응 1회 | 설계완료·데이터대기 |
| VN01 | 화자·초상·표정·복수 화자 | 09, 01 | scene player | V0 | V0-08 | catalog.test(speaker/portrait 참조) / VN01-a | 계약완료·설계완료 |
| VN02 | 대사·터치·스킵·제한 선택지 | 03, 09 | scene session/player | V0→V1 | V0-08, V1-10 | catalog.test(choice 2~4, 중복) / VN02-a | 계약완료 |
| VN03 | 배경·CG·대체 | 09 | scene player, assets | V0 | V0-08 | scene.test(cg fold) / VN03-a, V19 | 계약완료·데이터대기(프롤로그 CG는 승인 대체 portrait_text, #248) |
| VN04 | 연출 명령·음향 | 09 | scene player, audio | V0→V1 | V0-08 | scene.test(cue 분리) / VN04 | 계약완료 |
| VN05 | 재생 기록·CG 접근 제어 | 08, 09 | collection, codex | V1→V3 | V1-10, V3-04 | — / GR05-a, 누출 검사 | 설계완료 |
| BT01 | 캠페인·순찰·무한 공통 전투 | 04, 05 | battle/* | V0→V3 | V0-05/06, V3-01 | determinism.test(RNG), boundaries.test / V07, BT05-a | 계약완료·설계완료 |
| BT02 | 이동·사격·병력·게이트·장애물 | 04 | battle/common, runner | V0→V3 | V0-05/06, V1-02, V2-08, V3-10, V3-11 | math.test(게이트·반경), catalog.test(후반 메커닉 shape·params 키 집합) / BT02-a~d, V03 | 계약완료·설계완료(DIP-04 §2/§4, #261 요청 1·3; 관통 적용 범위·상수 골든 정합은 구현 PR에서 검증) |
| BT03 | 총기3·탄종8·특수병4·대장/지원·스킬 | 04, 08 | kit, fire, special, roster | V0(스킬)→V3 | V0-11, V1-02, V1-06, V3-03 | catalog.test(scalar) / BT03-a | 설계완료·데이터대기(HL01 키트) |
| BT04 | 적·보스·컷인/VFX | 04, 09 | enemy, boss, render | V0→V3 | V0-06, V1-02, V2-08, V3-10, V3-11 | catalog.test(behavior 16종 params, 보스 walkSpeed·charge.speed·barrage 모양) / BT04-a, runner 회피 불가 거절, BT02-c, V04 | 설계완료·데이터대기 (보스 걷기·충돌·barrage·warnZones: #268; 조준/포함 경계·charge 범위: #261 요청 2, DIP-04 §5; 출구 없는 폭은 runner 시작 전 거절(#268 DIP-04 §5 회피 가능성), 실제 폭 회피 가능성 V04 HOLD) |
| BT05 | 판 내 성장·카드/유물/시너지 | 05 | endless | V3 | V3-01/02 | — / BT05-a~e | 설계완료 |
| BT06 | 실제 승패·별·정산 | 02, 04 | settlement, stars | V0 | V0-09 | commands.test(결과 위조 불가), save-contract.suite(오라클) / BT06-a, V05/V06 | 계약완료·설계완료 |
| DF01 | 첫 경보·결성·직접 방어 | 06 | domain/defense | V2 | V2-01/02 | catalog.test(mandatory 경보 불변식, UD-02) / DF01-a/b/c, I04 | 계약완료·설계완료·데이터대기 |
| DF02 | 병과5·장비·시설8·슬롯 | 06 | domain/defense | V2 | V2-01 | — / DF02-a | 설계완료·데이터대기 |
| DF03 | 웨이브·파손·복구 | 06 | battle/defense | V2 | V2-02 | — / DF03-a/b | 설계완료 |
| DF04 | 직접/자동/위임·실패·주민·부상 | 06 | domain/defense | V2 | V2-01 | catalog.test(oddsAt) / DF04-a~e(day 불변 UD-06), Q03 | 계약완료·설계완료 |
| TW01 | 최초 개방·외형·안전 | 07 | village, query | V1 | V1-04/05 | — / TW01-a, V20 | 설계완료 |
| TW02 | NPC 생애주기·서비스 | 07 | roster(npc), village | V1→V3 | V1-03/04 | catalog.test(npc 지급 검증) / ST01-a, TW02-a/b | 계약완료·설계완료 |
| TW03 | 일상/공동/인연 진입 | 03, 07 | story, village | V1 | V1-08/09 | — / TW03-a | 설계완료 |
| GR01 | 레벨/성급/인연 점수/모닥불 | 08, 03 | growth, relationship | V1 | V1-06, V1-09 | state.test(roster 범위) / GR01 소유 전 인연 0 | 설계완료 |
| GR02 | 영구 강화·편성 | 08 | growth, roster | V1 | V1-06 | — / GR02-a/b | 설계완료·데이터대기 |
| GR03 | 연구·보장 개발 분리 | 08, 07 | growth, village | V3 | V3-03 | catalog.test(note 비용·소유 게이트 거부) / GR03-a, I08 | 계약완료·설계완료 |
| GR04 | 재화·상점·호출·파견 | 08 | economy | V2 | V2-05 | catalog.test(상점 소유 지급 거부), determinism.test(키드 롤) / GR04-a~c | 계약완료·설계완료 |
| GR05 | 유물/캐릭터/CG/이야기 도감 | 08, 05 | collection | V3 | V3-04 | — / GR05-a | 설계완료 |
| ST01 | 발견/동행/정착/소유/편성/현장 독립 | 07, 02 | roster, grants | V0→V1 | V0-09, V1-03 | state.test(npc≠roster) / ST01-a/b, I05 | 계약완료·설계완료(후보 앵커 HOLD는 데이터) |
| ST02 | 회차/월드/판·앵커 | 01, 04 | catalog stages, progress | V0 | V0-03 | catalog.test(위치 유일·cycle) / A101 | 계약완료 |
| ST03 | 완료/자격/표시/스킵/열람/ack/보상 분리 | 02, 03 | story, grants | V0→V1 | V0-08/09 | state.test(notice), commands.test / ST03-a, EV07-a | 계약완료 |
| ST04 | 해금·상한·별·성급·올3성 분리 | 02, 08 | reconcile, grant rules | V1→V3 | V1-03, V3-05 | condition.test(metric), catalog.test / ST04-a/b, I09 | 계약완료·설계완료 |
| SV01 | 신규 저장·정산 트랜잭션 | 02 | platform/idb, app | V0 | V0-04, V0-09 | state.test, save-contract.suite / SV01-a~d, Q07-a | 계약완료·설계완료 |
| SV02 | 복구·결정론 | 02, 04, 10 | app loop, sessions | V0 | V0-06, V0-12 | determinism.test(골든), scene.test / V07~V13, SV02-a/b | 계약완료·설계완료 |
| SV03 | 폐기 설정 제거·신규 분리 | 01, 02 | compiler, idb | V0 | V0-03, V0-04 | state.test(legacy·rulesId 필드 거부), boundaries.test(squad/ import 금지), catalog.test(draft 거부) / V16, Q06, Q07-a | 계약완료(버전 간 변환 없음 — UD-03·DD31) |
| DT01 | MD SSOT→승인 실행 데이터 | 01 | compiler, catalog | V0→V3 | V0-03, V1-01, V2-04, V3-09, V3-05 | catalog.test 전체 / DT01-a~e, Q07 | 계약완료·설계완료 |
| AS01 | 에셋 ID·승인·대체 | 01, 09 | assets registry, release check, render 고정 슬롯 표 | V0→V3 | V0-03, V0-07, V0-08, V3-06 | catalog.test(슬롯 registry·alias·rect/clip) / AS01-a/b/c, V18/V19 | 계약완료(납품 계약 v1 승인 UD-05)·데이터대기(demand 135 — V0 23: binding 승인 17·HOLD 6) |
| HL01 | 미확정 수치 | 01 | profile dev/release | 전 단계 | — | catalog.test(release provisional 거부) | HOLD(데이터 승인 경계만 구현) |
| HL02 | DLC | — | — | — | — | 범위 밖 확인 | HOLD(확장 경계: §2) |

## 2. HOLD 요구의 확장 경계·비활성 정책

- **HL01**: 모든 수치는 catalog 데이터. 레거시 유래 값은 `source.status=provisional` + dev profile에서만 실행. release profile은 provisional 0일 때만 컴파일된다. 엔진 코드는 수치 상수를 갖지 않는다(물리 상수 ENGINE_RULES 제외, DIP-04 §2).
- **HL02**: 인연 6/7은 `RelationshipRules.thresholds` 길이(최대 7)와 bond-stage 트리거로 데이터 확장 가능. 진명·전용 장비·스킨은 현재 계약에 없음 — 승인 시 `ActorDef`/`Equipment` 확장(계약 변경, 저장 schemaVersion 영향 검토). 본편 구현은 이것을 선행하지 않는다.

## 3. 통합·구조·마일스톤 인수 ID ↔ 요구

| ID | 요구 |
|---|---|
| I01 | EV03, VN01~04, SV02, AS01 |
| I02 | ST01, BT06, EV03 |
| I03 | BT04, TW01, ST02, EV04 |
| I04 | DF01, DF04, EV03 |
| I05 | ST01, ST04, TW02 |
| I06 | EV04, TW03 |
| I07 | EV06, EV07, GR01 |
| I08 | GR03, TW02 |
| I09 | ST04, Q05 |
| I10 | EV05, ST02, BT01 |
| I11 | SV01, SV03 |
| I12 | SV02, EV07 |
| Q01~Q07 | BT01/SV02, SV01, DF04, EV04/EV07, EV02/DT01, SV03, DT01 |
| A101~A112 | V1: BT01/02, ST01, TW01/02, GR01/02, ST04, EV04/06, VN05, SV01 |
| A201~A212 | V2: BT01/02, DF01~04, TW02, GR04 |
| A301~A312 | V3: BT01/03/05, GR03/05, ST04, EV06, TW01, AS01, 성능/출시 |

## 4. 레거시 자산 21군(A01~A21) 처리 요약

| A | 판정(인벤토리) | 설계 반영 |
|---|---|---|
| A01 | P | `battle/common/math.ts`(일부 이식 완료), move.ts(DIP-04 §2) |
| A02 | P/R | runner tick 순서(DIP-04 §4), 적 행동·칸·위험물 의미표와 레거시 줄(DIP-04 §4.1~4.2) |
| A03 | H | generated encounter HOLD, authored 우선(DIP-04 §9) |
| A04 | P/R | endless segment-v1(DIP-05 §4) |
| A05/A06/A07 | P/R | 방어(DIP-06 §2~5) |
| A08 | P/H | 키트/총기/탄종/특수병 데이터(provisional) |
| A09 | P/R | 별·보상 산식(DIP-02 §4.2/4.3) |
| A10 | P/R | 경제(DIP-08 §5~6) |
| A11 | P/R | 인연·모닥불·광장(DIP-03 §6) |
| A12 | R/X | 대사 출처 아님(DIP-01 §7) |
| A13 | P/R | 마을 렌더(DIP-07 §6) |
| A14/A15/A16/A17 | P(/R) | 렌더·아틀라스·음향·UI(DIP-09) |
| A18 | H/P | 납품 manifest 계약 v1(#242, UD-05 승인), binding 대기 |
| A19/A20 | X/R | 신규 저장·앱 흐름(DIP-02) |
| A21 | P/R | 봇·측정 이식(DIP-10 §2, §5) |

## 5. 설계 확정 시 결정·보완 반영 (2026-12-11)

| 항목 | 계약(코드) | 문서 | 테스트(현재 / 구현 후) | 카드 |
|---|---|---|---|---|
| UD-01 개발 빌드 레거시 수치 | (기존) profile dev/release | DIP-01 §4, decisions §2 | catalog.test(release provisional 거부) | V0-03 |
| UD-02 첫 방어 필수 | catalog.ts `AlarmDef.mandatory` + parseCatalog 불변식, query.ts `AlarmView.mandatory` | DIP-06 §2~3, 01 §2, DIP-10 A202 | catalog.test(mandatory) / DF01-c | V2-01, V2-04 |
| UD-03 버전 간 호환 없음 | `rulesId`·`op:abandon-run`·`abandonedResult`·`catalog-mismatch` 제거, `op:discard-active`, BootState reason·discarded | 00 §5.1/§5.5, 01 §2, DIP-01 §4, DIP-02 §3.1/§9, DIP-09 §7, DD31(DD14·DD23 폐기) | state.test(rulesId 거부) / Q07-a | V0-04(U04-discard), V0-03(U03-ids) |
| UD-04/06/07/08 | (기존) | DD21, DIP-06 §3, work-packages §9 | — / DF04-e | V2-01 |
| UD-05 납품 계약 v1 | (기존, DD30) | 01 §7, DIP-09 §4 | catalog.test(AS01) / AS01-a/b | V0-03, V3-06 |
| 보완 1 해금 서사 트리거 | `SceneTrigger feature-unlocked` | DIP-02 §5, DIP-03 §3, 01 §1.1/§3.1, DIP-09 §3, DD32 | catalog.test(feature-unlocked) / EV01-f | V1-03, V2-04, V3-09 |
| 보완 2 마이그레이션 구조 없음 | 위 UD-03 | decisions §3-4 | — | 검토 지점(V0-04) |
| 보완 3 의존 3종 구분 | — | work-packages §1.1 | — | 전 카드 |
| 보완 4 콘텐츠 범위 | EnemyBehavior cart·burner, Hazard shutter, Cell lucky, `ENEMY_PARAM_KEYS`(DD33) | DIP-04 §2/§4.1/§4.2, work-packages §1.2 | catalog.test(후반 메커닉·params) / BT02-c/d | V2-08, V3-09, V3-10, V3-11 |
| #250 통합(에셋 슬롯) | 렌더 고정 슬롯 표(DD34) — 칸·위험물 kind → 납품 assetKey, 적 subject ↔ behavior 대응 | DIP-09 §4, work-packages §8.2 | AS01-c | V0-07, V2-04, V3-06, V3-09 |
| 보완 5 일관 반영 | 이 표 | README, requirements-map | `npm run verify`, `build-design-input --check` | — |

