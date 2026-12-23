# C01 서사 연결 인덱스 · 본편과 합류

[서사 정합 · 사건 타임라인과 인물 상태](narrative-continuity.md)

[엔진 연결 지도](engine.md) · [정본과 공개 순서](canon.md) · [서사 검토 보드 #562](https://github.com/Ssuuks/Webpages/pull/562)

[C01 본편·합류](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

기준: [main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4). 승인 원고를 복사하지 않고 [공개 연결 대장](../narrative-intake.json)과 [제품 카탈로그](../../../assets/catalog/narrative-product.js)를 장면 ID로 맞춘 조회 스냅샷. **314개 장면 · 1311프레임 · 배경 키 28개 · 배우 아트 키 28개.** 대장·카탈로그 누락과 중복 없음. C02 초안 제외.

C1-P01 10 · C1-P02 13 · C1-P03 14 · C1-P04 13 · C1-P05 11 · C1-P06 13 · 합류 12 · 인연 43 · 모닥불 26 · 일상 159

- 연결 방향: **승인 원고 → 연결 대장 ID → 제품 장면 → [장면 조건](../../../assets/domain/narrative-condition.js)·[장면 큐](../../../assets/domain/scene.js) → [서사 화면](../../../assets/storyview.js)·[VN 플레이어](../../../assets/vn-player.js)**.
- 표시 키: 배경은 [장면 배경 매핑](../../../assets/settlementart.js), 배우 키·표정은 [초상 매핑](../../../assets/vn-pose.js)과 [납품 대장](../../../art-concepts/ART-DELIVERY.json). 표는 카탈로그가 **요청한 키**만 표시한다. 개별 그림 픽셀, 크롭, fallback, 승인 여부 및 실제 화면 확인을 대신하지 않는다.
- `after`/직전 장면 확인, 별·인연 포인트·동료·재출격 조건 등은 장면 ID를 눌러 전체 조건을 본다. 아래 순서는 조회용이며 플레이 순서가 아니다. 합류 이벤트 장면은 별도 표, 비이벤트 등장 장면은 지역 표에 있다. 선택 이벤트 시점은 플레이에 따라 달라진다.
- 검수는 [Test Lab 계약](../../../testlab/README.md)과 #562 기록으로 확인. 여기서 완료한 건 전체 정적 연결 대조이며, **314개를 재생하거나 개별 그림을 새로 검수하지 않았다.** 판정은 관련 PR과 실제 검수 기록을 따른다.

## P01 · 실제 통과 순서와 획득의 차이

이 표는 기본 1회차에서 다음 판으로 진행할 때의 경로다. 결과 화면을 닫고 다시 접속하는 경우에는 저장된 장면/이어서 갈 경로가 먼저 복원될 수 있다. 장면을 본 것, 전투용 동료를 얻은 것, 합류 카드를 확인한 것은 서로 다른 상태다.

| 시점 | 플레이 화면에서 따라갈 순서 | 실제 상태 변화 |
| --- | --- | --- |
| L1 첫 출격·승리 | 프롤로그 → L1 → `join_mungchi` → 뭉치 합류 카드 | 승리 정산에서 소유를 먼저 지급하고, 합류 VN이 끝나면 카드 확인을 받는다. |
| L5 첫 출격·승리 | `p01_ep2` → `br_fox_discover` → L5 → `boss_p01_l05` → `join_fox` → 모루 합류 카드 | 문 뒤 첫 대화에서는 소유 없음. 승리 정산이 모루를 지급하며, 합류 카드는 `join:fox` 장면 종료 뒤 표시된다. |
| L10 첫 출격·승리 | `p01_ep3` → L10 → `boss_p01_l10` → `br_bori_discover` | 보리는 환자와 동행하는 NPC다. 철창의 의무병과 보리 전투 해금은 별개다. |
| L15 첫 출격·승리 | `p01_boss` → L15 → `dawn1_1` → `p01_settlement` → 첫 마을 | 두 장면은 같은 승리 조건과 우선순위 0→1을 쓴다. 마을 해금은 L15 진행과 `dawn1_1` 완료(읽음 또는 건너뜀)로 판단한다. |
| 첫 정착 이후 | 별 50개 획득 → 보리 소유 → `join_bori` → 보리 합류 카드 | P01 15판에서 가능한 별은 최대 45개다. L10 출현이나 L15 개소가 전투 멤버 해금이라는 뜻은 아니다. |

근거: [승리 후 진행과 합류 열기](../../../assets/main.js) · [동료 소유 지급](../../../assets/domain/roster.js) · [승리와 마을 진입](../../../assets/c1.js) · [카탈로그 조건 평가](../../../assets/domain/scene.js). 위는 소스 추적이며 실제 화면 전 구간 재생 결과는 아니다.

## 모래 고개 본편의 앞뒤 단서 (#599 후속)

- **L1 합류:** 뭉치가 떠나려 할 때 손을 들어 멈춘다. 뒤처진 한 명이 줄에 서고 나서 마지막 인원까지 다시 센다. 프롤로그에서 받은 역할을 첫 승리에서 행동으로 보여준다.
- **L5 발견 → 합류:** 길에서 소리를 들은 뒤 휴게소 문 앞에서만 출처를 확인한다. 문이 닫혀 있을 때 모루의 모습이나 행동을 직접 보지 않는다. 승리 뒤 문이 열리고 모루가 직접 이름을 말한 다음 뭉치가 이름을 부른다.
- **L10 구조:** L5 표지판에 뭉치가 그은 금을 다시 보면서 길이 반복됐음을 확인한다. 출격 전에는 일반 의료 인력의 요청, 승리 뒤에는 보리가 다친 주민을 치료하고 동행을 요청하는 순서다.
- **L15 → 첫 정착:** 셔틀 정류장에서도 같은 표지를 보고, 우락이가 물러난 뒤에는 같은 고개로 돌아오지 않는다. 불 꺼진 놀이공원이 보이지만 주민들을 먼저 모은다. 그 길을 계속 걷다가 풀밭과 우물을 만나 밥만 먹고 가려던 것이 하룻밤이 되고, 파가 클 때까지 머물기로 하면서 첫 마을이 된다. 우락이가 누구를 기다렸는지와 생사는 이 구간에서 확정하지 않는다.

## C1-P01 · 10개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p01_l05`](../../../assets/catalog/narrative-product.js#L7) | [SCENARIO.md:1429](../../../lore/SCENARIO.md#L1429) | `after` `클리어 5` | 9 | `p01-rest-stop` | `fullbody.urak.vn.general` · `clean:mungchi` |
| [`boss_p01_l10`](../../../assets/catalog/narrative-product.js#L199) | [SCENARIO.md:1440](../../../lore/SCENARIO.md#L1440) | `after` `클리어 10` | 5 | `p01-infirmary` | `fullbody.urak.vn.general` |
| [`prologue`](../../../assets/catalog/narrative-product.js#L1222) | [SCENARIO.md:105](../../../lore/SCENARIO.md#L105) | `first` `클리어 0` | 9 | `black` · `p01-dawn` | `clean:mungchi` |
| [`p01_ep2`](../../../assets/catalog/narrative-product.js#L1369) | [SCENARIO.md:118](../../../lore/SCENARIO.md#L118) | `card` `진입 5` · `클리어 4` | 6 | `p01-pass` · `p01-rest-stop` | `clean:mungchi` |
| [`p01_ep3`](../../../assets/catalog/narrative-product.js#L1495) | [SCENARIO.md:129](../../../lore/SCENARIO.md#L129) | `card` `진입 10` · `클리어 9` | 4 | `p01-pass` · `p01-infirmary` | `clean:mungchi` · `fullbody.medic.vn.base` |
| [`p01_boss`](../../../assets/catalog/narrative-product.js#L1608) | [SCENARIO.md:140](../../../lore/SCENARIO.md#L140) | `card` `진입 15` · `클리어 14` | 8 | `p01-shuttle` | `clean:mungchi` · `fullbody.urak.vn.king` |
| [`dawn1_1`](../../../assets/catalog/narrative-product.js#L2410) | [SCENARIO.md:155](../../../lore/SCENARIO.md#L155) | `after` `클리어 15` | 6 | `p01-shuttle` · `p01-dawn` | `fullbody.urak.vn.king` · `clean:mungchi` |
| [`p01_settlement`](../../../assets/catalog/narrative-product.js#L2533) | [SCENARIO.md:166](../../../lore/SCENARIO.md#L166) | `after` `클리어 15` | 23 | `town-plaza` · `town-night` | `clean:mungchi` · `fullbody.resident.vn.base` · `clean:fox` · `fullbody.p01Elder.vn.base` |
| [`br_fox_discover`](../../../assets/catalog/narrative-product.js#L15973) | [fox.md:44](../cast/fox.md#L44) | `card` `진입 5` · `클리어 4` | 4 | `p01-rest-stop` | — |
| [`br_bori_discover`](../../../assets/catalog/narrative-product.js#L18691) | [bori.md:51](../cast/bori.md#L51) | `after` `클리어 10` | 15 | `p01-infirmary` | `clean:mungchi` · `clean:bori` · `fullbody.bori.vn.base` |

## P02 · 첫 경보, 안전 복귀와 촌장 호칭

[시나리오](../../../lore/SCENARIO.md#L309-L329)는 첫 방어가 정산된 안전 복귀 후 촌장 취임, 이후 안전 방문에서 ‘낯익은 얼굴’을 둔다. 제품의 [촌장 취임](../../../assets/catalog/narrative-product.js#L2641)은 안전 복귀 여부를 확인하지만, [낯익은 얼굴](../../../assets/catalog/narrative-product.js#L2757)은 L21~24와 `raid_form` 열람만 확인한다. 실제 N01 큐에 동일한 L21 방문 조건을 넣으면 경보 미정산 상태에서는 ‘낯익은 얼굴’만 열리고, 정산을 넣으면 ‘촌장 취임 → 낯익은 얼굴’이 된다. 전자는 첫 취임 전에 촌장 호칭이 나올 수 있는 상태다. 소스·합성 큐 검증이며 전체 제품 경로로 재생한 결과는 아니다. 해당 수정을 검토할 때 첫 방어 자체를 필수로 만들지 않고, 안전 조건 및 선택 이벤트의 유효 기간을 따로 정한다.

## C1-P02 · 12개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p02_l05`](../../../assets/catalog/narrative-product.js#L307) | [SCENARIO.md:1447](../../../lore/SCENARIO.md#L1447) | `after` `클리어 20` | 4 | `p02-watchtower` | `fullbody.bingsu.vn.general` · `clean:mungchi` |
| [`boss_p02_l10`](../../../assets/catalog/narrative-product.js#L406) | [SCENARIO.md:1453](../../../lore/SCENARIO.md#L1453) | `after` `클리어 25` | 3 | `p02-watchtower` | `fullbody.bingsu.vn.general` |
| [`boss_p02_l15`](../../../assets/catalog/narrative-product.js#L484) | [SCENARIO.md:1458](../../../lore/SCENARIO.md#L1458) | `after` `클리어 30` | 3 | `p02-comms` | `fullbody.bingsu.vn.general` |
| [`c1p02_ep0`](../../../assets/catalog/narrative-product.js#L3215) | [SCENARIO.md:267](../../../lore/SCENARIO.md#L267) | `card` `진입 16` · `클리어 15` | 15 | `town-plaza` · `p02-outskirts` | `clean:fox` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`br_p02_chief`](../../../assets/catalog/narrative-product.js#L3534) | [SCENARIO.md:286](../../../lore/SCENARIO.md#L286) | `after` — | 8 | `town-plaza` | `fullbody.p01Elder.vn.base` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`raid_form`](../../../assets/catalog/narrative-product.js#L2910) | [SCENARIO.md:278](../../../lore/SCENARIO.md#L278) | `after` `클리어 20` | 21 | `town-night` · `town-plaza` | `fullbody.resident.vn.base` · `fullbody.bcast.vn.base` · `fullbody.p01Elder.vn.base` · `clean:bori` · `clean:fox` · `clean:mungchi` |
| [`c1p02_ep2`](../../../assets/catalog/narrative-product.js#L4444) | [SCENARIO.md:342](../../../lore/SCENARIO.md#L342) | `card` `진입 25` · `클리어 24` | 7 | `p02-outskirts` | `clean:mungchi` |
| [`c1p02_ep2_after`](../../../assets/catalog/narrative-product.js#L4590) | [SCENARIO.md:354](../../../lore/SCENARIO.md#L354) | `after` `클리어 25` | 1 | `p02-watchtower` | — |
| [`c1p02_arsenal`](../../../assets/catalog/narrative-product.js#L5464) | [SCENARIO.md:388](../../../lore/SCENARIO.md#L388) | `card` `진입 31` · `클리어 30` | 8 | `p02-outskirts` | `clean:mungchi` · `clean:penguin` |
| [`dawn1_2`](../../../assets/catalog/narrative-product.js#L5670) | [SCENARIO.md:417](../../../lore/SCENARIO.md#L417) | `after` `클리어 35` | 13 | `p02-watchtower` · `p02-dawn` · `p02-comms` | `clean:nabi` · `fullbody.bingsu.vn.king` · `clean:mungchi` · `clean:penguin` |
| [`c1p02_bingsu_before`](../../../assets/catalog/narrative-product.js#L5963) | [SCENARIO.md:399](../../../lore/SCENARIO.md#L399) | `card` `진입 35` · `클리어 34` | 14 | `p02-watchtower` | `clean:nabi` · `clean:penguin` · `clean:mungchi` · `fullbody.bingsu.vn.king` |
| [`br_penguin_discover`](../../../assets/catalog/narrative-product.js#L23754) | [penguin.md:58](../cast/penguin.md#L58) | `card` `진입 30` · `클리어 29` | 11 | `p02-comms` | `clean:penguin` |


## 대장과 동료 · 9개

지역 대장이 왜 나타났고 어느 동료와 엮이는지 보여 주는 장면이다(2026-12-23). 짝: 빙수↔나비·방울, 와장창↔쪽지, 뽀글이↔이슬, 화르륵↔영차, 곰곰이↔뭉치. 결전과 전투 뒤 대화는 각 지역 표에 있다. 인간 정체는 C2에서만 밝힌다.

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p02_bingsu_first`](../../../assets/catalog/narrative-product.js#L4232) | [SCENARIO.md:1533](../../../lore/SCENARIO.md#L1533) | 출격 전 L20 · 빙수 첫 만남 | 9 | `p02-watchtower` | `fullbody.bingsu.vn.general` · `clean:mungchi` |
| [`c1p02_nabi_bingsu`](../../../assets/catalog/narrative-product.js#L4631) | [SCENARIO.md:1544](../../../lore/SCENARIO.md#L1544) | 나비 합류 뒤(L25) | 7 | `p02-watchtower` | `fullbody.bingsu.vn.general` · `clean:nabi` · `clean:mungchi` |
| [`c1p02_penguin_bingsu`](../../../assets/catalog/narrative-product.js#L5276) | [SCENARIO.md:1553](../../../lore/SCENARIO.md#L1553) | 방울 합류 뒤(L30) | 8 | `p02-comms` · `p02-watchtower` | `clean:penguin` · `clean:mungchi` · `fullbody.bingsu.vn.general` |
| [`c1p03_jangchang_first`](../../../assets/catalog/narrative-product.js#L34815) | [SCENARIO.md:1563](../../../lore/SCENARIO.md#L1563) | 출격 전 L40 · 와장창 첫 만남 | 9 | `p03-office` | `clean:cat` · `clean:mungchi` · `fullbody.jangchang.vn.general` |
| [`c1p04_bogeul_first`](../../../assets/catalog/narrative-product.js#L11092) | [SCENARIO.md:1574](../../../lore/SCENARIO.md#L1574) | 출격 전 L60 · 뽀글이 첫 만남 | 8 | `p04-forest` | `clean:mungchi` · `fullbody.bogeul.vn.general` · `clean:fox` |
| [`c1p04_bogeul_basket`](../../../assets/catalog/narrative-product.js#L11597) | [SCENARIO.md:1584](../../../lore/SCENARIO.md#L1584) | 출격 전 L65 · 이슬 | 9 | `p04-forest` | `clean:sprite` · `clean:bori` · `fullbody.bogeul.vn.general` |
| [`c1p04_bogeul_last`](../../../assets/catalog/narrative-product.js#L13361) | [SCENARIO.md:1595](../../../lore/SCENARIO.md#L1595) | 출격 전 L75 · 결전 | 8 | `p04-memorial` | `clean:sprite` · `fullbody.bogeul.vn.king` · `clean:fox` |
| [`c1p05_hareuruk_first`](../../../assets/catalog/narrative-product.js#L14589) | [SCENARIO.md:1605](../../../lore/SCENARIO.md#L1605) | 출격 전 L80 · 화르륵 첫 만남 | 10 | `p05-workshop` | `fullbody.hareuruk.vn.general` · `clean:mungchi` · `clean:fox` |
| [`c1p06_gomgom_first`](../../../assets/catalog/narrative-product.js#L17921) | [SCENARIO.md:1617](../../../lore/SCENARIO.md#L1617) | 출격 전 L100 · 곰곰이 첫 만남 | 8 | `p06-entrance` | `fullbody.gomgom.vn.general` · `clean:sprite` · `clean:mungchi` · `clean:fox` · `clean:nabi` |

## 해금 장면 · 10개

기능이 실제로 열렸고 아직 쓰지 않았을 때, 출격이나 방어를 마치고 돌아온 마을에서 하나씩 나온다. 레벨 조건은 없다. 판정은 [unlocks.js](../../../assets/unlocks.js) 하나이며 장면이 끝나면 같은 판정으로 안내가 이어진다. 경보 중과 1장 엔딩 뒤에는 나오지 않는다.

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p02_nabi_training`](../../../assets/catalog/narrative-product.js#L4804) | [SCENARIO.md:359](../../../lore/SCENARIO.md#L359) | 저격조가 열림 · 나비 보유 | 8 | `town-plaza` | `clean:nabi` · `fullbody.resident.vn.base` |
| [`c1p02_town_crater`](../../../assets/catalog/narrative-product.js#L7090) | [SCENARIO.md:491](../../../lore/SCENARIO.md#L491) | 중화기조가 열림 | 11 | `town-plaza` | `clean:mungchi` · `fullbody.resident.vn.base` · `clean:fox` |
| [`c1_unlock_engineer`](../../../assets/catalog/narrative-product.js#L8125) | [SCENARIO.md:551](../../../lore/SCENARIO.md#L551) | 공병조가 열림 | 10 | `town-plaza` | `clean:fox` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1_unlock_medic`](../../../assets/catalog/narrative-product.js#L8602) | [SCENARIO.md:575](../../../lore/SCENARIO.md#L575) | 의무조가 열림 | 12 | `town-plaza` | `fullbody.resident.vn.base` · `clean:bori` · `fullbody.medic.vn.base` |
| [`c1p04_scout_after`](../../../assets/catalog/narrative-product.js#L13133) | [SCENARIO.md:929](../../../lore/SCENARIO.md#L929) | 정찰조가 열림 · 이슬·쪽지 보유 | 8 | `town-plaza` | `clean:sprite` · `fullbody.resident.vn.base` · `clean:cat` |
| [`c1p02_town_bell`](../../../assets/catalog/narrative-product.js#L6797) | [SCENARIO.md:477](../../../lore/SCENARIO.md#L477) | 종탑을 지을 수 있음 · 방울 보유 | 12 | `town-plaza` | `clean:penguin` · `fullbody.resident.vn.base` · `clean:fox` |
| [`c1p02_town_lamp`](../../../assets/catalog/narrative-product.js#L7352) | [SCENARIO.md:504](../../../lore/SCENARIO.md#L504) | 조명등을 지을 수 있음 · 촌장 취임 뒤 | 10 | `town-night` | `clean:mungchi` · `clean:fox` · `fullbody.chief.vn.base` · `fullbody.resident.vn.base` |
| [`c1p04_infirmary_after`](../../../assets/catalog/narrative-product.js#L12531) | [SCENARIO.md:900](../../../lore/SCENARIO.md#L900) | 의무실을 지을 수 있음 · 의무조가 열린 뒤 | 8 | `town-plaza` | `fullbody.resident.vn.base` · `clean:bori` · `fullbody.medic.vn.base` |
| [`c1_unlock_mg_tower`](../../../assets/catalog/narrative-product.js#L7858) | [SCENARIO.md:538](../../../lore/SCENARIO.md#L538) | 기관총탑이 열림(L30) · 나비 보유 | 11 | `town-plaza` | `clean:fox` · `fullbody.resident.vn.base` · `clean:mungchi` · `clean:nabi` |
| [`c1_unlock_mortar`](../../../assets/catalog/narrative-product.js#L8338) | [SCENARIO.md:563](../../../lore/SCENARIO.md#L563) | 박격포가 열림(L45) · 나비 보유 | 10 | `town-plaza` | `fullbody.chief.vn.base` · `fullbody.resident.vn.base` · `clean:nabi` · `clean:mungchi` |

## 마을 귀환 · 5개

출격에서 마을로 돌아올 때 하나씩 나오는 선택 장면이다. 밤 행렬 경보 중에는 나오지 않고, 놓쳐도 본편 조건에 영향이 없다. 장면이 끝나면 실제로 열려 있고 아직 쓰지 않은 기능만 기존 해금 안내로 이어진다([`MAJOR_UNLOCKS`](../../../assets/br.js)).

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p01_town_soup`](../../../assets/catalog/narrative-product.js#L6299) | [SCENARIO.md:443](../../../lore/SCENARIO.md#L443) | 마을 귀환 · L15–19 | 10 | `town-plaza` | `clean:fox` · `clean:mungchi` · `fullbody.p01Elder.vn.base` |
| [`c1p01_town_clinic`](../../../assets/catalog/narrative-product.js#L6557) | [SCENARIO.md:455](../../../lore/SCENARIO.md#L455) | 마을 귀환 · L15–19 | 10 | `town-plaza` | `fullbody.resident.vn.base` · `clean:bori` |
| [`br_p02_roof`](../../../assets/catalog/narrative-product.js#L2999) | [SCENARIO.md:467](../../../lore/SCENARIO.md#L467) | 마을 귀환 · L15–19 | 8 | `town-plaza` | `fullbody.resident.vn.base` · `fullbody.p01Elder.vn.base` · `clean:fox` |
| [`br_p02_familiar_face`](../../../assets/catalog/narrative-product.js#L3672) | [SCENARIO.md:286](../../../lore/SCENARIO.md#L286) | 마을 귀환 · L21–35 · 촌장 취임 뒤 | 8 | `town-plaza` | `fullbody.chief.vn.base` |
| [`c1p02_town_high_place`](../../../assets/catalog/narrative-product.js#L7593) | [SCENARIO.md:516](../../../lore/SCENARIO.md#L516) | 마을 귀환 · L35–55 · 나비·방울 보유 | 10 | `town-lit` | `clean:penguin` · `clean:nabi` |

## 본편 순서 검수 · P02–P06

검수 기준: 제품 main `de8759c`의 생성 카탈로그와 실제 N01 `enqueue-scenes` / `start-scene`를 분리 저장 문맥에서 실행. 새 게임 브라우저 완주 검증은 아니다.

- **P02 지붕 한 칸 (2026-12-23 해결)**: 전투 직후 큐(`after`)에 묶여 있던 `br_p02_roof`를 마을 귀환 장면(`town-talk`)으로 옮겼다. 출격하고 마을로 돌아올 때 하나씩만 나오며, 결과 화면에서 다음 레벨로 바로 가면 나오지 않는다.
- **P03 행정부 현장 불가 대사**: [원고](../../../lore/SCENARIO.md#L501-L529)는 동료가 현장에 없으면 주민 의견이나 지문으로 대체하도록 정한다. 현재 `c1p03_ep3`는 L50에서 편성/보유 없이 큐에 오르고 [N01의 프레임 복사 경로](../../../assets/domain/scene.js#L158-L179)를 탄다. 동료 미보유 실험 저장 문맥에서도 25컷이 그대로 열리며 6번째 컷은 보리 대사다. 조건 분기가 없다는 증거이며, 이 문맥 그대로 신규 플레이에서 도달 가능한지는 미확인이다. 보리의 NPC 현장 여부와 플레이 가능 여부는 구분한다.
- **P06 으뜸 첫 방문**: [본편 원고와 매핑](../../../lore/SCENARIO.md#L1068-L1084)은 축하 뒤 첫 방문 `br_eutteum_discover`와 선택 정착 `br_eutteum_settle`을 구분한다. 둘 다 실제 314장면 카탈로그 및 레거시 장면 목록에 없고, [테스트](../../../tests/ar-vn-source/unit.mjs#L10-L28)는 첫 방문의 미발행을 명시적으로 잠근다. 잘못된 조건이 아니라 **현재 발행 범위 차이**다. C1 후일담으로 연결할지, 정본의 발행 상태를 보류로 명시할지 별도 결정이 필요하다.

| 첫 회차 전역 레벨·진입 | N01 큐 실측 순서 |
|---|---|
| L55 결과 이후 | 길과 표지판 → 오래된 경위서 → 송신탑의 불 → 이제 저희가 지키겠습니다 |
| L75 결과 이후 | 뽀글이 → 사상자 없음 → 내일 또 오자 |
| L95 결과 이후 | 발전소가 조용해졌다 → 오늘은 불을 켜고 밥을 먹자 |
| L115 엔딩 진입 | 빈 탈 승리 뒤 → 우리가 해냈다 → 이제는 맡길 수 있다 |

## C1-P03 · 14개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p03_l05`](../../../assets/catalog/narrative-product.js#L562) | [SCENARIO.md:1463](../../../lore/SCENARIO.md#L1463) | `after` `클리어 40` | 3 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`boss_p03_l10`](../../../assets/catalog/narrative-product.js#L640) | [SCENARIO.md:1468](../../../lore/SCENARIO.md#L1468) | `after` `클리어 45` | 5 | `p03-street` | `clean:cat` · `fullbody.jangchang.vn.general` |
| [`p03_l15_boss_encounter`](../../../assets/catalog/narrative-product.js#L778) | [SCENARIO.md:1475](../../../lore/SCENARIO.md#L1475) | `card` `진입 50` · `클리어 49` | 7 | `p03-street` | `clean:cat` · `fullbody.jangchang.vn.general` |
| [`boss_p03_l15`](../../../assets/catalog/narrative-product.js#L973) | [SCENARIO.md:1475](../../../lore/SCENARIO.md#L1475) | `after` `클리어 50` | 1 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`br_p03_city_entry`](../../../assets/catalog/narrative-product.js#L4396) | [SCENARIO.md:476](../../../lore/SCENARIO.md#L476) | `card` `진입 36` · `클리어 35` | 8 | `town-plaza` | `fullbody.chief.vn.base` · `clean:fox` · `clean:penguin` · `clean:mungchi` |
| [`c1p03_ep3`](../../../assets/catalog/narrative-product.js#L9272) | [SCENARIO.md:694](../../../lore/SCENARIO.md#L694) | `after` `클리어 50` | 23 | `town-lit` | `clean:cat` · `clean:fox` · `clean:mungchi` · `clean:nabi` · `clean:bori` · `fullbody.chief.vn.base` |
| [`c1p03_ep4`](../../../assets/catalog/narrative-product.js#L9740) | [SCENARIO.md:722](../../../lore/SCENARIO.md#L722) | `card` `진입 55` · `클리어 54` | 13 | `p03-office` | `clean:cat` · `fullbody.jangchang.vn.king` · `clean:mungchi` |
| [`c1p03_ep4_after`](../../../assets/catalog/narrative-product.js#L10062) | [SCENARIO.md:736](../../../lore/SCENARIO.md#L736) | `after` `클리어 55` | 9 | `p03-office` · `p03-open-road` | `fullbody.jangchang.vn.king` · `clean:cat` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p03_ep5`](../../../assets/catalog/narrative-product.js#L10253) | [SCENARIO.md:750](../../../lore/SCENARIO.md#L750) | `after` `클리어 55` | 11 | `p03-archive` | `clean:cat` · `clean:penguin` · `clean:nabi` · `clean:mungchi` |
| [`dawn1_3`](../../../assets/catalog/narrative-product.js#L10454) | [SCENARIO.md:765](../../../lore/SCENARIO.md#L765) | `after` `클리어 55` | 5 | `p03-open-road` | `clean:penguin` |
| [`c1p03_ep7`](../../../assets/catalog/narrative-product.js#L10555) | [SCENARIO.md:772](../../../lore/SCENARIO.md#L772) | `after` `클리어 55` | 18 | `town-lit` | `fullbody.resident.vn.base` · `clean:mungchi` · `clean:resident` · `clean:cat` · `clean:bori` · `clean:fox` |
| [`c1p03_cat_before`](../../../assets/catalog/narrative-product.js#L34522) | [cat.md:69](../cast/cat.md#L69) | `card` `진입 40` · `클리어 39` | 12 | `p03-office` | `clean:mungchi` · `clean:cat` |
| [`br_cat_discover`](../../../assets/catalog/narrative-product.js#L26797) | [cat.md:43](../cast/cat.md#L43) | `after` `클리어 40` | 15 | `p03-office` | `clean:cat` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`br_cat_sortie`](../../../assets/catalog/narrative-product.js#L27127) | [cat.md:1534](../cast/cat.md#L1534) | `card` `진입 45` · `클리어 44` | 8 | `town-lit` | `clean:mungchi` · `clean:cat` |

### 쪽지와 마을 행정부

- [쪽지](heroes/hero-cat.md) → [인물 정본의 마을 업무](../cast/cat.md#L7-L15) → [`c1p03_ep3`](../../../assets/catalog/narrative-product.js#L4761): C1 전역 L50(P03 내부 L15) **승리 후** 쪽지가 주민들과 배식·수비대 교대·경보를 조율하고 운영 모임을 ‘마을 행정부’라 부른다. [승인 장면](../../../lore/SCENARIO.md#L501-L529).
- 정착지 주민으로 등장, 전투 동료로 획득, 마을에서 맡는 일, 실제 메뉴 해금은 서로 다르다. 이 장면은 메뉴·직책 슬롯·재화 등 새 시스템의 권한이 아니다. [마을 기능·해금·현재 분류](engine.md#마을-기능해금현재-분류).

## C1-P04 · 11개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p04_l05`](../../../assets/catalog/narrative-product.js#L1021) | [SCENARIO.md:1485](../../../lore/SCENARIO.md#L1485) | `after` `클리어 60` | 2 | `p04-forest` | `fullbody.bogeul.vn.general` |
| [`boss_p04_l10`](../../../assets/catalog/narrative-product.js#L1084) | [SCENARIO.md:1489](../../../lore/SCENARIO.md#L1489) | `after` `클리어 65` | 4 | `p04-forest` | `clean:sprite` · `fullbody.bogeul.vn.general` |
| [`boss_p04_l16`](../../../assets/catalog/narrative-product.js#L1201) | [SCENARIO.md:1495](../../../lore/SCENARIO.md#L1495) | `after` `클리어 71` | 3 | `p04-memorial` | `clean:sprite` · `fullbody.bogeul.vn.general` |
| [`br_p04_forest_entry`](../../../assets/catalog/narrative-product.js#L6255) | [SCENARIO.md:629](../../../lore/SCENARIO.md#L629) | `card` `진입 56` · `클리어 55` | 7 | `p04-forest` | `clean:fox` · `clean:bori` · `clean:mungchi` |
| [`c1p04_ep2`](../../../assets/catalog/narrative-product.js#L11283) | [SCENARIO.md:846](../../../lore/SCENARIO.md#L846) | `card` `진입 61` · `클리어 60` | 13 | `p04-forest` | `clean:sprite` · `clean:fox` |
| [`c1p04_ep4`](../../../assets/catalog/narrative-product.js#L12225) | [SCENARIO.md:885](../../../lore/SCENARIO.md#L885) | `card` `진입 66` · `클리어 65` | 14 | `p04-forest` · `town-plaza` | `clean:sprite` · `fullbody.resident.vn.base` · `clean:penguin` · `clean:cat` · `clean:bori` |
| [`c1p04_ep5`](../../../assets/catalog/narrative-product.js#L12746) | [SCENARIO.md:911](../../../lore/SCENARIO.md#L911) | `card` `진입 71` · `클리어 70` | 17 | `p04-memorial` | `clean:sprite` · `clean:fox` · `clean:mungchi` · `fullbody.bogeul.vn.general` |
| [`c1p04_ep6`](../../../assets/catalog/narrative-product.js#L13583) | [SCENARIO.md:942](../../../lore/SCENARIO.md#L942) | `after` `클리어 75` | 6 | `p04-memorial` | `fullbody.bogeul.vn.king` · `clean:sprite` |
| [`dawn1_4`](../../../assets/catalog/narrative-product.js#L13718) | [SCENARIO.md:952](../../../lore/SCENARIO.md#L952) | `after` `클리어 75` | 15 | `p04-memorial` | `clean:cat` · `clean:mungchi` · `clean:penguin` |
| [`c1p04_ep8`](../../../assets/catalog/narrative-product.js#L14027) | [SCENARIO.md:969](../../../lore/SCENARIO.md#L969) | `after` `클리어 75` | 13 | `p04-memorial` | `clean:sprite` · `clean:fox` |
| [`br_sprite_discover`](../../../assets/catalog/narrative-product.js#L29973) | [sprite.md:46](../cast/sprite.md#L46) | `after` `클리어 60` | 7 | `p04-forest` | `clean:sprite` · `clean:mungchi` |

## C1-P05 · 11개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p05_l05`](../../../assets/catalog/narrative-product.js#L1297) | [SCENARIO.md:1500](../../../lore/SCENARIO.md#L1500) | `after` `클리어 80` | 4 | `p05-workshop` | `fullbody.hareuruk.vn.general` |
| [`boss_p05_l10`](../../../assets/catalog/narrative-product.js#L1390) | [SCENARIO.md:1506](../../../lore/SCENARIO.md#L1506) | `after` `클리어 85` | 5 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` |
| [`boss_p05_l16`](../../../assets/catalog/narrative-product.js#L1528) | [SCENARIO.md:1513](../../../lore/SCENARIO.md#L1513) | `after` `클리어 91` | 4 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` |
| [`br_p05_volcano_entry`](../../../assets/catalog/narrative-product.js#L8571) | [SCENARIO.md:785](../../../lore/SCENARIO.md#L785) | `card` `진입 76` · `클리어 75` | 8 | `town-night` | `clean:fox` · `clean:penguin` · `clean:cat` · `clean:sprite` · `clean:mungchi` |
| [`c1p05_ep2`](../../../assets/catalog/narrative-product.js#L14829) | [SCENARIO.md:1041](../../../lore/SCENARIO.md#L1041) | `card` `진입 81` · `클리어 80` | 21 | `p05-plant` | `clean:mungchi` · `clean:newt` · `fullbody.hareuruk.vn.general` |
| [`c1p05_ep3`](../../../assets/catalog/narrative-product.js#L15283) | [SCENARIO.md:1064](../../../lore/SCENARIO.md#L1064) | `after` `클리어 85` | 14 | `town-hq` | `clean:fox` · `clean:newt` · `clean:mungchi` · `clean:cat` · `fullbody.resident.vn.base` |
| [`c1p05_ep3_l15`](../../../assets/catalog/narrative-product.js#L15610) | [SCENARIO.md:1064](../../../lore/SCENARIO.md#L1064) | `after` `클리어 90` | 5 | `town-hq` | `clean:newt` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p05_ep4`](../../../assets/catalog/narrative-product.js#L15748) | [SCENARIO.md:1091](../../../lore/SCENARIO.md#L1091) | `card` `진입 91` · `클리어 90` | 17 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` · `fullbody.resident.vn.base` · `clean:mungchi` · `clean:bori` |
| [`c1p05_ep5`](../../../assets/catalog/narrative-product.js#L16135) | [SCENARIO.md:1111](../../../lore/SCENARIO.md#L1111) | `card` `진입 95` · `클리어 94` | 12 | `p05-plant` | `fullbody.hareuruk.vn.king` · `clean:newt` · `clean:mungchi` |
| [`c1p05_ep6`](../../../assets/catalog/narrative-product.js#L16421) | [SCENARIO.md:1126](../../../lore/SCENARIO.md#L1126) | `after` `클리어 95` | 8 | `p05-plant` · `p05-control` | `fullbody.hareuruk.vn.king` · `clean:mungchi` · `clean:newt` · `clean:cat` |
| [`dawn1_5`](../../../assets/catalog/narrative-product.js#L16616) | [SCENARIO.md:1137](../../../lore/SCENARIO.md#L1137) | `after` `클리어 95` | 34 | `town-lit` | `clean:newt` · `clean:fox` · `clean:penguin` · `clean:sprite` · `clean:cat` · `fullbody.resident.vn.base` · `clean:mungchi` |

## C1-P06 · 14개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p06_l05`](../../../assets/catalog/narrative-product.js#L1645) | [SCENARIO.md:1519](../../../lore/SCENARIO.md#L1519) | `after` `클리어 100` | 2 | `p06-entrance` | `fullbody.gomgom.vn.general` · `clean:mungchi` |
| [`boss_p06_l11`](../../../assets/catalog/narrative-product.js#L1720) | [SCENARIO.md:1523](../../../lore/SCENARIO.md#L1523) | `after` `클리어 106` | 1 | `p06-plaza` | `fullbody.gomgom.vn.general` |
| [`boss_p06_l15`](../../../assets/catalog/narrative-product.js#L1768) | [SCENARIO.md:1526](../../../lore/SCENARIO.md#L1526) | `after` `클리어 110` | 1 | `p06-plaza` | `clean:mungchi` · `fullbody.gomgom.vn.general` |
| [`c1p06_ep1`](../../../assets/catalog/narrative-product.js#L17352) | [SCENARIO.md:1221](../../../lore/SCENARIO.md#L1221) | `card` `진입 96` · `클리어 95` | 28 | `town-plaza` · `p06-entrance` | `clean:mungchi` · `clean:fox` · `clean:penguin` · `clean:nabi` · `clean:bori` · `fullbody.resident.vn.base` · `clean:sprite` |
| [`c1p06_ep3`](../../../assets/catalog/narrative-product.js#L18124) | [SCENARIO.md:1255](../../../lore/SCENARIO.md#L1255) | `after` `클리어 105` | 11 | `p06-entrance` | `clean:puppy` · `clean:mungchi` |
| [`c1p06_ep4`](../../../assets/catalog/narrative-product.js#L18358) | [SCENARIO.md:1271](../../../lore/SCENARIO.md#L1271) | `card` `진입 106` · `클리어 105` | 14 | `p06-plaza` | `fullbody.gomgom.vn.general` · `clean:mungchi` · `clean:sprite` · `clean:fox` |
| [`c1p06_memory_before`](../../../assets/catalog/narrative-product.js#L18652) | [SCENARIO.md:1290](../../../lore/SCENARIO.md#L1290) | `card` `진입 110` · `클리어 109` | 3 | `p06-plaza` | `clean:mungchi` · `clean:fox` |
| [`c1p06_theatre_after`](../../../assets/catalog/narrative-product.js#L18744) | [SCENARIO.md:1287](../../../lore/SCENARIO.md#L1287) | `after` `클리어 106` | 1 | `p06-plaza` | — |
| [`confession`](../../../assets/catalog/narrative-product.js#L11416) | [SCENARIO.md:993](../../../lore/SCENARIO.md#L993) | `after` `클리어 110` | 15 | `town-campfire` | `clean:mungchi` |
| [`br_p06_empty_costume`](../../../assets/catalog/narrative-product.js#L11674) | [SCENARIO.md:1014](../../../lore/SCENARIO.md#L1014) | `card` `진입 115` · `클리어 114` | 8 | `p06-plaza` · `p06-entrance` | `clean:mungchi` · `fullbody.gomgom.vn.king` · `clean:fox` · `clean:nabi` |
| [`c1p06_empty_costume_after`](../../../assets/catalog/narrative-product.js#L19368) | [SCENARIO.md:1337](../../../lore/SCENARIO.md#L1337) | `ending` `클리어 115` | 12 | `p06-plaza` · `p06-reopened` · `p06-entrance` | `clean:mungchi` · `clean:fox` · `clean:nabi` · `clean:puppy` |
| [`ending1`](../../../assets/catalog/narrative-product.js#L12032) | [SCENARIO.md:1035](../../../lore/SCENARIO.md#L1035) | `ending` — | 17 | `town-lit` | `clean:newt` · `clean:fox` · `clean:cat` · `clean:sprite` · `clean:penguin` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p06_ep9`](../../../assets/catalog/narrative-product.js#L20142) | [SCENARIO.md:1381](../../../lore/SCENARIO.md#L1381) | `ending` — | 10 | `town-lit` | `clean:penguin` · `clean:mungchi` · `fullbody.resident.vn.base` · `fullbody.chief.vn.base` |
| [`br_puppy_discover`](../../../assets/catalog/narrative-product.js#L35335) | [puppy.md:43](../cast/puppy.md#L43) | `after` `클리어 100` | 12 | `p06-entrance` | `clean:puppy` · `clean:mungchi` |

## 합류 · 11개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p02_ep3`](../../../assets/catalog/narrative-product.js#L5027) | [SCENARIO.md:370](../../../lore/SCENARIO.md#L370) | `event` `join:penguin` | 10 | `p02-comms` | `clean:mungchi` · `clean:penguin` |
| [`c1p03_ep2`](../../../assets/catalog/narrative-product.js#L9097) | [SCENARIO.md:683](../../../lore/SCENARIO.md#L683) | `event` `join:cat` | 8 | `town-lit` · `p03-home` | `clean:mungchi` · `clean:fox` · `fullbody.chief.vn.base` |
| [`c1p04_ep3`](../../../assets/catalog/narrative-product.js#L11815) | [SCENARIO.md:863](../../../lore/SCENARIO.md#L863) | `event` `join:sprite` | 18 | `town-lit` | `clean:fox` · `clean:sprite` · `clean:mungchi` · `clean:bori` |
| [`join_mungchi`](../../../assets/catalog/narrative-product.js#L12568) | [mungchi.md:70](../cast/mungchi.md#L70) | `event` `join:mungchi` | 9 | `p01-pass` | `clean:mungchi` |
| [`join_fox`](../../../assets/catalog/narrative-product.js#L16046) | [fox.md:70](../cast/fox.md#L70) | `event` `join:fox` | 12 | `p01-rest-stop` · `p01-rest-interior` | `clean:fox` · `clean:mungchi` |
| [`join_bori`](../../../assets/catalog/narrative-product.js#L19045) | [bori.md:77](../cast/bori.md#L77) | `event` `join:bori` | 5 | `p01-infirmary` | `clean:bori` |
| [`join_nabi`](../../../assets/catalog/narrative-product.js#L21510) | [nabi.md:63](../cast/nabi.md#L63) | `event` `join:nabi` | 17 | `p02-watchtower` | `clean:mungchi` · `clean:nabi` |
| [`br_penguin_join`](../../../assets/catalog/narrative-product.js#L23960) | [penguin.md:84](../cast/penguin.md#L84) | `event` `join:penguin` | 5 | `p02-comms` | `clean:penguin` |
| [`join_cat`](../../../assets/catalog/narrative-product.js#L27336) | [cat.md:95](../cast/cat.md#L95) | `event` `join:cat` | 8 | `p03-street` | `clean:cat` · `clean:mungchi` |
| [`join_sprite`](../../../assets/catalog/narrative-product.js#L30153) | [sprite.md:72](../cast/sprite.md#L72) | `event` `join:sprite` | 7 | `p04-memorial` | `clean:sprite` · `clean:mungchi` |
| [`join_newt`](../../../assets/catalog/narrative-product.js#L32455) | [newt.md:72](../cast/newt.md#L72) | `event` `join:newt` | 11 | `p05-workshop` | `clean:newt` · `clean:mungchi` · `clean:penguin` |
