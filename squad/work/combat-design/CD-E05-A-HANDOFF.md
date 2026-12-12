# CD-E05-A — 아군 전투 엔진 인수 문서

- 작업 ID: CD-E05-A (엔진) · 브랜치 `chat/engine-cd-e05-a` · 기준 main `ccf5e7d6b402ccadea3f5ab0b7cf42c063039d21`(#312 머지 `58b85670c82cf7d40090c7ab892ae3c2dfefce40` 포함). PR 직전 main `84f83e2`(#314, 아트 문서만 변경)로 앞당김 — PR 기준 SHA.
- 설계 정본: #308 CD-E03 v4.3 [아키텍처](CD-E03-ARCHITECTURE.md) §3~5·§6.3~6.9·§6.14~6.15·§7.1~7.2·§7.6·§10, [E04 인수](CD-E04-HANDOFF.md) §2·§7·§8, [E03-C 인수](CD-E03-C-HANDOFF.md), [기능 매핑](CD-E03-FEATURE-MAPPING.md), [GAPS](CD-E03-B-GAPS.md), [차이 대장](CD-DIFF-LEDGER.md). 재분석·재설계 없음.
- 범위: 아군 전투 도메인 엔진의 공통 규칙. 콘텐츠별 능력·효과 이관(E06), 적·보스·환경(E05-B), 시설 8종(E05-C), 제품 연결·레거시 삭제(E07), 밸런싱·아트·UI는 제외. 제품 미연결·제품 버전 불변.

## 1. 산출물

| 모듈 | 파일 | 이번 변경 |
|---|---|---|
| BC | `squad/assets/battle/content.js` | `BATTLE_RULES_VERSION` 2. 닫힌 기여점 표 `MOD_POINTS`(owner·값 범위), `MOD_OWNERS`, `SOURCE_KINDS`, `KIT_ACTIONS`, `MAX_LEVEL`. rules 계열 `bmodEffect`(기여점별 typed 필드)·`bkitAction`(typed 행동). 스키마 `bmod`, `bsupport`, `bweapon.profiles`, `bspecial.levels/fallback`, `bsquad.pool.exclude`, 영웅·지원 공통 kit 필드(`actions/duration/uses/auto/passive`). 교차 검사(레벨당 값 1개, 값 범위, profile key 존재, rider 효과 존재·trigger hit\|kill·모든 적용 가능 아군 slot에 L2 admission 실측, kit `l2Activate` ≤1, 레벨 ≤ maxLv, 특수병 레벨 능력 존재). `requiredAhead`가 무기 profile 전체·특수병 레벨 능력·지원 kit·rider cast 도달을 포함 |
| BS | `squad/assets/battle/squad.js` | 손실 파이프라인 7단계(§7.1) 기여점 연결, 회피(`EVADE_DRAWS` 40, 대량은 기대값 누적 `evadeAcc`), 조건부 부활(같은 tick 1회 `reviveTick`), 회복 풀 적격 원인, `periodicHeal`, `heal.mul`/`gain.mul`/`gate.reduce`, 이동 배율 |
| BA | `squad/assets/battle/forces.js` | 조립 함수 하나 `sync()`: (N, 명단 레벨, 활성 modifier) → 각 source의 (능력, rider, attack, attackSpeed)를 도출해 차이만 기록(S2 `from`, S3 rider, `setBase`). profile 축, 특수병 레벨, 영웅·지원 kit 상태(charge·cd·act·uses)와 발동 조건(`ready/target/troopsBelow`), typed 행동 실행 |
| BR | `squad/assets/battle/runtime.js` | `BATTLE_STATE_VERSION` 2. `state.mods` 인스턴스 `{mod, owner, src, lv, left, uses}`와 기여점 조회(선언 순서 → owner 순서 → 원천 id), R5 modifier 타이머, 명령 `setMods`·`levelSpecial`, 획득 규칙(`acquire`), kit 행동 적용, BD 손실 연계점 호출, restore 검증 확장 |
| BD 연계점 | `squad/assets/battle/facilities.js` | `absorbLoss(ctx, unit, k)`(4단계, 현재 통과), `onSquadLoss(ctx, unit, real, pooled)`(5단계 장부, 현재 없음) |
| 표적 | `squad/assets/battle/targeting.js` | 닫힌 정책에 `densest`(반경 `DENSE_R` 2.5 안 적 중심 수 → 근접 → id) 추가 |
| 시험 | `squad/tests/ar-cd-e05a/{unit,pipeline,engine,content}.mjs` | BS 순수 함수 7건 + 런타임 13건. CI `squad-ar-light` 진입점 `unit.mjs` |
| E04 시험 | `squad/tests/ar-cd-e04/runtime.mjs` | E04-O2의 `setMods` 기대값만 `unsupported-e05` → `bad-mods`(빈 요청 거절)로 갱신, `setFront`를 미지원 예시로 대체. 계약 변경에 따른 의도된 갱신 |

## 2. API·상태 계약 (E04 §2에 추가·변경된 것만)

- **config.loadout:** `supports?: ['bsupport:…']`(서로 다른 4개 이하). `specials`는 종류당 1개(레벨로 성장, 복제 없음).
- **명령(§4.3 닫힌 집합):**
  - `setMods{add?:[{mod, src, lv?, duration?, uses?}], remove?:[{mod, src}], levels?:[{mod, src, lv}]}` — owner `cmd`, `src`는 부여 원천 id(유물·연구·모드 등, 1~64자, 필수). 순서 remove → add → levels, 각 단계는 앞 단계 결과를 본다. 거절 `bad-mods`(형식·src 누락)·`unknown-mod`(그 원천의 인스턴스 없음)·`bad-level`·`bad-duration`·`bad-uses`. 같은 (mod, src) 재추가는 그 원천만 갱신(타이머·횟수 새 값, 레벨은 큰 값 유지), 다른 원천은 독립 인스턴스로 중첩. 명령은 kit 패시브(`kit`)·스킬(`skill`) 인스턴스를 지우지 않는다(src를 맞춰도 owner가 다르면 `unknown-mod`).
  - `levelSpecial{special}` — 거절 `not-in-roster`·`max-level`.
  - `addSpecial{special}` — 획득 규칙: 같은 종류면 레벨업, 최대 레벨·명단 가득이면 정의의 `fallback` 병력(없으면 `max-level`/`special-cap` 거절), 새 종류는 cap·window 검사 뒤 source 생성.
  - `setWeapon{weapon}` — 같은 역할. 조립(`sync`)이 이전 무기 능력에서 `from` 교체(쿨다운 유지). 새 무기에 활성 profile key가 없으면 기본 template.
  - `setFront`·`reroll` — E05-A 범위 밖, `unsupported-e05` 유지(§7 G-1).
- **modifier(§7.6):** `bmod{label, maxLv, duration?, uses?, effects:[{kind: 기여점, value[lv-1] | ids[lv-1] | key, 필터}]}`. 기여점·소유 모듈·읽는 단계는 `MOD_POINTS` 표가 유일한 정본이다(임의 priority·병합 없음). 인스턴스는 효과 id(`mod`)와 실제 부여 원천(`src`)을 구분해 (mod, owner, src)마다 하나다. owner(`kit`·`cmd`·`skill`)는 출처 분류일 뿐 원천 식별자가 아니다: kit 패시브 src = 그 kit 정의 id, kit 발동 timedModifier src = 발동한 kit 정의 id, 명령 src = 호출자가 준 원천 id. 레벨·기간·횟수·제거는 원천별. 같은 단계의 여러 기여는 catalog 선언 순서(정본 id 순) → owner 순서 `kit → cmd → skill` → 원천 id → 효과 순서. 필터: `causes`·`except`·`threat`(손실 계열), `causes`(gain), `src`(BA 계열 source 종류).
  - **기여점별 고정 합성(A1/A4, 사용자 확정):** 공격력·공속·이속·획득·회복 배율은 곱, 피해 경감(`loss.reduce`·`loss.contact`·`gate.reduce`)은 잔여 비율 `∏(1−v)`의 곱, 주기 회복 절대량은 합, 회피는 원천별 독립 확률 판정(대량 기대값 정책 유지), profile은 단일 선택, 부활·사망 보호는 원천별 독립 발동. 배율을 모두 합성한 뒤 한 번 정수화한다(원천별 내림 없음). 배율 곱은 공통 유한 합성 `finiteProduct`(content.js)로 계산한다(V2-01): 정상 구간은 단순 곱과 같은 값·순서, 중간 overflow/underflow는 2의 거듭제곱 재스케일로 유지해 Infinity × 0 = NaN이 생기지 않고 이후 감소 배율도 반영되며, 0배가 있으면 0, 마지막에 한 번만 목적지 범위로 포화(공격 조립은 L2 범위, 증원·회복은 nMax·회복 풀, 이동 배율은 기술 경계 `MOVE_MUL_LIMIT` 1000). 원천별 cap·원천 수 상한 없음. 7단계 순서와 결정론 실행 순서는 그대로. 무한모드의 강한 시너지는 오류가 아니며 게임 밸런스용 중첩 상한·모드별 산식 분기는 없다(수치는 CD-BAL).
  - **rider:** S3의 같은 rider id dedup과 slot당 최대 8(`MAX_RIDERS`)은 L2 기술 계약으로 그대로 둔다. 원천 중첩과는 별개다: 같은 rider를 주는 두 원천은 각자 인스턴스로 남지만 slot에는 rider id 하나만 설치된다.
  - BS: `loss.reduce`(1단계), `loss.contact`(2단계, 접촉 능력 단위만), `loss.evade`(3단계), `loss.revive`(6단계, `below` 이하이면 N = v), `death.guard`(7단계 사망 판정 앞), `heal.periodic`(R5, 병사/초), `heal.mul`(풀 반환 배율), `gain.mul`(획득, 게이트 제외), `gate.reduce`(게이트 손실만), `move.mul`(R2 횡이동 속도).
  - BA: `attack.mul`·`attack.speed`(source 종류별 base 배율), `attack.rider`(S3 rider, 적대·attackType 있는 slot만, 자기 효과 중복 없음), `attack.profile`(본대 profile 축, 선언 순서 첫 기여 중 무기가 가진 key).
  - 횟수 제한(`uses`)은 인스턴스 단위로 **적용 시점에** 확인하고, 실제 발동한 기여마다 1회 소비한다: 회피는 k>0이고 확률>0인 판정을 수행할 때(굴림 결과와 무관), 부활, 사망 보호 성공. 확률 0인 회피·실패한 보호는 발동이 아니라 소비하지 않는다. 0이 되면 그 인스턴스의 남은 기여는 같은 단계·이후 단계·이후 단위 어디에서도 적용되지 않고 인스턴스가 끝난다(`modEnd{why:'uses'}`). 연속 효과(배율·경감 등)는 횟수를 소비하지 않는다. 타이머는 R5 도메인 타이머(`modEnd{why:'time'}`).
  - **기술 포화(V1-04):** 조립 경로 하나(`desired`)가 합성 결과를 L2 허용 범위로 포화시킨다: base attack ≤ `MAX_MAGNITUDE`(1e15), attackSpeed ≤ L2 `MAX_RATE`(1000), rider는 고정 순서의 앞 8개. 명령·kit 발동·특수병 생성·레벨·무기·profile 변경·같은 tick 복합 변경이 모두 같은 경로를 지나므로 정상 데이터와 성장으로 step이 예외 중단되거나 일부만 적용되지 않는다. 포화된 조립을 기록할 때 cue `assemblySaturated{src}`. 이전의 `rider-cap` 거절과 kit 사전 검사는 없앴다(기술 한계는 거절이 아니라 포화로 처리, 게임 밸런스 cap 아님). slot 동일성 비교에 `auto`를 포함한다.
- **손실 파이프라인(§7.1, BS 고정 단계표):** 정수 병사 k(공유 `lossFrac`) → 1 경감·2 접촉 경감(일치하는 기여의 잔여 비율을 곱해 `a = amount × ∏(1−v) + lossFrac`, `k = floor(a)`, `lossFrac = a − k`로 한 번 정수화; 이전 carry에는 경감을 다시 적용하지 않음) → 3 회피 → 4 BD 흡수 → 5 실손실·회복 풀(`bsquad.pool.exclude` 원인 제외)·BD 장부 → 6 조건부 부활(tick당 1회, 풀과 겹치는 만큼 풀 차감, 장부 `healed`) → 7 특수병 사망(보호 먼저, 임계 정책) → 전멸(부활 뒤 N=0일 때만). 게이트는 BS `applyGate` 경로만 지나며 1~7단계와 풀·특수병 사망에 들어가지 않는다. 게이트 경감도 잔여 비율을 합성해 한 번 정수화한다(남는 손실 = `ceil(손실 × ∏(1−v))`, carry 없음, 게이트 정수 산술·전멸 계약 유지).
- **회복·획득:** 회복 = 풀에서만 반환(port 회복·주기 회복 공통 누적, 풀이 비면 누적 없음). 획득(`grantTroops`·kit `grantTroops`·특수병 fallback·게이트 증가)은 풀을 채우지 않는다. 부활은 회복으로 기록되고 같은 손실을 다시 돌려주지 않는다.
- **kit(영웅·지원, §7.2):** `{ability, chargeMax, chargePerSec, cost, cd, actions?, duration?, uses?, auto?{when, frac?}, passive?[{mod, lv?}]}`. 상태 `{charge, cd, act, uses}`: act(지속) 동안 충전 정지·발동 불가, `uses` 상한. 영웅은 입력 `skill` 또는 auto, 지원은 auto만. 발동 = 자원·횟수 확인 → `l2Activate`(최대 1개, 먼저; 표적 없음·L2 거절이면 아무것도 소비하지 않음) → 소비 → 도메인 행동 선언 순서. 표적 후보는 능력의 L2 `filter`를 따른다(V1-07): hostile → 적, friendly → 살아있는 피격 가능 아군(본대, L2 port 회복·강화가 BS 경로로 들어감), self/forward는 표적 없이 발동. 적이 없어도 아군 표적 회복은 발동하고, 적대 능력은 계속 적만 고른다. 행동: `l2Activate{ability, aim?}`, `timedModifier{mod, lv?, duration?}`(owner `skill`, 기간 = 행동 → kit `duration` → mod `duration`), `grantTroops{n}`(원인 `skill`), `recruitSpecial{special}`(획득 규칙, 실패 시 cue만). 패시브는 생성 시 owner `kit` 영구 인스턴스.
- **특수병 레벨:** `levels[i]`가 Lv i+2의 `{ability?(같은 역할), attackScale}`. 공격력 = attackScale × 본대 `shotAttack(N)` × `attack.mul`. 레벨 교체는 같은 source에서 S2 `from`(쿨다운 유지), 비행탄은 활성화 시점 스냅샷 유지.
- **cue 추가:** `modOn`, `modEnd{why}`, `specialLevel`, `specialFallback`, `recruit{ok:false}`, `loss.revived`.
- **checkpoint:** 키 집합 불변(`mods`는 E04에도 있던 키). `BATTLE_STATE_VERSION` 2·`BATTLE_RULES_VERSION` 2로 E04 checkpoint는 복구하지 않는다(구 저장 호환 불필요 방침).
- **restore 검증 추가(V1-05 보강 포함):** 비종결이면 조립 전체를 다시 도출해 대조한다: 본대 tier·profile, 모든 source·kit slot(ability·auto·rider), BA 캐시(`atk`·`spd`), L2 원본 base(snapshot)가 캐시와 같은지. 마지막 조립 이후 N이 움직일 수 있으므로(틱 사이 병력 명령은 다음 R9'에서 한 번 교체, E04-31b) 조립은 `forces.body.n`(조립 기준 N)으로 다시 도출한다. mod 인스턴스는 `src` 필수, (mod, owner, src) 유일, kit 인스턴스는 그 kit 자신의 패시브, skill 인스턴스는 그 mod를 timedModifier로 주는 loadout kit만. 이전 항목: `evadeAcc` ∈ [0,1), `reviveTick` ∈ [−1, tick], 특수병 lv ∈ [1, maxLv]·종류당 1개, mod 인스턴스 필드·정의·owner·lv·타이머·횟수·(mod, owner) 유일·kit 인스턴스는 loadout 패시브만, 지원 ↔ loadout·kit 상태 범위·링크, 본대 profile key와 설치 능력, 특수병 설치 능력 = 레벨 능력, 비종결이면 설치 profile·rider = 활성 modifier에서 도출한 값, window = 지원 포함 현재 loadout.

## 3. 요구사항 추적 (요구사항 → 구현 → 검증 → 판정)

| 요구사항 / 정본 앵커 | 구현 파일·심벌 | 검증 명령·증거 | 판정 |
|---|---|---|---|
| 1 BS 손실 — 경감·접촉 경감·원인 조건 (§7.1 1~2단계), 잔여 배율 합성 후 1회 정수화 (V1-02) | `squad.js` `applyLossUnit`, `residual`, `matches`; `content.js` `MOD_POINTS` | `pipeline.mjs` E05A-L1(20%/50% 반례·역순·0/100%·carry 비재적용·분수 누적), `engine.mjs` E05A-B1·M3 | 충족 |
| 1 회피 (§7.1 3단계, 고정 횟수·대량 기대값) | `squad.js` `evade`, `EVADE_DRAWS` | E05A-L2, E05A-M2(횟수 소진) | 충족 |
| 1 횟수 제한 인스턴스 적용 시점 확인 (V1-03) | `squad.js` `live` | E05A-L6(다중 기여·후속 단계·0%·원천별 독립) | 충족 |
| 1 실손실·전멸, 시설 흡수 연계점 (§7.1 4~5단계) | `squad.js` 4·5단계, `facilities.js` `absorbLoss`/`onSquadLoss`, `runtime.js` `pipe()` | E05A-L3 | 충족 (시설 실제 규칙은 E05-C) |
| 1 게이트 연산과 전투 손실 분리 (§7.1, §7.3), 게이트 경감 합성 | `squad.js` `applyGate`(`gate.reduce` 잔여 합성) | E05A-G1, E05A-B1(게이트 행) | 충족 |
| 2 적격 손실 회복 풀·주기 회복 (§7.1 회복) | `bsquad.pool.exclude`, `applyHeal`, `periodicHeal`(R5) | E05A-L3, E05A-H1, E05A-B1 | 충족 |
| 2 일반 증원, 회복과 분리 | `applyGain`(`gain.mul`, 풀 불변) | E05A-H1, E05A-K1·K2 | 충족 |
| 2 조건부 부활, 중복 회복 방지 (§7.1 6단계), 정수 병력 (V1-06) | `applyLossUnit` 6단계(`reviveTick`, 풀 차감), `semanticMod` 정수 검사 | E05A-L4, E05A-L6, E05A-C1, E05A-B1 | 충족 |
| 3 특수병 명단·획득·레벨 | `runtime.js` `acquire`/`levelUp`/`levelSpecial`; `content.js` `specialLevel` | E05A-S1 | 충족 |
| 3 전력 계산 (§6.3) | `forces.js` `desired`(attackScale × shotAttack(N) × mod) | E05A-S1, E05A-A1 | 충족 |
| 3 사망·호위, L2 source 생성·교체·제거 (§7.2, §6.5) | 7단계 + 기존 `escortCheck`/`dropSpecial`; `spawnSpecial`, `writeSlots`(from) | E05A-L5, E05A-S1, E04-W3/W4(유지) | 충족 |
| 4 영웅·지원 자원·쿨다운·지속·발동 조건 (§7.2) | `forces.js` `queueAllied`/`ready`/`wantsAuto`/`cast` | E05A-K1, E05A-K2, E05A-K3 | 충족 |
| 4 공통 typed action·ability 조합, 능력 filter에 맞는 표적 (V1-07) | `bkitAction` 계열, `cast`/`aimOf`/`candidates`, `runtime.js` `kitAction` | E05A-K1~K4, E05A-C1 | 부분 충족 — `fieldAction`은 BF 계약이라 E05-B(§7 G-2) |
| 5 Modifier 데이터 기반 기여점, 활성·제거·레벨·기간·횟수 (§7.6), 원천별 인스턴스 (A5, V1-01) | `bmod`/`bmodEffect`, `contributions`/`upsertMod`/`findMod`/`useMod`/`tickMods`, `setMods` src | E05A-M1, E05A-M2, E05A-M3(두 원천 곱·원천별 만료/삭제/갱신·kit 2개·restore), E05A-C1 | 충족 |
| 5 BS/BA 적용, BE/BF/BD 확장 계약 | `MOD_POINTS`(owner 열) + `ctx.at(point)` | E05A-A1·A2·B1 / 확장은 §6 | 충족 (BE/BF/BD 기여점 추가는 E05-B/C) |
| 6 공격 능력 조립: profile·rider·base·표적 정책 (§6.4, §6.14) | `forces.js` `profileKey`/`ridersFor`/`sync`; `targeting.js` `densest` | E05A-A2, E05A-T1 | 충족 |
| 6 `setMods`, `levelSpecial` 구현 | `runtime.js` 명령 | E05A-M1·M2, E05A-S1 | 충족 |
| 불변식: 손실 단위와 barrier 순서 | 변경 없음(E04 분배기) | E04-L1/L2/W1~W5 유지 | 충족 |
| 불변식: 경감·회복·전멸·특수병 사망 순서 | `applyLossUnit` 단계표 | E05A-L4, E05A-L5 | 충족 |
| 불변식: 결정론 RNG·checkpoint/restore, 파생 상태 정합 (V1-05) | `squad` RNG만 사용, verify 조립 전체 대조(`desired(ctx, body.n)`, 캐시, L2 원본 base) | E05A-R1(캐시·원본 base·auto·src 변조), E05A-M3, E04-35/C1 유지 | 충족 |
| 합성 결과·slot admission 단일 경로 (V1-04) | `forces.js` `desired`/`base`/`slot`(포화), `sameSlots`(auto 포함) | E05A-K3(rider 9 → 8, attack 1e18 → 1e15, speed 1e4 → 1e3, 포화 중 레벨·병력 변경) | 충족 |
| 배율 유한 합성 (V2-01) | `content.js` `finiteProduct`, `forces.js` `mul`, `squad.js` `applyGain`/`applyHeal`, `runtime.js` move.mul | E05A-F1(overflow×0, overflow 뒤 감소, underflow 뒤 증가, 정상 구간 동일, gain/heal/주기 회복), E05A-K5(attack 1e6×53+0배 → 0, gain·move 0배, 제거 후 포화, restore 연속) | 충족 |
| 불변식: 명령 원자성 | 기존 트랜잭션 + 형식 검사 | E05A-M1(복합 요청 롤백), E04-O2 | 충족 |
| 불변식: 능력 교체 시 쿨다운·비행탄 보존 | S2 `from` 단일 경로(`writeSlots`) | E05A-A2(profile·무기), E05A-S1(특수병 레벨), E04-25 유지 | 충족 |
| 불변식: 아군 portAffinity none | `companion` 공통 | E05A-A1(본대·특수병·영웅) | 충족 |
| 불변식: 분대 폭 상한 1.4 | `SQUAD_R_CAP` 단일 상수(변경 없음) | E05A-A1(N 300까지), E04-34 | 충족 |
| 불변식: 탄수와 탄당 공격력 독립 조립 | `desired`(tier ← N, atk ← curve × mod) | E05A-A1 | 충족 |
| 불변식: 최대 공격 도달 범위 window | `requiredAhead`(profile·레벨·지원·rider) + admission/acquire/verify | E05A-S2 | 충족 |
| 기존 E04·AR 경량 시험 유지 | — | `squad/tests/ar-*/unit.mjs` 234/234 | 충족 (E04-O2 기대값 1건 갱신, §1) |

## 4. 실행 결과 (로컬 Node v22.23.5)

- `node --experimental-default-type=module --test squad/tests/ar-*/unit.mjs` → tests 234, pass 234, fail 0 (기준 main 209 + E05-A 25; V1 보완에서 L6·M3·K4, V2 보완에서 F1·K5 추가).
- 변경 JS 문법(`node --input-type=module --check`) 전부 통과, `core.js` import smoke 통과.
- 성능 `node --experimental-default-type=module squad/tests/ar-cd-e04/perf.mjs 3000`(V2 보완 후): A p95 0.411 ms / max 2.465 ms, A1 p95 0.326 ms, B p95 0.056 ms — E04 예산(p95 4 ms, max 8 ms, provisional) 안.

## 5. 결정·예외 (provisional, 수치는 CD-BAL)

| ID | 내용 | 근거 |
|---|---|---|
| A1 | 경감은 잔여 비율 곱으로 합성한 뒤 한 번 정수화(공유 carry, carry에 경감 재적용 없음). 기여점별 합성 규칙은 §2 표 | 사용자 확정(독립 검토 V1), §7.1 단계 순서 유지 |
| A2 | 회피는 병사별 판정 40명까지, 초과는 기대값 + carry | §7.1 3단계 "단위당 고정 횟수, 대량은 기대값" |
| A3 | 부활은 회복(풀 차감)이고 tick당 1회, 부활 뒤에도 특수병 사망 판정은 수행 | §7.1 6→7단계 순서 |
| A4 | 기여점별 고정 합성(곱·잔여 곱·합·독립 판정·단일 선택). 같은 단계 실행 순서 = catalog 정본 id 순 → owner `kit→cmd→skill` → 원천 id | 사용자 확정(독립 검토 V1), 임의 priority 금지 |
| A5 | 효과 id와 부여 원천 id 구분: 같은 (mod, src)는 갱신(타이머·횟수 새 값, 레벨은 큰 값 유지), 다른 원천은 독립 인스턴스로 중첩, 레벨·기간·횟수·제거는 원천별. L2 상태의 같은 그룹 최강 등 L2 정책은 변경 없음 | 사용자 확정(독립 검토 V1) |
| A6 | profile 충돌 = 선언 순서 첫 기여 중 무기가 가진 key | 단일 축, 임의 priority 없음 |
| A7 | 획득 규칙: 같은 종류 → 레벨업, 최대/가득 → fallback 병력 또는 거절 | §7.2 명단 `{kind, lv, order}` |
| A8 | kit 발동 원자성: L2 활성은 최대 1개·먼저, 거절이면 소비·도메인 행동 없음(§6.9 기존 계약 유지). 활성 뒤 도메인 행동의 부분 실패(예: `recruitSpecial`이 cap으로 거절되면 cue만)는 승인된 차이가 아니라 현 구현의 임시 처리이며 §7 U-3으로 총괄 이관 | §6.9, BC가 2개 이상 거절 |
| A9 | rider window는 catalog의 모든 cast rider 도달을 보수적으로 더함 | E04 P2-7, setMods로 언제든 활성 가능 |
| A10 | `densest` 반경 2.5 m | 구 박격포 밀집 표적 의미, 수치 provisional |

## 6. E05-B/C 인터페이스·인수사항

- **기여점 확장(E05-B BE/BF, E05-C BD):** `MOD_POINTS`에 `{owner:'BE'|'BF'|'BD', min, max}` 행과 `battleRules.bmodEffect`에 같은 kind의 typed 필드를 추가하고, 소유 모듈이 정해진 단계에서 `ctx.at(point)`로 읽는다. 다른 등록 경로·범용 DSL은 없다. 예: BE 분노 쿨다운·보스 HP 배율, BF 분기 미리보기·사다리·게이트 보너스, BD 시설 파라미터.
- **`fieldAction`(E05-B):** kit 행동 계열 `bkitAction`에 `fieldAction{kind, …}`(게이트 당기기·길 보호)를 typed로 추가하고 `KIT_ACTIONS`에 등록, BR `kitAction`에서 BF 함수로 위임. 현재 BC가 거절(E05A-C1).
- **BD 손실 연계(E05-C):** `facilities.js` `absorbLoss(ctx, unit, k) → k′`(4단계 흡수·돌파, k′ ≤ k), `onSquadLoss(ctx, unit, real, pooled)`(5단계 회복 적격 장부). 종탑·의무실 반환은 BS `applyGain`/풀 규칙과 같은 경로를 쓴다. 시설 상태는 `state.raidFac` 소유, restore 검증 추가 필요.
- **mod 소유자:** 모드·유물·변이·연구는 `setMods`(owner `cmd`)로 들어온다. 출처별 owner 분리가 필요하면 `MOD_OWNERS`에 추가(순서표 갱신)한다.
- **window:** 무기 profile·특수병 레벨·지원 kit·rider cast가 반영된다. 적·환경 도달(E05-B)은 `stageBodyReach` 쪽에서 확장한다.
- **유지 불변식:** E04 §8 목록 + §3의 E05-A 불변식, `MOD_POINTS` 단일 정본, kit L2 활성 ≤1.

## 7. 계약 공백·이관 (P0/P1/P2)

자체 점검 결과 P0 0건, P1 0건. 총괄로 반환할 엔진 계약 결손은 없다.

| ID | 내용 | 처리 |
|---|---|---|
| G-1 | `setFront`(G03 방어 전선)·`reroll`(G02 카드)은 모드 계약이며 E05-A 범위 밖 | `unsupported-e05` 유지. 담당 배정은 총괄(제안) |
| G-2 | `fieldAction` kit 행동 | E05-B (§6) |
| G-3 | 표식 우선(`markedFirst`) 표적 정책 — 표식 효과 정의가 미결(차이 대장) | E05-C tower와 함께 |
| G-4 | 회복 풀 분배의 확률·비율(의무병 share·triage·지원 kit 확률) | 필요 시 E06 콘텐츠 재설계에서 BS 기여점 추가(엔진 경로 준비됨) |
| G-5 | 구 분할(총 화력 분할) 비교 하네스(E03-C P1-15 "E05 비교용") | 미실행, E05-B/측정 단계 |
| P2-1 | E04 P2-1(움직이는 적 사망 위치) 등 E04 §7 P2 | E05-B |

**미승인 제안(승인된 차이로 취급하지 않음, 총괄·E06 이관):** 이전 검토에서 제안됐으나 명시 승인되지 않은 항목은 기존 계약을 유지하고 결정을 넘긴다.

| ID | 내용 | 현 구현 | 처리 |
|---|---|---|---|
| U-1 | 톱날 특수병 사망(DL08) | §7.1 7단계 공통 임계 정책(`bsquad.death`)만, 톱날 전용 규칙 없음 | 총괄 결정 → E06 |
| U-2 | 회복 풀 전량 적립(G4) | E04 최소 회복 풀 계약 유지(적격 원인 손실 적립, `pool.exclude` 원인 제외, 비율·확률 없음) | 총괄 결정 → E06 |
| U-3 | 복합 kit 부분 실패(A8) | L2 활성 거절 시 전체 불발(기존 계약). 활성 뒤 도메인 행동 실패는 cue만 남김 | 총괄 결정 |

## 9. 독립 검토 V1 대응 (HOLD P0 0 / P1 7)

| 항목 | 조치 | 시험 |
|---|---|---|
| V1-01 원천 식별 | 인스턴스 `{mod, owner, src, …}`, (mod, owner, src) 유일, `setMods` 모든 항목 `src` 필수, kit 패시브·발동 src = kit 정의 id, cue·restore·digest 반영 | E05A-M3, M1, K2, R1 |
| V1-02 경감 합성·정수화 | 잔여 비율 곱 후 1회 floor, carry 재경감 없음, 게이트 경감도 잔여 합성·정수 | E05A-L1, G1, M3 |
| V1-03 횟수 소진 재사용 | 적용 시점 `live` 확인, 발동 기여마다 1회 소비, 0% 미발동 | E05A-L6, L2 |
| V1-04 합성 admission | `desired` 단일 경로 기술 포화(attack 1e15, speed 1000, rider 8), `rider-cap`·kit 사전 검사 제거, slot 비교에 `auto` 포함 | E05A-K3 |
| V1-05 restore 파생 상태 | 조립 전체 재도출 대조(slot·캐시·L2 원본 base, 조립 기준 N `body.n`) | E05A-R1 |
| V1-06 정수 병력 | `loss.revive` 값 정수 admission | E05A-C1, L6 |
| V1-07 아군 표적 | 능력 `filter`에 따른 표적 후보, auto 조건·발동 동일 경로 | E05A-K4 |

## 10. 재검토 V2 대응 (HOLD P1 잔여 1)

| 항목 | 조치 | 시험 |
|---|---|---|
| V2-01 합성 중간 overflow × 0 → NaN | 공통 유한 합성 `finiteProduct`: 0배 우선, 정상 구간은 단순 곱과 같은 값, 중간 overflow/underflow는 정확한 2의 거듭제곱 재스케일, 끝에서 한 번 목적지 범위로 포화. BA 공격력·공속(`mul`), BS 증원(`applyGain`)·회복(`applyHeal`, 주기 회복 포함), 이동(`move.mul`, `MOVE_MUL_LIMIT`)에 적용. 구조·밸런스·원천 수 상한 변경 없음 | E05A-F1, E05A-K5 |

## 8. 미검증·이관

- 콘텐츠 237종 개별 효과 재현·전수 admission: E06. 제품 연결·화면·모바일: E07/E08. 수치: CD-BAL.
- 구 엔진 전체 시험(`node --test squad/tests/*.mjs`)·브라우저·oracle: 제품 미연결로 영향 없음, DEFERRED.
