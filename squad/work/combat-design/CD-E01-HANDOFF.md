# CD-E01 — 요구사항 추적·검증 결과·성능·후속 인계 (v2, CD-E02 검토 반영)
기준 main `e4b20441b01c5a360f16407ec1963bb8e9ee7f7d`(#296 `1161a8a2…` 머지 완료 → 선행 PR 대기 없음). 계약: [CD-E01-L2-CONTRACT](CD-E01-L2-CONTRACT.md). 작업 계약: [COMBAT-TRANSITION §2](COMBAT-TRANSITION.md#cd-e01--독립-엔진-구현-작업지시).

## 1. 산출물
| 구분 | 경로 |
|---|---|
| 엔진 | `squad/assets/battle/l2/{contracts,geometry,engine}.js` |
| 시험용 Catalog/fixture (제품 아님; 아군 HP 회복 healgun/healzone은 비제품 계약 시험) | `squad/tests/ar-cd-e01/fixtures.mjs` |
| 독립 시뮬레이션 harness | `squad/tests/ar-cd-e01/harness.mjs`, CLI `node squad/tests/ar-cd-e01/sim.mjs` |
| 단위/계약 시험 (squad-ar-light 자동 대상) | `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` |
| 성능 측정 (수동, CI 아님) | `node squad/tests/ar-cd-e01/perf.mjs` |

## 2. 요구사항 추적 (원 작업 지시 + 2026-12-12 후속 방향 → 구현 → 증거 → 판정)
요구사항은 사용자 CD-E01 지시(1~9절), COMBAT-TRANSITION §2, CD-E02 검토(PR #297 댓글)의 후속 방향에서 추출. 시험 번호 = unit.mjs `ok N`.
| 요구 | 구현 | 증거 | 판정 |
|---|---|---|---|
| 4×4 단일 상성표, 테스트 값 주입, 방어력/관통/원소저항/보호막 없음 | `l2affinity` 스키마, engine `AFF[at][defense]` | #3 16칸, #2 칸 누락 거절 | 충족 (실배율 미결) |
| 공격력·공격속도 독립 | `base.attack/attackSpeed`, 유효 주기 `max(period/attackSpeed, DT)` | #4 | 충족 |
| 단발/연발/점사/산탄 = 변수 조합(무기별 코드 없음) | volley/burst/spread/period | #5, #21, sim 표 | 충족 |
| 표적: 전방·특정·지점·자기, 최소 자동 선정 | `targeting.mode`, `select: nearest|mostInjured` | #10, #16, #20, #21 | 충족 |
| 대상 필터 아군/적군/자신 | `filter` + `eligible` | #16, #2 | 충족 |
| source별 전력 독립·성장과 탄 피해 분리 | 개체 `base`, act snapshot | #7 | 충족 |
| **탄별 피해(후속 방향)**: 탄/펄스 1회 = 공격력×계수, 실제 적중 탄 합산, 강제 분할 없음 | `unit = atk·coef` | #5 (60/30 초과/0/계수 1/6→10/점사 30/펄스 40) | 충족 |
| **본대 집계 논리탄 §1-A**: N 증가에 개체/탄 수 불변, D(N) 유한, 부분 적중·귀속·복구 | port 개체 + `setBase` + 고정 volley | #6 (N=1e2…1e8, 논리탄 5·적중 3·피해 3·D·0.2, RNG 무소비, 복구 일치) | 충족 (N→D 변환은 B02) |
| 발사 후 능력치 변경 비소급 | act `atk/unit` 고정 | #7 | 충족 |
| 기여도·실피해 source별 추적, 보존 한도 | `ledger`(+byAbility), `retire` 이벤트/`retired` 집계 | #7, #9, #30 (1만 churn → 원장 ≤ 생존 수, 스냅샷 < 10 KB) | 충족 (지원 기여 정량 미구현→§5) |
| 본대 집계 경계·병력 회복 방향(분대 HP 없음) | `vitals:'port'`, port heal 이벤트 | #6, #15, sim healzone portHeal | 충족 (병력 장부 변환은 B05/adapter) |
| 즉시·투사체·공간 영역, 지점 지연 착탄 | `l2delivery` 3종, 영역+single 금지 | #10, #20, #21, #26, #2 | 충족 |
| 유도(§0: 본대 일반 총기 무유도, 특수병/영웅 일부·완전 유도 방향) | E01은 무유도만 지원(영구 정책 아님) | 본대 무유도는 #8/#26 직진 sweep | 정상 이관 (CD-M02, 세부 미확정) |
| 지속 영역·기절(§0): 발사된 탄·독립 장판·부여 상태 유지, source 종속 분사/오라·미발사 점사 중단 | act `halt` (`shot`, `runPulse`), 무기 ID 분기 없음 | #28 (spray 10→2, pool 10 유지, tri 5→2, 발사된 탄 1 유지, 복구 후 동일) | 충족 |
| 별도 방어/방탄/AP·보스 추가 피해 상한 없음(§0 폐지 방향) | L2는 4×4 상성×HP만 | #3, #22 소스 검사 | 충족 (기존 가치 재매핑은 CD-M02/M03) |
| 단일·원·폭 있는 직선·부채꼴, 경계 | geometry + `applyShape` | #10 | 충족 |
| 관통: 최대 대상·잔여 피해·재적중 제한 | `pierce{maxTargets,retain}`, `hits[]` | #9, #8 | 충족 |
| 고속 탄·이동 대상 교차 누락/중복 방지 | 상대 운동 `sweepCircle`, `move` vs `place` | #8, #26 | 충족 |
| 효과 5종(체력·능력치·행동 제한·위치·조건 처치) | `l2op` | #11~#14, #21 | 충족 |
| 피해/회복 의미 분리, 회복 상성·피격 없음, 부활 금지, 중복 처치 방지 | `changeHp`, `kill` | #12, #9 | 충족 (아군 HP 회복은 비제품 fixture) |
| 처치: 조건·면역·공통 사망 처리 재사용 | `execute` + `when` + `killable` | #11, #2 | 충족 |
| 상태 명칭별 코드 없음 | op 조합만 | #22 소스 검사 | 충족 |
| **DoT 그룹(후속 방향)**: 같은 그룹 최강만, 다른 그룹 합산, 약한 적용이 덮지 않음, 귀속 | (효과,source) 인스턴스, `strongest()` | #24, #13 | 충족 |
| 발동 기준 7종 구분 | trigger + 상태 주기 + 반응 + when | #14, #15, #13 | 충족 |
| 중복 발동 방지·재발동/지속/재적용/중첩 최소 정책, tick당 1회 | `perActivation`, `targetCooldown`, refresh/stack/ignore, `slot.last` | #13, #14, #11, #29 | 충족 (수치 fixture) |
| 18개 대표 공격 데이터 조합 | fixtures `REPRESENTATIVE` | #21, sim 표 | 충족 |
| 신규 능력 ID·source 종류 데이터만으로 동작, ID 의존 없음 | — | #22 | 충족 |
| 동일 seed/입력 동일 결과, 세션 격리, 정지 보장 | 세션별 state/rs, `MIN_INTERVAL`, 주기 적용 상한 | #17, #25 | 충족 |
| 스냅샷/복구 동일 결과, 비행 탄·지속 효과 복구 | JSON state(v2) | #18, #6, #24 | 충족 |
| 잘못된 데이터·참조·금지 조합·비유한/과대 수치 거절 | C01 + semantic + 상한 + `admitSpawn/admitStats` | #2, #19, #28 | 충족 |
| 기존 제품 경로·기대값 불변 | 제품 import 없음, SW 미등록 | #23, §3 회귀 | 충족 |
| 성능 실측(공격/탄/대상/시간/환경) | perf.mjs | §4 | 충족 (모바일 미측정) |
| 책임 경계(분대·게이트·AI·보스·웨이브·시설·정산·저장·UI·표현) | 외부 명령/port/이벤트만 | 계약 §4.1, #23 | 정상 이관 (§6) |

## 2-A. CD-E02 검토 처분 (PR #297 댓글, HOLD → 수정)
| ID | 판정 | 원인 | 조치 | 증거 |
|---|---|---|---|---|
| E02-01 (P0) | 수정 | 아주 작은 상태/연발/펄스 주기에서 while 루프 정지 불가 | 모든 데이터 주기 `≥ DT` 검증(`MIN_INTERVAL`), 유효 발동 주기 ≥ DT, 상태 주기 적용 step당 2회 상한·진행 검사 | #2(1e-9 주기 거절), #25 |
| E02-02 | 철회 | — | — | — |
| E02-03 (P1) | 수정 | DoT가 효과 키 1개로 덮어쓰기/귀속 혼선 | (효과,source) 인스턴스 + 그룹 최강 DPS만 적용, 다른 그룹 합산, refresh는 max, `stack` 정책은 주기 hp 금지 | #24, #13, #2 |
| E02-04 (P1) | 수정 | 발동 예산을 발사 수로 분할 → 후속 방향과 충돌; 효과 참조 중복 허용 | `unit = atk·coef`(분할 제거), fixture 계수 재조정, `DUPLICATE_REF` 거절 | #5, #2 |
| E02-05 (P1) | 수정 | 고정 영역+single이 이동 대상을 추적 | 영역+single 조합 거절(Catalog) | #2, #26 |
| E02-06 (P1) | 수정 | 대상 이동 경로 미sweep → 교차 누락 | `move` 명령(연속)과 `place`(순간이동) 분리, step 시작 위치 기반 상대 운동 sweep, grid 경로 상자 색인 | #26 (move 명중 990 / place 미명중 1000) |
| E02-07 (P1) | 수정 | 상태 배율/외부 입력으로 Infinity·JSON 손실 | 입력 상한(1e15/1e3/1e5), Catalog 상한, 유효 능력치 1e18 포화, 스냅샷/복구 유한성 검사 | #28, #2 |
| E02-08 (P1) | 수정 | 같은 tick 수동 발동 반복으로 주기 우회 | 슬롯당 tick 1회(`slot.last`) 자동·수동·반응 공통, 수동은 `cooldown` 거절 | #29 |
| E02-09 (P1) | 수정 | 개체 원장이 무한 증가 | 은퇴 규칙(`retire` 이벤트 + label 집계) | #30, #7 |
| 문서 충돌 | 수정 | TOBE/TRANSITION/MAPPING의 다발 분배·아군 HP 치료 문구 | 2026-12-12 후속 방향으로 최소 정정(탄별 피해, 병력 회복 port, 분할→탄별 계수 환산 D01) | 해당 diff |
| 버전 계약 | 수정 | Catalog/규칙/상태 의미 변경 | `L2_RULES_VERSION`·`L2_SCHEMA_VERSION`·`L2_STATE_VERSION` 1→2, 불일치 복구 거절 | #18 |
| §0 추가 결정 (`7643501132`) | 수정 | 4×4 유지·방탄/AP/보스 budget 폐지·유도 방향·지속 영역 정책 | 설계 문서/계약의 '전면 유도 금지'·'방탄/budget 보존' 전제 정정(유도 제외는 E01 범위 제한으로 명시), source 기절 시 source 종속 출력 영구 중단(act `halt`) | #28, 해당 diff |
| fixture 격리 | 수정 | 아군 HP 치료 fixture가 제품 방향처럼 보임 | fixture 주석·계약 §0·§2에 비제품 명시, healzone port 대상(병력 회복 방향) 동시 시연 | fixtures.mjs, sim portHeal |

## 3. 실행 결과 (2026-12-12, 이 세션 로컬, Node v22.23.5, linux x64; v2 작업 트리)
- `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` → **30/30 pass**.
- squad-ar-light 동등 로컬 실행: 변경 JS 문법 검사(`node --check`) 9파일 통과, core import smoke 통과, `node --experimental-default-type=module --test squad/tests/ar-*/unit.mjs` → **118/118 pass**(기존 ar-* 88 + 신규 30).
- 기존 전수 `node --test squad/tests/run.mjs` → tests 84 / **pass 61 / fail 0** / todo 23(기존 TODO, K01 인수 기록과 동일) / 288 s (c4119d2 작업 트리). 이후 변경은 L2·시험·문서만(제품 import 그래프 밖, #23) → 동일 증거 재사용.
- 미실행(DEFERRED, 무관): 브라우저/전수 다른 `*.mjs`, T01/K01 고정 oracle parity(제품 규칙·호출부 무변경), 실기 모바일.
- `node squad/tests/ar-cd-e01/sim.mjs` (seed 7, 6초, source attack 20, 대상 6체 HP 100; 지원 시나리오는 port 아군 1개 추가):

| 능력 | 발동 | 발사 | 적중 | 피해 | 회복 | port 회복 이벤트 | 처치 | 특징 |
|---|---|---|---|---|---|---|---|---|
| pistol | 13 | 13 | 11 | 200 | 0 | 0 | 2 | 단발 직선 |
| rifle | 31 | 31 | 11 | 200 | 0 | 0 | 2 | 반복 |
| machinegun | 76 | 152 | 36 | 200 | 0 | 0 | 2 | 고속·2연장(계수 .3/탄) |
| burst | 7 | 19 | 11 | 200 | 0 | 0 | 2 | 3점사 |
| shotgun | 7 | 42 | 30 | 323.2 | 0 | 0 | 2 | 6펠릿, 탄별(계수 .7/탄) |
| sniper | 4 | 4 | 5 | 450 | 0 | 0 | 4 | 관통 |
| rocket | 4 | 4 | 7 | 572 | 0 | 0 | 5 | 명중 후 원형 |
| mortar | 3 | 3 | 6 | 472 | 0 | 0 | 4 | 지점 지연 착탄 |
| laser | 7 | 7 | 6 | 200 | 0 | 0 | 2 | 직선 즉시 |
| flamer | 5 | 5 | 37 | 353.6 | 0 | 0 | 2 | 부채꼴 지속+화상(burn 그룹) |
| frost | 11 | 11 | 11 | 198 | 0 | 0 | 0 | 피해+감속 |
| gas | 2 | 2 | 48 | 411.5 | 0 | 0 | 1 | 지속 영역+중독(toxin 그룹, refresh) |
| shock | 6 | 6 | 6 | 212 | 0 | 0 | 1 | 즉시+기절(발동당 1) |
| impact | 3 | 3 | 12 | 572 | 0 | 0 | 5 | 범위+넉백 |
| executioner | 5 | 5 | 4 | 120 | 0 | 0 | 4 | 조건 처치 |
| healgun | 13 | 13 | 12 | 0 | 110 | 0 | 0 | **비제품** 아군 HP 회복 fixture |
| healzone | 2 | 2 | 35 | 0 | 56 | 7 | 0 | 비제품 HP 회복 + port(병력 회복 방향) |
| warcry | 1 | 1 | 5 | 0 | 0 | 0 | 0 | 한시 공격력 강화 |

## 4. 성능 (perf.mjs, 이 컨테이너: Intel Xeon @2.30GHz 4 cores, Node v22.23.5; JIT 예열 60 tick 제외, step+drain 시간; v2 재측정)
| 시나리오 | tick | 개체(종료) | 최대 탄 | 이벤트/tick | 적중 | 평균 ms | p95 ms | 최대 ms |
|---|---|---|---|---|---|---|---|---|
| wave-150 (적 150 `move` 이동+접촉 반응, 아군 source 15능력) | 1200 | 24 | 24 | 5.2 | 1738 | 0.11 | 0.33 | 3.24 |
| wave-300 | 1200 | 164 | 24 | 6.6 | 2371 | 0.24 | 0.49 | 1.07 |
| stress 10 source × 8연장 20회/s, 표적 400 | 600 | 410 | 2368 | 53 | 14608 | 0.66 | 1.22 | 4.44 |
| stress 표적 1000 | 600 | 1010 | 2434 | 53 | 14542 | 0.69 | 1.18 | 3.06 |
체크포인트(wave-300, 300 tick 시점 개체 279·탄 12): JSON 157 KB, snapshot 3.4 ms, restore 2.1 ms. §0 수정(act `halt`) 후 재측정: wave-300 평균 0.26 / p95 0.52 ms, stress 1000 평균 0.67 / p95 1.19 ms, 체크포인트 157 KB·snapshot 3.4 ms·restore 2.0 ms — 동일 범위. 측정값은 실행마다 ±수십 % 변동(v1 대비 유의 차이 없음; 상대 sweep·은퇴 검사 추가 비용은 측정 잡음 범위).
점검: 후보 탐색은 4 m 균일 grid(경로 상자 질의) — 투사체/모양/자동 표적이 전체 개체를 매 tick 순회하지 않음. 효과 호출은 적중·주기·반응에 한정, 재귀 없음(depth 1). 원장 은퇴 검사는 원장 수 > 생존 개체 수일 때만 act/상태 순회. 할당: 투사체별 후보 배열·이벤트 객체가 tick당 생성(대량 탄 GC 압력) → P2. 본대 N은 논리탄 고정이라 N과 무관(#6). **실제 모바일 성능은 미측정·미보장**(통합 시 390×844 실기 측정).

## 5. 제약 / P2 백로그 (E02 P0/P1 수정 완료, 정확한 새 head 재검토 필요)
- 반응(struck) 대상 거리 무검사(반격 사거리 무제한). 필요 시 range 적용.
- 지원(버프) 기여 정량 귀속 없음, `restore` 구조 검증은 버전/해시/참조/유한성 수준(손상 검출은 P01 checksum).
- 장애물/지형 차폐, 곡사 장애물 우회, 개체별 정면 방향, 대상 우선순위(강적 HP 가중·전선 우선) 미구현 — 필요 능력 이관 시 심사(TOBE §5).
- `move`는 step 사이 1회 직선 경로로 근사(곡선 이동은 여러 step으로 분할). 이벤트/후보 배열 tick 할당 축소, 좌표 한계 ±100 km.
- 은퇴 원장은 이벤트로만 개별 방출 — 소비하지 않으면 개별 기록은 집계만 남음(P01 소비 순서 계약 필요).

## 6. 후속 연결 인계 (CD-M; 제품 연결은 별도 승인)
| owner | 연결 지점 / 결정 필요 |
|---|---|
| B01 BattleStep | L2 `step()`을 `07.attack` 단계 대체 후보로 호출(B01 순서·slot 계약 유지, 차등 시험 필수). 이동 AI는 step 전 `move`, 스폰/순간이동은 `place`. 세션은 BattleState의 L2 slice(checkpoint에 `snapshot()` 포함). |
| B02 본대 집계·논리탄 | 본대 = port 개체 1개, 매 tick `setBase({attack: D(N)})`; 논리탄 수·N→D 변환·피해 한도·반올림, 기존 fireAcc/volley 분할 피해의 탄별 계수 환산(D01) 동등성/차이 대장은 CD-M01. D(N)에 병력 배수가 이미 포함되므로 계수에 N을 재차 곱하지 않음. L2의 `chance`/`perActivation`은 논리탄 적중·발동 단위 — 가상 개별 탄 기준 확률(예: 1−(1−p)^m) 등 집계 정책은 해당 콘텐츠 이관 시 B02가 데이터로 결정. 본대 일반 총기 무유도. |
| CD-M02 특수병·영웅·무기 | 무기 역할 표(SMG=light, 라이플=sniper 계열, 샷건=shotgun, 중화기=heavy, 저격총=sniper; 사용자 제안, 확정 아님). 중화기 제한 유도·전용 저격총 완전 유도와 연쇄 전격(거리/횟수/감쇠/미방문)은 기존 투사체/효과 위 최소 확장으로 구현·검증(별도 유도 엔진 분리 금지, 목표 상실·회전·수명·장애물 세부 결정 필요), source별 유도 허용은 제품 admission. 방탄/AP 장비·유물 가치의 병력 확보/회복 재매핑. |
| U02 표현 | 논리탄 ≠ 그래픽 탄 수; `drainEvents()`(activate/hit/damage/heal/kill/port/status/displace/expire/retire)와 `projectiles()/pending()` 투영만 읽음. 곡선 궤적은 표현. |
| B03 게이트·병력 | `port` 이벤트(`mode,amount,src,cause`)를 병력 손실 장부로 변환(removeMen, 호위·전멸 순서 유지). 숫자 게이트는 L2 밖. |
| B04 적·보스 (CD-M03) | 적 회복 없음(데이터로 회복 효과 미부여). 보스 source별 추가 피해 상한은 폐지 방향 — L2에 도입하지 않고 기존 budget은 비교/이행 레거시로만, HP/상성(대형)/패턴 재밸런스와 성장 가치 검증은 CD-M03. 보스 확률 처치 제외(`killable:false`). 이동/페이즈/예고는 `move/place/setHittable/spawn/remove`. |
| B05 회복·상태 | 분대 치료 = port heal → 병력 회복 장부(구간 cap 등) 변환, DoT 그룹 ID(burn/toxin 등) 실제 분류와 수치(D07). |
| M/G 생존 정책 | 특수병 확률 사망·영웅 무HP/생존 정책·시설 내구 장부(port 또는 building HP)는 M/G owner 결정; L2는 port 이벤트/`killable`만 제공. |
| P01/A01 | `snapshot()`/`restoreL2Session`을 battle checkpoint에 포함, 버전 v2·catalogHash 불일치 거절 유지. **순서 계약 필요:** step → `drainEvents()`(retire 포함) 소비·장부 적용 → checkpoint(미소비 이벤트는 스냅샷에 없음). 제품 Catalog admission(A01)에서 L2 contracts 병합(네임스페이스 충돌 검사). |
| SW | 제품 import 시점에 생성 담당이 SHELL 등록(현재 미등록이 정상). |
다음 담당: [테스트]/독립 Chat 재검토(CD-E02) — 새 PR head 고정, E02-01~09 및 §0 반영 재확인. 이후 CD-M01 착수 승인 및 B01/B02/B04 기준선.
