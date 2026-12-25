# CD-E03-A — 신규 전투 시스템 아키텍처 상세 설계

> **2026-12-14 사용자 재결정(#375, 검증 중):** 본대는 SMG·Shotgun·Rifle 3종이며 모두 전방 직진, 무유도·자동조준 없음. #303 D-E03-1 중 본대 저격총 제한 조준 정책을 대체한다. 전용 저격총/중화기·5×4 상성·공통 L2 규칙은 유지한다. 저장/공급 키 `rifle` / `shotgun` / `marksman` → 전투 ID `bweapon:smg` / `bweapon:shotgun` / `bweapon:rifle`; 이전 구현/증거의 문자열은 역사적 ID로 해석한다. 정본: [CD-BODY-WEAPON-RESTORE](CD-BODY-WEAPON-RESTORE.md).

2026-12-12 / 설계 총괄(E03-A·E03-C) / **E03-C 설계 동결본 — 제품 코드·콘텐츠·수치·버전 변경 없음.** E04는 이 문서와 [CD-E03-C-HANDOFF](CD-E03-C-HANDOFF.md)를 기준으로 착수한다(착수·머지는 사용자 승인).

- 기준 main `e83be182cb79b2480b5c744bf5b17971da1c764a`(#301 머지). 인수팩 [#302](https://github.com/Ssuuks/Webpages/pull/302) head `e1808e37aee521498abcf3c546594cb3d9ccf6bb`의 `squad/work/combat-design/CD-E03-INPUT.md`(미머지, 이하 "인수팩"). 이 문서의 착수 시점에도 최신 main은 기준 SHA와 같았다.
- L2: #297 merge `274c30c770deaa1651fb12dda15a6ccd7c863df0`. rules/state 5, schema 4. 계약은 [CD-E01-L2-CONTRACT](CD-E01-L2-CONTRACT.md), 인계는 [CD-E01-HANDOFF](CD-E01-HANDOFF.md) §5~6을 따른다.
- 고정 oracle은 #280 `c8e037a9b3da520f09ee154a573154ffab7cd5df`이며 변경하지 않는다. #276 `852774c98665797137cc8087a9433403dfa4b3c1`은 분석 전용으로 동결한다.
- 상위 정본: [COMBAT-TRANSITION](COMBAT-TRANSITION.md) §2 및 §5.3 D01~08, [TOBE-COMBAT](TOBE-COMBAT.md), [AR-ARCHITECTURE](../base-remaster/br-c-functional-analysis/AR-ARCHITECTURE.md).
- 부속: [CD-E03-MAPPING-CONTRACT](CD-E03-MAPPING-CONTRACT.md)는 E03-B 기능 매핑 인수 계약이다.
- **v4 E03-C(2026-12-12):** 기준 main `5f5cca8588eb198f8d0e9aeca414cefa1a29e1f0`(#306 머지). #303 v3과 #306 매핑·사용자 후속 결정을 통합해 동결했다. S1 피격 형상 확정(§6.12), S2·S3·S7·S8 확정(§6.11·§6.14), 드럼·잠복·healer·원소 정합(§6.5·§6.13·§7.4), E04~08 인수(§13). 추적은 §17.3.
- **v4.1 E03-C 보완(2026-12-12):** #308 사용자 후속 결정(병력별 실제 논리탄 수·대형 폭 도로 1/3·혼성 4티어 표현)을 §6.15에 반영했다. 추가 L2 보완은 S9 `volley.lane` 하나(rules 6에 포함, state 변화 없음)다. 추적은 §17.3 P1-11·P1-12.
- **v4.2(2026-12-12):** 사용자 정정("고치되 비용이 폭증하는 방식만 피한다")에 따라 v4.1에서 후보로 둔 것 가운데 구 제품 방식을 옮겨 쓰면 되는 것을 확정했다 — 탄수 단계 표(구 `volleySize` 10단계), 탄당 공격력 기본 분할, `lane` 출발값, 폭 상한 모든 판 1.4(1회차/2회차 분기 제거), 4티어·환산비, 구 혼성 대형 알고리즘 이관(감소·최대 티어 이후 포함), 탄 외형·발사 시차. 남긴 항목과 비용 이유는 §6.15 7), 1회차 영향 판단은 §6.15 8).
- **v4.3(2026-12-12):** [#308 독립 재검토](https://github.com/Ssuuks/Webpages/pull/308#issuecomment-7648655723)(HOLD, P1 3·P2 2)를 반영했다 — 탄수 교체 시점(R9′·R9 각 최대 1회)과 큐의 역할 slot 해석·형상 시점·연발 제한, S9 폭 읽는 시점과 데이터 범위, 탄당 공격력 독립 조립(감소 금지, 구 분할은 비교용), 탄 모양 renderer 전용 배분, E07 혼성 대형 수용 기준. 추적은 §17.3 P1-13~15.
- **v3(2026-12-12):** [#303 재검토 v2](https://github.com/Ssuuks/Webpages/pull/303#issuecomment-7646560838)(HOLD, P1 R1~R5)를 반영했다(§17.2).
- **v2(2026-12-12):** [#303 독립 설계 검토](https://github.com/Ssuuks/Webpages/pull/303#issuecomment-7646140545)(HOLD, P1 6건)와 그 안의 사용자 결정 D-E03-1~6을 반영했다. 사용자 결정은 §15가 정본이며 v1 권고보다 우선한다. 반영 추적은 §17에 있다.

## 0. 결론 — 핵심 질문에 대한 판정

**기존 게임 구조를 유지하면서 B01~05를 신규 L2 기반 전투 시스템으로 완전히 대체할 수 있는가? → 가능하다. 단, 아래 세 가지를 조건으로 한다.**

1. **L2 최소 보완이 필요하다** (§6.11).
   - 필수 5건(E03-C 확정): S1 피격 형상(복수 원, §6.12), S2 `setAbilities`, S3 slot rider(탑재 효과), S7 이벤트 provenance와 port 상성 정책, S8 `setDefense`(§6.14). L2 state·rules 6으로 한 번에 올린다.
   - 보완 1건(v4.1): S9 평행 발사 폭 `volley.lane`(§6.15). rules 6에 함께 넣고 상태 필드는 없다.
   - 조건부 2건: S4 slot 조회, S5 세션 예약 상한 인자. S6 피해 수신 보정은 철회했다(D-E03-5).
   - 필수 보완이 없으면 다음을 표현할 수 없다: 병력에 따른 분대 크기, 무기·탄종·카드 교체, 무한모드 탄 효과 조합, 논리 공격 단위의 손실·사망 판정, source 제거 뒤 귀속, 본대의 상성 미적용, 잠복·보스 phase의 방어 유형 전환. 대안인 source 재생성은 쿨다운·상태·귀속을 잃으므로 금지한다.
2. **판정 경계를 지킨다.**
   - L2가 모든 공격 판정의 단일 권위다. 여기에 속하는 것: HP 피해·회복과 port 요청량, 상태, 위치 변경, 처형, 투사체·영역.
   - 이동, 몸체 접촉 감지, 게이트 산술, 획득·보상, AI·예고, 병력·내구 장부와 그 경감·회피 정책은 도메인 owner가 맡는다.
   - 몸체 접촉은 도메인이 감지하고, 효과는 L2 수동 발동으로 적용한다(§6.10). 따라서 같은 일을 두 판정기가 하지 않는다.
   - 피격 형상과 예고 기하는 엔진의 세계좌표 계약 하나를 판정·화면·디버그가 공유한다(§6.12).
3. **기존 기능의 변경은 대장으로만 처리한다.**
   - 기존 기능의 변경은 승인된 TO-BE 구조(5×4·탄별 피해·본대 무유도·보스 budget 폐지·분대/특수병/영웅 HP 없음·시설 내구 장부)와 이 문서 §15 사용자 결정의 차이 대장으로만 처리한다.
   - 기존 수치는 provisional 데이터로 이식한다(§11). 최종 밸런스는 CD-BAL이다.

E03-B가 실제 85 기능, 추가 37 묶음, 콘텐츠 인벤토리를 매핑하면서 이 문서로 표현할 수 없는 항목을 찾으면 [매핑 계약 §6](CD-E03-MAPPING-CONTRACT.md#6-총괄-반환-기준)으로 반환한다. 총괄은 그 실제 누락을 근거로 이 설계를 보완한다. **E03-C(v4):** #306의 반환 8건(모두 G01 피격 형상)은 S1 확정(§6.12)으로 해소했고, 새 반환은 없다.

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
session.step(input)                        // input {dir, tx, skill?:boolean, autoSkill?:boolean} — 수동은 그대로, 옵트인 자동만 추가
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
R5  forces  BA: 영웅 charge 누적, 입력 skill → 수동 스킬 큐(charge·cd는 도메인 판정, 소비는 R6b 발동 성공 시), 도메인 표적형 source의 표적 선택 → 큐(항목은 ability ID가 아니라 역할 slot, §6.15 1)).
            BD: 시설 비공격(종탑·의무실 회복, 보급 스케줄), 시설 표적·발동 큐.
R6a threat  deferred[](현재 epoch, 사건 발동 §6.13) → 접촉 발동(§6.10). 위협 쪽 발동만 실행한다.
C1  barrier drain → 분배(§6.5, 손실 단위 처리 §7.1) → 전멸·특수병 사망·호위 판정 → 사망 source remove.
            전멸이면 R6b·R7·C2·R8·R9를 건너뛰고 R10으로 간다.
            아니면 R9′ 유효 전력 재주입(살아남은 N·명단 기준).
R6b allied  아군 수동 발동: 시설 → 스킬 → 표적형(source id 순). R5에서 만든 큐를 C1 결과로 다시 거른다
            (제거된 source·자원 부족·사거리 밖은 발동하지 않고 자원도 소비하지 않음). 큐의 역할 slot은 R9′ 교체 뒤의 현재 ability로 풀어 그 profile 기준으로 재검사한다.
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
  - 한 발동의 실제 논리탄 수는 병력 N의 탄수 단계로 정하고, 탄은 대형 폭 안에서 평행하게 나간다(§6.15, v4.1). L2는 탄수로 피해를 나누지 않는다. 탄수와 탄당 공격력은 BA가 따로 조립하고, 탄당 공격력은 N에 대해 감소하지 않는다(v4.3).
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
  - 본대 profile은 여기에 **탄수 단계** 축(`volley.count`만 다름, 구 `volleySize` 10단계, v4.2 확정)을 더한다. BA가 N으로 단계를 고르고 S2 `from` 교체로 바꾼다(§6.15).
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
| `port{mode:'damage'}` | 시설(피격 가능으로 승인된 것만, E03-C 기본은 `hittable:false`) | BD 내구 장부(흡수·파손·`fac_break`). 상성 정책은 시설 정의 데이터가 spawn `portAffinity`로 정한다: `none`(provisional 기본, 구 시설 피해에는 상성이 없었다) \| `l2`(필요 콘텐츠만 별도 승인) |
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
  - **E03-C 확정:** #306 결정대로 L2 `friendly` 원형 회복을 그대로 쓴다. `friendly`는 시전자 자신과 범위 안 같은 진영 hp 몸체(보스·적 진영 장애물 포함)를 대상으로 한다. 구 healer의 자기 제외·보스 제외(사각 ±3, `o !== f`, 보스는 목록 밖)와 다른 점은 DL06 승인 차이다. 엔진 filter나 marker status를 추가하지 않는다. 회복량·주기·범위·중첩은 E06 콘텐츠 데이터로 조정한다(자기 회복이 과하면 회복량·주기로 맞춘다).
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
  - 보스 몸통·내려찍기·일제사격·돌진·광역의 구 기하는 S1 복수 원과 L2 circle/line/cone 모양으로 표현한다(E03-C, §6.12). 새 기하 규칙은 만들지 않는다.

### 6.11 L2 최소 API 보완 (CD-E04에서 구현, L2 재개발 아님)
**E03-C 확정(2026-12-12):** 필수 5건 S1·S2·S3·S7·S8을 채택한다. v4.1에서 S9 `volley.lane`(§6.15)을 같은 rules 6 묶음에 더한다(상태 필드 없음). S4·S5는 조건부, S6은 철회 상태를 유지한다. 필수 5건의 상태·규칙 변경은 한 번에 묶어 **L2 state 6 / rules 6**(schema 4 유지)으로 올린다. 상세 계약은 S1이 §6.12, 나머지가 §6.14다.

| ID | 필요 | 계약 요약(정본 절) | 버전 | 시험 |
|---|---|---|---|---|
| **S1** 피격 형상 | 필수 | 개체 `sh`(null=단일 원, 2~8 오프셋 원), spawn `r`/`circles` 중 하나, `setShape(id, {r}\|{circles})`, `rowCircles` 공통 생성, `reach`/`near` 거리, 개체 단위 중복 제거, `inLine` 정확 판정, `inCone` 현행 유지, 상한 K 8·세션 256(§6.12) | state 6 | §6.12-12, HANDOFF §6.3 |
| **S2** `setAbilities` | 필수 | 전체 검증 후 원자적 교체, 유지·`from` 상속·신규·제거 규칙, 역할 slot 표, 제거 능력의 source 종속 예약 halt·반환, HP·port·상태·id 불변(§6.14.1) | state 6(slot `rd`) | HANDOFF §6.3 |
| **S3** slot rider | 필수 | slot `riders`(l2effect ≤ 8, 중복 금지, trigger hit/kill), 실행 순서 능력 효과 → rider(slot 순), 발동 시 snapshot, 직접·연쇄 적중에만 적용(§6.14.2) | **state 6, rules 6** | HANDOFF §6.3 |
| **S7** 이벤트 provenance·port 상성 정책 | 필수 | spawn `portAffinity`(port 필수 `none`/`l2`, hp 금지), 이벤트 `act`·`root`·`hitId`(별도 카운터), 상태 tick은 null·`cause:'status'`(§6.14.3) | state 6, rules 6 | 기존 52 unit 기대값 불변 + HANDOFF §6.3 |
| **S8** `setDefense(id, type)` | **필수(E03-C 채택)** | 4분류만, 같은 id·HP·port·slot·상태·형상 유지, 직접 적중은 적중 시점 유형, 기존 DoT는 부여 시 snapshot 유지, 저장·복구, 보스 phase·잠복에 사용(§6.14.4) | state 6(기존 `defense` 필드 재사용, 필드 추가 없음) | HANDOFF §6.3 |
| **S9** 평행 발사 폭 | 필수(v4.1) | ability `volley.lane = {from:'body'\|'fixed', half?, pad, jitter}`, 탄 생성 시점 source 좌우 끝 기준 평행 원점, 키·범위 고정(`jitter` 0~1), `act.id` 기반 결정론 흔들림, projectile·`forward`/`target`만, `spreadDeg`와 배타(§6.15) | rules 6(상태 없음) | HANDOFF §6.3 S9 |
| S4 `slots(id)` 조회 | 조건부(E04 측정·UI) | 읽기 전용 `{ability,auto,next,riders}` | 없음 | — |
| S5 `createL2Session({…, limits:{maxPending}})` | 조건부(E08 모바일) | ≤4096 범위에서 제품 예약 상한 하향 | snapshot에 포함 | 상한 거절·복구 |
| ~~S6~~ 피해 수신 보정 stat | **철회**(D-E03-5) | 도입하지 않는다 | — | — |

- **추가하지 않는 것과 이유:**
  - HP setter: 도메인이 HP를 쓰지 않는다.
  - 장갑·방탄·AP·피해 수신 보정 스탯: 본대는 BS 경감·회피 정책, 적은 HP와 5×4 상성으로 밸런스한다(D-E03-4·5).
  - 진영 변경: 필요하면 재생성 대신 별도 승인 대상이다. 현재 사용처는 없다.
  - 공격 분류별 피격 자격(잠복 중 폭발만 맞음 등): #306 결정으로 잠복은 S8 방어 유형 전환(`building`)으로 표현한다. 피격 자격 규칙은 만들지 않는다(DL13).
  - 사각형·캡슐·회전 몸체: 피격 형상은 복수 원(§6.12), 접촉은 도메인 감지(§6.10)다.
  - 차폐·곡사 우회: 벽을 hittable 개체로 두어 표현한다.
  - 중립 진영·양 진영 동시 폭발: 드럼통은 #306 결정으로 "사격 파괴 시 적만 피해, 직접 충돌 시 분대 손실, 근접 오폭 없음"이라 양 진영 동시 폭발이 필요 없다(§6.13). 다른 양 진영 환경 피해 콘텐츠가 확인되면 진영별 사건 2회로 표현하고 대장에 올린다.
  - 원소 상호작용(화염·빙결·부식 상호 반응): 독립 상태 효과만 쓴다(#306 결정, DL14). 상태 간 상호배제 여부는 콘텐츠 결정(P2-05)이며, 채택되면 기존 그룹·`has`·`strongest` 규칙 안에서 데이터로 표현한다. 엔진 규칙은 추가하지 않는다.
- S1~S3·S7·S8은 HANDOFF §5 제약과 #297 테스트를 유지한 채 추가한다. 기존 unit 52개는 기대값 변경 없이 그대로 통과해야 한다. 허용되는 시험 수정은 port spawn에 `portAffinity:'l2'`를 입력으로 보강하는 것 하나뿐이다(§6.14.3).
- **S7 상성 정책을 몸체 속성으로 둔 이유(R2):** v2의 `raw` 동시 발행안은 L2 내부의 상태 선택(`strongest`는 `amt/interval`, `addStatus` refresh는 `amt` 비교, `engine.js` 211–229·349–360)이 상성 후 값으로 이뤄져, `raw`를 소비해도 본대에 상성이 간접 적용됐다. 정책을 spawn 속성으로 고정하면 선택·저장·이벤트·통계가 한 유효값으로 일관된다. 기본 의미(`l2`)는 #297 계약(L2 계약 §4.5 상성, §4.7 port)과 같으므로 기존 시험 기대값은 바뀌지 않는다. `raw` 필드는 두지 않는다.

### 6.12 피격 형상·예고·사거리 공통 기하 계약 (D-E03-3, **E03-C 확정**)
E03-C(2026-12-12)에서 §6.12 대안 중 **B 복수 원**을 채택하고 아래 계약으로 고정한다. E04는 이 절만으로 S1을 구현한다. 수치(K 상한·예산·깊이 계수)는 provisional이며 E04 측정 후 총괄이 확정하지만, 구조와 의미는 바뀌지 않는다. 결정 근거와 검증 기록은 [CD-E03-C-HANDOFF](CD-E03-C-HANDOFF.md) §2.

**원칙(사용자 결정 D-E03-3, 그대로 유지)**
- 단일 원 강제 통일은 하지 않는다. 일반 적은 단일 원이 기본이다. 분대·대형 보스·가늘고 긴 장애물만 복수 원을 쓴다.
- HP·port·상태·ID·slot은 개체당 하나다. 하위 원은 판정 모양일 뿐 별도 개체가 아니다.
- **적중 판정 1회**(한 탄의 한 번 접촉, 한 펄스의 한 대상 적용, instant 1대상, 연쇄 1단계)는 하위 원 몇 개에 걸쳐도 그 개체에 1회만 적용한다. 의도된 산탄 펠릿·연발·펄스 반복·관통·연쇄의 별도 적중은 각각 적용한다.
- 병사 수만큼 피격체를 만들지 않는다. 범용 물리 엔진·회전 형상·캡슐은 만들지 않는다.
- 엔진의 세계좌표 피격 형상과 예고 기하를 BP·render·디버그 overlay가 같은 데이터로 그린다.

**1) 데이터 구조와 변경 API**
- L2 개체 상태에 `sh`를 추가한다. `sh = null`이면 단일 원(현행과 같은 코드 경로), 배열이면 복수 원 `[{x, z, r}]`(2~8개)이다. `x`·`z`는 개체 중심 기준 오프셋(세계 단위, 회전 없음, 화면 +x·+z 축 정렬)이고 `r`은 하위 원 반경이다.
- 개체의 `r`은 계속 존재하며 **경계 반경**이다: 단일이면 그 원의 반경, 복수면 `r = max_i(hypot(x_i, z_i) + r_i)`를 L2가 계산한다. grid·질의·기존 코드가 쓰는 `r`의 의미(모든 판정 영역을 감싸는 반경)는 그대로다.
- `spawn`은 `r`(단일) 또는 `circles`(복수) 중 **정확히 하나**를 받는다. 둘 다 있거나 둘 다 없으면 거절한다. 하위 원 검증: 개수 2~8, 각 `r_i`는 기존 `spawn.r`과 같은 범위, 오프셋 성분은 유한하고 `|x|,|z| ≤ MAX_SHAPE_OFFSET`(16, provisional).
- 변경 API는 하나다: `setShape(id, {r} | {circles})`. 검증은 spawn과 같다. HP·상태·slot·act·위치·`px/pz`는 바꾸지 않고, `gridDirty`만 켠다. 이벤트는 내지 않는다(호출자가 도메인 사실로 기록). 단일 ↔ 복수 전환도 같은 API로 한다. 별도 `setRadius`는 두지 않는다.
- 호출 시점은 L2 step 사이뿐이다(BR 단계에서만 호출, §5). 다음 step의 sweep·영역 판정부터 적용한다. step 안의 판정은 step 시작 시 형상으로 고정된다.
- `entity(id)` 질의는 `r`(경계 반경)과 `circles`(`sh`가 null이면 null, 아니면 오프셋 사본)를 함께 돌려준다. 세계좌표 원은 `x + c.x`, `z + c.z`다.

**2) 단일 원과 복수 원의 선택 기준**
- 기준은 "몸체의 긴 반폭 `hx` ÷ 짧은 반폭 `hz`"다. 1.25 이하이면 단일 원(`r = hx`), 그보다 길면 복수 원이다.
- 복수 원 배치는 공통 순수 함수 하나로만 만든다: `rowCircles(hx, hz, kMax)`(L2 `geometry.js` export, BC·BS·BP가 같은 함수를 쓴다).
  - `hz > hx`이면 축을 바꿔 계산한다(세로로 긴 몸체).
  - `k = 1 + ceil(2·(hx/hz − 1))`, `k > kMax`이면 `k = kMax`. `ρ = max(hz, 2·hx/(k+1))`. 중심 `c_i = −hx + ρ + i·s`, `s = (2hx − 2ρ)/(k − 1)`, 모두 같은 반경 `ρ`, 같은 줄.
  - 보장: 좌우 끝은 정확히 `±hx`, 원 간격 `s ≤ ρ`(이음매 높이 ≥ 0.87ρ ≥ 0.87·hz), 중앙 깊이 ≥ `hz`.
- **콘텐츠 종류별 기본값**(BC admission이 개수 상한을 강제):

| 몸체 | 형상 | 산출 | 상한 |
|---|---|---|---|
| 분대(본대) | (v4.2) `R` 상한은 도로 유효 폭 1/3 안의 1.4, 모든 판 같음(§6.15 3)). `rowCircles(H, 0.55·R, 3)`. `H = hitHalf(R) = min(R − 0.12, 0.34 + 1.5·(R − 0.53))`, `R = radiusWithCap(N, cap)` | 구 직사각 판정(폭 ±H, 깊이 ±0.55R)을 근사. N=1은 단일 원(r 0.34), N 2~3은 2원, N≥4는 3원, R 2.4에서 ρ 1.32·중심 0·±0.96 | 3 |
| 동반 source(영웅·특수병·지원) | 피격체 아님(`hittable:false`, 분대가 피격) | — | — |
| 일반 적(grunt·runner·spit 등) | 단일 원, `r = FOE_BASE.r` 데이터 | 현행 | 1 |
| 대형 적(brute·cart 등) | 단일 원이 기본. 외형 비율이 1.25를 넘는 것만 `rowCircles` | E06 인벤토리에서 지정 | 4 |
| 보스 | `rowCircles(BOSS_HIT 1.8, depth, 4)`, depth는 보스 데이터(기본 0.8, provisional) | 4원, 중심 ±0.33·±1.0, ρ 0.8 | 4 |
| 장애물(벽·문·상자·철창·드럼) | 폭 `(x1 − x0)/2`, 깊이 데이터로 `rowCircles(…, 4)` | 폭이 짧으면 단일 원 | 4 |
| 시설 8종 | 기본 **피격체 아님**(`hittable:false`). 내구는 BD 흡수·돌파 장부(§7.5)로만 줄어든다 | 콘텐츠 결정으로 피격 가능해지는 시설만 부품 anchor 기준 복수 원 | 2 |
| 게이트(숫자 칸) | port 몸체, 칸 폭으로 `rowCircles` | 칸마다 개체 하나 | 4 |

- 몸체 접촉(§6.10)은 도메인 구 기하(분대 직사각·grace 0.12, 적 타원 등)를 유지한다. 공격 피격 형상과 접촉 기하의 차이는 의도적 차이이며 [차이 대장 DL07](CD-DIFF-LEDGER.md)로 관리한다.

**3) 공간 grid·broadphase**
- 변경 없음. grid는 개체 중심과 경계 반경 `r`로 넣고(현행 `createGrid` cell 4, maxCells 256, 직전–현재 위치 sweep 상자 포함), 후보 목록을 만든다. 하위 원 판정은 후보에 대해서만 한다.
- grid 셀 수 한도를 넘는 대형 몸체는 없다(경계 반경 ≤ 2.6 수준). 넘는 정의는 BC admission에서 거절한다.

**4) 투사체 sweep과 첫 접촉**
- 단일 원 개체: 현행 `sweepCircle` 그대로.
- 복수 원 개체: 하위 원마다 세계 중심을 직전 위치 `(px + c.x, pz + c.z)`에서 현재 위치 `(x + c.x, z + c.z)`로 움직여 같은 `sweepCircle`(반경 = 투사체 반경 + `c.r`)로 진입 시각을 구하고, **최소 진입 시각 하나를 그 개체의 진입 시각**으로 쓴다. 개체당 접촉 후보는 1개다.
- 같은 투사체의 개체 간 처리 순서는 현행대로 진입 시각, 동률이면 개체 id다.
- 같은 투사체가 이미 맞은 개체(`pr.hits`)는 다시 맞지 않는다. 하위 원이 달라도 같다.

**5) 영역 판정(원·직선·부채꼴·연쇄)**
- 공통: 개체의 하위 원 중 **하나라도** 판정을 만족하면 그 개체가 대상이다. 대상 목록에는 개체가 한 번만 들어간다.
- `circle`: 하위 원마다 현행 `inCircle`(중심 거리 ≤ R + r_i). 정확하다.
- `line`: **정확한 원–직사각형 판정으로 교체한다**(E04). 직사각형 지역좌표로 `du = max(0, −u, u − L)`, `dv = max(0, |v| − W/2)`, `du² + dv² ≤ r_i²`. 현행 축별 확장의 모서리 과잉(최대 r(√2 − 1))을 없앤다. E03-C에서 이 교체로 기존 unit 52개가 그대로 통과함을 확인했다(HANDOFF §2.3).
- `cone`: **현행 의미를 유지한다**: `거리 ≤ R + r_i`이고 하위 원 중심 각도가 반각 안(또는 중심이 원점에서 r_i 안). 정확한 원–부채꼴 판정은 기존 unit #10 기대값(부채꼴 [5.1, 5] 비적중)을 바꾸므로 이번 범위에서 채택하지 않는다. 누락 오차는 가장자리에서 원 반경 이하이며 회피하는 쪽에 유리하다. 변경은 승인된 기대값 변경 절차로만 한다(P2-03).
- `chain`·cast 후속: 다음 대상 선택은 아래 6)의 `reach ≤ range` 입장과 `near` 정렬을 쓴다. 홉의 기준점(다음 홉 원점, 후속 cast 원점)은 맞은 개체의 중심 `(x, z)`이다.
- 적용 순서(`maxTargets` 자르기·피해 적용 순서): 현행처럼 기준점에서의 거리, 동률이면 id. 거리는 `near`를 쓴다.
- L2 `contact` 반응(제품 금지, 시험용): 두 개체의 하위 원 쌍 중 하나라도 겹치면 접촉이다.

**6) 사거리와 표적 선택**
- 두 거리 함수를 `geometry.js`에 공통으로 둔다(L2 내부와 BA·BE 도메인 표적 정책이 같은 함수를 쓴다).
  - `reach(p, e) = min_i(|p − c_i| − r_i)` — 가장 가까운 하위 원 경계까지 거리. 사거리 입장은 `reach ≤ range`.
  - `near(p, e) = min_i |p − c_i|` — 정렬 키.
  - 단일 원이면 `reach = |p − c| − r`, `near = |p − c|`로 현행 `dist ≤ range + e.r`·중심 거리 정렬과 **같다**.
- `autoAim`: 입장 `reach ≤ range`, 정렬 `[near, id]`. 조준점은 개체 중심 `(x, z)`이다(복수 원 개체의 중심은 항상 몸체 안).
- `forward` 판정과 전방 기준 각도(본대 저격 제한 조준, §6.9 B)는 개체 중심 기준이다.
- 도메인 닫힌 표적 정책(§6.9)의 `nearest`·`frontmost`·`densest(r)`도 `reach`/`near`와 개체 중심을 쓴다. 별도 거리 정의를 만들지 않는다.

**7) 개체 단위 중복 제거와 관통 수**
- 중복 제거는 구조로 보장한다: sweep은 개체당 진입 1개, 영역은 개체당 목록 1항목이다. 사후 집합 제거에 의존하지 않는다.
- 관통 수(`pierce`), 잔여 피해 감쇠(`dmg *= retain`), 적중 기록(`pr.hits`), 범위 대상 수(`maxTargets`), 연쇄 미방문 집합은 모두 **개체 id 단위**다.
- 일반 관통은 고정 대상 수 + 잔여 피해 비율(현행 L2)이다. 초과 피해(overkill) 관통은 폐지한다(#306 결정).
- 별도 적중으로 유지되는 것: 산탄 펠릿(투사체마다), 연발(발사마다), 지속 영역 펄스(펄스마다), 연쇄 단계(단계마다). 각각 S7 `hitId`가 다르다.

**8) 분대 형상과 병력 변화**
- BS가 R2에서 `R = radiusWithCap(N, cap)`을 tick당 1회 계산한다(§5). R이 이전 값과 다르면 `rowCircles`로 원 배열을 만들고, 원 배열(개수·중심·반경)이 직전 적용값과 다를 때만 `setShape`를 호출한다.
- 같은 tick 안 barrier(C1·C1b·C2·C3)에서 N이 줄어도 형상은 다음 tick R2에서 갱신한다. 손실 직후 같은 tick 판정은 직전 형상을 쓴다(구 동작도 `R`을 tick 앞에서 계산).
- 형상 배열은 BS 저장 상태가 아니라 (N, cap)의 파생값이다. L2 상태의 `sh`가 정본이며, 복구 검증에서 BR이 복구된 N·cap으로 다시 계산해 L2 형상과 다르면 복구를 거절한다.
- 화면의 분대 그림 폭(±R)과 피격 폭(±H)이 다른 것은 구 동작 그대로의 의도적 차이다.

**9) 피격 형상·보스 예고·화면 투영**
- BP view는 L2 질의에서 만든 두 목록을 노출한다: `bodies`(개체별 세계 원 목록), `telegraphs`(예고 시점에 고정한 원점·방향과 능력의 해석된 모양 인자 `{shape, x, z, dir, length, width, radius, angle}`).
- 예고 모양 인자는 해소 때 L2에 넘기는 능력 정의와 같은 데이터에서 읽는다. 예고용 별도 수치를 두지 않는다. BE 공정 경고(`fairWarn`) 계산도 같은 `geometry.js` 판정 함수와 분대 하위 원으로 회피 가능 여부를 계산한다.
- render 디버그 overlay(`?hitbox=1`)는 기존 `core.hitShapes` 대신 BP `bodies`·`telegraphs`를 그린다(E07). 판정과 그림이 같은 데이터에서 나온다.
- 외형 크기 표시(스프라이트)와 피격 형상의 차이는 E06 콘텐츠 인벤토리에 몸체별로 적고, 눈에 띄는 차이는 대장 행으로 올린다.

**10) 저장·복구**
- `sh`는 L2 상태 필드라 `snapshot`·`digest`에 들어간다. 복구 시 개수·유한성·범위를 검증하고 경계 반경 `r`을 다시 계산해 저장값과 같아야 한다. 다르면 거절한다.
- L2 state 버전은 S3·S7과 함께 **6**으로 올린다(§6.11). 구 버전 snapshot은 받지 않는다(제품 저장 마이그레이션 없음, COMBAT-TRANSITION §1).
- 세션 하위 원 합계(아래 11)는 복구 시 다시 세어 검증한다.

**11) 하위 원 수와 전체 작업량 상한**
- L2 하드 상한: 개체당 하위 원 `K ≤ 8`(`MAX_SUBCIRCLES`), 세션 전체 복수 원 개체의 하위 원 합계 `≤ 256`(`MAX_SHAPE_CIRCLES`). 넘는 `spawn`·`setShape`는 `shape budget` 오류로 거절하고 상태를 바꾸지 않는다.
- 제품 BC admission 상한(더 좁음, provisional): 분대 3, 보스 4, 장애물·게이트 칸 4, 대형 적 4, 피격 가능 시설 2, 일반 적 1. 동시 존재 기준 합계는 E04 측정으로 확정한다.
- 판정 비용은 후보 개체마다 하위 원 수에 비례한다. 단일 원 개체는 추가 비용이 없다.

**12) 모바일 성능과 검증 fixture**
- 목표는 §14 provisional 목표(대표 p95 step+drain ≤ 4 ms, 최악 ≤ 8 ms) 그대로다. 측정 조합: 분대 3원 + 보스 4원 + 장애물 4원 ×6 + 일반 적 150 + 투사체 MAX 근처. E04가 Node 측정, E08이 390×844 브라우저(CPU 4× 제한) 측정.
- fixture 목록(E04 `tests/ar-cd-e04/`): HANDOFF §6.3에 고정한다. 핵심은 하위 원 2개 동시 적중 시 1회 피해, 펠릿 2발이 같은 개체의 다른 하위 원에 맞으면 2회, 관통 수 개체 단위, 단일 원 결과가 S1 전과 같음(52 unit 회귀), 직선 모서리 정확 판정, 부채꼴 현행 의미 유지, `reach`/`near` 사거리·정렬, 형상 변경은 다음 step부터, snapshot·digest 왕복, 상한 거절 시 상태 불변, BP 예고 범위와 실제 판정 범위 일치다.

### 6.13 사건 발동 — 사망 행동·환경 폭발 (R4)
- **문제:** L2 `activate`는 살아 있는 source와 등록 slot을 요구한다(`engine.js` 775–792). 처치된 개체는 그 step의 정리에서 제거되고, act·상태가 없으면 같은 step의 `retire`로 원장도 닫힌다. 그래서 죽은 드럼·적 id로 사망 폭발을 발동할 수 없고, deferred된 사망 명령이 tombstone에 의존하면 귀속을 잃는다.
- **사건 payload:** 사망 행동이 있는 처치를 분배하는 barrier에서 BE/BF가 불변 payload를 캡처한다: `{kind, epoch, x, z, team, ability(l2), attack(snapshot), role, def, creditRole, abilityRiders?}`. payload는 L2 id를 참조하지 않는다. follow-up 명령과 deferred 항목은 이 payload만 가진다.
- **사건 source:** 실행 시 BR이 typed 임시 source를 만든다: `spawn({label: role, team, vitals:'port', portAffinity:'none', hittable:false, killable:false, displaceable:false, guidance:'none', attack, attackSpeed: 1, moveSpeed: 0, abilities:[{ability, auto:false}], reactions:[]})` → `activate` → 같은 명령 안에서 `remove`. registry에 `{role, def, creditRole}`를 기록하므로 귀속은 일반 source와 같다(제거 뒤 tombstone, `retire`에서 해제).
- **admission(BC):** 사건 능력은 source 종속 예약이 없어야 한다(`burst` 1, area `anchor: fixed`). 그래야 즉시 `remove`해도 halt되는 출력이 없다. 투사체·고정 영역·부여 상태·후속 cast는 L2 계약대로 남아 사건 source에 귀속된다. 위반은 content 컴파일 실패.
- **예산:** tick당 사건 발동 수와 동시 사건 source 수 상한(provisional, admission 예산)을 둔다. 넘는 사건은 deferred로 넘기고(FOLLOW_MAX와 같은 규칙), 종료·epoch 변경 시 폐기·기록한다.
- **드럼통(#306 결정, E03-C 확정):** 드럼은 hp 장애물 몸체다. **사격으로 파괴**되면 BF가 payload를 캡처하고, 드럼 고유 위력(`attack` = 드럼 정의 값, 처치자 전력과 무관)의 적 진영 원형 피해 사건을 발동한다(`team`은 분대 쪽, filter `hostile` → 적만 맞음). 분대·아군 근접 오폭은 없다. **분대가 직접 부딪히면** 폭발 사건이 아니라 몸체 접촉(§6.10)이다: BF가 접촉을 감지해 드럼 접촉 능력(instant·target·single, 분대 port)으로 손실을 내고 드럼을 `remove`한다(처치·폭발 없음). 장애물·상자도 적 진영 hp 몸체라 폭발 범위 안이면 피해를 받는다. 그래서 드럼이 드럼을 터뜨리는 연쇄는 같은 사건 경로에서 저절로 생기며 FOLLOW_MAX·deferred로 유한하다. 연쇄를 막거나 조정할지는 후순위 콘텐츠 결정(P2-06)이며, 엔진 규칙을 추가하지 않는다. `creditRole` 기본값은 파괴한 쪽 역할이다(E06 데이터로 바꿀 수 있음).
- **다른 사망 행동:** 분열·독 웅덩이·화염·빙결 등은 같은 payload 경로를 쓴다. 양 진영을 함께 해치는 콘텐츠가 확인되면 진영별 사건 2회로 표현하고 차이 대장에 올린다(현재 확인된 필수 사례 없음).
- **fixture:** R7에서 처치·`retire`가 같은 step에 일어난 드럼의 폭발 귀속, 분열 스폰, FOLLOW_MAX 초과 사건 → checkpoint → 복구 → 다음 tick 실행·귀속, epoch 변경 시 폐기, terminal C1 직후 checkpoint(제거 이벤트까지 drain 완료).

### 6.14 S2·S3·S7·S8 확정 계약 (E03-C)
E04 구현 기준이다. 모든 명령은 L2 step 사이에서만 호출하고, 검증을 모두 통과한 뒤에만 상태를 바꾼다(실패 시 `ValidationError`, 상태·digest 불변). 이벤트·카운터는 결정론적이며 snapshot에 들어간다.

#### 6.14.1 S2 `setAbilities(id, {abilities:[{ability, auto, from?, riders?}], reactions})`
- **쓰임:** 총기·탄종 교체, 무기 진화·각성, 특수병 레벨 성장으로 공격 형태가 바뀜, 보스 phase 전환(패턴 능력 세트 교체), 카드·유물로 rider 구성이 바뀜. 모두 **같은 개체**에서 교체한다. remove + spawn 재생성은 금지다.
- **검증(전부 통과해야 적용):** spawn과 같은 admission(능력 참조, slot 수 상한, 같은 능력 중복 금지, 개체 `guidance`와 능력 유도 호환, reactions 규칙), `from`은 현재 slot에 있고 새 목록에 남지 않는 능력이어야 하며 각 `from`은 한 번만 쓴다. rider 검증은 §6.14.2.
- **slot 처리:**
  - 유지(같은 능력 id가 새 목록에도 있음): `next`·`fired`를 보존한다. `auto`·`riders`는 새 값으로 바뀌지만 이미 시작된 act의 rider snapshot은 바뀌지 않는다.
  - 상속(`from` 지정): 이전 능력의 `next`를 이어받는다. 쿨다운 우회를 막는다.
  - 신규(`from` 없음): 현재 시각 `t`에 바로 발동 가능하다.
  - **역할 slot 규칙(BA·BE 데이터):** 콘텐츠가 slot에 역할(예: `main`·`sidearm`·`skill:n`·`pattern:n`)을 매기면, 같은 역할의 능력을 바꾸는 교체는 반드시 `from`으로 이전 능력을 지정한다. BC admission이 역할 표로 이를 강제한다. L2는 역할을 모르고 `from`만 처리한다.
- **제거 능력:** 그 개체가 낸 act 중 제거된 능력의 것이 아직 halt되지 않았으면 source 종속 예약(남은 연발 발사, source-anchor 펄스)을 즉시 halt하고 예약 작업량을 1회 반환한다(현행 `haltActs` 경로, V5-01). 이미 날아가는 투사체, 고정(`anchor: fixed`) 영역, 부여된 상태, 후속 cast는 발동 시 snapshot 그대로 끝까지 진행하고 원 source·원 능력에 귀속된다.
- **불변:** 개체 id·HP·maxHp·port 정책·상태 목록·위치·형상·방어 유형·원장은 바꾸지 않는다. `fired`는 유지 능력만 남긴다.
- **이벤트:** 없음(도메인이 교체 사실을 기록). 시험은 이벤트 대신 질의(S4 또는 `pending()`·`load()`)로 확인한다.
- **호출 시점(BR, §5):** BA는 R9′·R9(전력 재주입과 profile 변경)와 `command()`·R10 트랜잭션 안에서만, BE의 보스 phase 교체는 R4에서만 호출한다. R8 패턴 해소 중이나 barrier 분배 중에는 호출하지 않는다. phase 판정은 R4에서 L2 HP 질의(직전 tick 결과)로 한다.

#### 6.14.2 S3 slot rider
- **데이터:** slot의 `riders`는 `l2effect` id 목록(0~8개). 같은 rider 중복 금지, 그 능력 자체 효과와 같은 id 금지. trigger는 `hit` 또는 `kill`만. filter·attackType·cast 대상·guidance 제약은 능력 효과 컴파일 검사와 같다(예: 회복 rider를 hostile 능력에 붙이지 못함).
- **snapshot:** act 생성 시 slot의 rider 목록을 act에 복사한다(`act.rd`). 비행 중 slot을 바꿔도 그 act의 rider는 바뀌지 않는다. 실행 plan은 `(ability, riders)` 키의 파생 캐시이며 저장하지 않는다(복구 후 재생성). 작업량 계산은 능력 정의 기준 그대로다.
- **실행 순서:** 한 적중(`hitTarget` 1회)에서 능력 자체 `onHit` 효과(정의 순서) → rider `hit` 효과(slot 순서). 처치 시 능력 `onKill`(정의 순서) → rider `kill` 효과(slot 순서). `perActivation`·`chance`·`cooldown` 게이트는 rider 효과에도 각 효과 id 기준으로 같은 규칙이다.
- **적용 범위:** 그 act의 직접 적중(depth 0)과 연쇄 단계 적중에 적용한다. cast 후속 act(depth 1)는 자기 능력 plan만 쓰며 rider를 물려받지 않는다(무한 확장 방지). kill rider는 현행 `onKill`과 같이 depth 0 처치에서만 발동한다.
- **표현 범위:** 무한모드 탄 효과·유물·변이·시너지·지원 부가 효과. 카운터형 발동(4번째 일제 강화 등)은 rider로 만들지 않는다(G08: 공통 profile·연발 데이터로 재구성).

#### 6.14.3 S7 이벤트 provenance·port 상성 정책
- **`portAffinity`:** `vitals:'port'`이면 spawn에 필수(`'none'` | `'l2'`), `vitals:'hp'`이면 금지. `none`이면 그 몸체에 대한 피해 효과에서 상성 곱셈을 생략한다(직접 피해, DoT 부여 snapshot, `strongest`·refresh 비교, 이벤트 `amount`, 원장 모두 같은 유효값). 제품 기본: 분대·게이트·시설 `none`. `l2`는 별도 승인 콘텐츠만.
- **시험 보강:** 기존 unit의 port spawn 도우미(`fixtures.mjs` `unitSpec`)에 `portAffinity:'l2'`를 입력으로 추가한다. 기대값은 바꾸지 않는다.
- **이벤트 필드:** `hit`·`damage`·`heal`·`port`·`kill`에 `act`, `root`, `hitId`를 싣는다.
  - `act`: 그 효과를 낸 act id. `root`: depth 0 act는 자기 id, cast 후속은 부모의 `root`를 물려받는다.
  - `hitId`: `hitTarget` 1회마다 새 값. 그 적중에서 나온 기본·`onHit`·rider·처치 효과 이벤트가 같은 값을 공유한다. **값은 새 상태 카운터 `hitSeq`에서 뽑고 `nextId`를 쓰지 않는다.** 그래서 기존 개체·act·투사체 id가 밀리지 않는다.
  - 상태 tick(DoT·재생)에서 나온 이벤트는 `act`·`root`·`hitId`가 모두 `null`이고 `cause:'status'`다. 상태에는 부여한 act의 `root`를 저장하지 않는다(DoT는 별도 손실 단위, §7.1).
- **불변:** 기존 hp 대상 산술·이벤트 종류·순서는 바뀌지 않는다. 필드 추가만 있다.

#### 6.14.4 S8 `setDefense(id, type)`
- **계약:** `type`은 `DEFENSE_TYPES` 4분류(인간형·방패형·대형·건물형)만 허용. 같은 값이면 아무 일도 없다. 개체 id·HP·port 정책·slot·상태·형상·`hittable`을 유지한다. `portAffinity:'none'` port 몸체에는 거절한다(상성이 적용되지 않는 몸체에 의미가 없음).
- **적용:** 이후 직접 적중은 적중 시점의 유형으로 상성을 곱한다(현행 산술 그대로). 이미 걸린 DoT는 부여 시점 상성이 들어간 snapshot 양을 유지한다. 변경 뒤 새 DoT 부여·refresh는 새 유형으로 계산한 양을 기존 snapshot과 비교한다(현행 refresh 규칙). grid·이벤트 변화는 없다(도메인이 사실 기록).
- **저장:** 기존 `defense` 필드라 snapshot·digest에 그대로 들어간다. 상태효과 기반 중첩·자동 복귀·우선순위 시스템은 만들지 않는다. 되돌리기는 도메인이 다시 호출한다.
- **쓰임:**
  - 잠복 적(mole 등): 잠복 시작 R4에서 `setDefense('building')`, 출현 R4에서 정의상 본래 유형으로 되돌린다. `hittable`은 계속 true다. 구 "잠복 중 폭발만 피격"과 같지 않음은 DL13 승인 차이다.
  - 보스 phase: R4 phase 전환에서 S2·S1과 같은 tick, 순서 S2(능력) → S8(유형) → S1(형상)으로 호출한다.
- **표식·약점 표시 같은 기존 가치는 이것으로 바꾸지 않는다**(보편 피해 증폭이 아님, D-E03-5). 최종 효과는 콘텐츠 결정(P2-04).

### 6.15 본대 병력별 사격·혼성 대형 (E03-C 보완, 사용자 결정 2026-12-12)
[#308 사용자 후속 결정](https://github.com/Ssuuks/Webpages/pull/308#issuecomment-7648316976)을 확정 방향으로 받는다. 사용자는 "고치되 비용이 폭증하는 방식만 피한다"고 범위를 정했다. 그래서 v4.2는 **구 제품에 이미 있는 방식(구 `volleySize`·`render.js` 혼성 대형·`BUILD.narrow`)을 그대로 옮겨 쓰는 것은 지금 확정**하고, 새 알고리즘·새 아트·실측이 있어야 하는 것만 7)에 이유와 함께 남긴다. E03-C의 다른 동결 결정은 바꾸지 않는다.

**1) 실제 논리탄 수는 병력에 따라 늘어난다(E01 §4.7 "N 무관 고정" 대체)**
- 본대 한 번의 발동이 쏘는 **실제 판정 투사체 수**는 병력 N의 단계(탄수 단계)로 정한다. 그림만 늘리는 것이 아니다. 탄마다 독립 적중·독립 상성(적 대상)·독립 관통이라는 L2 원칙은 그대로다.
- **새 API 없이 BC profile 조립으로 한다.** BC는 본대 profile 능력마다 탄수 단계별 변형(`volley.count`만 다른 `l2ability`)을 결정론적으로 생성한다. BA는 N이 단계 경계를 넘을 때 S2 `setAbilities`로 같은 역할 slot을 `from`과 함께 교체한다(§6.14.1, 쿨다운 `next` 상속). 탄수를 런타임 stat으로 두는 안은 7)의 이유로 채택하지 않는다.
- **탄수 단계 표(확정, v4.2):** 구 `volleySize(n) = min(12, 2 + ⌊√n⌋)`을 그대로 표로 옮긴 10단계다.

  | 병력 N | 1~3 | 4~8 | 9~15 | 16~24 | 25~35 | 36~48 | 49~63 | 64~80 | 81~99 | 100+ |
  |---|---|---|---|---|---|---|---|---|---|---|
  | 탄수 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |

  (N=1~3은 `2 + ⌊√n⌋ = 3`.) 위 표는 기본 총(소총 계열)이다. 산탄총은 구 `round(volleySize·pel)`(상한 `pelMax`), 저격총은 구 `rounds`(N ≥ 400이면 2발, ≥ 4000이면 3발)를 같은 방식의 단계 표로 옮긴다. 상한은 profile당 12단계·단계별 탄수 12다. L2의 `volley.count ≤ 64`, `volley×burst ≤ 256`, `MAX_PENDING 4096`은 그대로 안전 상한이고, 생성 정의 수는 "profile × 10"으로 유계다. 무기별로 표를 바꾸는 것은 CD-BAL 데이터 조정이며 구조는 바뀌지 않는다.
- **탄 하나의 피해 = 발동 시점 `attack × coef`(L2 불변).** L2는 탄수로 나누지 않는다.
- **탄수와 탄당 공격력은 따로 조립한다(v4.3 확정, 사용자 결정 "공격력과 탄수의 동시 증가를 금지하거나 총화력 분할을 전역 강제하지 않는다").** BA는 무기 데이터의 두 함수 `shotCount(N)`(위 단계 표)와 `shotAttack(N)`(탄당 공격력 곡선)을 각각 읽어 조립한다. 한쪽이 다른 쪽을 나누지 않는다.
  - **불변식(BC admission):** `shotAttack(N)`은 N에 대해 감소하지 않는다. 그래서 병력이 늘어 탄수 경계를 넘어도 한 발 피해가 줄지 않는다. 한 발동의 총피해는 "실제 적중한 탄 × 각 탄의 snapshot 피해"이며 D(N) 같은 고정 합계를 요구하지 않는다.
  - **단위:** `shotAttack`은 한 발동의 탄 하나 피해다. 초당 화력 D(N)을 쓰는 곡선이면 발동 주기 환산(`× period`)은 BA 한 곳에서만 한다. L2·BC·BA 어디서도 다시 HZ나 탄수로 나누지 않는다(이중 나눗셈 금지).
  - 구 분할 `dps/(HZ·b)`는 탄수 경계에서 한 발 피해가 줄어(예: D ∝ N^0.8에서 N 8→9 약 12%, 99→100 약 7.6% 감소) 위 불변식을 어긴다. 그래서 제품 기본값이 아니라 E05 비교 하네스의 비교용 데이터로만 쓴다(DL18). 최종 곡선은 CD-BAL.
- **보존:** 교체 순간 이미 날아가는 탄·고정 영역·부여된 상태는 발동 snapshot 그대로다(S2). 같은 역할 교체는 `from` 필수라 탄수 단계가 바뀌어도 발사 주기가 당겨지지 않는다. 공격속도는 발동 주기, 탄수는 한 주기의 실제 투사체 수로 구분한다.
- **교체 시점(v4.3 확정):** 교체는 BA의 두 안전 지점 R9′(C1 뒤, R6b·R7 전)와 R9(tick 끝), 그리고 S2가 허용된 `command()`·R10 트랜잭션 안에서만 한다. **각 지점에서 그 지점까지의 최종 N 기준으로 최대 1회**이며, 한 지점 안(같은 barrier까지)의 여러 변화만 합친다. 그래서 한 tick에 최대 2회 바뀔 수 있다. 예: C1에서 N 9→8이면 R9′에서 4발로 바꿔 R7은 4발, R8에서 8→9이면 R9에서 5발로 바꿔 다음 tick은 5발.
- **큐 참조(v4.3):** R5의 도메인 표적형 큐 항목(본대 저격총 등)은 ability ID가 아니라 `(source, 역할 slot, 표적)`을 담는다. R6b는 slot을 그 시점의 현재 ability로 풀고, 기존 재검사(source 생존·자원·사거리·표적 생존)를 **현재 profile 기준**으로 한다. 탄수만 다른 변형은 사거리·표적 조건이 같으므로 R9′ 교체가 있어도 큐 발동은 그대로 실행된다.
- **형상과의 관계(v4.3):** R과 S1 피격 형상은 BS가 R2에서 tick당 1회만 갱신한다(§6.12). R9′·R9는 형상을 바꾸지 않는다. 그래서 C1 손실이 난 tick의 R7 사격은 "R9′의 새 탄수 + R2 형상 폭"을 쓴다. 폭은 그 tick 피격 형상과 같은 스냅숏을 쓰는 것이 의도이며, 구 엔진도 R을 tick 앞에서 계산했다.
- **연발과 교체(v4.3):** 탄수 단계로 교체되는 본대 profile은 `burst.count = 1`이어야 한다(BC admission). 구 본대 사격도 주기당 일제 사격 한 번이었고, 소총 점사는 피해 배율이었다. 그래서 경계 교체로 예약 연발이 끊기는 경우가 생기지 않는다. 연발 무기에 탄수 단계가 필요해지면 S2 제거 정책(남은 연발 정지)을 의도적 차이로 대장에 적고 따로 승인받는다.

**2) S9 평행 발사 폭 `volley.lane` (L2 최소 보완, rules 6에 포함, state 변화 없음)**
- 본대 총기는 전방 직진이라, 탄수만 늘고 발사 원점이 한 점이면 모든 탄이 같은 선을 지나 폭이 생기지 않는다. 그래서 평행 탄 분산에 필요한 최소 필드 하나만 추가한다.
- 데이터: `volley.lane = {from: 'body' | 'fixed', half?, pad, jitter}`(선택 필드, 없으면 현행 한 점 발사). `from:'body'`이면 반폭 `w = bodyHalfX + pad`, `bodyHalfX`는 source 형상의 좌우 끝(단일 원 `r`, 복수 원 `max|x_i| + r_i`, §6.12)이다. `from:'fixed'`이면 `w = half`.
- **폭을 읽는 시점(v4.3):** 탄을 실제로 만드는 때(`shot`)마다 source의 현재 형상에서 `bodyHalfX`를 읽는다. 기존 `shot`이 발사 위치를 그때의 source 위치에서 읽는 것과 같다. 이미 만들어진 투사체는 바뀌지 않는다. 상태 필드·발동 snapshot은 추가하지 않는다. 본대는 burst 1이라 발동과 생성이 같은 순간이고, burst > 1인 `lane` 능력의 예약탄은 그 시점 형상을 쓴다. checkpoint는 형상(`sh`)을 저장하므로 복구 뒤에도 같은 값을 읽는다.
- **데이터 범위(admission·restore 공통, v4.3):** `from`은 `'body'`·`'fixed'` 중 하나로 필수. `'body'`는 `pad` 필수(길이 0 ~ `MAX_LENGTH`), `half` 금지. `'fixed'`는 `half` 필수(0 초과 ~ `MAX_LENGTH`), `pad` 금지. `jitter`는 필수이고 0 ~ 1이다(그래서 모든 원점이 `|u_i| ≤ w`). 그 밖의 키는 금지다. `bodyHalfX`는 기존 형상 상한 안이므로 `w`와 원점 좌표는 언제나 유한하다. 위반은 spawn·`setAbilities`·restore 전체를 원자적으로 거절하고 상태를 바꾸지 않는다.
- 원점: 기준 방향에 수직으로 `u_i = −w + ((i + 0.5 + jitter·j_i)/count)·2w`, `j_i = frac(act.id·0.618034 + i·0.381966) − 0.5`. 모든 탄은 같은 기준 방향으로 평행하게 나간다. 난수를 쓰지 않으므로 결정론·복구가 유지된다. 구 `projectiles.js` 퍼뜨림과 식이 같다(jitter 0.8, 탄수 1~12에서 최대 차이 0 확인).
- **본대 출발값(확정, v4.2):** `{from:'body', pad: 0.42, jitter: 0.8}`. 구 퍼뜨림 폭은 대형 반지름 기준 `R + 0.3`이고 새 기준은 피격 반폭 H(= R − 0.12, 상한 근처)라서 `pad`에 0.12를 더했다. 상한 R 1.4에서 구 폭 1.70과 같고, 작은 분대(R 0.53)에서도 차이가 0.07 이하다. 무기별 `gv.spread`가 있던 총은 `pad = spread + 0.12`로 옮긴다(E06 이관 규칙). jitter 0.8은 구 `j·0.8`과 같다.
- 조합 제한(admission): `delivery.kind === 'projectile'`만, `targeting.mode`는 `forward`·`target`만(`point` 금지), `spreadDeg`와 함께 쓰지 않는다(`lane`이면 `spreadDeg = 0`). 저격총의 제한 조준은 기존 `target` 모드를 그대로 쓰고 `lane`은 데이터 선택이다.
- 비용: 투사체 생성 위치 계산만 바뀌고 저장 필드·이벤트·예약량은 같다. 시험은 HANDOFF §6.3 S9 항목.

**3) 대형 폭 상한 — 도로 유효 폭의 1/3 (확정, v4.2)**
- 분대 좌우 전체 폭(`2R`)은 도로 유효 폭(`2·ROAD`)의 1/3 이하다. 즉 `R ≤ ROAD/3`(현재 ROAD 5 → 1.67).
- **값은 모든 판 1.4로 확정한다.** 구 2회차부터 쓰던 좁은 몸 상한 `BUILD.narrow 1.4`(`roster.js`)를 1회차에도 쓴다. 1회차 `R_MAX 2.4`와 "1회차/2회차+ 상한 분기"(`core.js` `RCAP`·`capFor`)는 새 엔진에 옮기지 않는다. 분기가 하나 줄어 BS·레벨 생성·시험이 단순해진다. 1회차 영향 판단은 8).
- S1 형상은 그대로 `radiusWithCap(N, 1.4)` → `hitHalf(R)` → `rowCircles(H, 0.55R, 3)`이다. R 1.4에서 H 1.28, 3원 ρ 0.77·중심 0·±0.51. 상한에는 N≈35에서 닿는다. 피격 형상이 대형 그림보다 커지지 않는다(H ≤ R − 0.12).
- **그림이 늘어도 L2 몸체·HP·port·형상 수는 늘지 않는다.** 표시 병사·차량은 BP의 그림일 뿐이다.

**4) 혼성 대형과 표시 티어 (BP 표현, 엔진 상태 없음) — 확정, v4.2**
- **표시 티어**는 병력의 집약 표현이자 전력 성장 단계다. 무기 단계(★·`tier`)·탄종·특수병 레벨과 별개이며, 티어만으로 관통·폭발·범위 효과를 붙이지 않는다. 피해는 언제나 1)의 논리탄 판정만 따른다. **티어별 탄종은 탄 모양만 바꾸고 실제 판정 탄종은 출격 탄종·카드가 정한다(사용자 결정 2026-12-12, "외형만 유지").**
- **4티어·환산비 확정:** 일반병 1 · 중장병사 10 · 장갑차 100 · 전차 1000(구 `render.js` `TIER` 4단계와 환산비 10배가 같다). 그림은 구 시트를 이어 쓴다 — 일반병 = 병사, 중장병사 = 분대장 시트, 전차 = 전차 시트. 장갑차는 새 그림이 나올 때까지 구 중장갑 시트를 임시로 쓴다(7) 참조). 현대 밀리터리 콘셉트를 유지하고 미래형 에너지·외골격 표현은 쓰지 않는다.
- **배치 = 구 혼성 대형 알고리즘 이관(확정):** BP는 구 `render.js`의 `composeSquad`·`nextComp`·`formArrange`·`rowOrder`를 그대로 옮긴다. 이 알고리즘이 이미 사용자 결정의 요구를 채운다.
  - 대형이 상한 폭의 0.8 이상 찰 때까지는 일반병만 늘린다(합치기는 `steady`가 상한 근처일 때만 허용).
  - 차면 가장 낮은 티어 10장을 위 티어 1장으로 합친다. 한 번에 한 번만 합치므로 대형 전체를 줄였다 다시 채우는 일괄 집탄은 없다.
  - 큰 티어가 앞줄 가운데에 서고 나머지는 가운데에서 바깥으로 번갈아 선다(`rowOrder`).
  - 입력 R은 3)의 상한 1.4를 쓴다. 엔진 상태가 아니며 저장하지 않는다.
- **병력 감소 시(확정):** 구 `nextComp`의 규칙을 쓴다. 잃을 때는 위 티어 하나를 아래 티어 10장으로 나누고, 얻을 때는 `10 + slack 3`장이 되어야 합친다. 그래서 경계에서 한두 명이 오가도 깜빡이지 않는다(B안 히스테리시스가 이미 들어 있다).
- **E07 수용 기준(v4.3):** 구 `nextComp`는 10:1 합치기 외에도 넘칠 때 여러 번 합치기, 병력이 크게 바뀔 때 `composeSquad`로 다시 짜기, 화면 밀도 0.7~1.65 범위를 허용한다(`render.js` 362~425행). 그래서 "가운데부터 한 자리씩"·"항상 꽉 참"을 엄격히 보장하지는 않는다. 엄격 격자 재작성은 요구하지 않는다. 대신 E07은 390×844 실제 화면 fixture(N 1·10·35·150·1500·9999와 경계 오가기)에서 다음을 확인해야 한다: 대형 폭이 상한 안, 장갑차·전차가 가운데에 서고 주변이 보병으로 채워진 밀집 혼성으로 보임, 폭·깊이 유지, 경계에서 깜빡임 없음. 밀집 혼성으로 보이는 것은 필수 목표이고, 장식 보병은 그 목표를 맞추는 수단 가운데 하나다.
- **최대 티어 이후(확정):** 구 `FORM_N_MAX 9999`(전차 9대 몫)를 넘으면 대형 그림은 고정하고 머리 위 숫자만 실제 N을 보인다. 전력은 D(N)과 탄수 단계 상한까지 계속 오른다.

**5) 탄 외형·발사 연출 (BP) — 확정, v4.2**
- **탄 외형 — 섞여 보이게(사용자 결정 2026-12-12, "탄이 섞여 보이긴 하게"):** BP 순수 함수 `shotLooks(comp, count, actId)`가 한 발동의 탄마다 모양 티어를 정한다. 판정은 바꾸지 않는다.
  - **renderer 전용(v4.3):** BP는 발동 이벤트를 처음 그릴 때 그 순간의 화면 대형 구성으로 한 번 계산하고 act id별로 그 발동이 끝날 때까지 들고 있는다(한 발동 안 모양 고정). 엔진 snapshot에는 넣지 않으며, 복구 뒤에는 다시 계산해 모양이 달라져도 된다.
  - **몫:** 보이는 티어를 위 티어부터 최대 `count`개 고른다. 고른 티어에 먼저 1발씩 주고(몫이 작아도 사라지지 않게), 남은 `count − 고른 티어 수`발은 병력 몫의 최대 나머지 방식으로 나눈다. 합은 언제나 정확히 `count`다.
  - **섞기:** 같은 티어를 한쪽에 몰지 않는다. 티어 t의 j번째 탄을 위치 `(j + 0.5)/k_t`로 놓고 위치순으로 늘어놓아 폭 전체에 고르게 섞는다. 발동마다 `actId mod count`만큼 돌려 매번 같은 줄에 같은 모양이 서지 않게 한다. 난수를 쓰지 않는다.
  - 전차 모양 탄의 포탄 터짐은 순수 표현 효과이며 판정이 없다. 표시 병사 수·총구 불꽃 수와 논리탄 수는 1:1일 필요가 없다.
  - 구는 `Math.random`과 몫으로 섞었다. 새 방식은 결정론이고, 몫이 작은 티어도 1발은 보인다는 점만 다르다(차이 대장 DL18).
- **발사 시차:** 구 `muzzleOn(f60, ph, period)`를 쓰고, 차례 `ph`를 줄 번호로 준다(앞줄 0). 그래서 앞줄이 먼저 번쩍이고 뒷줄이 프레임 단위로 뒤따른다(주기 5프레임 ≈ 83ms 안). L2의 실제 발사는 발동 tick에 한 번이며, 시차를 실제 예약 발사(`burst`)로 만들지 않는다.

**6) 책임 분리**

| 모듈 | 하는 일 | 하지 않는 일 |
|---|---|---|
| BS | N·R 계산(상한 1.4 단일), R2에서 S1 형상 갱신, 손실·획득 | 탄수·티어 판단 |
| BC | 탄수 단계별 profile 변형 생성, 단계 표·`lane` admission | 런타임 상태 |
| BA | N → 탄수 단계 → R9′·R9에서 S2 교체(`from`), `shotAttack(N)` 독립 조립, 큐 slot 해석 | 그림·티어 배치, 형상 갱신(BS R2) |
| L2 | 발동 snapshot, 탄별 판정, `lane` 원점 계산 | 병력·티어 인식 |
| BP | 구 혼성 대형 이관(`composeSquad`·`nextComp`·`formArrange`), 티어 그림·탄 외형·발사 시차 | 판정·전력 계산, 저장 |

**7) 지금 확정하지 않는 것과 비용 이유**

| 항목 | 남기는 곳 | 비용이 커지는 이유(한 줄) |
|---|---|---|
| 장갑차 새 그림·4티어 최종 아트 | E07 아트 | 새 스프라이트·애니메이션 제작과 아트 파이프라인 검수가 필요해, 설계 문서로는 줄일 수 없는 제작 비용이다(그동안 구 중장갑 시트로 동작). |
| 차량 사이 장식 보병(수단) | E07, 밀집 혼성 목표는 필수 | 구 대형에 없는 새 배치 규칙과 그리기 항목이라 그리기 예산(구 1000개) 재검증이 필요하다. 그래서 수단은 E07이 고르고, 목표(밀집 혼성으로 보임)만 수용 기준으로 고정한다. |
| "중앙 열 → 바깥 열, 앞 → 뒤 자리 하나씩" 엄격 격자 변환 | 채택 안 함 | 구 대형(약 600줄, 줄 비용 DP·깜빡임 방지)을 새로 짜고 화면 회귀를 다시 해야 하는데, 구 방식이 이미 "큰 티어 가운데·한 번에 하나 합치기"를 낸다. |
| 탄수를 런타임 stat으로 두기 | 채택 안 함 | 예약량(`workOf`) 계산이 상태에 따라 바뀌어 L2 admission과 저장 검증이 함께 커진다. |
| 병사·대열별 발사 source, 정밀 총구 좌표 | 채택 안 함 | 그림 수만큼 L2 몸체·발동이 생겨 엔티티·투사체 수가 병력에 비례해 늘어난다. |
| 탄수 경계·탄당 공격력·상한 값의 최종 수치 | CD-BAL(E05 비교 하네스 뒤) | 실측 없이 지금 정하면 전 무기·전 구간 밸런스를 다시 맞춰야 해서, 측정 뒤 한 번에 정하는 쪽이 싸다(구조와 출발값은 위에서 확정). |

**8) 1회차 몸이 좁아지는 영향 판단 — 받아들인다**
- **판정:** 1회차 분대 최대 피격 폭이 약 4.56(H 2.28)에서 2.56(H 1.28)으로 준다. 위험물·적 피하기가 쉬워지고 접촉 손실이 줄어 1회차가 조금 쉬워진다.
- **표현:** 상한에 N≈35에서 닿으므로 혼성 대형(티어 합치기)이 구 1회차보다 일찍 보인다. 사용자 결정의 의도("최대 대형 이후 상위 티어로 전환")와 맞는다.
- **위험이 낮은 이유:** 같은 1.4 상한은 구 제품 2회차부터 이미 쓰고 있어, 판정·대형·레벨 생성 모두 실제로 돌아간 값이다. 새 엔진은 구 SIM 해시 동일성을 요구하지 않으므로(차이 대장) 고정 해시 문제도 없다.
- **보정:** 쉬워진 만큼은 기존 수치(적 밀도·위험물 폭·보스 체력 몫)로 CD-BAL에서 맞춘다. E05 비교 하네스에서 구 1회차 대비 병력·처치 추세를 대표 구간으로 기록해 판단한다. 새 규칙은 필요 없다.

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
- **잠복(#306 결정, E03-C 확정):** 잠복 시작 R4에서 S8 `setDefense(id, 'building')`, 출현 R4에서 본래 유형으로 되돌린다(§6.14.4). `hittable`은 유지한다. 구 "잠복 중 폭발만 맞음"의 피격 자격 규칙은 만들지 않으며, 차이는 DL13 승인 차이다. 학습 모드 안내 문구는 E07에서 새 의미로 맞춘다.
- **healer 등 진영 내 지원 적(D-E03-2):** 범위 회복·재생·강화는 해당 적의 L2 `friendly` 능력이다. BE는 이동 의도(아군 무리 근처 유지 등 기존 behavior)만 맡는다.
- **보스:** `defense:'large'`, `killable:false`(처형 면역 유지)다.
  - 이동·phase(HP 임계는 L2 HP query, phase는 회복으로 되돌아가지 않음)·분노·패턴 스케줄·예고는 BE의 R05 typed pattern이다.
  - 해소 효과는 L2 능력이다.
  - **보스 추가 피해 budget은 폐지한다**(D04 B 승인 방향). 시설 `bossBudget` 포함, E05에서 제거하고 차이 대장에 기록한다.
- **예고·회피 계약:** 예고 시작 시 지점을 고정하고 지속 시간 ≥ 데이터 하한을 둔다. 해소는 L2 기하로 판정한다. 예고 범위는 판정과 같은 세계좌표 형상(§6.12)을 BP view로 노출하며, 디버그 overlay와 390×844 실제 화면 회피 검증을 거친다.

### 7.5 방어시설 8종
| 시설 | 판내 구조 |
|---|---|
| barricade | ally `building` port 몸체, **`hittable:false`**(E03-C: 적 탄을 막는 자유 피격체가 아님). 접촉 손실 흡수(파이프라인 4단계)와 내구 장부 |
| tower | B등급 도메인 표적(표식 우선) + L2 단일 능력. 표식은 도메인 표적 데이터(`markUntil`) |
| mg_tower | B등급 + L2 연발(burst) 능력 |
| mortar | B등급(밀집 표적) + L2 point 지연 circle |
| lamp | L2 source anchor 영역의 이동속도 stat(적 필터). 구 `facilityMoveRate` 대체 |
| magazine | D등급 스케줄 → L2 instant target(분대) 아군 stat attackSpeed status. 구 `facilitySupplyRate` 대체 |
| bell / infirmary | 도메인 회복 장부(적격 손실에서만 반환, 1회·예산·쿨다운) → BS 획득 |

- **시설 피격 자격(E03-C):** 8종 모두 기본 `hittable:false`다. 시설은 L2 source(자기 능력 발동)일 수는 있지만 적 공격의 피격체가 아니다. 내구는 BD 흡수·돌파 장부로만 줄어든다(구 동작). 피격 가능 시설은 콘텐츠 결정으로만 추가하고, 그때 형상은 부품 anchor 기준 복수 원 ≤2(§6.12)다.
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
| **E04** 엔진 — Runtime + 본대 수직 슬라이스 | `battle/runtime.js`, `state.js`, `content.js`(fixture 조립), `squad.js`·`forces.js`·`foes.js`·`field.js`(최소), `l2/engine.js`·`contracts.js`·`geometry.js`(S1·S2·S3·S7·S8·S9, §6.11·§6.12·§6.14·§6.15, state·rules 6), 사건 발동(§6.13), `tests/ar-cd-e04/` | E03-C 동결본(이 문서 v4)과 [HANDOFF](CD-E03-C-HANDOFF.md) §5~6, 사용자 착수 승인 | create/step/command/checkpoint/restore, §5 순서 전체 골격, 소비 barrier(C1·C1b·C2·C3·라운드·R10)·follow-up·deferred, 명령 원자성, RNG stream, ID link, registry·tombstone, 본대 port(`portAffinity:none`)·D(N)·논리탄(탄수 단계 S2 교체·S9 평행 폭·R 상한, §6.15), 손실 단위, 걷는 적 + 접촉 물기, 숫자 게이트, 전멸·승리, BP 최소 view | L2 52개 회귀(기대값 불변, port spawn `portAffinity:'l2'` 입력 보강만 허용) + S1·S2·S3·S7·S8·S9 unit(HANDOFF §6.3), 병력 변화 → 논리탄 증가(구 `volleySize` 표와 같음)·상한·탄당 공격력 독립·감소 없음·R9′/R9 각 최대 1회 교체·큐 역할 slot 해석·S9 폭(탄 생성 시점)·범위 거절·폭 상한 1.4·교체 시 쿨다운과 비행 탄 보존·결정론(최소 fixture), tick 정렬·단일 drain 불변식, 손실 단위(`hit`/`activation`/DoT/독립 공격), R3 게이트 전멸·C1 전멸(N=1 접촉 치명타 + 같은 tick 스킬 입력·시설·표적형 공격) 시 아군 발동 0·자원 미소비·L2 step 없음, 특수병 사망 후 같은 tick 수동 발동 거절, 전멸+보스 처치 같은 tick → lost, C1 특수병 사망 → R7 발동 없음·비행탄 귀속, 제거 후 피해·복구·`retire` 귀속, FOLLOW_MAX 초과 + 종료(deferred 폐기 기록), bossDown → offer(deferred 보존 → choose 후 실행), 복합 명령 일부 거절·개별 유효/조합 초과 거절 시 digest 불변(트랜잭션 복귀), 구간 변경 직전 deferred 폐기, R10 적용 중 새 사실 → pendingFacts → checkpoint → 복구, 사건 발동(사망·retire 같은 step, FOLLOW_MAX 초과 후 복구), `portAffinity:none` 상태 선택 일관성, checkpoint 직후 복구, 회복 hostile 거절·적 진영 friendly 회복·재생, 동일 seed digest·중간 복구·교차 세션, 비교 fixture(구 엔진 대비 대표 1구간 병력·처치 추세 기록, 동일성 요구 없음), 제품 미연결 | 런타임 API 문서, 불변식 시험 목록, 성능 초기 측정(§6.12-11 하위 원 상한 확정 근거) |
| **E05** 엔진 — 도메인 통합 | 위 도메인 모듈 전체, `battle/facilities.js`, modifier 기여점 | E04, E03-B 매핑 | §7 전부: 파이프라인 단계표(경감·회피·회복 기여점), 특수병·영웅·지원, 위험물·장애물·상자, 적·정예·보스 AI·패턴·예고, healer 등 진영 내 회복, 시설 8종, mode hook·명령, 보스 budget 제거 | 기능군별 시나리오 unit, 경감·회피·게이트 경계 fixture(게이트 연산이 경감을 거치지 않음), 공정 예고 회피 가능성(판정 형상 = 예고 형상), 모드 hook fixture(G 구현 금지), 구 엔진 비교 harness(시험 전용)로 차이 대장 실측 갱신 | 차이 대장 실측판, 미표현 반환 목록 |
| **E06** 엔진 — 콘텐츠 전수 이관 | `catalog/battle-*.js`(도메인·L2 product 데이터), `content.js`(변형 생성·admission 예산) | E05, E03-B 콘텐츠 인벤토리 | 무기·탄종·영웅·특수병·지원·적·정예·보스·패턴·위험물·시설·카드·탄 효과·유물·변이·시너지 정의, 본대 탄수 단계 표 이관(구 `volleySize` 10단계, 무기별 조정은 CD-BAL)·`lane` pad 이관(`gv.spread + 0.12`, §6.15), provisional 대장 | 인벤토리 커버리지 시험(등록 ID 전부 조립·실행 가능), ID 분기 정적 검사, 신규 합성 ID 실행, admission 예산 위반 거절 | 생산 catalog, `CD-PROVISIONAL.md` |
| **E07** 엔진/UX — 단일 제품 cutover | 엔진: `core.js`(전투부 삭제·모드 어댑트), `main.js` 판 흐름, `save.js` run 형식, `sw.js` SHELL·버전, `patch.js`, RULES 머리. UX: `render.js`·view 최소 연결 | E06 | 5 모드(캠페인·학습·순찰·무한·방어) 신규 런타임 단일 진입, 레거시 B01~05·`combat-*` 삭제, BP view·cue(구 혼성 대형 `composeSquad`·`nextComp`·`formArrange` 이관, 4티어 그림(장갑차는 임시 시트), 탄 외형·발사 시차, §6.15), run checkpoint, 자동·위임 경계 유지, 신규 기준선 캡처(rulesVersion) | core import·부팅, 모드별 시작→종료 Node 봇, 390×844 모바일 화면·콘솔, 구 테스트 중 신규 계약 대상은 승인 대장 기준으로 신규 시험 대체 명시(삭제·고정값 조정 금지), 고정 oracle 불변 확인 | 새 기준 SHA, 삭제 목록, 기준선 |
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

> **2026-12-14 사용자 재결정(#375, 검증 중):** 본대는 SMG·Shotgun·Rifle 3종이며 모두 전방 직진, 무유도·자동조준 없음. #303 D-E03-1 중 본대 저격총 제한 조준 정책을 대체한다. 전용 저격총/중화기·5×4 상성·공통 L2 규칙은 유지한다. 저장/공급 키 `rifle` / `shotgun` / `marksman` → 전투 ID `bweapon:smg` / `bweapon:shotgun` / `bweapon:rifle`; 이전 구현/증거의 문자열은 역사적 ID로 해석한다. 정본: [CD-BODY-WEAPON-RESTORE](CD-BODY-WEAPON-RESTORE.md).
**사용자 결정 (2026-12-12, #303 검토 댓글 — 정본. v1 권고보다 우선)**
| ID | 결정 | 설계 반영 |
|---|---|---|
| D-E03-1 | 본대 저격총은 발사 시 제한 범위 표적 조준 + 고속 직진, 발사 후 유도 금지. 일반 총기는 전방 고정. 기존 L2 homing 구현은 보존하고 특수 중화기 제한 유도 허용. 전용 저격총도 고속 직진이 기본 후보이며 완전 유도 적용은 별도 콘텐츠 결정. 제품 표현은 고속 projectile 우선. 탄속·각도·사거리 provisional | §6.3, §6.9 |
| D-E03-2 | 기존 healer 유지. 적이 자기 진영을 회복하는 것은 허용(기존 "적 회복 없음"은 아군이 적을 회복하는 탄이 없다는 뜻). friendly + circle + hp heal, duration/interval/group 재생, source-anchor 펄스, stat 강화로 표현. 별도 회복 엔진·투사체 불필요. 자기 포함·중첩·대상 자격은 기존 동작 매핑과 데이터로. 보스 회복 여부는 콘텐츠 정책 | §6.5 회복 정책, §7.4 |
| D-E03-3 | 단일 원 강제 통일 미승인. 일반 적은 단일 원 기본, 분대·대형 보스·시설은 복수 원 등 최소 대안을 E03-C에서 비교하고 E04 전에 계약 확정. 개체당 HP/port/상태/ID 하나, 하위 원 다중 적중 시 중복 피해 금지. 단일 원 경계 오차 검토. 세계좌표 피격체·예고 기하를 BP/render가 공유, 디버그 overlay·실제 모바일 회피 검증. 병사 수만큼 피격체 생성 금지. 복수 원 개수·성능은 검증 후 확정, 구현 승인 아님 | §6.12, S1 |
| D-E03-4 | 적은 HP + 방어 4분류/5×4, 아군 본대는 병력 N + 피해 경감/회피(BS 도메인 정책). 별도 L2 장갑/AP/방탄 스탯 없음. 기존 성장 효과는 회피·경감·회복 기여점으로 매핑, 수치·상한·합성은 CD-BAL. 물리 회피와 확률 무효 구분. 게이트 연산은 전투 경감과 분리, 게이트 전용 성장 효과는 전수 확인·대장. 본대에 적 방어 상성을 중복 적용하지 않음(시설·기타 port는 별도 정책) | §6.3, §6.5, §7.1, S7 |
| D-E03-5 | S6 미도입. 방어 유형 변환은 단순 `setDefense(id,type)` 후보만 검토, E03-B 근거 시 E03-C 채택/보류. 상태효과 기반 중첩·자동 복귀·우선순위 금지. 채택 시 4분류·동일 ID/HP/slot·적중 시 조회·DoT snapshot·저장 복구·phase 순서 시험. 표식 등 기존 가치 임의 치환 금지. 잠복 폭발 전용은 피격 자격 문제로 별도 반환 | §6.11 S6 철회·S8, §7.4 |
| D-E03-6 | 단발 대량 손실 임계치 정책 유지(개별 특수병 HP 없음). 지속·소량 피해와 보스·강력한 단발 공격의 차별화 가치 인정. 15%/최소 3명·사망 확률 provisional. `slam` 같은 기술명 분기 대신 데이터 위협 특성과 일반 임계치. 산탄·다중 원·연쇄·DoT·같은 tick 독립 공격의 집계 의미 확정. 선형/누적 모델로 강제 전환 안 함 | §7.1 손실 단위, §7.2 |

**#306 사용자 후속 결정 (2026-12-12, 정본은 [GAPS](CD-E03-B-GAPS.md) "후속 확정 방향". 이 문서 반영 위치)**
| ID | 결정 | 설계 반영 |
|---|---|---|
| D-E03B-1 | 모드는 진행·배치·성장 데이터만 공급하고 같은 BR/L2를 쓴다. 모드 폐지·통합 없음 | §4, §9 |
| D-E03B-2 | S8 채택(4종, 같은 id/HP/slot, 적중 시 상성, DoT snapshot). 잠복 = building 전환 | §6.11, §6.14.4, §7.4 |
| D-E03B-3 | 아군 N+경감·회피·회복, 적 HP+방어 유형. 게이트 연산 분리. 병력이 공격형 특수병 화력에 기여, 성장 곡선은 CD-BAL | §6.3, §7.1 |
| D-E03B-4 | 초과 피해 관통 폐지, 공통 관통. 본대 일반 총기 전방·무유도, 제한 조준 저격 발사 후 무유도 | §6.12-7, §6.9 |
| D-E03B-5 | 원소 상호작용 제거, 독립 상태 효과. 드럼통: 사격 파괴 시 적 범위 피해·고유 위력, 직접 충돌 시 분대 손실, 근접 오폭 없음. 연쇄 후순위. healer는 L2 동일 진영 범위 회복 | §6.5, §6.11, §6.13 |
| D-E03B-6 | 약점 표시 최종 효과, 크리티컬 채택·값, 화상/빙결 상호배제, 성장 계수는 미확정(엔진 요구로 선등록하지 않음) | §15 남은 결정, HANDOFF §4 |

**E03-C 총괄 확정 (2026-12-12, 이전 "총괄 판단 항목" 해소)**
| ID | 항목 | 확정 |
|---|---|---|
| C-1 | 피격 형상 | 대안 B 복수 원, `rowCircles`, 개체 단위 중복 제거, 상한 K 8·세션 256(L2), 제품 분대 3·보스 4·장애물 4(§6.12) |
| C-2 | 경계 오차 | `inLine` 정확한 원–직사각형으로 교체(기존 unit 불변 확인). `inCone` 현행 의미 유지(정확 판정은 unit #10 기대값 변경이라 P2) |
| C-3 | S2·S3·S7·S8 착수 | 채택. L2 state 6·rules 6 한 번에(§6.11, §6.14) |
| C-4 | 사건 발동 | §6.13 임시 사건 source 방식 승인, 별도 사건 API 없음. 사건 예산 provisional |
| C-5 | BattleContent | 2-catalog 구조 유지(§8.1) |
| C-6 | FOLLOW_MAX | 4(provisional), 초과는 다음 라이브 tick·종료 시 폐기 기록(§4.4). E04 측정 후 조정 |
| C-7 | L2 `contact` 반응 | 제품 admission 금지 유지 |
| C-8 | 시설 | 기본 피격체 아님, port 상성 기본 `none`. 피격 가능 시설은 콘텐츠 결정 시에만 |
| C-9 | 성능 목표 | §14 provisional 유지, E04 Node·E08 브라우저 측정으로 확정 |
| C-11 | 본대 논리탄 수 | 병력 N의 탄수 단계로 실제 판정 탄 수가 늘어남. BC 단계별 profile 변형 + BA의 S2 `from` 교체, 새 탄수 API 없음. 단계 표 = 구 `volleySize` 10단계(3~12발, 산탄·저격은 구 규칙), 탄당 공격력은 독립 곡선(감소 금지), 교체는 R9′·R9 각 최대 1회, 큐는 역할 slot(v4.3, §6.15 1)) |
| C-12 | 평행 발사·대형 폭 | S9 `volley.lane` 채택(본대 pad 0.42·jitter 0.8, 폭은 탄 생성 시점 형상, 키·범위 고정). 대형 전체 폭 ≤ 도로 유효 폭 1/3, 상한 R 1.4를 모든 판에(1회차/2회차 분기 제거, DL17, v4.2) |
| C-13 | 혼성 대형·표시 티어 | BP 순수 표현. 4티어(일반병 1·중장병사 10·장갑차 100·전차 1000), 구 `render.js` 혼성 대형 알고리즘 이관(상한 근처에서 10:1 합치기, 큰 티어 가운데, 감소 시 나누기·slack 3), 9999 넘으면 숫자만. 티어는 판정·효과와 무관, 티어별 탄종은 외형만이되 한 발동 안에 보이는 티어 모양이 1발 이상씩 고르게 섞여 보임(사용자 결정 12-12, v4.2, §6.15 4)·5)). 장갑차 새 그림은 E07 |
| C-10 | 상위 문서 정합 | TOBE-COMBAT·COMBAT-TRANSITION·L2 계약 §0의 앞선 문구보다 이 문서 v4가 우선(COMBAT-TRANSITION §2.3에 메모) |

**남은 사용자·콘텐츠 결정 (E04 착수를 막지 않음, 상세는 HANDOFF §4)**
- 약점 표시(표식)·집중사격의 최종 효과, 크리티컬 채택·확률·배율(E06 전).
- 화상/빙결 상호배제 여부(E06 전, 채택 시 상태 그룹 데이터로 표현).
- 드럼 연쇄 폭발 허용 범위(E06).
- 피격 가능 시설 여부(E05 전, 기본 아님).
- 정확한 원–부채꼴 판정으로의 기대값 변경 승인 여부(선택, 기본은 현행 유지).
- (v4.2) 혼성 대형·탄수·폭 상한은 구 제품 방식으로 확정했다(C-11~C-13). 남은 것은 무기별 탄수·탄당 공격력 미세 조정과 1회차 난이도 보정(CD-BAL, E05 측정 뒤), 장갑차 새 그림·장식 보병(E07 아트)뿐이며 이유는 §6.15 7).
- 수치 전부(탄속·각도·사거리·임계치·K·예산·회복량)는 provisional, CD-BAL.

**알려진 한계**
- 콘텐츠 활성 경로·추가 37 묶음 개별 검증(G12/G13)은 E05~E08 인수 작업이다.
- 실기 성능은 미측정이다. 하위 원 비용은 E04 Node 측정 전까지 추정이다.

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

### 17.3 E03-C 총괄 정합·동결 (v4)
기준 main `5f5cca8588eb198f8d0e9aeca414cefa1a29e1f0`(#303 merge `e32856e…`, #306 head `7ba5f4f3…` 이후 변경 없음). 판정 전체와 검증 기록은 [CD-E03-C-HANDOFF](CD-E03-C-HANDOFF.md) §3. 여기서는 정본 수정 위치만 적는다. P0 0건, P1 15건(모두 이 PR에서 정본 수정, v4.1에서 2건·v4.3에서 3건 추가), P2 16건(15건 후속 배정, P2-13은 v4.2에서 확정으로 닫음).

| ID | 문제 | 수정 위치 |
|---|---|---|
| P1-01 | 잠복을 `setHittable(false)`·"S8로 대체하지 않음"·반환으로 적은 v3 문구가 #306 S8 결정과 충돌 | §6.11, §6.14.4, §7.4, DL13 |
| P1-02 | S8이 §0·§6.11에서 조건부로 남음 | §0, §6.11(필수, state 6) |
| P1-03 | 양 진영 환경 폭발(진영별 2회) 전제가 드럼 결정(적만 피해, 직접 충돌은 접촉, 오폭 없음)과 충돌 | §6.11, §6.13 |
| P1-04 | healer 자기·보스 제외를 R-L2 반환으로 규정한 v3 문구가 #306의 L2 friendly 수용과 충돌 | §6.5, DL06 |
| P1-05 | G01 반환 8건 미해소(피격 형상 대안 미선택) | §6.12 전면 확정, 기능 매핑 8행 |
| P1-06 | S2 `from` 미지정 신규 능력이 즉시 발동 가능해 같은 역할 교체로 쿨다운 우회 가능 | §6.14.1 역할 slot 규칙·BC admission |
| P1-07 | S2·S8·S1 호출 시점 미정(보스 phase 전환과 R8 해소·barrier 분배 경합) | §6.14.1, §6.14.4(R4 전용, 순서 S2→S8→S1) |
| P1-08 | S7 `hitId`를 `nextId`에서 뽑으면 기존 개체·act id가 밀려 "52 unit 불변"이 깨짐 | §6.14.3 별도 카운터 `hitSeq` |
| P1-09 | S3 rider의 연쇄·cast 후속 적용 범위와 실행 순서 미정 | §6.14.2 |
| P1-10 | 시설 피격 자격 미정(아군 port 몸체가 hittable이면 적 탄을 막는 새 동작) | §6.5, §7.5, §6.12 표 |
| P1-11 | (v4.1) E01 §4.7 "`volley.count`는 N과 무관한 고정 논리탄 수"가 사용자 후속 결정(병력에 따라 실제 판정 탄 수 증가)과 충돌. 그대로면 E04 본대 논리탄 구현이 결정과 어긋남 | §6.3, §6.4, §6.15 1), L2 계약 §4.7 갱신 메모 |
| P1-12 | (v4.1) 전방 직진 본대 탄이 한 점에서 나가면 탄수가 늘어도 폭이 생기지 않음(평행 분산 계약 없음) | §6.11 S9, §6.15 2) |
| P1-13 | (v4.3 재검토) 탄수 교체가 R5 큐(이전 ability ID)와 충돌, "tick당 1회"가 C1 뒤 R9′·R9 두 지점과 충돌, R2 형상과 R9′ 탄수의 시점 불명, 경계 교체로 연발 취소 가능 | §5 R5·R6b, §6.15 1)(두 지점 각 1회, 큐 역할 slot, 형상 R2, 본대 burst 1) |
| P1-14 | (v4.3 재검토) S9 폭의 "발동 시점" 값이 상태 없이는 예약탄에서 정의되지 않음, `half`·`pad`·`jitter` 범위·필수 키 미정 | §6.15 2)(탄 생성 시점 폭, 키·범위·원자적 거절) |
| P1-15 | (v4.3 재검토) 구 분할 D(N)/탄수를 기본으로 고정해 탄수 경계에서 한 발 피해가 줄고, 사용자 결정(동시 증가 금지·전역 분할 강제를 하지 않음)보다 제약이 강함 | §6.3, §6.15 1)(독립 조립·감소 금지·단위), DL18 |
