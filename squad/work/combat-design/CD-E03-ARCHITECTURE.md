# CD-E03-A — 신규 전투 시스템 아키텍처 상세 설계

2026-12-12 / 설계 총괄(E03-A) / **설계 제안 — 제품 코드·콘텐츠·수치·버전 변경 없음.** E04 구현 착수는 E03-B 매핑 및 E03-C 총괄 정합과 사용자 승인 이후다.

- 기준 main `e83be182cb79b2480b5c744bf5b17971da1c764a`(#301 머지). 인수팩 [#302](https://github.com/Ssuuks/Webpages/pull/302) head `e1808e37aee521498abcf3c546594cb3d9ccf6bb`의 `squad/work/combat-design/CD-E03-INPUT.md`(미머지, 이하 "인수팩"). 이 문서의 착수 시점에도 최신 main은 기준 SHA와 같았다.
- L2: #297 merge `274c30c770deaa1651fb12dda15a6ccd7c863df0`. rules/state 5, schema 4. 계약은 [CD-E01-L2-CONTRACT](CD-E01-L2-CONTRACT.md), 인계는 [CD-E01-HANDOFF](CD-E01-HANDOFF.md) §5~6을 따른다.
- 고정 oracle은 #280 `c8e037a9b3da520f09ee154a573154ffab7cd5df`이며 변경하지 않는다. #276 `852774c98665797137cc8087a9433403dfa4b3c1`은 분석 전용으로 동결한다.
- 상위 정본: [COMBAT-TRANSITION](COMBAT-TRANSITION.md) §2 및 §5.3 D01~08, [TOBE-COMBAT](TOBE-COMBAT.md), [AR-ARCHITECTURE](../base-remaster/br-c-functional-analysis/AR-ARCHITECTURE.md).
- 부속: [CD-E03-MAPPING-CONTRACT](CD-E03-MAPPING-CONTRACT.md)는 E03-B 기능 매핑 인수 계약이다.
- **v3(2026-12-12):** [#303 재검토 v2](https://github.com/Ssuuks/Webpages/pull/303#issuecomment-7646560838)(HOLD, P1 R1~R5)를 반영했다(§17.2).
- **v2(2026-12-12):** [#303 독립 설계 검토](https://github.com/Ssuuks/Webpages/pull/303#issuecomment-7646140545)(HOLD, P1 6건)와 그 안의 사용자 결정 D-E03-1~6을 반영했다. 사용자 결정은 §15가 정본이며 v1 권고보다 우선한다. 반영 추적은 §17에 있다.

## 0. 결론 — 핵심 질문에 대한 판정

**기존 게임 구조를 유지하면서 B01~05를 신규 L2 기반 전투 시스템으로 완전히 대체할 수 있는가? → 가능하다. 단, 아래 세 가지를 조건으로 한다.**

1. **L2 최소 보완이 필요하다** (§6.11).
   - 필수 4건: S1 피격 형상 갱신(계약은 §6.12 기하 결정에 연동), S2 `setAbilities`, S3 slot rider(탑재 효과), S7 이벤트 provenance와 port 요청량.
   - 조건부 3건: S4 slot 조회, S5 세션 예약 상한 인자, S8 `setDefense`(E03-B 근거가 있을 때 E03-C가 채택). S6 피해 수신 보정은 철회했다(D-E03-5).
   - 필수 보완이 없으면 다음을 표현할 수 없다: 병력에 따른 분대 크기, 무기·탄종·카드 교체, 무한모드 탄 효과 조합, 논리 공격 단위의 손실·사망 판정, source 제거 뒤 귀속, 본대의 상성 미적용. 대안인 source 재생성은 쿨다운·상태·귀속을 잃으므로 금지한다.
2. **판정 경계를 지킨다.**
   - L2가 모든 공격 판정의 단일 권위다. 여기에 속하는 것: HP 피해·회복과 port 요청량, 상태, 위치 변경, 처형, 투사체·영역.
   - 이동, 몸체 접촉 감지, 게이트 산술, 획득·보상, AI·예고, 병력·내구 장부와 그 경감·회피 정책은 도메인 owner가 맡는다.
   - 몸체 접촉은 도메인이 감지하고, 효과는 L2 수동 발동으로 적용한다(§6.10). 따라서 같은 일을 두 판정기가 하지 않는다.
   - 피격 형상과 예고 기하는 엔진의 세계좌표 계약 하나를 판정·화면·디버그가 공유한다(§6.12).
3. **기존 기능의 변경은 대장으로만 처리한다.**
   - 기존 기능의 변경은 승인된 TO-BE 구조(5×4·탄별 피해·본대 무유도·보스 budget 폐지·분대/특수병/영웅 HP 없음·시설 내구 장부)와 이 문서 §15 사용자 결정의 차이 대장으로만 처리한다.
   - 기존 수치는 provisional 데이터로 이식한다(§11). 최종 밸런스는 CD-BAL이다.

E03-B가 실제 85 기능, 추가 37 묶음, 콘텐츠 인벤토리를 매핑하면서 이 문서로 표현할 수 없는 항목을 찾으면 [매핑 계약 §6](CD-E03-MAPPING-CONTRACT.md#6-총괄-반환-기준)으로 반환한다. 총괄은 그 실제 누락을 근거로 이 설계를 보완한다.

## 1. 근거·범위·증거
- **읽은 범위:**
  - 인수팩 전문.
  - AGENTS, PLAN §0/0.2, COMBAT-TRANSITION 전문, L2 계약 전문, HANDOFF §5~6, AR-ARCHITECTURE 1–233, B 작업판 Shared inputs, P01·M02 인수 API 절.
  - 코드는 필요한 심벌만 확인했다: `battle/step.js`, `battle/state.js`, `battle/l2/engine.js`(생성·admission·changeHp·displace·autoAim·activate·react·API 741–832), `battle/l2/contracts.js`(버전·스키마), `core.js` 3576–3935(emit~step, lose/gain, legacySlots, contactSlotFacts, legacyStepPorts), `battle/kit-loadout.js`, `catalog/combat-data.js`, `facilities.js`, `battle/projectiles.js` dps/gunAims, `battle/opponents.js` hitFoe, `main.js` saveRunNow/resumeRun·frame loop, `persistence/envelope.js` validActive/verify, `render.js` 상태 필드 빈도, `.github/workflows/squad-ar-light.yml`.
  - v2 검토 대응으로 추가 확인: `engine.js` 173–330(emit·changeHp·applyEffect 상성), 340–470(addStatus·halt·statuses·activate), 670–832(runQueue·autoFire·contacts·retireLedgers·API), `geometry.js` 전문, `contracts.js` 필터·heal 검증(164–167), `tests/ar-cd-e01/unit.mjs` port 상성 기대값(391), legacy `battle/step.js` 전멸 조기 반환(05 뒤 `wiped`).
- **읽지 않은 범위:** 85 기능 ID 전수, 콘텐츠 원문, 서사, 아트, 과거 PR 전문. 이 영역은 E03-B 소관이다.
- **실행 증거** (정적 설계 외 유일한 실행 증거):
  - #297 마지막 수정 V5-01의 집중 재현: 기준 main `e83be18`, Node v22.23.5, linux x64.
  - `node --test --test-name-pattern="E02-V5-01" squad/tests/ar-cd-e01/unit.mjs` → pass 1/1. 이 테스트는 unit #52 `ok 52 - E02-V5-01 …`이다.
  - `node --test squad/tests/ar-cd-e01/unit.mjs` → 52/52 pass(1.81 s).
  - L2 전체 독립 재리뷰는 하지 않았다(지시).
- **이 문서가 하지 않는 것:** 제품 연결, 수치 확정, 85 ID 개별 판정, 실기 성능 측정. 이 설계의 정합은 정적 판단이며 런타임 PASS가 아니다.

## 2. 목표 구조

### 2.1 계층과 의존
```
A01(현행 main.js) ─ G01/G02/G03(현행 core.js 모드 생성·카드·전선) ─┐
                                                                 ▼
                         Battle Runtime  battle/runtime.js (+state.js, content.js)
           ┌───────────┬───────────┬──────────┬───────────┬──────────────┐
         squad.js    field.js    foes.js    forces.js   facilities.js     projection.js(읽기 전용)
           └───────────┴───────────┴────┬─────┴───────────┘
                                    battle/l2 (L2)  ── K01 kernel, C01 catalog
```
- **의존 방향:** A01 → G → Runtime → 도메인 모듈 → L2 → K01/C01.
  - 도메인 모듈끼리는 서로 import하지 않는다. Runtime이 명시 순서로 호출하고 읽기 전용 facts를 넘긴다.
  - L2는 도메인을 모른다. 도메인은 L2를 Runtime이 주입한 handle로만 호출한다.
  - B는 G·M·영구 상태·DOM을 import하지 않는다.
- **없는 것:** ECS 프레임워크, 비동기 이벤트 버스, 범용 effect DSL, eval, 콘텐츠 ID 분기, 모드별 별도 전투 엔진, 영구 legacy fallback.
- **경로:** 단일 `squad/assets/battle/`, ESM·무빌드. 데이터는 `squad/assets/catalog/`에 둔다.

### 2.2 모듈 책임표
아래 열의 약어: "소유 상태" = 단일 정본, cmd = 외부 명령, qry = 조회, evt = 산출 이벤트/사실.

| 코드 | 파일 | 책임 | 소유 상태 | cmd / qry / evt | 금지 |
|---|---|---|---|---|---|
| BR | `runtime.js` + `state.js` | 세션 생성·복구, 고정 tick 순서(§5), 입력, L2 handle, 이벤트 drain·분배, follow-up, 종료·결과, checkpoint, RNG stream, 도메인 ID, source registry·tombstone(§6.7), 통계 | clock·phase·endT·cause, `rng.{ai,field,squad}`, `nextId`, `deferred[]`, `registry`·`tombstones`, `mods`, `stats`, mode slice 보관 | cmd `step(input)`, `command(modeCmd)`; qry `view()`·`facts()`·`result()`·`checkpoint()`; evt 도메인 사실·cue | 판정 계산 복제, 모드 보상 계산, DOM/시계 |
| BC | `content.js` | BattleContent 조립: L2 catalog + battle 도메인 catalog 컴파일, 교차 참조, 변형 능력 생성, identity, admission 예산 | 없음(불변 산출물) | qry content lookup | 플레이 상태 |
| BS | `squad.js` | 분대 이동 상태, 반경 R 산출, 병력 N, 손실·획득·회복 파이프라인, 회복 풀, 특수병 명단·생존·호위, 전멸·부활 | `squad.{x,vx,z,vz,boost,n,peak,lossFrac,pool,healAcc,recent,hurtT,lastGain}`, `squad.sp[]`, `squad.ledger` | cmd `applyLoss/Gain/Heal(record)`; qry N·R·위치; evt loss/gain/heal/wipe/revive/spJoin/spLost | HP 보유, 피해 판정 |
| BF | `field.js` | 차선·분리대·발판·바람·안개·특별구간, 게이트 산술·선택, 상자·보급, 장애물·위험물 수명과 움직임, 몸체 접촉 감지, 환경 사망 행동 | `field.{rows,lanes,divs,pads,winds,zones,props,saws,marks,pools,rocks,mines,...}`(도메인 정의·위치·숫자·내구 port) | cmd `pullGate` 등 typed field action; evt gate/crate/zone/contact | 공격 피해 계산 |
| BE | `foes.js` | 적 스폰·대기·활성화 window, 이동 의도, 정예 비피해 행동, 보스 진입·phase·패턴 스케줄·예고, 사망 행동 | `foes.{dormant[],active[] AI 상태}`, `boss.{phase,pat,telegraphs,timers}` | cmd spawn/enterArena; evt warn/pattern/phase/bossDown | HP 쓰기, 위치 사본, 보스 추가 피해 budget |
| BA | `forces.js` | 공격 주체 registry(본대 총·영웅·특수병·지원. 시설 source는 BD), 능력 profile·rider 해석, 유효 전력 재주입, 표적 정책, 수동 스킬·charge·지속 | `forces.hero.{charge,act,cd,uses}`, `forces.sources[]`(역할·def·L2 link·profile key) | cmd `skill`, `setLoadoutChange`; qry 쿨다운 표시 | 병력 N 쓰기, L2 상태 사본 |
| BD | `facilities.js`(battle/) | 방어시설 판내: 배치→L2 몸체, 내구 장부, 흡수·돌파, 회복 장부(종탑·의무실), 보급 | `raidFac.{list[{id,level,state,dur,cd,contribution}],ledger}` | evt fac_* | 영구 수리·구매(M03) |
| BP | `projection.js` | 읽기 전용 화면 모델(현행 render가 읽는 `s.*` 형태) 및 legacy `t` cue 변환 | 없음(매 프레임 파생) | qry `view()`/`cues()` | 판정 상태 쓰기, RNG |
| L2 | `l2/*` | 공격·전달·적중·효과·상태·HP·투사체·원장 | L2 snapshot 전체 | §6 | 도메인 지식 |

- **재사용 유지:** `battle/geometry.js`(ROAD/EDGE/MAX_N, `radiusWithCap`, `fairWarn`/`slamFairWarn`)는 순수 공용 함수로 남긴다.
- **흡수:** `motion.js`와 `terrain.js`는 BS/BF로, `gate.js`의 `applyGateOperation`은 BF로 흡수한다.
- **E07 삭제 대상:** `step.js`, `slots.js`, `turn-context.js`, `projectiles.js`, `kits.js`, `opponents.js`, `hazards.js`, 기존 `state.js`(재작성), `kit-loadout.js`(BA admission으로 흡수). 상세는 §12.

## 3. 전투 상태 소유권 (단일 정본)
**규칙**
- 판정 상태는 한 owner만 쓴다.
- 다른 모듈은 Runtime이 넘기는 읽기 전용 facts나 L2 query로만 읽는다.
- 표현·통계용 파생 값은 저장하지 않거나, 저장하더라도 판정에 쓰지 않는다.

| 상태 | 정본 | 쓰는 경로 | checkpoint | 파생·조회(판정 아님) |
|---|---|---|---|---|
| 시간 tick·t·phase(`run/arena/offer/won/lost`)·endT·cause | BR | R0/R1/R10만 | `clock` | view |
| L2 tick·t | L2 | `l2.step()`만(라이브 tick당 정확히 1회) | l2 snapshot | Runtime이 step 전후 +1 검증(사본 저장 없음) |
| 병력 N·peak·lossFrac·pool·healAcc·recent·hurtT·lastGain | BS | 손실·획득·회복 파이프라인만 | `squad` | N → BA가 D(N) 계산 |
| 본대 피해 경감·회피 정책(기여점 값은 활성 modifier에서 파생) | BS | §7.1 파이프라인 | 파생(저장 안 함) | L2에는 장갑·방탄 스탯이 없음 |
| 분대 위치 x·z·vx·vz·boost | BS | R2 이동 단계 | `squad` | L2 분대 몸체는 단방향 반영(`move`), R은 매 tick 파생(저장 안 함) |
| 병력 손실·회복 장부(원인별 lost/gained/healed, 회복 풀) | BS | 파이프라인 | `squad.ledger` | result·P02 |
| 특수병 명단(병과·레벨·합류 순서)·생존 | BS | addSpecial·사망 판정(§7.2) | `squad.sp` | BA가 source 파생 |
| 영웅 charge·act·cd·사용 횟수 | BA | 스킬·charge 규칙 | `forces.hero` | 버튼 표시 |
| 개체 HP(적·보스·hp 장애물/상자) | **L2** | L2 효과만 | l2 | damage/kill 이벤트 → AI·통계 |
| port 내구(게이트 숫자 카운터, 시설 내구, 기타 port 몸체) | 해당 몸체 owner(BF/BD) | port 이벤트 소비. 상성 적용 여부는 spawn 시 `portAffinity`(S7)로 고정 | owner 상태 | — |
| 투사체·예약 연발·지속 영역·act | **L2** | L2 | l2 | view의 논리탄→그래픽 확장 |
| 기본 공격력·공격속도·이동속도(base) | **L2**(`e.base`) | BA/BE가 R9에서 `setBase`(값이 다를 때만) | l2 | BA/BE는 facts에서 매번 재계산하고 저장하지 않음 |
| 상태 효과(DoT·stat·restrict) 및 만료 | **L2** | L2 | l2 | entity query(이동 가능·이동속도) |
| 능력 slot·rider·쿨다운(next) | **L2** | BA가 S2 `setAbilities` | l2 | S4(조건부) 조회 |
| 게이트·장애물 정의·숫자·위치(비공격) | BF | R3 | `field` | — |
| 활성 적·보스 위치 | **L2** | BE `move`, L2 `displace` | l2 | BE는 query로 읽고 사본을 두지 않음 |
| 대기 적(활성화 전) 정의·위치 | BE | spawn window | `foes.dormant` | 활성화 시 권위가 L2로 이관되고 대기 기록은 삭제 |
| 적·보스 AI·패턴·예고·phase·타이머 | BE | R4 | `foes`/`boss` | 예고 범위 view |
| 시설 배치·상태·쿨다운·기여 | BD | R5·소비 | `raidFac` | result |
| 시설 회복 장부(lost/eligible/returned/medReturned) | BD | BS 손실 기록을 입력으로 받는 BD 규칙 | `raidFac.ledger` | — |
| 전투 통계·기여·결과 | BR `stats` | 이벤트 분배기만 | `stats` | L2 원장은 진단 전용(§6.8) |
| RNG | L2 `rs`(L2 내부) / BR `rng.ai·field·squad` | 해당 단계 | 각 snapshot | 보상 RNG는 G02/M01 stream(전투 밖) |
| ID | 도메인 `nextId`(BR), L2 `nextId`(L2), 연결은 도메인 기록의 `l2` 필드 | 생성 시 | 각각 | 역맵은 restore 때 재구성(파생) |
| source 귀속 registry·tombstone(역할 label·def·도메인 종류) | BR | 생성·제거·처치 시 기록, L2 `retire`에서 해제(§6.7) | `registry`·`tombstones` | 이벤트 → 역할 귀속 |
| 구간 epoch·미처리 사실(`pendingFacts`) | BR | `beginSegment`/`enterArena`가 epoch 증가, R10·`command()` 적용 중 생긴 사실은 다음 R10으로 | `clock.epoch`, `pendingFacts` | deferred 항목은 생성 epoch를 가진다 |
| 이벤트 소비 | BR | 모든 소비 barrier와 `command()`가 반환 전에 drain을 끝낸다. tick 경계에서 L2 버퍼는 비어 있다. 초과 follow-up은 `deferred[]` | `deferred` | — |
| 활성 modifier(모드·유물·변이·연구·키트 패시브) | BR(`mods`), 쓰기는 mode/BA 명령 | `command` | `mods` | 단계 파이프라인 컴파일(파생) |
| 모드 slice(무한 구간·카드 offer·방어 전선·학습 facts) | G owner(Runtime이 보관) | `command`·mode hook | `mode` | — |

**금지 사항**
- 도메인이 HP를 쓰는 것. HP setter는 없다.
- L2가 병력 N이나 시설 내구를 아는 것. port는 요청량만 전달한다.
- 같은 개체의 위치를 두 곳에서 쓰는 것.
- 전역 mutable(RCAP/LEARN_ON/TEACH류). 해당 값은 config/state로 옮긴다.

## 4. Battle Runtime 공개 계약

### 4.1 생성·복구·API
```js
createBattle({ config, content })          // → BattleSession
restoreBattle({ checkpoint, content })     // 버전·identity·참조·유한성 불일치는 거절(자동 초기화 없음)
session.step(input)                        // input {dir, tx, skill:boolean} — 기존 입력 형태 유지
session.command(cmd)                       // typed mode/loadout 명령(§4.3). 거절 시 상태 불변, {ok:false,reason}
session.view()      // 읽기 전용 projection(BP). session.cues() — tick의 표현 cue(legacy `t` 형태 포함)
session.facts()     // 모드·UI용 읽기 전용 사실(N, phase, segment, boss, offer, hero 버튼 …)
session.result()    // 종료 후 불변 BattleResult, 종료 전 null
session.checkpoint()// tick 경계에서만 호출 가능(§4.4). 미소비 L2 이벤트가 있으면 오류
```
- **`config` (BattleConfig, 불변·검증 후 동결):**
  - `runId`, `seed`(uint32), `mode`(`campaign|endless|raid`와 학습/순찰 facts).
  - `stage`(G가 만든 StageSpec: rows/gates·foes·props·saws·marks·zones·lanes·divs·pads·winds·speed·arenaZ·bossHp·bossRef·refFire·params).
  - `loadout`(M02 `projectLoadout` → BA admission. 현 `battleLoadout`의 hero·supports·start·fire·ammo·gun·res·fin을 계승하고 raid 입력을 추가).
  - `mods0`(초기 modifier), `cap`(구 RCAP), `policies`(advance·resume·특수병 사망 정책 ref).
- **BattleContent identity:** 체크포인트·재개 판정에 쓴다(§8.1).
- **세션 독립:** 세션 간 공유 mutable은 없다. 파생 캐시(plan, compiled pipeline)는 불변 content를 키로 하는 순수 캐시만 허용한다.

### 4.2 생명주기
1. **생성** — 입력 검증 → seed에서 stream 파생: `l2 = keyedRng(seed,'battle:l2')`, `ai|field|squad` 동일 방식 → L2 세션 생성.
2. **초기 몸체 생성** — 분대·영웅·특수병·지원·시설 몸체를 spawn하고, window 안의 적·장애물을 spawn → phase `run`.
3. **진행** — `step`을 반복한다.
4. **offer(G02 카드)** — phase `offer`에서 `step`은 tick을 올리지 않는다(구 offerFrozen 의미). `command({kind:'choose'})`가 적용되면 `run`으로 돌아간다.
5. **일시정지** — 앱이 `step`을 호출하지 않을 뿐이며 Runtime 상태가 없다. 모드별 이어하기 정책(방어전 이어하기 없음)은 G/A가 판단한다.
6. **종료** — `won`/`lost`가 되면 L2를 더 step하지도, L2 명령을 호출하지도 않는다(L2 동결, query만 허용). tick·t·endT는 표현 시간으로만 증가한다(구 동작). 진행 중 탄·고정 영역은 해소하지 않고 view에서 숨긴다(구 `clearBullets` 의미). 종료 뒤 처치·기여는 생기지 않는다.
7. **결과** — `result()`는 다음을 담는다: `{runId, mode, outcome, cause, troops{start,end,peak,lost,gained,healed,byCause}, kills{byDef}, coins, contributions{byRole}, specials, facilities, modeLedger, stats, diagnostics{droppedDeferred}}`. 모드 결과·정산은 G/M01이 이 값을 기반으로 계산한다.

### 4.3 외부 명령(typed, 닫힌 집합)
| 명령 | 발행자 | 허용 phase | 효과 |
|---|---|---|---|
| `choose{offerId, pick}` / `reroll` | G02 | offer | 카드 효과를 아래 명령들의 조합으로 적용 |
| `grantTroops{n, why}` | G02/G03 | run·arena·offer | BS 획득 파이프라인 |
| `setWeapon{tier?, gun?, ammo?}` | G02 | run·arena·offer | BA profile 재계산 → S2 |
| `addSpecial{kind}` / `levelSpecial{kind}` | G02 | run·arena·offer | BS 명단 → BA source |
| `setMods{add?, remove?, levels?}` | G02/G03/BA | run·arena·offer | 활성 modifier 갱신 → 파이프라인 재컴파일 |
| `beginSegment{stage}` / `enterArena{boss}` | G02/G01 | run·offer | BF/BE 재구성, 대기 적 window |
| `setFront{…}` | G03 | run | 방어 전선 advance 정책 입력 |
| `abort` | A01 | won·lost 외 전부 | outcome `aborted`(모드별 정산은 M01) |

- 종료 phase(`won`/`lost`/`aborted`)에서는 모든 명령을 거절한다. `result()`는 불변이다.
- **명령 원자성 — 트랜잭션 계약:** `command()`(R10 hook 명령 묶음 적용도 같음)는 다음 순서로 실행한다.
  1. 사전 검사 — phase·형식·content 참조를 순수 검사한다. 실패하면 즉시 거절.
  2. 저장점 — checkpoint와 같은 내용(도메인 JSON + `l2.snapshot()`)을 메모리에 잡는다. tick 경계에서만 실행되므로 미소비 이벤트가 없다(§4.4).
  3. 순차 적용 — 복합 명령을 하위 명령으로 펼쳐 선언 순서대로 적용한다. 각 하위 명령은 **앞선 하위 명령이 반영된 현재 상태**(N·명단·slot·admission 예산·phase)로 검증된다. 그래서 각각은 유효하지만 조합으로 상한을 넘는 경우도 해당 하위 명령에서 거절된다.
  4. 확정 또는 복귀 — 전부 성공하면 적용 중 나온 L2 이벤트를 drain·분배하고 반환한다. 하나라도 거절이면 저장점으로 도메인 상태를 되돌리고 L2 세션을 `restoreL2Session`으로 복구한다. 적용 중 이벤트는 버린다. 결과는 `{ok:false, reason, index}`이며 상태·RNG·L2·digest가 호출 전과 같다.
  - 분배로 생긴 follow-up은 `deferred[]`에 넣는다(현재 epoch). 적용 중 생긴 사실은 `pendingFacts`로 넘겨 다음 R10에서 소비한다(§4.4).
  - 명령은 드물고(카드·구간 전환) tick 사이에서만 실행되므로 저장점 비용은 허용한다. E04에서 측정한다.
- **모드 hook**(동기·닫힌 사실 종류): `arenaEnter`, `segmentEnd`, `bossDown`, `offerOpen`, `wipe`.
  - 사실은 tick 중 발생 지점(R2·R3 진입, C2·R8 처치, 소비 barrier 전멸)에서 BR이 순서대로 모으기만 한다. **G policy port `onFact(fact, facts) → modeCmd[]` 호출은 R10에서만 한다**(§5 R10). follow-up 라운드에서는 hook을 부르지 않는다.
  - hook이 돌려준 명령 묶음은 위 명령 원자성 규칙으로 R10에서 한꺼번에 검증·적용한다.
  - 이 hook은 범용 pub/sub이 아니다.

### 4.4 종료·offer·checkpoint 경계
| 상황 | `deferred[]` | 미처리 사실 | L2 | checkpoint |
|---|---|---|---|---|
| R10에서 offer 진입 | 보존. offer 중 실행하지 않음. `choose`로 `run`에 돌아간 뒤 첫 라이브 tick R6a 맨 앞에서 실행. 단 `choose`가 구간을 바꾸면(epoch 증가) 이전 epoch 항목은 폐기·기록 | 이번 R10 사실은 소비. 적용 중 새로 생긴 사실은 `pendingFacts` | step 없음. 명령은 `command()` 경로로만 | 허용 |
| R10에서 `won`/`lost` | 폐기하고 `result.diagnostics.droppedDeferred`에 수를 기록 | `wipe`·`bossDown`은 결과 기록용으로만 G에 전달(상태 변경 명령 반환 금지) | 동결 | 허용(모드가 이어하기를 막을 수 있음) |
| `abort` | 폐기·기록 | 폐기 | 동결 | 허용 |
| `beginSegment`/`enterArena`(epoch 증가) | 이전 epoch 항목 폐기·기록(이전 구간의 공격·스폰이 새 구간에서 실행되지 않음). 이전 구간 몸체는 BF/BE가 같은 트랜잭션에서 `remove` | 유지 | 이벤트는 트랜잭션 안에서 drain | 허용 |
| tick 경계(run·arena) | 보존 | `pendingFacts`만(다음 R10에서 먼저 소비) | 버퍼 비어 있음 | 허용 |

- **checkpoint 허용 조건:** (a) `step()`·`command()` 실행 중이 아니다(재진입 금지 가드), (b) BR 분배 대기열이 비어 있다, (c) `l2.drainEvents()`가 빈 배열을 돌려준다. (c)가 비어 있지 않으면 소비 누락 결함이므로 이벤트를 버리지 않고 세션을 오류 상태로 막는다. L2 snapshot은 미소비 이벤트를 스스로 검사하지 않으므로 이 검사는 BR 책임이다.
- checkpoint에는 `deferred`(epoch·사건 payload 포함), `pendingFacts`, `registry`·`tombstones`, mode slice가 들어간다.
- deferred 항목은 L2 id 참조가 아니라 자기완결 payload다(§6.13). 그래서 그 사이 `retire`로 tombstone이 지워져도 귀속을 잃지 않는다.

## 5. 고정 tick 실행 순서
```
R0  begin   cues 비움. phase가 won|lost|aborted면 endT/tick/t += 표현용, return.
            phase가 offer면 return(tick 증가 없음).
R1  clock   tick++, t+=DT (런타임 시계). P02 표본 기록(비판정).
R2  squad   입력 → BS 이동(가속·방향·EDGE·차선 제약·발판/부스트·바람), 전진
            (run 속도 | G03 전선 | 보스 arena 정지). R=radiusWithCap(N,cap)를 tick당 1회 산출해 이후 단계가 공유.
            L2 반영: move(분대·동반 source들, x, z), R이 바뀌면 S1 형상 갱신(분대, §6.12).
R3  field   BF 비공격: 게이트 산술·선택(BS gain/lose 'gate'), 상자·보급·특수병 획득, 특별구간·분기·사다리·안개,
            장애물 이동(톱날·바위 등) → move/place, spawn window(진입 spawn·통과 remove).
            게이트 산술로 N=0이 확정되면 R4 이후를 건너뛰고 R10으로 간다.
R4  foes    BE: 활성 적 → L2 entity(위치·moveSpeed·canMove·hp) 읽기 → 이동 의도 → move.
            예고 시작·만료(해소는 R8). 대기→활성 spawn.
            BF·BE 몸체 접촉 감지(구 기하·grace·소모 규칙) → 접촉 발동 큐(§6.10).
R5  forces  BA: 영웅 charge 누적, 입력 skill → 수동 스킬 큐(charge·cd는 도메인 판정, 소비는 R6b 발동 성공 시), 도메인 표적형 source의 표적 선택 → 큐.
            BD: 시설 비공격(종탑·의무실 회복, 보급 스케줄), 시설 표적·발동 큐.
R6a threat  deferred[](현재 epoch, 사건 발동 §6.13) → 접촉 발동(§6.10). 위협 쪽 발동만 실행한다.
C1  barrier drain → 분배(§6.5, 손실 단위 처리 §7.1) → 전멸·특수병 사망·호위 판정 → 사망 source remove.
            전멸이면 R6b·R7·C2·R8·R9를 건너뛰고 R10으로 간다.
            아니면 R9′ 유효 전력 재주입(살아남은 N·명단 기준).
R6b allied  아군 수동 발동: 시설 → 스킬 → 표적형(source id 순). R5에서 만든 큐를 C1 결과로 다시 거른다
            (제거된 source·자원 부족·사거리 밖은 발동하지 않고 자원도 소비하지 않음).
            수동 발동은 L2 시각 (k-1)·DT에 즉시 실행된다.
C1b barrier drain → 분배 → 판정(C1과 같음, 아군 발동의 반응·폭발이 분대를 해친 경우). 전멸이면 R10으로 간다.
R7  l2      l2.step() — L2 §4.2 순서(상태 → 예약 → 자동 발동 → 투사체 → 반응 → 정리 → halt → 은퇴).
C2  barrier drain → 분배 → 판정(C1과 같음). 전멸이면 R10으로 간다.
R8  pattern BE: 이번 tick 해소 시각이 된 보스·정예 패턴 중 시전자가 살아 있는 것만(L2 query) 고정 지점에 수동 발동
            (L2 시각 k·DT; 구 07 bossUpdate가 사격 뒤에 실행되던 순서 보존) → barrier C3.
            이어서 follow-up 라운드(사망 행동 사건 발동 §6.13·제거·스폰) ≤ FOLLOW_MAX(=4, provisional):
            [명령 실행 → barrier] 반복, 남은 명령은 deferred[] — 다음 라이브 tick R6a 맨 앞에서 실행.
            어느 barrier에서든 전멸이면 남은 패턴·라운드를 실행하지 않고 R10으로 간다.
R9  power   BA/BE: N·tier·mods·시설 보급 → 목표 base 계산 → 다른 값만 setBase.
            profile 변경 → S2. BD 보급 버프는 L2 status(§7.5).
R10 end     1) 전멸 → lost(같은 tick 보스 처치보다 우선). deferred 폐기·기록, L2 동결.
            2) config 모드 정책의 종료 조건(캠페인 보스 처치·도착 등) → won. deferred 폐기·기록, L2 동결.
            3) 그 밖: `pendingFacts`를 먼저, 이어서 이번 tick 사실을 고정 순서(arenaEnter → segmentEnd → bossDown → offerOpen)로 G onFact에 전달하고,
               반환 명령 묶음을 원자적으로 검증·적용(§4.3). 적용으로 생긴 L2 이벤트는 여기서 drain·분배하고,
               그 분배가 만든 follow-up은 deferred[]로 보낸다(R10에서 라운드를 더 돌리지 않음).
               이 적용 barrier에서 전멸이 나오면 1)로 처리한다. 적용 중 새로 생긴 사실은 `pendingFacts`로 넘긴다(같은 R10에서 재처리하지 않음).
               offer가 열리면 phase=offer(deferred 보존, §4.4).
```
**소비 barrier 규칙**
- barrier는 C1, C1b, C2, C3(패턴), 각 follow-up 라운드, R10 적용이다. 한 barrier는 그 시점까지 쌓인 L2 이벤트를 발생 순서대로 정확히 한 번 분배한다.
- 손실은 barrier마다 바로 처리한다. 뒤 barrier와 합치거나 tick 끝으로 미루지 않는다. 그래서 C1 손실은 R7 발사 전에 N에 반영된다.
- 손실 단위(§7.1)는 한 barrier 안에서만 묶인다. barrier를 넘어 묶지 않는다.
- barrier 안의 순서: 손실 단위(첫 이벤트 순) → 전멸 판정 → 특수병 사망·호위 → port 회복(전멸이 아니면) → `damage`·`heal`·`kill` 등 나머지 분배. 사망 행동·스폰 같은 후속은 다음 follow-up 라운드 명령이 된다.
- barrier는 **drain 완료**로 끝난다. 분배 중 도메인이 낸 L2 명령(`remove` 등)의 이벤트는 같은 barrier에서 다시 drain한다. 이 명령은 `remove`만 내고 발동을 만들지 않으므로 반복은 1회로 끝난다. 다음 barrier나 tick 경계로 이벤트가 넘어가지 않는다.

**같은 tick 규칙**
- L2 step은 라이브 tick당 정확히 1회다. 수동 발동은 시간을 진행하지 않는다.
- R7 직후 `l2.tick === 직전+1`을 검증한다(이중 진행 방지). offer와 종료 phase, 그리고 R3·C1·C1b에서 전멸한 tick에는 L2를 step하지 않는다. 이후 L2는 동결되므로 L2 tick이 BR tick보다 1 작게 끝날 수 있다. 불변식은 "L2 tick = 라이브로 R7을 실행한 tick 수"다.
- 위협 손실(R6a 접촉·사건 → C1)은 같은 tick 아군 수동 발동(R6b)과 본대 발사(R7)보다 먼저 N에 반영된다. R3 게이트 전멸이나 C1 전멸이면 그 tick의 시설·영웅·특수병·본대 발동은 하나도 없다. 이는 구 `step.js`가 05 위협 뒤 `wiped`면 06 시설·영웅과 07 사격을 건너뛰던 동작과 같다.
- **알려진 순서 차이(차이 대장 후보, E03-B 확인):** 구 05의 적 투사체(`spits`)·장판(`pools`) 피해는 07 사격보다 먼저였다. 신규에서는 이것이 L2 투사체·영역이라 R7 안에서 처리되고, L2 step 순서상 자동 발동이 투사체 이동보다 먼저다. 그래서 적 투사체로 전멸하는 tick에도 그 tick의 아군 자동 발사는 이미 일어난다. 결과는 종료 동결로 반영되지 않지만(§4.2-6) 기록은 다를 수 있다.
- 보스 패턴 해소(R8)는 사격 뒤에 실행된다. 구 05 위협 → 06 시설·영웅 → 07 사격 → 보스 순서를 보존한다.
- R7 안에서 발생한 피해는 다음 tick 전력에 반영된다. 발동 시 snapshot은 L2 계약이다.
- 분배기는 소비 후 버퍼를 보관하지 않는다. checkpoint는 R10 이후 tick 경계에서만 허용한다(§4.4).

**RNG 소비 순서**
- `ai`: R4에서 적 id 순.
- `field`: R3 행 순.
- `squad`: barrier 순 → barrier 안 손실 단위 순(§7.1 회피·막기·키트 확률, §7.2 사망 판정). 단위마다 고정 순서로 뽑는다.
- L2 `rs`: L2 내부 관문.
- 단계 순서가 고정이므로 결정론적이다. stream을 분리했으므로 한 영역을 바꿔도 다른 영역의 난수열이 밀리지 않는다.

**반올림:** 병력 정수화는 BS 파이프라인 단계별 `floor + lossFrac`이다(§7.1). 다른 곳에서 병력을 반올림하지 않는다.

## 6. L2 연동 계약

### 6.1 몸체 registry
- 도메인 기록(분대·영웅·특수병·지원·적·보스·장애물·게이트·상자·시설)은 L2에 존재하는 동안 `l2` 필드로 L2 id를 가진다. 역맵은 파생이다.
- **label** = 역할 꼬리표다(`squad`, `hero:<kit>`, `special:<kind>`, `support:<id>`, `foe:<kind>[:<elite>]`, `boss:<id>`, `hazard:<kind>`, `gate`, `crate`, `facility:<id>`). 64자 이하, 카디널리티 64 이하를 목표로 한다. 실행 분기에 쓰지 않는다.
- **spawn window** — 목적: 대기 중인 적·장애물은 L2에 없다.
  - 활성화 범위는 `[squad.z − back, squad.z + ahead]`다. `ahead ≥ 아군 최대 사거리 + 최대 탄 이동 + 여유`이며 BC가 content에서 산출한다. 따라서 대기 때문에 맞을 수 있던 대상이 빠지지 않는다.
  - 대기 중에도 움직이거나 행동하던 구 적은 window를 넓히거나 BE가 대기 이동만 모사한다(그동안 L2 상호작용 없음). E03-B가 확인한다.
- **제거와 처치는 다르다.**
  - 처치는 L2 `kill`만 만든다. HP 0과 처치 귀속은 1회다.
  - 도메인 제거는 `remove`다. 처치 귀속 없이 쓰는 경우: 물어서 소모된 적, 통과한 장애물, 사망한 특수병·호위 이탈의 source, 구간 종료 정리.
  - 처치든 제거든 도메인 기록을 지울 때 BR은 그 L2 id의 역할 정보를 tombstone으로 옮긴다(§6.7).

### 6.2 위치 권위와 이동
| 몸체 | 위치 정본 | L2 반영 |
|---|---|---|
| 분대·동반 source(영웅·특수병·지원) | BS | R2 `move` 단방향. `displaceable:false`. 보스 넉백 같은 분대 밀림은 BE가 BS 이동 명령으로 처리 |
| 활성 적·보스 | L2 | BE가 `entity()`의 x·z·moveSpeed·canMove를 읽고 다음 위치를 `move`. L2 `displace`(넉백)는 L2가 직접 쓰고, BE는 다음 tick 읽기로 반영. 도메인 사본 없음 |
| 정적 몸체(시설·게이트·상자·벽) | owner | 생성 시 `place`, 이동 없음 |
| 움직이는 장애물(톱날·바위·수레) | BF | 매 tick `move`. 순간이동은 `place` |

- **상태와 이동의 연계:** 둔화·빙결·기절은 L2 status다. BE는 `moveSpeed`(restrict.move이면 0)와 `canAttack`를 읽어 AI에 적용한다.
- 구 `slowT`·`facilityMoveRate` 같은 도메인 둔화 필드는 L2 status로 대체한다(차이 대장 대상).
- 연속 이동은 `move`, 스폰·순간이동·텔레포트형 패턴은 `place`다. `move`는 탄 sweep의 상대 경로를 결정하므로 한 tick에 한 번, R2/R3/R4에서만 호출한다.

### 6.3 공격 주체와 유효 전력
- 본대는 `vitals:'port'` 몸체 1개이며, `r=R`(형상은 §6.12), `attack=D(N)`, `guidance:'none'`이다.
  - **본대에는 적 방어 상성(5×4)을 적용하지 않는다**(D-E03-4). 분대 port 몸체는 S7 `portAffinity:'none'`으로 spawn한다. L2는 이 몸체에 대한 피해에서 상성 곱셈을 하지 않으므로 상태 선택·snapshot·이벤트·원장이 모두 같은 유효값(상성 전 값)을 쓴다. `defense`는 필수 필드라 `human`으로 두지만 피해 산술에 쓰이지 않는다. 본대의 피해 감소는 BS의 경감·회피 정책(§7.1)뿐이다. 동반 source(특수병·지원·영웅)도 `none`이다.
  - D(N)은 기존 산식(`6·N^0.8·WEAPON[tier]·(1+0.05·fireLv)`)을 provisional로 쓰고 HZ로 환산한다(TOBE §4.2).
  - 공격속도 보정(속사·보급·카드)은 `attackSpeed`로 둔다. 둘을 DPS 하나로 합치지 않는다.
- **조준·유도(D-E03-1):**
  - 본대 일반 총기(SMG·라이플·샷건): 전방 고정(`forward`), 무유도.
  - 본대 저격총: B등급 도메인 표적(§6.9). 발사 시점에 제한 각도·사거리 안에서 표적을 고르고(구 `gunAims` 의미, 표적 정책 데이터) `target` 모드로 그 지점을 향해 **고속 직진 projectile**을 쏜다. 발사 뒤 유도는 없다(`guidance:'none'`). 제품 표현은 instant보다 고속 projectile을 우선한다. 탄속·각도·사거리는 provisional.
  - 특수병·영웅 전용 중화기: 제한 유도 허용(`guidance:'limited'`).
  - 특수병·영웅 전용 저격총: 고속 직진이 기본 후보다. 완전 유도 적용은 별도 콘텐츠 결정으로 남긴다.
  - L2 `homing` 구현은 그대로 보존한다. source별 허용 수준은 제품 admission(spawn `guidance`)으로 검증한다.
- 특수병·지원·영웅은 별도 source 몸체다. `hittable:false`, `vitals:'port'`이며 분대와 같은 위치로 이동한다.
  - 구 D 의존(D01 A안)은 BA가 `attack = f(D(N), lv)`로 재주입하는 방식으로 보존한다.
- 적·보스·시설·위험물도 같은 source 규칙을 따른다.
  - 적의 공격력은 def와 모드 스케일로 산출한다.
  - 접촉 비용처럼 대상 HP에 의존하던 값은 BE가 damage 이벤트를 소비한 뒤 `setBase(attack)`로 갱신한다.
- 발동 시점 snapshot과 비행 중 불변은 L2 계약이다. 구 산성 동적 D 같은 예외는 차이 대장으로 처리한다(D01).

### 6.4 능력 등록·교체 — 능력 조합 구조
source 하나의 능력 = **profile 변형 능력**(delivery·shape·관통·연쇄·발사 수가 달라지는 축) + **rider**(적중 시 추가 효과: 상태·DoT·추가 피해·후속) + **source 능력치**(`setBase`).
- **profile 축** (BC 생성):
  - 무기 × 진화 단계 × 탄종(delivery 영향분)을 축 표에서 결정론적으로 생성한 `l2ability` 정의다. 사람이 손으로 조합하지 않는다.
  - 축 값은 BA가 facts(tier·gun·ammo·카드 단계·진화)로 고르는 데이터 조회 결과다. 콘텐츠 ID 비교를 쓰지 않는다.
- **rider:** 무한모드 탄 효과·유물·변이·시너지·지원의 적중 효과 부가는 레벨별 `l2effect` 참조를 slot에 탑재한다(S3). 합 조합이므로 정의 수가 곱으로 늘지 않는다.
- **교체** (S2 `setAbilities`):
  - 유지되는 능력은 쿨다운(`next`)·`fired`를 보존한다.
  - `from` 지정 시 이전 능력의 `next`를 상속한다. 무기 교체로 쿨다운을 우회하지 못하게 하기 위해서다.
  - 제거된 능력의 source 종속 예약(연발·source anchor 펄스)은 즉시 halt하고 예약량을 반환한다. 이미 발사된 탄과 고정 영역은 유지한다.
  - source 재생성(remove + spawn)으로 교체하는 것은 금지한다.
- **형상:** 분대 R은 병력에 따라 변한다. 보스는 phase 크기 변화가 있으면 S1 형상 갱신을 쓴다. 형상을 바꾸려고 재생성하지 않는다. 형상 계약 자체는 §6.12 결정을 따른다.

### 6.5 피해·회복 이벤트의 실제 적용 (분배기)
아래 `act`·`root`·`hitId`는 S7 보완 필드다(§6.11). port `amount`는 몸체의 `portAffinity`에 따른 유효값이다. 귀속은 이벤트의 `src` id를 BR registry 또는 tombstone에서 찾아 역할 label·def로 바꾼다(§6.7).

| L2 이벤트 | 대상 | 소비 owner → 효과 |
|---|---|---|
| `port{mode:'damage'}` | 분대 | BS: `amount`(분대는 `portAffinity:none`이므로 상성 전 값)를 손실 단위(§7.1)로 묶어 barrier 안에서 바로 손실 파이프라인 → 실손실. L2 요청량을 실손실로 기록하지 않는다 |
| `port{mode:'heal'}` | 분대 | BS 회복(상한·풀 규칙). 같은 barrier의 손실 처리 뒤, 전멸이 아닐 때만 |
| `port{mode:'damage'}` | 시설 | BD 내구 장부(흡수·파손·`fac_break`). 상성 정책은 시설 정의 데이터가 spawn `portAffinity`로 정한다: `none`(provisional 기본, 구 시설 피해에는 상성이 없었다) \| `l2`(필요 콘텐츠만 별도 승인) |
| `port{mode:'heal'}` | 시설 | BD: 시설 정의가 판내 수리를 허용할 때만 적용하고, 아니면 무시하고 통계만 남긴다(E03-B 확인) |
| `port` | 게이트·기타 port 몸체 | BF(예: 쏘면 커지는 게이트의 숫자 변화). `portAffinity:none` |
| `damage` | 적·보스·hp 장애물·상자 | BR `stats`·기여(실제 적용량 `amount`, 역할×대상 def). BE/BF가 HP 임계 phase·접촉 비용 갱신 |
| `heal` | hp 대상(적 진영 healer의 범위 회복·재생 등, D-E03-2) | BR `stats.healing`(시전 역할×대상 def). BE: HP 임계 phase는 한 방향이며 회복으로 되돌아가지 않는다. 보스가 회복 대상인지는 콘텐츠 정책이다. BP 회복 cue. 회복은 hit·kill·반응을 만들지 않는다(L2 계약) |
| `kill` | 적·보스·hp 장애물·상자 | 기록을 tombstone으로 옮기고, 사망 행동이 있으면 **그 시점에 사건 payload를 캡처**해 follow-up 사건 발동 명령으로(§6.13, 분열·폭발·화염·빙결·드럼), 상자 지급은 BF 즉시 처리, 보스 → `bossDown` 사실 |
| `status` / `displace` | 모두 | AI 참고(다음 tick query로 반영). cue |
| `activate`·`hit`·`chain`·`cast`·`detonate`·`expire` | — | cue(BP)·통계 |
| `retire` | — | 해당 id의 tombstone 해제만 한다. 이벤트의 원장 값은 읽지 않는다(BR `stats`와 이중 집계 금지) |
| `saturated` | — | 통계·성능 경고(E08 admission 증거) |
| `remove` | — | 무시(도메인이 낸 명령, tombstone은 명령 시점에 이미 생성) |

- **회복 정책(D-E03-2):**
  - 적이 자기 진영을 회복하는 것은 허용한다. 아군이 적을 회복하는 탄은 없다. L2 컴파일이 이미 회복 효과의 `hostile` filter를 거절한다(`contracts.js` 167).
  - 기존 healer는 별도 회복 엔진·투사체 없이 L2로 표현한다: `friendly` + `circle` + `hp heal`, `duration/interval/group` 재생, source-anchor 펄스, stat(attack·moveSpeed·attackSpeed) 강화.
  - 자기 포함 여부, 중첩, 대상 자격은 기존 동작을 E03-B가 매핑하고 데이터로 적는다. L2 `friendly` filter는 시전자 자신을 포함한다. 자기 제외나 보스 제외가 기존 동작이면 marker status로 우회하지 말고 반환(R-L2)한다.
  - 보스 회복 가능 여부는 개별 콘텐츠 정책이며 임의로 넓히지 않는다.
- **사망·전멸:**
  - 분대는 L2에서 죽지 않는다(port). 전멸은 BS가 barrier 안에서 판정한다(N=0, 부활 규칙 이후).
  - 전멸이 확정되면 그 barrier에서 tick의 나머지 단계를 멈추고 R10으로 간다(§5). C1 전멸이면 그 tick에 L2를 step하지 않으므로 본대·영웅·특수병의 신규 발동이 없다. C2·C3·라운드 전멸이면 그 tick의 L2 step은 이미 끝났고(구 07 사격이 보스보다 먼저인 순서와 같음), 남은 패턴·라운드는 실행하지 않는다.
  - 종료 뒤 L2는 동결된다. 이미 발사된 탄, 고정 영역, source 종속 예약은 해소하지 않으며 결과에 기여하지 않는다(§4.2-6). 그래서 전멸 뒤 발동을 막으려고 `setHittable`을 쓰지 않는다(`hittable`은 피격 자격일 뿐 발동을 막지 않는다).
  - 같은 barrier에서 전멸 뒤에 들어온 획득·회복은 무시한다. 부활은 손실 파이프라인 내부 규칙으로만 일어난다.
- **특수병 사망·호위 이탈:** 판정한 barrier에서 바로 그 source를 `remove`한다. L2 `remove`는 source 종속 예약(연발·source-anchor 펄스)을 즉시 halt·반환하고, 이미 발사된 탄·고정 영역·부여한 상태는 남겨 원 source에 귀속한다(V5-01 경로). C1에서 판정하면 그 source는 R7에서 발동하지 않는다.
- **이미 사망·파손된 port:**
  - 파손된 시설은 `remove`로 처리한다(파손 판정 barrier에서). L2가 port를 더 내지 않는다.
  - 같은 barrier의 잔여 이벤트는 owner가 무시한다(내구 0 이하로 가지 않음).

### 6.6 상태 효과·이동·AI
- L2 status가 단일 타이머 권위다. 적용 범위: stat·restrict·주기 HP.
- BE는 매 tick query 결과만 쓴다.
- 도메인 파이프라인 modifier(접촉 손실 경감, 회복 증폭)와 영웅 act·charge 타이머는 도메인 타이머다(§7.6).
- **marker status 금지:** 효과 없는 stat으로 도메인 플래그를 흉내 내지 않는다.

### 6.7 source 제거 이후 — 귀속 provenance
- L2 계약을 따른다: 이미 발사된 탄, 고정 영역, 부여된 상태는 유지하고 원 source에 귀속한다.
- source 종속 연발·펄스는 즉시 반환한다(V5-01 수정, unit #52로 재현 완료).
- **문제:** L2 `damage`·`port`·`heal`·`kill` 이벤트에는 `src`·`ab` id만 있다(`engine.js` 247–273). `retire` 이벤트만 label을 싣는다. 그래서 도메인 기록이 지워진 뒤에는 이벤트만으로 역할을 알 수 없다.
- **계약 — BR registry + bounded tombstone:**
  - BR `registry`: 살아 있는 L2 id → `{role label, def, 도메인 종류, 도메인 id}`. 몸체 spawn 시 기록한다.
  - 도메인이 기록을 지울 때(처치, `remove`) 그 항목을 `tombstones`로 옮긴다.
  - L2는 그 id가 낸 act(비행탄·예약)와 그 id가 부여한 상태가 모두 끝나면 `retire`를 한 번 낸다(`retireLedgers`). BR은 이 이벤트를 받을 때 tombstone을 지운다. 따라서 tombstone 수는 L2가 살려 둔 원장 수를 넘지 않고, L2의 예약 상한(`MAX_PENDING`)과 개체별 상태 수로 묶인다.
  - 이벤트 귀속은 `src` → registry, 없으면 tombstone 순으로 찾는다. 둘 다 없으면 결함이다(시험으로 차단).
  - `registry`·`tombstones`는 checkpoint에 들어간다. 복구 뒤에도 남은 탄의 피해를 같은 역할로 귀속한다.
  - 논리 공격 묶음과 DoT 구분에는 S7의 `act`·`root`를 쓴다(§7.1).
- **fixture:** 제거 후 비행탄 피해·처치 귀속, 제거 후 DoT 귀속, 제거 → checkpoint → 복구 → 피해 귀속, `retire` 시 tombstone 해제와 이중 계상 없음, 같은 label을 가진 여러 source의 합산.

### 6.8 기여도·은퇴 원장
- **제품 권위**는 BR `stats`다. 출처는 소비한 이벤트이며, 값은 실제 적용량(`damage.amount`, `heal.amount`, BS 실손실)이다.
  - 키: 역할 label × 대상 def.
  - P02 기록(`dmg`, `kb`, `lostBy`, `death`, 자리별 기록)은 여기서 파생한다.
- L2 `ledger()`/`retired()`와 `retire` 이벤트의 원장 값은 진단·시험 전용이다. 결과 화면이나 정산에서 다시 읽지 않는다(이중 집계 금지). BR은 `retire`를 tombstone 해제 신호로만 쓴다.
- 지원(버프) 기여 정량화는 L2에 없다(HANDOFF §5). 기존 결과에 필요하면 BR이 status 이벤트 기준으로 집계한다. 이 경우 E03-B가 기능 근거를 붙인다.

### 6.9 발동 등급 (중복 게이트 금지)
| 등급 | 쓰임 | 주기 권위 | 표적 |
|---|---|---|---|
| A 자동 | 본대 총, 자동 특수병, 적 원거리, 시설 자동형 | L2 period/attackSpeed | L2 autoAim |
| B 도메인 표적 반복 | 기존 표적 정책 보존(최강 HP·밀집·표식 우선·최전방): 본대 저격총(제한 각도), 시설, 일부 특수병, 지원 저격 | L2 period(도메인은 매 tick 시도, `cooldown` 거절은 정상) | BA/BD 닫힌 표적 정책 집합 |
| C 자원 게이트 스킬 | 영웅 스킬·charge형 키트 | 도메인 charge·cd(성장 배율 포함) | 입력·정책 |
| D 도메인 사건 | 몸체 접촉, 보스 패턴 해소, 사망 행동 폭발(§6.13 사건 source), 보급 | 도메인 사건 | 사건이 지정 |

- C/D의 L2 slot period는 데이터 최소값(DT 이상)이라 L2 쿨다운이 도메인 판정을 막지 않는다.
- L2가 `restricted`·`saturated`로 거절하면 도메인은 자원을 소비하지 않는다.
- 표적 정책은 닫힌 집합(`nearest`·`frontmost`·`highestHp`·`densest(r)`·`markedFirst`)과 선택 범위(사거리, 전방 기준 각도)이며 BA에 한 번만 구현한다. 질의 DSL은 금지한다. 범위 판정은 §6.12의 사거리 계약(가장 가까운 피격 원까지 거리)을 쓴다.

### 6.10 몸체 접촉(근접 물기·위험물 접촉)
- **감지**는 BF/BE가 기존 기하(분대 폭·R, 격자 판정, grace, 1회 소모)로 한다. 이동·충돌은 R01 owner의 판정이다.
  - 몸체 접촉 기하와 공격 피격 형상(§6.12)은 의도적으로 다를 수 있다. 다른 점은 형상 표(§6.12)에 표시하고 차이 대장으로 관리한다.
- **효과**는 L2 수동 발동이다. 근접 소스의 접촉 능력(`instant`·`target`·`single`, 피해 `port`)을 분대를 표적으로 발동한다. 피해·상성·원장·이벤트는 L2가 낸다.
- **물고 소모:** 적은 C1 소비 후 도메인 `remove`로 사라진다(처치 귀속 없음, 구 `bite`).
- **접촉 능력 사거리:** 접촉 능력의 `range`는 도메인 접촉 거리 상한 이상이어야 한다(BC admission 검사). 따라서 감지된 접촉이 `out-of-range`로 거절되지 않는다.
- **기절·빙결된 적:** 접촉 발동이 `restricted`로 거절되면 피해가 없다. 소모 여부는 접촉 규칙 데이터가 정한다. 구 동작과 다르면 차이 대장에 기록한다(E03-B 확인).
- **제품 admission에서 L2 `contact` 반응을 금지한다.** 원형 겹침과 구 접촉 의미를 혼동하지 않고 이중 접촉을 막기 위해서다. 필요한 기능이 확인되면 총괄 승인으로 해제한다.
- **보스 패턴**(내려찍기·일제사격·돌진·벽·화염): BE가 예고 시점에 지점·방향을 고정한다. 해소 시 L2 point/self/line/circle/cone 능력을 고정 지점에 발동하고, L2 기하가 회피 여부를 판정한다.
  - 구 공정 경고(`fairWarn`)는 예고 지속과 범위 데이터로 보장한다.
  - 피격 형상과 예고 기하는 §6.12 계약(D-E03-3)을 따른다. 단일 원 강제 통일은 승인되지 않았다.
  - L2로 표현할 수 없는 구 기하는 E03-B 반환 대상이다.

### 6.11 L2 최소 API 보완 (CD-E04에서 구현, L2 재개발 아님)
| ID | 필요 | 계약 | 버전 | 시험 |
|---|---|---|---|---|
| **S1** 피격 형상 갱신 | 필수(계약은 §6.12 E03-C 결정에 연동) | 단일 원이면 `setRadius(id, r)`, 복수 원이면 `setShape(id, {circles})`. admission(개수·크기 상한), 적용 시점(다음 step의 sweep부터, step 안에서는 고정), grid dirty, snapshot 포함 | §6.12 결정에 따름(복수 원이면 state 필드 추가 → v6에 합침) | §6.12 fixture 목록 |
| **S2** `setAbilities(id, {abilities:[{ability,auto,from?,riders?}], reactions})` | 필수 | spawn과 같은 admission(guidance·중복·참조). 유지 능력 next/fired 보존, `from` 상속, 신규는 현재 t 즉시 가능, 제거 능력의 source 종속 예약 즉시 halt·반환(V5-01 경로 재사용) | rules 유지, state는 S3과 함께 | 쿨다운 우회 불가, 제거 능력 연발 반환, 비행탄 유지, 복구 일치 |
| **S3** slot rider | 필수 | slot의 `riders`(l2effect ≤8)를 해당 능력의 효과 뒤에 덧붙인다. trigger `hit`/`kill`만, 기존 효과 규칙과 filter·attackType·cast 제약을 컴파일 규칙과 같게 검사. act가 발동 시 rider를 snapshot(비행 중 불변). 합성 plan은 (ability, riders) 키 파생 캐시 | **state 6, rules 6** | rider 순서·중복 제한·perActivation·guidance, snapshot 왕복, 52개 기존 unit 회귀 |
| **S7** 이벤트 provenance·port 상성 정책 | 필수(P1-1·4·5, R2·R3) | ① spawn `portAffinity: 'l2' \| 'none'` — `vitals:'port'`일 때 필수, `hp`이면 금지. `none`이면 그 몸체에 대한 피해 효과에서 상성 곱셈을 생략한다. 직접 피해·DoT snapshot·같은 그룹 strongest·refresh 비교·이벤트 `amount`·원장이 모두 같은 유효값을 쓴다. `l2`는 현행 산술 그대로다. ② `damage`·`heal`·`port`·`kill` 이벤트에 `act`(발동 인스턴스 id. 상태 tick은 `null`, `cause:'status'`), `root`(최상위 발동 id. `cast` 후속은 부모의 root 상속), `hitId`(적중 적용 1회의 id: `hitTarget` 1회 = 한 탄의 한 대상 접촉·한 펄스의 한 대상·instant 1대상·연쇄 1단계. 그 적용에서 나온 기본·rider·onHit 효과 이벤트가 같은 값을 공유. 상태 tick은 `null`)를 싣는다. ③ 기존 hp 대상 산술·이벤트 의미는 바뀌지 않는다 | act의 `root`, 몸체의 `portAffinity` 추가 → **S3과 함께 state 6, rules 6** | 기존 52개 unit 기대값 불변(시험 fixture의 port spawn에는 `portAffinity:'l2'`를 명시 입력으로 추가 — 입력 보강이며 기대값 변경 아님, 예: `unit.mjs` 391행 `amount = 4×AFF`), `none`에서 상성 0·0.5·1.5 칸의 직접·주기 피해, 같은 그룹·같은 effect refresh가 유효값으로 선택됨, snapshot 복구, root 상속·hitId 공유(기본+rider), 산탄·연쇄·펄스·DoT의 act/root/hitId |
| S4 `slots(id)` 조회 | 조건부(E04 측정·UI) | 읽기 전용 `{ability,auto,next,riders}` | 없음 | — |
| S5 `createL2Session({…, limits:{maxPending}})` | 조건부(E08 모바일) | ≤4096 범위에서 제품 예약 상한 하향 | snapshot에 포함 | 상한 거절·복구 |
| ~~S6~~ 피해 수신 보정 stat | **철회**(D-E03-5) | 도입하지 않는다 | — | — |
| S8 `setDefense(id, type)` | 조건부(D-E03-5: E03-B 실제 사용 근거 → E03-C 채택/보류) | 4분류만 허용. 같은 id·HP·slot 유지. 적중 시점에 대상 유형 조회. 기존 DoT는 부여 시 상성 snapshot 유지(현행 addStatus 의미). 상태효과 기반 중첩·자동 복귀·우선순위 시스템 금지. 방어 변환은 보편 피해 증폭이 아니므로 표식 같은 기존 가치를 이것으로 바꾸지 않는다 | 채택 시 rules 증가(v6 합침 가능) | 4분류 검증, 변환 전후 적중·DoT snapshot, 저장 복구, phase 적용 순서 |

- **추가하지 않는 것과 이유:**
  - HP setter: 도메인이 HP를 쓰지 않는다.
  - 장갑·방탄·AP·피해 수신 보정 스탯: 본대는 BS 경감·회피 정책, 적은 HP와 5×4 상성으로 밸런스한다(D-E03-4·5).
  - 진영 변경: 필요하면 재생성 대신 E03-B 근거로 별도 반환한다. 방어 유형 변경은 S8 후보로만 다룬다.
  - 피격 자격 규칙(잠복 중 폭발만 맞음 등): 피해량 보정이 아니라 피격 자격 문제이므로 별도 반환(R-L2) 대상이다.
  - 사각형 몸체: 접촉은 도메인 감지로 처리한다. 피격 형상은 §6.12.
  - 차폐·곡사 우회: 벽을 hittable 개체로 두어 표현한다.
  - 중립 진영: 양 진영을 해치는 환경 폭발은 진영별 발동 2회로 표현한다(provisional, 귀속·순서 차이가 확인되면 반환).
- S1~S3·S7은 HANDOFF §5 제약과 #297 테스트를 유지한 채 추가한다. 기존 unit 52개는 기대값 변경 없이 그대로 통과해야 한다.
- **S7 상성 정책을 몸체 속성으로 둔 이유(R2):** v2의 `raw` 동시 발행안은 L2 내부의 상태 선택(`strongest`는 `amt/interval`, `addStatus` refresh는 `amt` 비교, `engine.js` 211–229·349–360)이 상성 후 값으로 이뤄져, `raw`를 소비해도 본대에 상성이 간접 적용됐다. 정책을 spawn 속성으로 고정하면 선택·저장·이벤트·통계가 한 유효값으로 일관된다. 기본 의미(`l2`)는 #297 계약(L2 계약 §4.5 상성, §4.7 port)과 같으므로 기존 시험 기대값은 바뀌지 않는다. `raw` 필드는 두지 않는다.

### 6.12 피격 형상·예고·사거리 공통 기하 계약 (D-E03-3, E03-C에서 E04 전 확정)
**확정 원칙(사용자 결정)**
- 단일 원 강제 통일은 승인되지 않았다. 일반 적은 단일 원이 기본이다. 분대·대형 보스·시설에는 복수 원(compound circle) 등 최소 대안을 비교해 E04 전에 계약을 확정한다. 아직 구현 승인은 아니다.
- HP·port·상태·ID는 개체당 하나다. **적중 판정 1회**(한 탄의 한 번 접촉, 한 펄스의 한 번 적용, instant 1회 적용)가 한 개체의 여러 하위 원에 걸쳐도 그 개체에는 1회만 적용한다(하위 원 중복 제거). 의도된 산탄 펠릿·연발·펄스 반복·관통·연쇄의 별도 적중은 그대로 각각 적용한다.
- 개별 병사 수만큼 피격체를 만들지 않는다.
- 엔진의 세계좌표 피격 형상과 보스 예고 기하를 BP·render가 그대로 공유한다. 디버그 overlay와 실제 모바일 회피 검증이 필수다.
- 복수 원의 최대 개수와 성능 상한은 검증 후 확정한다.

**현재 L2 단일 원 기하의 경계 오차** (`geometry.js`)
| 판정 | 현재 구현 | 오차 |
|---|---|---|
| `inLine` | 직사각형을 축마다 r만큼 넓힌 사각형 안에 원 중심이 있는지 | 모서리 과잉: 원이 직사각형에 닿지 않는데 적중. 모서리 대각 방향으로 최대 r(√2−1) |
| `inCone` | 거리 ≤ R+r이고 원 **중심 각도**가 반각 안인지(중심이 원점 r 안이면 적중) | 가장자리 누락: 원 일부가 부채꼴과 겹쳐도 중심이 각도 밖이면 빗나감. 누락 각도는 최대 asin(r/거리) |
| `inCircle` | 중심 거리 ≤ R+r | 정확 |
| `sweepCircle`·grid | 단일 반경 r 전제(투사체 반경 + 대상 r) | 정확. 복수 원이면 하위 원마다 반복 필요 |

**최소 대안 비교** (E03-C가 실제 콘텐츠 외형과 대조해 고른다)
| 대안 | 분대(폭이 N에 따라 커짐) | 대형 보스 | 시설·벽(가늘고 긴 형태) | 구현 영향 | 비용 |
|---|---|---|---|---|---|
| A 단일 원(현행) | 근사 가능(구 R 기반) | 큰 원은 빈 공간 과잉 | 긴 형태 표현 불가 | 없음 | 판정 1회 |
| B 복수 원(≤K, 개체 기준 오프셋) | 가로 줄 원 배치 | 몸체 부위별 원 | 원 사슬 | 기존 원 판정 함수를 하위 원마다 재사용 + 개체 단위 중복 제거 | 판정 K회 |
| C 캡슐(선분 + 반경) | 가로 캡슐 | 근사 | 정확에 가까움 | 직선·부채꼴·sweep 판정을 캡슐용으로 새로 작성 | 원의 2~3배 |

- **설계 권고(E03-C 판단용):** B. 기존 원 판정 코드를 재사용하고, 개체당 1회 적중 규칙이 자연스럽게 들어간다. 같은 기하 작업에서 `inLine`은 정확한 원–직사각형 판정, `inCone`은 정확한 원–부채꼴 판정으로 바로잡는다(경계 오차 수정은 기존 시험 기대값 영향을 확인한 뒤 승인 계약 변경으로 처리).
- **확정해야 할 계약 항목** (어느 대안이든):
  - broadphase: grid에는 모든 하위 형상을 감싸는 상자(직전–현재 위치 sweep 포함)를 넣는다.
  - 좁은 판정: 하위 형상 중 하나라도 겹치면 그 개체가 적중이다.
  - 최초 접촉: 투사체는 하위 형상들 중 가장 이른 진입 시각을 그 개체의 진입 시각으로 쓴다. 동률은 개체 id 순.
  - 관통: 적중 목록과 관통 수는 개체 단위로 센다.
  - 범위 대상 수(`maxTargets`): 개체 단위로 센다.
  - 표적 사거리(`inRange`, 도메인 표적 정책): 가장 가까운 하위 형상의 경계까지 거리.
  - 저장: 형상은 L2 상태에 들어가며 snapshot·digest 대상이다.
  - 형상 변경 시점: 명령은 step 사이에서만, 다음 step의 sweep부터 적용.
  - 상한: 개체당 하위 형상 수 K와 세션 전체 하위 형상 합(admission 예산, provisional).
  - 성능: E04에서 대표·최악 조합 측정 후 K 확정(§14).
- **몸체 접촉과의 관계:** 몸체 접촉은 도메인 기하(§6.10)를 유지한다. 접촉 기하와 공격 피격 형상이 다르면 형상 표(E03-B가 실제 콘텐츠별로 작성)에 "의도적 차이"로 표시하고 차이 대장에 올린다.
- **fixture:** 하위 원 2개 동시 적중 시 1회 피해, 산탄 펠릿 2발이 같은 개체의 다른 하위 원에 맞으면 2회, 관통 수 개체 단위, 직선 모서리·부채꼴 가장자리 경계, 형상 변경 전후 sweep, 복구 일치, 예고 범위와 실제 판정 범위 동일(BP 좌표 공유).

### 6.13 사건 발동 — 사망 행동·환경 폭발 (R4)
- **문제:** L2 `activate`는 살아 있는 source와 등록 slot을 요구한다(`engine.js` 775–792). 처치된 개체는 그 step의 정리에서 제거되고, act·상태가 없으면 같은 step의 `retire`로 원장도 닫힌다. 그래서 죽은 드럼·적 id로 사망 폭발을 발동할 수 없고, deferred된 사망 명령이 tombstone에 의존하면 귀속을 잃는다.
- **사건 payload:** 사망 행동이 있는 처치를 분배하는 barrier에서 BE/BF가 불변 payload를 캡처한다: `{kind, epoch, x, z, team, ability(l2), attack(snapshot), role, def, creditRole, abilityRiders?}`. payload는 L2 id를 참조하지 않는다. follow-up 명령과 deferred 항목은 이 payload만 가진다.
- **사건 source:** 실행 시 BR이 typed 임시 source를 만든다: `spawn({label: role, team, vitals:'port', portAffinity:'none', hittable:false, killable:false, displaceable:false, guidance:'none', attack, attackSpeed: 1, moveSpeed: 0, abilities:[{ability, auto:false}], reactions:[]})` → `activate` → 같은 명령 안에서 `remove`. registry에 `{role, def, creditRole}`를 기록하므로 귀속은 일반 source와 같다(제거 뒤 tombstone, `retire`에서 해제).
- **admission(BC):** 사건 능력은 source 종속 예약이 없어야 한다(`burst` 1, area `anchor: fixed`). 그래야 즉시 `remove`해도 halt되는 출력이 없다. 투사체·고정 영역·부여 상태·후속 cast는 L2 계약대로 남아 사건 source에 귀속된다. 위반은 content 컴파일 실패.
- **예산:** tick당 사건 발동 수와 동시 사건 source 수 상한(provisional, admission 예산)을 둔다. 넘는 사건은 deferred로 넘기고(FOLLOW_MAX와 같은 규칙), 종료·epoch 변경 시 폐기·기록한다.
- **기존 동작과 대조:** 구 `drumBlast`·`blastWorld`·분열 등의 귀속(처치자 vs 드럼)과 양 진영 피해는 E03-B가 매핑한다. `creditRole`로 처치자 귀속을 고를 수 있다. 양 진영 폭발은 진영별 사건 2회(§6.11)이며 R-TEAM 반환과 연계한다.
- **fixture:** R7에서 처치·`retire`가 같은 step에 일어난 드럼의 폭발 귀속, 분열 스폰, FOLLOW_MAX 초과 사건 → checkpoint → 복구 → 다음 tick 실행·귀속, epoch 변경 시 폐기, terminal C1 직후 checkpoint(제거 이벤트까지 drain 완료).

## 7. 도메인 규칙

### 7.1 본대 병력 N
- **분대 HP는 없다.** port `amount` 1 = 병사 1의 요청량이다(분대 `portAffinity:none`). **본대에는 5×4 상성을 적용하지 않는다**(D-E03-4, §6.3). 본대 생존 모델은 병력 N + 피해 경감·회피다.
- **손실 단위** (P1-4, R3, D-E03-6). 손실 단위 하나가 손실 파이프라인 1회 통과이고, 회피 판정과 특수병 사망 판정 1회의 입력이다.
  - **정책 소유자:** 단위 정책(`lossUnit`, `threat`, `cause`)은 **root 발동의 능력 정의**(battle 도메인 catalog)가 가진다. `cast` 후속 능력은 기본 `inherit`로 root 정책을 그대로 쓴다. 후속 능력이 `lossUnit:'own'`을 선언하면 그 후속 발동(`act`)이 독립 단위가 되고 자기 `threat`·`cause`를 쓴다. 사건 발동(§6.13)은 그 자체가 root다.
  - **단위 키**(한 barrier 안에서만 묶음):
    - `hit`(기본): 같은 `hitId`. 한 번의 적중 적용에서 나온 기본 피해와 rider·onHit 피해는 한 단위다. 산탄 펠릿·연발·펄스·연쇄 단계는 각각 다른 적중이므로 각각 단위다. 구 `lose()` 호출 단위(투사체 1발·접촉 1회·패턴 1회)와 같다.
    - `activation`: 같은 `root`(또는 `own` 후속의 `act`). 한 발동의 펠릿·하위 원·연쇄·`inherit` 후속이 한 단위로 합쳐진다. "한 번의 강력한 공격"으로 다룰 패턴에 쓴다. 구 동작과 단위가 달라지는 콘텐츠에 쓰면 차이 대장 행이 필요하다.
    - DoT(상태 tick: `hitId:null`, `cause:'status'`): 상태 인스턴스의 tick 1회 = 단위 1건. 정책은 그 상태를 부여한 능력(`ab`)의 `threat`·`cause`를 쓰며 다른 공격과 묶지 않는다.
  - 서로 다른 `root`(같은 tick의 독립 공격)는 언제나 다른 단위다. 같은 `(src, ab)`라도 발동이 다르면 다른 단위다.
  - 단위는 barrier를 넘어 묶지 않는다. 처리 순서는 barrier 안에서 그 단위의 첫 이벤트 순이다. 처리는 그 barrier에서 바로 한다(§5). 손실을 tick 끝으로 미루거나 독립 공격을 합쳐 사망 판정을 바꾸지 않는다.
  - **대표 provenance:** 단위의 `role`은 첫 이벤트 `src`의 registry/tombstone 역할, `threat`·`cause`는 위 정책 소유자의 값이다. 한 단위 안에서 값이 섞이지 않는다.
  - 손실 기록: `{cause(원인 분류), sub, role, threat, amount(Σ요청량), nBefore, unitKey}`. 표현 좌표는 분대 위치를 쓰고, 필요하면 BP가 `hit` cue로 보강한다.
  - fixture: 기본+rider 피해(1단위), 부모 `activation`+후속 `own`·`heavy`(2단위, 각자 threat), 다중 원+산탄(`hit` 펠릿별, `activation` 1단위), 같은 source·ability 독립 root(2단위), DoT tick별.
  - 원인 분류는 사건 발동 능력의 데이터 태그다(`foe|brute|bomb|summon|spit|boss|gate|saw|fog|pool|wall|crate`, 구 `MED_CAUSE` 의미 보존).
- **손실 파이프라인** = BS가 소유하는 **고정 단계 순서표**. 각 단계는 활성 modifier가 기여하는 typed 기여점이며, 구 `lose()`와 접촉 slot 순서를 계승한다. 손실 단위마다 한 번 통과한다:
  1. **경감(reduction) 기여점** — 비율 경감. 연구 함정 지도, 키트 손실, triage, 의무병 빌드, 그리고 기존 방탄 강화·최종 방호·방어 벽 등 성장 효과의 재매핑분. 단계별 `floor`와 공유 `lossFrac`.
  2. 접촉 전용 경감(가드 키트, 화염 엄호) — 접촉 원인만.
  3. **회피(evade) 기여점** — 확률적 손실 무효. 1회 무효(야전병원), 확률 막기(지원 `block`), 회피 성장 효과. `squad` RNG로 단위당 고정 횟수 판정하고, 대량은 구 규칙대로 기대값을 누적한다.
  4. 시설 흡수·돌파(BD, raid만).
  5. 실손실 `removeMen` → 회복 풀 분배(의무병 share·triage·지원 kit 확률, `stomp` 제외) → 시설 회복 적격 장부(BD).
  6. 응급 수혈 / 전멸 직전 부활(의무병 Lv10, 불굴 보급) — 같은 tick 1회 규칙.
  7. 특수병 사망 판정(§7.2) → 호위 검사.
  - **물리적 좌우 회피와 확률적 손실 무효는 다르다.** 물리 회피는 이동으로 피격 형상(§6.12)을 벗어나는 기하 판정이라 port 이벤트 자체가 생기지 않는다. 3단계는 이벤트가 생긴 뒤의 확률 무효다.
  - 별도 L2 장갑·AP·방탄 스탯은 추가하지 않는다. 기존 성장 효과는 경감·회피·회복 기여점으로 매핑하며, 효과별 매핑은 E03-B가 한다. 수치·상한·합성 방식(구 순차 floor 순서 유지가 provisional 기본)은 CD-BAL이다.
  - 공격자 쪽 약화(빙결된 적의 공격 감소)는 손실 단계가 아니라 **L2 stat attack status**로 옮긴다. 구 `frostLoss`는 공격자 상태에 따른 비용 감소다. 차이는 대장에 기록한다.
  - **숫자 게이트 연산은 전투 경감과 분리한다.** 게이트 결과는 BF → BS 게이트 경로(`applyGateOperation` 의미)로 적용하고 위 경감·회피 기여점을 거치지 않는다. 기존 성장 효과 중 게이트에 작용하던 것은 E03-B가 전수 확인해 유지하거나 차이 대장에 올린다.
- **회복·획득:**
  - 획득 파이프라인: 게이트·상자·카드·지원 rally 등. 상한은 `nMax`, 계산은 `addMen`.
  - 회복: 풀 → 주기 회복, 의무병, 시설, L2 port 회복(아군 회복 능력).
  - 순서: barrier 안에서 손실 단위를 먼저 처리하고, 전멸이 아니면 port 회복을 처리한다(§5). 도메인 주기 회복(풀·의무병·종탑·의무실)은 구 호출 위치를 E03-B가 매핑해 R2~R5 중 해당 단계에 둔다. N=0 확정 후에는 회복하지 않는다.
- **전멸:** N=0이고 부활 규칙이 없으면 `wipe`다. 전멸한 곳 기록은 P02 stats에, `cause`는 BR에 남긴다.

### 7.2 특수병·영웅 생존
- 개별 HP는 없다. 특수병 상태 = 명단 `{kind, lv, order}`와 판 내 기여다.
- **사망 판정 계약 (D-E03-6: 단발 대량 손실 임계치 정책 유지):**
  - 입력: 손실 단위 1건(§7.1) `{real, nBefore, cause, threat}`, 정책 ref, `squad` RNG.
  - 출력: 잃는 특수병 0..n명. 순서는 구 규칙(가장 늦게 합류한 병과)을 따른다.
  - 기본 정책 `threshold`: 단위의 위협 특성이 `heavy`이거나 `real ≥ max(minLoss, ⌈frac·nBefore⌉)`이면 사망 판정을 한다. 구 값(`minLoss=3`, `frac=0.15`)과 사망 확률은 **provisional**이다.
  - **위협 특성 `threat`은 능력 데이터다:** `normal`(기본, 임계치 적용) | `heavy`(임계치와 무관하게 판정). 구 `slam` 같은 기술명 분기는 `heavy` 데이터로 바꾼다. 콘텐츠 ID·기술명 분기는 쓰지 않는다.
  - 일반 지속·소량 피해(DoT tick, 작은 단발)는 단위가 작아 임계치를 넘기 어렵고, 보스·강력한 단발 공격은 `heavy` 또는 큰 단위로 판정된다. 이 차별화가 정책의 게임 가치다.
  - 선형·누적 모델(`linear{K}`·`power{K}`)로 강제 전환하지 않는다. 비교용 데이터 옵션으로만 남긴다.
  - 근위대 유물과 노동요(호위로 대체·붙잡기)는 사망 판정 앞의 modifier 단계다.
  - 최종 수치는 CD-BAL과 사용자 결정 사항이다. 상태 계약은 고정한다.
- **사망 source 처리:** 사망이 확정된 barrier에서 바로 그 특수병 source를 `remove`한다(§6.5). tombstone이 남은 탄·상태의 귀속을 유지한다(§6.7).
- **호위:** 병력이 호위 기준 미만이면 특수병이 떠난다(구 `escort`). BS 규칙이며, 판정한 barrier에서 떠난 특수병의 source를 `remove`한다.
- **영웅:**
  - 생존 판정이 없다(구 방향 유지).
  - charge·act·cd·지속은 BA 도메인 상태다.
  - 스킬 = 닫힌 typed 행동 목록이다: `l2Activate{ability, aim}`, `timedModifier{mod, duration}`, `fieldAction{kind}`(게이트 당기기·길 보호), `grantTroops`, `recruitSpecial`.
  - 키트 = 행동 목록 + 패시브 modifier 데이터다. `kitBehaviorOf`·`hero.id` 분기는 제거한다.

### 7.3 게이트·장애물·환경 (L2 공격과 분리)
| 종류 | 처리 |
|---|---|
| 숫자 게이트 산술(add/mul/ceil div/unit), 행 선택, 동시 접촉 | BF 비공격, `applyGateOperation` 의미 보존(음수·상한·전멸) → BS gain/lose 'gate' |
| 쏘면 변하는 게이트 | 게이트 = port 몸체(`building`). 본대 탄이 적중하면 L2 port 이벤트 → BF가 숫자 규칙 적용 |
| 상자·보급·특수병 획득 | 접촉: BF 비공격. 사격으로 열기: hp 몸체 → `kill` → BF 지급 |
| 드럼·벽·철창 등 파괴 장애물 | hp 몸체(L2 HP). 사망 행동(폭발 등)은 BF가 처치 시 payload를 캡처해 사건 발동(§6.13) |
| 톱날·지뢰·바위·화염길·독안개·웅덩이 | 움직임·스케줄은 BF. 분대 피해는 접촉 감지 → L2 발동(§6.10). 지속 장판은 L2 고정 영역 |
| 차선·분리대·발판·바람·안개·특별구간·분기·사다리 | BF 비공격(이동 제약·보상 미리보기·교차 판정) |

- **port와 hp 선택 기준:**
  - 내구가 도메인 규칙과 얽히면 port다. 예: 숫자 변화, 접촉 손실 흡수, 수리, 장부.
  - 순수 전투 HP면 hp다.

### 7.4 적·보스 AI와 패턴
- 이동 종류(walk·heavy·ranged·leap·burrow·charge·…), 정예 비피해 행동(훔치기·분열 스폰·잠복 전환·회피), 쿨다운·임계값은 BE의 **typed behavior**(R04)다. 피해·상태 효과는 해당 적의 L2 능력이다.
- **잠복:** 잠복 중에는 `setHittable(false)`로 처리한다. 구 "폭발만 맞음"은 피해량 보정이 아니라 **피격 자격** 문제이므로 hittable만으로 표현할 수 없다. E03-B가 승인 차이 또는 피격 자격 반환(R-L2)으로 판정한다. S8 `setDefense`로 대체하지 않는다.
- **healer 등 진영 내 지원 적(D-E03-2):** 범위 회복·재생·강화는 해당 적의 L2 `friendly` 능력이다. BE는 이동 의도(아군 무리 근처 유지 등 기존 behavior)만 맡는다.
- **보스:** `defense:'large'`, `killable:false`(처형 면역 유지)다.
  - 이동·phase(HP 임계는 L2 HP query, phase는 회복으로 되돌아가지 않음)·분노·패턴 스케줄·예고는 BE의 R05 typed pattern이다.
  - 해소 효과는 L2 능력이다.
  - **보스 추가 피해 budget은 폐지한다**(D04 B 승인 방향). 시설 `bossBudget` 포함, E05에서 제거하고 차이 대장에 기록한다.
- **예고·회피 계약:** 예고 시작 시 지점을 고정하고 지속 시간 ≥ 데이터 하한을 둔다. 해소는 L2 기하로 판정한다. 예고 범위는 판정과 같은 세계좌표 형상(§6.12)을 BP view로 노출하며, 디버그 overlay와 390×844 실제 화면 회피 검증을 거친다.

### 7.5 방어시설 8종
| 시설 | 판내 구조 |
|---|---|
| barricade | ally `building` port 몸체. 접촉 손실 흡수(파이프라인 4단계)와 내구 장부 |
| tower | B등급 도메인 표적(표식 우선) + L2 단일 능력. 표식은 도메인 표적 데이터(`markUntil`) |
| mg_tower | B등급 + L2 연발(burst) 능력 |
| mortar | B등급(밀집 표적) + L2 point 지연 circle |
| lamp | L2 source anchor 영역의 이동속도 stat(적 필터). 구 `facilityMoveRate` 대체 |
| magazine | D등급 스케줄 → L2 instant target(분대) 아군 stat attackSpeed status. 구 `facilitySupplyRate` 대체 |
| bell / infirmary | 도메인 회복 장부(적격 손실에서만 반환, 1회·예산·쿨다운) → BS 획득 |

- 배치·레벨·활성은 G03/M03 입력(`getDefenseLayout`)이다. 판내 파손·흡수·돌파·회복 장부·기여는 BD가 맡는다. 영구 수리·흉터는 M03이다.
- `facilities.js`의 시설 ID 분기는 시설 정의 데이터(behavior kind + 파라미터)로 바꾼다.

### 7.6 modifier — 구 slot의 대체
- 구 23 slot 종류와 43 호출점은 기계적으로 보존하지 않는다. 대신 **활성 modifier**(모드·유물·변이·연구·키트 패시브·지원)가 다음 **typed 기여점**에 붙는다:
  - BS 손실·획득·회복 단계(§7.1)
  - BS 이동 배율(boots)
  - BF 상호작용(분기 미리보기·사다리·게이트 보너스 rally)
  - BE 패턴 파라미터(분노 쿨다운·보스 HP 배율)
  - BA profile 축·rider·base 배율
  - BD 시설 파라미터
- **기여점과 단계 순서는 owner 모듈의 고정 순서표다.** 임의 priority·정렬·곱셈 병합은 금지한다. 같은 단계의 다중 기여는 데이터 선언 순서를 따른다(구 call-site 순서를 E03-B가 매핑).
- 지속형 modifier 타이머(영웅 act 중 가드 등)는 BA/BS 도메인 타이머다.

## 8. 콘텐츠와 Catalog

### 8.1 BattleContent
- **두 catalog 조립 (조립 자체에는 L2 변경 불필요):**
  - **L2 catalog:** `compileL2Catalog`, profile `product`, rules/schema는 L2 버전(S3 반영 후 6/4).
  - **battle 도메인 catalog:** `compileCatalog`. 버전은 `BATTLE_RULES/SCHEMA_VERSION`(BC 소유)이다.
  - 도메인 정의는 L2 ID를 문자열 참조로 갖는다. BC가 조립 시 존재·종류(능력/효과)·guidance 허용을 교차 검증하고, 실패하면 시작을 차단한다.
- **identity:** P01 `productIdentity`(SHA-256)에 두 catalog의 versions·contentHash와 실제 정의 전체를 넣는다. checkpoint·재개 판정에 쓴다. 32비트 hash로 축약하지 않는다.
- **생성 변형:** 무기 × 진화 × 탄종 profile 같은 축 표는 BC가 결정론적으로 `l2ability` 정의로 펼친 뒤 컴파일한다. 산출물은 catalog의 일부(contentHash 포함)다. 런타임에 정의를 생성하지 않는다.
- **admission 예산** (BC가 정적 산출, 수치는 provisional):
  - 능력별 L2 `workOf`, 동시 활성 몸체 상한, window 크기, 초당 펄스×대상 상한(HANDOFF §5).
  - 위반하면 content 컴파일이 실패한다. 실기 frame 검증은 E08이다.
- `combat-data.js`·`combat-tuning.js`와 roster 전투 수치는 E06에서 새 catalog 데이터로 옮긴 뒤 E07에서 제거한다. 단일 정본을 위해서다. 표시용 이름·설명은 같은 정의를 참조한다.

### 8.2 콘텐츠 종류별 구조 (전수 이식은 E03-B/E06)
| 콘텐츠 | 도메인 정의(battle catalog) | L2 참조 |
|---|---|---|
| 본대 무기·진화 | 무기 축 표(진화 단계 → profile 축), D(N)·tier 곡선(provisional) | 생성 profile 능력(무유도, 5×4 공격 분류) |
| 탄종 | profile 축(관통·작렬·연쇄 등 delivery) + rider 목록 + base 배율 | 효과·능력 |
| 영웅 | 키트: 스킬 행동 목록, charge 규칙, 패시브 modifier, 성장 스탯 키(M02) | 스킬 능력·효과 |
| 특수병 | 병과: source 능력 profile(레벨), D 의존 계수, 표적 정책, 생존 정책 연결 | 능력 |
| 지원 | 효과 behavior(crit/far/wide → rider·profile 축, block/kit/cheer/coin/rally → 파이프라인, snipe → source) | 능력·효과 |
| 적·정예 | 이동 behavior, 접촉 규칙, 사망 행동, 방어 분류, HP 곡선·스케일 | 원거리·접촉·폭발 능력 |
| 보스·패턴 | phase 표, 패턴(예고 시간·지점 고정·해소 능력), 분노 | 패턴 해소 능력 |
| 장애물·위험물·게이트·상자 | BF behavior, port/hp, 사망 행동, 지급 | 폭발·장판 능력 |
| 방어시설 | behavior kind·파라미터(§7.5) | 시설 능력 |
| 무한 카드·탄 효과·유물·변이·시너지 | modifier 정의(기여점·단계·레벨 파라미터) | rider·효과 |

**금지:** 콘텐츠 ID별 실행 코드. 새 콘텐츠는 정의와 참조만으로 실행되어야 한다(E06 시험: 신규 합성 ID fixture).

## 9. 외부 모듈 계약
| 모듈 | 신규 전투를 쓰는 방식 | E04~08 최소 연결 / 이후 |
|---|---|---|
| G01 캠페인·학습·순찰 | 기존 `buildLevel`/`prepareLevel` → StageSpec, 학습 facts는 config. 종료 시 result로 별·기록 | E07 core 어댑트. 생성 추출은 AR-G01 |
| G02 무한모드 | `newEndless`/`buildSegment` → StageSpec·`beginSegment`. 카드·유물·변이 → §4.3 명령. 보스 처치 hook에서 보스별 ledger(알 판정은 보상 RNG, 처치 시점 기록, 종료 정산 #279 결정) | E07 어댑트. 추출은 AR-G02 |
| G03 방어전 | `buildRaid`/`newRaid` → StageSpec + 시설 layout + 전선 정책. 결과에 시설 통계·장부. 이어하기 없음 유지 | E07 어댑트 |
| M02 성장·편성 | `projectLoadout` → BA admission(raid 리더 입력 포함). 전투 중 영구 수정 없음 | E05 admission 확장 |
| M01 진행·정산 | `result()`만 입력. 정산 계획 미변경 | 현행 main 정산 경로 유지 |
| M03 방어 관리 | layout 제공. **자동·위임 방어는 전투 런타임을 쓰지 않는 기존 정산 정책 그대로**(`getFacilityAutoScore`·`autoDefend` 등) | 변경 없음 |
| P01 저장 | checkpoint = active `battle` payload 후보. 현행 제품은 E07에서 `save.js` run 슬롯에 새 형식 저장 | A01에서 envelope 이관 |
| P02 기록 | BR `stats` 파생(판정 영향 없음) | E07 기존 playlog 형태 유지 |
| A01 앱 | `createBattle`/`step`/`command`/`checkpoint`/`result`. 고정 DT 루프·프레임당 최대 5 step 유지 | E07 main 어댑트 |
| U01/U02/U03 | `view()`(현행 `s.*` 형태: squad/foes/boss/bullets/rockets/flames/rows/props/raid/endless/hero …)와 `cues()`(현행 `t` 이벤트) 읽기 전용. 입력 형태 유지 | E07 UX: render 연결 최소 수정 |

## 10. 저장·복구·결정론
- **checkpoint 내용:**
  ```
  {v, battleRules, contentIdentity, config, clock, squad, field, foes, boss, forces, raidFac,
   mods, mode, stats, rng:{ai,field,squad}, nextId, deferred, registry, tombstones, l2: L2 snapshot}
  ```
  - 순수 JSON이며 유한성을 검사한다.
  - 함수, plan, compiled pipeline, view, cue는 넣지 않는다.
  - L2 snapshot에는 이벤트가 없다. 호출 조건은 §4.4다(재진입 금지, BR 대기열 비어 있음, `l2.drainEvents()`가 빈 배열).
- **복구:** 버전·identity·L2 catalog hash·참조가 하나라도 다르면 거절한다.
  - **구 저장 migration은 없다.**
  - 현행 제품의 run 이어하기는 기존 UX(안내 후 그 판만 폐기)를 유지하고, 영구 데이터는 건드리지 않는다.
  - P01 `validActive`의 `rng` stream 형식(`{name:{rs}}`)에 맞춘다.
- **결정론 시험 기준:**
  - 같은 seed·입력 → 같은 BR digest(L2 `digest` + 도메인 canonical).
  - 임의 tick에서 checkpoint → 복구 → 이후 digest 일치.
  - A/B 세션 교차 실행 = 단독 실행.
  - offer·arena·보스·종료 직전 복구, offer 중 `deferred` 보존 복구, source 제거 직후(tombstone 보유) 복구.
- **기존 oracle 해시 처리:** 기존 해시는 신규 런타임의 기대값이 아니다. 신규 rulesVersion으로 새 기준선을 만든다(§14).

## 11. 밸런스 정책
| 구분 | 이번 설계에서 확정 | 데이터로 미룸(CD-BAL) |
|---|---|---|
| 판정 구조 | 5×4 상성(적 대상), 본대 상성 미적용, 탄별 피해·적중 합산, 본대 집계 논리탄·무유도(저격총은 발사 시 제한 조준 + 고속 직진), 보스 budget 폐지, 분대·특수병·영웅 HP 없음, 적 진영 회복 허용, 시설 port 내구, 발동 등급, 손실 파이프라인 단계 순서(경감·회피·회복 기여점) | 상성 배율, 계수, 탄속·조준 각·사거리, 피격 형상 수치(§6.12 K·크기) |
| 병력 | port 1 = 병사 1(`portAffinity:none`), 단계별 floor + lossFrac, barrier 안 손실 단위(root 정책, `lossUnit` 기본 `hit`=hitId), 단발 대량 손실 임계치 사망 판정 계약, `threat` 데이터 | 임계치(3명·15%)·사망 확률, 경감·회피 수치·상한·합성, 선형/비선형 D(N) |
| 임시 이식 | 구 D(N)·WEAPON·fireLv, 적 HP·스케일, 패턴 타이밍, 시설 수치, 카드 수치를 provisional로 이식(출처 앵커 필수) | 무기 DPS, 적·보스 HP·TTK, 상태 확률·지속, 무한 난이도, 방어 승률, 경제 |
| 정상 플레이 최소 조정 | 막힘(처치 불가·회피 불가·무한 대기) 해소에 필요한 provisional 조정만 E05~E07에서 허용하고 대장에 기록 | 최적화 튜닝 |

provisional 수치 대장 `CD-PROVISIONAL.md`는 E06이 생성한다. 각 행: 값, 출처 앵커, 사용처, 교체 위치(catalog 경로), 사유.

## 12. B01~05 기능군별 재편 방향 (기능 ID 매핑은 E03-B)
| 기존 기능군 / 코드 | 방향 | 신규 owner |
|---|---|---|
| B01 BattleStep 8단계·slot·turn-context·owner port (`step.js`, `slots.js`, `turn-context.js`, `state.js` ownerSlice, core `legacyStepPorts`/`legacySlots`/`contactSlotFacts`/`createLegacyBattleShell`) | **대체·삭제**. 순서 의미는 §5로, slot 기능은 §7.6 modifier로 | BR, BS/BF/BE/BA |
| B01 시계·전멸·RCAP·ID·snapshot | **대체**(전역 제거, checkpoint 재정의) | BR/state |
| B01 이동·차선·발판·반경·EDGE (`motion.js`, `terrain.js`, `geometry.js`) | **재사용·흡수**(순수 함수 유지) | BS/BF |
| B01/B03 병력 손실·획득 (`core.lose/gain`, `addMen/removeMen`) | **흡수**(파이프라인 데이터화, ID·behavior 분기 제거) | BS |
| B02 발사·탄·피해·탄 효과·도탄·연쇄·산성·조준 (`projectiles.js`, core `fire/bulletsUpdate/fx*`) | **L2로 대체·삭제**. 무기·탄종·효과는 데이터(§8) | L2 + BA/BC |
| B03 게이트·선택·상자·환경 움직임 (`hazards.js` rows/zones/marks/props/saws/pools/rocks/mines/crate/pullGate, `gate.js`) | **흡수**(비공격 유지) | BF |
| B03 위험물 피해·폭발·화염 (`hazardHit`, `drumBlast`, `blastWorld`, `roadFire`, `mineBoom`) | **L2로 대체**(접촉 감지 + 발동, 사망 행동) | BF + L2 |
| B04 적 이동·정예 행동·보스 phase·패턴·예고·arena (`opponents.js` foesUpdate/leapStep/thiefDrain/spitEscape/kingPhase/bossPatUpdate/enterArena/pushTarget) | **흡수**(AI 유지, HP·피해 제거) | BE |
| B04 적 피격·보스 피해·보너스 상한 (`hitFoe`, `hitBossBonus`, `bossLoss`, `facilityBossDamage`, `legacyBossBonus`) | **L2로 대체·budget 삭제**(승인 방향) | L2 |
| B05 영웅 charge·발동·키트·지원·특수병 획득·생존 (`kits.js` chargeHero/heroUpdate/castHero/kitCast/addSpecial/escort/spDrop/petBy) | **흡수**(행동 목록·modifier 데이터, ID 분기 제거) | BA/BS |
| B05 특수병·지원 공격 (`snipe`, `rocketTarget`, `flamesUpdate`, `shellsCall`, `petSnipe`) | **L2로 대체**(source + 능력, 표적 정책) | BA + L2 |
| `facilities.js` 판내 / 자동 점수·layout | 판내 **흡수**(BD), layout·자동 점수(`getDefenseLayout`·`getFacilityAutoScore`, defense/raidview/townview 소비) **유지**(M03/G03). `getFacilityResultStats` 형태는 BD result로 유지 | BD / M03 |
| `kit-loadout.js` / `catalog/combat-*.js` | **흡수·대체**(BA admission / BC 데이터) | BA / BC |
| core 모드 생성·카드·전선 (`buildLevel`, `newEndless`, `pickCard`, `buildRaid`, `advanceRaidFront`) | **유지**(StageSpec·명령 어댑트), 추출은 AR-G | G |
| core `stateHash`/`snapshot`/`restore`(전투분) | **대체**(BR digest/checkpoint). oracle 사본은 테스트에만 | BR |

## 13. 전환 계획 E04~E08
모든 단계에 공통으로 적용한다.
- PR 본문: 요구사항 원본 → 구현 → 실행 증거, 기준·인수 SHA, 차이 대장 행, P0/P1과 다음 담당.
- 시험 위치: `squad/tests/ar-cd-e0N/unit.mjs`. 빠른 시험은 CI `squad-ar-light` glob(`ar-*/unit.mjs`)에서 자동 실행되고, 장시간 시험은 `sim.mjs`/`perf.mjs`로 수동 실행한다.
- 기존 oracle과 기대값은 변경하지 않는다.

| 단계 | 소유 파일 | 선행 계약 | 구현 대상 | 시험·종료 기준 | 다음 인수 자료 |
|---|---|---|---|---|---|
| **E04** 엔진 — Runtime + 본대 수직 슬라이스 | `battle/runtime.js`, `state.js`, `content.js`(fixture 조립), `squad.js`·`forces.js`·`foes.js`·`field.js`(최소), `l2/engine.js`·`contracts.js`·`geometry.js`(S1·S2·S3·S7, §6.12 결정분), 사건 발동(§6.13), `tests/ar-cd-e04/` | E03 승인, **E03-C의 §6.12 기하 계약 확정**, 이 문서 §4~7.2, §6.11 | create/step/command/checkpoint/restore, §5 순서 전체 골격, 소비 barrier(C1·C1b·C2·C3·라운드·R10)·follow-up·deferred, 명령 원자성, RNG stream, ID link, registry·tombstone, 본대 port(`portAffinity:none`)·D(N)·논리탄, 손실 단위, 걷는 적 + 접촉 물기, 숫자 게이트, 전멸·승리, BP 최소 view | L2 52개 회귀(기대값 불변) + S1·S2·S3·S7 unit, tick 정렬·단일 drain 불변식, 손실 단위(`hit`/`activation`/DoT/독립 공격), R3 게이트 전멸·C1 전멸(N=1 접촉 치명타 + 같은 tick 스킬 입력·시설·표적형 공격) 시 아군 발동 0·자원 미소비·L2 step 없음, 특수병 사망 후 같은 tick 수동 발동 거절, 전멸+보스 처치 같은 tick → lost, C1 특수병 사망 → R7 발동 없음·비행탄 귀속, 제거 후 피해·복구·`retire` 귀속, FOLLOW_MAX 초과 + 종료(deferred 폐기 기록), bossDown → offer(deferred 보존 → choose 후 실행), 복합 명령 일부 거절·개별 유효/조합 초과 거절 시 digest 불변(트랜잭션 복귀), 구간 변경 직전 deferred 폐기, R10 적용 중 새 사실 → pendingFacts → checkpoint → 복구, 사건 발동(사망·retire 같은 step, FOLLOW_MAX 초과 후 복구), `portAffinity:none` 상태 선택 일관성, checkpoint 직후 복구, 회복 hostile 거절·적 진영 friendly 회복·재생, 동일 seed digest·중간 복구·교차 세션, 비교 fixture(구 엔진 대비 대표 1구간 병력·처치 추세 기록, 동일성 요구 없음), 제품 미연결 | 런타임 API 문서, 불변식 시험 목록, 성능 초기 측정(§6.12 K 포함) |
| **E05** 엔진 — 도메인 통합 | 위 도메인 모듈 전체, `battle/facilities.js`, modifier 기여점 | E04, E03-B 매핑 | §7 전부: 파이프라인 단계표(경감·회피·회복 기여점), 특수병·영웅·지원, 위험물·장애물·상자, 적·정예·보스 AI·패턴·예고, healer 등 진영 내 회복, 시설 8종, mode hook·명령, 보스 budget 제거 | 기능군별 시나리오 unit, 경감·회피·게이트 경계 fixture(게이트 연산이 경감을 거치지 않음), 공정 예고 회피 가능성(판정 형상 = 예고 형상), 모드 hook fixture(G 구현 금지), 구 엔진 비교 harness(시험 전용)로 차이 대장 실측 갱신 | 차이 대장 실측판, 미표현 반환 목록 |
| **E06** 엔진 — 콘텐츠 전수 이관 | `catalog/battle-*.js`(도메인·L2 product 데이터), `content.js`(변형 생성·admission 예산) | E05, E03-B 콘텐츠 인벤토리 | 무기·탄종·영웅·특수병·지원·적·정예·보스·패턴·위험물·시설·카드·탄 효과·유물·변이·시너지 정의, provisional 대장 | 인벤토리 커버리지 시험(등록 ID 전부 조립·실행 가능), ID 분기 정적 검사, 신규 합성 ID 실행, admission 예산 위반 거절 | 생산 catalog, `CD-PROVISIONAL.md` |
| **E07** 엔진/UX — 단일 제품 cutover | 엔진: `core.js`(전투부 삭제·모드 어댑트), `main.js` 판 흐름, `save.js` run 형식, `sw.js` SHELL·버전, `patch.js`, RULES 머리. UX: `render.js`·view 최소 연결 | E06 | 5 모드(캠페인·학습·순찰·무한·방어) 신규 런타임 단일 진입, 레거시 B01~05·`combat-*` 삭제, BP view·cue, run checkpoint, 자동·위임 경계 유지, 신규 기준선 캡처(rulesVersion) | core import·부팅, 모드별 시작→종료 Node 봇, 390×844 모바일 화면·콘솔, 구 테스트 중 신규 계약 대상은 승인 대장 기준으로 신규 시험 대체 명시(삭제·고정값 조정 금지), 고정 oracle 불변 확인 | 새 기준 SHA, 삭제 목록, 기준선 |
| **E08** 테스트/총괄 — 독립 검증·AR 인계 | `tests/`, 검증 문서 | E07 정확한 head | §14 전부 | 요구사항 전수 추적(85+37+콘텐츠), 5 모드 실제 플레이, 저장·복구·결정론, 모바일 성능·admission, P0/P1=0 | 신규 전투 계약, G/M/N/P/A/U 인계, AR 재개 승인 요청 |

- **병렬:** E06 데이터 준비는 E05와 병행할 수 있지만, 같은 파일을 동시에 고치지 않는다.
- **비교 harness:** 구 엔진 비교 harness는 테스트 경로 전용이며, E07 이후 제품 import 그래프에서 배제한다(시험으로 고정).
- **영구 이중 엔진, `squad-v2`, 장기 통합 브랜치는 만들지 않는다.**

## 14. 검증 설계
| 축 | 기준 | 증거 |
|---|---|---|
| 기존 기능·계약 보존 | E03-B 매핑의 "유지"·"흡수" 행이 신규 owner에서 실행되는가 | 행별 시나리오 시험, 실제 플레이 marker |
| 승인된 의도적 변경 | 차이 대장의 각 행이 승인됐고 신규 기대값이 재현되는가 | 대장(구 → 신, 이유, 영향, 승인, fixture) |
| 신규 엔진 결정론 | §10 시험 | digest 고정 시험 |
| 정상 플레이·종료 | 5 모드 시작·진행·종료·결과, 막힘 없음 | 봇 + 실제 플레이 |
| 모바일 성능 | 대표 조합 p95 step+drain ≤ 4 ms, admission 최악 조합 ≤ 8 ms(390×844, CPU 4× 제한 브라우저 기준). 실기는 가능하면 측정, 없으면 한계 기록(provisional 목표, E04 실측 후 총괄 확정). FOLLOW_MAX 초과 경로와 §6.12 하위 형상 수 K도 측정 대상 | perf 보고 |
| 신규 저장·복구 | 중간·offer·arena 복구, identity 불일치 거절, 미소비 이벤트 checkpoint 거절, tombstone·deferred 보존 | unit·브라우저 |
| 피격 형상·예고 기하 | 판정 형상과 예고 범위가 같은 세계좌표 계약을 쓰는가, 하위 형상 다중 적중 1회, 경계 정확도 | 기하 unit, 디버그 overlay 캡처, 390×844 실제 회피 플레이(E05·E07) |

- **oracle 정책:**
  - `c8e037a` oracle과 기존 해시는 동결 증거로 유지한다. 신규 엔진의 합격 기준으로 쓰지 않는다.
  - 비교는 추세와 차이 원인 확인용이다. 차이마다 대장 행이나 결함 중 하나로 분류한다.
- **새 기대값의 조건:** 승인된 대장과 재현 fixture를 함께 둔다. 기존 시험을 수정해서 통과시키지 않는다. 기능을 비워 합격시키지 않는다.

## 15. 사용자 결정과 미결
**사용자 결정 (2026-12-12, #303 검토 댓글 — 정본. v1 권고보다 우선)**
| ID | 결정 | 설계 반영 |
|---|---|---|
| D-E03-1 | 본대 저격총은 발사 시 제한 범위 표적 조준 + 고속 직진, 발사 후 유도 금지. 일반 총기는 전방 고정. 기존 L2 homing 구현은 보존하고 특수 중화기 제한 유도 허용. 전용 저격총도 고속 직진이 기본 후보이며 완전 유도 적용은 별도 콘텐츠 결정. 제품 표현은 고속 projectile 우선. 탄속·각도·사거리 provisional | §6.3, §6.9 |
| D-E03-2 | 기존 healer 유지. 적이 자기 진영을 회복하는 것은 허용(기존 "적 회복 없음"은 아군이 적을 회복하는 탄이 없다는 뜻). friendly + circle + hp heal, duration/interval/group 재생, source-anchor 펄스, stat 강화로 표현. 별도 회복 엔진·투사체 불필요. 자기 포함·중첩·대상 자격은 기존 동작 매핑과 데이터로. 보스 회복 여부는 콘텐츠 정책 | §6.5 회복 정책, §7.4 |
| D-E03-3 | 단일 원 강제 통일 미승인. 일반 적은 단일 원 기본, 분대·대형 보스·시설은 복수 원 등 최소 대안을 E03-C에서 비교하고 E04 전에 계약 확정. 개체당 HP/port/상태/ID 하나, 하위 원 다중 적중 시 중복 피해 금지. 단일 원 경계 오차 검토. 세계좌표 피격체·예고 기하를 BP/render가 공유, 디버그 overlay·실제 모바일 회피 검증. 병사 수만큼 피격체 생성 금지. 복수 원 개수·성능은 검증 후 확정, 구현 승인 아님 | §6.12, S1 |
| D-E03-4 | 적은 HP + 방어 4분류/5×4, 아군 본대는 병력 N + 피해 경감/회피(BS 도메인 정책). 별도 L2 장갑/AP/방탄 스탯 없음. 기존 성장 효과는 회피·경감·회복 기여점으로 매핑, 수치·상한·합성은 CD-BAL. 물리 회피와 확률 무효 구분. 게이트 연산은 전투 경감과 분리, 게이트 전용 성장 효과는 전수 확인·대장. 본대에 적 방어 상성을 중복 적용하지 않음(시설·기타 port는 별도 정책) | §6.3, §6.5, §7.1, S7 |
| D-E03-5 | S6 미도입. 방어 유형 변환은 단순 `setDefense(id,type)` 후보만 검토, E03-B 근거 시 E03-C 채택/보류. 상태효과 기반 중첩·자동 복귀·우선순위 금지. 채택 시 4분류·동일 ID/HP/slot·적중 시 조회·DoT snapshot·저장 복구·phase 순서 시험. 표식 등 기존 가치 임의 치환 금지. 잠복 폭발 전용은 피격 자격 문제로 별도 반환 | §6.11 S6 철회·S8, §7.4 |
| D-E03-6 | 단발 대량 손실 임계치 정책 유지(개별 특수병 HP 없음). 지속·소량 피해와 보스·강력한 단발 공격의 차별화 가치 인정. 15%/최소 3명·사망 확률 provisional. `slam` 같은 기술명 분기 대신 데이터 위협 특성과 일반 임계치. 산탄·다중 원·연쇄·DoT·같은 tick 독립 공격의 집계 의미 확정. 선형/누적 모델로 강제 전환 안 함 | §7.1 손실 단위, §7.2 |

**총괄 판단 항목 (E03-C)**
- §6.12 피격 형상 대안 선택(권고 B 복수 원)과 S1 계약·버전·시험 확정, `inLine`·`inCone` 경계 오차 수정 여부. E04 착수 전 필수.
- S2·S3·S7(v3: `portAffinity`·`hitId` 포함) 착수 승인과 L2 state·rules v6 bump(S1이 상태를 바꾸면 v6에 합침).
- 사건 발동 방식(§6.13 임시 source, 승인된 별도 사건 API 대신)과 사건 예산.
- S8 `setDefense` 채택/보류(E03-B 근거 기준).
- BattleContent 2-catalog 구조.
- FOLLOW_MAX=4(provisional)와 deferred·종료 정책(§4.4). 초과 연쇄는 다음 라이브 tick, 종료 시 폐기·기록. 실측 후 확정.
- L2 `contact` 반응 제품 금지.
- 시설 port 상성 정책 기본값(`portAffinity:none`, provisional; `l2`는 필요 콘텐츠만 별도 승인).
- 성능 목표 provisional.
- 이 결정과 맞지 않던 상위 문서 문구(TOBE-COMBAT, COMBAT-TRANSITION, L2 계약 §0)에 반영 메모를 넣었다(§17). 원문 전면 개정이 필요하면 E03-C에서 정리한다.

**알려진 한계**
- 85 기능 개별 표현 가능성은 E03-B 이후 확정한다.
- E03-B 판정 대상: 대기 window 중 행동하는 적 처리, 잠복 피격 자격, 카운터 기반 발동(소총 4번째 일제 ×2), 양 진영 환경 폭발 귀속, healer의 자기·보스 포함 여부, 게이트 전용 성장 효과, 콘텐츠별 피격 형상과 몸체 접촉 기하 차이.
- 실기 성능은 미측정이다.

## 16. E03-B 인수 계약 요약
상세는 [CD-E03-MAPPING-CONTRACT](CD-E03-MAPPING-CONTRACT.md)에 있다. 여기서는 고정 사항만 요약한다.
- **입력:** 이 문서의 목표 모듈 코드(§2.2), 상태 정본(§3), tick 단계(§5), 규칙 유형 코드, 판정 등급, 반환 기준.
- **산출:**
  - 85 기능 행 + 37 묶음 + 실제 콘텐츠 인벤토리.
  - 각 행: 신규 owner, 규칙 유형, 상태, 단계, L2 요소, 판정, 시험, E 단계.
  - 차이 대장 후보 `CD-DIFF-LEDGER.md`.
  - v2 추가 산출(§15 결정 반영): 공격 콘텐츠별 `lossUnit`·`threat` 후보, 방어 성장 효과 → 경감·회피·회복 기여점 매핑, 게이트 전용 성장 효과 목록, healer류의 자기·보스 포함 여부, 콘텐츠별 피격 형상과 몸체 접촉 기하 차이 표(§6.12 대안 비교의 입력).
- **판정 코드:** 유지 / 흡수 / L2 대체 / 승인 변경 / 이관(외부 owner·게이트) / 삭제(대체 완료) / 반환(표현 불가·충돌).
- **금지:** 독자적 신규 규칙이나 L2 기능 확정, 수치 확정, 기존 기능 임의 삭제.

## 17. #303 검토 반영 추적
### 17.1 1차 검토 (v2)
검토 head `4750453142ab05e04b2fd82844d655ebb33fc7e7`의 P1 6건과 사용자 결정의 반영 위치다. 이 반영도 정적 설계이며 런타임 PASS가 아니다.

| 검토 항목 | 확인한 근거 | 반영 | 남은 일·담당 |
|---|---|---|---|
| P1-1 정책 충돌, 아군 port 상성·회복 소비 누락 | `engine.js` 320–323 피해에 상성 곱셈 후 port 이벤트, 247–273 `heal` 별도 발행, `contracts.js` 167 회복 hostile 거절 | §6.3 본대 상성 미적용, §6.5 port·heal 분배표와 회복 정책, §7.1, S7 `raw`·`at`(v3에서 `portAffinity`로 대체, §17.2 R2). 매핑 계약 §4·§6, TOBE-COMBAT, COMBAT-TRANSITION, L2 계약 §0에 결정 메모 | 회복 hostile 거절·적 진영 회복·재생·경감/회피/게이트 경계 fixture는 E04·E05(§13) |
| P1-2 피격체·예고·사거리 공통 기하 미확정 | `geometry.js` `inLine` 축별 r 확장(모서리 과잉), `inCone` 중심 각도 기준(가장자리 누락), sweep·grid 단일 r 전제 | §6.12 신설(원칙, 오차 표, 대안 A/B/C 비교, 확정 항목, fixture), S1을 §6.12에 연동, §14 기하 검증 축 | 대안 선택·S1 계약·버전은 E03-C, E04 착수 전 |
| P1-3 전멸·사망 특수병 source 발동 중지 | `autoFire`는 `alive`만 보고 `hittable`을 보지 않음(684–699), `setHittable`은 grid만 갱신(764), `remove`는 source 종속 예약 halt(`haltActsOf`) | §5 C1 전멸 시 R7~R9 건너뜀·L2 동결, §6.5 전멸·특수병 사망·호위 처리, §4.2-6 종료 뒤 미해소, `setHittable` 방식 폐기 | C1/R7 경계·전멸+보스 처치·사망 특수병 예약 fixture는 E04 |
| P1-4 손실 집계 단위와 소비 순서 불일치 | port 이벤트에 act·root 없음(247–273), 상태 tick은 `act:null`(408) | §5 소비 barrier 규칙, §7.1 손실 단위(`lossUnit` hit/activation, DoT, 독립 공격), §7.2 `threat` 데이터, S7 `act`·`root` | 단위별 fixture는 E04, 콘텐츠별 `lossUnit`·`threat` 지정은 E03-B/E06 |
| P1-5 source 귀속·drain 계약과 실제 API 불일치 | emit은 tick만 보강(178), `retire`만 label을 실음(734), snapshot은 이벤트 버퍼를 검사하지 않음 | §6.7 registry + bounded tombstone, §6.5 `retire`는 해제 신호만, §6.8 이중 집계 금지, §4.4 checkpoint 조건 | 제거 후 피해·복구·은퇴·동일 label fixture는 E04 |
| P1-6 hook·command·checkpoint 원자성과 종료 경계 | v1 §4.3(라운드에서 hook)과 §5 R10(hook) 충돌 | §4.3 명령 phase·원자성·hook은 R10에서만, §4.4 종료·offer·checkpoint 경계 표, §5 R10 순서 | FOLLOW_MAX 초과+종료, bossDown→offer, 복합 명령 일부 거절, checkpoint 직후 복구 fixture는 E04 |
| D-E03-1~6 | 검토 댓글의 사용자 결정 | §15 결정 표(정본)와 각 반영 절 | — |

### 17.2 재검토 v2 (v3)
검토 head `53c85c19352859f2ad96abeda28e1bdaf4437aa7`의 R1~R5다.

| 항목 | 확인한 근거 | 반영 | 남은 일·담당 |
|---|---|---|---|
| R1 R6 아군 발동이 C1 전멸 검사보다 빠름 | v2 §5에서 R6가 접촉 → 시설 → 스킬 → 표적형을 한 번에 실행한 뒤 C1. legacy는 05 뒤 `wiped`면 06·07 생략 | §5 R6를 R6a(사건·접촉) → C1 → R6b(아군 수동, C1 결과로 재필터, 성공 시에만 자원 소비) → C1b로 분리. R3 게이트 전멸 즉시 R10. 적 투사체·장판의 순서 차이는 대장 후보로 명시 | fixture는 §13 E04 |
| R2 `raw` 소비와 상태 선택 기준 불일치 | `strongest`(211–229)·`addStatus` refresh(349–360)·`tickStatuses`(399–409)가 상성 후 `amt` 사용 | S7을 spawn `portAffinity`(port 필수, `none`/`l2`)로 바꿔 선택·저장·이벤트·원장을 한 유효값으로. `raw` 폐기. 기본 `l2`라 기존 기대값 불변 | E03-C 승인, E04 구현·fixture |
| R3 root 정책 소유·한 적중 다중 효과 | rider·onHit가 같은 `hitTarget`에서 여러 port 이벤트 생성(551–560) | §7.1 정책 소유자 = root 능력, 후속 `inherit`/`own`, 단위 키 `hitId`/`root`, DoT는 부여 능력 정책, 대표 provenance. S7에 `hitId`. §6.12 중복 금지를 하위 원 중복 제거로 한정 | 콘텐츠별 지정은 E03-B/E06 |
| R4 사망 행동 주체·deferred 귀속 수명 | `activate`는 살아 있는 source 요구(775–792), 처치 개체는 step 정리에서 제거, 같은 step `retire` 가능 | §6.13 사건 payload 캡처 + typed 임시 source(spawn→activate→remove), 사건 능력 admission(source 종속 예약 금지), 예산, deferred는 자기완결 payload. barrier는 drain 완료로 끝남(§5) | 귀속·양 진영은 E03-B, E03-C 방식 승인 |
| R5 복합 명령 누적 검증·구간 전환 | v2 §4.3이 기존 facts로 일괄 검사 | §4.3 트랜잭션(저장점 → 누적 상태로 순차 검증·적용 → 실패 시 도메인·L2 복귀, digest 불변). epoch로 이전 구간 deferred 폐기·기록, R10·command 중 새 사실은 `pendingFacts`(checkpoint 포함) | fixture는 §13 E04 |
