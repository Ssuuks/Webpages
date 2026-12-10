# BR-C — 신규 제품 재설계 및 개발 자산 인수 (Phase 2~4)

2026-12-11 최신 사용자 결정: 개발 자산이 있는 신규 개발. 기존 제품의 하위호환·데이터 마이그레이션은 하지 않는다. 목표 [BR-C-REQUIREMENTS](BR-C-REQUIREMENTS.md) 기준. 이전 구현 확장안은 이 문서 개정으로 대체한다. AS-IS 조사 기준 #227 main 6705221; 요구사항 초판 420610d, 사용자 범위 개정 7bef2fe. 제품 코드 수정/착수 승인 아님.

세부 인수 자료: [개발 자산 인벤토리](BR-C-ASSET-INVENTORY.md) A01~A21 및 [신규 엔진 인터페이스 계약](BR-C-ENGINE-CONTRACT.md). D01~D08은 엔진 계약 §1에서 사용자 승인되었으며 실제 구현 승인은 별개다.

## 1. AS-IS는 참고 프로토타입이다

기존 제품 v2.100.1의 개발 성과(PLAN의 631 pass/실패0/TODO25, Test C 중간 종료)는 당시 실증 자료다. 기존 API, 저장, DOM 구조, 실행 ID, 전역 레벨 번호, 해시 값, 브랜치, 모듈 경계는 신규 제품의 제약이 아니다. 신규 제품의 목표 기능·성능·결정론·정산 안정성은 별도 검증한다. 아래는 고정 SHA의 소스 및 일부 호출부와 테스트 정의 정적 조사이며 실제 실행 또는 전수 코드 감사 아님.

## 2. 구현 지도 (고정 SHA line anchor)

모든 경로는 squad/ 기준. 번호는 조사 시점 참조, 변경 후 달라질 수 있다.

| 영역 | 실제 소스·호출 경로 | 발견 |
|---|---|---|
| 일반 전투 | [core.js](../../assets/core.js) L1737 buildLevel, 2207 newEndless, 3161 newGame, 4045 step, 7443 starsFor, 7452 coinsFor, 7527 stateHash; main L1536 prepareRun, 1938 startEndless, 3630~3700 정산 | SIM11, 고정 시드/레벨, 기존 전투 결과·판 저장 경로. 전투 수치·셈의 재사용 후보 |
| 시나리오 | [story.js](../../assets/story.js) L126 SCENES, L325 SCENE_IDS; [chronicle.js](../../assets/chronicle.js) L15 markSeen, L24 dueScenes, L42 firstSortie, L59 linesOf; main L778 playFirst/After, L965 playEnding, L1306 playCard, L4280 afterStory | 이미 발생 조회/순차 실행/회상/읽기 전용 과거 목록 있음. 기존 firstSortie는 대화 없이 L1, 프롤로그 회상; 목표는 L1 전 프롤로그. 결과→마을은 회상 이외 후속 큐를 넘길 수 있음 |
| 공통 화면 | [storyview.js](../../assets/storyview.js) L64 renderLine(WHO 얼굴/화자), L113 startScene(시작에 seen 저장, scene별 고정 CG), L154 advance, L163 skip, L170 play, L190 renderPast | 기존 대화 UI 활용, CG 명령/선택/실제 열람/커서 복구 확장. old tape noise 및 고정 SCENE_ART 의존 |
| 기존 BR 공통 | [br.js](../../assets/br.js) L19 mateDetail, 27 acquisitionCards, 30 settlementCards, 41 lifeSnapshot, 52 storyGuard, 67 bondEpisode, 81 newsAction; [brstate.js](../../assets/brstate.js) L20 normalizeAcquisitions, 31 recordAcquisition, 44 exact, 47/54 ack | DOM-free 공개 가드/인연 확장 형태/획득 영수증/알림 토큰 이미 존재. present=joined && !away, settlement ack=소유 영수증. NPC 독립 상태가 아님. main L708~715 API 연결에서 bondEpisode는 approvedEpisode 인자 없이 호출 |
| 인연/생활 | [bond.js](../../assets/bond.js) L47 addBond, 55 lineOpen, 62 syncBond, 98 plazaInfo, 138 campInfo, 148 answerCamp; village L18~26 tapPlaza/answerCamp/onBoot/onBegin/onFinish; townview L187 speak/L196 renderVisits | 점수·순번·답 2개·날짜 기반 선택·소유 가드 재사용. 일상 다중 화자/공동 장면, NPC 자격, 실제 열람과 이월 확장 |
| 마을 | town L66 TOWN_STAGES, L73 townStage=capStage; townview L245 render, main L472 render; townworld L238 STATIONS/L294 MATES/L662 createTownWorld, townscene L38 TOWN_SCENES | 단계별 외형/시설/상호작용/동선 기반 있음. 소유와 외형·상한·서비스 분리 필요. 미니 보스 관련 표시 의미 전환은 HOLD |
| 방어 | guard L65 raidReached/L86 raidDue/L95 claimDirectRaidSettlement/L253 winRaid/L326 syncRaid; defense L44 FACS/L168 autoCalc/L190 autoOpen/L243 autoDefend/L272 hireDefend/L329 facUnlocked; facilities L2 IDs/L9 getDefenseLayout/L14 initRaidFacilities/L37 stepRaidFacilities/L61 stats; core L3430 buildRaid/L3504 newRaid/L3581 raidFrontTuning; main L635 settleSideRaid/L1461 startRaid/L3629 직접 정산; raidview L510 finish, fortview L96 render | 기존 D8/DR, 8시설, slot/파손/복구, 직접/자동/위임 정산 기반. mg_tower30/mortar45 기존 maxL 가드, 새 C2 정책과 충돌. 가격·성장·효과는 검증된 게임플레이 참고 자산 |
| 성장/서비스 | roster UNITS/HEROES/PETS/AMMO/RELICS/LEARN; mates L45 addSig/L56 callOnce/L81 givePick/L107 setLead/L115 toggleSup/L176 joinByProgress; store L119~129 성장, L493 totalStars/L512 allStars/L535 chapterUnlocks/L548 ammoOpenOf; lab L19 labOpen/L29 choose/L39 labOpt; send L23 sendOpen/L54 dispatch; deco L145 shopOpen/L146 buy; quest L97 questInfo/L106 judgeQuest | 소유/호출/성장·연구·파견·경제 기반. 9인 기존 표, 별 기반 총기/탄종, C1 무한모드, 60판/10판 장 구분은 새 정책과 다름. 신규 2인 키트/수치 HOLD |
| 저장 | store L12 defaults/L65 CYCLE_LEVELS=60/L68 prog/L75 endedCycles/L167 normalize/L423 load/L438 save; save L11 saveRun/L17 loadRun/L59 encodeBackup; main L3037 saveRunNow/L3048 resumeRun/L3630~3700 lastRunId 정산 | 기존 SAVE_V=2, snapshot SIM11, 별/재화/소유/정산 및 backup 구현은 참고만. story.seen=표시 시작/스킵/구 저장 통합 기록; 실제 읽기 불가 역추론. 동시 탭 claim 동작 변경 범위에서 별도 검증 |
| 에셋 | storyview L113 SCENE_ART+story-{scene}.webp onerror, render L638 createRenderer/L701 faceRecord, townworld L714 loadPlate/L771 defenseCanvas, audio L17 unlock/L123 sfx, music L225 createMusic | 기존 렌더/오디오/대체 경로 있음. BR4 채택 manifest 전체 파일/공개/실제 제품 적용 여부 UNVERIFIED |



## 3. 구조 부채와 재설계 목적

| AS-IS 근거 | 문제/설계 위험 | TO-BE 대응 |
|---|---|---|
| core.js 7615행, 일반·무한·고정 방어 규칙 한 모듈 | 변경 파급 및 모드 조건 결합; 줄 수 자체만으로 결함 단정하지 않음 | 모드별 전투 루프 + 공통 계산/스테이지 데이터 |
| main.js 4430행, 출격·저장·정산·UI·이벤트 흐름 | 오케스트레이션과 표시, 상태 변경이 섞임 | 명시적 앱 흐름 상태 머신, 도메인 명령 및 단일 저장 경로 |
| store.prog/endedCycles/chapterEnds, CYCLE_LEVELS=60 | 숫자/위치가 사건 의미와 해금에 결합 | campaign catalog + stable stage/milestone ID |
| roster/mates/store/BR의 영웅·펫·동료·편성 중복 표현 | 신규 캐릭터 추가 시 여러 표현과 가드 동기화 위험 | 캐릭터 정의, 소유·성장 상태, 편성의 독립 모델 |
| br.lifeSnapshot, townStage=capStage | NPC 등장/현장/시설·성장 상한의 결합 | village state/서비스 자격/전투 소유/성장 상한 분리 |
| storyview.startScene에서 markSeen 및 save | 읽기와 표시/스킵이 동일하며 UI가 상태를 변경 | 이벤트 엔진이 실행·읽기·응답 상태 소유, UX는 명령 요청 |
| chronicle/BR/bond/story/village 각자의 조건·표시 | 발생과 공개 가드 중복/분산 | 공통 typed predicate, 4종 정책, 단일 장면 실행 |
| store SAVE_V=2의 구 heroes/pets/roll 및 legacy migration | 신규 설계에 필요 없는 호환 부채 | 새 저장 이름공간·정규 모델·새 snapshot, 구 저장 미사용 |
| 시설/전투의 기존 수치 및 D8/DR 테스트 | 검증 가치 높음, 구조를 보존할 이유는 아님 | 순수 계산/테이블/픽셀 자산/검증 시나리오 선별 이식 |

## 4. 요구사항별 자산 활용 및 구현 결정

분류: PORT=검증된 계산/데이터/에셋을 신규 계약에 맞춰 이식, REDESIGN=책임/데이터 모델 재설계, NEW=신규 능력, HOLD=미승인 정책. PORT도 신규 제품에서 실제 검증 필요. 파일 위치는 §2, 테스트는 §7 참조. 기존 코드 복사 비율을 목표로 삼지 않는다.

| Req | 방향 | 재사용할 자산 / 신규 제품의 구현 범위 |
|---|---|---|
| EV01 | REDESIGN | SCENES/원고/색인 참고 → 단일 장면 ID 및 4종 정책/공통 실행 |
| EV02 | REDESIGN | storyGuard/lineOpen 참고 → typed 조건과 현재 공개 규칙 |
| EV03 | REDESIGN | main 호출 지점/시나리오 참고 → 상태 머신의 전후 사건/전투/서비스 |
| EV04 | REDESIGN | 뉴스 FIFO와 큐 아이디어 → 메인/선택 우선도·이월·현장 |
| EV05 | REDESIGN | 변형/회상 사례 → 실제 결과/시점 기반 variant |
| EV06 | PORT | 모닥불 q/응답 규칙·인연 점수 및 단계 이식, 공통 실행 |
| EV07 | NEW | 읽기/스킵/다시보기 분리, UI는 저장하지 않음 |
| EV08 | PORT | 기존 반응 대사/스킬 컷인 아이디어, 실제 참가와 표시 정책 |
| VN01 | PORT | 승인 초상·표정/WHO 및 레이아웃/표시 로직 선별 이식 |
| VN02 | REDESIGN | 순차·터치·스킵 UX 참고, 공통 명령 interpreter |
| VN03 | PORT | 기존 CG/배경 자산, 장면별 CG 명령과 fallback |
| VN04 | PORT | 음향·CSS·강조 시각 효과 선별 이식 |
| VN05 | NEW | 신규 scene/CG 해금·기록 및 read-only replay |
| BT01 | REDESIGN | buildLevel/newEndless 참고 → 모드별 규칙/스테이지 정의 |
| BT02 | PORT | 게이트·이동·사격·충돌·구조·장애물 셈 이식 |
| BT03 | PORT | 총기·탄종·특수병·영웅 수치와 효과, 신규 데이터 모델 |
| BT04 | PORT | 적/보스 행동·외형/컷인 및 시트, 상태 정의 재구성 |
| BT05 | PORT | 카드/유물/시너지 및 무한 성장 규칙 선별 이식 |
| BT06 | REDESIGN | starsFor/coinsFor 참고 → BattleResult와 단일 정산 command |
| DF01 | REDESIGN | raidDue/formGuard 규칙 참고 → 진행 앵커·첫 경보/결성 |
| DF02 | PORT | 8시설/5병과/가격·슬롯·설계도/효과 데이터 |
| DF03 | PORT | D8/DR 웨이브·피해·파손/복구·기여 계산과 실증 사례 |
| DF04 | PORT | 직접/자동/위임 결과 계산·주민/부상 규칙, 공통 정산 |
| TW01 | REDESIGN | 기존 마을 단계·외형 자산 → 독립 발전·시설 상태 |
| TW02 | REDESIGN | 기존 마을 station/서비스 자산 → NPC 정착/소유/현장 분리 |
| TW03 | REDESIGN | 기존 마을 UI/알림 참고 → 콘텐츠 진입 공통 query |
| GR01 | PORT | 성장/성급/스킬·인연 규칙, 11인 목표의 정규 데이터 |
| GR02 | PORT | 강화/편성/총기·탄종·병종 규칙, 하나의 소유 모델 |
| GR03 | NEW | 보장형 개발 서비스, 기존 반복 연구 규칙은 별도 |
| GR04 | PORT | 경제/가격·상점·호출·파견 규칙, 신규 inventory 및 command |
| GR05 | REDESIGN | 수집/도감 UI·유물 데이터, 신규 공개 정책 |
| ST01 | NEW | 독립 NPC lifecycle 및 실제 전투 소유·편성 상태 |
| ST02 | NEW | 회차·월드·stageId·milestone 모델, 숫자 앵커 제거 |
| ST03 | NEW | 사건/자격/열람/스킵/선택/획득확인 상태 분리 |
| ST04 | REDESIGN | 해금 정책/정의 catalog, 시설/외형/상한 분리 |
| SV01 | NEW | 신규 저장·트랜잭션·정산 중복 방지(과거 저장 import 없음) |
| SV02 | NEW | 신규 버전/시드/input 기준 결정론·snapshot·복구 |
| SV03 | REDESIGN | 구 tape/구 실행 가드 제거; 현재 승인 공개 조건만 모델링 |
| DT01 | NEW | MD SSOT 색인 활용 → 승인 실행 데이터 생성/검증 |
| AS01 | PORT | 기존 승인 이미지/애니메이션·음향, 신규 asset registry/fallback |
| HL01 | HOLD | 미확정 판 수·키트·경제·빈도 승인 후 |
| HL02 | HOLD | DLC·미니 보스 세부 별도 승인 |

## 5. TO-BE 아키텍처 (D01~D08 승인 반영)

브라우저 모듈러 모놀리스. [확정 기술 결정](BR-C-ENGINE-CONTRACT.md) §1을 따른다. TypeScript/Vite, Canvas 2D+DOM, IndexedDB. 서버 및 복잡한 프레임워크는 도입하지 않는다. 실제 파일 수를 설계 KPI로 삼지 않는다.

```text
authoring/   MD 원본 및 빌드 시 compiler/검증
data/        승인 stage, encounter, actor, event, service, asset catalog
domain/      campaign, roster, growth, economy, village, defense, content
simulation/  runner/endless/defense 루프 + 순수 공통 계산
application/ game flow, commands, settlement, scene scheduler, query
infra/       신규 save/snapshot, audio, asset loader, browser adapters
ui/          battle renderer, village view, scene player, menus/HUD
tests/       unit, deterministic, scenario, mobile/benchmark
```

이는 논리 구조 제안이지 폴더·클래스 수 강제가 아니다. 의존 방향: UI→application→domain/simulation; domain/simulation은 DOM/localStorage/화면 모름. infra는 인터페이스 구현, content data는 순수 데이터. 순환 의존 금지. render는 immutable projection + visual events만 소비. 전투 중 frame 단위의 UI 상태 변경이 도메인/난수에 영향을 주지 않음.

### 상태/진행/저장

- `GameState`: version, campaign(progress by stageId, milestones, actual stars), roster(ownership, level, rank), deck, npc(discovery/accompany/settle/location), village(visual tier, facilities, population), inventory/economy, research/dispatch, relationship, content(read/opened/skipped/choice), receipts. 같은 사실은 하나의 소유 상태에서만 변경; 파생 값은 query.
- `StageDef`: stageId, cycle, world, localIndex, encounterId, ruleset, unlock conditions, completion milestones. 실제 판 번호를 기준으로 모든 해금/보스/장 끝을 계산하지 않음. 개별 encounter 정의와 campaign 순서를 독립. C1/C2 전체 stage catalog 확정 전 히든 판정 fail closed.
- `BattleConfig`(mode/encounter/seed/loadout/initial stats) → `BattleState`(isolated deterministic sim) → `BattleResult`(runId, stageId, outcome, stars, participants, actual rescues/loss, metrics). simulation은 영구 인벤토리/서사 상태 직접 변경 금지. 결과 정산 command가 XP/별/보상/해금/이벤트 트리거를 한 저장 단위로 commit.
- 새 저장 스키마와 namespace. 구 localStorage 및 구 snapshot 읽기/정규화/호환/마이그레이션을 구현하지 않는다. 과거 제품 저장을 파괴하지 않으며 신규 게임은 초기화된 상태에서 시작한다. 신규 제품의 버전·저장 오류·재접속·중단/중복·동시 탭 대응은 별도 안정성 기능.
- 신규 결정론 seed/input/hash 기준을 생성한다. 이전 SIM11 해시와 bit-for-bit 동일할 필요 없음. 알고리즘 이식 시 동일한 입출력 사례로 비교하여 의도하지 않은 차이 식별. 승인된 밸런스 변경과 버그 수정은 근거 기록.

### E01/E02 — 콘텐츠 공통화

- sceneId/sourceRef, system(scenario/daily/camp/bond), trigger, typed condition, priority, visibility, repeat/late policy, variants, steps. 실제 sceneId는 현재 원고 참조를 추적할 수 있게 선택하며 과거 런타임 ID/alias 호환은 불필요. lifecycle/pair/progress/star/skill은 엔진 신설 아닌 태그/발생 정책.
- `eligible(state, scene, context)` / `offer(trigger, state)` / `selectVariant`는 조회만. 실행 상태 머신이 active scene 및 cursor, skip/read를 소유; 필수 사건·기능 해금은 표시 여부와 독립. 모닥불 응답은 승인 명령으로 1회 반영, 재생에서는 read-only. 선택 장면 이월/회상 및 경보/파견 가드.
- `say/narrate/background/cg/fade/sound/center/choice/emphasis` 등 제한 명령. 사용자 상호작용은 controller, scene player는 렌더. 누락 CG/표정은 기본 초상/배경으로 대체, 승인되지 않은 외형은 표시 금지.
- compiler: cast/SCENARIO와 성장 원본은 SSOT. 기존 생성 색인을 추적 자료로 활용하되 실행 데이터는 새 스키마로 생성. 자연어를 브라우저에서 추론하지 않음. 미결·구 녹음 원문·reference_only를 자동 채택하지 않음. 현재 승인 원고의 source ID는 출처 추적용으로 유지하고 런타임 중복/모순 참조는 총괄과 명시적으로 정리.

### E03/E04 — 전투 재구성

- D05: 각 모드 전투 루프와 동일 외부 I/O 계약. fixed-step, seeded RNG, 이동·충돌·투사체·피해·상태 효과 중 실제 같은 계산만 공유한다. runner/endless는 동일 이동 전투를 재사용할 수 있고 defense의 웨이브·진행/종료·시설은 독립. 하나의 범용 step을 강제하지 않는다.
- core/defense/facilities의 검증된 산식, 적/무기/병종/시설 테이블, 보스 행동 및 D8/DR 데이터는 기능 단위 이식. 기존 giant core를 새 코드의 필수 의존으로 두지 않는다. 새 설계에서 필요한 공통 기능 먼저 계약 후 코드 수용. 기존 60/10 레벨, legacy raid, 구 펫·영웅 이중 표현은 신규 제품에 필요 없다.
- renderer/pix/audio 및 90시트 등 실제 승인 파일은 재사용 후보; 에셋 채택은 아트 manifest와 실물 확인 우선. 내부 해상도, 모바일 예산은 기존 제품 실측을 참고하여 새 기준 설정.

### E05 및 성장 서비스

- village는 NPC, 생활 공간, 상호작용, 시설/서비스 접근, 외형 단계. 캐릭터 직업 자체가 신규 경제 시스템 의미하지 않음.
- 성장/편성/경제/연구/호출/파견/도감은 별도 도메인 책임이되 독립 실행 엔진 과잉 신설 금지. 공통 inventory와 command validation으로 원자적 처리. 호출/선택으로 히든 지급을 우회할 수 없음.
- 보리 별50, 쪽지 정착/전투 지급, 으뜸 필수 탄종 연구, 딸깍 양 회차 실제 3성 등의 정책은 신규 정의에 직접 구현. 과거 획득권 또는 구 레벨에 맞춘 보정 없음.

## 6. 신규 제품 개발 방식

D01 승인: 같은 저장소의 squad-next/ 신규 앱. 기존 제품은 기준 SHA/태그 또는 읽기 전용 참조로 보존. 신규 URL/최종 배포 교체 방식은 별도 승인. 제품 코드·배포를 지금 수정하지 않는다.

1. 목표 도메인·상태·인터페이스와 검증 전략 고정.
2. 기존 자산 단위 인벤토리(이식/재작성/폐기/HOLD 및 의존성·테스트 증거).
3. 신규 엔진 및 최소 수직 통합 구현, 기존 제품과 분리 실행.
4. 검증 가능한 계산·렌더/오디오·데이터 이식, 통합 테스트 작성.
5. 승인 콘텐츠 전량 적용 및 불필요한 코드 미포함 확인, 모바일 출시 검증.

## 7. 검증 자산 및 제약

tests/run.mjs, endgame.mjs, bosses.mjs, kits.mjs, mates.mjs, bond.mjs, story.mjs, town-flow.mjs, drfacilities.mjs, raidfront.mjs, recovery.mjs 등의 유효 시나리오/봇/fixture/성능 측정 재사용. 레거시 저장 변환·기존 해시 숫자·특정 구 파일/함수 구조 검사 등은 신규 제품 합격 조건에서 제외한다. 기존 승인 D8/DR 성능·정산·시설 기여, 일반 전투/무한 성장의 기능 및 공정성은 새 테스트로 검증. 원본 테스트와 결과는 참고 이력으로 보존. 실제 테스트/브라우저/CI 실행 없음; 구조 문제는 관찰된 결합에 대한 평가이며 전수 결함 판정 아님. 세부 원고·자산·키트/밸런스와 배포 전환은 HOLD 또는 제안. 경로/기술 스택은 D01~D08 승인 계약 참조. 구현 승인 전 제품 수정 없음.

## 8. 독립 기술검토 결과 (2026-12-11)

기준 main `010b951c74616e03b138901cc481873093b649c1` / #231. 판정: 설계 조건부 적합 → D01~D08 사용자 선택으로 핵심 기술 결정 확정. 실제 코드 이식 및 출시 적합 판정은 미실행. 42개 요구사항 및 21개 자산군 ID를 유지한다. 출시 P0/P1과 V0 개발 순서는 분리한다.

| 중요도 | 발견/위험 및 조치 | 인수 증거 |
|---|---|---|
| P0 | 기존 sw.js activate의 squad- 캐시 삭제 필터: 새 앱 캐시 접두사 분리, V0 SW 제외 | Q06 |
| P0 | 저장·정산 원자성, 두 탭 최신 revision 재조회 경쟁: IndexedDB CAS + 작성권 epoch, 완료 후 성공 표시 | Q02/Q03/Q06 |
| P0 | core.js RCAP 가변 전역·applyOp unknown fallback, defense.js 기본 Math.random: 인스턴스 설정·명시적 연산·시드 주입 | Q01, V0 |
| P0 | storyview 시작 시 seen 저장, 구 tape/공개 가드: 발생·표시·완주·skip·선택·권리 분리, 미승인/unknown fail closed | Q04/Q05 |
| P1 | core.step의 모드 혼합, render.js의 core/roster 의존: 모드별 루프 및 읽기 전용 projection, 산식·표현만 선별 | Q01 |
| P1 | build-content-index.mjs는 출처 추적기이지 실행 컴파일러 아님: 승인된 구조화 필드만 결정론적 컴파일 | Q05/Q07 |
| P1 | V0에서 실제 보스·L2 스킬 효과 누락 위험: D06 및 C09의 조기 수직 통합 | V0 인수 |

검토 범위: core/defense/facilities/storyview/render/save/sw 및 대표 테스트, 색인 생성기, P01 승인 원고 정적 확인. 구조상 위험이지 기존 제품 실제 장애 입증 아님. 기존 v2.100.1 출시 검증 이력과 최신 sw.js v2.101.0 표기가 다르므로 이식 기준 제품 SHA 및 해당 시험 증거를 C00에서 재고정한다. 전체 소스 의존성·아트 실물·실제 테스트/모바일 성능 미검증. 기술 검토를 반복 문서화하지 말고 승인된 게이트 이후 V0로 검증한다.
