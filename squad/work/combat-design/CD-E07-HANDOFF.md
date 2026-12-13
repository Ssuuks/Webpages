# CD-E07-0 — 제품 전투 단일 경로 Cutover 인수 및 실행 작업판

## 0. 착수 상태 / 범위

- 기준 main `d6d61de89c511ca5ffbf43f23d205769a60bd907`: #337 E06 merge 완료. E06 최종 HEAD `1475f4af15ded25e6747a5d040c979b5ab477303`, [CI 418/418](https://github.com/Ssuuks/Webpages/actions/runs/49049755590) success, [독립 재검증](https://github.com/Ssuuks/Webpages/pull/337#issuecomment-7663461879) P0/P1/P2=0. 237 기존 추적행 + FOE §5 12 신규 인수. 담당자 스트레스 64 seeds / 49,892 ticks / JSON restore 110 / mismatch 0(독립 전체 재실행 아님).
- L2 rules/schema/state 11/7/7, Battle rules/schema/state 7/5/4. 실제 production content는 battle/product.js에 이미 완성. 제품은 여전히 legacy 경로. E06 완료와 E07/E08 제품 완료는 다름.
- 목표: 실제 squad/의 5모드(캠페인·학습·순찰·무한·방어전) + 타이틀 시연·복구 의뢰 등 실제 전투 진입점을 동일 BR/L2로 전환, 옛 B01~05 실행과 중복 전투 정의 제거. 기존 게임 구조·권리·조작·정산·공급 유지, 승인된 전투 차이 허용. 자동/위임은 기존 비실전 추정 정책을 유지.
- E07은 **연결/전환 작업**, E05/E06 재설계, G/M/N/P/A/U 전면 재개, 서사/아트 일괄 교체, CD-BAL, G02-FUT-REVIVE/RESONATOR 재설계는 금지. 현재 정상 플레이에 필요한 provisional 최소 조정만 근거 기록. 운영판 없음; 단일 ESM squad/, 신규 구 저장 마이그레이션 요구 없음. 영구 사용자 데이터/권리/정산 보존은 필수.
- 원본 우선: [COMBAT-TRANSITION §2](COMBAT-TRANSITION.md#2-확정-추진-방향-2026-12-12-사용자-후속-결정), [CD-E03-ARCHITECTURE](CD-E03-ARCHITECTURE.md) §§4,6.15,8–14, [CD-E06-T-RESULT](CD-E06-T-RESULT.md)의 E07 계약과 최신 결정/재등록/재검토, [CD-DIFF-LEDGER](CD-DIFF-LEDGER.md). AGENTS/PLAN §0, M02 loadout/기존 writer 계약, 해당 모드 소유 코드만 조회. 이 문서는 실행 지점/우선순위이며 새 규칙 SSOT 아님. 최신 사용자 결정이 옛 문서보다 우선.

## 1. 구현 경로: 한 통합 책임자, 순차 게이트

권장: 한 E07 통합 브랜치(Draft)에서 A→B→C→T 순차 커밋, 각 게이트 실제 시험. 다음 세션이 총괄 겸 엔진을 맡아 A/B를 함께 진행 가능. 문맥/도구 한계나 UX 전담 분리가 필요하면 정확한 HEAD/남은 파일/시험을 PR에 인수하고 동일 브랜치 또는 명시적 선행 PR 위에서 이어감. 모드별 병렬 core/main 변경 금지. E07-0은 문서 PR만, 제품 코드 미변경. 제품 cutover 완료 전에 사용자 머지/완료 선언 금지; 별도 선행 PR로 adapter를 추가하는 경우 legacy 제품 경로는 그대로 둔 준비 코드만 머지 가능하며 E07 최종에는 단일 경로. 자동으로 구 엔진 fallback 금지.

| 게이트 | 구현 범위 | 통과 조건 |
|---|---|---|
| A | 공통 product session·StageSpec/loadout/result bridge, 캠페인·학습·순찰·시연 | 실제 제품 입력→BR/L2→완주/패배→기존 정산, 시작값/성장/난이도 투영, 새 저장 계약 및 실제 데이터 fixture |
| B | 무한모드 및 직접 방어전/복구 의뢰, 기존 정책 최소 연결 | 실제 카드/상자/유물/변이/단계·보스 ledger·offer 재개/복원, 방어전 시설/파손/전선/결과, auto/위임 기존 의미 |
| C | 신규 BP view/cues로 화면·HUD·입력·음향·학습 안내 연결 | 390×844 실제 화면/콘솔, 4티어 혼성·탄 외형/예고/시설/보스·선택 화면. A/B에서 최소 projection 계약을 먼저 제공 |
| T | 제품 import graph 및 구 전투 실행/중복 정의 제거, 버전/기준선, 통합 | 5모드 제품 시작→종료 Node 봇 및 실제 UI 대표, 새 checkpoint·결과/정산·고정 oracle 보존, 모든 실전 공격 L2 단일 권위, 정확한 head CI·독립 리뷰 |

모든 게이트에서 실패의 실제 원인만 수정. 30→80, P0/P1 해결, P2 owner/gate 기록. E08에서 독립 전수 요구사항, 실제 플레이/성능, AR 재개 승인. 제품 연결 막는 공통 admission/projection 누락은 A에서 최소 범용 계약으로 보완 가능(아래 §3), 전투 효과 재개발이나 개별 ID 분기는 금지. 의미 변경은 사용자 결정 필요.

## 2. 실제 코드 연결 지도 (기준 SHA에서 확인한 파일·심벌)

라인은 기준 SHA의 탐색 앵커이며 이후 변경 가능. 전체 파일을 반복 읽지 말고 심벌 주변 및 import 소비자만 조회.

| 구역 | 실제 기존 호출부/정본 | 연결/보존 목표 |
|---|---|---|
| G01 생성 | core.js L1561 buildLevel/buildLevel0, L4554 prepareLevel; CAL/CYC, CHUNK, UNLOCK, LEARN, seed VERSION, golden/par | 기존 생성/해금/회차/학습 소개 순서/태그 유지. 전투 판정 없이 StageSpec 및 mode metadata로 변환. 기존 보정/봇 의존 부분은 신 기준선으로 명시 분리 |
| 일반 출격 | main.js L1302 tryStart, L1402 startLevel, L1536 prepareRun, L2673 begin; heroForRun/petsForRun/ammoForRun/gunForRun | 기존 비용·영웅/지원/탄종 및 영구 권리 확인 후 공통 세션 생성; 재시작·포기·순찰·학습 포함 |
| 시연 | main.js L494 startAttract, L4042 frame의 종료 후 newGame | 실제 판정 수행하므로 신 runtime 단일 경로. 정산/저장 금지, 시연만 |
| G02 생성 | core.js L1754 buildSegment/buildSegment0, L2031 newEndless, L2125 cardPool, L2306 cardPool2, L2322 makeOffer2, L2682 pickCard, L2749 makeOffer3, L2802 rerollCards, L2833 pickCardB, L2977 endlessCoins, L5279 finishEndlessBoss | 기존 mode/offer/경제 정책을 순수 데이터/명령 공급으로 추출. build:2 현재 활성; 이전 모드 임의 활성화 금지 |
| G02 화면/정산 | main.js L1919 tryEndless, L1938 startEndless, L2000 prepareEndless, L2042 settleEndless, L2092 finishEndless, L2255 cardText, L2366 renderPick, L2556 rerollPick, L2632 choosePick | 3택/교체/드롭/희귀·전설, reroll 비용/권리, 구간·보스 grade, 보상 RNG/알/정산 receipt 유지. runtime의 transactional command 성공 후 mode bookkeeping commit |
| G03 | core.js L3234 buildRaid, L3308 newRaid, L3421 advanceRaidFront; main.js L1461 startRaid; defense.js L368 raidOpts, facilities.js L9 getDefenseLayout, guard.js L94 claimDirectRaidSettlement/L243 raidRecord/L253 winRaid | 실제 방어전 fixed front + 복구 의뢰, 기존 수비대/소모품/시설 레벨·배치·파손/보상. 자동/위임 추정 defense.autoCalc/autoDefend/hireDefend 및 영구 시설 구매/복구 유지 |
| 로스터 | domain/loadout.js projectLoadout, ammoSlotDecision, previewAmmoSwap; mates.js/resForRun/runSig/leadStar, roster.js 및 store.js 권리 | M02 영구 facts → E06 ID, kitMode, kitLevels, 특수병/영웅/지원/시작 병력/화력·방탄 및 영구 강화. 효과 중복 적용 금지 |
| 앱 루프 | main.js L180 currentInput, L3192 handleEvents, L4042 frame, L4232 pressSkill, L4248 restartRun | DT 유지/최대 5 step, offer/pause/guide freeze, dir/tx/skill 변환, 매 tick cue 소비 1회, 입력 및 효과 재생 분리. terminal 뒤 결과 연출 지연 유지, 정산 1회 |
| 저장 | main.js L442 pendingRun/L1331 abandonRun/L3037 saveRunNow/L3048 resumeRun/L3599 finish/L3626 finishNow, save.js L11 saveRun/L17 loadRun/L29 clearRun, persistence/envelope.js validActive/verify | 기존 writer/lock/receipt 보존. 신규 BR checkpoint + mode state/metadata 저장; 저장 실패/탭 중복/재개/포기/백업 검증. 방어전 이어하기 없음, 구 판 저장과 영구 데이터 구분 |
| 결과 | main.js settleIfOver/settleEndless/finishNow, core starsFor/parFor/coinsFor, playlog.js entryOf, guard.js raidRecord, defense.raidBellReturned | BR result + mode ledger → 기존 기록/별/코인/보스 보상/시설 결과. 통계 귀속 새 역할 ID 매핑. 새 rules 기준선, 기존 oracle 동결 |
| UX | render.js L5 core import, L249–637 formation helpers(composeSquad/nextComp/formArrange/formationPlan/muzzleOn), L638 createRenderer; main.js setBossPats/updateHud/updateHeroUi/updateSpChips/watchTips | BP read-only projection + metadata. 기존 배치 알고리즘 재사용, 화면에서 전투 판정 재실행 금지; art metadata/visualKey만 참조 |

기존 core.js 5,332행/main.js 4,395행 수준/render.js 5,143행 규모. 경계별로 옮기고 불필요한 파일 전체 재작성 금지. 추가 import 소비자는 작업자가 자동 검색하여 체크한다(이 문서는 전수 import graph 분석 아님).

## 3. A에서 먼저 해소할 구체적 연결 계약과 확인된 차이

### 3.1 초기 조건/성장/스테이지 수치 — 현재 API를 그대로 쓰면 권리/난이도 누락 위험

실제 소스에서 확인:
- battle-allies.js L145 `bsquad:main` start=10,nMax=9999, weapon=rifle. runtime.js createBattle L144는 sqDef로 초기 병력, init L749는 기본 source/특수병을 생성, result L705의 start도 sqDef.start. 기존 제품 newGame/prepareRun은 opt.start/fire, 성장과 모드별 병력 상한을 사용한다. E06 시험의 grantTroops로 추가하는 방식은 실제 출격 시작 병력/장부를 정확히 표현하는 계약이 아니다.
- runtime.js admitStage L68–106은 StageSpec rows/foes/props/window/speed/arenaZ/walls/pads/winds/zones, z 또는 z0 정렬. foes row def/x/z/at, prop def/x/z/group/rewardKey. foes.js spawnFoe L19와 enterArena L167은 catalog hp/attack/speed/shape, field.js propWindow도 catalog HP 사용. legacy buildLevel/newRaid/buildSegment는 실제 생성 HP/공격/보스 grade 및 스케일을 가진다. 단순 ID 매핑으로 기존 회차·성장·보스 난이도 전부 동일해지는 것이 아님.
- runtime.js admitConfig L108–140: runId/uint32 seed, squad ID, mode.win boss|distance(endZ)|none, loadout specialCap/specials(종류당 1), facilities(def/x/z/level/active), hero/supports ≤4, kitMode attack|defense, kitLevels 1..10, referenceTroops 조건. gear/별/연구·시작 병력, 초기 특수병 레벨, 방어 방탄 및 현재 단계별 생성 스케일을 기존 config에서 실제로 공급할 수 있는지 먼저 점검. 기존 M02 투영을 중복 적용하지 말 것.
- 우선 기존 modifier 및 지원 명령과 정적 정의를 사용. 부족하면 **정적인 전투 정의와 판별 시작/encounter 인스턴스 수치를 분리하는 최소 typed config/StageSpec 계약**을 도입한다. 예: 초기 병력·상한·무기·초기 level/성장·유한 스케일, 적/물체/보스 인스턴스의 필요한 수치(실제 구현에 맞춰 정확한 필드를 검증). catalog를 개인/모드마다 재컴파일하거나 identity를 바꾸지 않는다. 상태/장부/복원/requiredAhead 및 생성 경로 일관성, validation/버전·hash 계약에 필요한 최소 변경과 시험. 콘텐츠 ID 전용 분기, 임의 배율/권리 축소, 가짜 초기 gain, 직접 state() 수정 금지. 승인 범위를 벗어나는 실제 게임성 선택은 P1/HOLD 결정 대장으로 반환.
- 기존 난이도 산식 완전 동등성은 목표 아님. 그러나 시작 병력·강화·회차·특수병 성장·보스 변형·방어전 차등의 구조가 살아야 한다. A의 gate는 최소 1/2/3회차 동일 레벨 및 서로 다른 loadout 차이 확인. B는 초기/후반 구간, 일반/정예/대왕, 고정 전선 스케일 확인. 데이터 불일치를 단순 provisional로 숨기지 않는다.

### 3.2 Production API (실제 파일)

- battle/product.js: `createProductBattleContent()` async compile once before session, immutable identity. `productBindings`, `projectWeaponModifiers({weapon,gunTier,ammo:[{id,tier}]})` gunTier/ammo tier 0/1/2, ammo keys pierce/burst/rapid/frost/shock/acid/execute. 구 cure ID는 실제 E06 binding/최신 변경 기준으로 매핑, 기존 해금 권리 보존. 기본+진화 profile 중복 선택 금지. `projectComboModifiers`는 승인 활성 8조합만. 레벨 원천별 mod 교체는 제거/add를 한 `setMods` command에.
- `productRequiredAhead(content,stage,{facilityMaxZ,initialSquadZ})` 실제 각 생성 stage/시설의 최대 범위 산출. E06 fixture의 80m대는 예시, 상수 복제 금지. stage 입장/무기·병력 성장 후 dormant 적이 사거리 안에 숨지 않아야 한다. at 시간 순서와 z 정렬이 충돌해 wave blocking 발생하는지 방어전 검증. 창 부족은 admission 오류로 다룬다.
- runtime.js `createBattle({config,content,ports})`, `restoreBattle({checkpoint,content,ports})`; 세션 `step({dir,tx,skill})`, `command`, `view`, `cues`, `facts`, `result`, `checkpoint`, `digest`. `state()`/l2view()는 진단/테스트용, 제품의 mutable truth로 사용 금지. l2view는 제품에서 사용 금지. main/UI가 공격 판정을 다시 수행하지 않는다.
- ports.onFact(f,facts) → typed commands: rewardEarned/segmentEnd/bossDown/arenaEnter/offerOpen, terminal facts는 명령 무시. `mode.win:'boss'`는 bossDown에서 종료 후 terminal fact; 무한은 win:none, 정책에서 다음 구간/offer/종료를 소유(종료 표현은 현재 command 계약 확인, 임의 승리 상태 mutation 금지). openOffer는 hook-only, choose{offerId,pick}가 원자 적용, reroll{offerId,choices}, claimReward{id,commands}는 기존 receipt 원자 grant. beginSegment{stage} absolute z, enterArena{boss,x,dz}, setFront{hold}, facility{index,active}; boss 입장/구간 epoch 경계 구분. hook 부작용과 명령 거절 시 외부 bookkeeping의 원자성·재진입 방지 시험.
- E06 `planScopedBattleSupply({segment,eligible,issued,activeMods})`: run-local issued stamp를 성공한 command와 원자적으로 저장. 진짜 도로 구간 기준, arena epoch와 구분. 소비 후 재부여 금지, 의무병 구간 1회, 불굴 보급 출격 1회. restore/arena enter/pause/reroll로 재설정 금지. 기존 승인 임시 고정 인원 효과 그대로, G02 미래 설계 하지 않음.
- projection.js buildView 현재는 phase/tick/t/n/peak/squad x,z,shots/bodies(원형 판정·role·HP)/telegraphs/facilities/gates/drain/boss phase/ projectiles/hero charge/cd/offer id·개수만 제공. 기존 renderer/UI는 s.squad.n/vz/sp/tier, rows/props/foes/spits/bullets/rockets/flames/boss/hero/endless/raid, 이펙트·시간·learn·grade·HUD 상세를 요구. **BP 읽기 전용 projection 확장**이 E07 정상 범위. def/visualKey, entity/role/source, maxHP/현재HP, shape/ability/tier/표시 이벤트와 필요한 모드 read-only metadata 명시. 스냅샷 전체를 매 프레임 clone해서 거대한 legacy state 재현 금지. 새 view/cue 계약은 UX 인수 전 고정. 렌더링 데이터는 저장·판정·RNG 비관여.
- 결과 API는 terminal에서만 result(), runId/mode/outcome/cause/troops/kills/contributions/specials/stats/diagnostics/facilities/rerolls. 무한 보스 구간별 기록은 facts와 mode ledger로 누락 없이 수집; 최종 stats만으로 재추정 금지. 실제 보상 RNG는 기존 mode 정책 seed/stream으로 분리.

## 4. 모드/저장/표현 필수 조건

A: 60레벨×기존 회차 구조/학습·순찰·해금, 기존 배치/seed/par/별·재시도·출격 비용·타이틀 시연. StageSpec 변환: gate op±/×/÷/unit, shot per/step/cap, row x bounds; foe elite/방어 유형과 boss phase/grade; prop door/drum/shield/crate/cage/shutter, lucky group/rewardKey, saw/불/독/낙석/지뢰 zones/props, divider/walls, lane pads x0/x1, wind bands. 임의 default ID로 조용히 대체하지 않는다. 동적 생성 inventory §2/G12/G13 참조. UI 안내는 잠복·신규 소멸/충격 등 승인 변화에 맞춘다.

B: 기존 무한 build:2 공급, 활성 유물/콤보/카드/탄 슬롯·스왑/강화/변이/연구, 딸깍 구간 잔류(지원), 짤랑 정산 코인, 기존 보스 처치/알 ledger와 보상 RNG. 단계 증가 전후 atomic command·저장. bossDown 후 offer, reroll, 선택·교체, 상자 외부 보상 receipt, 다음 구간, 포기/재개/정산 검증. 기존 부활/응급수혈 임시값과 공명기 대안 보존. G03 fixed-front, timed spawn, 8시설 level/active/parts 표시, 손실/공동 명부/파손/복구, 모래주머니 방탄+1 기존 곡선, 소모품/수비대/정산, 복구 의뢰 및 자동/위임의 기존 추정/경제 정책 유지. 장교/균사 및 중간보스 등록=등장 승인 아님; FOE §5 및 G01/서사 승인 배치만. 신규 artKey 후보를 READY로 승격 금지.

저장: 기존 save.js v1 raw state를 BR checkpoint+모드 metadata로 교체, 명시적 새 active run schema/rules/contentIdentity, 정확한 config/issued/offer/reward/구간 ledger/모드 RNG/정산 guard 보존. checkpoint는 tick/command 경계에서만. offer에서 저장/이어하기를 정상 지원할 필요와 기존 정책을 확인(구 saveRunNow는 run/arena만); 재진입/보스 직후 창닫기/탭 이중 정산 반례 시험. 신규 세션 restore 실패 시 알림/안전한 차단, 전체 영구 데이터 wipe 금지. 이전 active run migration 없음, 기존 writer lock/idempotency receipt를 새 session에 유지. P01 전체/A01 전면 재설계 제외. 방어전 이어하기 금지 유지.

C: 390×844, 분대 N=1/10/35/150/1500/9999 및 경계 증가/감소 fixture. R≤1.4, 가운데 장갑차/전차·주변 보병, 폭·깊이 유지, 깜박임 없음; 4티어 1/10/100/1000. 장갑차 기존 임시 이미지 가능, 새 아트 양산/교체는 아트 승인 범위 밖. 탄 외형 티어별 골고루, 발사 시차 순수 표시. 실제 body circles와 telegraphShape의 판단 그대로 표시(debug hitbox), 보스 phase/체력/예고, 시설 파손, 영웅 skill cue, HUD/학습·카드 설명. 기존 renderer helper 재사용. 실제 모바일 viewport 및 콘솔 확인. E08 실기/CPU 4×/frame budget 상세 측정은 별도.

## 5. 파일 소유 및 삭제 조건

- 엔진 A/B/T: core.js, main.js 판 흐름, save.js, mode bridge(squad/assets/battle/ 아래 소규모 모듈; 필요 시 모드 코드 분리), 기존 roster/domain/loadout 및 G/M 소비부 최소 연결. runtime/content/projection의 제품 연결상 필수 계약 보완만. 신규 파일 SW SHELL은 생성 PR에서 추가, catalog→battle import 금지(C01). 제품 버전은 T 최종 통합 직전 patch.js PATCH.ver/sw.js VERSION/RULES 머리 동기화.
- UX C: render.js/view.js/HUD 및 main.js 화면·입력 범위, 소유자 조정 후 수정. 기존 graphics/pix 자산 재사용. 테스트 전담은 검증/회귀 증거, 엔진 PR 자체 unit 포함.
- E03 §12의 삭제 후보 battle/step.js, slots.js, turn-context.js, projectiles.js, kits.js, opponents.js, hazards.js, 기존 state.js(새 상태는 runtime), kit-loadout.js, catalog/combat-data.js·combat-tuning.js. core.js의 기존 battle step/legacy shell/피해·스킬·AI 실행 및 facilities.js의 구 실제 시설 판정. **파일 통째로 무조건 삭제 금지**: 기존 비전투 모드 생성/정산/auto 추정/공용 geometry/terrain/gate 및 표시 metadata 중 계속 필요한 부분은 해당 owner로 이동. roster의 중복 전투 효과/수치는 제거하되 영구 소유/해금/이름/표시·성장 및 정산 정의는 유지. 모든 소비자 확인 후 삭제, 제품 import graph에서 구 실행 경로 0. 고정 oracle·비교 harness는 테스트 전용 동결 자료로 보존하고 제품에서 참조 금지.
- 기존 E06 isolation test가 제품 미연결을 요구하는 경우 E07 실제 연결을 검증하는 단일 경로/방향 assertion으로 전환. 기존 고정 oracle·구 시험을 통과시키려고 기대값/해시를 수정하지 않는다. 승인 차이별 새 fixture 및 rules/version baseline 추가, 구 시험은 유지/테스트 전용 동결/정상 대체의 근거를 문서화. 삭제 목록과 남은 비전투 심벌을 T에 명기.

## 6. 검증 작업판 (현재 전부 미수행, 개발 담당이 실제 증거 기록)

| ID | 요구사항/원본 | 검증 및 수용 기준 |
|---|---|---|
| A1 | §3.1, E06 T 계약 | 실제 생성 시작 N/상한/화력·초기 특수병/레벨 및 result.start/ledger, 1~3회차 HP/성장 차이, snapshot roundtrip |
| A2 | E03 §8/G01 | 실제 buildLevel 생성 전수 정적 mapping/샘플 입장(1/5/10/30/60·회차), 처음 소개와 학습·순찰·시연, 정상 완주/패배/재시도 |
| A3 | E06 requiredAhead | 실제 stage별 보수 최대, 획득 후 좁은 창 거절, 시설·사망 자식·rider 포함 |
| A4 | E03 §10/P01 | 저장·복구·결정론 및 writer/중복 정산·손상/identity 반례. 종료 및 포기 정산 1회 |
| B1 | E06 product projections, G02 | 카드/진화/각성/강화/콤보/유물/변이 활성·비활성, 프로파일 교체/offer pause/reroll/claimReward/다음 구간 |
| B2 | E06 scoped grants | 출격/구간 stamp, consume 후 재설정 없음, 보스 입장/재개/거절, 실제 모드 원자 복원 |
| B3 | G02 보상 ledger | 실제 보스 처치→보상 RNG/알/기록/정산/재개, 한 번, 짤랑 권리/딸깍 공급 |
| B4 | G03/DR | 직접 고정 전선/복구 의뢰·시설8 행동·파손/회복/보상, 방어전 이어하기 금지, 자동/위임 추정/비용/기록 유지 |
| C1 | BP/§6.15 | 실제 390×844 혼성 대형/탄/예고/조작, UI 읽기전용, 콘솔 오류 없음 |
| C2 | G02/G03 UX | 카드/지원/영웅/보스/시설/HUD/학습 설명 실제 상태 일치, 사용자 기능 조작 |
| T1 | E07 단일경로 | 제품 import graph/모든 진입점·모드의 실제 BR/L2 실행, 구 B01~05 실행/중복 수치 제거, 비전투 소비 보존 |
| T2 | AGENTS §6/E03 §13 | 정확한 head 경량 AR + 모드별 실제 Node 봇 시작→종료 및 결과, 승인 차이 추적/고정 oracle 불변, 버전/SW/신규 기준선 |
| T3 | E08 인수 | 85+37+237/신규 영향 추적 앵커, 새 외부 계약/저장/projection, 실제 증거·미검증·정상 이관·P2. 독립 review P0/P1=0 |

권장 경량 신규 시험 squad/tests/ar-cd-e07/unit.mjs; 통합/브라우저는 별도 명령 기록. 기존 node --test squad/tests/ar-*/unit.mjs 유지, 관련 레거시·정산·결정론/복구 시험 및 기존 test oracle 정확한 SHA 재사용, 전체 출시 시험은 E08/AR-EQ 게이트 분리. 실기 미검증은 E08 명시. 제품 연결 차단 P0/P1, 수치 최적화나 외형 장식 P2. 전체 전수 플레이 반복 금지. 각 게이트마다 요구사항→파일·심벌→실제 명령/증거→판정/남은 owner 기록. 다음 담당은 E07-RESULT.md 작성, PLAN E07 진척 갱신, PR에 정확한 HEAD/CI/검증 보고.

## 7. 다음 세션 전달 프롬프트 (그대로 사용)

너는 숫자부대 돌격 CD-E07 제품 전투 전면 교체 통합 담당자다. Ssuuks/Webpages 최신 main에서 이 E07-0 인수 PR이 머지됐는지 확인하고 AGENTS.md/PLAN §0 및 본 문서를 정본으로 사용한다. E06 #337 완료(1475f4a, merge d6d61de, 418/418), 기존 독립 검증과 승인된 데이터/규칙 인수. 본 문서 §2 코드 앵커 및 §3의 확인된 초기 조건·스테이지 스케일·projection·저장/정산 간극부터 해소하고 A→B→C→T 순서로 실제 구현 및 각 게이트 검증. 새 전투 기능이나 무한모드 전체 재설계 금지, 기존 5모드·성장/권리·정산·조작·자동/위임 보존. 새 엔진만 공격 판정을 소유. 필요한 최소 typed config/StageSpec/projection 연결은 공통 계약으로만 보완. P0/P1 해결, P2 후속, 최종 밸런싱·신규 아트·나머지 AR 재개는 제외. 구현은 한 E07 통합 PR을 기본으로 하고 장시간 세션 한계/UX 분리가 필요하면 정확한 HEAD·작업 지점·파일 소유·남은 시험을 기록해 이어받기 가능하게 한다. 사용자만 머지. 완료 시 CD-E07-RESULT.md에 §6 실제 증거 및 E08 인수·삭제 목록·새 기준선·최종 CI/독립 검증을 남긴다. 계획만 제출하지 말고 코드를 실제 구현한다. 30→80.
