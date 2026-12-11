# AS-IS 기능맵 — 세부 기능 작업본 v1

원본 `119467e74e241a9af175cdd9c31f68a92defe037` / 분석용 `852774c98665797137cc8087a9433403dfa4b3c1`. 소스 위치 지도: [#276 ASIS-CODE-MAP](https://github.com/Ssuuks/Webpages/blob/c92da9b2d6199f512e8ccbb0d46a8d9de646f3bc/squad/work/base-remaster/br-c-functional-analysis/ASIS-CODE-MAP.md). #274 LEGACY-FEATURE-CATALOG는 보조 대조 자료. TO-BE 판단 없음.

**상태:** 아래는 L1/L2 색인이며 L3 표가 기능맵 정본이다. 대표 선언 위치를 확인하고 #274의 선행 조사와 #276 탐색 지도에 대조했다. 핵심 동작 일부는 본문 직접 확인; 모든 기능의 도달성·정량값·개별 실행을 검증한 것은 아니다. 기능 ID는 후속 TO-BE 매핑 시 유지한다. 경로는 squad/assets/ 기준(sw.js는 squad/).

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
| F03-04 | 나눗셈 게이트 | 병력 나눗셈 결과 올림(Math.ceil) | 해금/배치 조건 | `core.applyOp`:293, `core.UNLOCK`:183 |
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
| F04-15 | 늦게 보이는 길 | 가까워질 때 수치 공개; 속도에 따라 공개 거리 조정 | 학습/무한 개방 | `core.TERRAIN`:1031, `core.hideDistOf`:1033, `core.CHUNK`:1124 |
| F04-16 | 굴러오는 드럼통 | 이동하는 폭발 장애물 | 학습/무한 개방 | `core.TRAP3`:25, `core.propsUpdate`:4296 |
| F04-17 | 셔터 | 주기적으로 열리고 닫히는 통과 장애물 | 학습/무한 개방 | `core.TRAP3`:25, `core.propsUpdate`:4296 |
| F04-18 | 불 구역 | 진입·체류에 따른 병력 손실 | 학습/무한 개방 | `core.TRAP3`:25, `core.roadFire`:6332, `core.flamesUpdate`:6421 |
| F04-19 | 낙석 | 예고 후 위치 기반 피해 | 학습/무한 개방 | `core.TRAP3`:25, `core.rocksUpdate`:6347 |
| F04-20 | 지뢰 | 접근/폭발 피해, 지뢰 줄 회피 | 학습/무한 개방 | `core.TRAP3`:25, `core.minesUpdate`:6371 |
| F04-21 | 옆바람 | 분대에 횡방향 이동 영향 | 학습/무한 개방 | `core.TRAP3`:25, `core.windsUpdate`:6385 |
| F04-22 | 복합 함정 | 불·드럼·지뢰·무리·톱날 등 조합 | 후반 학습/무한 | `core.TRAP3`:25, `core.CHUNK`:1124 |
| F04-23 | 물리 상호작용 | 폭발·밀침·불·톱날·빙결 관련 상호작용 | 개편 물리 | `core.PHYS`:44, `core.physOf`:64, `core.blastWorld`:5219 |
| F04-24 | 독안개 | 변이에 따른 가장자리 위험 영역 피해 | 변이 활성 | `core.fogUpdate`:2734, `roster.MUTATIONS`:510 |
| F04-25 | 무리 앞 톱날 | 적 무리 앞에 배치되는 반쪽 톱날 | 개편 무한 | `core.PHYS`:44, `core.sawsUpdate`:4333 |
| F05-01 | 기본 적(졸개) | 일반 이동·체력·접촉 피해 | 기본 | `core.FOE_BASE`:704, `core.foesUpdate`:4366 |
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
| F05-27 | 질주 적 | 빠른 이동을 하는 적 | 해금 조건 | `core.UNLOCK`:183, `core.foesUpdate`:4366 |
| F05-28 | 거구 적 | 높은 체력의 적 | 해금 조건 | `core.BRUTE_X`:346, `core.foesUpdate`:4366 |
| F06-01 | 대장 스킬 | 대장별 충전·발동·효과 및 자동 사용 | 편성한 대장 | `core.heroUpdate`:5886, `core.castHero`:5898, `core.heroWantsAuto`:6142 |
| F06-02 | 대장별 키트 | 9인 대장의 고유 스킬·보조 효과 | 합류·편성, 일부 모드 | `roster.HEROES`:82, `core.kitCast`:5987 |
| F06-03 | 지원 솜씨 | 지원 동료별 전투 보정/효과 | 지원 편성 | `roster.PETS`:251, `core.petSnipe`:6097, `core.rallyMore`:6085 |
| F06-04 | 특수병 구출·성장 | 획득·중복 성장·병과 칸/호위 처리 | 해금 및 획득 | `core.addSpecial`:4004, `core.escort`:3996, `roster.UNITS`:12 |
| F06-05 | 의무병 | 병력 회복 및 관련 성장 효과 | 획득 | `roster.UNITS`:12, `core.specialsUpdate`:6499 |
| F06-06 | 저격수 | 정밀 사격·관통 및 보스 효과 | 획득 | `core.snipe`:6213, `core.snipeTarget`:6193 |
| F06-07 | 로켓병 | 표적 로켓·범위 피해 | 획득 | `core.rocketTarget`:6293, `core.specialsUpdate`:6499 |
| F06-08 | 화염병 | 범위 화염 공격 | 무한 해금 후 | `core.flameTarget`:6321, `core.specialsUpdate`:6499 |
| F07-01 | 소총 | 균일 사격, 진화 시 점사·관통 점사 | 기본/판 내 성장 | `roster.GUNS`:785, `roster.GUN_EVO`:791, `core.fire`:4687 |
| F07-02 | 관통탄 | 탄이 적을 관통하는 효과 | 별/장/판 내 성장 | `roster.AMMO`:355, `core.fxHit`:5048 |
| F07-03 | 전격 | 연쇄 전격 효과 | 무한 개방 | `core.shockChain`:4903, `roster.AMMO`:355 |
| F07-04 | 부식 | 중첩 부식·웅덩이 | 무한 개방 | `core.acidAdd`:4932, `core.acidPool`:4943 |
| F07-05 | 치료탄 | 적 처치 등에 따른 회복 효과 | 무한 개방 | `core.cureKill`:4953, `roster.AMMO`:355 |
| F07-06 | 탄종 슬롯·교체 | 보유 탄 효과 수 제한 및 교체 판단 | 무한 빌드 | `core.fxFull`:2408, `core.swapCombos`:2427, `core.fxCan`:2438 |
| F07-07 | 산탄총 | 근거리 확산 사격, 거리 감쇠·벽 특화, 진화 밀침/파편 | 별/판 내 해금 | `roster.GUNS`:785, `roster.GUNK`:797, `core.fire`:4687 |
| F07-08 | 저격총 | 강한 표적 우선 조준·장거리 사격, 진화 관통/폭사 | 별/판 내 해금 | `roster.GUNS`:785, `roster.GUNK`:797, `core.gunAims`:4674 |
| F07-09 | 작렬탄 | 적중 시 주변 폭발 피해 | 별/장/판 내 성장 | `roster.AMMO`:355, `core.fxHit`:5048 |
| F07-10 | 속사탄 | 화력/사거리 특성 변경 | 별/장/판 내 성장 | `roster.AMMO`:355, `core.fxHit`:5048 |
| F07-11 | 빙결탄 | 피격 적 이동 둔화 등 | 별/장/판 내 성장 | `roster.AMMO`:355, `core.fxHit`:5048 |
| F07-12 | 출격 총기·탄종 해금 | 별/장 조건에 따른 출격 선택, 무한 전용 탄 구분 | 진행/모드 조건 | `store.ammoOpenOf`:548, `roster.AMMO`:355, `roster.GUNS`:785 |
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

| ID | 기능 | 동작 | 적용 조건 | 코드 앵커 |
|---|---|---|---|---|
| F12-01 | 습격 경보 발생 | 캠페인 진행에 맞춰 습격 경보 및 회차별 대상 결정 | 진행 조건 | `guard.raidDue`:86, `guard.raidReached`:65, `guard.raidInfo`:69 |
| F12-02 | 습격 종류·꾀 | 보통·정예·대왕 등 적 조합 및 후속 회차 변형 | 습격 종류/회차 | `guard.RAID_KINDS`:40, `core.raidPlan`:3301, `core.raidTwist`:3371 |
| F12-03 | 직접 방어 전투 | 수비대 기반의 직접 전투 시작 | 경보 시 | `core.newRaid`:3504, `main.startRaid`:1461 |
| F12-04 | 고정 전선 | 분대 전진 대신 적 웨이브 접근 및 고정 전선 처리 | 직접 방어의 고정 전선 | `core.initRaidFront`:3589, `core.advanceRaidFront`:3617, `core.step`:4045 |
| F12-05 | 복구 의뢰 전투 | 복구용 별도 전투와 승리 시 복구 처리 | 복구 필요 시 | `core.buildRaid`:3430, `defense.repairRun`:362 |
| F12-06 | 경보 지나감 | 다음 경보 진행 시 미해결 습격을 처리 | 미해결 경보 | `defense.syncDefense`:291 |
| F13-01 | 전력·위협 계산 | 수비대·시설 등 전력과 위협의 비교 | 방어 준비 | `defense.powerOf`:113, `defense.threatOf`:119, `defense.guardPower`:126 |
| F13-02 | 자동 방어 | 조건 충족 시 비용과 확률에 따라 방어 및 정산 | 감시탑 등 해금 | `defense.autoOpen`:190, `defense.autoCalc`:168, `defense.autoDefend`:243 |
| F13-03 | 완전 위임 | 비용을 지불하여 자동 승리 및 낮은 보상 | 엔딩 이후 해금 | `defense.hireOpen`:192, `defense.hireCost`:194, `defense.hireDefend`:272 |
| F13-04 | 임시 방어 소모품 | 임시 경비·탄약·조명탄을 선택하고 비용 지급 | 방어 준비 | `defense.consCost`:155, `defense.payCons`:390, `defense.raidOpts`:368 |
| F14-01 | 수비대 결성·수용량 | 습격 개방 후 수비대 상태 생성 및 주민 기반 상한 | 수비대 개방 | `guard.guardOn`:108, `guard.guardCap`:110, `guard.syncRaid`:326 |
| F14-02 | 수비대 병력 모집 | 비용을 내고 수비대 인원 증가 | 모집 가능 | `guard.buyRecruit`:187, `guard.recruitCost`:156 |
| F14-03 | 공용 장비 강화 | 총기·방탄 장비 성장 | 수비대 | `guard.buyGear`:195, `guard.gearCost`:163 |
| F14-04 | 병과 해금·편성 | 저격·중화기·공병·의무·정찰조와 편성 제한 | 습격 진행 | `guard.CLASSES`:31, `guard.classOpen`:121, `guard.unitSlots`:111, `guard.formGuard`:317 |
| F14-05 | 병과 모집·승급 | 병과를 고용하고 등급을 올림 | 해금/재화/설계도 조건 | `guard.hireUnit`:204, `guard.promoteUnit`:216, `guard.promoteCost`:172 |
| F14-06 | 전술 장비 | 모래주머니·망원경·조명탄·예비 탄통·구급 상자·확성기 구매/장착 | 설계도/비용/병과 조건 | `defense.KITS`:56, `defense.kitCost`:420, `defense.equipKit`:432 |
| F14-07 | 수비대 부상·회복 | 패배로 일부 병력 및 병과가 일시 부상; 수비대 영구 감소와 구분, 후속 출격으로 회복 | 방어 패배/후속 출격 | `guard.loseRaid`:288, `guard.healSortie`:303 |
| F14-08 | 정찰 보고 | 습격 및 우두머리 정보 사전 제공 | 정찰조 보유 | `guard.hasScout`:122, `guard.raidScout`:125 |
| F14-09 | 수비대 훈련 | 비용을 내고 병과 훈련, 날짜별 이용 제한 | 수비대/날짜 조건 | `defense.trainUnit`:405, `defense.trainedToday`:400 |
| F15-01 | 시설 구매·강화 | 시설 1~3단계 구입 및 설계도 기반 강화 | 시설별 해금/비용 | `defense.buildFac`:330, `defense.facCost`:322, `defense.facUnlocked`:329 |
| F15-02 | 시설 배치·전용 슬롯 | 공용 칸 제한 및 기관총탑·박격포 전용 칸 | 마을 단계·시설 개방 | `defense.facSlots`:86, `facilities.getDefenseLayout`:9 |
| F15-03 | 바리케이드 | 접촉 피해 흡수 | 배치/시설 상태 | `facilities.absorbFacilityContact`:26 |
| F15-04 | 감시탑 | 표식·사격 및 자동 방어 개방 | 시설 보유 | `facilities.stepRaidFacilities`:37, `defense.autoOpen`:190 |
| F15-05 | 조명등 | 적 이동 감속 | 시설 보유 | `facilities.facilityMoveRate`:32, `facilities.stepRaidFacilities`:37 |
| F15-06 | 종탑 | 예비 병력·주민 깨움 관련 효과 | 시설 보유 | `facilities.stepRaidFacilities`:37, `defense.applyLoss`:210 |
| F15-07 | 탄약고 | 판 내 보급 및 소모품 비용 보정 | 시설 보유 | `facilities.facilitySupplyRate`:31, `defense.consCost`:155 |
| F15-08 | 의무실 | 회복 및 부상 완화 | 시설 보유 | `facilities.stepRaidFacilities`:37, `defense.hurtLess`:206 |
| F15-09 | 기관총탑 | 시설 자동 사격 | L30 등 시설 해금 | `facilities.FACILITY_UNLOCK`:4, `facilities.stepRaidFacilities`:37 |
| F15-10 | 박격포 | 시설 범위 공격 | L45 등 시설 해금 | `facilities.FACILITY_UNLOCK`:4, `facilities.stepRaidFacilities`:37 |
| F15-11 | 판 내 시설 파손·초기화 | 전투 중 시설 피해 및 손실 기록, 다음 판 상태 초기화 | 직접 방어 | `facilities.initRaidFacilities`:14, `facilities.damageFacilityOnBreach`:28, `facilities.recordFacilityLoss`:30 |
| F15-12 | 침식 흔적·잠든 주민·복구 | 패배 시 마을 상태 변화 및 비용/복구 전투로 회복 | 패배 후 | `defense.applyLoss`:210, `defense.needRepair`:348, `defense.repair`:351, `defense.repairRun`:362 |
| F15-13 | 시설 무료 지급 | 진행에 따라 감시탑 등 시설 지급 경로 | 진행 조건 | `defense.syncDefense`:291 |
| F16-01 | 기본 강화 3종 | 시작 병력·화력·보급 영구 성장 | 재화/상한 | `store.UPGRADES`:480, `store.addUpg`:120, `store.upgCost`:490 |
| F16-02 | 진행 기반 성장 상한 | 회차·별·엔딩에 따라 강화/대장 성장 한도 변화 | 진행 조건 | `store.capStage`:519, `store.upgMaxAt`:524, `store.heroMaxAt`:525 |
| F16-03 | 최종 강화 | 기본 상한 이후 최종 강화; 무한 전용 효과 포함 | 엔딩 이후 | `store.finOpenFor`:123, `store.addFin`:124, `roster.FIN`:193 |
| F16-04 | 대장 레벨 성장 | 코인 비용과 진행 한도에 따른 대장 강화 | 합류 후 | `store.addHeroLv`:129, `roster.heroCost`:222, `roster.heroCapC`:228 |
| F17-01 | 동료 진행 합류 | 레벨/별 조건으로 동료 해금 및 소급 합류 | 진행 조건 | `mates.joinByProgress`:176, `roster.HEROES`:82 |
| F17-02 | 동료 호출 | 부품으로 무작위 동료 신호를 획득 | 호출 해금 | `mates.callOnce`:56, `mates.callMany`:68 |
| F17-03 | 천장·선택 신호 | 누적 호출 및 선택 보상 경로 | 호출/진행 조건 | `mates.pityOf`:26, `mates.givePick`:81 |
| F17-04 | 동료 성·공명 | 신호 소모로 성급과 공명 성장 | 동료 보유/신호 | `mates.stepUp`:36, `mates.nextStep`:29 |
| F17-05 | 부품 꾸러미 | 코인을 부품으로 교환, 이용 횟수 제한 | 상점 조건 | `mates.buyPack`:92, `mates.packLeft`:91 |
| F17-06 | 대장·지원 편성 | 대장 및 지원 동료 선택, 파견 상태 제한 | 합류/덱 조건 | `mates.setLead`:107, `mates.toggleSup`:115, `mates.isAway`:105 |
| F17-07 | 지원 슬롯 해금 | 진행/구매에 따라 지원 편성 칸 증가 | 별도 해금/구매 | `store.slotFloor`:546, `main.finishNow`:3626, `mates.toggleSup`:115 |
| F17-08 | 편성·공명 전투 반영 | 편성/공명 값을 출격 전투 보정으로 변환 | 출격 시 | `mates.resForRun`:132, `mates.resPct`:138 |
| F18-01 | 별 평가 | 승패 및 생존 병력 기준 1~3별 계산 | 캠페인 결과 | `core.starsFor`:7443, `core.STARS`:7430 |
| F18-02 | 캠페인 코인 정산 | 승패·별·레벨 등 코인 산정 및 영구 재화 반영 | 정산 시 | `core.coinsFor`:7452, `main.finishNow`:3626 |
| F18-03 | 새 별 보상 | 최고 별 기록 증가분 보상 및 중복 정산 제외 | 최고 기록 갱신 | `main.finishNow`:3626 |
| F18-04 | 캠페인 부품 보상 | 회차별 대왕 최초 승리 등 부품 지급 | 해당 진행 조건 | `mates.campaignParts`:11, `main.finishNow`:3626 |
| F18-05 | 레벨 진행·최고 기록 | 다음 레벨, 별/생존 최고 기록, 실패 횟수 갱신 | 캠페인 정산 | `main.finishNow`:3626, `store.prog`:68 |
| F18-06 | 장·엔딩 해금 | 장 완료/엔딩 결과에 따른 기능·탄종 개방 | 캠페인 진행 | `store.chapterUnlocks`:535, `store.endedCycles`:75 |
| F19-01 | 무한 코인 정산 | 보스 및 보급/유물 등 보상 정산 | 무한 종료 | `core.endlessCoins`:3152, `main.settleEndless`:2042 |
| F19-02 | 무한 이정표 | 판 시간 기준 보상 배수 및 최초 달성 부품/유물 티켓 | 개편 무한 | `core.MILESTONE`:3142, `main.settleEndless`:2042 |
| F19-03 | 무한 최고 기록·해금 | 처치 보스·최고 병력·판 시간·누적 대왕 기록 | 무한 정산 | `main.settleEndless`:2042, `store.endlessUnlocks`:91 |
| F19-04 | 완벽·아슬아슬 평가 | 무한과 직접 방어의 특수 결과 평가; 방어에는 빠른 보스 처치 기록도 포함 | 해당 모드/조건 | `roster.BUILD`:533, `guard.raidRecord`:243 |
| F19-05 | 직접 방어 보상 | 코인·부품·설계도·주민 등 보상 및 상태 정산 | 직접 방어 승리 | `guard.raidReward`:232, `guard.winRaid`:253 |
| F19-06 | 설계도 획득·소비 기반 | 방어 보상 설계도와 시설/병과/전술 성장에 사용 | 직접 방어/성장 | `guard.BLUEPRINTS`:55, `guard.bpCount`:131, `defense.buildFac`:330 |
| F19-07 | 정산 기반 방어 비용 | 최근 정산 기록을 활용한 방어 기준 비용 계산 | 방어 경제 | `guard.recordSettle`:148, `guard.baseB`:141 |
| F20-01 | 마을 발전 단계 | 진행에 따른 천막·나무·돌·강철 단계 및 조건 | 캠페인 진행 | `town.TOWN_STAGES`:66, `town.townStageInfo`:74 |
| F20-02 | 구조 주민 | 캠페인 진척에 따른 주민 구조 집계 | 진행 | `town.rescueOf`:24, `town.rescueTarget`:18 |
| F20-03 | 이주민·인구 집계 | 구조·이주 등 주민 수 계산 | 마을 | `town.migrantsOf`:26, `town.townPop`:62 |
| F20-04 | 하루 진행·시간대 | 출격 기반 날짜 및 낮/노을/밤/새벽 표시 | 일반 출격 등 | `town.townDay`:77, `town.bumpDay`:78, `town.dayPhase`:90 |
| F20-05 | 여명의 지도 | 무한 지역 기록 기반 바퀴/이주민/보상 | 무한 진행 | `town.dawnLoops`:11, `town.dawnPop`:12, `deco.dawnMap`:185 |
| F21-01 | 마을 건물 진입 | 건물별 성장·출격·지원·방어 기능 접근 | 건물/해금 조건 | `town.BUILDINGS`:153, `main.openBuilding`:551 |
| F21-02 | 출격·귀환 생활 갱신 | 출격 결과를 의뢰·인연·파견·마을 상태에 연결 | 출격 시작/종료 | `village.onBegin`:24, `village.onFinish`:26, `village.onEndless`:37 |
| F21-03 | 비상 중 기능 제한 | 경보 시 일부 건설·생활 기능 이용 제한 | 미해결 경보 | `defense.facUnlocked`:329, `deco.shopOpen`:145, `quest.boardShut`:91 |
| F22-01 | 장식 획득 | 지역·동료·기록·상점 등의 장식 지급 | 진행/보상 | `deco.decoOwned`:98, `deco.syncDeco`:218 |
| F22-02 | 장식 배치·해제 | 장식 슬롯에 배치하거나 해제 | 마을 단계/보유 | `deco.place`:127, `deco.unplace`:139, `deco.slotsOf`:113 |
| F22-03 | 장식 상점 | 코인으로 장식 구매 | 상점 해금 | `deco.buy`:146, `deco.shopOpen`:145 |
| F22-04 | 생활 시설 변화 | 지역 장식 진척에 따른 생활 시설 변화 | 마을 진행 | `deco.LIFE`:66, `deco.lifeInfo`:164 |
| F22-05 | 만족도·보너스 | 장식에 따른 만족도 단계 및 코인/주민 등 효과 | 마을/정산 | `deco.joyScore`:167, `deco.coinPct`:177, `village.bonusCoins`:47 |
| F23-01 | 동료 파견 | 덱 밖 동료를 일정 출격 기간 파견 | 파견 해금/슬롯 | `send.dispatch`:54, `send.slotsOf`:22, `mates.isAway`:105 |
| F23-02 | 파견 보상·복귀 | 일수 진행으로 파견 완료 및 자원/장식 보상 | 파견 기간 완료 | `send.roll`:68, `send.daySend`:70 |
| F24-01 | 현장 의뢰 | 레벨별 목표 판정 및 보상 지급 | 2회차/의뢰 개방 | `quest.QUESTS`:12, `quest.judgeQuest`:106 |
| F24-02 | 현장 노트 | 완료 의뢰/노트 집계 및 연구 진척 자원 | 의뢰 완료 | `quest.notes`:90, `quest.notesInfo`:103 |
| F25-01 | 연구 해금·선택 | 노트 및 장 진척에 따른 연구 선택 | 연구 개방 | `lab.labOpen`:19, `lab.labPicks`:20, `lab.choose`:29 |
| F25-02 | 연구 효과 적용 | 선택 연구를 무한 출격 옵션에 반영 | 무한 | `lab.labOpt`:39, `village.js`의 labOpt 재내보내기 |

### 3. 서사·UX·시스템 (F26~F38)

| ID | 기능 | 동작 | 적용 조건 | 코드 앵커 |
|---|---|---|---|---|
| F26-01 | 장면 발생 조건 | 진행·출격 카드·결과·엔딩 조건에 따른 장면 큐 | 서사 진행 | `chronicle.dueScenes`:24, `story.SCENES`:126 |
| F26-02 | 첫 출격·회상 | 초기 출격 장면과 승리 후 회상 장면 | 첫 출격/진행 | `chronicle.firstSortie`:42, `chronicle.beginFirstSortie`:48, `chronicle.recallDue`:53 |
| F26-03 | 열람 기록·재생 | 장면 열람 기록 및 지난 이야기 다시보기 | 장면 진행/열람 후 | `chronicle.isSeen`:15, `chronicle.markSeen`:16, `storyview.createStoryView`:13 |
| F26-04 | 녹음·잡음 | 회차별 녹음 조각 및 일부 잡음 표현 | 진행 조건 | `story.TAPES`:56, `chronicle.tapeNoisy`:74 |
| F26-05 | 엔딩 장면 | 회차 완료 후 엔딩 표시 및 다음 진행 | 회차 완료 | `story.SCENES`:126, `main.openEnding`:964 |
| F26-06 | 주민 명부·기억할 이름 | 첫 승리 대장 기록 및 명부/이름 조회 | 장/레벨 진행 | `chronicle.recordRoll`:159, `chronicle.rollList`:222, `chronicle.gravesOf`:121 |
| F27-01 | 인연 포인트·단계 | 출격·대화 등으로 인연 증가 및 단계 보상 | 동료 보유 | `bond.addBond`:47, `bond.bondLv`:42, `bond.syncBond`:62 |
| F27-02 | 동반 출격 인연 | 대장/지원 동료에게 출격 인연 반영 | 출격 후 | `bond.sortieBond`:78, `bond.raidBond`:168 |
| F27-03 | 광장 방문 대화 | 방문 동료 선택 및 대화 보상 | 광장 개방 | `bond.plazaInfo`:98, `bond.tapPlaza`:169 |
| F27-04 | 모닥불 질문·답변 | 동료 질문과 선택 답변, 인연 증가 | 개방/일수 조건 | `bond.campInfo`:138, `bond.answerCamp`:148 |
| F27-05 | 동료 쌍대사 | 편성/인연 조건에 따른 동료 쌍 대사 | 인연 조건 | `bond.pairLine`:161, `story.PAIR_LINES`:682 |
| F27-06 | 승리 대사·외침 | 인연 단계에 따른 전투 대사 개방 | 인연 단계 | `bond.winLine`:166, `bond.shoutOf`:167 |
| F28-01 | 합류 영수증 | 동료 획득 순간과 출처를 기록하고 확인 대기 | 동료 획득 | `brstate.recordAcquisition`:31, `br.acquisitionCards`:27 |
| F28-02 | 획득 확인·정산 확인 | 획득 및 정산 상태를 분리해 확인 처리 | 대기 영수증 | `brstate.acknowledgeAcquisition`:47, `br.confirmSettlement`:34 |
| F28-03 | 소식 큐 | 마을 소식 추가·조회·확인 처리 | 생활/성장 결과 | `brstate.appendNews`:86, `brstate.newsHead`:99, `br.acknowledgeNews`:120 |
| F28-04 | 해금 안내·행동 연결 | 소식에서 해당 시설/동료 등의 행동 안내 | 알림 조건 | `br.newsAction`:81, `br.alarmAction`:114 |
| F29-01 | 타이틀·마을 허브 | 마을에서 주요 기능과 진행 정보에 접근 | 앱 시작/귀환 | `main.renderTitle`:448, `main.openCamp`:511 |
| F29-02 | 레벨 목록·카드 | 회차/레벨 선택 및 출격 정보 표시 | 캠페인 | `main.openLevels`:547, `main.renderLevels`:1024, `main.fillCard`:1355 |
| F29-03 | 출격 준비 화면 | 대장·지원·탄종/보급 등의 선택 표시 | 출격 전 | `main.openLoad`:1693, `main.renderLoad`:1711 |
| F29-04 | 성장·편성 화면 | 강화 및 영웅/지원 선택 화면 | 마을/출격 전 | `main.openHero`:548, `main.openUpg`:549, `main.renderUpg`:1061 |
| F29-05 | 무한 카드·정비 화면 | 선택 카드 및 정비 보고를 표시하고 선택 | 무한 보스 후 | `main.renderPick`:2366, `main.renderRest`:2472 |
| F29-06 | 전투 결과·진척 정보 | 별·결과·피해/손실 통계 및 아쉬운 패배 정보 | 전투 종료 | `main.renderResultStats`:1627, `main.renderNear`:3797 |
| F29-07 | 마을 시설 화면 연결 | 시설별 화면 및 메뉴 연결 | 마을 | `main.openBuilding`:551, `townview.createTownView`:107 |
| F29-08 | 내비게이션·뒤로가기 | 화면 전환 및 브라우저 뒤로가기 처리 | 앱 사용 | `main.show`:323, `main.armHistory`:270 |
| F30-01 | 터치·키보드 입력 | 누르기/끌기 및 키보드 조작 입력 처리 | 전투/조작 모드 | `main.currentInput`:180 |
| F30-02 | 스킬 버튼·자동 발동 | 게이지·사용 가능 상태와 자동 발동 연계 | 전투/설정 | `main.updateHeroUi`:3853, `core.heroWantsAuto`:6142 |
| F30-03 | 일시정지·재시작 | 전투 중단 및 재시작 관련 화면 | 전투 중 | `main.pause`:2714, `main.renderPauseRestart`:2735, `main.renderPausePanes`:2797 |
| F30-04 | 이어하기·포기 UX | 저장된 판의 재개 또는 포기 | 저장 판 존재 | `main.resumeRun`:3048, `main.abandonRun`:1331 |
| F31-01 | 게이트 시각화 | 수치·연산·선택/역전 및 미리보기 표현 | 전투 | `render.drawRow`:2025, `render.setPreview`:892 |
| F31-02 | 적·장애물·보스 표현 | 스프라이트·피해/위협 표현 | 전투 | `render.drawFoe`:2884, `render.drawBoss`:3101, `render.drawWall`:2443 |
| F31-03 | 분대·병과 표현 | 병력 수에 따른 대형·특수병·대장/지원 표현 | 전투 | `render.formationPlan`:615, `render.drawMember`:3405, `render.drawSpecial`:3468, `render.drawHero`:3533 |
| F31-04 | 병력·코인·진행 HUD | 병력 수·코인·레벨/진행 표시 | 전투 | `render.drawCount`:3576, `main.updateHud`:4104, `main.showHudCoins`:4100 |
| F31-05 | 보스·특수병 HUD | 보스 예고/패턴 및 병과 칩 | 전투 | `main.setBossPats`:1518, `main.updateEta`:4118, `main.updateSpChips`:3867 |
| F31-06 | 공격·경고 연출 | 탄·독침·로켓·바닥 위험 범위·폭발/파편 | 전투 | `render.drawBullets`:3647, `render.drawSpits`:3799, `render.drawDecals`:4011, `render.drawFx`:4325 |
| F31-07 | 컷인·보스 등장 표현 | 대장 스킬/보스 등장 타이틀 및 컷인 | 해당 이벤트 | `render.renderBossTitle`:4579, `render.drawBossCut`:4643 |
| F31-08 | 초기 안내·팁 | 초기 조작 안내 및 상황별 팁 | 안내 조건 | `main.showGuide`:3125, `main.watchTips`:3165, `main.gateTip`:3162 |
| F31-09 | 자동 시연 | 타이틀 배경의 자동 플레이 | 타이틀/시연 조건 | `main.startAttract`:494, `main.frame`:4042 |
| F31-10 | 픽셀 렌더링·성능 | 해상도 버퍼·분대 묶음·원근 및 품질 설정 | 전투 화면 | `render.pickBuffer`:128, `render.lensOpt`:150, `render.createRenderer`:638, `render.setQuality`:890 |
| F32-01 | 마을 탐색 | 건물 탭·마을 장면·동료 방문과 시설 표시 | 마을 | `townview.createTownView`:107, `main.openBuilding`:551 |
| F32-02 | 대화 재생 화면 | 화자·대사·타이핑·진행/건너뛰기·초상/CG 대체 | 장면 재생 | `storyview.startScene`:113, `storyview.setText`:47, `storyview.nextScene`:139 |
| F32-03 | 장 보상 띠·회상 표시 | 서사 장면에 보상 및 다시보기 표현 | 서사 진행 | `storyview.createStoryView`:13, `chronicle.linesOf`:59 |
| F33-01 | 효과음·진동 | 전투/메뉴 이벤트에 대응하는 소리·진동 | 설정 허용 | `audio.sfx`:123, `main.handleEvents`:3192, `main.vibe`:297 |
| F33-02 | 배경 음악 | 지역/보스/상황에 맞춘 곡 및 음악 변화 | 설정 허용 | `music.createMusic`:225, `music.tuneOf`:214, `main.updateMusic`:4000 |
| F33-03 | 설정 | 효과음·음악·진동·자동 스킬·미리보기 등 설정 반영 | 앱 설정 | `main.applySettings`:1154, `main.renderSet`:1164 |
| F33-04 | 자동 저사양·화면 유지 | 프레임 저하 시 품질 전환, Wake Lock | 환경/지원 조건 | `main.frame`:4042, `main.requestWake`:4171, `main.releaseWake`:4179 |
| F34-01 | 저장 기본값·정규화 | 기본 저장 스키마 및 과거/손상 필드 보정 | 로딩 | `store.defaults`:12, `store.normalize`:167 |
| F34-02 | 영구 저장 읽기·쓰기 | 진행 및 설정 저장/복구 | 앱 사용 | `store.load`:423, `store.save`:438 |
| F34-03 | 저장 오류 처리 | 손상/저장 실패 및 메모리 모드 | 저장 장애 | `store.storageMode`:139, `store.probe`:142, `store.load`:423, `store.save`:438 |
| F34-04 | 진행 초기화 | 기존 진행 데이터 삭제/초기 상태 진입 | 사용자 요청 | `store.wipe`:454 |
| F35-01 | 판 스냅숏·복원 | 전투 중 상태 직렬화와 복구 | 저장/재개 | `core.snapshot`:3628, `core.restore`:3633 |
| F35-02 | 전투 저장·삭제 | 판 진행을 저장하고 완료/포기 시 정리 | 전투 | `save.saveRun`:11, `save.loadRun`:17, `save.clearRun`:29 |
| F35-03 | 백업 코드 내보내기·가져오기 | 저장 데이터의 코드 인코딩/디코딩 및 가져오기 | 사용자 요청 | `save.encodeBackup`:59, `save.decodeBackup`:72, `main.applyImport`:1240 |
| F35-04 | 백업 되돌리기 | 가져오기 전 저장 백업 보존 및 복원 지원 | 백업 존재 | `store.keepBackup`:463, `store.readBackup`:468, `store.dropBackup`:477 |
| F36-01 | 일반·무한 중복 정산 방지 | 판 ID 비교로 재지급 방지 및 정산 후 이어하기 정리 | 정산 시 | `main.finishNow`:3626, `main.settleEndless`:2042, `main.clearSettledRun`:3622 |
| F36-02 | 직접 방어 중복 정산 방지 | 고정 전선 정산 전 별도 claim 확인 | 고정 전선 정산 | `main.finishNow`:3626 |
| F36-03 | 동일 출처 정산 락 | 여러 탭의 정산 충돌을 줄이는 직렬화 경로 | 브라우저 지원 시 | `main.finish`:3599, `main.settleSideRaid`:635 |
| F37-01 | 전투 기록 | 판 단위 결과/피해/손실 기록과 요약 | 전투 결과 | `main.logRun`:3591, `main.renderLog`:1645 |
| F37-02 | 부품 경제 기록 | 획득·사용 이벤트 및 요약 | 재화 변동 | `playlog.partsEvent`:131, `playlog.summarizeParts`:164 |
| F37-03 | 출격 도움 정보 | 상한·보스 도달·실패 원인/근접 성공 안내 | 출격/결과 | `insight.upgLimit`:34, `insight.bossEtaOf`:61, `insight.nearMiss`:136 |
| F38-01 | 결정론 난수 | 시드 기반 배치·난수 및 상태 해시 | 시뮬레이션 | `core.hash`:246, `core.rand`:255, `core.stateHash`:7527 |
| F38-02 | 자동 플레이 봇 | 게임 상태에 따른 자동 이동/스킬 판단 | 시연/검증 | `core.botTarget`:6664, `core.botInput`:6883 |
| F38-03 | 난도 보정 | 기대 강화/봇 성능에 따른 레벨·회차·보스 보정 | 생성/측정 | `core.expectAt`:450, `core.calibrateLevel`:7010, `core.calibrate`:7324, `core.prepareCycle`:6981 |
| F38-04 | 생성 보정 표 소비 | 레벨·회차·방어 보정 표 사용 | 해당 생성 모드 | `core.useCal`:434, `core.useCyc`:438, `core.useRaid`:3282 |
| F38-05 | PWA·오프라인 기반 | 서비스워커 캐시 및 버전 관리 | 지원 브라우저 | `sw.VERSION`:2 |
| F38-06 | 패치 정보 | 버전 및 변경사항 표시 | 앱 | `patch.PATCH`:2 |

## 4. 범위·검수·남은 확인

- L1 8개 영역(전투, 게임 모드, 방어, 성장·경제, 마을, 서사, UX, 시스템)과 검증 기반 1개 분류를 포함한 총 9개 분류, L2 38개 기능군, L3 **247개**. ID 중복 0, 모든 기능군 L3 존재, 표의 대표 앵커 위치 미확인 표기 0. 이는 기능 커버리지 100%라는 뜻은 아니다.
- 기능 구체화는 독립적으로 유지/변경 판단할 수 있는 동작을 기준으로 했다. 캐릭터별 대사/스킨, 유물·강화·변이·시너지의 개별 데이터 조합은 원본 테이블에 두었다. 단, 총기·탄종·시설처럼 효과가 다른 핵심 항목은 개별 분리했다. 새 TO-BE 설계에서 중요해지는 데이터별 효과는 해당 코드/카탈로그에서 추가 추출한다.
- 표본 본문 확인: applyOp의 나눗셈은 올림, cellShot/raiseCell의 게이트 상승·역전, GUNS/AMMO의 총/탄종 구분, facilities의 고정 배치·HP·파손·자동 공격 및 지원, guard.winRaid와 raidRecord, defense.syncDefense의 미해결 습격 정리, village.onBegin/onFinish/onEndless/onRaid 연계, main의 모드별 정산 및 고정 틱 실행(이전 #276 확인). 모드/수치/예외 전수 검토는 하지 않았다.
- #274 §9의 불일치/미확인: 시설 수치의 trial 주석은 코드에 남음(시설의 존재와 수치 승인 상태 별개), scarMore의 실효성·황금 꾸미기 전환·잔존 판매 상수 등은 구현 확정 기능으로 추가하지 않았다. 신규 제품 설계 문서/미머지 PR/현재 서사와 기존 코드 사실을 혼합하지 않았다.
- #276의 실제 AST/토큰 및 표준 회귀 CI PASS는 소스 동일성 근거다. 이 기능맵 자체에 대한 기능별 브라우저/런타임 테스트, 독립 검토, 전수 도달성 확인은 수행하지 않았다. 본 변경은 문서 전용이므로 추가 제품 회귀시험은 실행하지 않는다. 중요한 불일치가 발견되는 경우 해당 기능만 재확인한다.
- 현재 결과는 실용 기능맵 1차 작성 완료(TO-BE 비교 입력 가능). 채택/폐기/변경 결정은 하지 않았다.
