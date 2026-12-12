# CD-E01 — 독립 L2 전투 판정 엔진 상세 계약
2026-12-12 / 엔진 / **v2(CD-E02 검토 반영: `L2_RULES_VERSION`·`L2_SCHEMA_VERSION`·`L2_STATE_VERSION` = 2; v1 Catalog/스냅샷은 거절, 마이그레이션 없음)** / 기준 main `e4b20441b01c5a360f16407ec1963bb8e9ee7f7d` (#296 head `1161a8a2a74eee51ca0a4a4c86336e3acb223d92` 머지 포함). 상위 정본: [TOBE](TOBE-COMBAT.md), [전환 §2 CD-E01](COMBAT-TRANSITION.md#cd-e01--독립-엔진-구현-작업지시). 인수/추적/성능/후속: [CD-E01-HANDOFF](CD-E01-HANDOFF.md).
**제품 미연결.** core.js·B01~05·G/M/A/P·UI·SW·제품 Catalog·버전·해시 기대값 변경 없음. 상성 배율/확률/지속/중첩 등 모든 수치는 fixture 값이며 확정이 아니다.
**2026-12-12 사용자 후속 방향(CD-E02 검토 §0) 반영:** 분대 HP 없음(병력 N이 생존 자원, 치료는 병력 회복 port 방향), 적 회복 없음, 특수병·영웅 HP 없음(현재), 시설은 내구 장부(port), 직접 피해는 실제 적중 탄별 합산(다발 강제 분할 없음), 본대 N은 집계 논리탄(§4.6), 같은 DoT 그룹은 최강 1개·다른 그룹 합산. L2 공통 `hp` vitals·회복 op는 일반 HP 대상(적·보스 등)과 계약 시험용으로 유지하며 아군 HP 회복 fixture는 **비제품**이다.
**2026-12-12 추가 결정(CD-E02 §0) 반영:** 4×4 유지(대형=주로 보스), 별도 방탄/장갑/AP·보스 추가 피해 상한은 폐지 방향(L2 신규 규칙 없음), 유도 미구현은 E01 지원 범위 제한일 뿐 영구 정책이 아님(특수병/영웅 유도·연쇄는 CD-M02), source 기절 시 지속 영역 정책(§4.3).

## 1. 구성과 의존
| 파일 | 책임 |
|---|---|
| `assets/battle/l2/contracts.js` | C01 `compileCatalog`용 L2 스키마·규칙 family·조건 변수·교차필드 금지 조합(semantic). `compileL2Catalog({profile,definitions})` |
| `assets/battle/l2/geometry.js` | 순수 기하: 회전/분산, 원·폭 있는 직선·부채꼴 포함, 선분-원 sweep, 균일 bucket grid |
| `assets/battle/l2/engine.js` | 세션(상태+실행): 발동→발사→전달→적중→효과, 상태 효과, 반응, 원장, 스냅샷/복구 |
의존: L2 → K01(`DT`, `ValidationError`, `requireFinite/Uint32`, `hash`, `createRng/chance`) + C01(`compileCatalog`). L2는 core/B01~05/제품 Catalog를 import하지 않으며 제품(main.js 그래프·SW)도 L2를 import하지 않는다(시험으로 고정). 별도 DSL/ECS/비동기 이벤트 버스 없음: 동기 호출 + 순서 있는 이벤트 배열.

## 2. 단위·좌표·시간·ID·수치
- 평면 m 좌표 `x`(좌우), `z`(전방). 아군 정면 +z, 적 정면 −z(팀 기준, 개체별 회전 없음). 대상은 원(중심, 반경 `r`).
- 시간: 고정 step `DT=1/60`, `t += DT`(K01 계약). 데이터 시간은 `Sec` quantity, 런타임은 절대 초 `at/until/next` 비교(EPS 1e-9) — tick 양자화 변환 없음. 발동 상한 = source·능력 슬롯당 tick 1회(60/s; 자동·수동·반응 공통 `slot.last`), 그 이상은 동시 발사 수로 표현. 모든 데이터 주기(period·burst/pulse interval·상태 interval)는 `≥ DT`(`MIN_INTERVAL`)만 허용 — 무한 루프 원천 차단, 상태 주기 적용은 step당 인스턴스별 최대 2회 안전 밸브.
- 수치: 반올림 없음(float). 정수 병력 손실/시설 장부 등 정수화는 adapter 소유. 모든 비교 경계 포함(≤).
- 상한(비유한/JSON 손실 방지): 외부 입력 attack·hp·maxHp ≤ `MAX_MAGNITUDE`=1e15, attackSpeed·moveSpeed·r ≤ 1e3, 좌표 |x|,|z| ≤ 1e5; 상태 배율 적용 후 유효 능력치는 `MAX_DERIVED`=1e18에서 포화. Catalog: coefficient·hp factor ≤ 1e4, stat multiplier ≤ 100, affinity 0..100, volley/burst ≤ 64, pulses ≤ 600, maxTargets/pierce ≤ 1000, stacking max ≤ 100. 스냅샷·복구 모두 유한성 검사.
- ID: 콘텐츠 ID는 C01 `namespace:key` 불투명 문자열(`l2ability`, `l2effect`, `l2affinity`). 런타임 개체/탄/발동 ID는 세션 `nextId` 정수(결정론). 개체 `label`은 불투명 표시/집계 꼬리표로 실행 분기에 쓰지 않는다.
- RNG: 세션 cursor `state.rs`(K01 `createRng(seed)`, `chance`). `chance` 필드가 있는 효과가 모든 다른 관문을 통과한 뒤에만 1회 소비. 그 외 무작위 없음(분산은 결정론적 균등 부채꼴).

## 3. 데이터 계약 (C01 Catalog)
**`l2affinity`**: `{light|heavy|shotgun|sniper: {human|shield|large|building: number 0..100}}` 4×4 전 칸 필수. 세션 생성 시 ID로 선택(주입). 공격 유형=경화기/중화기/샷건/저격총, 방어 유형=인간형/방패형/대형/건물형.
**`l2ability`**
| 필드 | 의미 |
|---|---|
| `attackType?` | 피해 효과가 있으면 필수, 없으면 금지 |
| `coefficient` | 능력 피해 계수(0..1e4). **탄/펄스/즉시 적용 1회 단위 피해 = 발동 시점 유효 공격력 × 계수**(발사 수로 나누지 않음) |
| `period` Sec>0 | 공격속도 1.0 기준 발동 주기. 유효 주기 = period / 유효 공격속도 |
| `range` M>0 | 자동 표적/수동 조준 거리(대상 반경 포함) |
| `targeting {mode, select?}` | `forward`(정면)·`target`(특정 개체)·`point`(지정 지점)·`self`(자기 중심). `select`=`nearest`·`mostInjured`(HP<최대 중 비율 최소) — target/point에만 필수 |
| `filter` | `hostile`·`friendly`(자신 포함)·`self` |
| `volley {count, spreadDeg}` | 동시 발사 수, 균등 부채꼴 총 분산각 |
| `burst {count, interval}` | 연속 발사 수·간격 |
| `delivery` rule | `instant {}` · `projectile {speed, radius, maxDistance, pierce{maxTargets, retain}}` · `area {delay, pulses, interval, anchor: fixed|source}` |
| `shape` rule | `single {}` · `circle {radius, maxTargets}` · `line {length, width, maxTargets}` · `cone {radius, angleDeg, maxTargets}` |
| `effects` | `l2effect` 참조 1~16개, 선언 순서대로 적용 |
**`l2effect`**: `trigger`(activation·projectile·hit·kill), `to`(target·self), `op` rule, `duration?`, `interval?`, `stacking? {policy: refresh|stack|ignore, max}`, `group?`(주기 hp 전용 중첩 그룹), `when?`(C01 condition), `chance?`, `limit? {perActivation?, targetCooldown?}`.
- `op`: `hp {mode: damage|heal, basis: unit|attack|flat, factor}` · `stat {stat: attack|attackSpeed|moveSpeed, multiplier}` · `restrict {move, attack}` · `displace {distance}` · `execute {}`. 상태 명칭(화상/빙결 등)별 코드 없음.
- 조건 변수(수신자 기준): fact `restricted`, fact `has-effect {effect}`, metric `hp-ratio`(port 대상은 false로 fail-closed).
**거절되는 조합**(semantic, `COMBINATION`/`RANGE`/`DUPLICATE_REF`): 능력 내 같은 효과 참조 중복; period·burst/pulse interval·상태 interval < DT; duration↔stacking 쌍; 주기 hp는 duration+interval+`group` 필수·`stack` 정책 금지(그룹 규칙과 충돌), group은 주기 hp에만; stat/restrict는 duration 필수·interval 금지; displace/execute는 순간; execute는 `when` 필수; restrict는 move/attack 중 하나 이상; refresh/ignore는 max 1; chance ∈ (0,1); 빈 limit; activation/projectile/kill trigger는 `to:self`; hit 자기 피해 금지; period/range/속도/크기 양수; select는 target/point에만; self filter는 self 모드; 단발 volley 분산 금지; burst/pulse 간격은 개수>1일 때만 양수; 투사체는 self 모드 금지·impact는 single|circle·circle impact는 관통 금지·관통 없으면 retain 1; 즉시 single은 target 모드, **영역+single 금지**(고정 영역이 이동 대상을 추적하던 E02-05 결함 제거), circle은 forward 금지; source 고정 영역은 self/forward; projectile trigger는 투사체 전달만; 적대 피해/처형/넉백은 hostile filter, 회복은 hostile 금지; attackType ⇔ 피해 효과 존재. 구조 오류(미등록 필드·kind, 비유한, 누락 참조, 단위)는 C01 그대로.

## 4. 실행 계약
### 4.1 세션 API
`createL2Session({catalog, affinity, seed})`, `restoreL2Session({catalog, snapshot})`. 명령(외부 owner, step 사이 동기): `spawn(spec)→id`, `remove(id)`(처치 아님), `move(id,x,z)`(연속 이동: 다음 step 투사체가 step 시작 위치→새 위치 경로를 상대 sweep), `place(id,x,z)`(순간이동/배치: sweep 없음), `setBase(id,{attack?,attackSpeed?,moveSpeed?})`(성장/집계 화력, 상한 검사), `setHittable(id,bool)`(잠복 등), `activate(id, abilityId, aim)`→`{ok, act}|{ok:false, reason: dead|unknown-ability|restricted|cooldown|invalid-aim|out-of-range}`(거절 시 무변경). `step()`. 조회(분리 사본): `entity(id)`(유효 능력치·제한·상태{src,group} 포함), `ids()`, `projectiles()`, `pending()`, `ledger()`(활성 원장), `retired()`(label별 은퇴 집계), `snapshot()`, `digest()`, `drainEvents()`.
spawn spec(모든 필드 명시, 기본값 없음): `label, team(ally|enemy), defense, vitals(hp|port), hp/maxHp(hp만), x, z, r, attack, attackSpeed, moveSpeed, killable, displaceable, hittable, abilities[{ability, auto}], reactions[{on: struck|contact, ability}]`. reaction 능력은 target/self 모드만.
### 4.2 step 순서
1 `tick++, t+=DT` → 2 상태 효과 주기 적용·만료 → 3 예약 항목(연속 발사·영역 펄스, `(at, seq)` 순) → 4 자동 발동(개체 id 순, 슬롯 선언 순) → 5 투사체 이동/충돌(투사체 id 순) → 6 접촉 반응 → 7 사망 개체 제거, 60 tick마다 만료 gate 정리 → 8 step 시작 위치(`px,pz`) 갱신 → 9 원장 은퇴(§4.5). 수동 `activate`는 호출 즉시 현재 `t`에서 실행하며 같은 tick 같은 슬롯 2회째는 `cooldown`(E02-08).
### 4.3 발동 → 발사 → 전달 → 적중
1. 발동 조건: 생존, 공격 제한 없음, 유효 공격속도>0, `next ≤ t`, 이 tick 미발동. 유효 주기 = max(period/공격속도, DT). 자동은 표적/후보가 범위 내 있을 때만(없으면 대기, 주기 소모 없음). `next`는 누적(`next+주기`, 뒤처지면 `t+주기`).
2. **snapshot**: 발동 레코드(act)에 유효 공격력 `atk`, 단위 피해 `unit = atk × coefficient`(탄·펄스·즉시 적용 1회당), 공격 유형, 방향/지점/표적을 고정. 이후 source 능력치·병력·버프 변화/사망/제거는 이미 발동된 탄·펄스에 소급되지 않는다(D01 A안 정합). 직접 피해 총량 = 실제 적중 횟수 × unit × 상성(관통 잔여 반영)이며 발사 수로 강제 분할하지 않는다(2026-12-12 방향); 다발 무기의 총량은 계수 데이터로 조절.
3. 연속 발사 k≥1은 `t+k·interval` 예약. 발사 시점에 source가 사망/제거/공격 제한이면 act `halt` — 남은 연발은 제한이 풀려도 **영구 취소**(CD-E02 §0 지속 영역 정책). 각 발사는 현재 source 위치에서 고정 방향(+부채꼴 회전) 사용 — 추적·유도 없음(**E01 구현 범위 제한이며 영구 정책 아님**: 특수병/영웅 유도는 §6·CD-M02).
4. 전달: **instant** 즉시 모양 적용. **projectile** 탄 = `{위치, 방향, 잔여 거리, dmg(=unit), 잔여 관통 수, 적중 목록}`; 매 tick 대상 기준 **상대 운동** 선분 sweep(탄 이동 − 대상의 `move` 경로)으로 최초 접촉(경로 비율, 동률 id) 판정 → 고속 탄·이동 대상 교차 누락 없음(grid는 대상의 step 시작~현재 경로 상자로 색인). 탄은 자기 source를 판정하지 않는다. single: 적중마다 `dmg ×= retain`, `maxTargets` 소진 시 소멸, 같은 탄은 같은 대상 재적중 불가. circle impact: 첫 접촉점에서 원형 적용 후 소멸. 사거리 소진 시 소멸(`expire`). **area** `delay` 후 `pulses`회, fixed는 발사 시 중심 고정(박격포: 지점 고정·지연 착탄, 곡선은 표현), source는 펄스마다 source 위치 재평가 — source 사망/제거/공격 제한 시 act `halt`로 남은 펄스 영구 중단(직접 분사·오라 등 source 종속 출력). fixed 영역(독립 장판)·이미 발사된 탄·부여된 상태는 source 상태와 무관하게 지속. 무기 ID 분기 없음. 각 펄스는 대상당 1회.
5. 모양: 원=중심(self:source, target:대상 현재 위치, point:고정점) 거리 ≤ R+r; 직선=source 기점 방향 길이 L·폭 W 사각형을 대상 반경만큼 확장; 부채꼴=거리 ≤ R+r 및 중심각 ≤ angle/2(대상 중심이 r 안이면 포함); single=지정 대상. 후보는 grid AABB 질의 후 `(거리, id)` 정렬, `maxTargets` 상한.
6. 적중(`hitTarget`): 생존·피격 가능·filter 통과 시. hostile이면 `hit` 이벤트·원장 hits, 효과 선언 순 적용, 대상이 살아 있으면 피격(struck) 반응.
### 4.4 효과
- 관문 순서: 수신자 생존 → 대상별 재발동 대기(`targetCooldown`, 효과·대상 키, 출처 무관, 성공 시 설정) → `when` → `perActivation`(발동당 시도 수, chance 전에 소비) → `chance`(RNG 1회) → 적용.
- 기준값: `unit`(현재 탄/펄스 단위 피해, 관통 잔여 반영), `attack`(발동 snapshot 공격력), `flat`. 피해는 `× affinity[attackType][defense]`를 적중 시 적용; 회복은 상성·hit 이벤트·피격 반응 없음.
- 공통 체력 변경 `changeHp`: 사망 대상 무시(부활 없음), 피해 적용량 = min(hp, 양)(초과 피해 원장 제외), 회복 = min(최대−hp, 양)(0이면 이벤트 없음), hp 0 → 단 1회 `kill`(상태 제거) 후 kill trigger. **port vitals**(본대 집계·시설 장부 등 외부 소유)는 hp를 갖지 않고 `port` 이벤트/원장만 남김 — 병력 손실·회복 장부 변환은 adapter.
- 처형: `when` 충족 + `killable` + hp 대상일 때 현재 hp 전량을 같은 `changeHp`로 처리(cause `execute`). 면역은 `killable:false`.
- 지속 효과(상태): **주기 hp(DoT)** 인스턴스 키 = (효과, source). 같은 키 재적용은 만료 갱신·양 = max(기존, 신규)(`ignore`는 유지) — 약한/늦은 적용이 강한 인스턴스를 덮지 않는다. 대상의 같은 `group` 인스턴스 중 **DPS(양/interval) 최강 1개만** 피해를 적용(동률은 먼저 생성된 것), 다른 그룹은 합산; 각 인스턴스는 독립 만료하므로 강한 것이 끝나면 약한 것이 재개. 귀속은 실제 적용 인스턴스의 source. 주기 hp 양은 적용 시 snapshot(상성 포함), 일정은 최초 적용부터 유지, 횟수 = ⌊duration/interval⌋. **stat/restrict**: 효과 ID·대상당 1 인스턴스, `refresh` 갱신·값 교체, `stack` 중첩(max) + 갱신, `ignore` 유지. stat 배율 = Π(1+(m−1)·stacks)≥0, restrict는 이동속도 0/공격 불가. 사망 시 상태 제거.
- 발동 기준: activation(발동당, self), projectile(탄 생성당, self), hit(유효 대상 적중당), kill(이 능력의 직접 적중으로 처치 시, self), 주기(상태 interval·영역 펄스·능력 period), struck/contact(개체 반응 → 능력 재사용), 조건(`when`). 산탄/관통/광역/DoT의 곱 중복은 `perActivation`·`targetCooldown`·stacking으로 제어.
- 연쇄 방지: 반응·kill trigger로 생긴 적중/처치는 depth 1 → 추가 반응/kill trigger 없음. 반응 대기 = 반응 능력 유효 주기(소유자·능력·상대 키). 접촉은 겹침(거리 ≤ r1+r2) 판정.
### 4.5 원장(기여도)
source 개체별 `{label, activations, shots, hits, damage(실제 HP 감소), healing(실제 회복), kills, portDamage, portHealing, statusDamage, byAbility}`. source 사망/제거 후 도착한 탄·DoT도 원 source에 귀속. 지원 효과(버프) 기여는 상태 이벤트로만(정량 귀속 미구현).
**보존 한도(E02-09):** 개체가 사라지고 그 개체가 source인 act(비행 탄·예약 연발/펄스)·상태 인스턴스가 하나도 남지 않으면 step 끝에 원장을 `retire {src,label,ledger}` 이벤트로 1회 방출하고 `retired[label]`(개체 수·합계·byAbility)로 접는다. 따라서 상태 크기는 생존 개체·진행 중 공격 수에 비례하고 누적 이력과 무관. 개별 은퇴 원장의 영구 보관·정산은 이벤트를 소비하는 P01/진행 owner 책임.
### 4.6 본대 집계 논리탄 (§1-A, E02 후속 방향)
본대는 병사 개체를 만들지 않는다. 본대 1개 = `vitals:'port'` 개체, 병력 N의 집계 화력 D(N)을 `setBase({attack: D})`로 주입하고, 능력 `volley.count`는 N과 무관한 **고정 논리탄 수**(표현 탄 수와 별개). 각 논리탄 피해 = D × 계수, 실제 적중한 논리탄만 합산. N=100…1e8에서도 개체·탄 수·RNG 소비·상태 크기가 일정하고 결과는 유한(D ≤ 1e15). N→D 변환식, 논리탄 수, 피해 한도·반올림은 B02/CD-M01 소유.

## 5. 상태·저장·복구
`state = {v:2, rulesVersion:2, schemaVersion:2, catalogHash, affinity, tick, t, rs, nextId, seq, entities[], projectiles[], queue[], acts{}, gates{}, ledger{}, retired{}}` — 순수 JSON(유한성 검사). 개체는 `px,pz`(step 시작 위치), 상태 인스턴스는 `g`(그룹)·`seq`, act는 `halt` 포함. 미래 판정에 필요한 비행 탄·예약 연발/펄스·발동별 한도 카운터·상태·대기·RNG 커서 전부 포함; 실행 함수·plan·grid·이벤트는 제외(파생). `snapshot()`=JSON 왕복, `restore`는 버전·catalog contentHash·rulesVersion/schemaVersion 일치 및 참조 ID 존재 확인 후 재구성, 불일치는 거절(자동 초기화 없음). P01 envelope/A01 admission 연결은 후속(체크포인트 무결성 checksum은 P01 소유).

## 6. 미결·보류 (사용자/총괄 결정 사항, E01이 임의 확정하지 않음)
- 실제 4×4 배율(4×4 유지, 대형=주로 보스; 2026-12-12 §0). 별도 방탄/장갑/AP와 보스 source별 피해 budget은 **폐지 방향 — L2에 신규 규칙으로 도입하지 않음**(L2는 상성×HP만). 기존 장비/유물 가치의 병력 확보·회복 재매핑과 일시 경감/무효·보호 능력의 치환식은 미확정(CD-M02/M03).
- 유도(D02: 본대 일반 총기 무유도, 특수병/영웅 중화기 제한 유도·전용 저격총 완전 유도 방향), 연쇄 전격(D05 유지 방향), 도탄→관통/제한 후속 공격, 상태 전이→공통 조합(D06): E01 미구현 — 현재 구현 지원 범위 제한일 뿐 영구 금지가 아님. 세부(목표 상실, 회전 제한, 수명, 장애물, 연쇄 거리/횟수/감쇠/미방문)는 미확정, CD-M02에서 기존 규칙 위 최소 확장(별도 유도 엔진 분리 없음)으로 구현·검증.
- 확률·지속·중첩·한도 실수치(D07)와 보스 저항, 버프 기여 정량 귀속.
- 산성 DoT의 동적 D 참조 등 snapshot 예외 이행 방식(D01)은 CD-M02에서 차이 대장으로 처리.
- 병력 회복(치료) 장부, 특수병 확률 사망, 영웅 생존 정책(M/G), 적·보스 HP/budget은 L2 밖 owner(§4.6, HANDOFF §6). L2 아군 HP 회복 fixture는 비제품 계약 시험.
- 반격 사거리 무제한 등 P2 백로그는 HANDOFF §5.
