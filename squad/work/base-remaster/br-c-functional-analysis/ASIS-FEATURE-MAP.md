# AS-IS 기능맵 — 세부 기능 작업본 v1

원본 `119467e74e241a9af175cdd9c31f68a92defe037` / 분석용 `852774c98665797137cc8087a9433403dfa4b3c1`. 소스 위치 지도: [#276 ASIS-CODE-MAP](https://github.com/Ssuuks/Webpages/blob/c92da9b2d6199f512e8ccbb0d46a8d9de646f3bc/squad/work/base-remaster/br-c-functional-analysis/ASIS-CODE-MAP.md). #274 LEGACY-FEATURE-CATALOG는 보조 대조 자료. TO-BE 판단 없음.

**상태:** 아래는 L1/L2 색인이며 §1 이후 L3가 작업 정본이다. 대표 구현 앵커는 확인했으나 각 기능의 세부 조건·도달성·수치·독립 실행 확인은 하지 않았다. 전투 tick 및 세 모드 정산 경로는 본문 확인. 기능군 ID는 분석용 임시 ID이며 최종 L3 기능 목록은 후속 구체화한다. 경로는 squad/assets/ 기준.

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


## L3 기능 목록

ID는 Fxx-yy. 대표 앵커의 행은 분석용 고정 SHA에서 선언 위치를 확인한 값이다(파일은 squad/assets/<모듈>.js). 행은 기능 전체 구현 범위가 아니며 다중 모드/정산 연결은 필요 시 추가 확인. 동작 설명과 적용 조건은 #274 조사 및 #276 코드 탐색을 대조한 정적 요약이다. 실제 개별 도달성/실행 결과로 간주하지 않는다. 정량값은 중요하지 않으면 생략. 조건 불명확 시 '해금/배치 조건'으로 유보한다.

### 1. 전투·게임 모드 (F01~F11)

| ID | 기능 | 동작 | 적용 조건 | 코드 앵커 |
|---|---|---|---|---|
| F01-01 | 좌우 이동 | 터치 위치 지정/방향 입력으로 좌우 이동 | 전투 중 | `core.step`:4045, `main.currentInput`:180 |
| F01-02 | 자동 전진 | 길을 전진하다 보스 구역에서 정지 위치로 접근 | 일반·무한, 고정전선 제외 | `core.step`:4045, `core.enterArena`:4201 |
| F01-03 | 충돌 이동 제한 | 길 경계·분리대·미로 칸막이·내려찍기 예고 구역의 이동 제한 | 해당 지형/보스 | `core.step`:4045, `core.laneBounds`:1082 |
| F02-01 | 시작 병력 | 출격 시 시작 병력과 강화 반영 | 캠페인/무한 | `core.newGame`:3161, `main.startLevel`:1402 |
| F02-02 | 병력 증원·손실 | 정수 병력 증가·감소와 전멸 판정 | 전투 중 | `core.gain`:4032, `core.lose`:3802, `core.wiped`:4184 |
| F02-03 | 분대 크기·충돌 | 병력에 따른 반경·모드별 상한과 충돌 판정 | 전투 중 | `core.radius`:277, `core.touches`:112 |
| F02-04 | 자동 일제사격 | 병력·총기·화력에 따른 사격 및 탄 이동·충돌 | 전투 중 | `core.fire`:3512, `core.bulletsUpdate`:4774, `core.dps`:267 |
| F03-01 | 덧셈 게이트 | 병력을 정해진 양만큼 증가 | 캠페인·무한 | `core.applyOp`:293, `core.rowsUpdate`:4247 |
| F03-02 | 뺄셈 게이트 | 병력을 정해진 양만큼 감소 | 캠페인·무한 | `core.applyOp`:293, `core.rowsUpdate`:4247 |
| F03-03 | 곱셈 게이트 | 병력을 배수로 증가 | 해금/배치 조건 | `core.applyOp`:293, `core.UNLOCK`:183 |
| F03-04 | 나눗셈 게이트 | 병력을 나누고 정수 처리 | 해금/배치 조건 | `core.applyOp`:293, `core.UNLOCK`:183 |
| F03-05 | 게이트 사격·역전 | 탄으로 게이트 수치를 바꾸거나 불리한 칸을 유리하게 전환 | 사격 가능한 칸 | `core.cellShot`:4875, `core.raiseCell`:5138 |
| F03-06 | 선택 칸·세 칸 게이트 | 분대 위치에 따라 통과 칸 선택; 세 칸 구성도 지원 | 배치 조건 | `core.pickCell`:4241, `core.makeRow`:832 |
| F03-07 | 게이트 패턴 | 보통·판돈·잭팟·생각 줄·보스 직전 줄 | 레벨/구간 배치 | `core.ROW_MIX`:845, `core.CHUNK`:1124 |
| F03-08 | 연계 게이트 패턴 | 지킨 줄·함정 줄·위기 줄로 연속 선택과 장애물을 조합 | 캠페인 등 | `core.CHUNK`:1124 |
| F03-09 | 특수병 게이트 | 특수병 획득 칸을 배치하고 통과 보상 | 해금 후 | `core.placeSpecials`:1589, `core.rowsUpdate`:4247 |
| F04-01 | 벽 | 사격으로 파괴하거나 충돌 시 병력 손실 | 배치 조건 | `core.CHUNK`:1124, `core.hitProp`:5153, `core.propsUpdate`:4296 |
| F04-02 | 보급 상자 | 상자 개봉으로 판 내 강화·보상 | 상자 종류/모드 | `core.openCrate`:5418, `core.crateGive`:5383 |
| F04-03 | 열쇠 상자 선택 | 서로 다른 상자 보상을 선택하는 배치 | 일부 레벨 | `core.CHUNK`:1124, `core.openCrate`:5418 |
| F04-04 | 철창 구출 | 철창을 이용해 특수병 획득 | 해금 후 | `core.CHUNK`:1124, `core.addSpecial`:4004, `core.hitProp`:5153 |
| F04-05 | 장갑문 | 일반탄 피해 감소 장애물 | 학습/무한 개방 | `roster.OBSTACLES`:434, `core.hitProp`:5153 |
| F04-06 | 폭발 드럼통 | 폭발 피해와 연쇄 폭발 | 학습/무한 개방 | `roster.OBSTACLES`:434, `core.drumBlast`:5182, `core.blastWorld`:5219 |
| F04-07 | 왕복 톱날 | 시간에 따른 톱날 위치 및 접촉/지속 손실 | 배치 조건 | `core.sawAt`:6919, `core.sawsUpdate`:4333 |
| F04-08 | 함정 길 | 톱날과 후속 게이트를 여러 패턴으로 조합 | 학습/무한 개방 | `core.GAUNT`:1061, `core.CHUNK`:1124 |
| F04-09 | 가속 발판 | 정해진 구간 동안 전진 속도 증가 | 개편 물리 | `core.PAD`:1048, `core.padsUpdate`:4162, `core.runV`:4160 |
| F04-10 | 가속 몰이 | 가속 구간에서 여러 게이트를 연속 통과 | 학습/무한 개방 | `core.RUSH`:1045, `core.CHUNK`:1124 |
| F04-11 | 갈림길 | 위험/보상 경로 선택, 분리대 안에서 이동 제한 | 학습/무한 개방 | `core.divAt`:1115, `core.step`:4045, `core.CHUNK`:1124 |
| F04-12 | 칸막이 미로 | 세 칸의 열림 구간을 이용해 이동 및 게이트 선택 | 학습/무한 개방 | `core.LANES`:1040, `core.laneBounds`:1082, `core.CHUNK`:1124 |
| F04-13 | 행운 길·상자 | 미확인 보상 상자 중 선택, 병력 손익/강화 | 학습/무한 개방 | `core.LANES`:1040, `core.CHUNK`:1124 |
| F04-14 | 늦게 보이는 길 | 일부 게이트 수치를 가까이서 공개 | 학습/무한 개방 | `core.TERRAIN`:1031, `core.CHUNK`:1124 |
| F04-15 | 특수 배치 변형 | 촘촘한 함정·연쇄 갈림·늘어선 적 배치 | 일부 레벨/구간 | `core.TERRAIN`:1031, `core.CHUNK`:1124 |
| F04-16 | 굴러오는 드럼통 | 이동하는 폭발 장애물 | 학습/무한 개방 | `core.TRAP3`:25, `core.propsUpdate`:4296 |
| F04-17 | 셔터 | 주기적으로 열리고 닫히는 통과 장애물 | 학습/무한 개방 | `core.TRAP3`:25, `core.propsUpdate`:4296 |
| F04-18 | 불 구역 | 진입·체류에 따른 병력 손실 | 학습/무한 개방 | `core.TRAP3`:25, `core.roadFire`:6332, `core.flamesUpdate`:6421 |
| F04-19 | 낙석 | 예고 후 위치 기반 피해 | 학습/무한 개방 | `core.TRAP3`:25, `core.rocksUpdate`:6347 |
| F04-20 | 지뢰 | 접근/폭발 피해, 지뢰 줄 회피 | 학습/무한 개방 | `core.TRAP3`:25, `core.minesUpdate`:6371 |
| F04-21 | 옆바람 | 분대에 횡방향 이동 영향 | 학습/무한 개방 | `core.TRAP3`:25, `core.windsUpdate`:6385 |
| F04-22 | 복합 함정 | 불·드럼·지뢰·무리·톱날 등 조합 | 후반 학습/무한 | `core.TRAP3`:25, `core.CHUNK`:1124 |
| F04-23 | 물리 상호작용 | 폭발·밀침·불·톱날·빙결 관련 상호작용 | 개편 물리 | `core.PHYS`:44, `core.physOf`:64, `core.blastWorld`:5219 |
| F05-01 | 일반 적 | 졸개·질주·거구의 체력/이동 차이 | 레벨별 해금 | `core.FOE_BASE`:704, `core.BRUTE_X`:346, `core.foesUpdate`:4366 |
| F05-02 | 독침 적 | 투사체 예고 후 낙하 공격 | 해금 후 | `core.spitsUpdate`:4581, `core.foesUpdate`:4366 |
| F05-03 | 오염 정예 | 사망 시 오염 웅덩이 | 레벨/구간 | `core.ELITE`:1102, `core.eliteDeath`:4624, `core.poolsUpdate`:4605 |
| F05-04 | 분열 정예 | 죽으면 적을 나누어 생성 | 레벨/구간 | `core.ELITE`:1102, `core.eliteDeath`:4624 |
| F05-05 | 방패 정예 | 정면 사격 피해 경감 | 학습/무한 개방 | `roster.OBSTACLES`:434, `core.hitFoe`:5316 |
| F05-06 | 자폭 적 | 접촉 및 사망 폭발 | 학습/무한 개방 | `core.FOE2`:1066, `core.bombBlast`:4487 |
| F05-07 | 수레 적 | 드럼통을 등에 싣고 이동 | 학습/무한 개방 | `core.TRAP3`:25, `core.cartBlast`:5177 |
| F05-08 | 도약 적 | 예비 동작 후 도약 | 학습/무한 개방 | `core.FOE2`:1066, `core.leapStep`:4451 |
| F05-09 | 치유 적 | 주변 적 회복 | 학습/무한 개방 | `core.TRAP3`:25, `core.foesUpdate`:4366 |
| F05-10 | 게이트 도둑 | 유리한 게이트 값 감소 | 학습/무한 개방 | `core.FOE2`:1066, `core.thiefDrain`:4471 |
| F05-11 | 불 적 | 이동 경로에 불 생성 | 학습/무한 개방 | `core.TRAP3`:25, `core.foesUpdate`:4366 |
| F05-12 | 땅굴 적 | 잠복·출현 및 피해 제한 | 학습/무한 개방 | `core.TRAP3`:25, `core.foesUpdate`:4366 |
| F05-13 | 대포 적 | 포탄 발사 | 학습/무한 개방 | `core.TRAP3`:25, `core.foesUpdate`:4366 |
| F05-14 | 얼음 적 | 탄/폭발 피해 차이 및 사망 둔화 | 학습/무한 개방 | `core.TRAP3`:25, `core.eliteDeath`:4624 |
| F05-15 | 지역 보스·등급 | 지역별 보스 6종, 일반·정예·대왕 구분 | 캠페인/무한 | `roster.BIOMES`:994, `core.levelTag`:324, `core.segInfo`:1883 |
| F05-16 | 보스 접근·접촉 | 보스가 접근하고 분대와 접촉 피해 처리 | 보스전 | `core.bossUpdate`:5696, `core.bossLoss`:5682 |
| F05-17 | 보스 분노 | 체력 감소 후 이동·내려찍기 강화; 적 변이와 별도 | 보스전 체력 문턱 | `core.bossUpdate`:5696 |
| F05-18 | 보스 넉백 | 피해 누적에 따라 보스 밀림·경직 | 보스전 | `roster.BOSS_KNOCK`:624, `core.bossUpdate`:5696 |
| F05-19 | 내려찍기 | 위험 구역 예고와 범위 피해 | 보스전 | `core.slamZone`:151, `core.slamHits`:5468, `core.bossUpdate`:5696 |
| F05-20 | 독침 세례 | 다중 투사체 공격 | 패턴 해금 | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 |
| F05-21 | 돌진 | 예고 중 방해 가능, 돌진 공격 | 패턴 해금 | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 |
| F05-22 | 좀비 장벽 | 보스전 추가 적 배치 | 패턴 해금 | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 |
| F05-23 | 광역·연속 내려찍기 | 넓은 범위 또는 연속 공격 패턴 | 패턴 해금 | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 |
| F05-24 | 드럼통·불 패턴 | 보스의 드럼통 굴림 및 불 공격 | 패턴 해금 | `core.TRAP3`:25, `core.bossPatUpdate`:5555 |
| F05-25 | 대왕 페이즈·패턴 배정 | 체력 문턱 및 회차/구간에 따른 패턴 변화 | 개편/대왕 | `core.kingPhase`:5536, `core.bossPatsAt`:5494 |
| F05-26 | 공정 예고·피해 제한 | 회피 시간과 피해 하한/보너스 한도 | 보스·위협 | `core.fairWarn`:146, `core.slamFairWarn`:166, `roster.BOSS_FLOOR`:615 |
| F06-01 | 대장 스킬 | 대장별 충전·발동·효과 및 자동 사용 | 편성한 대장 | `core.heroUpdate`:5886, `core.castHero`:5898, `core.heroWantsAuto`:6142 |
| F06-02 | 대장별 키트 | 9인 대장의 고유 스킬·보조 효과 | 합류·편성, 일부 모드 | `roster.HEROES`:82, `core.kitCast`:5987 |
| F06-03 | 지원 솜씨 | 지원 동료별 전투 보정/효과 | 지원 편성 | `roster.PETS`:251, `core.petSnipe`:6097, `core.rallyMore`:6085 |
| F06-04 | 특수병 구출·성장 | 획득·중복 성장·병과 칸/호위 처리 | 해금 및 획득 | `core.addSpecial`:4004, `core.escort`:3996, `roster.UNITS`:12 |
| F06-05 | 의무병 | 병력 회복 및 관련 성장 효과 | 획득 | `roster.UNITS`:12, `core.specialsUpdate`:6499 |
| F06-06 | 저격수 | 정밀 사격·관통 및 보스 효과 | 획득 | `core.snipe`:6213, `core.snipeTarget`:6193 |
| F06-07 | 로켓병 | 표적 로켓·범위 피해 | 획득 | `core.rocketTarget`:6293, `core.specialsUpdate`:6499 |
| F06-08 | 화염병 | 범위 화염 공격 | 무한 해금 후 | `core.flameTarget`:6321, `core.specialsUpdate`:6499 |
| F07-01 | 총기 선택·성장 | 소총·산탄총·저격총 및 무기 성장/진화 | 해금/판 내 선택 | `roster.GUNS`:785, `core.gunOf`:206, `core.fire`:3512 |
| F07-02 | 기본 탄 효과 | 관통·작렬·속사·빙결 | 별/장/판 내 성장 | `roster.AMMO`:355, `core.fxHit`:5048, `core.ammoHit`:5022 |
| F07-03 | 전격 | 연쇄 전격 효과 | 무한 개방 | `core.shockChain`:4903, `roster.AMMO`:355 |
| F07-04 | 부식 | 중첩 부식·웅덩이 | 무한 개방 | `core.acidAdd`:4932, `core.acidPool`:4943 |
| F07-05 | 치료탄 | 적 처치 등에 따른 회복 효과 | 무한 개방 | `core.cureKill`:4953, `roster.AMMO`:355 |
| F07-06 | 탄종 슬롯·교체 | 보유 탄 효과 수 제한 및 교체 판단 | 무한 빌드 | `core.fxFull`:2408, `core.swapCombos`:2427, `core.fxCan`:2438 |
| F08-01 | 캠페인 레벨·지역 | 회차당 60레벨, 지역 6종의 판 구성 | 캠페인 | `store.CYCLE_LEVELS`:65, `core.buildLevel`:1737, `roster.BIOMES`:994 |
| F08-02 | 난도·레벨 태그 | 레벨별 쉼/정예/대왕·위협 조정 | 캠페인 | `core.levelTag`:324, `core.levelParams`:391 |
| F08-03 | 재도전·연패 지원 | 재출격과 지원 병력 적용; 지원 판 별 제한 | 연패 조건 | `core.supportFor`:7464, `main.tryStart`:1302, `main.finishNow`:3626 |
| F09-01 | 1회차 진행 | 초기 물리 및 기본 해금 | 1회차 | `core.physOf`:64, `store.prog`:68 |
| F09-02 | 2회차 학습 | 개편 물리·학습 배치·장별 해금 | 2회차 | `core.learnZ`:1699, `roster.LEARN`:638, `store.chapterUnlocks`:535 |
| F09-03 | 순찰 회차 | 후속 회차 난도·보정 및 상한 | 3회차 이상 | `core.prepareCycle`:6981, `core.CYC_TOP`:6975 |
| F10-01 | 무한 구간·바퀴 | 구간 생성, 정예·대왕 순환 | 무한 해금 후 | `core.newEndless`:2207, `core.buildSegment`:1930, `core.segInfo`:1883 |
| F10-02 | 단계 해금 | 진행 기록에 따른 탄 효과/유물 등 개방 | 캠페인/무한 기록 | `store.endlessUnlocks`:91 |
| F10-03 | 풍요·기근 | 구간별 게이트 및 보상 성격 변화 | 무한 구간 | `core.MOOD`:1072, `core.segMood`:1073 |
| F10-04 | 보스 뒤 정비·다음 구간 | 정비/보급 및 다음 구간 연결 | 무한 보스 처치 | `core.startSegmentB`:3067, `core.pickCard`:2857, `roster.BUILD`:533 |
| F11-01 | 카드 보상 선택 | 보스 후 3택 1, 선택 시 전투 재개 | 무한 | `core.CARD`:2292, `core.pickCard`:2857 |
| F11-02 | 카드 재굴림·희귀도 | 카드 제안 갱신 및 희귀도 차이 | 개편 빌드 | `core.rerollCards`:2977, `core.makeOfferB`:2971, `roster.ENH`:839 |
| F11-03 | 강화·진화·각성 | 판 내 효과/병과/무기의 성장 및 특수 강화 | 빌드별 개방 | `roster.FOLD`:682, `roster.ENH`:839, `roster.BUILD`:533 |
| F11-04 | 시너지 | 보유 효과 조합에 따른 추가 효능 | 무한 빌드 | `roster.COMBO_V2`:930, `core.comboK`:2457 |
| F11-05 | 유물 | 유물 획득·장착·조건부 효과 | 단계 해금 | `roster.RELICS`:464, `core.relicOn`:2656, `core.relicFits`:2803 |
| F11-06 | 적 변이 | 대왕 뒤 변이 누적 및 단계 강화; 분노한 보스 변이 포함 | 무한 단계 | `roster.MUTATIONS`:510, `core.mutRoll`:2674 |
| F11-07 | 출격 보급품 | 출발 전 보급품 구매/선택과 판 내 효과 | 해금·출격 준비 | `roster.SUPPLY`:616, `main.supplyNow`:1684 |

### 2. 방어·성장·마을 (F12~F25)

미작성.

### 3. 서사·UX·시스템 (F26~F38)

미작성.
