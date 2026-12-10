# BR-C — 현행 구현 평가 및 목표 구현방안 (Phase 2~4)

기준 제품 main `6705221bb419a475e351769e77ff790191d94874`; 요구사항 [BR-C-REQUIREMENTS](BR-C-REQUIREMENTS.md) 고정 commit `420610d823fa9dc3d179681d75172616ba465725` 이후 조사. 제품 수정 없음. 제안이며 실행 승인 아님.

## 1. 실제 기반과 검증 수준

- AGENTS §2/4/6 및 [ENGINE](../../ENGINE.md)의 엔진 DOM-free/UX read-only/공통 main 경계 유지. [BR56-ENGINE](BR56-ENGINE.md) 및 [BR01-EXECUTION](BR01-EXECUTION.md)은 기존 BR5~8 계약, 본 문서는 BR4 콘텐츠 이행의 추가 설계. [PLAN](../../PLAN.md)의 BR5/6 #166 완료·#173 동결, BR7 #174 동결, BR10 보류 상태를 무시하고 통합하지 않는다.
- 기존 출시 검증: PLAN이 v2.100.1 GO, exact pin 36f18562, 통합 631 pass/실패0/TODO25, Test C 중간 종료를 기록. 이는 당시 제품 계약의 증거이며 이번 head의 재실행/새 BR-C PASS가 아님. #163/BR56 기존 계약도 재사용 후보.
- 아래 판정은 고정 SHA 소스, 일부 호출부와 테스트 정의를 정적으로 대조한 결과다. 실제 브라우저/Node/CI 실행 없음. REUSE는 기존 기반을 유지하라는 구현 권고이지 전체 인수 시험 PASS가 아니다. UI/저장/전체 경로 미확인은 명시적으로 UNVERIFIED. 코딩 모델은 작업별 최신 head에서 재검증한다.

## 2. 구현 지도 (고정 SHA line anchor)

모든 경로는 squad/ 기준. 번호는 조사 시점 참조, 변경 후 달라질 수 있다.

| 영역 | 실제 소스·호출 경로 | 발견 |
|---|---|---|
| 일반 전투 | [core.js](../../assets/core.js) L1737 buildLevel, 2207 newEndless, 3161 newGame, 4045 step, 7443 starsFor, 7452 coinsFor, 7527 stateHash; main L1536 prepareRun, 1938 startEndless, 3630~3700 정산 | SIM11, 고정 시드/레벨, 기존 전투 결과·판 저장 경로. 레벨 재편을 전투 셈 재작성으로 처리하지 않음 |
| 시나리오 | [story.js](../../assets/story.js) L126 SCENES, L325 SCENE_IDS; [chronicle.js](../../assets/chronicle.js) L15 markSeen, L24 dueScenes, L42 firstSortie, L59 linesOf; main L778 playFirst/After, L965 playEnding, L1306 playCard, L4280 afterStory | 이미 발생 조회/순차 실행/회상/읽기 전용 과거 목록 있음. 기존 firstSortie는 대화 없이 L1, 프롤로그 회상; 목표는 L1 전 프롤로그. 결과→마을은 회상 이외 후속 큐를 넘길 수 있음 |
| 공통 화면 | [storyview.js](../../assets/storyview.js) L64 renderLine(WHO 얼굴/화자), L113 startScene(시작에 seen 저장, scene별 고정 CG), L154 advance, L163 skip, L170 play, L190 renderPast | 기존 대화 UI 활용, CG 명령/선택/실제 열람/커서 복구 확장. old tape noise 및 고정 SCENE_ART 의존 |
| 기존 BR 공통 | [br.js](../../assets/br.js) L19 mateDetail, 27 acquisitionCards, 30 settlementCards, 41 lifeSnapshot, 52 storyGuard, 67 bondEpisode, 81 newsAction; [brstate.js](../../assets/brstate.js) L20 normalizeAcquisitions, 31 recordAcquisition, 44 exact, 47/54 ack | DOM-free 공개 가드/인연 확장 형태/획득 영수증/알림 토큰 이미 존재. present=joined && !away, settlement ack=소유 영수증. NPC 독립 상태가 아님. main L708~715 API 연결에서 bondEpisode는 approvedEpisode 인자 없이 호출 |
| 인연/생활 | [bond.js](../../assets/bond.js) L47 addBond, 55 lineOpen, 62 syncBond, 98 plazaInfo, 138 campInfo, 148 answerCamp; village L18~26 tapPlaza/answerCamp/onBoot/onBegin/onFinish; townview L187 speak/L196 renderVisits | 점수·순번·답 2개·날짜 기반 선택·소유 가드 재사용. 일상 다중 화자/공동 장면, NPC 자격, 실제 열람과 이월 확장 |
| 마을 | town L66 TOWN_STAGES, L73 townStage=capStage; townview L245 render, main L472 render; townworld L238 STATIONS/L294 MATES/L662 createTownWorld, townscene L38 TOWN_SCENES | 단계별 외형/시설/상호작용/동선 기반 있음. 소유와 외형·상한·서비스 분리 필요. 미니 보스 관련 표시 의미 전환은 HOLD |
| 방어 | guard L65 raidReached/L86 raidDue/L95 claimDirectRaidSettlement/L253 winRaid/L326 syncRaid; defense L44 FACS/L168 autoCalc/L190 autoOpen/L243 autoDefend/L272 hireDefend/L329 facUnlocked; facilities L2 IDs/L9 getDefenseLayout/L14 initRaidFacilities/L37 stepRaidFacilities/L61 stats; core L3430 buildRaid/L3504 newRaid/L3581 raidFrontTuning; main L635 settleSideRaid/L1461 startRaid/L3629 직접 정산; raidview L510 finish, fortview L96 render | 기존 D8/DR, 8시설, slot/파손/복구, 직접/자동/위임 정산 기반. mg_tower30/mortar45 기존 maxL 가드, 새 C2 정책과 충돌. 기존 가격·성장·효과 재작성 금지 |
| 성장/서비스 | roster UNITS/HEROES/PETS/AMMO/RELICS/LEARN; mates L45 addSig/L56 callOnce/L81 givePick/L107 setLead/L115 toggleSup/L176 joinByProgress; store L119~129 성장, L493 totalStars/L512 allStars/L535 chapterUnlocks/L548 ammoOpenOf; lab L19 labOpen/L29 choose/L39 labOpt; send L23 sendOpen/L54 dispatch; deco L145 shopOpen/L146 buy; quest L97 questInfo/L106 judgeQuest | 소유/호출/성장·연구·파견·경제 기반. 9인 기존 표, 별 기반 총기/탄종, C1 무한모드, 60판/10판 장 구분은 새 정책과 다름. 신규 2인 키트/수치 HOLD |
| 저장 | store L12 defaults/L65 CYCLE_LEVELS=60/L68 prog/L75 endedCycles/L167 normalize/L423 load/L438 save; save L11 saveRun/L17 loadRun/L59 encodeBackup; main L3037 saveRunNow/L3048 resumeRun/L3630~3700 lastRunId 정산 | 기존 SAVE_V=2, snapshot SIM11, 별/재화/소유/정산 및 backup 보존. story.seen=표시 시작/스킵/구 저장 통합 기록; 실제 읽기 불가 역추론. 동시 탭 claim 동작 변경 범위에서 별도 검증 |
| 에셋 | storyview L113 SCENE_ART+story-{scene}.webp onerror, render L638 createRenderer/L701 faceRecord, townworld L714 loadPlate/L771 defenseCanvas, audio L17 unlock/L123 sfx, music L225 createMusic | 기존 렌더/오디오/대체 경로 있음. BR4 채택 manifest 전체 파일/공개/실제 제품 적용 여부 UNVERIFIED |

## 3. GAP 대응표

판정: REUSE 유지, EXTEND 제한 확장, REFACTOR 구조 개선, NEW 신규, RETIRE 기존 의미/경로 폐기(권리 유지), HOLD 승인 대기, UNVERIFIED 증거 부족. 혼합 항목은 주 판정과 보조 작업을 병기. 테스트 파일 경로는 tests/<name>.mjs; 목록/정의 확인이며 실행하지 않았다.

| Req | 판정 | 현재 충족/미충족 및 처리 | 영향·호환 위험 | 재검증 |
|---|---|---|---|---|
| EV01 | EXTEND | story SCENES/chronicle ID map → 4 정책을 기존 조회·실행 경로에 합류, 신규 ID 별칭, 승인 데이터 | 중복 seen/scene alias | story, bond |
| EV02 | EXTEND | br.storyGuard/lineOpen/sceneReached → typed 공통 조건(실제 읽기, NPC, 결과, 복합) | 구 가드 완화/선공개 | story,bond,mates |
| EV03 | EXTEND | main playCard/After/Ending → 단계/승리 정산 앵커·전투 전 프롤로그 | 빠른 재시도/마을 복귀 누락 | story,town-flow,field-flow |
| EV04 | EXTEND | brstate/news FIFO, storyview queue → 내구성 있는 선택 후보/이월; 뉴스 토큰과 장면 구분 | FIFO 소모·경보 경합 | town-flow,bond |
| EV05 | EXTEND | chronicle.linesOf/fireLine, bond pair/win → 실제 결과 스냅샷·변형 | 과거 현재형/참여 오판 | story,bond |
| EV06 | EXTEND | bond syncBond/campInfo/answerCamp + br.bondEpisode → 승인 에피소드 실제 연결; q/점수 유지 | legacy s/q·복수 지급 | bond,town-flow |
| EV07 | REFACTOR | storyview start markSeen 및 replay → 별도 opened/read/skipped와 저장 책임 분리 | 기존 seen 이행, 도감 부작용 | story,bond,run |
| EV08 | EXTEND | pairLine/winLine/shoutOf 및 battle UX → 표시 policy/실제 참여 기록 | 판 중 텍스트/난수 | bond,run,field-flow |
| VN01 | EXTEND | storyview WHO/faceOf 있음; 화자 교체 유지, 승인 표정/복장과 신규 2인 에셋 연결 | 외형/얼굴 선공개 | story,art |
| VN02 | EXTEND | 순차/tap/skip 있음, 모닥불 선택 별도; 공통 장면 선택과 지문 | 응답 보상 중복/길이 | story,bond,town-flow |
| VN03 | EXTEND | storyview 고정 scene CG+error fallback → 장면 내 cue 단위 CG/배경 | async load/stale 이미지 | story,art,town-flow |
| VN04 | EXTEND | 기존 CSS/오디오/렌더 재사용, 최소 명령 추가; 효과 실지원 UNVERIFIED | 오디오 unlock·low mode | sound,art |
| VN05 | EXTEND | pastList + replay; 공개 가드/CG 도감 추가 | tape/히든 노출 | story,finale |
| BT01 | REFACTOR | core buildLevel/newGame/newEndless 재사용; store 60/10, main endlessOpen C1→의미 앵커/판 map | 기존 레벨 시드/표/진행/무한 권리 | run,endgame,learn,field-flow |
| BT02 | REUSE | core 게이트/구조/step 유지; 노출 schedule만 변경 | 기존 SIM/hash | run,learn,kits |
| BT03 | EXTEND | roster/편성/탄종 기존 셈 유지, 신규 캐릭터·특수탄 모드 가드 | 구 소유/구매·새 키트 HOLD | mates,kits,heroines,endgame |
| BT04 | EXTEND | core 보스/일반 적 및 render 유지; 승인 상태 전환 cue 추가, 특정 아트 UNVERIFIED | hash·기존 boss 테스트 | bosses,art,run |
| BT05 | EXTEND | core pickCard/newEndless/roster RELICS 유지, 후보 공개/수집 정책 | 기존 무한 unlock/권리 | endgame,learn |
| BT06 | REUSE | main paid/lastRunId/별 최고값, village onFinish; 정산에 진행 adapter만 추가 | stale 탭·실제 결과 | run,endgame,mates |
| DF01 | EXTEND | guard raidDue/formGuard 및 main syncDefense; 첫 경보 의미 앵커/전후 상태 | 기존 경보 소급 | guard,guard2,town-flow |
| DF02 | EXTEND | facilities 8종·defense buildFac/slot 기존; 새 C2 해금 및 기존 시설 grandfather | Lv/설계도/가격/slot | drfacilities,drgrowth |
| DF03 | REUSE | facilities step/init/stats, core fixed raid 보존 | 파손/결정론/legacy | raidfront,drfacilities,dr-mobile |
| DF04 | EXTEND | defense autoDefend/hireDefend/syncDefense/guard winRaid/loseRaid, main claim; 해금/서사 연결 | 주민·부상·중복 정산 | defense,recovery,guard,dr-mobile |
| TW01 | REFACTOR | townStage=capStage, TOWN_SCENES; 외형 tier 독립·마을 초기 잠금 | 기존 상한/외형 권리 | town,deco,town-flow |
| TW02 | REFACTOR | br.lifeSnapshot 및 townworld MATES, plazaInfo가 소유 기반; NPC 상태/서비스 가드 분리 | 미소유 NPC 누락 | town-flow,mates,bond |
| TW03 | EXTEND | townview visit/camp/알림, br.newsAction; 이벤트 진입 adapter | 과밀/FIFO/현장 | town-flow,bond |
| GR01 | EXTEND | store/bond 기존 점수·성·레벨/순번 유지; 2인 추가 후 소유 가드 | 55 인연/기존 투자 | bond,mates,heroines |
| GR02 | EXTEND | roster/mates/store 성장·deck; 의미 해금 adapter | 상한·슬롯 하락 금지 | mates,economy,endgame |
| GR03 | NEW | lab.choose/labOpt는 선택 연구 재사용; 보장형 탄종 개발 별도 진행 command/기존 UI 서비스 재사용 | 연구 노트·탄종 권리 | lab,learn,endgame |
| GR04 | EXTEND | deco/quest/lab/send/mates 기존 경제·호출·파견 유지; 신규 후보 제한 및 해금 | 랜덤/선택 신호 우회 | economy,mates,quest,lab,deco |
| GR05 | EXTEND | store.codex/chronicle.pastList/RELICS 유지, CG 접근 별도 | 과거 데이터·스포일러 | story,art,endgame |
| ST01 | NEW | acquisitions의 ack/settled는 실제 소유 후; NPC discovery/settlement 독립 사실 추가 | 기존 소유와 UI ack 혼동 | mates,town-flow |
| ST02 | REFACTOR | store.prog/endedCycles/sceneReached 60/10, main L1306/3690/4280 → stage catalog 및 semantic milestones | 가장 큰 변경 위험: 해시·전역 L·보상 | run,story,endgame,learn,guard |
| ST03 | NEW | brstate 영수증 재사용, 기존 story.seen 유지 + 새 사건/표시/실제 읽기·cursor/ack 개별 기록 | 기존 데이터 불명확 | story,bond,mates,town-flow |
| ST04 | EXTEND | allStars 기존 의미 유지, C1+C2 실제 stage set 신규 판정, 독립 entitlement | 기존 권리/히든 우회 | mates,learn,drfacilities,endgame |
| SV01 | EXTEND | store normalize/save/backup + main paid/claim; 추가 상태·마이그레이션 및 지급 토큰 | 비가역 손실/동시탭 | run,mates,recovery,endgame |
| SV02 | EXTEND | saveRun SIM snapshot 기존, 장면 커서 추가; 해시 고정 | cross-version snapshot/저장 오류 | run,endgame,raidfront |
| SV03 | RETIRE+HOLD | story TAPES/chronicle linesOf/tapeNoisy/old requiredSeen → 표시 경로 폐기, stable ID 유지; 대체 앵커 원본 승인 필요 | 기존 열람/자격 권리 | story,bond,finale |
| DT01 | NEW | build-content-index.mjs 기존 색인 생성 재사용; 승인 runtime manifest 컴파일/검증 별도 단계 | 미승인 장면 유입 | 생성기 --check+schema fixtures |
| AS01 | EXTEND/UNVERIFIED | 기존 renderer/story CG/audio 재사용, 실제 승인 manifest→제품 asset registry 및 fallback | 미존재 파일/스포일러/오프라인 | art,sound,run,town-flow |
| HL01 | HOLD | 정확 판 수/키트 수치/경제/빈도/가드 | 승인 전 임의 값 금지 | 해당 테스트는 정책 승인 후 |
| HL02 | HOLD | DLC/미니보스 세부 등 | 본편 선행 금지 | 별도 착수 |

## 4. 권장 구현 계약 — 코딩 모델 인계

### 4.1 최소 변경 원칙
현행 chronicle/storyview/br/bond/village/store를 중심으로 확장한다. 기존 core/defense/facilities는 판 규칙 재사용. 모든 이벤트 실행을 통제하는 새 프레임워크/서버/DB/이벤트 버스는 만들지 않는다. main은 이미 담당하는 연결 지점에만 짧게 추가. 도메인 계산은 DOM-free; UI는 query 결과와 command만 사용. 아래 API 명칭은 제안이며 신규 파일 강제 아님. 기존 동등 함수를 우선 활용.

### 4.2 상태와 명령(논리 계약)
- `stageRef = {cycle, world, local, stageId, legacyLevel?}`: stageId 안정, catalog 버전별 actual stages. 기존 core에 넘길 seed/level과 제품 순번을 분리. old L를 새 내부 레벨로 곧장 재해석 금지. 기존 prog/allStars/capStage 호출을 일괄 치환하지 말고 adapter의 적용 범위 명시.
- 진행 소유자 store: `milestones`(발생 사실), `npc`(discovered/accompanying/settled), 기존 mates/deck/send/fort/upg 유지. UI present=NPC 정착 및 접근 가능, 전투 참가=정산 snapshot. 실제 강제 이벤트 시점과 scene 진행은 별도. 기존 brstate receipt의 settled는 확인 기록이므로 NPC settled와 혼용 금지.
- 콘텐츠 소유자 chronicle/br: `sceneState[id]={opened,read,skipped,legacySeen?,choice?,cursor?}`, 실제 이벤트 자격은 query. `activeScene={id,variantId,step,sourceVersion,originToken}` 필요한 최소 복구 정보. 기존 story.seen을 호환 읽기/재표시 억제용 보존; 실제 read 가드는 새 기록/승인된 grandfather 정책만. 과거 정보 부족은 unknown.
- `eligible(scene,state,context)`, `dueScenes(state,trigger)`, `selectVariant(scene,context)`: 순수 조회, 상태 변경 없음. 조건 unknown은 fail closed, boolean AST 제한 키 allowlist. 공통 event kinds scenario/daily/camp/bond; lifecycle/pair/progress/star/skill 등은 trigger/placement tag. `offer`와 `eligible` 분리.
- `settleRun(existingRunId,result)`는 기존 정산 경로 활용. 저장 내 명령 token을 기반으로 진행/권리 원자적 적용(가능한 기존 저장 단위), 표시 후 지급 금지. `completeMilestone`/grant/ack/read는 서로 다른 책임. 정산 후 이벤트 후보 조회; 스킵=표시 종료만, 캠프 응답은 실제 선택 command 한 번만(기존 answerCamp), replay에서는 읽기 전용 및 보상 차단.
- `BattleResult` projection: runId, mode, stageRef/raid key, won/outcome, actualStars, actual participants, actual rescue/loss, paid/firstClear. 실제 기록 없는 항목을 지문으로 만들지 않음. engine stateHash 입력 및 RNG에 스토리 상태 주입 금지.
- `serviceAccess(id)`와 `canOwn/canEquip/canCall` 분리. NPC 전투 권리 미취득에도 필수 개발/보건소 작동. 딸깍 히든은 공개된 NPC 서비스는 보이되 플레이어블 정보는 완전히 숨김.

### 4.3 원본→컴파일러→런타임
cast/SCENARIO는 SSOT; 기존 build-content-index.mjs는 추적 색인으로 그대로 둔다. 두 번째 빌드 단계에서 승인된 source blob, sceneID, 원본 행 범위, 가드, 앵커, variants, runtime alias, asset refs를 확인하고 작가의 자연어 조건을 사람이 승인한 typed 조건/명령으로 변환. 원본 안의 구조화 metadata 또는 소유 원본에 인접한 명시적 매핑만 편집 가능; 실행 manifest는 생성물. 불명확한 조건은 보고하고 빌드/채택 차단. 예시(가상 형식이며 원고 수정 아님):

```js
{
 id: "br_fox_discover", system: "scenario",
 source: {path:"cast/fox.md", sceneId:"br_fox_discover", blob:"<verified>"},
 trigger: {kind:"beforeBattle", stageId:"C1-P01-L05"},
 guard: {all:[{milestoneAbsent:"fox.discovered"}]},
 policy: {once:true, blocking:false, late:"recall"},
 steps: [{op:"say", who:"fox", text:"<approved line>"}]
}
```

compiler는 scene ID 중복, alias cycle, unknown predicate/op/asset, 누락 필수 참조, 후보/구 원문 유입, 공개 가드/승인 원본 mismatch를 검증. scene 원문의 lines/compactFallback 중 하나만 사용. 기존 originalLine은 비교용. 606개의 JS 함수 생성 금지. 생성 데이터 및 스키마 단위 검증은 source index --check와 별도.

### 4.4 연출 인터페이스
storyview.play/advance/skip 재사용. 제한 명령 `say(who,text,portrait?,expression?)`, `narrate(text)`, `background(asset)`, `cg(asset)`, `fade(style)`, `sound(id)`, `center(text)`, `choice(options)`, `emphasis(target)`. 실제 원고에서 쓰는 명령만 우선 구현, 음향·간단 동작은 P1로 최소화. 현재 화자 강조/표정·복장→기본 초상 fallback, CG 누락→배경/대사 fallback. 승인 얼굴 공개 이전에 preload/도감 UI 노출 금지(브라우저 정적 파일의 보안 보호는 별개). stale load callback 차단. 엔진은 데이터/결과만, UX는 표시만. `replay`에는 효과음/장면 표시 외 게임 state mutation 없음.

### 4.5 해금 및 마이그레이션
- 구 저장 신규 저장 구분, 기존 정산 ID/권리/별/상한/시설/연구/유물/무한모드 접근 유지. 기존에 연 기능은 grandfather로 계속 접근; 신규 진행은 CP 정책 적용. legacy 권리 추론의 정확 조건과 매핑은 샘플 fixture에서 승인. 스테이지 길이 미결 시 legacy stage 기록 별도 보존, 새 실제 올3성 판정에 미확인 기록 자동 합산하지 않는다.
- 기존 allStars는 상한/꾸미기 등 현재 의미 보존. 신규 `allCampaignStagesThreeStar(d,catalog)` 별도 함수: 확정된 C1과 C2 stageId 각각 별==3; 빈/불완전 catalog false; C3 무관. 구 보유 딸깍이 있으면 권리 유지, 히든 신규 지급은 조건 만족 후 1회. callOnce/givePick/상점/선택/자동 편성/도감까지 신규 캐릭터 후보 제외.
- 기존 C1 무한 진입 권리는 유지하되 신규는 C2 이후. 현재 endlessOpen, endlessUnlocks, chapterUnlocks, ammoOpenOf, UI·선택 경로를 함께 확인. 기존 60판 계약/해시와 새로운 배치를 별개로 테스트. 새 stage map에 legacy 판 데이터 활용 시 실제 결정론 변경 여부 명시.
- SV03: tape ID/seen/수집 기록 제거 금지. 38 기존 ID의 공개 목적별 새 앵커/alias, 기존 필요 조건, 기존 읽기/권리 처리, 도감 재생 버전 작성 후 서사 총괄 승인. 새 사용자 녹음 수집/해독 경로 제거. 미확정 대체 앵커는 차단, 구 설정을 fallback으로 재노출하지 않음.
- 실행 중 중단: 기존 snapshot 복구 별개, 장면 cursor/version 유지. 변경된 manifest로 재접속 시 안전한 승인 checkpoint/표시만 재시작; 정산·답변 중복 없음. 복구/롤백/backup/old tab 정책은 테스트 fixtures 확정 후 구현.

## 5. 검증 범위 및 잔여 위험

정적 읽기만 수행. tests/story.mjs 실제 기존 firstSortie 및 legacy seen 기대, tests/bond.mjs 기존 9인·점수·q, tests/mates.mjs 기존 L/별 합류·호출 조건, tests/town-flow.mjs BR5/6 browser 및 D8 직접 정산, tests/drfacilities.mjs DR 파손/slot/claim, tests/raidfront.mjs seed, tests/recovery.mjs 직접/자동/위임, tests/endgame.mjs SIM11 L1~60 hash/무한 복구, tests/run.mjs 기본 gate/hash 확인. 새 정책과 충돌하는 기존 기대는 변경 근거 및 새·legacy 양쪽 사례를 명시. 기존 해시를 새 값으로 조용히 교체하지 않는다. 미실행 검증은 HOLD(구현 머지 기준), 변경 무관 전체 검증은 X-T4.

상세 원고/키트/판 분량/폐기 녹음 대체 앵커/기존 데이터 매핑·도감 아트/서비스 실제 접근/모바일 실행은 미결 또는 UNVERIFIED. 이 문서는 기능 요구사항을 축소하지 않고 코딩 모델이 각 작업에서 경로·검증·안전 경계를 확인할 수 있도록 하는 인계다.
