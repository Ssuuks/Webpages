# CD-E04 — 신규 Battle Runtime 및 본대 수직 슬라이스 인수 문서

- 작업 ID: CD-E04 (엔진) · 브랜치 `chat/engine-cd-e04` · 기준 main `22f72d65e510634e7f56d08a0e06564c3ba74e23`(분기), PR 직전 `038a8fcc72905909dc330de3d245b0a26c90b21a` 병합(아트 문서만 변경)
- 설계 정본: #308 CD-E03 v4.3 (최종 HEAD `dc6cf44da8150173912eaa395319c5813cd0168f`, 머지 `d6a9e7b7af07034addd60cbc387f812ce78c1fc7`) — [아키텍처](CD-E03-ARCHITECTURE.md) §4~7·§10·§13 E04 행, [E03-C 인수](CD-E03-C-HANDOFF.md) §5~7, [L2 계약](CD-E01-L2-CONTRACT.md)
- 제품 미연결: `core.js`/`main.js`/`sw.js`/`index.html`은 신규 파일을 참조하지 않는다(시험 E04-P1). B01~05 경로는 보존(제거는 E07). 제품 버전 불변.

## 1. 산출물

| 모듈 | 파일 | 책임 (소유 상태) |
|---|---|---|
| L2 확장 | `squad/assets/battle/l2/{engine,contracts,geometry}.js` | state 6 / rules 6: S1 복수 원 형상·정확 `inLine`, S2 `setAbilities`, S3 slot rider·`act.rd`, S7 `act.root`·`hitSeq`·`hitId`·`portAffinity`, S8 `setDefense`, S9 `volley.lane`. S4 `slots(id)` 질의(조건부 채택: 복구 검증·시험용 읽기 전용) |
| BR | `squad/assets/battle/runtime.js` | 실행·시계·phase·epoch, RNG stream, id, registry/tombstone, barrier 분배, deferred·pendingFacts, 명령 트랜잭션, checkpoint/restore, result (`state.clock/registry/tombstones/deferred/pendingFacts/stats/diagnostics/rng/nextId`) |
| BC | `squad/assets/battle/content.js` | battle 도메인 schema(`bweapon/bsquad/bfoe/bprop/bboss/bspecial/bhero/bfacility/bpolicy`), 탄수 단계 변형 생성(`template~x<n>`, L2 compile 전), 교차 검사, P01 `productIdentity`(async, 조립 시 1회) |
| BS | `squad/assets/battle/squad.js` | 병력 N·이동·R·형상(`shapeN`)·손실 단위 파이프라인·획득·회복 풀·게이트·특수병 명단·호위 (`state.squad`) |
| BA | `squad/assets/battle/forces.js` | 본대 port 몸체·특수병·영웅 source, 탄수 단계 S2 교체(R9′/R9), 탄당 공격력 `shotAttack(N)`, R5 큐(역할 slot)·R6b 실행 (`state.forces`) |
| BE | `squad/assets/battle/foes.js` | 적 window·이동·접촉 감지·소비, 보스 진입·phase(S2→S8→S1)·패턴 예고·해결 (`state.foes`) |
| BF | `squad/assets/battle/field.js` | 숫자 게이트(BS `gate` 경로), 장애물/드럼 window·접촉·사망 payload 캡처 (`state.field`) |
| BD(최소) | `squad/assets/battle/facilities.js` | 비피격 시설 source, R5 큐·R6b 선두 실행 (`state.raidFac`) |
| BP(최소) | `squad/assets/battle/projection.js`, `targeting.js` | 읽기 전용 view(`bodies` 하위 원 world 좌표·`telegraphs`·탄·분대·영웅·offer), cue 동결 / 도메인 표적 정책 3종 |
| 시험 | `squad/tests/ar-cd-e04/{unit,l2,runtime,content}.mjs` | CI `squad-ar-light` 진입점 `unit.mjs` (L2 27 + Runtime 32) |
| 수동 측정 | `squad/tests/ar-cd-e04/{perf,compare}.mjs` | Node 성능, 구 엔진 대비 추세 |

`squad/tests/ar-cd-e01/fixtures.mjs`는 port spawn `portAffinity:'l2'` 입력 보강 1줄만 변경했다(HANDOFF §6.1 허용).

## 2. Runtime API·상태 계약

```js
import { createBattle, restoreBattle, BATTLE_STATE_VERSION, FOLLOW_MAX, EVENT_BUDGET, MAX_DEFERRED } from './battle/runtime.js';
import { assembleBattleContent } from './battle/content.js';
const content = await assembleBattleContent({ profile: 'product', l2: defs, battle: defs, affinity: 'l2affinity:…', descriptor });
const bt = createBattle({ config, content, ports: { onFact(fact, facts) { return [/* commands */]; } } });
bt.step(input); bt.command(cmd); bt.view(); bt.cues(); bt.facts(); bt.result(); bt.checkpoint(); bt.digest();
const again = restoreBattle({ checkpoint, content, ports });
```

- **동기 경계:** `assembleBattleContent`만 async(SHA-256 identity). `createBattle/restoreBattle/step/command`는 동기이며 identity를 비교만 한다. product profile만 허용.
- **config:** `{runId, seed(uint32), squad:'bsquad:…', stage: StageSpec, mode:{win:'boss'|'distance'(endZ)|'none'}, loadout:{hero?, specials[], facilities[{def,x,z}], specialCap}}`. StageSpec `{speed, rows[{z,cells[{op,value,x0,x1}]}], foes[{z,x,def}], props[{z,x,def}], window{ahead,back}, arenaZ?}`(z 정렬, `config.stage.window.ahead ≥` 본대 사거리). `bsquad`에는 전진 속도가 없다(StageSpec 소유).
- **input:** `{dir?:-1|0|1, tx?:number, skill?:boolean}` — 모르는 키 거절.
- **tick 순서(§5):** R0(종결이면 시계만) → R1 → R2(BS 이동, R, 형상은 바뀔 때만 S1, 동반 source 이동, `segmentEnd`) → R3(게이트; N=0이면 R10) → R3 장애물 window → R4(BE window·이동·보스 phase·예고, 접촉 감지) → R5(시설·영웅 충전·스킬·표적형 큐, 자원 미소비) → R6a(현재 epoch deferred → 접촉 발동) → **C1**(+BE/BF 소비·통과 제거; 전멸이면 R10) → R9′ → R6b(시설 → 스킬 → 표적형, source id 순; 거절은 자원 미소비) → **C1b** → R7(`l2.step` 정확히 1회, tick+1 검증) → **C2** → R8(패턴 해결) → **C3** → follow-up 라운드 ≤ `FOLLOW_MAX`(4)·tick당 사건 ≤ `EVENT_BUDGET`(16), 남으면 deferred(epoch) → R9 → R10.
- **R10:** 전멸 → `lost`(같은 tick 승리 조건보다 우선) → 승리 조건 → `won` → 그 밖은 `pendingFacts` 먼저, 이어 이번 tick 사실(`arenaEnter → segmentEnd → bossDown → offerOpen`)을 `onFact`에 넘기고 반환 명령을 한 트랜잭션으로 적용. 적용 중 생긴 사실은 `pendingFacts`(다음 R10). 종결 시 deferred·pending 폐기 기록, 종결 후 hook 명령은 무시·기록.
- **barrier 분배:** 이벤트 1회 분배. 순서 = 손실 단위(첫 이벤트 순) → 전멸 → 특수병 사망·호위 → port 회복(전멸 아님) → damage/heal/kill(통계·tombstone·BE/BF 처리·bossDown·follow-up payload) → `retire`(registry/tombstone 해제) → `saturated` 기록. 귀속은 `damage/heal/kill/port`만 registry → tombstone 순으로 조회(없으면 결함 → 세션 차단).
- **손실 단위(§7.1):** 정책 = root 능력의 `bpolicy`(없으면 hit/normal). `hit`=hitId, `activation`=root, 후속 능력 정책 `own`=act, 상태 tick(act·hitId null)=이벤트 1건. 같은 barrier에 root 발동 이벤트가 없는 지연 후속은 자기 능력 정책으로 대체하고 `diagnostics.rootFallback`에 기록.
- **command(§4.3):** `grantTroops{n,why?}`, `setWeapon{weapon}`(같은 역할, S2 `from`), `addSpecial{special}`(`specialCap`), `beginSegment{stage?}`/`enterArena{boss,x?,dz?}`(epoch++, deferred 폐기·기록, 이전 구간 몸체 remove), `choose{offerId,pick}`(선택지 하위 명령 전개 + 닫기), `abort`. `openOffer`는 hook 전용. `setMods/setFront/levelSpecial/reroll`은 `unsupported-e05`로 거절. 반환 `{ok:true}` 또는 `{ok:false, reason, index}`; 실패 시 도메인 JSON + `l2.snapshot()` savepoint로 전부 복귀(digest 불변).
- **offer:** phase `offer`에서는 `step`이 시계를 진행하지 않는다(전투 정지). deferred는 epoch가 같으면 보존되어 `choose` 뒤 다음 tick R6a에서 실행.
- **checkpoint:** tick 경계·재진입 금지·L2 미소비 이벤트 0이어야 함(아니면 세션 차단). 키 `{v, battleRules, contentIdentity, config, clock, squad, field, foes, forces, raidFac, mods, mode, stats, rng, nextId, deferred, pendingFacts, registry, tombstones, diagnostics, l2}`.
- **restore 검증:** 버전·rules, identity canonical 일치, 상태 키 집합, 유한수, config·StageSpec 재admission, L2 restore(형상·slot·rider·act 재검증 포함), registry ↔ L2 id(죽어서 정리 전인 개체는 tombstone 허용), 본대 링크·`shapeN`으로 재계산한 형상 = L2 형상, 설치 tier ↔ L2 slot, rng uint32, deferred epoch ≤ 현재·능력 존재, 도메인 링크.
- **질의:** `view()`(동결, 저장 안 함, 쓰기 없음), `cues()`(tick 단위 동결: `shape/gate/contact/loss{amount,raw,cause,threat,role,unit}/specialLost/specialLeft/kill/event/swap{tier,shots,n}/allied/pattern/bossPhase{cancelled}/end`), `facts()`(hook 입력과 같은 동결 요약), `result()`(종결 시 `{runId, mode, outcome, cause, troops, kills.byDef, contributions.byRole, specials, stats, diagnostics}`). `l2view()`·`state()`는 시험·진단용 읽기 접근(제품 미사용, E07에서 노출 범위 확정).

## 3. 요구사항 추적 (원본 → 구현 → 증거 → 판정)

판정: 충족 / 부분 충족 / 정상 이관(담당·게이트) / 증거 부족. 시험 이름은 `tests/ar-cd-e04/` 기준.

### 3.1 HANDOFF §6.3 (39개)

| # | 요구 | 구현 | 증거 | 판정 |
|---|---|---|---|---|
| 1 | 52 unit 기대값 불변 | fixtures 1줄 보강 | `node --test squad/tests/ar-cd-e01/unit.mjs` 52/52 | 충족 |
| 2~13 | S1 형상(표값·dedup·영역·정확 line·cone·chain·autoAim·setShape 시점·상한·snapshot) | l2/geometry `rowCircles/reach/near/inLine`, engine sweep·applyShape·runChain·`setShape`·admission | l2.mjs E04-2~13 | 충족 |
| 14 | 분대 R 변화 → setShape 1회, 불변 → 없음, 복구 재계산 | squad `shapeOf/sameShape/shapeN`, runtime R2·`verify` | runtime E04-14 | 충족 |
| 15~20 | S2·S3(next/fired·from·halt·원자성·rider 순서·snapshot·cast 미상속) | engine `setAbilities`, `admitRiders`, `planWith/actPlan` | l2.mjs E04-15~20 | 충족 |
| 21~26 | S7·S8(portAffinity·root/hitId·hitSeq·setDefense·잠복 왕복·보스 phase) | engine prov·`setDefense`, BE `bossUpdate` | l2.mjs E04-21~26, runtime E04-B1 | 충족 |
| 27 | 드럼 사격 파괴 사건·접촉 손실+remove·FOLLOW_MAX 초과 deferred→복구 | BF `onKill` payload, BR `runEvent/pushDeferred/runDeferredNow` | E04-27a~d | 충족 |
| 28 | friendly 회복(자기·같은 진영)·hostile 거절 | L2 compile 거절, 적 진영 회복·재생 | E04-28 | 충족 |
| 29 | 시설 `hittable:false` | BD spawn | E04-29 (접촉 흡수 BD 장부는 E05) | 충족(장부 이관) |
| 30 | 성능 측정 | perf.mjs | §5 | 충족(기록) |
| 31 | 탄수 = volleySize(N 1~300), 실제 투사체 수, 12 상한, 1지점 1회 교체, 탄당 피해 독립·비감소, 감소 곡선 거절 | BC `shotTierOf/shotAttackOf/semanticWeapon`, BA `refreshPower` | E04-31, E04-31b | 충족 |
| 32 | 교체 시 cooldown 보존·비행탄 불변 | S2 `from` | E04-32 | 충족 |
| 33 | S9 원점 폭·평행·조합 거절·결정론 | engine lane | l2.mjs E04-33 | 충족 |
| 34 | R ≤ 1.4, 분대 3원 이하, L2 몸체 1 | `bsquad.cap`, `shapeOf` | E04-34 | 충족 |
| 35 | 결정론·중간 복구·교차 세션 | BR digest/checkpoint | E04-35 | 충족 |
| 36 | 같은 tick 반대 경계 교체 2회(R9′ 4발 → R9 5발) | runtime R9′/R9, BS 회복 풀 | E04-36 | 충족 |
| 37 | 표적형 큐 역할 slot 해석·자원 1회, 제거/사거리 밖 미발동 | BA `queueAllied/resolve/runAllied` | E04-37 | 충족 |
| 38 | S9 범위 거절(spawn·setAbilities·restore 원자적), burst>1 본대 BC 거절 | contracts `laneProblem`, BC `expandVariants` | l2.mjs E04-38 | 충족 |
| 39 | S9+burst 예약탄 형상 폭·복구 | engine lane at shot time | l2.mjs E04-39 | 충족 |

### 3.2 아키텍처 §13 E04 행 (§6.3과 겹치지 않는 항목)

| 요구 | 증거 | 판정 |
|---|---|---|
| tick 정렬·단일 drain | E04-R0(매 tick L2 미소비 0, L2 tick = 시계) | 충족 |
| 손실 단위 hit/activation/DoT/독립 공격 | E04-L1, E04-L2 | 충족 |
| R3 게이트 전멸·C1 전멸(N=1 + 같은 tick 스킬·시설·표적형) → 아군 발동 0·자원 미소비·L2 step 없음 | E04-W1, E04-W2 | 충족 |
| 특수병 사망 후 같은 tick 수동 발동 거절 | E04-W3 | 충족 |
| 전멸 + 보스 처치 같은 tick → lost | E04-W5 | 충족 |
| C1 특수병 사망 → R7 발동 없음·비행탄 귀속, 제거 후 피해·복구·retire 귀속 | E04-W4 | 충족 |
| FOLLOW_MAX 초과 + 종료(deferred 폐기 기록) | E04-27c, E04-27d | 충족 |
| bossDown → offer(deferred 보존 → choose 후 실행) | E04-O1(bossDown→offer→choose), E04-O3(offer 중 deferred 보존·복구·choose 후 실행·구간 선택 시 폐기) | 충족(§6 P2-3 참고) |
| 복합 명령 일부 거절·개별 유효/조합 초과 → digest 불변 | E04-O2 | 충족 |
| 구간 변경 직전 deferred 폐기 | E04-27d, E04-O3 | 충족 |
| R10 적용 중 새 사실 → pendingFacts → checkpoint → 복구 | E04-O4 | 충족 |
| 사건 발동(사망·retire 같은 step, FOLLOW_MAX 초과 후 복구) | E04-27c | 충족 |
| `portAffinity:none` 상태 선택 일관성 | E04-L2(직접·DoT 상성 미적용), l2.mjs E04-21 | 충족 |
| checkpoint 직후 복구·변조 거절 | E04-C1, 미소비 이벤트 차단 E04-C2 | 충족 |
| 회복 hostile 거절·적 진영 friendly 회복·재생 | E04-28 | 충족 |
| 동일 seed digest·중간 복구·교차 세션 | E04-35 | 충족 |
| 비교 fixture(구 엔진 대비 대표 구간 추세) | compare.mjs, §6 | 충족(기록) |
| 제품 미연결 | E04-P1 | 충족 |
| BP 최소 view(`bodies`·`telegraphs`) | E04-BP, E04-B1(예고 = 판정 능력 형상) | 충족 |

## 4. 실행 결과 (HEAD 기준, 로컬 Node v22.23.5)

| 명령 | 결과 |
|---|---|
| `node --test squad/tests/ar-cd-e01/unit.mjs` | 52/52 PASS (기준 SHA에서도 52/52) |
| `node --test squad/tests/ar-cd-e04/unit.mjs` | 59/59 PASS (L2 27 + Runtime 32) |
| `node --experimental-default-type=module --test squad/tests/ar-*/unit.mjs` | 199/199 PASS (CI `squad-ar-light`와 같은 명령) |
| core import smoke, 변경 JS `node --check` | PASS |
| 구·신 L2 단일 원 동등성(seed 7, 360 tick, REPRESENTATIVE 18 + EXTENDED 6 + bite + spit) | 26 시나리오 이벤트·id·투사체 id 동일(S7 신규 필드 제외) — 일회성 scratch 스크립트, 저장소 밖 |

## 5. 성능 (Node, `node squad/tests/ar-cd-e04/perf.mjs 3000`)

warmup 300, 표본 3000 tick, seed 7, step(+barrier·drain 포함) 실측. 예산 provisional p95 ≤ 4ms / 최악 ≤ 8ms.

| 시나리오 | p50 | p95 | p99 | 최악 | 최대 개체 / 하위 원 / 투사체 / pending |
|---|---|---|---|---|---|
| A 필드: 분대 3원 + 4원 대체물 + 장애물 4원×6 + 일반 적 150 | 0.126 | 0.296 | 0.796 | 3.025 | 163 / 31 / 43 / 0 |
| A1 같은 배치, 장애물·대체물 단일 원 | 0.122 | 0.246 | 0.543 | 2.069 | 163 / 3 / 43 / 0 |
| B 보스 arena: 분대 3원 + 보스 4원(phase·패턴) + 영웅·특수병·시설 | 0.008 | 0.032 | 0.090 | 1.936 | 6 / 7 / 23 / 0 |

하위 원 비용은 p95 +0.05ms 수준으로 §6.12-11 상한(개체 8·세션 256)은 유지 가능하다. 모바일 실측은 E08.
설계상 `enterArena`는 이전 구간 몸체를 제거(§6.13)하므로 E04에서는 보스와 구간 적 150이 같은 구간에 있을 수 없어 A는 보스 크기 4원 정적 대체물로 측정했다.

## 6. 구 엔진 대비 추세 (`node squad/tests/ar-cd-e04/compare.mjs 3 8 15`)

캠페인 run 구간(시작 → arenaZ)을 StageSpec으로 옮기고 같은 게이트 선택 정책으로 비교. 동일성 요구 없음.

| L | 구 엔진 N(25/50/75/100%) · 처치 | 신규 N · 처치 | 주 차이 |
|---|---|---|---|
| 3 | 22/39/63/72 · 6 | 17/26/37/44 · 7 | 구 게이트는 사격 시 값이 오름(미모델링) → 획득 87 vs 50 |
| 8 | 18/32/60/120 · 16 | 18/13/33/88 · 8 | 구 spit·saw·crate 미이관(정상 이관 E05), 게이트 상승 |
| 15 | 24/10/전멸 · 1 | 24/12/8/29 · 0 | 구 crate 손실 8·spit 미이관 |

추세(구간별 증감 방향, 처치 규모)는 일치하고 차이는 미이관 기능군(E05)과 게이트 동적 값에서 온다.

## 7. 결정·예외·계약 공백 (P0/P1/P2)

자체 점검 기준 P0 0 · P1 0. 아래는 독립 검토 대상 결정과 P2 후속이다.

| ID | 내용 | 영향·대안 | 처리 |
|---|---|---|---|
| D1 | BR 상태를 `runtime.js` 안에 둔다(HANDOFF §6.1의 `state.js`는 legacy `battle/state.js`가 이미 core.js에서 쓰는 이름) | 이름 충돌 회피. E07에서 legacy 제거 후 분리 가능 | 결정 기록 |
| D2 | S4 `slots(id)` 조건부 채택(읽기 전용 `{ability,auto,next,riders}`) | 복구 시 tier ↔ slot 검증·시험에 필요. 제품 UI 사용은 E07 | 결정 기록 |
| D3 | `beginSegment{stage?}` 인자 구현(§4.3 표), `field.stage`에 저장·복구 재admission | 설계 표의 인자를 그대로 구현 | 충족 |
| D4 | 보스 phase가 진행 중 예고의 능력을 slot에서 빼면 그 예고를 취소(`bossPhase.cancelled`) | 예고 = 판정 형상 유지, 다른 형상으로 해결하지 않음. 재예고 여부는 E05 패턴 AI | provisional, E05 |
| D5 | 회복 풀 최소 규칙: 전투 손실만 쌓이고 port 회복은 풀까지만 반환, 풀이 비면 누적 없음 | §7.1 "회복(상한·풀 규칙)"의 최소형. 주기 회복·의무병 장부는 E05 | E05 |
| D6 | offer 중 `step`은 시계를 진행하지 않음, offer 중 생긴 사실은 재개 후 R10 | 구 offer 정지와 같은 의미 | 결정 기록 |
| D7 | `bsquad.speed` 제거, 전진 속도는 StageSpec 소유 | 중복 정본 제거 | 결정 기록 |
| P2-1 | 움직이는 적의 사망 위치: R7 정리 뒤 죽은 개체가 L2 index에서 빠져 이후 barrier에서 위치를 조회할 수 없다 | E04는 BF 소유 정적 위치(드럼)만 payload 캡처. 최소 보완안 = S7 `kill` 이벤트에 `x,z` 추가(rules 7) | E05 담당 판단(분열·사망 행동) |
| P2-2 | 지연 후속(root 발동이 이전 barrier)의 손실 단위는 자기 정책으로 대체 | `activation` 정책 능력의 투사체형 cast 후속에서만 차이. 정밀화 시 BR이 live act → root 능력 표를 저장 | E05 (diagnostics `rootFallback`로 계측) |
| P2-3 | arena에 구간 장애물이 없으므로 "bossDown과 같은 tick의 deferred"는 E04 콘텐츠로 만들 수 없다 | 같은 offer 경로를 `segmentEnd` hook으로 검증(E04-O3) + bossDown → offer는 E04-O1 | E05 보스 사망 행동/소환에서 결합 시험 |
| P2-4 | rng stream `ai`·`field`는 예약(E04 미사용), `squad`만 특수병 사망 확률에 사용 | 결정론 영향 없음 | E05 |
| P2-5 | `l2view()`·`state()` 진단 접근 | 제품 노출 금지 범위는 E07 | E07 |
| P2-6 | 시설 접촉 흡수·내구 장부, 8종, `setMods/setFront/levelSpecial/reroll` | 명시 거절(`unsupported-e05`) | E05 |

설계 문서 수정은 없다(정본 우선, 위 공백은 사례·영향·최소 대안만 기록).

## 8. E05 인수

- 입력: 이 문서 §2 API, §7 P2, `tests/ar-cd-e04/content.mjs` fixture 패턴(product profile 조립).
- 확장점: BS 손실 파이프라인 기여점 1~4(현재 통과), 회복 풀·주기 회복, 특수병 Lv·영웅 다종, BE 정예·사망 행동(P2-1), 보스 패턴 AI(D4), BD 장부, mode hook(G 구현 금지), E05 명령 4종.
- 유지 불변식: 탄당 공격력 비감소·탄수 표, R ≤ 1.4, R9′/R9 각 1회 교체, barrier 순서, 손실 단위 키, deferred epoch, 명령 원자성, checkpoint 키·검증, 제품 미연결(E07 전까지).

## 9. 미검증·이관

- 모바일 성능·실제 화면: E07/E08. 85개 기능 이관·237 콘텐츠·5 모드 연결·B01~05 제거·아트·밸런싱: 범위 제외(E05~E08, CD-BAL).
- 구 엔진 전체 시험(`node --test squad/tests/*.mjs`)·브라우저·oracle: 변경 영향 없음(제품 미연결)으로 DEFERRED, AR-EQ/E08에서 실행.
