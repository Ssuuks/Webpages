# 구현 계획 — 이야기 · 마을 · 동료 · 밤 행렬

`STORY.md`(시스템 · 수치 · 저장)와 `lore/`(글 · 이름 · 대사)를 코드로 옮기는 순서다. 무엇을 만드는지는 그 문서들이 정본이고, 이 문서는 **어떤 차례로 · 어느 파일을 · 어떻게 시험하고 · 언제 끝났다고 보는지**를 정한다.

- 단계 하나 = PR 하나. 단계마다 끝난 상태로 내보내고, 사용자가 직접 해 본 뒤 다음 단계로 간다.
- 단계가 다 들어가지 않아도 게임은 늘 완성된 상태다. 2회차 엔딩 화면은 그때 들어간 것만 '열렸어요'라고 말한다.
- 줄 번호는 이 문서를 쓴 때의 것이다. 코드가 바뀌면 함수 이름으로 찾는다.

## 1. 지키는 것

| 약속 | 어떻게 지키나 |
|---|---|
| 판 규칙 | `core.js`의 `SIM = 11` · `VERSION = 'squad-v1'`은 그대로. 새 규칙은 새 id · 새 `mode` · 선택 필드로만 넣는다. 필드가 없으면 지금 `stateHash` 그대로 |
| 해시 시험 | `tests/endgame.mjs`의 1회차 L1~60 `stateHash` 고정값 시험이 늘 통과한다. 새 선택 필드마다 '필드가 없으면 해시가 같다' 시험을 더한다 |
| 저장 | 키 `squad.v1`, 필드 추가만. `store.js` `defaults()` · `normalize()`가 새 필드를 채운다. 옛 `heroes` · `pets`는 지우지 않는다. 백업 코드(`SQD1.`)는 통째로 실으니 따로 손대지 않는다 |
| 가진 것 | 별 · 산 강화 · 레벨 · 성 · 공명 · 주민 · 수비대는 줄지 않는다. 옮기기 시험으로 확인한다 |
| 글 | 한국어는 DOM에서만. 판 안(캔버스)에는 글이 없다. 대사는 `assets/story.js` 한 곳에 |
| 빌드 없음 | ES 모듈 그대로, GitHub Pages에서 돈다. `main.js`(4천 줄 남짓)에 몰지 않고 새 모듈로 나눈다 |
| 버전 | 단계마다 `assets/patch.js`의 `PATCH.ver`와 `sw.js`의 `VERSION`을 함께 올린다(`tests/run.mjs`가 본다). 패치 노트는 이번 판에 바뀐 것만 |

## 2. 지금 코드 지도

| 무엇 | 어디 |
|---|---|
| 판 규칙 · 해시 | `assets/core.js` — `VERSION` · `SIM` 92~93, `newEndless` 2206(끝에 `resOf` 2256 → `s.res`), `heroStar` 3127 · `newGame` 3129(성 특성 → `s.hero.star`), **밤 행렬 `RAID` 3205(단계 6: `bossPow` · `bossKill2` · `learnFoes` · `muts` · `mutN` · `fix` · `fac`) · `RAID_SP` 3242 · `raidL` · `raidLook` · `raidRow` 3253(표 `assets/raidtable.js` · 없으면 초안 식 — 줄의 `boss`는 45초를 넘던 칸만) · `raidMix` · `raidPlan` · `RAID_CHUNK` 3288 · `raidTwist` 3339(2회차부터 배운 적 · 변이) · `raidLearn` 3350 · `raidMutate` 3363 · `buildRaid` 3398(`RCAP`을 그 판의 몸으로 걸었다 푼다 → `buildRaid0`, `opt.fix` = 복구 의뢰 판) · `newRaid` 3472(`s.mode = 'raid'` · `s.raid`, 단계 6 선택 옵션 `fix` · `fire` · `wall` · `lamp` · `medic` · `guardN` · `flare` · `armorUp` · `spUp`)**, `lose` 3669(방어전의 공병조 바리케이드 · 방탄 — `s.raid`일 때만), `step` 3907, `parFor` 7236(키에 대장의 성), `stateHash` 7358(공명 · `star` · **`raid` · `raid.fix` 7435**는 필드가 있을 때만) |
| 지원(옛 펫)이 판에 드는 곳 | `core.js` 3171~3175(`opt.pets` → `s.pet` · `s.pets`, `petAvg`), 공명 도우미 `resN` · `petPr` · `petOver` 3727~3729(원정 · `s.res`일 때만), `petPr` 쓰는 곳 3629 · 3744 · 4489~4495 · 5121, 캠페인은 그대로 `petP`, 지원 해시 7290~7293 |
| 대장(옛 영웅)이 판에 드는 곳 | `core.js` `s.hero`(`newGame` — `opt.hero`), `heroVal`, 원정 공명이 곱해지는 `heroV`(`RES_HV`에 여섯의 수치 뜻), `heroDmg` 5641, **고개 길 여섯의 키트 `KIT_IDS` 5713 ~ `kitWants` 5808**(`kitLoss` · `songKeep` · `heroRange` · `counterHit` · `kitCast` · `shellsCall` · `pullGate` · `saleCrate` — 그 id일 때만 돈다, 부르는 곳은 `lose` · `gain` · `fire` · `hitFoe` · `foesUpdate` · `castHero` · `heroWants`), 핵심 셋의 지원 솜씨 `rallyMore` 5845 · `petSnipe` 5857 · 응급 키트(`lose` 안), `heroWants` 5872 |
| 대장 그림 | `assets/pix/heroines.js`(아홉: 뒷모습 16×20 · 15장 — 어른 비율 머리 7 + 목 1 + 몸 10, 얼굴 30×30 · 2장 — 여섯은 보리 · 나비 얼굴 바탕에 덧그림, `HEROINE_SHEETS`), `assets/pix/art.js` `HERO_ART`(시트 이름 · 색), `render.js` `SKILL_LINE`(스킬 가장자리 선) · 키트 사건 그림(`counter` · `shells` · `paper` · `sale` · `rope` · `song`) |
| 데이터 | `assets/roster.js` — `HEROES` 82(아홉 — 여섯은 `num` · `passive` · `skill`만, 짝 특수병 없음) · `STAR_TRAIT` 175 · `HERO_IDS` 177(옛 셋 — 합류 알림 · 옛 저장), `PETS` 251(옛 여섯 + 핵심 셋 `rally` · `kit` · `snipe`) · `PET_IDS` 300(옛 여섯 — 알 · `pets.own`), `LEAD_IDS` · `SUP_IDS` 959(동료 아홉 — 덱 · 화면은 이것), `CAPS` 187, `HERO_COST` · `heroCost` · `heroCap` 220~223, `heroCapC` 228, `petP` 302, `EGG` 312 · `SHARD_COIN` 314(옛 저장 · 옛 탭에서만), `PET_SLOTS` 941, **동료** `MATES` 946(아홉 모두 `lead` · `sup`) · `MATE_IDS` 957 · `matesEarned` · `STAR_MAX` · `STAR_SIG` · `starPetLv` 965~967 · `resCost` 969 · `RES` 970 · `CALL` 973 |
| 저장 | `assets/store.js` — `defaults` 11(`heroes` · `pets` · `town` · `mates` · `deck` · `parts` · `call` · `story` · `roll` · **`guard` · `raid` 52~53 · `fort` 54**), `endlessUnlocks` 84(2회차 장 끝 `chapterUnlocks`와 '먼저 닿는 쪽'), `heroLvOf` 121(`mates`와 옛 `heroes.lv` 중 큰 값), `fixRoll` 150, `normalize` 160(`cyc[c].roll` · `pets.slots` 바닥 · 맨 끝에 `story`(옛 저장은 지난 장면을 본 것으로) · `roll` · **`guard` · `raid` · `fort`(`fixGuard` 258 · `fixRaid` 280 · `fixFort` 302 — 모양만, 결성 · 지나감은 `guard.syncRaid`, 정리 · 감시탑은 `defense.syncDefense`)**, 그 앞 `migrateMates` 316 — 옛 `heroes` · `pets`를 동료로 옮기고 덱을 옛 필드에 비춘다), `load` 352, `save` 367, `capStage` 430(1 · 2 · 3 올 별3 · 4 = 2회차 엔딩 — `finalOpen = end2Done`) · `heroMaxAt` 436, `chapterEnds` 441 · `chapterUnlocks` 446 · `slotFloor` 457 · `ammoOpenOf` 459 · `ammoChapter` · `sceneReached` 466(**`when.guard` — 수비대가 생겼다**) |
| 화면 | `index.html` `section#scr*`(778~1090: `scrTown`(허브, **비상 띠 `#raidBand`**) · `scrLevels` · `scrHero`(동료 숙소, `#heroDeck`) · `scrUpg` · `scrPet`(무전탑, `#pParts`) · `scrResult` · `scrEnding` · **`scrRaid` 1040(방어 시트 — 꾀 `#rdTwist` · 소모품 `#rdCons` · 셈 `#rdCalc` · 버튼 `#rdAuto` · `#rdHire`) · `scrGuard`(수비대 막사) · `scrFort` 1070(방어 시설) · `scrRaidRes` 1079(방어전 · 자동 · 위임 · 복구 의뢰 결과)** …), `main.js`(4,076줄) `show()` 339 · `goTitle` 356 · `renderTitle` 395(→ `raidView.renderBand` · `townView.render`) · `openBuilding` 451(**`guard` → 막사 · `fort` → `fortView.open`**) · `heroForRun` 465(덱 대장) · `matesView` 516 · `story` 522(`createStoryView`) · **`raidView` 527(`createRaidView` — `fix` 훅) · `fortView` 534(`createFortView`)** · `nextJoinNotice` 549(처음 · 결과 뒤 장면이 먼저) · `petsForRun` 633(덱 지원) · `renderUpg` 813 · `tryStart` 1054(레벨 카드 앞 장면) · `fillCard` 1107(카드 한 줄) · **`startRaid` 1203(방어전 · 복구 의뢰 — 카드 없이, 별 · 이어 하기 없음)** · `begin` 2389(`bumpDay` · **`healSortie` — 방어전은 빼고**) · `saveRunNow` 2753(방어전은 저장 안 함) · `finish` 3307(**방어전이면 `raidView.finish`로 — 복구 의뢰 판은 그 안에서 `fortView.finish`**, 구조 줄 · `recordSettle`(B) · **`syncDefense`** · `joinByProgress` · `recordRoll` · 지원 칸 바닥) · `restartRun` 3908(복구 의뢰는 `fortView.runFix`) · 결과 나가기 `resPrimary` 등은 `afterStory`로 못 본 장면을 먼저. 새 화면 `scrPast` · `scrRoll` · `scrStory`(대화 상자, `index.html`) |
| 정산 · 보상 | `main.js` 캠페인 `settleIfOver` 229, 원정 `prepareEndless` 1720(`resForRun` → `opt.res`) · `settleEndless` 1761(보스마다 부품 · `grantBoss`, 결과 '신호' 줄), 첫 엔딩 `openEnding` 716(→ 장면 뒤 `openEndingScreen`, 부품), 지원 열림 `petOpen` · `endlessOpen` 621, 탄종 열림은 `ammoOpenOf`(`ammoOpen` 대신), **방어전 보상 `guard.winRaid`(코인 2B · 부품 · 설계도 · 병과 · 깨운 주민 `raid.woke` → `townPopInfo`) · 진 방어 `loseRaid`(부상 — 줄지 않는다) · 자동 · 위임 보상 `defense.sideReward`(70% · 50%)** |
| 마을 | `assets/town.js`(DOM 없는 셈: `rescueOf` · `townPop` · `townStage` · `nextStage` · `townDots` · `BUILDINGS`(아홉 — **`guard` 수비대 막사 · `fort` 방어 시설**) · `upgState` · `heroLimitOf` · `bumpDay` · `dayPhase`), `assets/townview.js`(이름표 글 · 점 · `createTownView` · `rescueLine`), `assets/townworld.js`(장면: `SPOTS`(**`guard` 성문 옆 · 문 마디 `g1`, `fort` 왼쪽 아래 · 문 마디 `f1`**) · `LOOKS` · **`marks`(덩굴 · 판자 · Zzz)** · `DECOR` · `CENTER` · `FOLK` · `bakeGround` · `createTownWorld` — 주민 걷기 · 때 · 불빛), `assets/townart.js` + `assets/town/atlas.webp`(`tools/townart.py`가 `art-src/town/*.webp`에서 오려 만든다 — 손으로 고치지 않는다), `assets/pix/town.js`(그림을 못 불러올 때의 건물 도트 `buildingRaster`) |
| 동료 · 덱 · 호출 | `assets/mates.js`(DOM 없는 셈: `mateOf` · `canLead` · `canSup` · `leadStar`(성 특성 — 3성 이상만) · `supLv` · `stepUp`(성 · 공명) · `addSig` · `callOnce` · `callMany` · `givePick` · `buyPack` · `setLead` · `toggleSup` · `resForRun` · `bossSig` · `grantBoss` · `sigLine` · `joinByProgress`), `assets/matesview.js`(`createMatesView` — 숙소 `renderHouse` · 무전탑 `renderRadio`), `assets/story.js`(대사 436줄: `MATE_LINES`(호출 한 줄 · 5성 한 줄) · `RES_OPEN` · **`WHO` · `TAPES` · `SCENES` 37 · `CARD_LINES` · `UNLOCK_ITEMS` · `BAND_ITEMS` · `GRAVES` · `LAST_LINE` · `ROLL`**) |
| 이야기 | `assets/chronicle.js`(DOM 없는 셈: `dueScenes` · `markSeen` · `linesOf` · `tapeNoisy` · `pastList` · `bandOf` · `cardLine` · `gravesListed` · `lastLine` · **`recordRoll` · `rollOf` · `rollList`**), `assets/storyview.js`(`createStoryView` — 대화 상자 · 보상 띠 · 지난 이야기 · 주민 명부), 2회차 장 끝 해금 데이터 `roster.js` `CHAPTER_UNLOCKS` 978 |
| 밤 행렬 · 수비대 | `assets/guard.js`(DOM 없는 셈: `GUARD`(수치) · `CLASSES` · `RAID_KINDS` · `BLUEPRINTS` · `raidCycle` · `raidInfo` · `raidDue` · `guardCap` · `unitSlots` · `guardReady` · `baseB` · `recordSettle` · 막사 `buyRecruit` · `buyGear` · `hireUnit` · `promoteUnit` · 결과 `raidReward` · `raidRecord` · `winRaid` · `loseRaid` · `healSortie` · `formGuard` · `syncRaid`(결성 · 지나감 — 불러온 뒤 · 판 끝, 멱등) · `baseGuards`(표의 바탕)), `assets/raidview.js`(`createRaidView` — 비상 띠 · 북소리 · 방어 시트 · 막사 · 결과), `assets/raidtable.js`(`tools/raidtable.mjs`가 만든다 — 손으로 고치지 않는다), 대사 `story.js` `RAID_LINES` · 장면 `raid_form`, 소리 `audio.js` `sfx.drum`, 그림 `render.js` `rwall` |
| 세 가지 방어 · 시설 · 복구(단계 6) | `assets/defense.js`(DOM 없는 셈: `DEF`(수치) · `FACS` · `KITS` · 확률 `raidOdds` · `raidKinds` · `powerOf` · `threatOf`(T = 기본 수비대의 P) · `guardPower` · `facShare` · 소모품 `consFix` · `consCost` · 셈 한 줄 `autoCalc` · `autoDefend` · `hireDefend` · `sideReward` · 지면 `applyLoss` · 정리 `passRoll` · `syncDefense`(결성 · 지나감 · 감시탑 선물 · 정리 — 불러온 뒤 · 판 끝, 멱등) · `takeNews` · 시설 `facCost` · `buildFac` · 복구 `repair` · `repairRun` · 방어전 옵션 `raidOpts` · `payCons` · `bellBack` · 막사 `trainUnit` · `craftKit` · `equipKit` · 시트 `raidTwistInfo`), `assets/fortview.js`(`createFortView` — 방어 시설 건물 · 복구 의뢰 판 · 그 결과), `assets/raidview.js`(방어 시트의 버튼 셋 · 소모품 · 셈 줄, 막사의 훈련 · 전술 장비, 정리 소식), 대사 `RAID_LINES` `auto` · `hire` · `hired` · `scar` · `fixed` · `fort` · `tower` · `WHO.helmet`(안전모) |
| 시험 | `node --test squad/tests/*.mjs`(Node 22는 폴더를 모듈로 읽어 실패 — 파일 글로브, 다 도는 데 10분 남짓) — **`guard.mjs`(방어전 해시 · 옛 판 지문 · 결성 · 지나감 · 줄지 않는 수비대 · 저장 · 1회차 행렬 12번)**, **`defense.mjs`(확률 다섯 점 · 셈 글 · 지면 생기는 것 · 복구 · 판 옵션 해시 · 정리 · 시설 · 훈련 · 장비 · 2회차 꾀 · 표 보고)**, `kits.mjs`(아홉 대장 · 지원 · 성 특성 해시 · 옛 판 지문 · 덱 예), `mates.mjs`(동료 · 옮기기 · 덱 · 호출 · 원정 신호 · 공명 해시), `story.mjs`(장면 · 옛 저장 · 해금 시간표 · 명부 · 기억할 이름), `town.mjs`(마을 · 구조 · 저장), `run.mjs`(규칙 · 저장 · 봇), `endgame.mjs`(해시 고정값 · 원정), `learn.mjs`(2회차 배움), `bosses.mjs` · `heroines.mjs` · `art.mjs` · `skins.mjs` · `sound.mjs` |
| 측정 | `tools/bench.mjs`(레벨 승률) · **`raidtable.mjs`(방어전 표 — 기본 수비대로 sloppy0.1 승률 0.78, `--only c:k`, 45초를 넘으면 우두머리 체력 배수 `boss`를 줄여 다시) · `coinflow.mjs`(1회차 코인 흐름 — 직접 · 자동 길에서 강화 단계 합이 `EXPECT`보다 늦는지)** · `herobench.mjs`(대장 세기 — 뭉치와 짝 비교, `--star 3|5`) · `petbench.mjs`(펫 세기, `--pets mungchi,bori,nabi`) · `endless.mjs`(원정 도달 구간, `--pets id:lv,…` · `--res n`) · `caltable.mjs` · `cyctable.mjs`(보정 표) · `benchlib.mjs`(워커 · 봇) |

## 3. 단계

| 단계 | 내용 | 판 규칙 | 보정 · 측정 | 모델 · effort |
|---|---|---|---|---|
| 1 | 마을 껍데기 | 그대로 | 그대로 | Sonnet 5.5 · high |
| 2 | 이야기 · 주민 명부 · 2회차 해금 시간표 | 그대로 | 상한 여는 때만 | Sonnet 5.5 · high |
| 3 | 동료 통합 · 호출 · 원정 신호 · 공명 | 원정에 공명 선택 필드 | 원정 도달 구간(공명 0 · 5 · 10 · 20) | **Opus 5.5 · xhigh** |
| 4 | 새 대장 여섯 · 새 지원 셋 · 성 특성 | 새 id · 선택 필드 | 대장 ±5%p · `parFor` 키 | Opus 5.5 · high |
| 5 | 밤 행렬 · 수비대 · 직접 방어전 | 새 `mode: 'raid'` | 방어전 표 새로 | **Opus 5.5 · xhigh** |
| 6 | 자동 방어 · 완전 위임 · 시설 · 소모품 · 지면 · 복구 | 그대로 | 코인 흐름 | Opus 5.5 · high |
| 7 | 광장 · 모닥불 · 인연 · 꾸미기 · 만족도 · 파견 | 그대로 | 그대로 | Sonnet 5.5 · medium~high |
| 8 | 현장 의뢰 · 연구소 · 새벽 지도 · 원정 지역 유물 풀 | 원정 선택 필드 | 같은 시드 짝 비교 | Opus 5.5 · high |
| 9 | 진보스 시트 · 그날 밤의 색 | 그대로 | 굽기 · 아틀라스 크기 | Opus 5.5 · high |

3을 앞에 둔 까닭: 원정은 이미 열려 있고, 공명이 원정을 계속 도는 까닭이라 가장 먼저 손에 잡혀야 한다.

**모델 · effort를 고른 까닭**: 판 규칙(`core.js`) · 옛 저장 옮기기 · 측정이 겹치는 단계는 Opus, 화면 · 글이 주인 단계는 Sonnet. 3 · 5단계는 해시 · 저장 · 새 판 종류가 한꺼번에 들어 xhigh로 올린다. max는 쓰지 않는다. 한 세션에 한 단계만 한다. 망설여지면 모두 Opus 5.5 · high로 하고 3 · 5단계만 xhigh.

### 3.1 단계 1 — 마을 껍데기(`STORY.md` 3.3 · 6.1~6.3 · 12) — ✅ 완료(v2.81.0)

- **새 파일** `assets/town.js`(DOM 없는 셈): `rescueOf(L, stars)`(R(L) 5 · 10 · 20, 별 60 · 80 · 100%) · `townPop(d)` · `townStage(d)`(지금 `capStage`와 같은 값) · 다음 단계까지 남은 레벨.
- **화면**: `index.html`에 `section#scrTown`(허브). 첫 화면을 마을로 바꾸고, 지금 제목 화면의 큰 버튼(이어하기 · 출격 · 무한모드)을 마을 아래 띠로 옮긴다. 건물 = 지금 화면: 훈련소 · 대장간 · 보급창 = `scrUpg`를 항목별로 연다, 동료 숙소 = `scrHero` + 편성, 무전탑 = `scrPet`, 본부 = `scrLevels`.
- **그림**: 마을 땅 · 소품은 `pix/biomes.js`의 모래 고개를 다시 쓴다. 건물 도트 아이콘을 새로 굽는다(부팅 뒤 쉬는 틈 — `lateBakes` 약속).
- **글**: 레벨 카드 '구조 7/12', 결과 화면 '구조 n명' + '다음 레벨' · '마을로', 새 일이 있는 건물에 점.
- **저장**: `town: { day }`(출격 날짜)만. 주민 수는 셈한다.
- **시험** `tests/town.mjs`: 1회차 다 구하면 840명 · 별 1로만 672명, `townStage`가 `capStage`와 같다, 옛 저장을 열면 그만큼의 마을이 선다.
- **끝**: 모든 지금 화면에 마을에서 닿는다. 해시 시험 통과.

### 3.1.5 단계 1.5 — 둘러보는 마을 장면(사용자 요청 · 컨셉 아트) — ✅ 완료(v2.82.0)

- **한 것**: 카드 칸을 걷어 내고 세로로 굴리는 마을 장면(`townworld.js`). 건물 일곱은 자리가 정해져 있고 마을 단계마다 모습이 바뀐다. 장식(가로등 · 나무 · 성문 · 감시탑 · 노점)이 단계마다 늘고, 광장 가운데는 모닥불 → 곰 인형 → 왕관 곰 동상 → 분수. 주민 도트는 주민 수만큼(2~12) 광장 · 건물 앞을 오가고, 누르면 한 마디. 때는 출격 날짜(`dayPhase`: 낮 → 노을 → 밤 → 새벽)로 바뀌고 노을 · 밤엔 가로등 · 창이 켜진다. 새 저장 필드는 없다.
- **그림**: 사용자가 다른 AI로 그린 시트(`art-src/town/`)를 `tools/townart.py`가 오린다(배경 흘려 지우기 → 덩어리 고르기 → 테 깎기 → 줄여 한 장). 땅 · 하늘 · 광장 · 길은 코드로 굽는다. 그림을 못 불러오면 옛 건물 도트로 그린다.
- **임시로 메운 곳(그림이 오면 `SPEC` · `LOOKS`만 고친다)**: 네 단계 시트가 있는 건물은 본부 · 대장간 · 무전탑 · 무기고(연구소 시트)뿐. 훈련소(비계 → 성채) · 보급창(노점 → 우체국) · 동료 숙소(낡은 집 하나를 키운다)는 단일 그림을 키우고 소품을 더한다. 주민은 한 장짜리(걷는 동작 없음 — 위아래로 통통 튄다).
- **뒤로 미룬 것**: 동료 9명의 마을 도트 · 이름 있는 대사(단계 2~3), 수비 모드 성문 · 성벽(단계 5), 시장 · 의뢰 게시판(단계 7~8).

### 3.1.6 단계 1.6 — 살아 있는 생존자 기지(사용자 요청 · 재설계) — ✅ 완료(v2.82.0)

- **왜 다시 했나**: 1.5는 건물이 광장 둘레에 방사형으로 서고 사이가 비어 '건물 메뉴를 펼쳐 놓은' 느낌이었다 — 주민은 장식처럼 떠돌고 단계는 색만 바뀌었다. 기준을 '건물 중심'에서 '생활 공간 중심'으로 바꿨다.
- **공간**: 세계 560×1000(+하늘). 가운데 본부 언덕(단 + 앞 절벽 · 계단) → 광장(게시판 · 우물 · 장터 · 모닥불/동상) → 생활 구역(서쪽 숙소 · 집 · 빨랫줄 · 텃밭 · 연못, 동쪽 훈련장 · 대장간 · 무기고, 남서쪽 보급창) → 바깥(담 · 망루 · 성문 · 출격로 · 담 밖 전쟁 흔적). 길은 마디 그래프(`NODES` · `ROADS`)를 캣멀-롬으로 굽혀 그리고, 골목은 단계가 오르면 난다. 소품은 코드 도트(`pix/townprops.js` — 집 · 천막 · 장작 · 수레 · 빨랫줄 · 우물 · 게시판 · 허수아비 · 담 · 망루 · 철조망 등)와 아틀라스 그림을 섞는다.
- **사람**: 역할(대장장이 · 훈련병 · 통신병 · 경비 · 짐꾼 · 상인)은 일터(`STATIONS`)를 골라 길을 따라 걸어가서(다익스트라) 그 자리의 몸짓(망치질 · 허수아비 치기 · 겨누기 · 읽기 · 이야기 · 앉기 · 지키기 · 집에 들어가기)을 한다. 동료(가진 영웅)는 이름표를 달고 저마다의 자리로. 주민 수 = 2 + 주민/60(최대 14). 밤 · 노을엔 담 밖에 좀비가 어슬렁거린다. 누르면 한 마디.
- **단계가 구조로 다르다**: 피난 캠프(천막 · 끊긴 발자국 길 · 바리케이드 · 모닥불) → 고갯마을(나무집 · 흙길 · 목책 · 나무 망루 · 장터 하나) → 고갯읍(돌집 · 돌 큰길 · 돌 광장 · 장터 둘 · 돌담 · 철조망) → 고갯성(성벽 · 탑 · 탐조등 · 분수 광장 · 모든 길이 돌).
- **화면**: 마을이 화면을 가득 채우고(캔버스는 뒤 · 굴리는 판 `#townWorld`가 위), 위에 자원 · 단계 · 주민, 아래 띠에 출격 · 메뉴가 떠 있다. 손가락은 판이 스스로 굴리고 마우스는 끌어서. 누르는 자리(`hitOf`, 최소 56×48)는 그림과 따로. 이름표는 검은 상자 대신 작은 나무 팻말.
- **시험**(`tests/town.mjs`): 쓰는 그림이 모두 있다, 단계마다 일터 · 집 문 · 건물 문이 걸어서 닿는다, 단계마다 건물 모습이 바뀐다, 본부가 가장 크다, 땅은 같은 단계 · 때면 같고 빈 곳이 없다.
- **더 좋아지려면(그림)**: 훈련소 · 보급창 · 동료 숙소의 네 단계 시트, 주민 걷기 4방향 시트, 담 · 망루 · 성문 타일 시트가 오면 코드 도트를 갈아 끼운다(`LOOKS` · `PLACES`만 고친다). 자세한 주문서는 `art-src/town/NEEDS.md`.

### 3.2 단계 2 — 이야기 · 주민 명부 · 해금 시간표(`STORY.md` 3.4 · 6.4 · 9 · 10.4, `lore/SCENARIO.md`) — ✅ 완료(v2.84.0)

- **새 파일** `assets/story.js`: 장면 `{ id, when: { L, cycle, clear, star, unlock }, lines: [{ who, text }] }`, 명부 이름 풀 · 한 줄 풀, 녹음 조각 여섯, 기억할 이름(1회차 장마다 · 2회차 41명). 글은 `lore/SCENARIO.md`를 그대로 옮긴다 — 큰 사건 여덟만 5~10줄.
- **대화 상자**: DOM 상자 + 30×30 얼굴(`renderer.portrait`), 탭으로 넘김 · 건너뛰기. `story.seen`으로 한 번만. 본부 '지난 이야기'(녹음 조각 포함).
- **주민 명부**: 레벨 첫 클리어마다 `roll[L] = 대장id`. 이름 · 발견한 곳 · 침식 단계 · 깨운 길 · 맡은 일 · 한 줄은 `rollOf(d)`가 시드로 셈한다. 옛 저장의 지난 레벨은 뭉치로 친다.
- **해금 시간표**: `store.js`의 해금 셈(`endlessUnlocks` 둘레)에 2회차 장 끝을 '먼저 닿는 쪽'으로 더한다. **최종 상한은 2회차 엔딩 하나로 연다**(`capStage` · `heroMaxAt` — 바뀌는 수치는 이것 하나).
- **저장**: `story: { seen }`, `roll: { 레벨: 대장id }`.
- **시험**: 장면 조건이 가리키는 레벨 · 회차가 있다, 옛 저장은 지난 장면을 본 것으로 친다, 명부가 같은 저장에서 늘 같다, 2회차 장 끝 해금이 지금 조건보다 늦지 않다.
- **끝**: 1 · 2회차를 처음부터 끝까지 장면과 함께 할 수 있다.
- **한 것(v2.84.0)**: 셈 `assets/chronicle.js`, 화면 `assets/storyview.js`, 글 `assets/story.js`(장면 37 · 녹음 조각 여섯 · 카드 한 줄 · 기억할 이름 · 명부 풀 · 보상 띠), 해금 `store.js`(`chapterEnds` · `chapterUnlocks` · `ammoOpenOf` · `capStage`), 시험 `tests/story.mjs`. 장면은 **저장에서 '나올 차례인가'를 셈한다**(`sceneReached` — 본 것은 `story.seen`) — 탭을 닫아도 다음 기회에 이어서 나오고, 옛 저장은 처음 열 때 지난 장면을 본 것으로 친다. 나오는 자리 다섯: 처음(프롤로그) · 결과 화면 뒤(합류 · 장 끝 직후 — 고개 길 여섯의 합류 장면도 여기) · 레벨 카드 앞(2회차 프롤로그 · 경기장 앞) · 엔딩 앞 · 본부 '지난 이야기'.
- **기획과 다르게 한 곳**: ① 최종 상한은 2회차 엔딩 하나로 열고(`finalOpen = end2Done`), 올 별3은 중간 단계(25단계 · Lv8)를 그대로 연다 — 올 별3을 '황금 꾸미기'로 바꾸는 것은 단계 7(사용자와 정했다). ② '유물 칸 최대'는 2회차 엔딩에 유물 전부로 읽었다(`endlessUnlocks`의 `relics` — 한 줄로 되돌린다). ③ 기억할 이름 41명과 명부 이름 풀(이름 64 + 별명 16)은 설정에 없어서 새로 지었다(이름은 어디서도 겹치지 않는다) — 바꾸려면 `story.js`의 `GRAVES` · `ROLL`만 고친다. ④ 레벨 카드 한 줄은 장의 첫 레벨에만 붙는다. ⑤ 지원 칸은 2회차 1장 끝에 2칸, 5장 끝에 3칸 — 코인으로 산 칸이 더 많으면 줄지 않는다(`normalize`의 바닥).

### 3.3 단계 3 — 동료 통합 · 호출 · 원정 신호 · 공명(`STORY.md` 4.1 · 4.4~4.7 · 5 · 8.3) — ✅ 완료(v2.83.0)

- **데이터**(`roster.js`): `MATES` 아홉(id 그대로 — mungchi bori nabi fox penguin cat sprite newt puppy) · 결 · 합류 조건, `STAR_SIG = [5, 9, 13, 17]`, `resCost(n) = 10 + 2n`, `RES = { sup: 0.03, lead: 0.02 }`, `CALL = { parts: 10, sig: 3, pity: 10, pick: 5 }`, 지원 칸은 `PET_SLOTS` 그대로. 이 단계의 대장은 지금 셋(뭉치 · 보리 · 나비), 지원은 지금 여섯(펫 솜씨) — 나머지 자리는 단계 4.
- **저장**(`store.js`): `mates: { id: { lv, star, sig, res } }`, `deck: { lead, sup }`, `parts`, `call: { pity }`. `normalize()`에서 한 번 옮긴다(`STORY.md` 4.7): 영웅 레벨 그대로, 펫 성 = ⌈lv / 2⌉ · 신호 = sh, 알 1 = 부품 10, 이미 5성이면 공명 0. 두 번 열어도 같은 결과(멱등).
- **판**(`core.js`): 대장 → 지금 `opt.hero`, 지원 → 지금 `opt.pets`(펫 Lv = 2 × 성). **공명은 원정 판에만** `opt.res = { id: n }` → `s.res`(공명 1 이상인 동료가 있을 때만 필드가 생긴다). `petP` · `heroVal`을 부르는 곳을 작은 도우미 둘로 감싸 `s.endless && s.res`일 때만 배율을 곱한다. 확률이 1을 넘지 않게 자르고, 넘는 몫은 효과 크기로 돌린다 [초안]. 해시에 `s.res`를 더한다(필드가 있을 때만).
- **정산**(`main.js`): 원정 보스 격파(지금 보스 알 자리 3305) → 덱 동료 하나에게 신호 1(대장 → 지원 차례로), 대왕 → 덱 전원 1, 처음 닿는 바퀴 → 고르는 신호 5. 바로 저장하고 이어하기로 두 번 받지 않게(지금 알과 같은 방식). 알이 나오던 곳은 부품으로 바꾼다. 결과 화면에 동료마다 '+n · 다음 성/공명까지 m'.
- **화면**: 무전탑(호출 · 10번 호출 · 천장 · 확률 표 · 성 올리기 · 공명), 동료 숙소(덱 · 아홉 카드 — ◆와 공명 n · '대장일 때 / 지원일 때'), 함께 출격 시트. 화면 글은 `lore/SYSTEMS.md` 8절 표대로 바꾼다.
- **시험**: 옮기기(펫 Lv 7 → 4성, 조각 → 신호, 알 → 부품), 한 덱에 같은 동료 하나, 호출 천장, 신호 · 성 · 공명 셈, `opt.res`가 없으면 원정 해시가 같다, 캠페인 판에는 `s.res`가 생기지 않는다.
- **측정**: `tools/endless.mjs`에 `--res n`을 더해 공명 0 · 5 · 10 · 20의 도달 구간을 잰다. 목표 [초안]: 공명 5마다 도달 구간이 눈에 띄게 늘고(한 구간 남짓), 공명 0의 분포는 지금 그대로. 한 판의 신호 양(덱 넷 · 12구간 ≈ 20)이 '다음 공명까지 출격 몇 번'으로 읽히는지 본다.
- **끝**: 옛 저장의 세기가 줄지 않고, 원정 한 판 뒤 덱 동료의 신호가 오른다.
- **한 것(v2.83.0)**: 셈 `assets/mates.js`(성 · 신호 · 공명 · 호출 · 꾸러미 · 덱 · 원정 신호), 화면 `assets/matesview.js`(동료 숙소 = 덱 줄 + 고른 동료의 '대장일 때 / 지원일 때' + 아홉 카드, 무전탑 = 호출 · 10번 호출 · 꾸러미 · 확률 글 + 성/공명 올리기 + 고르는 신호), 대사 `assets/story.js`(호출 한 줄 · 5성 한 줄 — `lore/CHARACTERS.md` 5.3에 5성 한 줄을 더했다), 저장 옮기기 `store.migrateMates`. 판은 `newEndless`의 `opt.res` → `s.res` · `core.heroV` · `petPr` · `petOver`. 시험 `tests/mates.mjs`, 측정 `tools/endless.mjs --pets … --res n`.
- **기획과 다르게 한 곳(작은 것)**: 부품 꾸러미는 보급창이 아니라 무전탑 화면에 뒀다(옛 '알 사기' 자리). 10번째 호출은 보통 신호 3에 고르는 신호 5를 더 준다. 공명이 확률 1을 넘긴 몫은 크리티컬 · 기운 내 · 줍줍의 크기로만 돌리고(막아 주기 · 넓게 · 멀리 쏘기는 1에서 멈춘다), 대장 수치는 뜻에 따라 곱한다(배수는 덤 몫에 · 줄이는 몫은 0.9에서 자른다). 호출 천장 셈은 옛 알 천장(`pets.pity`)을 옮기지 않고 0에서 시작한다.

### 3.4 단계 4 — 새 대장 여섯 · 새 지원 셋 · 성 특성(`STORY.md` 4.2 · 4.4) — ✅ 완료(v2.85.0)

- **데이터**: `HEROES`에 모루 · 방울 · 쪽지 · 이슬 · 영차 · 짤랑의 대장 키트(패시브 · 스킬), `PETS` 틀(`p: [Lv1, Lv10]`)에 뭉치 · 보리 · 나비의 지원 솜씨(응원 나팔 · 먼 저격 · 응급 키트 — 새 fx id).
- **판**: 키트마다 새 코드 길은 그 id일 때만 돈다(옛 판 해시 그대로). 성 특성 3성 '첫 나팔' · 5성 '손발'은 `opt.hero.star` → `s.hero.star`(3성 이상일 때만 필드). `parFor` 캐시 키에 대장의 성을 더한다.
- **그림**: 새 대장 여섯의 판 그림, 아홉의 30×30 얼굴. 영웅 셋은 2.5~3등신 어른 비율로 다시 그린다.
- **새 도구** `tools/herobench.mjs`: 1성 · 기대 레벨에서 대장마다 1 · 2회차 L1~60 승률(sloppy 봇), 뭉치와 ±5%p 안. 새 지원 셋은 `petbench.mjs`로 잰다.
- **시험**: 아홉 모두 대장 · 지원으로 한 판이 돈다, 성 특성 필드가 없으면 해시가 같다.
- **끝**: 덱 예(`STORY.md` 4.3) 셋을 다 짤 수 있다.
- **한 것(v2.85.0)**: 데이터 `roster.js`(`HEROES` 여섯 · `STAR_TRAIT` · 지원 셋 `rally` · `kit` · `snipe` · `LEAD_IDS` · `SUP_IDS`, `MATES` 아홉 모두 `lead` · `sup`), 판 `core.js`(키트 길 `KIT_IDS` ~ `kitWants` — 그 id일 때만, 성 특성 `heroStar` → `s.hero.star`, `parFor` 키, 해시는 `star`가 있을 때만, 봇 규칙 `heroWants`에 여섯), 화면(`main.js` 덱 · `heroForRun`의 `star`, `matesview.js` 숙소 얼굴 아홉 · 성 특성 줄, `town.js` · `townview.js`), 그림 `pix/heroines.js`(아홉의 어른 비율 뒷모습 · 여섯의 얼굴) · `art.js` `HERO_ART` · `render.js` 키트 사건 그림, 측정 `tools/herobench.mjs` · `petbench.mjs --pets`, 시험 `tests/kits.mjs`(아홉 대장 · 지원 · 성 특성 해시 · 옛 판 지문 · 덱 예).
- **잰 값**: 대장(1성 · 기대 레벨, 뭉치와의 차, 1 / 2회차): 모루 +1.3 / −1.1 · 방울 +3.9 / +3.3 · 쪽지 +2.1 / +2.4 · 이슬 −4.9 / +4.4 · **영차 −11.5 / −8.8** · 짤랑 −1.3 / +4.3. 지원(만렙, 지원 없음 대비 — 화력 +2 = +7.0 · +3 = +10.5%p): 응원 나팔 +10.3 · 응급 키트 +8.3 · 먼 저격 +6.5. 성 특성(1성 대비): 3성 −0.5 ~ +2.0 · 5성 +0.4 ~ +2.2%p. 자세한 표는 `STORY.md` 4.2 · 4.4.
- **기획과 다르게 한 곳**: ① **영차는 기획 그대로 둬 ±5%p 밖이다**(사용자와 정했다) — 캠페인에 특수병이 적어 '특수병 화력 ×'가 덜 든다. 수치를 끝까지 올려도 안 오른다. '영차!'에 분대 총알 ×1.2~1.3을 더하면 −3.3 / −4.7%p(잰 값 — 고칠 때 이 길로). ② 옛 목록 `HERO_IDS`(셋) · `PET_IDS`(여섯)는 그대로 두고 덱 · 화면만 `LEAD_IDS` · `SUP_IDS`(아홉)로 — 합류 알림 · 알 · 옛 저장(`heroes.lv` · `pets.own`)이 옛 목록에 기대서다. 새 여섯의 대장 레벨은 `mates[id].lv`에만 쓴다. 저장의 덱에 대장이 없을 때 저절로 고르는 대장도 옛 셋에서만(`normalize` — 옛 저장의 덱 그대로, 여섯은 사람이 골랐을 때만). ③ 지원으로 나간 뭉치 · 보리 · 나비는 판에 그리지 않는다(옛 펫 여섯은 옛 도트 그대로 따라다닌다). ④ 여섯의 얼굴은 보리(턱선 단발) · 나비(긴 머리) 얼굴 바탕에 팔레트 · 덧그림(모자 · 안경 · 붕대 · 땋은 머리)으로 그렸고, 옛 셋은 얼굴은 그대로 두고 뒷모습만 어른 비율로 다시 그렸다. ⑤ 모루의 '빨간' 권투 글러브는 주홍, 이슬의 '붉은' 머리는 포도주빛 — 의미 빨강(나쁨)과 ΔE ≥ 20(그림 시험). ⑥ 짝 특수병은 없고, 스킬을 언제 쓰는지(봇 규칙 `kitWants`)는 여섯마다 새로 정했다(옛 셋의 규칙은 그대로 — 보정 표 · 지문이 그대로).

### 3.5 단계 5 — 밤 행렬 · 수비대 · 직접 방어전(`STORY.md` 7.1~7.3 · 7.6~7.7) — ✅ 완료(v2.86.0)

- **새 파일** `assets/guard.js`(DOM 없는 셈): `guardCap(d)`(주민 ÷ 10), 행렬 표(`STORY.md` 7.2), 보상, 부상.
- **판**(`core.js`): `newRaid(opt)` — 행렬 k · 회차로 30~45초 판을 만든다. `s.mode = 'raid'`(방어전 판에만), 시작 병력 = 병력 − 다친 수, 화력 = 총 단계, 잃는 병사 − = 방탄 단계, 특수병 = 병과 조, 대장 = 덱의 대장 Lv3 몫 고정. 끝에 행렬 우두머리(그 지역 정예 그림).
- **새 도구** `tools/raidtable.mjs` → `assets/raidtable.js`: 기본 수비대로 sloppy 봇이 70~85% 이기게 위협을 맞춘다.
- **마을**: L5n−1 첫 클리어에 경보 → 비상(마을 위 보랏빛 띠 · 북소리, 멈추는 것은 `STORY.md` 7.1). 방어 시트는 이 단계에서 '직접'만. 첫 행렬 = 수비대 결성 장면(병력 10).
- **저장**: `guard: { n, hurt, gun, armor, units, kits, bp }`, `raid: { c, done, rec, coin }`.
- **시험**: 방어전이 같은 입력에 같은 결과, 캠페인 · 원정 해시 그대로, 수비대가 줄지 않는다(부상은 상태).
- **끝**: 1회차에서 행렬 12번을 직접 막으며 갈 수 있다.
- **한 것(v2.86.0)**: 판 `core.js`(`RAID` · `raidRow` · `raidMix` · `raidPlan` · `RAID_CHUNK` · `buildRaid` · `newRaid` — `s.mode = 'raid'` · `s.raid`, `lose`의 공병조 바리케이드 · 방탄, `stateHash` · `restore`는 `raid`가 있을 때만), 표 `tools/raidtable.mjs` → `assets/raidtable.js`(36칸 — `--only c:k`로 칸 하나만), 셈 `assets/guard.js`(수치 `GUARD` · 병과 · 행렬 종류 · 설계도 · 결성 · 지나감 · 막사 · 보상 · 부상 · B · 기본 수비대), 화면 `assets/raidview.js`(비상 띠 · 북소리 · 방어 시트 · 수비대 막사 · 결과), `main.js`(훅만 — `syncRaid` · `startRaid` · `finish` 갈래 · `recordSettle` · `healSortie` · 이어 하기 없음), 저장 `store.js`(`guard` · `raid` · `fixGuard` · `fixRaid` · `sceneReached`의 `when.guard`), 마을 `town.js`(`BUILDINGS`에 `guard` · `townDots.guard` · 주민에 깨운 사람) · `townworld.js`(성문 옆 막사 네 단계 · 문 마디 `g1`) · `townview.js`, 대사 `story.js`(`raid_form` · `RAID_LINES` · `WHO` 곰곰이 · 꼬마 도깨비 · 주민), 소리 `sfx.drum`, 그림 `render.js` `rwall`, 시험 `tests/guard.mjs`(16) · `town.mjs` · `story.mjs`.
- **잰 값**: 방어전 표 36칸(1~3회차 × 12) 모두 sloppy0.1 승률 73.5~83.5%(목표 0.78, 400판). 1회차 mul 1.74~2.38 · 판 34.9~42.5초(우두머리 6.9~13.7초). 2 · 3회차 mul 1.73~3.92 · 판 35.7~54.3초 — 2 · 3회차 여섯 칸은 45초를 넘는다(3회차 L5 · L10 · L15 · L25, 2회차 L5 · L15 — 45.1~54.3초, 우두머리전 13~24초). 1회차 길(받은 보상만 막사에, sloppy0.1): 12번을 13번 시도로 막음 · 끝 수비대 72명 · 총 7 · 방탄 7. 자세한 표는 `STORY.md` 7.9.
- **기획과 다르게 한 곳**: ① 막지 않은 행렬은 '자동 방어로 정리' 대신 **보상 없이 지나간다**(자동이 단계 6 — 사용자와 정했다). 회차의 마지막 행렬은 다음 회차 첫 경보까지 남는다(`raidCycle` — L60을 깨자마자 대왕 행렬이 사라지지 않게). ② 비상에 멈출 것(꾸미기 · 의뢰 · 시설 · 이주민 맞이)이 아직 없어 보랏빛 · 띠 · 북소리만. ③ 막사는 모집 · 공용 장비 · 조 모집 · 승급까지(훈련 · 전술 장비는 단계 6 — 사용자와 정했다). 설계도는 쌓기만 하고, 4 · 5등급 승급은 설계도 3 · 6장을 **가지고 있으면** 된다. ④ 2회차부터의 '배운 적 · 변이 하나'는 아직 없다 — 같은 틀을 표의 mul로 세게만. ⑤ 정찰조는 행렬 구성(청크 차례)만 보인다(우두머리 패턴은 아직). ⑥ B(`STORY.md` 5.3 — 단계 6 몫)를 값 매기기에 먼저 넣었다(최근 캠페인 정산 다섯 평균, 없으면 마지막으로 깬 레벨의 기대 정산). ⑦ 깨운 주민 2 + k명(1 · 2회차)은 새로 정한 [초안]. ⑧ 방어전은 이어 하지 않고(짧은 한 판 — 비상은 남는다), 출격(마을 날짜 · 부상 낫기)에도 플레이 기록에도 세지 않는다. 다친 사람은 20%를 넘어 쌓이지 않는다. ⑨ 특별 전투 기록은 `raid.rec`에 쌓기만(명부 '수비대' 장 · 꾸미기는 단계 7). ⑩ 옛 저장(이미 L5를 넘김)은 지금 경보가 온 행렬의 기본 수비대로 결성(사용자와 정했다).

### 3.6 단계 6 — 자동 · 위임 · 시설 · 소모품 · 지면 · 복구(`STORY.md` 5.3 · 7.4~7.5 · 7.8~7.9) — ✅ 완료(v2.87.0)

- `guard.js`: `guardPower` P, `raidOdds`(R → 확률, 0.6 · 0.8 · 1.0 · 1.2 · 1.3 점을 곧게 잇는다), 셈 한 줄 글, 지는 정도(R 0.9 기준), `baseB`(최근 정산 다섯 평균).
- 방어 시트 버튼 셋(직접 / 자동 n% · 값 / 위임 · 값) + 소모품 셋까지. 자동은 감시탑(1회차 3장 끝)부터, 위임은 1회차 엔딩부터.
- 시설 칸(마을 단계 2 · 3 · 4 · 6), 1단계 코인만 · 2 · 3단계 코인 + 부품 + 설계도. 침식 흔적 · 잠든 주민 · 복구(값 또는 복구 의뢰 — `newRaid`의 아주 짧은 판).
- **새 도구** `tools/coinflow.mjs`: '직접만 하고 보상을 수비대에 다 쓴 길'과 'L30부터 다 자동'에서 강화가 기대 강화(`EXPECT`)보다 늦어지지 않는지.
- **시험**: 확률 점 다섯, 셈 글이 화면 수와 같다, 지면 생기는 것이 R을 따른다, 복구하면 돌아온다.
- **끝**: 세 가지 방어를 다 고를 수 있고 확률이 수비대를 키운 만큼 오른다.
- **단계 5에서 넘어온 것**: ① `baseB`는 이미 있다(`guard.js` — 값 매기기에 쓰는 중). ② 막지 않은 행렬의 '지나감'(`raid.done[L] = 'pass'`)을 7.1대로 '수수료 · 보상 없는 자동 방어 정리'로 바꾼다(지면 지면 생기는 것까지). ③ 막사의 훈련 · 전술 장비(설계도를 여기서 쓴다 — 지금은 쌓기만), 시설이 방어전에 드는 판 효과(7.4). ④ 비상 동안 멈출 것(시설 짓기 — 이 단계에서 생기는 것부터). ⑤ 2 · 3회차 방어전 길이: 여섯 칸(3회차 L5 · L10 · L15 · L25, 2회차 L5 · L15)이 45초를 넘는다 — 우두머리 체력을 mul^0.6만 따르게 해서 다시 잰다(`raidtable.mjs --only`). ⑥ 2회차부터의 배운 적 · 변이 하나(7.2)는 방어전 표를 다시 재야 해서 ⑤와 함께.
- **한 것(v2.87.0)**: 셈 `assets/defense.js`(새 — 확률 · 셈 한 줄 · 자동 · 위임 · 소모품 · 지면 생기는 것 · 지나간 행렬 정리 `syncDefense` · 감시탑 선물 · 시설 · 복구 · 방어전 옵션 · 훈련 · 전술 장비), 화면 `assets/fortview.js`(새 — 방어 시설 건물 · 복구 의뢰 판) · `raidview.js`(버튼 셋 · 소모품 · 셈 줄 · 꾀 · 훈련 · 전술 장비 · 정리 소식), 판 `core.js`(`RAID` 새 수치 · `raidTwist` · `raidLearn` · `raidMutate` · `buildRaid(k, c, { fix })` · `newRaid` 선택 옵션 아홉 · `s.raid.fix`는 있을 때만 해시), `guard.js`(지나감 → `raid.pend`, `loseRaid(d, less)`), 저장 `store.js`(`fort` · `raid.pend` · `raid.news` · `guard.train` — 필드 추가만), 마을(`town.js` 아홉째 건물 `fort` · `townworld.js` 자리 `f1` · 망루 그림 · `marks` 덩굴 · 판자 · Zzz · `townview.js`), `main.js`(훅만 — `syncDefense` · `fortView` · 복구 의뢰 다시 하기), 대사 `story.js`(`WHO.helmet` 안전모 · `RAID_LINES` 일곱), 도구 `tools/coinflow.mjs`(새) · `raidtable.mjs`(45초를 넘으면 칸의 우두머리 체력 배수 `boss`), 그림 주문 `art-src/town/NEEDS.md`(방어 시설 · 덩굴 · 판자), 시험 `tests/defense.mjs`(20) · `guard.mjs` · `town.mjs`.
- **잰 값**: 방어전 표 36칸 승률 71.5~83.8% · 판 33.7~44.0초(1회차 33.8~40.5 · 2회차 34.1~44.0 · 3회차 33.7~43.5). 자동 방어 r0 = 1.2(기본 수비대 90%). 코인 흐름: 직접 길은 L60에서 `EXPECT`보다 1 늦고(봇 바탕), L35부터 다 자동은 L40부터 직접 길보다 1 늦다(값을 1.0B로 내려도 같다 — 1.5B 그대로). 자세한 표는 `STORY.md` 7.9.
- **기획과 다르게 한 곳**: ① T = 그 행렬 기본 수비대(방어전 표의 줄)의 P ÷ 1.2 — 7.9의 T0 × 1.25^(k−1) 식 대신(방어전 표와 같은 수비대를 쓰니 따로 맞출 것이 없다). r0 = 1.0이면 'L35부터 자동만' 길이 37%만 막아 7.9 범위의 위 끝 1.2로. ② 방어 시설은 마을의 새 건물 '방어 시설'(안전모 — 사용자와 정했다, 임시 코드 도트 · 그림은 주문). ③ 시설의 방어전 판 효과를 판 규칙을 새로 넣지 않고 `newRaid` 옵션으로: 감시탑 '행렬이 45m 더 일찍 보인다' → 방어 시트에 행렬 구성이 보인다(정찰조와 같이), 조명등 '외피 −10%' → 적 · 벽 · 상자 체력 −3.5% × 단계(방어전 판에 외피가 없다), 종탑 = 잃은 병사의 10% × 단계가 결과에서 돌아온다, 탄약고 = 화력 +1(3단계 +2). ④ 침식 흔적의 대상은 방어 시설만(생활 시설 · 꾸미기 상점 · 의뢰 게시판이 아직 없다 — 단계 7 · 8에서 늘린다). 시설이 없으면 흔적도 없다. ⑤ 복구 의뢰 판은 20초 남짓(방어전 30~45초보다 짧게 — 기획은 1분 남짓). ⑥ 비상에 멈추는 것은 시설 짓기만(복구는 된다 — 나머지는 아직 없다). ⑦ 지나간 행렬의 정리가 막으면 기록은 '지나감'(보상 없음)으로 남고, 지면 '짐' + 지면 생기는 것. 굴림은 행렬마다 정해진 값(같은 저장을 다시 열어도 같다), 소식은 다음에 마을에서 한 줄. ⑧ 45초: mul^0.6만으로는 2 · 3회차 셋 · 넷이 남아 2회차부터 우두머리 기준 시간을 4.5초로, 그래도 넘는 세 칸(2회차 L5 · L15, 3회차 L5)은 표의 줄에 우두머리 체력 배수 `boss`(0.67~0.76). ⑨ 2회차 배운 적은 그 행렬의 레벨 전에 2회차에서 배운 것만(L5 행렬은 없다 · L10은 하나), 3회차부터 둘. ⑩ 훈련은 하루(출격 한 번)에 조 하나(조마다가 아니라 막사 전체). ⑪ 고친 버그(단계 5): `buildRaid`가 판 중 바뀌는 몸 상한(`RCAP`)을 다시 걸지 않아, 2회차 판을 돈 뒤 만든 방어전 판이 처음 만든 판과 달랐다(같은 입력 · 다른 해시) — 이제 그 판의 몸으로 걸었다 푼다.
- **본 것(다음에 볼 것)**: 'L35부터 자동만' 길은 L35를 지면 나선이 생긴다 — 진 방어는 보상이 없고 T는 행렬마다 커져 확률이 65% → 15%까지(막은 시드는 끝까지 70~96%). 지금은 셈 한 줄 · 직접 막기로 끊게 두었다. 위로 보상(진 자동에도 경험치 일부)이나 부상 완화가 필요한지는 사람이 해 보고 정한다.

### 3.6a 후속 작업 — 첫 출격 · 초기 인연 (미구현)

- 신규 저장은 즉시 L1로 진입하고 첫 승리 정산 뒤 기존 프롤로그를 회상으로 재배치한다. 기존 `story.seen`과 이어하기를 존중하며 이미 지난 장면을 다시 강제하지 않는다.
- `main.js` · `chronicle.js` · `storyview.js` · `story.js`의 진입 및 장면 조건을 확인한다. `store.js`의 기존 저장 호환을 유지한다.
- 초기 인연 축적과 L2 이후 선택형 마을 한 줄 교류를 먼저 구현한다. 1장 클리어 뒤 모닥불 및 나머지 보상은 단계 7에서 완성한다. 디자인 작업과 병합 후 실제 화면에 연결한다.
- **끝**: 신규 저장에서 첫 입력으로 좌우 이동 가능, 첫 승리 뒤 프롤로그 한 번, 실패·재시작·기존 저장·판 중 이어하기 정상, 동료 편성 후 인연 축적, 스포일러 대사 차단. 기존 해시 및 저장 시험 통과. 코드 변경 시 실제 파일과 함수는 재확인한다.

### 3.7 단계 7 — 광장 · 모닥불 · 인연 · 꾸미기 · 만족도 · 파견(`STORY.md` 6.5~6.6 · 10.2~10.3)

- 꾸미기를 얻는 곳(별 3 · 새벽 · 원정 · 인연 · 특별 전투 기록)과 놓는 칸, 지역 세트, 만족도 단계와 그 몫(이주민 · 정산 코인 · 축제 부품).
- 광장 방문 · 모닥불(질문 하나 · 답 둘), 인연 1~5(단계마다 한두 줄 — `lore/CHARACTERS.md` 9절), 파견(출격 3번 뒤 돌아온다 — 신호 · 부품 · 꾸미기).
- **저장**: `town.place` · `town.deco` · `town.fest`, `bond`, `send`.
- **끝**: 1회차 L2 뒤 광장 방문, 1장 뒤 모닥불이 가능하며 인연은 합류 직후부터 쌓인다. 2회차 파견 해금과 축제 조건은 기존대로다.

### 3.8 단계 8 — 현장 의뢰 · 연구소 · 새벽 지도 · 원정 유물 풀(`STORY.md` 8.1~8.2 · 10.1)

- 현장 의뢰: 지금 나오는 이벤트(`kill.by` · `fork` · `crate` · `flip` · 보스전 결과 · 플레이 기록 v3)로만 판정. 레벨마다 이룰 거리가 있는지 시험한다.
- 연구소: 두 갈래 영구 선택, 원정 판에만 — 원정 선택 필드.
- 새벽 지도: `endless.best` · `endless.kings`에서 셈한다(새로 저장하지 않는다).
- 원정 유물 풀: 원정 선택 필드로 넣고, 같은 시드 짝 비교(`ENDGAME.md` 68절 방식)로 도달 구간이 흔들리지 않는지 본다.
- **저장**: `quest`, `lab`.

### 3.9 단계 9 — 진보스 · 그날 밤의 색(`STORY.md` 10.5)

- 밤 방송 · 마지막 퍼레이드 차 시트 하나(≈0.75M px — 굽기 시간 · 아틀라스 크기를 잰다), 외피 단계마다 그림이 바뀐다(판 안 글 없음). 2회차 L60의 이름 띠 · 패턴 띠 글.
- 나머지 2회차 보스 · 정예는 팔레트 하나(밤 남색 · 보라 조명 · 붉은 전구 눈).
- 2회차 엔딩 장면(`lore/SCENARIO.md` 4.7)과 마지막 화면 글.

## 4. 측정 — 도구와 기준

| 무엇 | 도구 | 기준 [초안] |
|---|---|---|
| 새 대장 세기 | `tools/herobench.mjs`(새로) | 1성 · 기대 레벨에서 뭉치와 승률 ±5%p |
| 새 지원 세기 | `tools/petbench.mjs` | 지금 펫과 같은 틀(만렙 = 화력 강화 두세 단계) |
| 공명 | `tools/endless.mjs --res n` | 공명 0은 지금 분포 그대로(필드 없음). 잰 값(0.1): 공명 10 ≈ 강화 +5단계(+0.8구간), 공명 20 +2.1구간 — STORY.md 4.5 |
| 방어전 | `tools/raidtable.mjs`(새로) | 기본 수비대로 sloppy 봇 70~85% |
| 코인 흐름 | `tools/coinflow.mjs`(새로) | 두 길 모두 강화가 `EXPECT`보다 늦지 않다 |
| 판 규칙 | `node --test squad/tests/` | 해시 고정값 그대로 |

봇으로 재는 것은 승률과 도달 구간뿐이다. 재미와 글의 양은 사용자가 직접 해 보고 정한다.

## 5. 위험과 대처

| 위험 | 대처 |
|---|---|
| 해시가 몰래 바뀐다 | 새 필드는 값이 있을 때만 만든다. 단계마다 '필드 없음 = 해시 같음' 시험을 더한다 |
| 옛 저장이 깨진다 | 지금 저장 모양 몇 가지를 시험 자료로 두고 옮기기를 시험한다(멱등 · 세기가 줄지 않음) |
| 공명이 원정을 망가뜨린다 | 공명은 원정 판에만 든다. 보정 · 해금은 공명 0으로 재고, 배율은 측정으로 고친다 |
| `main.js`가 더 커진다 | 셈은 `town.js` · `story.js` · `guard.js`로, 화면도 새 모듈로 나눈다 |
| 글이 늘어난다 | 대사는 `story.js` 한 곳. 큰 사건 여덟 밖은 한두 줄(`lore/SCENARIO.md` 9절 어림) |

## 6. 세션 운영

### 6.1 단계를 마칠 때 — 다음 세션 안내

단계를 맡은 세션은 PR을 연 뒤, **PR 설명 맨 끝과 마지막 채팅 답**에 아래 셋을 적는다.

1. **다음 단계**: 번호와 한 줄 내용(3절 표). 이번 단계에서 미룬 것이 있으면 다음 단계 앞에 끼울지도 적는다.
2. **권하는 모델 · effort**: 3절 표의 값. 이번 단계에서 본 것(예: 해시가 예상보다 넓게 얽혀 있었다 · 측정이 오래 걸렸다)에 따라 한 칸 올리거나 내리면 그 까닭을 한 줄로.
3. **시작 프롬프트**: 6.2를 `{N}`에 다음 단계 번호를 넣어 그대로. 이번 단계에서 바뀐 사실(새 파일 · 옮긴 함수 · 고친 줄 번호)이 있으면 PLAN.md 2절을 먼저 고치고, 프롬프트에는 그 사실만 '참고' 한 줄로 덧붙인다.

마지막 단계(9)가 끝나면 다음 단계 대신 남은 [초안] 수치(`STORY.md` 16절)와 측정할 것을 적는다.

### 6.2 시작 프롬프트

새 세션에서 아래를 그대로 붙여 넣는다. `{N}`에 할 단계 번호를 넣는다.

```
squad 게임의 이야기 · 마을 기획을 구현한다. 이번 세션은 PLAN.md의 단계 {N}만 한다.

먼저 읽을 것(이 순서로):
1. squad/PLAN.md — 1절(지키는 것), 2절(코드 지도), 3절의 단계 {N}
2. squad/STORY.md — 단계 {N}이 가리키는 절
3. squad/lore/SYNOPSIS.md, 글이 드는 단계면 squad/lore/SCENARIO.md · CHARACTERS.md · SYSTEMS.md 8절
4. squad/README.md · DESIGN.md 1절 · ENDGAME.md 2 · 6 · 7 · 72절(판 규칙과 보정)

지킬 것:
- core.js의 SIM · VERSION을 바꾸지 않는다. 새 규칙은 새 id · 새 mode · 선택 필드로만, 필드가 없으면 stateHash 그대로.
- 저장은 필드 추가만(squad.v1). 가진 것을 줄이지 않는다.
- 한국어는 DOM에서만, 판 안에는 글이 없다. 대사는 assets/story.js에.
- 빌드 없음. 셈은 새 모듈로 나누고 main.js를 키우지 않는다.
- 단계를 시작하기 전에 PLAN.md 2절 줄 번호가 맞는지 함수 이름으로 확인한다.

할 일:
1. 단계 {N}의 '손댈 곳'을 구현한다.
2. 단계 {N}의 '시험'을 tests/에 더하고 `node --test squad/tests/`가 모두 통과하게 한다.
3. '측정'이 있으면 tools/로 재고, 결과 표를 PR 설명에 붙인다. [초안] 수치는 측정으로 고치고 STORY.md에 반영한다.
4. assets/patch.js의 PATCH.ver와 sw.js의 VERSION을 함께 올리고 패치 노트를 쓴다.
5. 끝 조건을 확인하고, 사용자가 직접 해 볼 것(어느 화면에서 무엇을)을 짧게 적어 PR을 연다.
6. PLAN.md 6.1대로 다음 단계 · 권하는 모델과 effort · 다음 시작 프롬프트를 PR 설명 끝과 마지막 답에 적는다. 코드 지도가 바뀌었으면 PLAN.md 2절을 먼저 고친다.

기획과 다르게 해야 할 곳이 보이면 구현 전에 물어본다. 수치만 다르면 측정 결과와 함께 제안한다.
```
