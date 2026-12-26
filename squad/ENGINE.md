# 엔진 설계서 — 판 규칙 · 셈 · 저장 · 데이터

엔진(판 규칙 · 셈 · 저장 · 데이터 · 측정)이 **어떻게 짜여 있고, 새 것을 어디에 어떤 꼴로 넣는지**를 정한다.
무엇을 만드는지는 `STORY.md` · `lore/`가, 할 일과 차례는 `PLAN.md` 0 · 3절이, 남은 일 하나하나의 구현 지시는 [`work/`](work/README.md)(2차)가 정본이다. 1차 지시서는 [`work/done/`](work/done/).
이 문서와 코드가 다르면 코드가 사실이다. 고친 사람이 이 문서를 같은 PR에서 고친다.

> **읽기 전에:** 0 ~ 7절의 저장 · 판 끝 처리(`normalize` · `onFinish` · `winRaid` 등)는 옛 구조 설명이며 그 함수들은 지웠다. 지금 구조는 [엔진 안내](work/base-remaster/wiki/engine.md)와 [AR 상세 설계](work/base-remaster/br-c-functional-analysis/AR-ARCHITECTURE.md)를, 함수가 있는지는 `node squad/tools/wiki.mjs code <이름>`을 본다.

## 0. 한눈에

```
                    ┌──────────── 화면(UX) ─────────────┐
                    │ index.html · *view.js · render.js │   DOM · 캔버스 · 소리
                    └──────────────▲────────────────────┘
                                   │ 읽기 · 엔진 함수 부르기
┌──────────────────────────────────┴───────────────────────────────────┐
│ main.js — 판 흐름(시작 · 끝 · 정산 · 저장 부르기)은 엔진, 화면 열기 · 입력은 UX │
└───────▲──────────────────▲──────────────────▲────────────────────────┘
        │                  │                  │
┌───────┴──────┐  ┌────────┴─────────┐  ┌─────┴──────────────────────────┐
│ core.js      │  │ store.js save.js │  │ 셈 모듈(DOM 없음)               │
│ 판 규칙 · 해시 │  │ 저장 · 모양 고치기 │  │ town mates chronicle guard     │
│ (결정적)      │  │                  │  │ defense insight playlog        │
└───────▲──────┘  └────────▲─────────┘  │ village bond deco send         │
        │                  │            │ quest lab                      │
┌───────┴──────────────────┴────────┐   └─────────────▲──────────────────┘
│ 데이터: roster.js · story.js(글) ·  │─────────────────┘
│ caltable · cyctable · raidtable    │
└────────────────────────────────────┘
```

- **화살표는 한 방향**이다. 셈 모듈은 `core.js` · `store.js` · 데이터를 읽고, 화면을 모른다. `core.js`는 `roster.js`만 읽는다(저장 · 마을을 모른다).
- 셈 모듈끼리는 아래에서 위로만 부른다: `town` ← `mates` · `chronicle` ← `guard` ← `defense` ← `bond` ← `deco` · `quest` ← `send` · `lab` ← `village`(`send`는 `deco`를, `quest`는 `bond`를, `lab`은 `quest`를 부른다). 거꾸로 부르면 순환 import가 생긴다 — 특히 `chronicle`은 `bond`를 부르지 않는다(`bond`가 `chronicle.isSeen`을 부른다). 아래 모듈이 위 모듈의 저장 칸을 읽어야 하면 `store.js`의 작은 읽기 함수(예: `placedN`)를 쓴다.
- **`village.js`(6a-E2)** 가 마을의 하루를 한곳에 묶는다. `main.js`는 `village`의 함수 몇 개만 부르고, 새 기능은 `village` 안에 더한다. 그래서 단계가 늘어도 `main.js`가 커지지 않는다(3절).

## 1. 지키는 것

`PLAN.md` 1절이 정본이다. 엔진이 매일 부딪히는 것만 다시 적는다.

| 약속 | 엔진에서 뜻하는 것 |
|---|---|
| 판 규칙 | `core.js`의 `SIM` · `VERSION`을 바꾸지 않는다. 새 규칙은 새 id · 새 `mode` · **선택 필드**로만. 선택 필드가 없으면 `stateHash`가 그대로(6절) |
| 저장 | 키 `squad.v1`, 필드 **추가만**. `defaults()`에 기본값, `normalize()`에 모양 고치기. 모르는 칸은 버리지 않는다(더 새 탭이 쓴 것) |
| 가진 것 | 별 · 강화 · 레벨 · 성 · 공명 · 주민 · 수비대 · 꾸미기 · 인연 점수는 줄지 않는다 |
| 셈할 수 있으면 저장하지 않는다 | 주민 수 · 마을 단계 · 명부 · 여명의 지도 · 만족도 · 가진 꾸미기(진행으로 얻는 몫)는 저장에서 셈한다. 옛 저장도 처음 여는 순간 그만큼이 선다 |
| DOM 없음 | 셈 모듈은 `document` · `window` · `localStorage`를 쓰지 않는다(`store.js` · `save.js`만 저장소를 안다) |
| 글 | 대사 · 장면 · 한 줄은 `assets/story.js` 한곳. 셈 모듈의 이름(`name`) · 막힌 까닭(`why`) 같은 화면 글은 그 모듈의 데이터에 둔다(`guard.js` · `defense.js` 꼴) |
| 숨은 난수 없음 | 저장을 바꾸는 셈은 저장에서 정해지는 굴림(`hash(VERSION, 이름표, …)`)을 쓴다. 사람이 누르는 뽑기(호출)만 `rnd = Math.random`을 받는다 — 그 확률은 화면에 적는다 |

## 2. 하루의 흐름 — 어디서 무엇을 부르나

| 때 | `main.js` 자리(함수 이름으로 찾는다) | 부르는 것 |
|---|---|---|
| 부팅 · 다른 탭이 저장 | 맨 위 · `storage` 이벤트 | `load` → `normalize` → `syncDefense` → `village.onBoot(d)`(모든 `sync*`를 차례로 — 멱등) |
| 출격 시작 | `begin(L)`(방어전 판은 빼고) | `bumpDay` · `healSortie` · `village.onBegin(d, run)` — `dayDeco` · `daySend` 뒤 인연 단계, 꾸미기 순서로 맞춘다 |
| 캠페인 판 끝 | `finish()` — 정산 · 별 · `recordRoll` · `joinByProgress` 뒤, `save` 앞 | `recordSettle` · `village.bonusCoins` · `syncDefense` · `village.onFinish(d, res)` — 인연(함께 출격) · 현장 의뢰 판정 · 꾸미기 · 만족도. 돌려준 `news`를 결과 화면 · 마을이 쓴다 |
| 원정 판 끝 | `settleEndless`의 `paid` 블록 끝(결과 화면 · 다른 탭 · 다시 시작이 모두 거친다) | `grantBoss` · 신호 · `village.onEndless(d, res)` — 인연 · 여명의 지도 꾸미기 · 연구소 판 밖 몫 |
| 방어전 끝 | `finish()` 첫머리의 방어전 줄 — `raidView.finish(s, run)` 뒤 | `winRaid` · `loseRaid` · `village.onRaid(d, { won, lead })` — 대장 인연 뒤 늘 인연 · 꾸미기 · 기다린 이주민을 맞춘다 |
| 마을을 열 때 | 알림 사슬의 `showTownNews`(장면 · 합류 · 엔딩 · 안내 다음) | `village.townNews(d, 1)` — 쌓인 알림을 하나 꺼내 지운다. `village.newsLeft(d)`가 남은 수를 낸다 |
| 마을 소식을 확인할 때 | 띠의 × · 소식 목록을 열 때(갈 화면이 없는 소식만) · 그 소식의 화면(의뢰 · 파견 · 연구)을 열 때 · 인연 이야기를 본 뒤 | N03 `ack-news` — `br.newsRows(d)`의 token 하나를 확인(`confirm` · `move`)하거나 보여 준 token들만 한 번에 확인(`confirm-rows`)한다. 그 뒤에 온 소식은 남는다. 화면별 대응은 `newsview.newsSeenAt` · `newsReadByList` |
| 알림 점을 그릴 때 | 아래 줄 · 탭 · 동료 이름 · 항목, 결과의 ‘마을로’, 출격 카드 | `alerts.villageAlerts(d, flags)` · `alerts.prepAlerts(d, rows)` — 저장 없이 지금 할 일을 `{ kind: 'event' \| 'growth', path }`로 낸다. 화면은 `alertAt(alerts, ...path)`만 묻는다. 일을 마치면 셈에서 빠져 꺼지고, 열린 기능 화면의 탭과 아래 줄은 저장이 확정될 때마다 `paintMenuAlerts`로 다시 그린다 |
| 광장 · 모닥불 | `talkToVisitor` · `openCamp` | `village.tapPlaza` · `village.answerCamp` — 오른 인연 단계를 바로 알리고 `gain` · `news`를 돌려준다 |
| 원정 출발 | `prepareEndless` | `resForRun` → `opt.res` · `village.labOpt(d)` → `opt.lab` · `opt.dawn = 1`(8-E2b에서 연결) |

- `res`(판 끝에 넘기는 것)는 한 객체로 모은다: `{ mode: 'campaign' | 'endless', won, cycle, L, stars, prevStars, lead, sup: [], paid, s }`(`s` = 끝난 판 상태 — 의뢰 판정이 읽는다). `paid`가 거짓(다른 탭이 이미 정산)이면 `village`는 아무것도 주지 않는다.
- 마을에서 보여 줄 알림은 `d.town.news`(최근 16개, `village.NEWS_MAX`)에 쌓고 `townNews`가 꺼내며 비운다(`defense.takeNews`와 같은 꼴). 화면은 `newsLeft`로 남은 수를 안다. 마을 하루 훅은 `{ news: [...] }`를 돌려주며, 광장 · 모닥불 뒤에도 인연 알림을 함께 돌려준다. 꾸미기는 2026-12-23 사용자 결정으로 알리지 않고 `town.got`에만 기록하며, 이미 쌓인 `deco` 소식은 읽을 때 빠진다(효과는 그대로). 알림 하나는 `{ k: 'bond' | 'joy' | 'mig' | 'fest' | 'send' | 'quest' | 'lab', ... }`(id · 수만) — 화면 글은 `village.newsText(n)`이 그 모듈의 `newsText`로 만든다.
- 캠페인 정산 코인의 덤(보급창 꾸미기 · 만족도 — 7-E1)은 `village.bonusCoins(d, coins)`를 `finish()`가 `recordSettle` 뒤에 더한다(밤 행렬의 B에는 넣지 않는다).

## 3. 모듈 — 맡는 일

**1차 전부터 있던 것**(코드 지도는 `PLAN.md` 2절)

| 모듈 | 맡는 일 | 저장 칸 |
|---|---|---|
| `core.js` | 판 규칙 · 시뮬레이션 · `stateHash` · 방어전 판 · 원정 판 | 없음(판 상태 `s`만) |
| `roster.js` | 판 데이터(대장 · 지원 · 유물 · 탄종 · 지역 · 해금 표) | — |
| `story.js` | 글: 장면 · 말하는 사람 · 녹음 조각 · 명부 풀 · 레벨 카드 한 줄 · 행렬 한 줄 | — |
| `store.js` | `defaults` · `normalize`(모양) · 진행 셈(`prog` · `endedCycles` · `chapterEnds` · `capStage` · `sceneReached`) | 전부 |
| `save.js` | 판 중 저장(이어 하기) · 백업 코드 | `squad.run` |
| `town.js` | 주민 수 · 마을 단계 · 날짜 · 건물 표 · 점 | `town.day` |
| `mates.js` | 동료 · 덱 · 성 · 신호 · 공명 · 호출 | `mates` `deck` `parts` `call` |
| `chronicle.js` | 장면 차례 · 명부 · 기억할 이름 · 첫 출격(#59) | `story` `roll` |
| `guard.js` | 밤 행렬 경보 · 수비대 · 방어 보상 · B · 다음 행렬 · 정찰 패턴 · 특별 기록 목록 | `guard` `raid` |
| `defense.js` | 자동 방어의 확률 · 시설 · 분대 등급 값 · 직접 방어 옵션 | `fort` |

**1차에서 더한 것**(지시서는 `work/done/`)

| 모듈 | 맡는 일 | 저장 칸 | 만든 일 |
|---|---|---|---|
| `village.js` | 마을의 하루 묶음: `onBoot` · `onBegin` · `onFinish` · `onEndless` · `onRaid` · `tapPlaza` · `answerCamp` · `NEWS_MAX` · `newsLeft` · `townNews`. 셈은 하지 않고 아래 모듈을 차례로 부른다 | `town.news` | 6a-E2(#64) · 7-E4 |
| `bond.js` | 인연 점수 · 읽기 전용 `peekBond` · 단계 · 단계 한 줄 · 광장 방문 · 모닥불 · 인연 보상(짝 대사 · 결과 한 줄 · 외침) · 방어전 대장 | `bond` `town.camp` | 6a-E2(#64) · 7-E2(#76) · 7-E4 |
| `deco.js` | 꾸미기(얻는 곳 · 가진 것 · 놓기 · 상점) · 생활 시설 단계 · 만족도 · 이주민 · 축제 · 여명의 지도 · 가게 효과 | `town.place` `town.buy` `town.found` `town.mig` `town.wait` `town.fest` `town.got` `town.joy` | 7-E1(#75) |
| `send.js` | 파견(보내기 · 돌아오기 · 보상 굴림) | `send` | 7-E2(#76) |
| `quest.js` | 2회차 현장 의뢰 판정 · 현장 노트 | `quest` | 8-E1(#65) |
| `lab.js` | 연구소 단계 · 두 갈래 고르기 · 원정 옵션(`opt.lab`) | `lab` | 8-E3(#67) · 8-E4(#82) |

- 판 규칙에 닿은 것은 둘이다: 원정 유물 풀(`opt.dawn` — 8-E2 · 8-E2b)과 연구소(`opt.lab` — 8-E3 · 8-E4). 둘 다 `core.js`의 `newEndless`에 선택 필드로 든다.
- 9-E1(진보스 글 · 엔딩 불꽃)은 `story.js` · `chronicle.js`에 더했다.
- **2차 지시서가 더하는 것**(새 모듈은 없다): `bond.peekBond` · `village.tapPlaza` · `village.answerCamp` · `village.newsLeft` · `deco.placeOpen` · `deco.decoDot` · `send.sendDot`(7-E4), `store.SCAR_MORE` · `defense.setScarMore` · `fort.mark` · `village.scarMore` · `deco.SCAR_NAMES` · `deco.scarList`(7-E3), `guard.raidNext` · `raidScout` · `recList` · `story.GUARD_REC`(6-E2), `core.dawnPick` · `chronicle.dawnBand`(8-E6), `tools/questmap.mjs` · `tools/questbot.mjs`(8-E5).
- 가게 효과 · 파견 칸처럼 아래 모듈의 셈에 꾸미기가 닿는 곳은 그 모듈에 한 줄로 넣는다: `mates.pityOf`(무전탑) · `defense.trainCost`(막사) · `bond`의 숙소 덤 · `mates.isAway`(파견 나간 동료는 덱에 못 넣는다).

## 4. 공통 꼴

새 셈 모듈은 `guard.js` · `defense.js`를 본으로 삼는다. 처음 쓰기 전에 둘을 한 번 읽는다.

1. **머리 주석**: 무엇을 맡는지 · 어떤 저장 칸을 쓰는지 · 판 규칙은 읽기만 한다는 것을 3~6줄로.
2. **수치는 모듈 맨 위 대문자 객체 하나**에 모은다(`GUARD` · `DEF` 꼴 — 예: `BOND` · `DECO` · `SEND` · `QUEST` · `LAB`). 수치마다 `// [초안]` 또는 잰 값의 출처를 단다. 수치를 바꿀 때는 이 객체만 고친다.
3. **저장을 바꾸는 함수**는 `{ ok: true, ... }` 또는 `{ ok: false, why: '화면에 띄울 까닭' }`을 돌려준다. 실패하면 저장을 하나도 바꾸지 않는다(값을 먼저 확인하고 마지막에 쓴다).
4. **`sync*(d)` 함수**(진행에 맞추기)는 멱등이다 — 두 번 불러도 결과가 같고, 바뀐 것이 있으면 `true`. 불러온 뒤 · 판 끝에 부른다.
5. **`*Info(d, …)` 함수**는 화면에 줄 값만 담은 평범한 객체를 돌려준다(저장을 바꾸지 않는다). 화면은 이것만 보고 그린다.
6. **굴림**: 저장을 바꾸는 굴림은 `hash(VERSION, '이름표', 날짜 · id …) >>> 0` ÷ 2³²(`defense.passRoll` 꼴). 그 확률을 `*Info`로 화면에 내준다.
7. **저장 모양**: `store.js`에 `fixXxx(o)`를 두고 `normalize` 맨 끝에서 부른다. 숫자는 `clampInt` · `num`, 모르는 id는 버리고, 모르는 **칸**은 `...o`로 남긴다(`fixFort` 꼴). 기본값은 `defaults()`에 한 줄 주석과 함께.
8. **import 차례**: 아래 모듈만 부른다(0절). 새 모듈이 `village.js`를 부르면 안 된다.
9. **이름**: 파일 · 함수 · 저장 칸은 영어 소문자(`bondLv` · `town.place`), 화면 글은 한국어.

## 5. 저장 스키마

키 `squad.v1`(`SAVE_V = 2` 그대로). ★ = 1차 6a~8단계가 더한 칸(v2.89.0~), ☆ = 2차 지시서가 더하는 칸. 모든 칸은 없을 때 기본값으로 채워진다.

| 칸 | 모양 | 기본 | 고치는 곳 | 맡는 모듈 |
|---|---|---|---|---|
| 진행 | `maxL cur stars best fails cycle endSeen cyc` | 1회차 L1 | `normalize` | store |
| 강화 · 대장 | `upg upgX fin heroes heroX` | 0 | `normalize` | store |
| 원정 | `endless { best bestN runs unl kings rel bestT m5 m10 m20 rtix }` · `supply` · `gun` · `ammo` | 0 | `normalize` | store |
| 동료 | `mates { id: { lv star sig res } }` · `deck { lead sup }` · `parts` · `call` | 진행으로 합류한 동료 | `migrateMates` | mates |
| 이야기 | `story { seen: [] }` · `roll { L: id }` | 옛 저장은 지난 장면을 본 것으로 | `normalize` | chronicle |
| 마을 | `town { day, news, place, buy, found, mig, wait, fest, got?, joy?, camp }` | `{ day: 0 }` 뒤 `fixTown`이 새 칸 채움 | `fixTown`(모르는 칸은 남긴다) | town · village · deco |
| ★ 마을 알림 | `town.news: [{ k, … }]`(최근 8 — 7-E4가 16) | `[]` | `fixTown` | village |
| ★ 꾸미기 | `town.place { 건물id: [꾸미기id] }` · `town.buy { 꾸미기id: 개수 }`(상점) · `town.found { 꾸미기id: 1 }`(파견) | `{}` | `fixTown` | deco |
| ★ 이주민 | `town.mig`(받은 수) · `town.wait`(비상으로 기다리는 수) · `town.fest`(마지막 축제 날) | 0 · 0 · −1 | `fixTown` | deco |
| ★ 알린 것 | `town.got { 꾸미기id: 1 }`(알린 꾸미기) · `town.joy`(알린 만족도 단계) — **없을 수 있다**: 없으면 처음 한 번 지금 것으로 조용히 채운다(옛 저장에서 알림이 쏟아지지 않게) | 없음 | `fixTown` · `deco.syncDeco` | deco |
| ★ 모닥불 | `town.camp`(첫 해금 기준일, 이후 마지막 답한 날) | −1 | `fixTown` · `bond.initCamp` | bond · village |
| 수비대 | `guard`(첫 경보 전 `null`) · `raid` · `fort` | — | `fixGuard` · `fixRaid` · `fixFort` | guard · defense |
| 고장(방어 시설 밖) | `fort.mark: [id]` — `shop` · `quests` · 생활 시설 id. **없을 수 있다**(비면 지운다) · `fort.fixed`가 `SCAR_MORE` id도 받는다 | 없음 | `fixFort` | defense — 7-E3 |
| ★ 인연 | `bond { 동료id: { p 점수, s 본 단계, t 광장을 누른 날, q 들은 모닥불 수 } }` | `{}` | `fixBond` | bond |
| ★ 파견 | `send: [{ id 동료, to 지역 0~5, back 돌아오는 날, at 보낸 날 }]` | `[]` | `fixSend` | send |
| ★ 현장 의뢰 | `quest { L: 1 }`(2회차에서 이룬 레벨) | `{}` | `fixQuest` | quest |
| ★ 연구소 | `lab: ['', '', '', '', '', '']`(단계마다 고른 갈래 id, '' = 아직) | `[]` | `fixLab` | lab |

- **셈하는 것(저장하지 않는다)**: `townPop`(+ ★ 여명의 지도 이주민 · 만족도 이주민 · ★ 의뢰 구조 인원) · `townStage` · `rollOf` · `chapterEnds` · `baseB` · `raidDue` · ★ `bondLv` · ★ `decoOwned`(진행으로 얻은 꾸미기) · ★ `joyInfo`(만족도) · ★ `dawnMap` · ★ `notes`(현장 노트 = `quest` 수) · ★ `labOpen`.
- `STORY.md` 11절의 `bond: { 동료id: 점수 }`는 이 표의 `bond { id: { p, … } }`로 넓혔다. `town.deco`는 `town.buy`(상점에서 산 것)로 이름을 바꾸고, 진행으로 얻는 꾸미기는 셈한다(7-E1).
- 백업 코드(`SQD1.`)는 저장을 통째로 실으니 새 칸도 따라간다. 손대지 않는다.

## 6. 판 규칙과 해시

- 판은 `newGame(level, opt)` · `newEndless(opt)` · `newRaid(opt)`로 만든다. `opt`의 **선택 필드**가 판 상태 `s`에 필드를 만들고, 필드는 **값이 있을 때만** 생긴다.
- `stateHash(s)`는 그 필드가 있을 때만 해시에 넣는다 — 예: `if (s.hero && s.hero.star) h = hash(h, 'star', s.hero.star)`. 그래서 옵션을 안 넘긴 판은 지문이 그대로다.
- 지금 있는 선택 필드: 대장 성 특성 `s.hero.star` · 원정 공명 `s.res` · 방어전 `s.raid` · 최종 강화 `s.endless.fin` · 72절 배움 `s.learn` · 보급품 `s.endless.sup` · 원정 유물 풀 `s.endless.dawn`(8-E2 · 8-E2b) · 연구소 `s.endless.lab`(8-E3). 뒤의 둘은 `opt.build === 2`(개편 판)이고 `unl`이 맞는 판에만 생긴다.
- 2차 지시서는 새 선택 필드를 만들지 않는다. 8-E4는 `opt.lab` 판의 수치만, 8-E6의 `dawnPick`은 읽기만 한다.
- **새 선택 필드마다 시험 둘**: ① 옵션 없이 만든 판 = 지금 지문(이미 있는 고정값 시험이 그대로 통과) ② 옵션을 넣은 판은 지문이 다르고, 같은 옵션 · 같은 시드면 두 번 돌려도 같다.

## 7. 화면 약속 — UX가 부르는 함수

> 오른쪽 칸의 바꾸는 함수는 옛 길이라 대부분 지웠다. 지금은 `assets/app/commands.js`의 명령으로만 바꾼다. 함수가 남아 있는지는 `node squad/tools/wiki.mjs code <이름>`으로 확인한다.

엔진 PR은 이 표의 함수를 만들고, PR '요청' 절에 `@UX`로 어느 화면이 무엇을 부르면 되는지 적는다. 이름이 바뀌면 이 표를 고친다. ☆ = 2차 지시서가 만들 함수(아직 코드에 없다 — 만든 PR이 ☆를 지운다).

| 화면 | 읽기(`*Info`) | 바꾸기(저장) | 지시서 |
|---|---|---|---|
| 마을 알림 | `village.townNews(d)` → `[{ k, … }]` | — | 6a-E2 |
| 광장 방문 | `bond.plazaInfo(d)` → `{ open, day, who: [{ id, spot, line, tapped }] }` | `village.tapPlaza(d, id)` → `{ ok, from, to, line, gain, news }` | 6a-E2 · 7-E4 |
| 동료 숙소 인연 | `bond.bondInfo(d, id)` → `{ id, lv(알린 단계), name, p, next, ready, wait, gains(지금 오르는 길과 점수), perks, lines }` | — | 6a-E2 · 7-E2 · 7-E4 |
| 모닥불 | `bond.campInfo(d)` → `{ open, due, id, q, a: [a1, a2], left }` | `village.answerCamp(d, i)` → `{ ok, reply, big, gain, news }` | 7-E2 · 7-E4 |
| 짝 대사 · 결과 한 줄 · 외침 | `bond.pairLine(d, ids)` · `bond.winLine(d, id)` · `bond.shoutOf(d, id)` | — | 7-E2 |
| 꾸미기 | `deco.decoInfo(d)` → `{ owned: [{ id, name, kind, biome, n, placed, from }], slots, place, shop: { open, why, items }, fx }` | `deco.place(d, bid, id)` · `deco.unplace(d, bid, i)` · `deco.buy(d, id)` | 7-E1 |
| 만족도 · 생활 시설 | `deco.joyInfo(d)` → `{ score, stage, name, next, shops: [{ id, biome, lv, … }], coin, mig, fest }` | — | 7-E1 |
| 여명의 지도 | `deco.dawnMap(d)` → `{ best, kings, mig, lands: [{ biome, name, loops, mon, sp }] }` | — | 7-E1 |
| 무전탑 천장 | `mates.pityOf(d)`(꾸미기로 10 → 9) | — | 7-E1 |
| 파견 | `send.sendInfo(d)` → `{ open, why, slots, out: [{ id, to, back, left }], can: [id], lands: [{ … parts, deco }] }` | `send.dispatch(d, id, to)` | 7-E2 |
| 현장 의뢰 | `quest.questInfo(d, c, L)` → `{ on, shut, done, who, name, text }` · `quest.notesInfo(d)` → `{ n, of, list }` | — (판 끝에 `village`가 판정) | 8-E1 |
| 연구소 | `lab.labInfo(d)` → `{ open, notes, rows: [{ n, need, a, b, pick, can }] }` | `lab.choose(d, n, id)` | 8-E3 |
| 진보스 띠 · 패턴 띠 | `chronicle.bossBand(cycle, L, tag)` → `{ name, kind, title, line }` · `chronicle.patName(cycle, L, k)` | — | 9-E1 |
| 엔딩 불꽃 · 경기장 한 줄 | `chronicle.linesOf(sc, d)`(불꽃 줄을 바꿔 넣는다 — `fireLine(d)`) · `chronicle.arenaLine(cycle, L, tag)` → `{ name, text }` | — | 9-E1 |
| 마을 알림 남은 수 · 건물 점 | `village.newsLeft(d)` · `deco.decoDot(d)` · `send.sendDot(d)` | — | 7-E4 |
| 꾸미기 칸이 열렸나 | `deco.placeOpen(d, bid)`(잠긴 건물은 칸 0) | — | 7-E4 |
| 고장 목록 | `deco.scarList(d)` → `[{ id, name, fac }]` | `defense.repair(d)`(방어 시설 흔적부터) | 7-E3 |
| 다음 밤 행렬 · 정찰 · 수비대 장 | `guard.raidNext(d)` → `{ c, k, L, left, name } \| null` · `guard.raidScout(d, c, k)` → `{ on, pats: [{ k, name, up }] }` · `guard.recList(d)` → `[{ L, k, name, got }]` + `story.GUARD_REC` | — | 6-E2 |
| 구 원정·연구용 여명 몫 · 여명 띠 | `core.dawnPick(s, offer)` → id 또는 `''` (신규 원정 미주입) · `chronicle.dawnBand(seg)` → `{ biome, text }` | — | 8-E6 |

인연 단계 이름 · 단계 한 줄 · 짝 대사 · 결과 한 줄 · 외침은 알린 단계 `s`가 기준이고, 동료 꾸미기만 점수 단계(`bondLv`) 기준이다(이미 가진 꾸미기는 유지한다).

## 8. 시험

자동 시험은 `squad/tests/ar-*/unit.mjs`와 `squad/tests/ux-e/*.mjs`이고 PR마다 모두 돈다. 새 시험은 맡은 폴더의 `unit.mjs`에 넣거나, 파일을 나누면 `unit.mjs`에서 불러온다.

| 보는 것 | 폴더 |
|---|---|
| 전투 규칙 · 결정론 · 이어 하기 | `ar-cd-e01` ~ `ar-cd-e08`, `ar-combat-growth`, `ar-c01-*`, `ar-boss-*` |
| 저장 · 명령 · 재화 · 동료 · 방어전 · 마을 | `ar-p01`, `ar-p02`, `ar-a01`, `ar-m01-m03`, `ar-m02`, `ar-m04`, `ar-m05` |
| 이야기 · 인연 · 알림 | `ar-n01-n03`, `ar-vn-*`, `ar-village-talk` |
| 화면을 이어 조작하는 통합 흐름, 새로고침 · 저장 실패 | `ar-product-flow`, `ar-reload` |
| 화면 셈 · 글 · 그림 · 소리 · 오프라인 목록 | `ar-product-rules` |

- 저장 칸을 더하면 빈 저장의 기본값, 이상한 값(음수 · 모르는 id · 다른 꼴)의 거절, 가진 것이 줄지 않음을 함께 시험한다.
- 돌리는 법은 `AGENTS.md` 6절.

**수동 검증 — 실제 브라우저 저장:** `squad/tests/ar-p01/browser.mjs`는 CI에서 돌지 않는다. 진짜 IndexedDB에서 두 탭 동시 저장, 정산 확정 직전의 저장 중단, 보상 중복 지급 방지, 망가진 저장 복구를 본다. `assets/persistence/`나 정산 경로를 바꾸면 직접 돌리고 결과를 PR에 적는다.

```sh
npm install --prefix /tmp/p01 playwright-core
P01_BROWSER_DEPS=/tmp/p01 CHROMIUM_PATH=<크롬 실행 파일> node squad/tests/ar-p01/browser.mjs
```

`PASS` 두 줄이 나오고 종료 코드가 0이면 통과다.

## 9. 측정

아래는 과거에 잰 기록이다. 도구는 커밋 `fa2ba31e`에서만 돌아간다([보관 안내](archive/README.md)).

| 무엇 | 도구 | 기준 |
|---|---|---|
| 코인 흐름(만족도 정산 보너스) | `tools/coinflow.mjs` | 강화가 `EXPECT`보다 늦어지지 않는다(지금 값과 차이 1 이내) — 7-E1 |
| 원정 유물 풀 | `tools/endless.mjs --pair dawn` | 같은 시드 짝 비교(`ENDGAME.md` 68.2 꼴): 잡은 보스 차이의 평균이 표준오차 2배 안 — 8-E2 −1.42 ± 0.62보스(64시드, 보류) · 8-E2b 0.00 ± 0.00보스(64시드, 기준 통과·연결) |
| 연구소 두 갈래 | `tools/endless.mjs --pair lab:n` | 같은 단계의 두 갈래 짝 차이(1~5단계 — 6단계는 판 밖). 8-E3: 32시드 −0.09±0.97 · +0.25±0.70 · +1.06±1.03 · +0.56±1.06 · +2.47±1.28. 8-E4: 128시드 `m = b−a`; `|m| ≤ max(0.6, 2·se)` — 1~5단계 −0.25±0.33 · −0.39±0.43 · −0.21±0.48 · −0.45±0.51 · +0.66±0.49 (모두 통과, 조정 없음) |
| 의뢰 이룰 거리 | `tools/questmap.mjs`, `tools/questbot.mjs`, `archive/tools/quest-intent.mjs` | 8-E5: 16판 탐색, 적격 후보 독립 64쌍 확인. 8/16(32/64) 이상 승리, 승리 중 달성 25% 이상, 일반 봇 80% 초과 자동 달성 제외(keep/safe 예외); 승률 및 의도적 노트 획득 저하 후보 제외. 전체 keep≤6·대표 목표 충족은 후속 목표(DECISIONS 10절). |

- 차이가 정확히 0 · 표준오차 0이면 통과가 아니라 의심한다(8-E2b — 판이 거의 안 바뀐 것이었다). 표준오차가 기준의 절반보다 크면 시드를 늘린다. 기준을 못 넘으면 기능을 비우지 않는다(`work/README.md` 0절).

봇으로 재는 것은 승률과 도달 구간뿐이다. 재미 · 글맛은 사람이 직접 해 보고 정한다.

## 10. 남은 엔진 일 지도(2차)

1차 지시서 여덟(6a-E2 · 7-E1 · 7-E2 · 8-E1 · 8-E2 · 8-E2b · 8-E3 · 9-E1)은 끝났다 — [`work/done/`](work/done/), 기록은 `PLAN-ARCHIVE.md`. 2차는 2026-12 점검(`PLAN.md` 3.2)에서 찾은 어긋남을 바로잡는다.

| 차례 | 지시서 | 무엇 | 선행 | 판 규칙 | 저장 |
|---|---|---|---|---|---|
| 1 | [`work/7-E4.md`](work/7-E4.md) | 인연 · 알림 이음새 · 잠긴 건물 칸 · 장 끝 띠 · 건물 점 | — | 그대로 | 그대로(알림 길이만 16) |
| 2 | [`work/7-E3.md`](work/7-E3.md) | 고장을 생활 시설 · 상점 · 게시판으로 | 7-E4 | 그대로 | ☆ `fort.mark` |
| 3 | [`work/6-E2.md`](work/6-E2.md) | 다음 행렬 · 정찰 패턴 · 명부 수비대 장 | 7-E3 | 그대로(판을 만들어 읽기만) | 그대로 |
| 4 | [`work/8-E4.md`](work/8-E4.md) | 연구소 버그 · 128시드 다시 재기 · 갈래 사다리 | 6-E2 | `opt.lab` 수치만 | 그대로 |
| 5 | [`work/8-E6.md`](work/8-E6.md) | 새벽 몫 표시 · 보스 처치 새벽 띠(D2) | 8-E4 | 그대로(읽기만) | 그대로 |
| 6 | [`work/X-E3.md`](work/X-E3.md) | `README.md` · `DESIGN.md` · `STORY.md` 낡은 줄 | 8-E6 | — | — |
| 따로 | [`work/8-E5.md`](work/8-E5.md) | 현장 의뢰 다시 짜기(D6 — Opus 세션) | — | 그대로 | 그대로 |

1~6은 한 세션에서 차례로, 8-E5는 따로 나란히. 실행하는 법과 멈출 때는 [`work/README.md`](work/README.md).

### D8 고정 전선 (10-E6, opt-in)

`newRaid({ ...opt, fixedFront: true })`는 직접 방어에서 `s.raid.front`를 만든다. `s.squad.z = 0`, `vz = 0`을 유지하고 기존 적 배치를 시간별 대기열로 전환하여 고정 상단에서 등장·진격한다. `lineZ`를 통과한 적도 기존 병력 손실/바리케이드/방탄으로 처리한다. 전진 게이트·길 함정은 후보에서 제외했고 기존 배치의 적 구성·판 길이는 유지하되 체력은 기본 수비대 DPS 기준 별도 후보 예산(웨이브 12~30초, 우두머리 6~8초)으로 재산정한다. 플레이어의 실제 강화 수준에 따라 적 체력이 증가하지 않는다. Test B 독립 검증에서 36/36 후보(31 Node, 5 기존 V8)와 36/36 legacy 비교를 확보했다. N400 시드 777777..778176, sloppy0.1, 승률 70~85%·승리 시간 중앙값 30~45초. 그때의 후보 값은 2026-12-26 마을 방어 개편에서 `raidtable.js`의 `front`(적 체력 wave · 우두머리 체력 boss · 적 공격 bite)로 다시 맞췄고, 옛 증거는 [#117 최종 댓글](https://github.com/Ssuuks/Webpages/pull/117#issuecomment-7506558825) 및 `tools/raidfront-verified-36.json`에 보존한다. 1·2장 12행렬만 맞췄고 그 밖의 장은 마지막 장의 줄을 쓴다. 실제 런타임 일치 및 필수 독립 회귀 확인 전 기본 활성화하지 않는다. 기존 표 덮어쓰기 금지. 저장 스키마·캠페인/원정/수리는 변경하지 않는다.

## 전투 성장 V3: CG-01·02 집계 기반

V3의 승인 방향은 **서사 진행을 막지 않는 전투**다. 성장으로 이전 판이 쉬워지는 것은 정상이다. 거리·적 수·함정 등으로 판의 성격을 먼저 구분하고, 시뮬레이션으로 진행 차단·급상승·심각한 조합 독점만 우선 보정한다. P01 우선이며 115판 정밀 밸런싱은 선행 조건이 아니다.

- [`battle/growth.js`](assets/battle/growth.js)의 목표값: 본대 `N`, 특수병 `P × (30% + 10% × (L−1)) × 병과 계수`, 대장만 역할별 기본 공격 예산을 가진다. 운영형 `20%N`, 공격형 `9%N + 9%P`, 방어형 `4%N + 12%P`. 공격형은 유효 처치 100회, 방어형은 전진 10m마다 +5%p, 둘 다 +100% 상한. 문턱과 단계 폭은 모드별 표 `GROWTH_PACE`/`growthPace(config.mode.kind)`가 정한다: 캠페인은 5처치 또는 100m마다 +10%(v2.118.0, CD-BAL §3.7), 무한모드와 그 밖은 위 값. 상한은 모두 +100%(`MAX_GROWTH_BONUS_PCT`, 단계 수 `maxGrowthStep(pace)`). 으뜸은 방어형, 딸깍은 운영형이다(2026-12-22). 의무병은 DPS 대상 아님. 출격 전 강화는 성장 문턱·상한을 바꾸지 않는다.
- [BR 런타임](assets/battle/runtime.js)은 원래 배치된 적·보스에 대한 아군의 확정 처치(시설 포함)를 집계한다. 소환·분열·장애물·단순 퇴장은 합산하지 않는다. 집계와 기존 기록의 경계를 유지한다. 거리는 절대 전방 최고점의 순증을 mm로 환산한다. 좌우 이동·정지·후퇴 후 재통과는 적립하지 않는다.
- 새 캠페인 출격은 초기화한다. 무한 구간 전환은 기존 생존 병력으로 구간 최고 병력을 초기화하고 유효 처치·누적 거리는 유지한다. 체크포인트 v6과 BR 전투 다이제스트에 원천 상태를 넣는다. CG-01·02 집계가 기본 출격에서도 진행되므로 BR 다이제스트는 v5와 달라지는 승인된 구조 변경이다. `core.js`의 제품 고정 `stateHash`, 기본 피해·승패·정산과는 별도다. v5 전투 재개는 기존 병력과 판을 보존하되, 확인할 수 없는 과거 성장과 기존 활성 적 출처는 역산하지 않는다. 영구 저장·진행 저장 스키마는 바꾸지 않는다.
- 캠페인·무한 어댑터의 `growth()`는 읽기 전용이다. CG-03·04는 1장(L1~115)·2장(L1~90) 본편 출격(`GROWTH_V3_CAMPAIGN_END`, v2.127.0. 그 전에는 1장 L1~35)에서 피해와 적 HP를 함께 연결한다(P01은 v2.117.0, P02는 v2.118.0부터 새 출격 기본, 이전에는 명시적 검수 출격만). 진행 중 저장(체크포인트)은 저장 당시 V3 여부를 그대로 이어 가고, 학습·순찰·마을 방어전은 기존 수치를 유지한다. 본대·특수병의 예산은 기본 주기×발사/버스트/펄스×계수로 분배하고 발사 속도 강화는 분모에 넣지 않는다. 본대 공격 예산은 무탄 기본 발사로 정규화하고, 탄종 프로필 고유 계수·관통·부가효과는 보존한다(예: 기관단총 관통탄 프로필의 기본 피해 예산 대비 0.96배). 적 HP 환산의 기준 무기는 현재 장착이 아니라 분대 카탈로그의 기본 무기다. 대장은 기본 공격 슬롯에만 신규 예산을 넣고 스킬·지원·의무병의 기존 수치는 유지한다. 적·보스 HP와 저지 피해 문턱은 판의 고정 B로 환산한다. 현재 BR의 접촉 피해는 적 HP와 별개인 병력 손실 입력이므로 별도로 곱하지 않는다. [캠페인 검수판 데이터](assets/c1.js)의 L8·9·11에만 초반 적 간격과 첫 양수 증원을 조정하고, L11은 길어진 보스전의 체력만 보정한다. v2.117.0부터 P01 1회차 새 캠페인 출격의 기본값이다. CG-05·06은 새 무한모드 출격(v2.117.0부터 기본, 이어하기는 체크포인트 그대로)에서 V3 카드/합산을 적용하고, 캠페인·무한 검수판에서 같은 HUD 투영값을 사용한다. 무한 검수의 B=100은 출격 병력과 별개인 잠정 환산 기준이다. 유물 전용 보상 차례는 기존과 같다. 일반 제안은 성장 카드를 내며, 잘못 섞인 유물 항목이 이를 대체하지 않는다. 본대·대장 카드 수는 BR이 한 곳에서 저장하고 보스 후 선택 트랜잭션으로 갱신한다. 카드 화면에 들어갈 때 보급으로 달라진 구간 최고값까지 같은 트랜잭션에서 동기화한 뒤 저장한다. HUD 강조는 엔진의 문턱 통과 이벤트만 소비하므로 복원 시 반복하지 않는다. CG-05·06은 카드·HUD, CG-07은 기존 헤드리스 실행기 기반 스테이지 검증을 맡는다. 마을 방어전 플레이 규칙은 그대로다.

### 본대 새 병종 등장 · 일시 화력 · 시험값

새 캠페인·무한 출격에서 해당 출격의 최고 병력이 처음 100/500/1000명에 도달할 때 기관총병/트랙터/전차 등장 연출과 함께 각각 본대 공격 피해 +20%(4초), +30%(5초), +50%(6초). 지속 시간은 2026-12-23 사용자 결정으로 2·3·4초에서 늘렸고(v2.129.4), 발동 조건과 세기는 그대로다. 줄어든 시간으로 저장된 체크포인트는 남은 시간을 그대로 이어 간다. 강화 중 표시는 `timedMods`의 남은 시간만 읽는다: 금빛 탄(전차 포탄 포함)·발밑 고리(남은 시간만큼 이어짐)·불티는 `render.js`의 `troopBoost`·`drawTroopBoost`, 등장 나팔과 강화 사격음은 `audio.js`의 `promote`·`boostShot`이며 피해·판정에 관여하지 않는다. 화면의 병종도 현재 병력 기준으로 같은 문턱에서 처음 보인다. 출발 병력에는 연출·강화가 발동하지 않고 손실 뒤 회복해도 반복하지 않는다. 한 번에 건너뛴 경우 최고 단계만 적용하며, 더 높은 단계는 기존 효과를 교체한다. 영웅·특수병 및 방어전, 기존 체크포인트로 시작한 출격에는 새 규칙을 소급하지 않는다. 계산은 전투 틱을 써서 일시정지, 무한 구간 전환 및 이어하기에도 남은 시간이 같다. 제품 확정 수치는 별도 검증 후 결정한다.

### CG-07 맵 후보 검증

[combat-growth-sim.mjs](tools/combat-growth-sim.mjs)는 고정 시드와 복제된 맵 입력을 제품 캠페인 세션에 전달한다. 별도 전투 엔진이나 제품 저장·해금 쓰기는 없다.

- `node squad/tools/combat-growth-sim.mjs --require-clear`: 같은 시드·정책·편성의 원본과 오프라인 실험 3개(T4/L4, T1/L12, 단축 대조/L14)를 비교한다. 이 배치는 #575 본편 유형 배정이 아니다. L14 단축 샘플은 T2 검증이 아니다. T2 레시피는 같은 대조판보다 길고 거리 외 변수는 유지해야 한다. 보스·합류·튜토리얼 앵커는 후보 생성에서 제외한다. `--strict`는 호환 별칭이며 종료 코드는 후보 승리만 검사한다. 성장·밸런스·출시 판정은 별도다.
- `node squad/tools/combat-growth-sim.mjs trials.json`: 거리/적 수·밀도·정예 비중/함정·게이트·보스 HP와 편성/조작 정책을 분리한다. 미해금 편성·사전 강화는 `loadout.experimental`로 표시한다. `--recipes`는 시뮬레이션 없이 고정 레시피만 출력한다.
- 주행과 보스전 시간, 패배 원인·위치, 별, 구간 최고 병력·유효 처치·절대 거리·성장, 실제 적 대상 직접 피해 기여, 회복과 돌진 저지 횟수를 출력한다. 제어 기여 전체와 실제 서사 해금은 측정하지 않는다. 승리는 엔진 진행 신호이지 맵 개편 승인이나 조합 균형 증거가 아니다.
- `foeTrace`는 원본 적·보스·소환·분열을 나누고, 확정 처치·접촉 소모·통과 퇴장(생성 전 포함)·보스/구간 전환 정리를 집계한다. 해소되지 않은 원본 적 수, 편성 전체와 처치자별 성장 크레딧, 영웅 직접 처치 시점의 공격자→피격점 거리 범위를 별도로 표시한다. 거리값은 모든 타격·유효 사거리의 검증이 아니다. 관측은 검수 세션에만 켜고 저장·상태 해시·기본 제품 큐는 그대로다.
- P01 예비 실행에서 대표 세 판은 기본 편성으로 승리했다. 장거리 후보의 방어형 실험은 +95%까지 갔지만, 120마리를 배치한 T1에서도 공격형 100처치 문턱을 넘지 못했다. 후보 T1의 성장 역할 적합성과 실제 조작·맵 시인성은 보류한다. 전진 거리/처치 단위·문턱을 조용히 고치거나 후보를 본편에 연결하지 않는다.

#### 스테이지 제작기
[제작기](tools/combat-stage-recipes.mjs)는 **레시피 → 생성 → 비교 → 승인 → 본편 경로 데이터 내보내기**를 한 흐름으로 처리한다. 모든 판은 기존 보스로 끝나고, 바뀌는 것은 보스까지 가는 길(거리·적 배치·간격·수·함정·게이트·증원)뿐이다. 스테이지 ID·보스·서사·합류·해금은 경로 필드가 아니다. 적의 체력·공격·속도·행동은 공통 적 설정을 그대로 쓰며 판별로 바꾸지 않는다. 다음 판은 엔진 코드 수정 없이 [본편 계획](tools/stage-plans/p01.json)에 행을 추가해 같은 흐름으로 만든다.

1. **레시피**: 행마다 후보 `id`, `stageId`, `storyGoal`, 유형(`type` T0~T5)과 변수, 경로 레버(`route`), 적용 범위(`scope`)를 적는다. 한 판에 후보 여러 개를 둘 수 있다. 서사 목표는 검수 메모이며 조건·대사를 바꾸지 않는다.
   - 유형은 구조(T1 물량, T2 장거리, T3 함정, T4 증원)를 고른다. T2는 원판보다 길어야 하고, T3·T5는 원래 판에 필요한 함정·정예 템플릿이 없으면 거절한다. P01 일반 판에는 T5용 정예 템플릿이 없다.
   - 대상은 V3 캠페인 1장(L1~115)이다. 계획 파일은 [P01](tools/stage-plans/p01.json) · [P02](tools/stage-plans/p02.json) · [P03~P06 V3 보정](tools/stage-plans/c01-v3.json)이고, 본편 경로 데이터는 이 순서로 내보낸 결과와 같아야 한다.
   - 지문은 생성된 길의 모든 숫자를 그대로 비교한다(허용 오차 없음). JS 엔진마다 `Math.pow`의 끝자리가 달라 `step`이 흔들리던 문제는 값을 만드는 `core.js` `makeCell`에서 소수 6자리로 고정해 없앴다(v2.127.0). 생성기에 새 무리수 계산을 넣으면 같은 방식으로 고정한다. `ar-cd-bal`의 platform-math 시험이 수학 함수 끝자리를 흔들어 205판과 승인 경로를 확인한다.
   - 경로 레버는 모든 V3 캠페인 판에 쓸 수 있다. `opening {before,start,spacing}`은 `before` m 앞 첫 파동을 `start` m부터 `spacing` m 간격으로 다시 놓고, `firstSupply {value}`는 첫 양수 증원 게이트를 `value`로 올린다. `moveSupply {from,z}`는 `from` m에 작성된 양수 증원 게이트 줄을 값 그대로 `z` m로 당긴다(앞 줄과 보스 구역에서 24m 이상). 다음 파동·보스 구역과 겹치면 거절한다.
   - P01 L1–3, L5, L10, L15와 P02 L20, L25, L30, L35(네임드·지역 대왕)는 튜토리얼·서사 보호판이라 유형·난이도는 T0/original로 고정한다. 경로 레버만 허용한다.
   - `difficultyProfiles`(적·보스 HP 배율)는 비교용 미리보기다. 내보내기는 거절한다.
2. **생성**: 같은 계획 파일이면 같은 후보가 나온다. `seed`는 생성에만 쓰고 전투 시드는 본편 판 시드로 고정해 원본과 후보를 같은 조건에서 비교한다. `routed`는 후보 길의 지문, 승인값 `candidateId`는 길 지문과 적용 범위(`scope`)를 묶은 값이라 범위를 바꾸면 새 후보가 된다.
3. **비교** (`--check` JSON, `--matrix` 표): 원본(현재 본편 경로)과 후보를 **같은 제품 읽기 경로**(`mainStoryLevel`)로 같은 판·시드·조작(욕심 봇)에서 돌린다. 편성은 기존 진행 데이터에서 정한 표준 세 가지다. 영웅별·세부 조합은 후속이다.
   - 유리: `upgCap(L)` 강화(그 진행에서 살 수 있는 최대), 뭉치는 지역 영웅 상한(`heroCap`) 레벨
   - 평범: `expectAt(L)` 기대 강화, 뭉치 기대 레벨(최소 Lv1)
   - 불리: 무강화(시작 12, 화력 0), 뭉치 Lv1. L1은 대장 없음.
   결과는 후보별 원본→후보의 별(★1~3·패), 남은 병력, 최저 병력과 유형 × 편성 별 분포다. 실행이 후보 길을 실제로 읽지 않은 조건(예: `growthV3` 길을 V3 끔으로 비교)은 결과 대신 `후보 미적용`으로 표시하고 분포에서도 따로 센다. 기본은 V3 켬(`growthV3`)이며 계획 파일에서 끌 수 있다. 도구 결과는 난이도나 출시 승인이 아니다.
4. **승인**: 검수자가 결과를 본 뒤 계획 행에 `approved: "<candidateId>"`를 적는다. 다시 생성한 후보의 길이나 적용 범위가 다르면 내보내기가 거절되어 재승인이 필요하다.
5. **내보내기** (`--export`, 미리보기 `--export-dry`): 승인 행만 [본편 경로 데이터](assets/battle/stage-routes.js)에 쓴다. v2.133.0부터 1장 본편은 생성기 길이라 여기 등록해도 제품에 나오지 않는다. 이미 승인된 판을 다른 후보로 바꾸려면 `replace: true`, 내리려면 `{stageId, retire: true}`. 승인하지 않은 행·미리보기 후보·적 수치가 바뀐 후보·보스 HP 변경은 쓰지 않는다. 이 파일은 생성물이라 직접 고치지 않는다.

본편은 같은 함수로 읽는다. [캠페인 세션](assets/battle/campaign-session.js)의 `mainStoryLevel`은 1회차 캠페인 출격에서 판 지문(`base`)이 같을 때만 경로를 적용하고, 화면(main.js)과 전투가 같은 결과를 받는다. 생성 기준이 바뀌면 지문이 달라져 경로를 적용하지 않고 시험이 실패한다. 데이터의 `scope`만 고쳐 승인값과 맞지 않는 경로도 읽지 않는다. 적용한 결과의 지문이 승인한 길(`routed`)과 다르면(승인 뒤 데이터 수정) 적용하지 않고, 내보내기도 최종 표 전체를 같은 방식으로 다시 확인해 거절한다. 한 계획에서 같은 판을 내리기와 승인으로 함께 넣으면 거절한다(교체는 `replace:true`). `scope: growthV3` 경로는 V3 출격에서만, `all`은 모든 1회차 본편 출격에서 읽는다. v2.117.0부터 P01 1회차 새 출격은 V3이므로 L10·L14 경로도 일반 출격에 적용된다(V3로 시작하지 않은 체크포인트 이어하기는 제외). 기존 CG-04 L8·9·11 검수판 시작 보정은 별도 데이터로 그대로 두었다.

- `node squad/tools/combat-stage-recipes.mjs squad/tools/stage-plans/p01.json --matrix`
- `node squad/tools/combat-stage-recipes.mjs squad/tools/stage-plans/p01.json --export`
- 검수: `node --test squad/tests/ar-combat-growth/{recipe-input,cutover,stage-sim}.mjs`. 계획 파일과 커밋된 경로 데이터의 일치, 지문 최신성, 범위 밖 출격 불변을 검사한다.

## 적 추적 AI: CD-BAL AI P0·P1

[CD-BAL 전체 설계](work/combat-design/CD-BAL-DESIGN.md) 1단계. 적 체력·공격력·접촉 손실·출현 수는 바꾸지 않고 움직임만 복원한다.

- 데이터: [`catalog/battle-foes.js`](assets/catalog/battle-foes.js)의 `PURSUIT` 표 한 곳. 걸어오는 근접·지원 적 13종이 행동 유형(완만 접근·측면 질주·거구 압박·자폭 추적·방패 전방·혼합·느린 수레·호위)을 참조한다. 스키마는 `bfoe.steer`(`speed`·`distance`·`react`·`flank`·`rush`·`escort`·`spread`).
- 실행: [`battle/foes.js`](assets/battle/foes.js) `moveFoes`/`steerX`. 반응 지연은 분대의 현재 `vx`로 `react`초 전 위치를 역산해 조준한다. 새 속도·기억 상태를 저장하지 않는다. 호위·군집 분리는 틱 시작 위치 스냅숏을 읽어 목록 순서와 무관하다. 난수 없음.
- 모드 기본값: `config.mode.pursuit`(0~1.5)가 좌우 추적 배수다. 캠페인·학습·순찰과 무한 0.7, 방어/수리 1(`PURSUIT_MODE_SCALE`). 없으면 1. 무한 1은 첫 보스 전멸을 늘려(피하지 않는 봇 48판 중 7→13) 적 수치 단계까지 0.7로 둔다.
- 보스 소환 줄(`origin: 'summon'`)은 빈칸으로 피하는 패턴이라 추적하지 않는다. 분열로 생긴 적은 추적한다.
- 검증: [`tests/ar-bt-ai/unit.mjs`](tests/ar-bt-ai/unit.mjs). 같은 시드 전후 측정은 PR 본문과 설계 문서 §3.4.

## V3 무한모드 첫 보스·추적·적 공격력: CD-BAL 3·4단계 (v2.116.0)

범위: `makeEndlessProduct({growthV3:true})`로 만든 V3 성장 무한모드. v2.117.0부터 새 무한 출격의 기본값이다(아래 절). V3가 아닌 판(이전 버전에서 시작한 이어하기)·캠페인·방어는 바뀌지 않는다.

- 첫 보스: `endless-product.js` `arenaOf`가 V3 판의 1구간 보스 체력을 `ENDLESS.bossFirstV3`(0.7) ÷ `bossMul0`(0.85)배로 낸다. 생성기(`core.js` 보스 체력 식)와 2구간부터의 보스는 그대로.
- 추적: V3 판의 `config.mode.pursuit` = `PURSUIT_MODE_SCALE.endlessV3`(1). V3가 아니면 `endless`(0.7).
- 공격력: [`catalog/battle-foes.js`](assets/catalog/battle-foes.js) `ENDLESS_ATTACK_GROWTH`(`share` 0.07·`base` 3·`from` 2)와 `endlessAttackMul(seg, ref, g, gradeMul)`. `stageOf`가 V3 판의 구간 StageSpec 적 줄마다 `attack = 카탈로그 공격력 × 배수`를 넣는다(BR `admitEncounter`가 받는 기존 필드). 기준 병력 `ref = min(구간 시작 병력, trimT(k))`, `trimT(k)` = 정비 상한 4 × B(k). 정예·대왕 구간은 `endlessAttackGrade(k)` = 1 ÷ (`ENDLESS.threat` × `ENDLESS.wave`)를 곱한다(정예 0.79, 대왕 0.59 — v2.117.0). 이 두 배수는 이미 적 체력·물량을 키우므로 공격력 성장에서 한 번 더 키우지 않는다. 새 저장 필드·새 BR 규칙 없음.
- 시험 주소: `?v3=1` 표준 출격(64명·화력 10)은 **Test Lab 메모리 프로필**(`testlab/town.html?endless=1&unl=3&v3=1`)에서만 열린다(v2.117.0). 저장 포트가 `ISOLATED_PROFILE`을 내보내고(제품 `app/product.js` false, `testlab/town.js` true), `main.js`의 `endlessV3Test`는 false인 제품 페이지에서 주소를 무시한다. 시험판의 체크포인트·이어하기·정산(코인·최고 기록)은 그 탭의 메모리 앱에만 남고 제품 IndexedDB·localStorage는 바뀌지 않는다([`dev/foe-ai/v3-isolation-smoke.mjs`](dev/foe-ai/v3-isolation-smoke.mjs)).
- 아직 카탈로그 값: 분열 자식·보스 소환·죽음 이벤트 피해.
- 검증: [`tests/ar-cd-bal/unit.mjs`](tests/ar-cd-bal/unit.mjs). 같은 시드 측정은 [설계 문서](work/combat-design/CD-BAL-DESIGN.md) §3.5.

## V3 제품 기본값과 프리셋 밸런스: CD-BAL 5단계 (v2.117.0)

적용 범위는 **1장·2장 본편의 새 출격과 새 무한모드 출격**이다(v2.127.0부터. 그 전에는 1장 L1~35). 같은 전투 데이터로 저장한 체크포인트는 저장된 `config.mode.growthV3` 유무를 그대로 이어 간다. 이 버전은 전투 데이터(으뜸 충격탄 단계, 딸깍 병력 보너스)가 바뀌어, 이전 버전에서 하던 전투(캠페인·무한모드)는 `contentIdentity`가 달라 이어지지 않는다. 앱은 그 판만 정리하고 처음부터 다시 하게 안내한다. 학습·순찰, 마을 방어전은 기존 전투 규칙이다.

- 출격 결정: [`mode/campaign.js`](assets/mode/campaign.js) `campaignGrowthV3({cycle,kind,L})` — `kind`가 `campaign`이고 [`c1.js`](assets/c1.js) `growthV3Stage(L,cycle)`(`GROWTH_V3_CAMPAIGN_END` = `{1:115, 2:90}`)이 참일 때만 참. `campaignLaunchOptions`가 이 값을 넣고, `main.js`는 체크포인트 이어하기면 저장 값(`checkpoint.battle.config.mode.growthV3` 유무)을 쓴다. 무한모드는 체크포인트가 없을 때만 `makeEndlessProduct({growthV3:true})`.
- 캠페인 기준: `growthV3 = max(1, round(level.par × GROWTH_CAMPAIGN_REFERENCE))`(v2.118.0부터 `par`는 150까지만 읽음 — 아래 '캠페인 성장 기준'), `GROWTH_CAMPAIGN_REFERENCE` 0.7([`campaign-session.js`](assets/battle/campaign-session.js)). 적 체력 환산 배수 `encounterHpScale`은 `GROWTH_ENCOUNTER_MAX`(1) 이하로 자른다([`forces.js`](assets/battle/forces.js) · [`runtime.js`](assets/battle/runtime.js)). V3 본대 화력(N에 비례)은 기존(√N 근사)보다 적은 병력에서 약해서, 환산이 1을 넘으면 작성된 적 체력보다 커진다(L13 20 → 2,249). 상한 1은 작성된 체력을 넘지 않게 하고, 기준 0.7은 실수 있는 플레이에서 보스 전 병력 부족을 줄인다.
- 게이트·장애물 환산: `field.js`가 쏴서 올리는 게이트의 피해당 증가(`shot.per`)와 장애물(벽 등) 체력에도 같은 `encounterHpScale`을 곱한다. 적만 환산하고 게이트·장애물은 그대로 두면 V3 무한모드(0.42배)에서 상대적으로 너무 단단했다.
- 본대 총 보정: [`growth.js`](assets/battle/growth.js) `BODY_WEAPON_TUNING`(`bweapon:rifle` 연사 0.92, `bweapon:shotgun` 위력 1.2·관통 몫 `bodies` 1.4)와 `bodyWeaponTuning(id)`. `forces.js` `desired()`가 본대의 실제 발사 속도에 `rate`, 한 발 위력에 `power / bodies`를 곱하며(`attackForDps`는 한 발이 한 명을 맞힌다고 보므로 스스로 관통하는 총만 나눈다. 관통탄은 나누지 않는다) V3 여부·모드로 갈라지지 않는다. 캠페인 출격은 `campaignLaunchOptions`의 `weapon`으로 고른 총을 받는다(없으면 기관단총).
- 탄종 수치: [`combat-tuning.js`](assets/catalog/combat-tuning.js) `AMMO_LIVE`(탄종마다 기본·1차·2차 진화 세 줄). `battle-allies.js`와 `battle-variants.js`가 이 표로 효과를 만들고 화면 글은 `ammoLiveText`가 만든다. 작렬·전격·부식 효과는 기본 공격력(`atk`)을 읽고 총알 계수는 읽지 않으므로 `ammoLiveText(id,tier,gun)`이 `GUN_ROUND`로 나눠 지금 총 기준으로 적는다. 전격 2차의 `arcs`는 파동 도형의 `maxTargets`다(전에는 시전 횟수 제한에만 걸려 한 번에 8마리까지 맞았다). 구 규칙 자료 `AMMO_NUM`은 보관 oracle만 읽는다. 빙결탄은 모든 적의 약한 감속(`ally-frost`)과 일반 적 전용 강한 감속(`ally-frost-deep`)을 같은 그룹에 넣어 강한 쪽만 적용한다. 이슬의 독과 안개는 별도 효과라 탄종 수치에 따라 바뀌지 않는다.
- 총 상성: 고른 산탄총·소총은 `l2attack:body-shotgun`·`body-rifle`을 쓴다. 영웅과 전격이 쓰는 `shotgun`·`rifle` 행은 총 조정과 무관하다. 상성 행의 선택 필드 `labels`(`[{label, value}]`)는 그 표식이 붙은 표적에 방어 유형 대신 쓰는 값이다. 두 총의 `boss` 값이 여기 있어 거구 상성이 보스전을 정하지 않는다. 엔진은 표식 이름을 비교하지 않고 표에서 찾기만 한다.
- 맵 유형: [`mode/map-types.js`](assets/mode/map-types.js) `mapRecipe`(유형+변수+seed) → `mapPlan`(배치표) → `buildMap`(레벨). 순수 함수이고 엔진 상태를 읽지 않는다. 2장 판은 [`c02-balance.js`](assets/mode/c02-balance.js) `C02_MAP_TYPES`에 유형·seed·기준 병력·적 체력만 적으면 `prepareC02CampaignLevel`이 만든다. `buildMap`의 `pace`(적 전진 속도 배수)와 `pursuit`(옆 추적 강도, 없으면 모드 기본값)는 판의 길 데이터이며 전투 규칙은 그대로다. 체력은 V3 환산(`MAP_HP_SCALE`)을 되돌려 쓰며 시험이 엔진 값과 비교한다. 유불리 확인은 `node squad/tools/map-type-check.mjs`.
- 1장 배치(v2.136.0): [`mode/c01-campaign.js`](assets/mode/c01-campaign.js) `prepareC01CampaignLevel(L)`이 115판 모두 `buildMap`으로 만든다. 병력 곡선 `C01_TROOPS`, 첫 등장 판 `C01_FIRST`, 이야기 판 `C01_SCENES`, 특수 판 난이도 `STORY_TOUGH`, 정착 뒤 적의 속도·추적·머릿수·체력(`FOE_PACE`·`FOE_CROWD`·`FOE_HP`), 위험물에 따른 체력 완화 `TRAP_EASE`, 보스 시간 `BOSS_SECS`가 데이터의 전부다. 등급은 `core.js` `stageTag`(지역 대장 판 = 어려움)를 화면·정산·전투가 함께 읽고, `levelTag`는 2장이 빌려 쓰는 옛 길 생성용으로 남는다. 카드의 첫 등장 안내는 `c01News(L)`가 `C01_FIRST`에서 만든다. 판별 엔진 분기는 없다. 화면·전투·Test Lab이 같은 함수를 읽는다. `mainStoryLevel`은 `level.mapType`이 있는 길을 그대로 통과시키므로 1장 본편은 `STAGE_ROUTES`·`C1_BOSS_HP`·P01 첫 증원 보정을 읽지 않는다(표는 제작 도구와 회귀 시험용으로 남아 있다).
- 체력바: [`render.js`](assets/render.js) `drawFoe`가 거구·독침·정예의 바를 `foeBars`에 모으고, 길 위 그림을 다 그린 뒤 `drawFoeBars`가 얹는다.
- 영웅 기본 공격 계수: [`growth.js`](assets/battle/growth.js) `HERO_DAMAGE_COEFFICIENTS`(`bhero:fox` 1.5, `bhero:nabi` 1.5, `bhero:newt` 2, `bhero:puppy` 0.4 — 2026-12-22 하향, 전에는 1.5)와 `heroDamageCoefficient(id)`. `forces.js`가 V3 영웅 기본 공격 목표(`heroDps × 등급 × 계수`)에만 곱한다. CG-01 `heroDps` 식과 스킬·지원 수치는 그대로다. 근접(모루 4m·영차 5m)·저격(나비)·앞 장애물 우선(짤랑 `clearFront`) 기본 공격이 같은 예산에서 적에게 덜 들어가는 몫을 보정한다.
- 같은 틱 보상 상자: 무한 세션([`endless-session.js`](assets/battle/endless-session.js))은 한 틱에 상자가 둘 이상 열리면 첫 상자만 훅에서 처리하고 나머지는 `b.step` 뒤 `claimReward` 명령으로 차례로 청구한다. 이전에는 둘째 상자가 `unknown-mod`로 거절돼 판이 '기록 저장 안 됨'으로 멈췄다. 청구 실패는 여전히 원장 미기록 오류로 멈춘다.
- 캠페인 성장 기준(v2.118.0, CD-BAL 6단계):
  - 범위(v2.127.0): 출격 결정과 런타임 `config.mode.growthV3` 검증이 같은 `growthV3Stage`를 쓴다.
  - 보스 체력(v2.127.0): 보스도 길 위 적과 같은 환산(`encounterHpScale`)을 쓰고, 그 위의 판별 배수는 표 하나뿐이다 — 1장 [`c1.js`](assets/c1.js) `C1_BOSS_HP`(v2.133.0부터 1장 본편은 생성기 길의 `BOSS_SECS`를 쓰고 이 표를 읽지 않는다), 2장 [`c02-balance.js`](assets/mode/c02-balance.js) `C02_BOSS_HP`. 보스 전용 환산 기준을 따로 두지 않는다(두 보정이 곱해지지 않게). 배수는 `boss-duel-check.mjs`로 실제 전투를 돌려 맞춘 값이라 본대·영웅·총 화력이 바뀌면 다시 잰다.
  - 구간 기준 병력(v2.127.0): 무한모드 V3의 `stage.referenceTroops` = B(k). 비율 증원(딸깍)과 병력 규모 화력(`bhero.crowd`)은 `forces.js` `troopReference` = max(출격 기준 병력, 구간 기준)을 함께 읽는다. 현재 병력을 읽지 않아 증원이 스스로 불어나지 않는다.
  - 성장 문턱: [`growth.js`](assets/battle/growth.js) `GROWTH_PACE`(`default` 100처치·10m·+5%, `campaign` 5처치·100m·+10% — 정수만, 공격형 상한 50처치는 적이 가장 많은 P02 중후반 판에서만, 방어형 최대 +60%)과 `growthPace(kind)`·`maxGrowthStep(pace)`·`growthMultiplier(step,pace)`. `forces.js`(영웅 목표 화력·단계 동기화), `runtime.js`(문턱 신호·`growth()`), `projection.js`(HUD 성장 투영)가 `config.mode.kind`로 같은 표를 읽는다. 저장 필드·집계 규칙은 그대로다.
  - 환산 기준 병력: [`campaign-session.js`](assets/battle/campaign-session.js) `campaignGrowthReference(par) = max(1, round(min(par, GROWTH_CAMPAIGN_PAR_CAP) × GROWTH_CAMPAIGN_REFERENCE))`, 상한 150(B ≤ 105). `par`는 종료 병력이라 배수 게이트 판에서 수백~천이 되고, 그대로 쓰면 환산이 1에 걸려 20~30명으로 싸우는 길에서 V3가 기존보다 약했다. 현재 V3 캠페인 판은 모두 환산 1 미만이고 `GROWTH_ENCOUNTER_MAX`는 더 큰 기준에 대한 안전 상한으로 남는다.
  - 경로: L15 `moveSupply {from:308,z:230}`(후보 `54dbaf1a`), L18 `moveSupply {from:386,z:312}`(후보 `6ed0928f`). 근거와 측정은 CD-BAL §3.7.
- 검증: [`tests/ar-cd-bal/unit.mjs`](tests/ar-cd-bal/unit.mjs)(출격 범위·기준·상한·게이트/장애물 환산·대왕 공격 등급·영웅 계수·같은 틱 상자), [`tests/ar-combat-growth/cutover.mjs`](tests/ar-combat-growth/cutover.mjs). 측정은 [설계 문서](work/combat-design/CD-BAL-DESIGN.md) §3.6.
