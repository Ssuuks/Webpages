# AS-IS 기능 탐색 지도 — 코드 진입점

기준: `852774c98665797137cc8087a9433403dfa4b3c1` (제품 소스 blob은 3cb8e9b4와 동일). 목적은 기능을 파악하기 위한 코드 읽기 순서 및 진입점 제공이다. 승인된 기능 카탈로그/완전한 호출 그래프가 아니다. 아래 행 번호는 실제 소스 기준이며, 함수 이름 및 직접 import는 정적 텍스트 확인, 주요 실행 경로는 함수 본문 확인이다. 범위 끝은 다음 구획 직전이며 전체 심벌의 단일 소유권은 #275 S1/S2에서 확정한다. 기존 파일 구조를 보존한다. TO-BE 판단 금지.

## 1. 기능별 진입점

경로는 모두 squad/assets/ 기준. 표시·정산·저장은 구현 함수와 함께 읽는다. 시험 목록은 관련 파일 후보이며 모든 기능의 대응 시험 존재를 보장하지 않는다.

| 기능 영역 | 동작 진입점 | 데이터/화면/연계 | 관련 시험 후보 |
|---|---|---|---|
| 전투 공통 | core.step, applyOp, lose, gain, fire, bulletsUpdate | main.frame, render.draw, roster | run, endgame |
| 캠페인·회차 | core.buildLevel, prepareLevel, prepareCycle, levelParams, starsFor | store.prog/endedCycles/maxCycle, main.startLevel/finishNow, CAL/CYC | run, endgame, learn, finale |
| 길·게이트·함정 | core.makeCell, buildLevel0/buildSegment0, pickCell, rowsUpdate, propsUpdate, sawsUpdate, laneBounds | core.LANES/RUSH/GAUNT, render.drawRow/drawLaneWalls | run, endgame, art |
| 적·보스 | core.foesUpdate, hitFoe, bossPatUpdate, bossUpdate, cycBoss | roster.BOSS_PAT/MUTATIONS, render.drawFoe/drawBoss | run, endgame, bosses |
| 아군·판 내 성장 | core.addSpecial, heroUpdate, castHero, specialsUpdate, ammoHit, fxHit2, openCrate | roster.UNITS/HEROES/GUNS/AMMO/ENH, main.updateHeroUi/updateSpChips | kits, run, endgame |
| 무한모드 | core.newEndless, buildSegment, pickCard, rerollCards, endlessCoins | store.endlessUnlocks, roster.BUILD/RELICS, main.startEndless/settleEndless | endgame, learn, economy |
| 방어전 | core.newRaid/buildRaid/step; guard.raidDue/raidInfo/winRaid/loseRaid; defense.autoDefend/hireDefend | facilities.initRaidFacilities/stepRaidFacilities, raidview, fortview | guard, guard2, defense, raidfront, drfacilities, drgrowth |
| 영구 성장·경제 | store.upgLv/addUpg/finLv/addFin, mates.stepUp/callOnce/callMany/setLead/toggleSup | roster.CAPS/FIN/MATES/CALL, main.renderUpg/settleEndless/finishNow | mates, economy, recovery |
| 마을·생활 | town.townStageInfo/townDay/bumpDay, village.onBoot/onBegin/onFinish/onEndless/onRaid | bond, deco, send, quest, lab, townview/fieldview | town, bond, deco, quest, lab, town-flow, field-flow |
| 서사·인연·알림 | chronicle.dueScenes/firstSortie/markSeen, bond.answerCamp, br.storyGuard/newsAction | story.SCENES/BOND_LINES, brstate, storyview | story, bond, finale |
| 저장·복구·기록 | store.defaults/normalize/load/save, save.saveRun/loadRun/encodeBackup, core.snapshot/restore/stateHash | main.saveRunNow/resumeRun/finishNow, playlog, insight | run, recovery, endgame |
| 화면·조작·표현 | main.frame/show, render.createRenderer, view.project | index.html, settlement.css, *view, pix, audio, music | art, sound, town-flow, field-flow, dr-mobile |
| 검증·배포 기반 | core.botInput/calibrateLevel/calibrate/stateHash | tools/bench*, caltable/cyctable/raidtable, tests, sw.js, patch.js | run, endgame, 관련 CI |

## 2. 대형 파일 읽기 지도

### core.js (7615행)

| 행 | 기능 구획 | 대표 심벌 |
|---|---|---|
| 1–244 | 공통 상수·충돌·이동·공정 예고·병과 제한 | touches, fairWarn, slamFairWarn, gunOf |
| 245–314 | 난수·공통 수식 | hash, rand, dps, radius, applyOp |
| 315–489 | 레벨 태그·난도·기대 강화 | levelTag, bossSpecFor, levelParams, expectAt, upgCap |
| 490–1019 | 청크·게이트·위협 배치 | makeCell, focusPass, makeRow, makeElites |
| 1020–1664 | 특수 지형·갈림·미로·행운·몰이·함정 | LANES, RUSH, GAUNT, segMood, laneBounds |
| 1665–1834 | 캠페인 레벨 생성 및 bare 변형 | campOf, learnZ, buildLevel, buildLevel0 |
| 1835–2183 | 무한 구간 생성·보급·속도·밀도 | segInfo, segCoins, buildSegment, segDense, doorMul |
| 2184–2283 | 무한모드 초기화 및 빌드 위협 | bldFe, bldThreat, newEndless |
| 2284–2377 | 보스 뒤 카드(초기 단계) | makeOffer1, cardInfo |
| 2378–2643 | 탄 효과·탄종 슬롯·시너지·카드 | fxFull, swapCombos, fxCan, makeOffer2 |
| 2644–2878 | 유물·변이·카드 선택 | relicOn, mutRoll, relicFits, pickCard |
| 2879–3159 | 빌드 카드·재굴림·구간 연결·코인 | makeOfferB, rerollCards, startSegmentB, endlessCoins |
| 3160–3227 | 일반 전투 상태 생성 | newGame |
| 3228–3627 | 방어전 생성·보정·고정 전선 | raidPlan, raidTwist, buildRaid, newRaid, initRaidFront |
| 3628–3775 | 전투 스냅숏·복구 | snapshot, restore |
| 3776–4044 | 전투 이벤트·기록·병력 손실/증원·병과 | emit, lose, addSpecial, gain |
| 4045–4240 | 틱 오케스트레이션·이동·가속·구역·보스 진입 | step, runV, padsUpdate, zonesUpdate, enterArena |
| 4241–4673 | 게이트·장애물·적·투사체 피해 | rowsUpdate, propsUpdate, sawsUpdate, foesUpdate, poolsUpdate |
| 4674–4899 | 사격·총알·게이트 사격 | gunAims, fire, bulletsUpdate, cellShot, ricochet |
| 4901–5467 | 탄 효과·폭발·피해·상자 | shockChain, acidAdd, ammoHit, hitFoe, hitProp, openCrate |
| 5468–5871 | 보스 패턴·보스 피해 및 진행 | cycBoss, kingPhase, bossPatUpdate, bossUpdate |
| 5872–6175 | 대장 스킬·동료 키트·지원·자동 발동 | heroUpdate, castHero, kitCast, heroWantsAuto |
| 6176–6616 | 특수병·환경 공격 | snipe, rocketTarget, flameTarget, rocksUpdate, specialsUpdate |
| 6617–6947 | 봇 판단 및 조작 | botTarget, botInput, sawAt, spWorth |
| 6948–7403 | 캠페인/회차 난도 보정·사람 흉내 봇 | prepareLevel, prepareCycle, calibrateLevel, wallCheck, calibrate |
| 7404–7615 | 평가·보상·지원·해시 | parFor, starsFor, coinsFor, supportFor, stateHash |

### main.js (4430행)

| 행 | 구획 |
|---|---|
| 1–107 | 앱 상태·모듈 연결 |
| 108–376 | 조작·탭/뒤로 가기·알림 |
| 377–564 | 화면 전환·시연·마을 진입 |
| 565–941 | 영웅·합류·소식·지원·탄종 |
| 942–1059 | 엔딩·회차·레벨 선택 |
| 1060–1280 | 강화·설정·백업 코드 |
| 1281–1805 | 출격 시작/포기·방어전 시작·기록·편성 |
| 1806–2150 | 무한모드 출발·정산·결과 |
| 2151–3035 | 카드·휴식/일시정지·전투 정보 |
| 3036–3190 | 이어하기·가이드 |
| 3191–3550 | 전투 이벤트 → 화면·음향·진동 |
| 3551–3834 | 일반 전투 결과·중복 정산 방지 |
| 3835–4040 | 영웅·특수병 HUD·음악 |
| 4041–4183 | 프레임·고정 틱·HUD·화면 크기·절전 방지 |
| 4184–4430 | 버튼·시작·부팅 |

### render.js (5143행)

| 행 | 구획 |
|---|---|
| 1–637 | 투영·충돌 표현·화면 비율·분대 대형·총구 |
| 638–1253 | 렌더러 상태·버퍼·빛·효과 |
| 1254–1844 | 시뮬레이션 이벤트에 따른 연출 |
| 1845–2018 | 픽셀 그리기·배경 소품 |
| 2019–2302 | 게이트·선택·역전 |
| 2303–2882 | 장애물·상자·철창·드럼통·톱날 |
| 2883–3209 | 적·보스 |
| 3210–3638 | 분대·특수병·지원·영웅·병력 수 |
| 3639–3970 | 탄·독침·로켓·불·용암 |
| 3971–4323 | 바닥 경고·칸막이·갈림·히트박스 |
| 4324–4872 | 파편·날씨·컷인·보스 타이틀 |
| 4873–5143 | 프레임 조립·DOM용 얼굴/아이콘 |

### roster.js (1025행)
대표 앵커: unitVal 63, 대장 키트 116, heroVal 215, heroCost 222, petP 302, openEgg 322, ammoText 367, fxVal 394, BUILD 530, BOSS_PAT 598, FX_NEW 715, fx2Val 716, gunVal 801, comboText 941, 동료 아홉 949, biomeOf 1024. 데이터 원본이므로 core의 동작 조건과 대조한다. 구형 영웅/펫 데이터는 저장·진행 경로에서 참조될 수 있어 폐기로 분류하지 않는다.

## 3. 모듈 경계(기타 런타임)

| 파일 | 우선 볼 공개 함수/데이터 |
|---|---|
| store | defaults, normalize, load, save, prog, endlessUnlocks, upgCost, chapterUnlocks |
| save | saveRun, loadRun, clearRun, encodeBackup, decodeBackup |
| guard | raidDue, raidInfo, claimDirectRaidSettlement, buyRecruit, buyGear, hireUnit, promoteUnit, raidReward, winRaid, loseRaid |
| defense | raidOdds, autoCalc, autoDefend, hireDefend, syncDefense, buildFac, repair, raidOpts, payCons |
| facilities | getDefenseLayout, initRaidFacilities, absorbFacilityContact, stepRaidFacilities, getFacilityResultStats |
| town | rescueOf, migrantsOf, townStageInfo, townDay, bumpDay, townDots |
| village | onBoot, onBegin, onFinish, onEndless, onRaid, bonusCoins |
| mates | callOnce, callMany, givePick, stepUp, setLead, toggleSup, grantBoss, joinByProgress |
| bond | addBond, syncBond, sortieBond, tapPlaza, campInfo, answerCamp, raidBond |
| deco | place, unplace, buy, joyScore, coinPct, dayDeco, syncDeco |
| send | dispatch, roll, daySend, sendInfo |
| quest | QUESTS, questInfo, notesInfo, judgeQuest |
| lab | labOpen, labInfo, choose, labOpt, labMeta |
| story | SCENES, SCENE_IDS, BOND_LINES, CAMP_LINES, MATE_LINES, UNLOCK_ITEMS |
| chronicle | dueScenes, firstSortie, markSeen, recallDue, linesOf, recordRoll |
| br | mateDetail, acquisitionCards, settlementCards, confirmSettlement, lifeSnapshot, storyGuard, bondEpisode, newsAction |
| brstate | recordAcquisition, pendingAcquisitions, pendingSettlements, acknowledgeAcquisition, acknowledgeSettlement, appendNews |
| playlog | entryOf, addLog, summarize, partsEvent, summarizeParts |
| insight | supportSize, restartCounts, nearMiss, gearGap, diffParts |
| view | makeView, fitView, project, pxToWorld |
| townview | createTownView: townworld 및 생활/시설 데이터 연결 |
| fieldview | createFieldView: 의뢰·연구·출격 화면 연계 |
| fortview | createFortView: 시설/수비대 화면 |
| raidview | createRaidView: 방어전 화면 및 정산 연계 |
| storyview | createStoryView: 서사 화면 |
| matesview | createMatesView: 동료·인연·파견 화면 |
| decoview | createDecoView: 꾸미기 화면 |
| townworld | NODES, ROADS, STATIONS, FOLK, LOOKS, PHASE_LOOK |
| townscene | TOWN_SCENES, sceneStation |
| townart | ATLAS_SRC, SPRITES |
| settlementart | SCENE_ART, TOWN_CAST, RAID_BACKDROP, RAID_GATES, paintedPortrait |
| audio | sfx, unlock, setSoundOn, suspend |
| music | SONGS, tuneOf, createMusic |
| patch | PATCH: 배포 버전/패치 표시 |
| caltable / cyctable / raidtable | 생성 표: 각 tools 동명 생성기와 core 소비자 연결 |

pix/: art/atlas는 그림 공급·아틀라스, raster/font는 픽셀 변환 및 글꼴, ground는 지형 그리기, 나머지 biomes/boss-direct/bosses/foes/heroines/obstacles/pets/town/townprops는 그림·팔레트·메타데이터 및 일부 조립 코드. 헤더 확인 범위이며 대형 데이터의 본문은 분석하지 않았다.

## 4. 본문을 확인한 대표 실행 경로

1. **전투 실행:** main.frame(4042) → currentInput 또는 botInput → core.step(4045) → handleEvents → renderer.draw. step은 틱 내 좌우 이동 → 전진/고정 전선 → 게이트·구역·장애물·적·투사체 → 시설·영웅 → 사격·특수병·보스 순. 무한모드 카드 대기에는 틱이 멈춘다. UI pause/guideHold는 main에서 틱 실행을 제어한다. 고정 전선(raid.front)은 분대 전진 대신 advanceRaidFront를 사용한다.
2. **캠페인 정산:** main.finishNow(3626) → store.load로 다른 탭 정산 확인 → lastRunId 비교 → 별/코인/부품/레벨 진행 → joinByProgress 및 syncDefense → village.onFinish → save(data) → clearSettledRun. 중복 정산은 paid=false 분기로 보상을 막는다. 실패는 P.fails에 기록. 단, 고정 전선 방어는 claimDirectRaidSettlement라는 별도 분기를 거친다.
3. **무한모드 정산:** main.settleEndless(2042) → lastRunId → endlessCoins 및 코인 배수 → 최고 기록/대왕 수/이정표/해금 → village.onEndless → save. 빌드 개편에 한해 시간 이정표 보상 및 시작 유물 티켓이 있다. 일반 캠페인과 동일한 정산 규칙으로 합치지 않는다.
4. **방어전 정산:** main.finishNow의 mode==='raid' 분기 → 고정 전선인 경우 중복 정산 claim → raidView.finish; 기존 코드의 raid.fix 조건에 따라 onRaid/save 경로가 다르다. 자동/고용 방어는 defense 모듈, 직접 방어는 core/raidview/guard 연계로 읽는다. 모든 경로의 상태 쓰기·예외는 후속 분석 대상.
5. **프레임과 결정론:** main은 실제 프레임 시간을 누적하여 고정 DT로 step 호출, 한 프레임 최대 다섯 틱; renderer는 보간·연출을 맡는다. core.stateHash와 저장 호환 규칙은 별도 기준. 표시용 난수와 시뮬레이션 난수를 구분해 분석한다.

## 5. 분석 시 주의점

- 위 구획은 탐색 지도다. 전체 AST 기반 심벌 분모/동적 호출/상태 read-write/도달성·중복 전수 검증은 수행하지 않았다.
- 각 기능은 실행 규칙(core), 지속 상태(store/guard/defense/mates 등), UI(main/view), 데이터(roster/생성 표), 시험을 연결해야 한다. 함수 하나를 기능 하나로 세지 않는다.
- old, legacy, bare 및 opt-in 필드를 죽은 코드로 자동 분류하지 않는다. 설정이 0/false인 분기와 현재 도달 불가능한 코드도 별개다.
- 추가 주석의 효용이 낮은 작은 파일은 현 상태를 유지한다. 상세 수치·조건은 코드에서 추출하고 이 지도에 다시 복제하지 않는다.
- 현재 문서는 기능 분석을 위한 탐색 보조이며 #275의 S3 기능 분석 완료가 아니다. 실용 종료 기준에 따른 분석용 freeze는 ASIS-REFACTOR-BASELINE.md §8 참조.
