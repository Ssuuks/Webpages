# AR-01~04 — 전체 기능 보존형 모듈 아키텍처 상세 설계 v1
기준 main `c8e037a9b3da520f09ee154a573154ffab7cd5df` / tree 5f9b2323becfe420bc9b93ca10237b70ecbb4e8b. #275/#277/#278 merged, #276 open 분석 전용 머지 금지. 원본 119467e → main 비교는 문서 파일만 변경. #276의 실행 동등성 근거는 해당 SHA에 한정. #274는 보조 참고 상태(본문 재분석 제외). 신규 저장만 지원, 구 저장 이관·하위호환 불필요(이번 사용자 지시); 현행 배포 제품에는 기존 PLAN §1 적용 유지. 본 PR은 설계 승인 요청이며 코드 착수/제품 경로 변경/기능 삭제/머지 승인 아님.

## AR-01 구조 지도와 위험

근거: main의 JS 파일을 connector에서 읽고 정규식으로 import, 함수 선언, export, clock/entropy/DOM/storage 참조 추출; 대량 파일·픽셀·서사 원문 출력 없음. AST 전수 호출 그래프는 미수행(로컬 checkout 없음). 집계는 정규식 표본이며 정밀 호출 수가 아님.

| 현재 소유/참조 | 관찰 | 판단 |
|---|---|---|
| assets/core.js → facilities, roster, caltable, cyctable, raidtable | 534281 bytes, 최상위 function 선언 패턴 303; Math.random/Date.now/DOM/localStorage 직접 참조 0. newGame, newEndless, newRaid, step, buildLevel/Segment/Raid, prepareLevel/Cycle, stateHash, snapshot/restore | 순수 시뮬레이션 기반 보존; P1 단일 파일 내 전투/생성/보정/모드 결합, RCAP/LEARN_ON/TEACH 가변 module scope 제거 |
| main.js → core/render/audio/music/store/save + town/mates/chronicle/guard/defense/village/각 view 등 28종 | 273738 bytes, function 패턴 191; frame/startLevel/finishNow/settleEndless/saveRunNow. 화면 전환과 영구 수정 동거 | P1 애플리케이션 흐름/정산/입력 분리. UI의 직접 wallet/data 변경 금지 |
| roster.js (import 0) | HEROES/UNITS/AMMO/GUNS/OBSTACLES/COMBOS, heroVal/unitVal/cost 계열 혼재 | 수치·정의는 catalog, 계산은 owner. 표시문/콘텐츠 원문 분석 금지 |
| store.js → roster/story/brstate; save.js import 0 | defaults/normalize/load/save, saveRun/loadRun/encodeBackup. localStorage 사용, Date.now 메타 | 저장 adapter·도메인 규칙 분리. 구 normalize는 비교 oracle만, 신규 schema 계약 필요 |
| guard → playlog/core/town/store/roster; defense → facilities/playlog/core/roster/town/store/guard; facilities import 0 | 습격·수비대·자동 방어·시설 영구/판내를 상호 참조; facilities는 독립 순수 후보 | 시설 전투 계산 추출, 알람/구매/부상/수리 별도 owner; guard/defense의 역참조 차단 |
| mates → roster/store/playlog/brstate; town → core/roster/store; village → bond/quest/lab/deco/send/brstate | mates 호출·성급·편성, town 발전/인구, village 출격/귀환 fan-out; mates에 Math.random 직접 참조 2건 | 기존 도메인 경계 활용, 공용 transaction이 호출 순서 명시; 영구 RNG 주입 |
| bond → core/store/town/chronicle/mates/roster/story; quest → bond/guard/roster/story/town/defense; send → playlog/core/roster/store/town/mates/deco; lab → store/quest/mates/roster | 서비스가 다른 도메인 정의/상태를 직접 참조 | fact/query snapshot, command 결과 delta로 변경; 기능 삭제 금지 |
| render.js, 각 view, audio/music, townworld/scene, index.html | 경로/기능맵 확인, 그래픽 원본 및 대량 소스 본문 미열람 | 기존 표현 우선 adapter; 렌더 규칙 권위 없음 |
| tests/run.mjs, endgame.mjs, raidfront.mjs | 고정 SIM11 L1~60 해시, 봇, 무한 seed/복구/카드, 보정 표, D8 36셀·legacy 분리 시험 이름 추출 | 기존 oracle 고정, 새 계약 테스트 추가. 다른 테스트는 파일 목록 기준 연결, 실행 미수행 |

실제 소스 표본:
- core.applyOp: add/unit 더하기, mul 곱하기, 그 외 ceil(n/v), Math.min(max,r). 음수 clamp/전멸 예외를 여기서 추가하지 말 것(상위 gain/lose/종료와 합성 비교).
- core.newGame: seed 기반 rs, tick/t/phase, squad의 x/vx/z/n/peak/accumulators, opt 및 level.params 동시 결합. core.step은 RCAP=capFor(s), ev 초기화, 종료 tick, endless.offer freeze(틱 증가 없음), 입력 감속·방향 전환·경계 처리. relicOn(s,'boots') 및 castHero의 h.id==='mungchi'/rapidMungchi 조합은 데이터 규칙 전환 대상.
- buildLevel은 campOf와 임시 RCAP/LEARN_ON/TEACH, buildSegment는 RCAP/LEARN_ON, buildRaid는 RCAP를 try/finally로 복구. 생성 context 명시 전달; 난수 소비 순서/후보 시도/보정 표 버전 유지. stateHash는 tick/n/x/z/phase 및 엔티티별 순서/소수점 정규화 사용. snapshot은 JSON clone 후 ev 제거; restore는 배열·필드 검증 및 과거 필드 보정.
- main.finishNow: resultShown, fresh load, lastRunId, raid claim, starsFor/support, coinsFor×petCoinMul, campaignParts 등을 조합. settleEndless 별도 계산 및 lastRunId. saveRunNow는 campaign/endless 체크포인트, 기존 raid 이어하기 제외. 이 모드 차이를 유지하고 raid 복구 시 경보 존속/기존 종료 정책 검증.
- store.save: updated=Date.now, localStorage quota 시 run/corrupt 보조 제거·memory fallback. 새 저장은 silent success 금지; 원래 UI의 오류/복구 접근은 제공. 기존 운영 코드 건드리지 않음.

P0/P1: 규칙 누락/순서 변경, mutable global로 interleaved session 오염, 콘텐츠 ID 분기, 교차 상태 쓰기, 정산 중복/손실, RNG drift, 앱/렌더 timing, 저장/복구 실패. P2: 디렉터리 naming/대규모 스타일 정리/최적화 선행/완전 AST 호출 그래프. #275 자체도 전수 도달성 미검증이므로 미발견 규칙 발견 시 ID 확장/승인 기록; 기존 247 삭제 금지.

## AR-02 목표 구조

모듈러 모놀리스 단일 런타임. 아래 경로는 논리 경로(<root>/src 또는 assets 아래)이며 실제 위치 승인 전 확정하지 않는다. 이름은 AR-FEATURE-OWNERSHIP의 모듈 코드와 동일.

| 모듈 | 소유/공개 경계 | 금지 |
|---|---|---|
| K01 kernel | 단위·ID/수학·seed/RNG·hash·clock port·검증 오류 | catalog/도메인/UI import |
| C01 catalog | source compile, readonly indices, reference/condition/type validation, rule versions | 플레이 상태 수정 |
| B01 battle/motion,squad,collision,terrain | 판의 좌표/경계/병력/충돌/공통 tick primitives | 영구 상태/DOM |
| B02 battle/fire,weapon,ammo | 발사/탄/피해/탄 효과/콤보 | 직접 wallet 변경 |
| B03 battle/gate,hazard | 게이트/장애물 접촉·파괴·상호작용 | 진행/정산 |
| B04 battle/enemy,boss | 적/보스 행동/phase/경고/공정 판정 | 지역 ID 분기 |
| B05 battle/skill,special | 스킬·특수병·지원 효과/쿨다운 | 캐릭터 ID 분기 |
| G01 mode/campaign,generation | 캠페인/학습/보정/스테이지 구성/선택 패턴 | 다른 모드 상태 쓰기 |
| G02 mode/endless | 구간/카드/유물/변이/빌드 | 영구 보상 쓰기 |
| G03 mode/defense | 직접 방어, 고정전선, 판내 시설/파손 ledger | 영구 시설 수리 직접 수행 |
| M01 domain/progress,settlement | 기록·별·진행/정산 orchestration | UI·storage 직접 접근 |
| M02 domain/roster,growth,loadout | 소유·성장·호출·편성·스냅숏 | 전투 중 영구 수정 |
| M03 domain/defense | 경보·자동/위임·수비대·구매·설치·수리 | 판 내 상태 직접 쓰기 |
| M04 domain/wallet | 재화/아이템/설계도/거래 검증·delta | 다른 owner 상태 쓰기 |
| M05 domain/town,services | 인구·시간·꾸미기·파견·의뢰·연구 | 전투 loop |
| N01 scene | occurrence/장면 큐/선택/회상/기록/기존 녹음 기능 | 임의 실행/서사 원문 규칙 |
| N02 relationship | 인연·일상 대화/모닥불/관계 조건 | 다른 상태 직접 변경 |
| N03 notice | 획득·정산 영수증의 표시 projection, 소식/ack | 보상 자체 지급 |
| A01 application | command admission, single writer transaction, active session lifecycle/checkpoint, explicit cross-owner sequencing | 세부 계산 복제 |
| U01 UI/navigation,input | screen router, controls, tutorial/demo, projection | 직접 mutation |
| U02 presentation | battle/town/scene render and cue, asset resolve | 판정·RNG 소비 |
| U03 platform/settings | 음향·진동·저사양·설정 UI | 전투 판정 변경 |
| P01 persistence | repository CAS, version, receipts 저장, backup/restore | 경제 계산 |
| P02 telemetry | 로그, 부품 기록, 출격 조언 projection | 전투 권위 변경 |
| P03 shell | offline/cache/version/patch info | 콘텐츠 규칙 |
| T01 tests/bots | 기준 봇/인간 모방/fixture/oracle | 출시 런타임 의존 |

의존 방향: UI→A01 ports→M/N/G→B→K; C01→K 및 데이터 정의만. M/N 서로 직접 import 금지, A01이 readonly fact snapshot 및 owner별 reducer를 순서대로 실행. B01~05는 sibling 순환 import 대신 순서가 명시된 mode coordinator, 공유 typed BattleState 내부 slice와 명시 호출; 같은 tick에서 읽어야 하는 값은 기존 step 순서를 재현. 상태만 공유하는 ECS 프레임워크나 비동기 전역 event bus 불필요. P01/P03 adapters는 A01이 주입; render는 projection만. T01 외 생산 코드가 테스트 fixture에 의존하지 않음.

### 공통 규칙 카탈로그 (실제 수치 정본은 legacy source; 추출 시 literal 대조)
| 규칙 family | 실행/데이터 경계 | 보존 검증 |
|---|---|---|
| R01 motion/collision | move input, accel/decel/turn/edge/lane/pad/wind, radius/cap, hit shape/순서 | F01/02/04; 동일 입력 tick |
| R02 gate | signed add, mul, ceil div, unit grant; shot raise/reverse, choose row; special은 B05 | F03; 음수/상한/동시 접촉/전멸 |
| R03 obstacles | damageable, contact, timed mover, trigger zone, path divider, chain/compound; 드럼/불/톱/미로의 상이한 행동 유지 | F04 모든 25 ID, 타이밍/해시 |
| R04 enemy | chase/spit/split/shield/explode/cart/leap/heal/steal/fire/burrow/cannon/freeze/charge/brute typed behaviors; cooldown/threshold/target | F05-01~14/27~28 |
| R05 boss | approach/contact/rage/knockback, slam/barrage/dash/wall/compound patterns; phase scheduling, fair warn & hit limits | F05-15~26; phase·warning·hit outcome |
| R06 gun/ammo | fire pattern/rate/range/pierce, effect modifiers and caps; rifle/shotgun/sniper, proc/stack/frost etc. data | F07/02-04; order and rounding |
| R07 skill/special | timed stat modifier, heal/shield, spawn/projectile, targeted damage, cooldown/proc, unit gain/level; combo modifiers predicates | F06; each existing kit and synergy |
| R08 generation | seeded attempt, pattern selection/placement, learned flags, table lookup/fallback, calibration bot and expected power | F03-07/08, F08/09/38; stage layout and candidate ordering |
| R09 endless | segment/lap/offer/reroll/rarity/upgrade/evolution/awakening/relic/mutator/synergy; pause semantics | F10/11; card sequence/RNG/caps |
| R10 raid | alarm selection/expiry, direct/fixed/repair front, facility effect/block/attack/supply/breach/panel, auto odds/hire/consumables | F12~15; 36 cells and old raid |
| R11 economy | price/cap/rounding, growth/parts/call/pity/pack, stars/first win, coins, receipts | F16~19; literal delta and duplicate |
| R12 town | rescue/migration/day/buildings, decoration/joy, dispatch, quest, lab | F20~25; service transitions/deltas |
| R13 scene | trigger facts, step types, choice, replay, first/seen, recorded audio/roster legacy features | F26~28; replay/claim/condition |
| R14 presentation/platform | cue, HUD, navigation, pause/settings, demo, audio/offline/backup/telemetry | F29~38; input, screen, storage and performance |

타입이 다르거나 실행 순서/부작용이 다르면 별도 규칙을 유지한다. 예: boss slam과 enemy contact, 자동 방어와 직접 방어, battle modifier와 permanent grant를 하나의 effect DSL로 합치지 않음. ID 문자열 조건은 콘텐츠 관계 조건/카탈로그 조회에는 허용하고 엔진 분기에는 금지; behavior type은 허용. 기존 특수 케이스는 named semantic behavior/combination rule로 1:1 먼저 추출하고 중복 일반화는 비교 PASS 뒤.

## AR-03 데이터/계약 (구현 전 사용자 승인 및 K01/C01에서 세부 타입 확정)

명시적 안정 ID(namespace + opaque string), 단위 suffix: Sec/M/Px/Pct/Ticks, 정수 재화/병력, uint32 seed, 유한 수치. 기존 float 계산과 반올림 위치 유지. 관계:
- ActorDef(id, kitIds, supportKitIds, growthTrackId, assetRefs); Kit/SkillDef(id, trigger, cooldownSec, durationSec, ordered effects, cueId); SpecialDef(id, levelTable, behavior, stats, effects); Weapon/AmmoDef(id, fire/impact kinds, scalar curves, unlock condition); ComboDef(id, required tags/refs, ordered modifier).
- Enemy/BossDef(id, stats, behaviors[], phase rules[], patternIds[], cueIds); PatternDef(id, trigger, target, timing, shape, typed params); Gate/Hazard/EncounterDef(id, shape/row/lane, op/behavior, params, spawn rules, references).
- StageDef(id, worldId, mode, sequence, encounterId/generatorProfileId, learningProfileId, rewardId, starRuleId, eventRefs). GenerationProfile(algorithmId, seedPolicy, weighted patterns, caps, attempt limits, calibrationTableRef, fallback). Stage number as data only; legacy generator ordinal parameter permitted for preservation, not content ID comparison.
- FacilityDef(id, slots, level costs/stats, effects, assetRefs); GuardClass/Equipment/Item/Relic/Card/Mutator/Research/Decor/Dispatch/Quest/Service definitions with typed actions and refs; separate CurrencyDef/PriceTable/RewardTable/GrowthTrack.
- SceneDef(id, trigger, conditions, ordered steps, choices, grantRef, replayPolicy); event/notice definitions and assetKey→rendition/approved fallback. Existing content source/IDs remain owner-controlled, only compiler transforms; AR does not ingest narrative.
- Catalog {schemaVersion,rulesVersion,contentHash, definitions indexed by namespace}; schema/semantic validation pre-run, read-only runtime. Reject duplicate/unknown IDs, invalid typed refs, missing required params, nonfinite/overflow, incompatible units, invalid weights/divisor, unauthorized cycles, unknown behavior, mandatory asset absent; optional approved fallback/omit recorded. Fixture catalog distinct from release. No eval/raw JS. Error path includes source/ID/field/code; startup blocked on invalid required content.

Illustrative TS-shaped interfaces (language-independent contract; not compiled code):
```ts
type Id<K extends string> = string & {readonly __kind: K};
type BattleEffect =
 | {kind:'stat';target:Target;stat:BattleStat;op:'add'|'mul';value:number;durationTicks:number}
 | {kind:'heal'|'shield'|'damage';target:Target;amount:number}
 | {kind:'spawnProjectile';patternId:Id<'pattern'>}
 | {kind:'gainUnit';specialId:Id<'special'>;count:number};
type Predicate = {kind:'all'|'any';terms:Predicate[]} | {kind:'not';term:Predicate}
 | {kind:'compare';fact:FactKey;op:'eq'|'gte'|'lte';value:number|string|boolean};
type Grant = {kind:'currency'|'item';id:string;amount:number} |
 {kind:'unlock'|'join';id:string};
interface GenerationContext {seed:number; rng:RngState; mode:Mode; legacyOrdinal:number;
 attempt:number; learned:readonly string[]; caps:Readonly<Caps>; calibrationVersion:string}
interface BattleSession {step(input:BattleInput):TickOutput; choose(cmd:ModeChoice):Outcome;
 checkpoint():BattleCheckpoint; projection():Readonly<BattleProjection>; result():BattleResult|null}
interface BattleFactory {create(config:BattleConfig, catalog:Readonly<Catalog>, loadout:LoadoutSnapshot):BattleSession;
 restore(checkpoint:BattleCheckpoint, catalog:Readonly<Catalog>):BattleSession}
interface OwnerReducer<S,C> {apply(state:Readonly<S>,command:C,facts:Readonly<Facts>):Outcome<S>}
interface Repository {read():ReadResult; commit(expected:WriteGuard,next:SaveEnvelope):WriteResult}
```
Target/Stat/Mode/FactKey are closed tagged unions extended only by actual rules. The effect variants above are initial families, not a claim of exhaustive legacy payloads; B02~05 and G03 preserve every behavior, exact union member/field and default literal in their extraction manifests before implementation. Separate domain grants, scene steps, enemy behavior and facilities. Predicate depth limited, typed fact access, pure evaluation; missing fact distinct from false. Conditions cannot read DOM/time or mutate state. No universal arbitrary action.

State ownership: BattleState (mode, tick, phase, rs, squad, projectiles, gates/hazards/enemies/boss, skill/special, modeSlice, stats) per session only. Permanent GameState contains M01 progress/run results, M02 roster/growth/loadout, M03 alarms/guard/facility, M04 wallet/items, M05 town/day/services, N01 occurrences/history, N02 relation, N03 notices, U03 preferences, P02 logs. LoadoutSnapshot frozen at start, resolved scalars applied once. SaveEnvelope {schemaVersion, rulesVersion, catalogHash, revision, writerEpoch, game, active, receipts}; Active = none | battle checkpoint | scene checkpoint | pending settlement. Checkpoint includes generation config, complete future-affecting mutable state and RNG cursor; ephemeral cues/FX excluded. Backup new schema with checksum, read/validate before explicit restore, never overwrite existing data on invalid input. No legacy import requirement; legacy oracle still used.

Commands with cmdId/revision: startRun(mode,stage,loadout), tick(input), chooseCard/reroll, pause/resume/abandon, settle, purchase/upgrade/equip/call, defenseAction, serviceAction, sceneAdvance/choose/ack, settings, export/import/reset. Tick is session-local fixed step, not per-tick permanent commit. Queries return readonly projections (battle HUD/entities, progress, wallet, town, scene, offers, status); no direct UI access to mutable game/session. Events typed domain facts (RunStarted, RunEnded, EnemyKilled, GatePassed, FacilityDamaged, CurrencyChanged, ProgressChanged, SceneQueued etc.) collected in ordered output, explicit application orchestration, not general pub/sub. VisualCue distinct from authoritative event; projection includes timing, entity refs and asset keys. User-facing errors invalid/unsupported/blocked/stale/storage/corrupt/incompatible; no partial commit on reject.

Start: validate admission and all references, allocate runId/seed, freeze config/loadout, commit active marker before allowing play. Tick fixed legacy DT/sequence, no wall clock inside simulation, G02 offer freezes tick, mode owns end/abort and result construction. Pause/resume via active state; preserve legacy direct raid non-resume policy (unresolved alarm retained) unless later approved. End: immutable mode-specific result + collected coins/kill/stars/ledger/terminal cause, settlement computes legacy order for each mode; campaign first-win/parts/bonus/day/relationship/quest, endless milestone/record, raid reward/injury/scar/repair differ. M04 applies validated delta, other owners explicit reducer sequence, receipt inserted with runId+source and committed atomically with effects/active clear. No duplicate claim even concurrent tabs: revision/epoch CAS, stale writer read-only and explicit takeover, receipt durable for any still-replayable run; no unsafe pruning. Aborted run policy captured from legacy per mode, not assumed to share BR-C runner abort. Commit failure keeps pending result and retry same cmdId; UI never presents paid before commit. Storage failure visible, no automatic wipe. Backup/restore cross-version unsupported by default, same-new-schema support. Day/clock injected, no implicit wall-time game progression introduced.

Determinism: preserve legacy SIM11/hash/seed input and RNG consumption for equivalence fixtures; session-local generation context and RNG, no mutable RCAP/LEARN_ON/TEACH globally. Retain legacy keyed versus sequential RNG distinctions; mates Math.random can be injected (same draw sequence/distribution) and seed persisted for reproducible tests; visual random separate. New canonical hash may coexist but cannot replace old oracle. Interleaving test A/B vs isolated, no clocks/DOM inside rules, snapshot/restore hash per tick. Runtime table regeneration is prohibited unless verified identical and approved. No balance change by generic rounding.

## AR-04 reuse, execution and verification

| Source | Decision | Rationale / condition |
|---|---|---|
| squad/core.js calculation/step/generator | maintain/extract, then generalize | primary oracle; same order, literal and edge cases. No rewrite of combat as first step |
| squad/caltable,cyctable,raidtable and tools | retain | version/seed/bot parity; preserve fallback/attempt order |
| squad/roster, facilities, guard, defense, mates, town, bond, village, send, quest, lab, deco, chronicle, brstate | extract existing rule families; owner adapters | mature functionality; remove shared state coupling via explicit inputs/outputs; no content reanalysis |
| squad/render/views/main/audio/music | keep presentation, extract lifecycle/settlement | legacy UX/game feel; projection adapters before replacements. Render bodies not reviewed in this phase |
| squad/store/save | legacy oracle; reimplement new persistence | no migration, must preserve new save/restore/backup/error UX |
| squad-next/src/contracts/battle,commands,query,state,ports,save,scene,condition | adapt concepts and types | fixed step, typed commands, mode sessions, catalog and projection. Coverage must expand for 247; state shape and ID namespaces not adopted wholesale |
| squad-next/src/contracts/catalog.ts | selective reuse of discriminated schemas/validator | ~56KB and many typed defs already; split by domain, do not make legacy depend on narrow BR-C catalog or require all BR-C content |
| squad-next/src/battle/common/math.ts | differential gate/radius/RNG/contact tests before reuse | real mismatch: applyGate clamps nonnegative and n===0 terminal; legacy applyOp uses only upper cap, unit add alias and default div. Invalid op rejected at compiler, valid legacy paths compared. Radius cap explicit useful |
| squad-next/src/contracts/determinism.ts | adapt canonical serialization and seed port, not blanket substitute | different seed derivation/keyed rolls risk drift |
| squad-next/src/domain/settlement.ts | reuse pattern, not reward formula | Runner-only record/calculate/apply, aborted no reward, row rounding; legacy coins/parts/day/raid/endless differ |
| squad-next/src/app/application,loop,handlers,ops, platform/idb-repository | reuse candidate lifecycle/CAS/injected ports | verify complete actual handler coverage, tick/slowdown/checkpoint policies and recovery; no direct merge |
| squad-next/src/domain/roster,grants,facts, content/assets, scene-player | adapt resolver/loadout/conditions/player | existing tests and typed facts useful; preserve legacy extras incl recording/replay, aliases/omit vs missing distinct. Asset resolver currently maps unknown to absent; required missing validator must block |
| squad-next UI/render and compiler, other test files | selective evaluate per owner | directory/exports checked selectively; no claimed functional parity. Frozen open PRs not included unless exact head independent review, user approved |
| #276 | reference only | no merge; source-equivalent analysis branch |
| #274 | reference only | no merge/review/reopening by AR; no arbitrary feature/branch decisions |

Language/path options: (A) recommend legacy JS ESM extraction + JSDoc and dev-only type/check tooling initially, keep deployed squad path untouched during design; low translation risk, existing Node tests/Pages no build. (B) target TS/Vite in isolated new development path, better contracts/Zod, more translation and bundling/SW/CI/asset complexity; squad-next package uses Node>=22.16 TS5.8.3/Vite8.4.2/Zod3.25.76; frozen branch is donor only. (C) wholesale new squad-next continuation not recommended: BR-C narrow scope and unproven equivalence. User must choose actual target directory/language/build before product implementation; preserve existing production path until explicitly approved cutover. Can start first evidence-only package in tests/work path after approval independent of product choice.

### Work packages
All IDs are AR-I-*; mapping file lists exact AS-IS IDs per package; zero-ID foundation C01 allowed. Actual file paths below are existing source candidates plus logical destination from module table. No blanket change of existing files; each owner gets isolated PR, fixtures for dependencies; shared integration A01 only. Difficulty H/M/L and model recommendation H=high reasoning architecture/engine, M=medium implementation, L=standard/medium, independent high for critical review (no vendor requirement).
| ID | source → target / disposition | depends | completion test | difficulty |
|---|---|---|---|---|
| T01 | tests/run,endgame,bots,raidfront,tools bench/calibration → oracle harness; maintain/extract | none; first | exact SHA baseline, golden and seeded replay, feature ledger with 247 entries | H |
| K01 | core hash/rng/DT/units/caps, next math/determinism → kernel; extract/adapt | T01 | literal vector, two sessions isolation | H |
| C01 | roster/core definitions + next catalog/condition/compiler → catalog; extract/generalize | K01 | validation, compile/ID/type/cycle/fixtures; no content edits | H |
| B01 | core step/motion/squad/collision → battle primitives; extract | K01,C01 | fixed tick/edge/cap/boundary parity | H |
| B02 | core fire/bulletsUpdate/ammoHit/roster → fire/ammo; extract | B01 | hits/rounding/synergy parity | H |
| B03 | core rowsUpdate/applyOp/props/saws/pads/zones → gate/hazards; extract | B01 | each gate/hazard fixture and row ordering | H |
| B04 | core foesUpdate/hitFoe/bossPatUpdate/bossUpdate → enemy/boss; extract | B01 | each foe/boss pattern, warning and phase | H |
| B05 | core castHero/heroUpdate/specialsUpdate/roster → kits; generalize | B01,C01 | all kits/combos/cooldowns/units, new ID fixture | H |
| G01 | core buildLevel/prepareCycle + caltable/cyctable → mode/campaign; extract | B01~05 | L1~60 golden, learned/attempt/cycle/fallback | H |
| G02 | core buildSegment/newEndless/cards/relics/mutators → mode/endless | B01~05 | multi-seed segment/card/pause/restore | H |
| G03 | core buildRaid/newRaid/facilities → mode/defense | B01~05 | D8 36 rows, legacy repair, facility ledger | H |
| M04 | store/roster/guard economic helpers → wallet | C01 | integer costs, insufficient/retry/no partial delta | M |
| M02 | store/roster/mates → growth/roster/loadout | M04,C01 | progression cap, all calls/pity/slot/passive parity | H |
| M01 | main finishNow/settleEndless/core starsFor/coinsFor/store → progress/settlement | M04,M02, G01~03 result contracts | all results, reward vectors and ordering | H |
| M03 | guard/defense/facilities → alarm/guard/facility | M04,C01,G03 result contract | auto odds/consumables/repair/alarm/guard parity | H |
| M05 | village/town/deco/send/quest/lab → town/service | M04,M02,M03 query contracts | day/income/dispatch/deco/quest/research fixtures | M |
| N01 | chronicle/story runtime code → scene player/occurrence | C01,M01 query contracts | conditions/replay/choice and legacy extra features | M |
| N02 | bond/village → relationship | M02,M05 query contracts | point/level/camp/paired dialogue triggers | M |
| N03 | br/brstate/village → notice | M01/M02/N01 event contracts | receipt projection/ack/unread ordering | M |
| P01 | store/save + next IDB repo → repository | K01, C01; game envelope contract | corruption/quota/two-tab CAS/backup/atomic commit/crash | H |
| P02 | playlog/insight → telemetry | B/G result, M04 event contract | log/parts/advice equality, no RNG impact | M |
| A01 | main + next app/loop → application | G/M/N/P01 contracts; integration all | start/step/pause/abort/recover/settle and fault injection | H |
| U01 | main/index/view → input/navigation | A01 projection/command contract | touch/key, pause/demo/tutorial/back, no double skill | M |
| U02 | render/*view/townworld/townscene → presentation | A01 contract,C01 | mobile 390×844, visual timing, asset fallback | H |
| U03 | audio/music/main settings → platform | A01 settings contract | audio/vibration/low/hold controls | M |
| P03 | sw/patch/index → shell | target path/build decision; final integration | cache/offline/PWA/version test; no deployment before approval | M |

Parallel waves: T01 → K01 → C01 → B01 + M04 + P01 (envelope agreed) → B02/B03/B04/B05 independently with integration coordinator reserving tick order → G01/G02/G03 in parallel; M02 then M03/M05 and M01 by result contracts; N01/N02/N03/P02 by interfaces; UI shells can use fixture projections once contract fixed; A01 integrated before product connection, P03 last. For shared files, no parallel writes; source extraction copy to independent modules, final wiring single owner PR. Do not cherry-pick frozen PR wholesale. Each package must document exact source SHA, file/symbol mapping, numeric/behavior manifest, tests, excluded paths, ID evidence, independent review. Existing feature ID may involve several packages; primary owner closes only after collaborators' contracts/evidence. No new feature until parity gate.

### Equivalence gate (not executed in this design)
1. Freeze baseline source and tests at main SHA. Execute legacy tests node --test squad/tests/*.mjs and tools as appropriate in AR-I-T01; baseline failures explicitly recorded (not normalized away). Existing hash L1~60 with two bots, all mode seeds and stage/calibration layouts; compare stage placement, tick-level legacy observable states, event order and terminal/settlement deltas. Canonical new state projection to legacy fields; no fixture expectations edited to make pass.
2. Unit boundary matrix for every mapped L3 ID; table contains ID→fixture(s)→oracle→expected/actual→PASS/FAIL/HOLD→head. Numeric boundaries (ceil division, zero/death, cap, timing, collision simultaneous, cooldown, costs, pity, repair); synthetic new IDs for behavior reuse, existing IDs exact compare. Every rule literal transferred with source anchor. Distinguish genuinely duplicate names from separate behavior.
3. Deterministic: same seeds+input tapes+attempts, exact legacy hash when equivalent projection; where structure changes compare full normalized state and RNG cursor; divergence first tick capture. Save restore across offer/phase/boss/terminal; interleave independent sessions; no global context bleed. Store new schema validate; fault injection before/after atomic commit and competing tabs, receipts, backup, corrupted data, quota, offline. Legacy migration-only expectations excluded solely for new target, keep legacy suite unchanged.
4. Statistics: reuse legacy bots, fixed defense 36-cell/legacy comparator with existing acceptance bands and exact config; compare mode win/time/loss/reward distributions and generation fallback performance. No new thresholds without baseline. Mobile real input/performance and console, card/choice/pause/visual cue/audio/offline; maintain legacy rendering performance, measure device/environment baseline and report. Existing art/story test execution only for integrated runtime, not reanalysis here.
5. Gate: 247/247 mapped and evidence PASS (or explicitly approved exception, never silently deleted), P0/P1=0, independent exact-head review, no silent balance/UX drift, old product untouched until cutover approval. P2 backlog. Then remap TO-BE 80 functions against refactored architecture, evaluate surplus, implement gaps, content integration.

## Decisions / HOLD
- User-approved direction: preserve all 247, data-driven modular architecture, no migration for new target, no product code changes in this phase.
- Proposed by architect: module names/work ordering, JS-first extraction preference and new persistence CAS, explicit typed reducers, differential oracle rather than replacement hash. User approval needed for actual target path/language/build, new save schema/storage namespace and deployment switch, and first implementation kickoff.
- P1 open: precise full call graph and per-behavior data payload/default/ordering inventories not independently verified; source bodies sampled, regex not AST, no execution. Assign to T01/K01 and feature packages as pre-implementation acceptance, not falsely complete. #275 247 owner assignments complete but individual feature equivalence unknown. Next frozen PRs not exhaustively reviewed; #274 content not read by scope. No claim of full contract compatibility.
- First executable package AR-I-T01: user approves evidence-only work; freeze verified source, create independent baseline harness/247 evidence ledger, test unchanged product, record failures and explicit scope; no product modification, no merge without user. K01/C01 start after baseline and target decision.
