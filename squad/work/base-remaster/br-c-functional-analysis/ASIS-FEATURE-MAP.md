# AS-IS 기능맵 — 작업 초안 v0

원본 `119467e74e241a9af175cdd9c31f68a92defe037` / 분석용 `852774c98665797137cc8087a9433403dfa4b3c1`. 소스 위치 지도: [#276 ASIS-CODE-MAP](https://github.com/Ssuuks/Webpages/blob/c92da9b2d6199f512e8ccbb0d46a8d9de646f3bc/squad/work/base-remaster/br-c-functional-analysis/ASIS-CODE-MAP.md). #274 LEGACY-FEATURE-CATALOG는 보조 대조 자료. TO-BE 판단 없음.

**상태:** 아래는 기존 코드 탐색 지도 및 공개 함수 조사로 확인한 L1/L2 기능군의 작업 초안이다. 대표 구현 앵커는 확인했으나 각 기능의 세부 조건·도달성·수치·독립 실행 확인은 하지 않았다. 전투 tick 및 세 모드 정산 경로는 본문 확인. 기능군 ID는 분석용 임시 ID이며 최종 L3 기능 목록은 후속 구체화한다. 경로는 squad/assets/ 기준.

| ID | L1 영역 | L2 기능군 | 대표 기능 / 하는 일 | 대표 코드 앵커 |
|---|---|---|---|---|
| F01 | 전투 | 조작·이동 | 좌우 이동, 자동 전진, 입력/충돌 처리 | core.step, main.frame |
| F02 | 전투 | 병력·사격 | 병력 증감, 대형/반경, 자동 사격, 탄 충돌 | core.gain/lose/radius/fire/bulletsUpdate |
| F03 | 전투 | 게이트 | 사칙연산, 사격에 따른 값 변화, 선택/통과 | core.applyOp/makeCell/pickCell/rowsUpdate/cellShot |
| F04 | 전투 | 지형·장애물 | 칸막이·갈림길, 톱날·벽·상자·기타 장애물 | core.laneBounds/propsUpdate/sawsUpdate |
| F05 | 전투 | 적·보스 | 적 출현·공격·피해, 보스 패턴·페이즈 | core.foesUpdate/hitFoe/bossPatUpdate/bossUpdate |
| F06 | 전투 | 대장·특수병 | 대장 스킬, 자동 발동, 병과별 공격/지원 | core.castHero/heroUpdate/specialsUpdate, roster.HEROES/UNITS |
| F07 | 전투 | 탄종·무기 | 총기 및 탄 효과, 강화, 시너지 | core.ammoHit/fxHit2, roster.AMMO/GUNS |
| F08 | 게임 모드 | 캠페인 | 레벨 구성·진행·보스·별 평가 | core.buildLevel/starsFor, main.startLevel/finishNow |
| F09 | 게임 모드 | 회차·학습 | 회차별 진행/보정 및 학습 배치 | core.prepareCycle/learnZ, store.prog/endedCycles |
| F10 | 게임 모드 | 무한모드 | 구간 연결·보스·기록·단계 해금 | core.newEndless/buildSegment, store.endlessUnlocks |
| F11 | 게임 모드 | 판 내 빌드 | 카드 선택·재굴림·유물·변이·시너지 | core.pickCard/rerollCards/mutRoll/relicFits |
| F12 | 방어 | 습격 진행 | 경보·방어전 생성·직접 전투·고정 전선 | guard.raidDue/raidInfo, core.newRaid/initRaidFront |
| F13 | 방어 | 자동·고용 방어 | 확률/전력 계산, 자동·고용 방어 | defense.autoCalc/autoDefend/hireDefend |
| F14 | 방어 | 수비대 | 병력 모집·장비·승급·부상 | guard.buyRecruit/buyGear/hireUnit/promoteUnit/healSortie |
| F15 | 방어 | 시설 | 구매·건설/수리·배치·공격/지원·파손 | defense.buildFac/repair, facilities.initRaidFacilities/stepRaidFacilities |
| F16 | 성장·경제 | 영구 강화 | 기본·최종 강화, 상한 및 비용 | store.upgLv/addUpg/finLv/addFin/upgCost |
| F17 | 성장·경제 | 동료·편성 | 합류·부품 호출·성장·대장/지원 편성 | mates.joinByProgress/callOnce/stepUp/setLead/toggleSup |
| F18 | 성장·경제 | 캠페인 정산 | 코인·별·부품·진행 및 합류 | main.finishNow, core.coinsFor, mates.campaignParts |
| F19 | 성장·경제 | 무한·방어 정산 | 무한 코인·이정표·기록, 방어 결과 | main.settleEndless/finishNow, guard.winRaid/loseRaid/raidReward |
| F20 | 마을 | 발전·주민 | 인구·구출·이주·발전 단계·시간 | town.rescueOf/migrantsOf/townStageInfo/townDay/bumpDay |
| F21 | 마을 | 시설·생활 연결 | 출격/귀환·하루 변화·소식·시설 접근 | village.onBegin/onFinish/onRaid/townNews, townview.createTownView |
| F22 | 마을 | 꾸미기 | 장식 구매·배치·만족도·코인 효과 | deco.buy/place/unplace/joyScore/coinPct |
| F23 | 마을 | 파견 | 동료 파견 및 결과 | send.dispatch/roll/daySend |
| F24 | 마을 | 의뢰 | 의뢰 진행·조건 판정·노트 | quest.QUESTS/judgeQuest/questInfo |
| F25 | 마을 | 연구 | 연구 해금·선택·효과 | lab.labOpen/choose/labOpt |
| F26 | 서사 | 장면 진행 | 장면 발생·열람 기록·회상 | chronicle.dueScenes/markSeen/recallDue, story.SCENES |
| F27 | 서사 | 인연·대화 | 인연 증가·광장·모닥불·대화 | bond.addBond/sortieBond/tapPlaza/answerCamp |
| F28 | 서사 | 합류·소식 표현 | 획득/정산 확인·소식·알림 | br.acquisitionCards/settlementCards/newsAction, brstate.recordAcquisition/appendNews |
| F29 | UX | 화면·내비게이션 | 타이틀·마을·레벨·전투·결과·편성·설정 | main.show/openCamp/openLevels/renderUpg, index.html |
| F30 | UX | 일시정지·이어하기 | 게임 흐름 제어, 판 저장·재개·포기 | main.frame/saveRunNow/resumeRun/abandonRun |
| F31 | UX | 전투 표현 | 게이트·아군·적·보스·이펙트·HUD | render.createRenderer, main.updateHeroUi/updateSpChips |
| F32 | UX | 마을·서사 표현 | 마을 화면, 인물/장면, 동료/시설 화면 | townview/storyview/matesview/fortview |
| F33 | UX | 음향·설정 | 효과음·음악·진동·저사양 전환 | audio.sfx, music.createMusic, main.applySettings/frame |
| F34 | 시스템 | 영구 저장 | 기본값·정규화·읽기/쓰기 | store.defaults/normalize/load/save |
| F35 | 시스템 | 전투 저장·백업 | 스냅숏·복원·저장 코드·이어하기 | core.snapshot/restore, save.saveRun/loadRun/encodeBackup/decodeBackup |
| F36 | 시스템 | 중복 정산 방지 | 판 ID·다른 탭 확인·직접 방어 정산 claim | main.finishNow/settleEndless, guard.claimDirectRaidSettlement |
| F37 | 시스템 | 기록·분석 | 전투 로그·부품 기록·사후 분석 | playlog.entryOf/addLog/partsEvent, insight.nearMiss |
| F38 | 검증 기반 | 보정·결정론 | 봇 조작·난도 보정·고정 해시 및 생성 표 | core.botInput/calibrateLevel/stateHash, caltable/cyctable/raidtable |

## 구체화 우선순위

1. F01~F11: #274의 개별 게이트·지형·적·보스·병과·빌드 요소와 실제 코드 대조. 개별적으로 유지/변경 여부를 판단할 수 있는 L3로 분리.
2. F12~F25: 방어·성장·마을의 재화/해금·상태·정산 관계를 주요 기능별로 확인.
3. F26~F38: 서사 발생·인연·표현·저장 기반. 플레이어 기능과 기술 기반 구분. 표시만 하는 코드와 규칙 코드 혼동 금지.
4. 핵심 누락/중복과 근거 확인 후 종료. 모든 심벌의 도달성을 증명할 필요 없음. 불명확한 조건은 unknown으로 표시.

이 초안은 기능군 38개이며 세부 기능 수나 분석 완료율을 의미하지 않는다. 원본 기능 전부가 확인됐다는 주장도 아니다.
