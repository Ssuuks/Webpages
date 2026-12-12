# CD-E01 — 독립 L2 전투 판정 엔진 상세 계약 (v4)
2026-12-12 / 엔진 / **v4(+E02-V5-01): `L2_SCHEMA_VERSION` = 4, `L2_RULES_VERSION`·`L2_STATE_VERSION` = 5** (CD-E02 v3 재검토 E02-V3-01~05 + 사용자 5×4 결정 반영; 다른 버전의 Catalog·스냅샷은 세션 생성·복구에서 거절, 마이그레이션 없음). 기준 main `e4b20441b01c5a360f16407ec1963bb8e9ee7f7d`. 상위 정본: [TOBE](TOBE-COMBAT.md), [전환 §2 CD-E01](COMBAT-TRANSITION.md#cd-e01--독립-엔진-구현-작업지시). 추적/성능/인계: [CD-E01-HANDOFF](CD-E01-HANDOFF.md).

**제품 미연결.** core.js·B01~05·G/M/A/P·UI·SW·제품 Catalog·버전·해시 기대값은 변경하지 않았다. 상성 배율·확률·지속·중첩·유도 회전율·연쇄 수치 등 모든 수치는 fixture 값이며 확정값이 아니다.

**사용자 방향(2026-12-12, CD-E02 §0·재검토 §3) — 이 계약이 구현한 범위**
- 분대 HP 없음: 병력 N이 생존 자원이고, 치료는 병력 회복(port)으로 처리한다.
- 적은 회복하지 않는다. 특수병·영웅에 개별 HP를 두지 않는다. 시설은 내구 장부(port)를 쓴다.
- 직접 피해는 실제 적중한 탄별로 합산한다. 본대는 집계 논리탄으로 공격한다(§4.7).
- 상성은 5×4다: 공격 SMG(light)·라이플·샷건·중화기·저격총 × 방어 인간형·방패형·대형(주로 보스)·건물형. 공격 분류는 Catalog 데이터다(§3). 별도 방탄·장갑·AP와 보스 추가 피해 상한은 폐지 방향이며 L2 규칙이 아니다.
- 유도: 본대 일반 총기는 무유도, 특수병/영웅 중화기는 제한 유도, 전용 저격총은 완전 유도다. 하나의 투사체 규칙으로 표현하고(§4.3), source별 허용은 admission에서 검증한다.
- 연쇄 전격을 지원한다. 도탄은 관통 또는 후속 공격으로, 상태 전이는 적중·처치 시 주변 후속 공격으로 표현한다(§4.5).
- DoT와 stat은 같은 그룹에서 최강 하나만, 다른 그룹은 누적한다.
- 지속 공격과 기절: source에 종속된 출력은 기절하면 영구 중단하고, 독립 장판·이미 발사된 탄·부여된 상태는 유지한다.
- L2의 공통 `hp`/회복 op는 일반 HP 대상과 계약 시험용이다. 아군 HP 회복 fixture는 **비제품**이다.
- **2026-12-12 #303 사용자 결정(제품 정책. 이 문서의 v5 코드·산술·시험은 불변, 정본 [CD-E03-ARCHITECTURE §15](CD-E03-ARCHITECTURE.md#15-사용자-결정과-미결)):** 위 "적은 회복하지 않는다"는 아군이 적을 회복하지 않는다는 뜻으로 정정한다. 적 진영 내 회복(healer)은 `friendly` 회복으로 허용하며, 회복의 `hostile` filter 거절(§3)은 그대로다(D-E03-2). 위 유도 문구 중 전용 저격총 완전 유도는 별도 콘텐츠 결정이며, 본대 저격총은 제한 조준 + 고속 직진이다(D-E03-1). 본대 port에는 상성을 적용하지 않는다. 이를 위해 S7(port 몸체 spawn `portAffinity: l2|none`, 이벤트 `act`·`root`·`hitId`)을 추가 보완으로 설계했으며 기본 `l2`의 산술과 기존 시험 기대값은 유지한다(D-E03-4, CD-E03-ARCHITECTURE §6.11).

## 1. 구성과 의존
| 파일 | 책임 |
|---|---|
| `assets/battle/l2/contracts.js` | C01 `compileCatalog`용 L2 스키마·규칙 family·조건 변수·교차필드 금지 조합(semantic). `compileL2Catalog`, `guidanceOf`, 상한 상수 |
| `assets/battle/l2/geometry.js` | 순수 기하: 회전·분산, 원·폭 있는 직선·부채꼴 포함 판정, 선분-원 sweep, 작업량이 제한된 균일 bucket grid |
| `assets/battle/l2/engine.js` | 세션(상태+실행): 발동 → 발사 → 전달(유도 포함) → 적중 → 효과·연쇄·후속, 상태, 반응, 원장, 스냅샷/복구 |

- **의존:** L2 → K01(`DT`, `ValidationError`, `requireFinite/Uint32`, `hash`, `createRng/chance`) + C01(`compileCatalog`).
- **분리:** L2는 core/B01~05/제품 Catalog를 import하지 않고, 제품(main.js 그래프·SW)도 L2를 import하지 않는다(시험으로 고정).
- **없는 것:** DSL·ECS·비동기 이벤트 버스, 무기·캐릭터 ID 분기. 동기 호출과 순서 있는 이벤트 배열만 쓴다.

## 2. 단위·좌표·시간·ID·수치
- **좌표:** 평면 m 좌표 `x`(좌우), `z`(전방). 아군 정면은 +z, 적 정면은 −z. 대상은 원(중심, 반경 `r`)이다.
- **시간:**
  - 고정 step `DT=1/60`, 절대 초 비교(EPS 1e-9).
  - 모든 데이터 주기(period, burst/pulse interval, 상태 interval)는 `≥ DT`여야 한다.
  - (source, 능력)당 tick 1회만 발동한다. 자동·수동·반응 공통이며 `fired` 기록으로 판정한다.
  - 상태 주기 적용은 step당 인스턴스별 최대 2회(안전 밸브).
- **수치 상한** (비유한값·JSON 손실·작업량 폭주 방지):

  | 대상 | 상한 |
  |---|---|
  | 외부 입력 attack·hp·maxHp | ≤ 1e15 |
  | attackSpeed·moveSpeed·r | ≤ 1e3 |
  | 좌표 \|x\|,\|z\| | ≤ 1e5 |
  | label | 문자열 ≤ 64자 |
  | 유효 능력치 | 곱셈마다 1e18에서 포화(∞·0 → NaN이 생기지 않음) |
  | 데이터 길이(range·maxDistance·radius·width·length·chain range·displace) | ≤ `MAX_LENGTH`=1e4 m |
  | coefficient·hp factor | ≤ 1e4 |
  | stat multiplier | ≤ 100 |
  | affinity | 0..100 |
  | volley·burst | 각 ≤ 64, **volley×burst ≤ `MAX_SHOTS_PER_ACTIVATION`=256** |
  | pulses | ≤ 600 |
  | 능력별 지속 예약량(공격속도 1) | 예약 레코드/발동 × ⌈수명/period + 1⌉ ≤ `MAX_SUSTAINED_WORK`=2048 (§4.8) |
  | 세션 예약량 | ≤ `MAX_PENDING`=4096 레코드 (§4.8) |
  | maxTargets·pierce | ≤ 1000 |
  | stacking max | ≤ 100 |
  | chain jumps | ≤ 16 |
  | speed | ≤ MAX_LENGTH/DT |

  스냅샷과 복구 모두 유한성을 검사한다.
- **ID:** 콘텐츠 ID는 C01 `namespace:key` 불투명 문자열이다. 런타임 ID는 세션 `nextId` 정수다. `label`은 불투명 집계 꼬리표이며 실행 분기에 쓰지 않는다.
- **RNG:** 세션 cursor `state.rs`. 모든 관문을 통과한 `chance` 효과가 1회만 소비한다. 유도·연쇄·후속·분산은 RNG를 쓰지 않는다(결정론).

## 3. 데이터 계약 (C01 Catalog)
**`l2attack`** (공격 분류, 데이터 `{}`): 등록된 ID가 곧 공격 분류다. 2026-12-12 사용자 결정의 5종(SMG/light, rifle, shotgun, heavy, sniper)은 fixture와 제품 Catalog가 정의하며 엔진 코드에는 분류 이름이 없다.

**`l2affinity`**: `{rows: [{attack: ref l2attack, human, shield, large, building: 0..100}]}`. 세션 생성 시 ID로 주입한다.
- 방어 4분류의 칸은 모두 필수다(REQUIRED).
- 등록된 모든 공격 분류가 정확히 1회 있어야 한다: 누락은 REQUIRED(컴파일 후 검사), 중복은 DUPLICATE_REF, 미등록 분류는 REF_MISSING.
- 5×4이면 20칸 전부 검증한다. 공격 분류는 상성만 결정하고, 전달·유도·탄속은 능력 데이터가 정한다(라이플과 저격총은 서로 다른 분류).

**`l2ability`**
| 필드 | 의미 |
|---|---|
| `attackType?` | 피해 효과가 있으면 필수, 없으면 금지 |
| `attackType` | `ref l2attack`. 피해 효과가 있을 때만 필수 |
| `coefficient` | **탄·펄스·즉시 적용 1회 단위 피해 = 발동 시점 유효 공격력 × 계수**. 발사 수로 나누지 않는다 |
| `period` | 공격속도 1.0 기준 발동 주기. 유효 주기 = max(period/공격속도, DT) |
| `range` | 자동 표적·수동 조준 거리(대상 반경 포함) |
| `targeting {mode, select?}` | `forward`·`target`·`point`·`self`. `select`(`nearest`·`mostInjured`)는 target/point에서만 필수 |
| `filter` | `hostile`·`friendly`·`self` |
| `volley {count, spreadDeg}` · `burst {count, interval}` | 동시 발사(균등 부채꼴) · 연속 발사 |
| `delivery` rule | `instant {}`<br>`projectile {speed, radius, maxDistance, pierce{maxTargets, retain}, homing?{turnRateDeg, onLost: straight\|expire}}`<br>`area {delay, pulses, interval, anchor: fixed\|source}` |
| `shape` rule | `single {}` · `circle {radius, maxTargets}` · `line {length, width, maxTargets}` · `cone {radius, angleDeg, maxTargets}` |
| `chain?` | `{jumps ≤16, range, falloff 0..1}`. single 모양의 instant/비관통 projectile 적중에서 이어진다 |
| `effects` | `l2effect` 참조 1~16개, 선언 순서대로 적용, 중복 참조 금지 |

**`l2effect`** 필드: `trigger`(activation·projectile·hit·kill), `to`(target·self), `op` rule, `duration?`, `interval?`, `stacking? {policy: refresh|stack|ignore, max}`, `group?`, `when?`(C01 condition), `chance?`, `limit? {perActivation?, targetCooldown?}`.
- **`op`:**
  - `hp {mode: damage|heal, basis: unit|attack|flat, factor}`
  - `stat {stat, multiplier}`
  - `restrict {move, attack}`
  - `displace {distance}`
  - `execute {}`
  - `cast {ability}`: 후속 공격
- **`group`:** 주기 hp(필수)와 stat(선택)에만 쓸 수 있다. 그룹이 있으면 (효과, source) 인스턴스로 관리하고, `stack` 정책은 금지한다.
- **조건 변수**(수신자 기준): `restricted`, `has-effect`, `hp-ratio`. port 대상의 hp-ratio는 false(fail-closed)다.

**거절되는 조합** (`COMBINATION`/`RANGE`/`DUPLICATE_REF`/C01 `REF_CYCLE`, 구조 오류는 C01 그대로)
- **주기·지속·중첩:**
  - 주기 < DT.
  - duration과 stacking은 함께 선언해야 한다.
  - 주기 hp는 duration+interval+group이 필요하고 stack 정책을 쓸 수 없다.
  - group은 주기 hp와 stat에만 쓸 수 있고, group이 있는 stat은 stack 정책을 쓸 수 없다.
  - stat/restrict는 duration이 필수이고 interval이 금지다. displace/execute는 순간 효과다.
  - refresh/ignore는 max 1이다. chance ∈ (0,1). 빈 limit은 금지.
- **효과 의미:**
  - execute는 `when` 필수. restrict는 move/attack 중 하나 이상.
  - activation/projectile trigger는 `to:self`만. hit 자기 피해는 금지.
  - **cast**:
    - hit/kill trigger + `to:target`일 때만 쓸 수 있다.
    - 대상 능력은 instant + self/target 모드 + 단일 적용이어야 하고, 그 안에 cast가 있으면 안 된다. 순환 참조는 거절한다.
    - 대상 능력의 효과는 **모두 hit trigger**여야 한다. 후속은 적중 파이프라인만 실행하므로 activation·kill·projectile 효과는 조용히 무시되지 않도록 컴파일에서 거절한다(E02-V3-05). hit trigger의 `to:self`(예: 적중 시 자기 강화)는 실행된다.
- **기본 수치:** period·range·속도·크기는 양수다.
- **point 모드:** 분산(`spreadDeg` > 0)을 거절한다. 모든 발·모든 연발이 확정 지점으로 간다(E02-V3-03).
- **조준:**
  - select는 target/point에서만 쓴다. self filter는 self 모드여야 한다.
  - 단발 volley는 분산이 없다. burst/pulse 간격은 개수 > 1일 때만 양수다.
- **투사체:**
  - self 모드 금지. impact 모양은 single 또는 circle이다.
  - circle impact는 관통 금지. 관통이 없으면 retain = 1.
  - **homing은 target 모드만**, turnRateDeg > 0.
- **즉시·영역:**
  - 즉시 single은 target 모드여야 한다.
  - **영역 + single 금지**. circle은 forward 금지. source anchor는 self/forward만.
- **chain:** single 모양만, area 금지, 관통과 배타.
- **필터:** projectile trigger는 투사체 전달에서만 쓴다. 피해·처형·넉백·cast는 hostile filter, 회복은 hostile 금지.
- attackType은 피해 효과가 있을 때만 있어야 한다(⇔).

## 4. 실행 계약
### 4.1 세션 API
- **생성·복구:** `createL2Session({catalog, affinity, seed})`, `restoreL2Session({catalog, snapshot})`. catalog의 rules/schema 버전이 현재 L2 버전(4)이 아니거나 상성표가 공격 분류를 모두 덮지 않으면 거절한다. `compileL2Catalog`는 항상 현재 버전으로 컴파일한다.
- **명령** (외부 owner, step 사이 동기):

  | 명령 | 의미 |
  |---|---|
  | `spawn(spec)→id` | 개체 생성 |
  | `remove(id)` | 제거(처치 아님). 남은 source 종속 출력을 중단한다 |
  | `move(id,x,z)` | 연속 이동. 투사체가 경로를 상대 sweep한다 |
  | `place(id,x,z)` | 순간이동 |
  | `setBase(id,{attack?,attackSpeed?,moveSpeed?})` | 기본 능력치 변경. 상한을 검사하고, 공격 불가가 되면 출력을 중단한다 |
  | `setHittable(id,bool)` | 피격 가능 여부 |
  | `activate(id, abilityId, aim)` | `{ok, act}` 또는 `{ok:false, reason: dead\|unknown-ability\|restricted\|cooldown\|invalid-aim\|out-of-range\|saturated}`. 거절 시 상태 변화 없음(saturated는 `saturated` 이벤트만) |
  | `step()` | 한 step 진행 |

- **조회** (분리 사본): `entity`, `ids`, `projectiles`, `pending`(펄스 항목은 `remaining`), `load()`(예약량), `ledger`, `retired()→{labels, other}`, `snapshot`, `digest`, `drainEvents`.
- **spawn spec** (모든 필드 명시, 기본값 없음): `label, team, defense, vitals(hp|port), hp/maxHp(hp만), x, z, r, attack, attackSpeed, moveSpeed, killable, displaceable, hittable, guidance(none|limited|full), abilities[{ability, auto}], reactions[{on: struck|contact, ability}]`.
- **`guidance`** = source의 최대 허용 유도 수준이다. 슬롯·반응·그 능력들이 cast로 부르는 후속 능력의 유도 수준(`guidanceOf`)이 이를 넘으면 spawn을 거절한다. 예: 본대 일반 총기 `none`.

### 4.2 step 순서
1. `tick++, t+=DT`
2. 상태 주기 적용·만료
3. 예약 항목(연발·펄스, `(at, seq)` 순)
4. 자동 발동(개체 id 순, 슬롯 순; 예약량 초과 시 `saturated`로 건너뜀)
5. 투사체: 유도 회전 → 이동·충돌·폭발(투사체 id 순)
6. 접촉 반응
7. 사망 개체 제거, gate 정리
8. step 시작 위치 `px,pz` 갱신
9. **halt sweep**: 공격 불가가 된 source의 예약된 source 종속 출력 중단
10. 원장 은퇴

수동 `activate`는 현재 `t`에서 즉시 실행한다.

### 4.3 발동 → 발사 → 전달 → 적중
1. **발동 조건:** 생존, 공격 가능, 유효 공격속도 > 0, `next ≤ t`, 이번 tick 미발동. 자동 발동은 범위 안에 후보가 있을 때만 한다.
2. **snapshot:** act에 `atk`, `unit = atk × coefficient`, 공격 유형, 방향·지점·표적을 고정한다. 이후 source가 변해도 소급하지 않는다. 직접 피해 = 실제 적중 × unit × 상성(관통 잔여 반영)이다.
3. **연발과 기절** (§0 정책):
   - k ≥ 1번째 연발은 `t+k·interval`에 예약한다. 발사 방향은 발동 시 고정이며, **point 모드는 연발마다 현재 source 위치에서 확정 지점을 향한다**(source가 이동해도 같은 지점에 착탄, E02-V3-03).
   - source가 사망·제거되거나 공격 불가(기절, 공격속도 0)가 되는 순간 그 source의 예약된 연발과 source anchor 펄스는 `halt`로 **영구 중단**한다. 예약 사이의 짧은 기절도 포함한다.
   - fixed 영역(독립 장판), 이미 발사된 탄, 부여된 상태는 유지한다.
   - 중단은 즉시 정산한다: 중단된 act의 대기 연발과 source 종속 펄스를 큐에서 바로 빼고 선예약(`work`)과 act 참조를 정확히 1회 반환한다. 같은 tick에 이미 처리 중이던 항목은 자기 중단 경로에서 1회 반환하며 다시 큐에 넣지 않는다(E02-V5-01).
4. **전달**
   - **instant**: 즉시 모양을 적용한다.
   - **projectile** 탄 = `{위치, 방향, 잔여 거리, dmg, 잔여 관통, 적중 목록, tgt(유도 대상), det(지점 폭발)}`.
     - **충돌:** 매 step 대상 기준 **상대 운동** sweep(탄 이동 − 대상 `move` 경로)으로 최초 접촉을 판정한다(동률은 id). 자기 source는 판정하지 않는다.
     - **마지막 짧은 구간:** 탄이 step의 일부 f = 이동거리/(speed·DT)만 날고 끝나면, 대상 경로도 같은 비율 f만큼만 sweep한다. 구간 비율 s의 접촉은 step 시각 s·f다(E02-V3-04).
     - **single:** 적중마다 `dmg ×= retain`, 같은 대상 재적중 불가.
     - **circle impact:** 접촉 시점(step 시각 s·f)의 대상 보간 위치로 판정하고, 접촉한 대상은 항상 포함한다(E02-06R).
     - **point 모드:** 사거리는 min(maxDistance, 지점 거리)이다. circle impact면 먼저 맞지 않았을 때 지점에서 `detonate`한다(로켓 고정 지점 폭발). 그 외에는 `expire`한다.
     - **유도 (homing):** 발동 시 선택한 표적 id를 추적한다.
       - 매 step 표적 방향으로 최대 `turnRateDeg·DT`만큼 회전한다. 회전 후 상대 sweep으로 충돌하므로 **실제 접촉으로만 적중**하며, 피해가 보장되지 않는다.
       - 표적이 사망·제거·피격 불가이면 `onLost`: `straight`는 현재 방향으로 직진을 계속하고 경로의 다른 대상과 충돌할 수 있다. `expire`는 즉시 소멸한다(`expire{lost:true}`).
       - 수명은 maxDistance다. RNG를 쓰지 않는다.
       - **수준:** 무유도 `none`, `turnRateDeg < 180/DT`이면 `limited`, `≥ 180/DT`(한 step에 반전 가능)이면 `full`. 별도 엔진 없이 한 규칙의 수치로 구분한다.
       - 장애물은 L2에 없다. 차폐는 owner가 `setHittable`/대상 개체로 표현한다(HANDOFF §5).
   - **area**: `delay` 후 `pulses`회. fixed는 중심을 고정한다(박격포). source anchor는 펄스마다 source 위치를 재평가하고 위 halt 규칙을 따른다. 펄스당 대상 1회.
     - 영역 하나 = 예약 레코드 1개(압축). k번째 펄스 시각은 `(발동 t + delay) + k·interval`로 비압축 때와 같다(E02-V3-01).
5. **모양:**
   - 원 = 중심 거리 ≤ R+r.
   - 직선 = 길이 L·폭 W 사각형을 r만큼 확장.
   - 부채꼴 = 거리 ≤ R+r이고 중심각이 각도의 1/2 이내.
   - single = 지정 대상.
   - 후보를 `(거리, id)`로 정렬한 뒤 `maxTargets`까지 적용한다.
6. **적중** (`hitTarget`): 생존·피격 가능·filter를 통과해야 한다. hostile이면 `hit` 이벤트와 원장 hits, 그다음 효과를 선언 순서로 적용하고, 대상이 살아 있으면 struck 반응이 생긴다(depth 0일 때만).

### 4.4 공간 질의 작업량 (E02-R01)
- 4 m grid의 삽입·질의는 상자가 `maxCells`(256)칸을 넘으면 칸 단위로 순회하지 않는다.
  - 큰 삽입은 항상 반환되는 목록에 넣는다.
  - 큰 질의는 등록된 항목 전부를 반환한다.
- 따라서 비용 = O(min(칸 수 ≤ 256, 개체 수))이고, 정확성은 개별 기하 판정이 보장한다. 데이터 길이 상한(1e4 m)과 좌표 상한(1e5 m)도 함께 적용한다.

### 4.5 효과·연쇄·후속
- **관문 순서:** 수신자 생존(cast는 처치된 origin 허용) → `targetCooldown`(효과·대상 키) → `when` → `perActivation`(chance 전에 소비) → `chance`(RNG 1회) → 적용.
- **기준값:** `unit`(현재 탄·펄스·연쇄 단계 피해), `attack`(snapshot), `flat`. 피해에는 적중 시 `× affinity[attackType][defense]`를 곱한다. 회복은 상성·hit·반응이 없다.
- **`changeHp`:**
  - 사망 대상은 무시한다(부활 없음).
  - 피해 = min(hp, 양), 회복 = min(최대−hp, 양).
  - hp 0이 되면 단 1회 `kill`.
  - **port vitals**는 hp 없이 `port` 이벤트와 원장만 남긴다(병력·시설 장부는 외부 owner).
- **처형:** `when` + `killable` + hp 대상일 때만. 보스 확률·조건 처치 면역은 `killable:false`로 표현한다.
- **지속 효과**
  - **(효과, source) 인스턴스** — 주기 hp, group이 있는 stat:
    - 같은 그룹(stat은 같은 그룹이면서 같은 stat)에서는 **최강 1개만 적용**한다. 주기 hp는 DPS, stat은 |ln 배율|(배율 0이 최강)로 비교한다. 동률이면 먼저 생긴 인스턴스다.
    - 비교 대상은 **그 시각에 유효한 인스턴스**뿐이다. 주기 적용은 그 적용 시각 τ 기준으로 비교하며, 만료 시각 < τ인 인스턴스는 억제하지 않는다. 만료 시각 = τ인 마지막 정상 tick은 적용한다(E02-V3-02).
    - 다른 그룹은 합산하거나 곱한다.
    - 인스턴스는 독립적으로 만료하므로, 강한 것이 끝나면 약한 것이 재개된다.
    - 재적용은 만료만 max로 연장한다. **양과 source·능력 귀속은 새 적용이 더 강할 때만 교체한다**(E02-03R).
  - **그룹 없는 stat/restrict:** 효과 ID당 1 인스턴스.
    - `refresh`는 만료를 max(남은 시간, 새 지속)로 한다. 짧은 재적용이 기절·빙결을 단축하지 않는다.
    - `stack`은 max까지 중첩하고, `ignore`는 유지한다.
  - **공통:**
    - 중복 제한은 `targetCooldown`(예: 기절 재적용 대기)과 `perActivation`으로 한다.
    - stat 배율 = 곱(1+(m−1)·stacks) ≥ 0이며, 곱할 때마다 포화한다.
    - restrict는 이동속도를 0으로 하거나 공격을 불가로 한다.
    - 사망 시 상태를 제거한다.
- **연쇄 (`chain`):**
  - single 적중에서 시작한다(최초 적중 없이 시작하지 않는다).
  - 직전 대상에서 range+r 안의 **미방문** eligible 대상 중 가장 가까운 것으로 이어진다(동률은 id). 각 단계 피해 = 직전 × falloff이고, 최대 `jumps`.
  - 반복문으로 처리하며, 연쇄 적중이 다시 연쇄하지 않는다. 처리량 상한 = jumps(≤16) × 적중.
  - 각 단계에 `chain {from, tgt, k}` 이벤트를 낸다. 적중 효과(상태 부여 등)는 단계마다 적용한다.
- **후속 (`cast`):** 도탄·상태 전이를 표현한다.
  - hit/kill trigger의 대상 위치(처치된 대상 포함)를 origin으로 부모 act snapshot(atk, team, source)을 써서 instant 능력을 1회 실행한다. depth 1이다.
  - `self` 모드: origin 주변 모양을 적용하고 origin은 제외한다. 예: 처치 시 주변 빙결 전이, 폭발.
  - `target` 모드: origin에서 range 안의 가장 가까운 다른 대상을 고른다(도탄).
  - 후속 능력 안에 cast가 없으므로 재귀하지 않는다. 반응·kill trigger도 없다. `cast` 이벤트를 내고 원장의 해당 능력 activations에 기록한다.
- **반응·연쇄 방지:**
  - 반응 = 개체의 능력 재사용이다. (source, 능력) tick당 1회 상한을 공유하고, 상대별 반응 대기(반응 능력의 유효 주기)를 추가로 둔다.
  - 반응·kill trigger·후속으로 생긴 적중은 depth 1이므로 추가 반응이 없다.

### 4.6 원장(기여도)
- source별 `{label, activations, shots, hits, damage, healing, kills, portDamage, portHealing, statusDamage, byAbility}`. source가 사라진 뒤에도 탄·DoT·후속은 원 source에 귀속한다.
- **보존 한도:**
  - 개체가 사라지고 관련 act·상태가 없어지면 step 끝에 `retire` 이벤트를 1회 내고 label별 집계로 접는다.
  - label 집계는 최대 `MAX_RETIRED_LABELS`=64개이고, 그 이상은 하나의 overflow 집계로 접는다(E02-09R).
  - label은 배열 항목으로 저장하므로 `__proto__` 등도 일반 label로 다룬다.
  - 개별 원장의 영구 보관은 이벤트를 소비하는 P01 소유다.

### 4.7 본대 집계 논리탄과 port 계약
- 본대 = `vitals:'port'` 개체 1개, `setBase({attack: D(N)})`. `volley.count`는 N과 무관한 고정 논리탄 수다.
  - **E03-C v4.1 갱신(2026-12-12, 사용자 결정):** 이 문장은 "한 발동 안에서 고정"으로 좁힌다. 본대 논리탄 수는 병력 N의 탄수 단계(상한 있음)로 늘어나며, 단계 교체는 BC 생성 profile 변형과 S2 `from` 교체로 한다. 탄은 S9 `volley.lane`으로 평행하게 나간다. L2는 탄수로 피해를 나누지 않고, BA가 탄수와 탄당 공격력을 따로 조립한다(v4.3, 탄당 공격력은 N에 대해 감소 금지, 탄수 표 = 구 `volleySize` 10단계). 정본은 [CD-E03-ARCHITECTURE §6.15](CD-E03-ARCHITECTURE.md). 아래 "N=100…1e8에서 크기 일정"은 "탄수 단계 상한 안에서 유계"로 읽는다.
- 논리탄 피해 = D × 계수이고, 적중한 논리탄만 합산한다. D(N)에 이미 병력이 반영돼 있으므로 계수에 N을 다시 곱하지 않는다.
- `chance`·`perActivation`은 **논리탄 적중·발동 단위**다. 가상 개별 탄 기준의 확률 정책은 B02가 데이터로 정한다.
- N=100…1e8에서 개체·탄·RNG·상태 크기가 일정하다.
- **port 이벤트 `{mode, amount, src, ab, cause}`**의 외부 owner 소비 계약은 시험 전용 adapter fixture(`tests/ar-cd-e01/adapter.mjs`)로 실증했다.
  - 병력 손실과 cap 내 회복.
  - 손실 비례 특수병 사망: 선형 p = min(1, K·L/N_before)(사용자 초기 후보, K=0.5 권고 시작값)과 지수 p = 1−(1−L/N_before)^K를 비교 지원한다. 지수식은 중간 회복이 없을 때 손실 분할과 무관하다(시험). adapter 자체 seed RNG.
  - D(N) 재주입.
  - 실제 수치와 정책은 B02/B05/M/G 소유다.

### 4.8 예약 작업량 상한 (E02-V3-01)
- **발동당:** volley×burst ≤ 256. 예약 레코드 = (burst−1) 연발 + (instant가 아니면) volley×burst 개의 투사체 또는 압축 영역.
- **능력당(컴파일):** 예약 레코드/발동 × ⌈수명/period + 1⌉ ≤ 2048. 수명 = 연발 폭 + (영역: delay + (pulses−1)·interval, 투사체: maxDistance/speed).
- **세션 전체(런타임):** 발동 시 그 발동의 예약 레코드를 `state.work`에 **선예약**하고, 연발 처리·투사체 소멸·영역 종료·중단 시 해제한다. 선예약 후 합계가 `MAX_PENDING`=4096을 넘으면 자동·수동·반응 발동을 거절하고 `saturated {src, ab}` 이벤트를 낸다. 따라서 예약·투사체 수는 어떤 조합·source 수·공격속도에서도 4096을 넘지 않는다.
- 즉시 후속(cast)·연쇄는 예약을 만들지 않는다(동기, depth 1, jumps ≤ 16).
- 상한은 안전 한도이며 밸런스가 아니다. 대표 부하(최대 약 2.4k)는 영향이 없다. 상한에서의 step 비용은 HANDOFF §4에 실측했다.

## 5. 상태·저장·복구
```
state = {v:5, rulesVersion:5, schemaVersion:4, catalogHash, affinity, tick, t, rs, nextId, seq,
         entities[], projectiles[], queue[], acts{}, work, gates{}, ledger{}, retired[], retiredOther}
```
- 순수 JSON이며 유한성을 검사한다.
- 개체: `px,pz`, `guidance`, `fired{능력: tick}`.
- 상태 인스턴스: `g`, `seq`. act: `halt`. 탄: `tgt`, `det`. 펄스 항목: `t0, k, n`. `work` = 선예약 레코드 수.
- 미래 판정에 필요한 값은 전부 포함한다. plan·grid·이벤트는 제외한다(파생).
- `restore`는 버전·catalog hash·rules/schema·참조 ID가 일치해야 하며, 불일치는 거절한다.

## 6. 미결·후속 (L2가 임의 확정하지 않음)
- **실제 수치:** 5×4 배율(사용자 초기 후보는 fixture `l2affinity:initial`로 비교만), 확률·지속·중첩·한도(D07), 유도 회전율·탄속, 연쇄 거리·횟수·감쇠, 무기 역할 표의 최종 콘텐츠 매핑(사용자 제안안).
- **폐지 방향 항목:** 방탄·장갑·AP 장비·유물 가치의 병력 확보·회복 재매핑과, 일시 경감·무효·보호 능력의 치환식(L2 규칙 아님). 기존 보스 budget의 비교·이행과 보스 재밸런스(CD-M03).
- **D01:** 산성 DoT의 동적 D 참조 등 snapshot 예외는 이관 시 차이 대장으로 처리한다.
- **외부 owner 정책:** 병력 회복 장부·특수병 사망 확률(K)·영웅 생존 정책·시설 장부의 실제 정책(M/G/B05).
- **표현과 실측:** 유도·연쇄의 시청각 표현(U02), 실기 모바일 성능.
