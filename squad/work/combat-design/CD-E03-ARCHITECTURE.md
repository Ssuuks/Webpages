# CD-E03-A — 신규 전투 시스템 아키텍처 상세 설계

2026-12-12 / 설계 총괄(E03-A) / **설계 제안 — 제품 코드·콘텐츠·수치·버전 변경 없음.** E04 구현 착수는 E03-B 매핑 및 E03-C 총괄 정합과 사용자 승인 이후다.

- 기준 main `e83be182cb79b2480b5c744bf5b17971da1c764a`(#301 머지). 인수팩 [#302](https://github.com/Ssuuks/Webpages/pull/302) head `e1808e37aee521498abcf3c546594cb3d9ccf6bb`의 `squad/work/combat-design/CD-E03-INPUT.md`(미머지, 이하 "인수팩"). 이 문서의 착수 시점에도 최신 main은 기준 SHA와 같았다.
- L2: #297 merge `274c30c770deaa1651fb12dda15a6ccd7c863df0`. rules/state 5, schema 4. 계약은 [CD-E01-L2-CONTRACT](CD-E01-L2-CONTRACT.md), 인계는 [CD-E01-HANDOFF](CD-E01-HANDOFF.md) §5~6을 따른다.
- 고정 oracle은 #280 `c8e037a9b3da520f09ee154a573154ffab7cd5df`이며 변경하지 않는다. #276 `852774c98665797137cc8087a9433403dfa4b3c1`은 분석 전용으로 동결한다.
- 상위 정본: [COMBAT-TRANSITION](COMBAT-TRANSITION.md) §2 및 §5.3 D01~08, [TOBE-COMBAT](TOBE-COMBAT.md), [AR-ARCHITECTURE](../base-remaster/br-c-functional-analysis/AR-ARCHITECTURE.md).
- 부속: [CD-E03-MAPPING-CONTRACT](CD-E03-MAPPING-CONTRACT.md)는 E03-B 기능 매핑 인수 계약이다.

## 0. 결론 — 핵심 질문에 대한 판정

**기존 게임 구조를 유지하면서 B01~05를 신규 L2 기반 전투 시스템으로 완전히 대체할 수 있는가? → 가능하다. 단, 아래 세 가지를 조건으로 한다.**

1. **L2 최소 보완이 필요하다** (§6.11).
   - 필수 3건: S1 `setRadius`, S2 `setAbilities`, S3 slot rider(탑재 효과).
   - 조건부 3건: S4 slot 조회, S5 세션 예약 상한 인자, S6 피해 수신 보정.
   - 필수 3건이 없으면 다음 기능을 표현할 수 없다: 병력에 따른 분대 반경, 무기·탄종·카드 교체, 무한모드 탄 효과 조합. 대안인 source 재생성은 쿨다운·상태·귀속을 잃으므로 금지한다.
2. **판정 경계를 지킨다.**
   - L2가 모든 공격 판정의 단일 권위다. 여기에 속하는 것: HP·port 피해와 회복, 상태, 위치 변경, 처형, 투사체·영역.
   - 이동, 몸체 접촉 감지, 게이트 산술, 획득·보상, AI·예고, 병력·내구 장부는 도메인 owner가 맡는다.
   - 몸체 접촉은 도메인이 감지하고, 효과는 L2 수동 발동으로 적용한다(§6.10). 따라서 같은 일을 두 판정기가 하지 않는다.
3. **기존 기능의 변경은 대장으로만 처리한다.**
   - 기존 기능의 변경은 승인된 TO-BE 구조(5×4·탄별 피해·본대 무유도·보스 budget 폐지·분대/특수병/영웅 HP 없음·시설 내구 장부)와 이 문서 §15 사용자 결정의 차이 대장으로만 처리한다.
   - 기존 수치는 provisional 데이터로 이식한다(§11). 최종 밸런스는 CD-BAL이다.

E03-B가 실제 85 기능, 추가 37 묶음, 콘텐츠 인벤토리를 매핑하면서 이 문서로 표현할 수 없는 항목을 찾으면 [매핑 계약 §6](CD-E03-MAPPING-CONTRACT.md#6-총괄-반환-기준)으로 반환한다. 총괄은 그 실제 누락을 근거로 이 설계를 보완한다.

## 1. 근거·범위·증거
- **읽은 범위:**
  - 인수팩 전문.
  - AGENTS, PLAN §0/0.2, COMBAT-TRANSITION 전문, L2 계약 전문, HANDOFF §5~6, AR-ARCHITECTURE 1–233, B 작업판 Shared inputs, P01·M02 인수 API 절.
  - 코드는 필요한 심벌만 확인했다: `battle/step.js`, `battle/state.js`, `battle/l2/engine.js`(생성·admission·changeHp·displace·autoAim·activate·react·API 741–832), `battle/l2/contracts.js`(버전·스키마), `core.js` 3576–3935(emit~step, lose/gain, legacySlots, contactSlotFacts, legacyStepPorts), `battle/kit-loadout.js`, `catalog/combat-data.js`, `facilities.js`, `battle/projectiles.js` dps/gunAims, `battle/opponents.js` hitFoe, `main.js` saveRunNow/resumeRun·frame loop, `persistence/envelope.js` validActive/verify, `render.js` 상태 필드 빈도, `.github/workflows/squad-ar-light.yml`.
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
| BR | `runtime.js` + `state.js` | 세션 생성·복구, 고정 tick 순서(§5), 입력, L2 handle, 이벤트 drain·분배, follow-up, 종료·결과, checkpoint, RNG stream, 도메인 ID, 통계 | clock·phase·endT·cause, `rng.{ai,field,squad}`, `nextId`, `deferred[]`, `mods`, `stats`, mode slice 보관 | cmd `step(input)`, `command(modeCmd)`; qry `view()`·`facts()`·`result()`·`checkpoint()`; evt 도메인 사실·cue | 판정 계산 복제, 모드 보상 계산, DOM/시계 |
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
| 분대 위치 x·z·vx·vz·boost | BS | R2 이동 단계 | `squad` | L2 분대 몸체는 단방향 반영(`move`), R은 매 tick 파생(저장 안 함) |
| 병력 손실·회복 장부(원인별 lost/gained/healed, 회복 풀) | BS | 파이프라인 | `squad.ledger` | result·P02 |
| 특수병 명단(병과·레벨·합류 순서)·생존 | BS | addSpecial·사망 판정(§7.2) | `squad.sp` | BA가 source 파생 |
| 영웅 charge·act·cd·사용 횟수 | BA | 스킬·charge 규칙 | `forces.hero` | 버튼 표시 |
| 개체 HP(적·보스·hp 장애물/상자) | **L2** | L2 효과만 | l2 | damage/kill 이벤트 → AI·통계 |
| port 내구(게이트 숫자 카운터, 시설 내구, 기타 port 몸체) | 해당 몸체 owner(BF/BD) | port 이벤트 소비 | owner 상태 | — |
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
| 이벤트 소비 | BR | tick 끝에 L2 버퍼가 비어 있어야 함, 초과 follow-up은 `deferred[]` | `deferred` | — |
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
session.checkpoint()// tick 경계에서만 호출 가능. 미소비 L2 이벤트가 있으면 오류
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
6. **종료** — `won`/`lost`가 되면 L2를 더 step하지 않는다. tick·t·endT는 표현 시간으로만 증가한다(구 동작). 진행 중 탄은 view에서 숨긴다(구 `clearBullets` 의미).
7. **결과** — `result()`는 다음을 담는다: `{runId, mode, outcome, cause, troops{start,end,peak,lost,gained,healed,byCause}, kills{byDef}, coins, contributions{byRole}, specials, facilities, modeLedger, stats}`. 모드 결과·정산은 G/M01이 이 값을 기반으로 계산한다.

### 4.3 외부 명령(typed, 닫힌 집합)
| 명령 | 발행자 | 효과 |
|---|---|---|
| `choose{offerId, pick}` / `reroll` | G02 | 카드 효과를 아래 명령들의 조합으로 적용 |
| `grantTroops{n, why}` | G02/G03 | BS 획득 파이프라인 |
| `setWeapon{tier?, gun?, ammo?}` | G02 | BA profile 재계산 → S2 |
| `addSpecial{kind}` / `levelSpecial{kind}` | G02 | BS 명단 → BA source |
| `setMods{add?, remove?, levels?}` | G02/G03/BA | 활성 modifier 갱신 → 파이프라인 재컴파일 |
| `beginSegment{stage}` / `enterArena{boss}` | G02/G01 | BF/BE 재구성, 대기 적 window |
| `setFront{…}` | G03 | 방어 전선 advance 정책 입력 |
| `abort` | A01 | outcome `aborted`(모드별 정산은 M01) |

모드 hook(동기·닫힌 사실 종류): `segmentEnd`, `bossDown`, `arenaEnter`, `wipe`, `offerOpen`. Runtime이 소비 단계에서 G policy port `onFact(fact, facts) → modeCmd[]`를 호출하고, 반환된 명령은 같은 tick의 follow-up 라운드에서 실행한다. 이 hook은 범용 pub/sub이 아니다.

## 5. 고정 tick 실행 순서
```
R0  begin   cues 비움. phase가 won|lost면 endT/tick/t += 표현용, return.
            phase가 offer면 return(tick 증가 없음).
R1  clock   tick++, t+=DT (런타임 시계). P02 표본 기록(비판정).
R2  squad   입력 → BS 이동(가속·방향·EDGE·차선 제약·발판/부스트·바람), 전진
            (run 속도 | G03 전선 | 보스 arena 정지). R=radiusWithCap(N,cap)를 tick당 1회 산출해 이후 단계가 공유.
            L2 반영: move(분대·동반 source들, x, z), R이 바뀌면 S1 setRadius(분대, R).
R3  field   BF 비공격: 게이트 산술·선택(BS gain/lose 'gate'), 상자·보급·특수병 획득, 특별구간·분기·사다리·안개,
            장애물 이동(톱날·바위 등) → move/place, spawn window(진입 spawn·통과 remove).
R4  foes    BE: 활성 적 → L2 entity(위치·moveSpeed·canMove·hp) 읽기 → 이동 의도 → move.
            예고 시작·만료(해소는 R8). 대기→활성 spawn.
            BF·BE 몸체 접촉 감지(구 기하·grace·소모 규칙) → 접촉 발동 큐(§6.10).
R5  forces  BA: 영웅 charge 누적, 입력 skill → 수동 스킬 큐(charge·cd는 도메인 판정), 도메인 표적형 source의 표적 선택 → 큐.
            BD: 시설 비공격(종탑·의무실 회복, 보급 스케줄), 시설 표적·발동 큐.
R6  flush   deferred[] → 큐의 L2 명령을 고정 순서로 실행: 접촉 → 시설 → 스킬 → 표적형(source id 순).
            수동 발동은 L2 시각 (k-1)·DT에 즉시 실행된다.
C1  consume drainEvents() → §6.5 분배(손실 → 전멸 판정 포함) → R9′ 유효 전력 재주입.
R7  l2      l2.step() — L2 §4.2 순서(상태 → 예약 → 자동 발동 → 투사체 → 반응 → 정리 → halt → 은퇴).
C2  consume drainEvents() → 분배.
R8  pattern BE: 이번 tick 해소 시각이 된 보스·정예 패턴 중 시전자가 살아 있는 것만(L2 query) 고정 지점에 수동 발동
            (L2 시각 k·DT; 구 07 bossUpdate가 사격 뒤에 실행되던 순서 보존) → drain → 분배.
            이어서 follow-up 라운드(사망 행동·모드 hook·제거·스폰) ≤ FOLLOW_MAX(=4):
            [명령 실행 → drain → 분배] 반복, 남은 명령은 deferred[] — 다음 tick R6 맨 앞에서 실행.
R9  power   BA/BE: N·tier·mods·시설 보급 → 목표 base 계산 → 다른 값만 setBase.
            profile 변경 → S2. BD 보급 버프는 L2 status(§7.5).
R10 end     N=0 → lost(같은 tick의 보스 처치보다 우선). 보스 처치·도착·구간 끝 → won | mode hook(offer 등).
```
**같은 tick 규칙**
- L2 step은 라이브 tick당 정확히 1회다. 수동 발동은 시간을 진행하지 않는다.
- R7 직후 `l2.tick === 직전+1`을 검증한다(이중 진행 방지). offer와 종료 phase에서는 L2를 step하지 않는다.
- 위협 손실(C1의 접촉)은 같은 tick 본대 발사(R7)보다 먼저 N에 반영된다. 보스 패턴 해소(R8)는 사격 뒤에 실행된다. 구 05 위협 → 06 시설·영웅 → 07 사격 → 보스 순서를 보존한다.
- R7 안에서 발생한 피해는 다음 tick 전력에 반영된다. 발동 시 snapshot은 L2 계약이다.
- 이벤트는 L2 발생 순서대로 정확히 한 번 분배한다. 분배기는 소비 후 버퍼를 보관하지 않는다. checkpoint는 R10 이후에만 허용한다.

**RNG 소비 순서**
- `ai`: R4에서 적 id 순.
- `field`: R3 행 순.
- `squad`: 손실 기록 순(§7.2 사망 판정·지원 막기/키트 확률).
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
  - 도메인 제거는 `remove`다. 처치 귀속 없이 쓰는 경우: 물어서 소모된 적, 통과한 장애물, 사망한 특수병의 source, 구간 종료 정리.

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
- 본대는 `vitals:'port'` 몸체 1개이며, `defense:'human'`, `r=R`, `attack=D(N)`, `guidance:'none'`이다.
  - D(N)은 기존 산식(`6·N^0.8·WEAPON[tier]·(1+0.05·fireLv)`)을 provisional로 쓰고 HZ로 환산한다(TOBE §4.2).
  - 공격속도 보정(속사·보급·카드)은 `attackSpeed`로 둔다. 둘을 DPS 하나로 합치지 않는다.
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
- **반경:** 분대 R은 병력에 따라 변한다. 보스는 phase 크기 변화가 있으면 S1 `setRadius`를 쓴다. 반경을 바꾸려고 재생성하지 않는다.

### 6.5 피해·회복 이벤트의 실제 적용 (분배기)
| L2 이벤트 | 대상 | 소비 owner → 효과 |
|---|---|---|
| `port{mode:'damage'}` | 분대 | BS: tick별로 **(src, ab) 단위 집계**(첫 등장 순) → 손실 기록 → 손실 파이프라인(§7.1) → 실손실. L2 요청량을 실손실로 기록하지 않음 |
| `port{mode:'heal'}` | 분대 | BS 회복(상한·풀 규칙). 비제품 L2 HP 회복과 구별 |
| `port` | 시설 | BD 내구 장부(흡수·파손·`fac_break`) |
| `port` | 게이트·기타 port 몸체 | BF(예: 쏘면 커지는 게이트의 숫자 변화) |
| `damage` / `kill` | 적·보스·hp 장애물·상자 | BR `stats`·기여(실제 적용량). BE/BF가 HP 임계 phase·접촉 비용 갱신, `kill` → 사망 행동(분열·폭발·화염·빙결·드럼·상자 지급)을 follow-up 명령으로, 보스 → `bossDown` hook |
| `status` / `displace` | 모두 | AI 참고(다음 tick query로 반영). cue |
| `activate`·`hit`·`chain`·`cast`·`detonate`·`expire` | — | cue(BP)·통계 |
| `retire` | — | BR `stats` 접기(역할 label 기준) |
| `saturated` | — | 통계·성능 경고(E08 admission 증거) |
| `remove` | — | 무시(도메인이 낸 명령) |

- **사망·전멸:**
  - 분대는 L2에서 죽지 않는다(port). 전멸은 BS가 판정한다(N=0, 부활 규칙 이후).
  - 전멸이 확정되면 분대와 동반 source를 `setHittable(false)`로 두고 R10에서 `lost`가 된다. 같은 tick에 이후 들어오는 획득·회복은 무시한다. 단, 부활은 손실 파이프라인 내부 규칙으로만 일어난다.
- **이미 사망·파손된 port:**
  - 파손된 시설은 `setHittable(false)` 또는 `remove`로 처리하므로 L2가 port를 더 내지 않는다.
  - 같은 tick 잔여 이벤트는 owner가 무시한다(내구 0 이하로 가지 않음).

### 6.6 상태 효과·이동·AI
- L2 status가 단일 타이머 권위다. 적용 범위: stat·restrict·주기 HP.
- BE는 매 tick query 결과만 쓴다.
- 도메인 파이프라인 modifier(접촉 손실 경감, 회복 증폭)와 영웅 act·charge 타이머는 도메인 타이머다(§7.6).
- **marker status 금지:** 효과 없는 stat으로 도메인 플래그를 흉내 내지 않는다.

### 6.7 source 제거 이후
- L2 계약을 따른다: 이미 발사된 탄, 고정 영역, 부여된 상태는 유지하고 원 source에 귀속한다.
- source 종속 연발·펄스는 즉시 반환한다(V5-01 수정, unit #52로 재현 완료).
- 도메인은 source 제거 후에도 그 source의 `damage`·`kill` 이벤트를 역할 label로 귀속한다. 도메인 기록이 지워져도 label은 L2 이벤트에서 얻는다.

### 6.8 기여도·은퇴 원장
- **제품 권위**는 BR `stats`다. 출처는 소비한 이벤트이며, 값은 실제 적용량(`damage.amount`, BS 실손실)이다.
  - 키: 역할 label × 대상 def.
  - P02 기록(`dmg`, `kb`, `lostBy`, `death`, 자리별 기록)은 여기서 파생한다.
- L2 `ledger()`/`retired()`는 진단·시험 전용이다. 결과 화면이나 정산에서 다시 읽지 않는다(이중 집계 금지).
- 지원(버프) 기여 정량화는 L2에 없다(HANDOFF §5). 기존 결과에 필요하면 BR이 status 이벤트 기준으로 집계한다. 이 경우 E03-B가 기능 근거를 붙인다.

### 6.9 발동 등급 (중복 게이트 금지)
| 등급 | 쓰임 | 주기 권위 | 표적 |
|---|---|---|---|
| A 자동 | 본대 총, 자동 특수병, 적 원거리, 시설 자동형 | L2 period/attackSpeed | L2 autoAim |
| B 도메인 표적 반복 | 기존 표적 정책 보존(최강 HP·밀집·표식 우선·최전방): 시설·일부 특수병·지원 저격 | L2 period(도메인은 매 tick 시도, `cooldown` 거절은 정상) | BA/BD 닫힌 표적 정책 집합 |
| C 자원 게이트 스킬 | 영웅 스킬·charge형 키트 | 도메인 charge·cd(성장 배율 포함) | 입력·정책 |
| D 도메인 사건 | 몸체 접촉, 보스 패턴 해소, 사망 행동 폭발, 보급 | 도메인 사건 | 사건이 지정 |

- C/D의 L2 slot period는 데이터 최소값(DT 이상)이라 L2 쿨다운이 도메인 판정을 막지 않는다.
- L2가 `restricted`·`saturated`로 거절하면 도메인은 자원을 소비하지 않는다.
- 표적 정책은 닫힌 집합(`nearest`·`frontmost`·`highestHp`·`densest(r)`·`markedFirst`)이며 BA에 한 번만 구현한다. 질의 DSL은 금지한다.

### 6.10 몸체 접촉(근접 물기·위험물 접촉)
- **감지**는 BF/BE가 기존 기하(분대 폭·R, 격자 판정, grace, 1회 소모)로 한다. 이동·충돌은 R01 owner의 판정이다.
- **효과**는 L2 수동 발동이다. 근접 소스의 접촉 능력(`instant`·`target`·`single`, 피해 `port`)을 분대를 표적으로 발동한다. 피해·상성·원장·이벤트는 L2가 낸다.
- **물고 소모:** 적은 C1 소비 후 도메인 `remove`로 사라진다(처치 귀속 없음, 구 `bite`).
- **접촉 능력 사거리:** 접촉 능력의 `range`는 도메인 접촉 거리 상한 이상이어야 한다(BC admission 검사). 따라서 감지된 접촉이 `out-of-range`로 거절되지 않는다.
- **기절·빙결된 적:** 접촉 발동이 `restricted`로 거절되면 피해가 없다. 소모 여부는 접촉 규칙 데이터가 정한다. 구 동작과 다르면 차이 대장에 기록한다(E03-B 확인).
- **제품 admission에서 L2 `contact` 반응을 금지한다.** 원형 겹침과 구 접촉 의미를 혼동하지 않고 이중 접촉을 막기 위해서다. 필요한 기능이 확인되면 총괄 승인으로 해제한다.
- **보스 패턴**(내려찍기·일제사격·돌진·벽·화염): BE가 예고 시점에 지점·방향을 고정한다. 해소 시 L2 point/self/line/circle/cone 능력을 고정 지점에 발동하고, L2 기하가 회피 여부를 판정한다.
  - 구 공정 경고(`fairWarn`)는 예고 지속과 범위 데이터로 보장한다.
  - 원형·직선 판정 차이는 G1 승인 묶음(§15)이다.
  - L2로 표현할 수 없는 구 기하는 E03-B 반환 대상이다.

### 6.11 L2 최소 API 보완 (CD-E04에서 구현, L2 재개발 아님)
| ID | 필요 | 계약 | 버전 | 시험 |
|---|---|---|---|---|
| **S1** `setRadius(id, r)` | 필수 | `r` admission ≤1e3, 다음 sweep부터 적용, grid dirty. 기존 상태 필드 `r` | 변경 없음(상태 형태 동일) | 반경 변경 전후 투사체·영역 경계, 스냅샷 왕복 |
| **S2** `setAbilities(id, {abilities:[{ability,auto,from?,riders?}], reactions})` | 필수 | spawn과 같은 admission(guidance·중복·참조). 유지 능력 next/fired 보존, `from` 상속, 신규는 현재 t 즉시 가능, 제거 능력의 source 종속 예약 즉시 halt·반환(V5-01 경로 재사용) | rules 유지, state는 S3과 함께 | 쿨다운 우회 불가, 제거 능력 연발 반환, 비행탄 유지, 복구 일치 |
| **S3** slot rider | 필수 | slot의 `riders`(l2effect ≤8)를 해당 능력의 효과 뒤에 덧붙인다. trigger `hit`/`kill`만, 기존 효과 규칙과 filter·attackType·cast 제약을 컴파일 규칙과 같게 검사. act가 발동 시 rider를 snapshot(비행 중 불변). 합성 plan은 (ability, riders) 키 파생 캐시 | **state 6, rules 6** | rider 순서·중복 제한·perActivation·guidance, snapshot 왕복, 52개 기존 unit 회귀 |
| S4 `slots(id)` 조회 | 조건부(E04 측정·UI) | 읽기 전용 `{ability,auto,next,riders}` | 없음 | — |
| S5 `createL2Session({…, limits:{maxPending}})` | 조건부(E08 모바일) | ≤4096 범위에서 제품 예약 상한 하향 | snapshot에 포함 | 상한 거절·복구 |
| S6 피해 수신 보정 stat | 조건부(D05, E03-B 근거와 사용자 승인) | `stat:'damageTaken'`을 상성 뒤에 곱함 | rules 7 | — |

- **추가하지 않는 것과 이유:**
  - HP setter: 도메인이 HP를 쓰지 않는다.
  - 진영·방어 유형 변경: 필요하면 재생성 대신 E03-B 근거로 별도 반환한다.
  - 사각형 몸체: 접촉은 도메인 감지로 처리한다.
  - 차폐·곡사 우회: 벽을 hittable 개체로 두어 표현한다.
  - 중립 진영: 양 진영을 해치는 환경 폭발은 진영별 발동 2회로 표현한다(provisional, 귀속·순서 차이가 확인되면 반환).
- S1~S3은 HANDOFF §5 제약과 #297 테스트를 유지한 채 추가한다. 기존 unit 52개는 그대로 통과해야 한다.

## 7. 도메인 규칙

### 7.1 본대 병력 N
- **분대 HP는 없다.** port 피해 1 = 병사 1의 요청량이다. 상성은 L2가 적중 시 곱한다(분대 `human`).
- **손실 기록:** `{cause(원인 분류), sub, src역할, raw(Σ요청량), x, z, nBefore}`. tick·(src, ab) 단위로 집계한다.
  - 접촉·패턴 원인 분류는 사건 발동 능력의 데이터 태그다(`foe|brute|bomb|summon|spit|boss|gate|saw|fog|pool|wall|crate`, 구 `MED_CAUSE` 의미 보존).
- **손실 파이프라인** = BS가 소유하는 **고정 단계 순서표**. 각 단계는 활성 modifier가 기여하는 typed 연산이며, 구 `lose()`와 접촉 slot 순서를 계승한다:
  1. 비율 경감(연구 함정 지도, 키트 손실, triage, 방어 벽 흡수, 방탄, 최종 방호, 의무병 빌드) — 단계별 `floor`와 공유 `lossFrac`.
  2. 접촉 전용 경감(가드 키트, 화염 엄호) — 접촉 원인만.
  3. 1회 무효(야전병원) / 확률 막기(지원 `block`, `squad` RNG, 대량은 기대값 누적).
  4. 시설 흡수·돌파(BD, raid만).
  5. 실손실 `removeMen` → 회복 풀 분배(의무병 share·triage·지원 kit 확률, `stomp` 제외) → 시설 회복 적격 장부(BD).
  6. 응급 수혈 / 전멸 직전 부활(의무병 Lv10, 불굴 보급) — 같은 tick 1회 규칙.
  7. 특수병 사망 판정(§7.2) → 호위 검사.
  - 공격자 쪽 약화(빙결된 적의 공격 감소)는 손실 단계가 아니라 **L2 stat attack status**로 옮긴다. 구 `frostLoss`는 공격자 상태에 따른 비용 감소다. 차이는 대장에 기록한다.
  - 구 장갑·방탄·최종 방호 경감은 **승인된 폐지·재매핑 공식이 확정될 때까지 이 파이프라인의 provisional 단계로 유지한다**(§15 D-E03-4). L2 방어 규칙은 아니다.
- **회복·획득:**
  - 획득 파이프라인: 게이트·상자·카드·지원 rally 등. 상한은 `nMax`, 계산은 `addMen`.
  - 회복: 풀 → 주기 회복, 의무병, 시설.
  - 순서: 손실 기록이 먼저이고, 회복은 같은 tick 손실 처리 뒤 BS 회복 단계에서 한다. N=0 확정 후에는 회복하지 않는다.
- **전멸:** N=0이고 부활 규칙이 없으면 `wipe`다. 전멸한 곳 기록은 P02 stats에, `cause`는 BR에 남긴다.

### 7.2 특수병·영웅 생존
- 개별 HP는 없다. 특수병 상태 = 명단 `{kind, lv, order}`와 판 내 기여다.
- **사망 판정 계약:**
  - 입력: 손실 기록 1건 `{real, nBefore, cause, sub}`, 정책 ref, `squad` RNG.
  - 출력: 잃는 특수병 0..n명. 순서는 구 규칙(가장 늦게 합류한 병과)을 따른다.
  - 정책은 데이터로 선택한다: `legacy-threshold`(구 `slam` 또는 `real ≥ max(3, ⌈0.15·nBefore⌉)`, **provisional 기본**), `linear{K}`, `power{K}`(분할 불변).
  - 근위대 유물과 노동요(호위로 대체·붙잡기)는 사망 판정 앞의 modifier 단계다.
  - 최종 정책과 K는 CD-BAL과 사용자 결정 사항이다. 상태 계약은 고정한다.
- **호위:** 병력이 호위 기준 미만이면 특수병이 떠난다(구 `escort`). BS 규칙이며, 떠난 특수병의 source는 `remove`한다.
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
| 드럼·벽·철창 등 파괴 장애물 | hp 몸체(L2 HP). 사망 행동(폭발 등)은 BF가 follow-up으로 L2 발동 |
| 톱날·지뢰·바위·화염길·독안개·웅덩이 | 움직임·스케줄은 BF. 분대 피해는 접촉 감지 → L2 발동(§6.10). 지속 장판은 L2 고정 영역 |
| 차선·분리대·발판·바람·안개·특별구간·분기·사다리 | BF 비공격(이동 제약·보상 미리보기·교차 판정) |

- **port와 hp 선택 기준:**
  - 내구가 도메인 규칙과 얽히면 port다. 예: 숫자 변화, 접촉 손실 흡수, 수리, 장부.
  - 순수 전투 HP면 hp다.

### 7.4 적·보스 AI와 패턴
- 이동 종류(walk·heavy·ranged·leap·burrow·charge·…), 정예 비피해 행동(훔치기·분열 스폰·잠복 전환·회피), 쿨다운·임계값은 BE의 **typed behavior**(R04)다. 피해·상태 효과는 해당 적의 L2 능력이다.
- **잠복:** 잠복 중에는 `setHittable(false)`로 처리한다. 구 "폭발만 맞음"은 hittable만으로 표현할 수 없으므로 E03-B 판정 대상이다(승인 차이 또는 S6 계열 반환).
- **보스:** `defense:'large'`, `killable:false`(처형 면역 유지)다.
  - 이동·phase(HP 임계는 L2 HP query)·분노·패턴 스케줄·예고는 BE의 R05 typed pattern이다.
  - 해소 효과는 L2 능력이다.
  - **보스 추가 피해 budget은 폐지한다**(D04 B 승인 방향). 시설 `bossBudget` 포함, E05에서 제거하고 차이 대장에 기록한다.
- **예고·회피 계약:** 예고 시작 시 지점을 고정하고 지속 시간 ≥ 데이터 하한을 둔다. 해소는 L2 기하로 판정한다. 예고 범위는 BP view로 노출한다.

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
   mods, mode, stats, rng:{ai,field,squad}, nextId, deferred, l2: L2 snapshot}
  ```
  - 순수 JSON이며 유한성을 검사한다.
  - 함수, plan, compiled pipeline, view, cue는 넣지 않는다.
  - L2 snapshot에는 이벤트가 없고, 호출 시 미소비 이벤트가 있으면 오류다.
- **복구:** 버전·identity·L2 catalog hash·참조가 하나라도 다르면 거절한다.
  - **구 저장 migration은 없다.**
  - 현행 제품의 run 이어하기는 기존 UX(안내 후 그 판만 폐기)를 유지하고, 영구 데이터는 건드리지 않는다.
  - P01 `validActive`의 `rng` stream 형식(`{name:{rs}}`)에 맞춘다.
- **결정론 시험 기준:**
  - 같은 seed·입력 → 같은 BR digest(L2 `digest` + 도메인 canonical).
  - 임의 tick에서 checkpoint → 복구 → 이후 digest 일치.
  - A/B 세션 교차 실행 = 단독 실행.
  - offer·arena·보스·종료 직전 복구.
- **기존 oracle 해시 처리:** 기존 해시는 신규 런타임의 기대값이 아니다. 신규 rulesVersion으로 새 기준선을 만든다(§14).

## 11. 밸런스 정책
| 구분 | 이번 설계에서 확정 | 데이터로 미룸(CD-BAL) |
|---|---|---|
| 판정 구조 | 5×4 상성, 탄별 피해·적중 합산, 본대 집계 논리탄·무유도, 보스 budget 폐지, 분대·특수병·영웅 HP 없음, 시설 port 내구, 발동 등급, 손실 파이프라인 단계 순서 | 상성 배율, 계수 |
| 병력 | port 1 = 병사 1, 단계별 floor + lossFrac, tick·(src,ab) 집계, 사망 판정 계약 | 특수병 사망 정책 선택·K, 선형/비선형 D(N) |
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
| **E04** 엔진 — Runtime + 본대 수직 슬라이스 | `battle/runtime.js`, `state.js`, `content.js`(fixture 조립), `squad.js`·`forces.js`·`foes.js`·`field.js`(최소), `l2/engine.js`·`contracts.js`(S1~S3), `tests/ar-cd-e04/` | E03 승인, 이 문서 §4~6, §6.11 | create/step/command/checkpoint/restore, §5 순서 전체 골격, 소비 지점(C1·C2·R8)·follow-up·deferred, RNG stream, ID link, 본대 port·D(N)·논리탄, 걷는 적 + 접촉 물기, 숫자 게이트, 전멸·승리, BP 최소 view | L2 52개 회귀 + S1~S3 unit, tick 정렬·단일 drain 불변식, port 집계, 전멸 우선, 동일 seed digest·중간 복구·교차 세션, 비교 fixture(구 엔진 대비 대표 1구간 병력·처치 추세 기록, 동일성 요구 없음), 제품 미연결 | 런타임 API 문서, 불변식 시험 목록, 성능 초기 측정 |
| **E05** 엔진 — 도메인 통합 | 위 도메인 모듈 전체, `battle/facilities.js`, modifier 기여점 | E04, E03-B 매핑 | §7 전부: 파이프라인 단계표, 특수병·영웅·지원, 위험물·장애물·상자, 적·정예·보스 AI·패턴·예고, 시설 8종, mode hook·명령, 보스 budget 제거 | 기능군별 시나리오 unit, 공정 예고 회피 가능성, 모드 hook fixture(G 구현 금지), 구 엔진 비교 harness(시험 전용)로 차이 대장 실측 갱신 | 차이 대장 실측판, 미표현 반환 목록 |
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
| 모바일 성능 | 대표 조합 p95 step+drain ≤ 4 ms, admission 최악 조합 ≤ 8 ms(390×844, CPU 4× 제한 브라우저 기준). 실기는 가능하면 측정, 없으면 한계 기록(provisional 목표, E04 실측 후 총괄 확정) | perf 보고 |
| 신규 저장·복구 | 중간·offer·arena 복구, identity 불일치 거절, 미소비 이벤트 checkpoint 거절 | unit·브라우저 |

- **oracle 정책:**
  - `c8e037a` oracle과 기존 해시는 동결 증거로 유지한다. 신규 엔진의 합격 기준으로 쓰지 않는다.
  - 비교는 추세와 차이 원인 확인용이다. 차이마다 대장 행이나 결함 중 하나로 분류한다.
- **새 기대값의 조건:** 승인된 대장과 재현 fixture를 함께 둔다. 기존 시험을 수정해서 통과시키지 않는다. 기능을 비워 합격시키지 않는다.

## 15. 구조적 미결과 사용자 결정 요청
**결정 요청 (설계 진행은 권고안으로 가능, 기능 변경 확정 전 승인 필요)**
| ID | 의제 | 권고 |
|---|---|---|
| D-E03-1 | 본대 저격총(GUNS `marksman`: 발사 시 ±aim 내 최강 적을 겨냥해 직진) — "본대 무유도"가 표적 겨냥까지 금지하는지 | 무유도(`guidance:none`) 유지 + 발사 시점 표적 지점 겨냥(`target` mode, 도메인 표적 `highestHp`)은 보존. 소총·산탄총은 전방 고정 |
| D-E03-2 | 정예 `healer`(적 회복) vs "적은 회복하지 않는다" | 회복 대신 아군 적 강화 status(이동·공격속도) 또는 보호 행동으로 재매핑. 수치 provisional |
| D-E03-3 | 공격 판정의 원형 통일(G1): 분대·시설을 반경 원으로, 패턴은 L2 모양으로 판정. 몸체 접촉은 구 기하 유지 | 승인. E05 비교 수치(명중·피격률)로 확인 후 확정 |
| D-E03-4 | 방탄·최종 방호·방어 벽 등 수신 경감 — 폐지·재매핑 공식 확정 전까지 손실 파이프라인 provisional 단계로 유지 | 승인(삭제 금지 원칙 준수, L2 방어 규칙 아님) |
| D-E03-5 | 피해 수신 보정(저격 표식·연속 사격·잠복 폭발 전용): S6 즉시 도입 vs 대안 우선 | 대안 우선(공격자 stat, 능력별 `when has-effect` 변형, 손실 파이프라인). E03-B 근거가 남는 항목만 S6 상정 |
| D-E03-6 | 특수병 사망 정책 | `legacy-threshold` provisional 유지. 정책 선택·K는 CD-BAL |

**총괄 판단 항목 (E03-C)**
- S1~S3 착수 승인과 L2 state·rules v6 bump.
- BattleContent 2-catalog 구조.
- FOLLOW_MAX=4와 deferred 정책(초과 연쇄는 다음 tick, 시간 차이는 대장 기록).
- L2 `contact` 반응 제품 금지.
- 성능 목표 provisional.

**알려진 한계**
- 85 기능 개별 표현 가능성은 E03-B 이후 확정한다.
- 대기 window 중 행동하는 적 처리, 잠복 피격 자격, 카운터 기반 발동(소총 4번째 일제 ×2), 양 진영 환경 폭발 귀속은 E03-B 판정 대상이다.
- 실기 성능은 미측정이다.

## 16. E03-B 인수 계약 요약
상세는 [CD-E03-MAPPING-CONTRACT](CD-E03-MAPPING-CONTRACT.md)에 있다. 여기서는 고정 사항만 요약한다.
- **입력:** 이 문서의 목표 모듈 코드(§2.2), 상태 정본(§3), tick 단계(§5), 규칙 유형 코드, 판정 등급, 반환 기준.
- **산출:**
  - 85 기능 행 + 37 묶음 + 실제 콘텐츠 인벤토리.
  - 각 행: 신규 owner, 규칙 유형, 상태, 단계, L2 요소, 판정, 시험, E 단계.
  - 차이 대장 후보 `CD-DIFF-LEDGER.md`.
- **판정 코드:** 유지 / 흡수 / L2 대체 / 승인 변경 / 이관(외부 owner·게이트) / 삭제(대체 완료) / 반환(표현 불가·충돌).
- **금지:** 독자적 신규 규칙이나 L2 기능 확정, 수치 확정, 기존 기능 임의 삭제.
