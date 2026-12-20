# C01 서사 연결 인덱스 · 본편과 합류

[엔진 연결 지도](engine.md) · [정본과 공개 순서](canon.md) · [서사 검토 보드 #562](https://github.com/Ssuuks/Webpages/pull/562)

[C01 본편·합류](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

기준: [main `9583bb9`](https://github.com/Ssuuks/Webpages/commit/9583bb9fc999b4e50e64fbbf9150de449225cbd0). 승인 원고를 복사하지 않고 [공개 연결 대장](../narrative-intake.json)과 [제품 카탈로그](../../../assets/catalog/narrative-product.js)를 장면 ID로 맞춘 조회 스냅샷. **314개 장면 · 1309프레임 · 배경 키 28개 · 배우 아트 키 27개.** 대장·카탈로그 누락과 중복 없음. C02 초안 제외.

C1-P01 10 · C1-P02 13 · C1-P03 14 · C1-P04 13 · C1-P05 11 · C1-P06 13 · 합류 12 · 인연 43 · 모닥불 26 · 일상 159

- 연결 방향: **승인 원고 → 연결 대장 ID → 제품 장면 → [장면 조건](../../../assets/domain/narrative-condition.js)·[장면 큐](../../../assets/domain/scene.js) → [서사 화면](../../../assets/storyview.js)·[VN 플레이어](../../../assets/vn-player.js)**.
- 표시 키: 배경은 [장면 배경 매핑](../../../assets/settlementart.js), 배우 키·표정은 [초상 매핑](../../../assets/vn-pose.js)과 [납품 대장](../../../art-concepts/ART-DELIVERY.json). 표는 카탈로그가 **요청한 키**만 표시한다. 개별 그림 픽셀, 크롭, fallback, 승인 여부 및 실제 화면 확인을 대신하지 않는다.
- `after`/직전 장면 확인, 별·인연 포인트·동료·재출격 조건 등은 장면 ID를 눌러 전체 조건을 본다. 아래 순서는 조회용이며 플레이 순서가 아니다. 합류 이벤트 장면은 별도 표, 비이벤트 등장 장면은 지역 표에 있다. 선택 이벤트 시점은 플레이에 따라 달라진다.
- 검수는 [Test Lab 계약](../../../testlab/README.md)과 #562 기록으로 확인. 여기서 완료한 건 전체 정적 연결 대조이며, **314개를 재생하거나 개별 그림을 새로 검수하지 않았다.** 판정은 관련 PR과 실제 검수 기록을 따른다.


## 모래 고개 본편의 앞뒤 단서 (#599 후속)

- **L1 합류:** 뭉치가 떠나려 할 때 손을 들어 멈춘다. 뒤처진 한 명이 줄에 서고 나서 마지막 인원까지 다시 센다. 프롤로그에서 받은 역할을 첫 승리에서 행동으로 보여준다.
- **L5 발견 → 합류:** 길에서 소리를 들은 뒤 휴게소 문 앞에서만 출처를 확인한다. 문이 닫혀 있을 때 모루의 모습이나 행동을 직접 보지 않는다. 승리 뒤 문이 열리고 모루가 직접 이름을 말한 다음 뭉치가 이름을 부른다.
- **L10 구조:** L5 표지판에 뭉치가 그은 금을 다시 보면서 길이 반복됐음을 확인한다. 출격 전에는 일반 의료 인력의 요청, 승리 뒤에는 보리가 다친 주민을 치료하고 동행을 요청하는 순서다.
- **L15 → 첫 정착:** 셔틀 정류장에서도 같은 표지를 보고, 우락이가 물러난 뒤에는 같은 고개로 돌아오지 않는다. 불 꺼진 놀이공원이 보이지만 주민들을 먼저 모은다. 이 뒤 할머니의 정착 제안과 시설 나눔이 이어진다. 우락이가 누구를 기다렸는지와 생사는 이 구간에서 확정하지 않는다.

## C1-P01 · 10개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p01_l05`](../../../assets/catalog/narrative-product.js#L8) | [SCENARIO.md:1093](../../../lore/SCENARIO.md#L1093) | `after` `클리어 5` | 3 | `p01-rest-stop` | `fullbody.urak.vn.general` |
| [`boss_p01_l10`](../../../assets/catalog/narrative-product.js#L86) | [SCENARIO.md:1098](../../../lore/SCENARIO.md#L1098) | `after` `클리어 10` | 3 | `p01-infirmary` | `fullbody.urak.vn.general` |
| [`prologue`](../../../assets/catalog/narrative-product.js#L1222) | [SCENARIO.md:105](../../../lore/SCENARIO.md#L105) | `first` `클리어 0` | 9 | `black` · `p01-dawn` | `clean:mungchi` |
| [`p01_ep2`](../../../assets/catalog/narrative-product.js#L1352) | [SCENARIO.md:118](../../../lore/SCENARIO.md#L118) | `card` `진입 5` · `클리어 4` | 5 | `p01-pass` | `clean:mungchi` |
| [`p01_ep3`](../../../assets/catalog/narrative-product.js#L1468) | [SCENARIO.md:128](../../../lore/SCENARIO.md#L128) | `card` `진입 10` · `클리어 9` | 4 | `p01-pass` · `p01-infirmary` | `clean:mungchi` · `fullbody.medic.vn.base` |
| [`p01_boss`](../../../assets/catalog/narrative-product.js#L1575) | [SCENARIO.md:139](../../../lore/SCENARIO.md#L139) | `card` `진입 15` · `클리어 14` | 7 | `p01-shuttle` | `clean:mungchi` · `fullbody.urak.vn.king` |
| [`dawn1_1`](../../../assets/catalog/narrative-product.js#L1745) | [SCENARIO.md:151](../../../lore/SCENARIO.md#L151) | `after` `클리어 15` | 5 | `p01-shuttle` · `p01-dawn` | `fullbody.urak.vn.king` · `clean:mungchi` |
| [`p01_settlement`](../../../assets/catalog/narrative-product.js#L1846) | [SCENARIO.md:161](../../../lore/SCENARIO.md#L161) | `after` `클리어 15` | 17 | `town-plaza` | `fullbody.resident.vn.base` · `fullbody.p01Elder.vn.base` · `clean:fox` · `clean:bori` · `clean:mungchi` |
| [`br_fox_discover`](../../../assets/catalog/narrative-product.js#L15903) | [fox.md:44](../../../work/base-remaster/cast/fox.md#L44) | `card` `진입 5` · `클리어 4` | 4 | `p01-rest-stop` | `clean:fox` |
| [`br_bori_discover`](../../../assets/catalog/narrative-product.js#L18633) | [bori.md:51](../../../work/base-remaster/cast/bori.md#L51) | `after` `클리어 10` | 15 | `p01-infirmary` | `clean:mungchi` · `clean:bori` |

## C1-P02 · 13개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p02_l05`](../../../assets/catalog/narrative-product.js#L164) | [SCENARIO.md:1103](../../../lore/SCENARIO.md#L1103) | `after` `클리어 20` | 2 | `p02-watchtower` | `fullbody.bingsu.vn.general` |
| [`boss_p02_l10`](../../../assets/catalog/narrative-product.js#L227) | [SCENARIO.md:1107](../../../lore/SCENARIO.md#L1107) | `after` `클리어 25` | 3 | `p02-watchtower` | `fullbody.bingsu.vn.general` |
| [`boss_p02_l15`](../../../assets/catalog/narrative-product.js#L305) | [SCENARIO.md:1112](../../../lore/SCENARIO.md#L1112) | `after` `클리어 30` | 2 | `p02-comms` | `fullbody.bingsu.vn.general` |
| [`br_p02_roof`](../../../assets/catalog/narrative-product.js#L2182) | [SCENARIO.md:252](../../../lore/SCENARIO.md#L252) | `after` `클리어 gte 15` · `클리어 lte 19` | 7 | `town-plaza` | `clean:fox` · `fullbody.resident.vn.base` · `fullbody.p01Elder.vn.base` |
| [`c1p02_ep0`](../../../assets/catalog/narrative-product.js#L2359) | [SCENARIO.md:252](../../../lore/SCENARIO.md#L252) | `card` `진입 16` · `클리어 15` | 9 | `town-plaza` | `clean:fox` · `clean:mungchi` · `fullbody.p01Elder.vn.base` |
| [`br_p02_chief`](../../../assets/catalog/narrative-product.js#L2571) | [SCENARIO.md:276](../../../lore/SCENARIO.md#L276) | `after` — | 7 | `town-plaza` | `fullbody.resident.vn.base` · `fullbody.p01Elder.vn.base` · `clean:mungchi` |
| [`br_p02_familiar_face`](../../../assets/catalog/narrative-product.js#L2687) | [SCENARIO.md:276](../../../lore/SCENARIO.md#L276) | `after` `클리어 gte 21` · `클리어 lte 24` | 8 | `town-plaza` | `fullbody.resident.vn.base` · `fullbody.chief.vn.base` |
| [`raid_form`](../../../assets/catalog/narrative-product.js#L2840) | [SCENARIO.md:276](../../../lore/SCENARIO.md#L276) | `after` `클리어 20` | 21 | `town-night` · `town-plaza` | `fullbody.resident.vn.base` · `fullbody.bcast.vn.base` · `fullbody.p01Elder.vn.base` · `clean:bori` · `clean:fox` · `clean:mungchi` |
| [`c1p02_ep2`](../../../assets/catalog/narrative-product.js#L3178) | [SCENARIO.md:327](../../../lore/SCENARIO.md#L327) | `card` `진입 25` · `클리어 24` | 2 | `p02-watchtower` | `clean:mungchi` |
| [`c1p02_ep2_after`](../../../assets/catalog/narrative-product.js#L3249) | [SCENARIO.md:333](../../../lore/SCENARIO.md#L333) | `after` `클리어 25` | 1 | `p02-watchtower` | `clean:nabi` |
| [`dawn1_2`](../../../assets/catalog/narrative-product.js#L3517) | [SCENARIO.md:369](../../../lore/SCENARIO.md#L369) | `after` `클리어 35` | 27 | `p02-watchtower` · `p02-comms` · `town-lit` | `clean:nabi` · `fullbody.bingsu.vn.king` · `clean:mungchi` · `clean:penguin` · `fullbody.resident.vn.base` · `fullbody.chief.vn.base` |
| [`c1p02_bingsu_before`](../../../assets/catalog/narrative-product.js#L4117) | [SCENARIO.md:357](../../../lore/SCENARIO.md#L357) | `card` `진입 35` · `클리어 34` | 8 | `p02-watchtower` | `clean:nabi` · `clean:penguin` · `clean:mungchi` · `fullbody.bingsu.vn.king` |
| [`br_penguin_discover`](../../../assets/catalog/narrative-product.js#L23690) | [penguin.md:58](../../../work/base-remaster/cast/penguin.md#L58) | `card` `진입 30` · `클리어 29` | 11 | `p02-comms` | `clean:penguin` |

## C1-P03 · 14개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p03_l05`](../../../assets/catalog/narrative-product.js#L368) | [SCENARIO.md:1116](../../../lore/SCENARIO.md#L1116) | `after` `클리어 40` | 3 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`boss_p03_l10`](../../../assets/catalog/narrative-product.js#L446) | [SCENARIO.md:1121](../../../lore/SCENARIO.md#L1121) | `after` `클리어 45` | 3 | `p03-home` | `fullbody.jangchang.vn.general` |
| [`p03_l15_boss_encounter`](../../../assets/catalog/narrative-product.js#L524) | [SCENARIO.md:1126](../../../lore/SCENARIO.md#L1126) | `card` `진입 50` · `클리어 49` | 2 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`boss_p03_l15`](../../../assets/catalog/narrative-product.js#L595) | [SCENARIO.md:1126](../../../lore/SCENARIO.md#L1126) | `after` `클리어 50` | 1 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`br_p03_city_entry`](../../../assets/catalog/narrative-product.js#L4326) | [SCENARIO.md:474](../../../lore/SCENARIO.md#L474) | `card` `진입 36` · `클리어 35` | 8 | `town-plaza` | `fullbody.chief.vn.base` · `clean:fox` · `clean:penguin` · `clean:mungchi` |
| [`c1p03_ep3`](../../../assets/catalog/narrative-product.js#L4691) | [SCENARIO.md:499](../../../lore/SCENARIO.md#L499) | `after` `클리어 50` | 25 | `town-lit` | `clean:cat` · `clean:fox` · `clean:mungchi` · `clean:nabi` · `clean:bori` · `clean:penguin` · `fullbody.chief.vn.base` · `clean:resident` |
| [`c1p03_ep4`](../../../assets/catalog/narrative-product.js#L5225) | [SCENARIO.md:529](../../../lore/SCENARIO.md#L529) | `card` `진입 55` · `클리어 54` | 10 | `p03-office` | `clean:cat` · `fullbody.resident.vn.base` · `fullbody.jangchang.vn.king` |
| [`c1p03_ep4_after`](../../../assets/catalog/narrative-product.js#L5427) | [SCENARIO.md:540](../../../lore/SCENARIO.md#L540) | `after` `클리어 55` | 8 | `p03-office` | `clean:cat` · `fullbody.jangchang.vn.king` · `clean:mungchi` |
| [`c1p03_ep5`](../../../assets/catalog/narrative-product.js#L5604) | [SCENARIO.md:552](../../../lore/SCENARIO.md#L552) | `after` `클리어 55` | 10 | `p03-archive` | `clean:penguin` · `clean:nabi` · `clean:mungchi` · `clean:cat` |
| [`dawn1_3`](../../../assets/catalog/narrative-product.js#L5783) | [SCENARIO.md:566](../../../lore/SCENARIO.md#L566) | `after` `클리어 55` | 5 | `p03-open-road` | `clean:penguin` |
| [`c1p03_ep7`](../../../assets/catalog/narrative-product.js#L5870) | [SCENARIO.md:573](../../../lore/SCENARIO.md#L573) | `after` `클리어 55` | 16 | `town-lit` · `p03-street` | `clean:mungchi` · `clean:cat` · `clean:resident` · `clean:bori` · `clean:fox` |
| [`c1p03_cat_before`](../../../assets/catalog/narrative-product.js#L26503) | [cat.md:69](../../../work/base-remaster/cast/cat.md#L69) | `card` `진입 40` · `클리어 39` | 9 | `p03-office` | `clean:cat` · `clean:mungchi` |
| [`br_cat_discover`](../../../assets/catalog/narrative-product.js#L26733) | [cat.md:43](../../../work/base-remaster/cast/cat.md#L43) | `after` `클리어 40` | 15 | `p03-office` | `clean:cat` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`br_cat_sortie`](../../../assets/catalog/narrative-product.js#L27063) | [cat.md:1534](../../../work/base-remaster/cast/cat.md#L1534) | `card` `진입 45` · `클리어 44` | 8 | `town-lit` | `clean:mungchi` · `clean:cat` |

## C1-P04 · 13개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p04_l05`](../../../assets/catalog/narrative-product.js#L643) | [SCENARIO.md:1131](../../../lore/SCENARIO.md#L1131) | `after` `클리어 60` | 2 | `p04-forest` | `fullbody.bogeul.vn.general` |
| [`boss_p04_l10`](../../../assets/catalog/narrative-product.js#L706) | [SCENARIO.md:1135](../../../lore/SCENARIO.md#L1135) | `after` `클리어 65` | 3 | `p04-forest` | `fullbody.bogeul.vn.general` |
| [`boss_p04_l16`](../../../assets/catalog/narrative-product.js#L784) | [SCENARIO.md:1140](../../../lore/SCENARIO.md#L1140) | `after` `클리어 71` | 2 | `p04-memorial` | `fullbody.bogeul.vn.general` |
| [`br_p04_forest_entry`](../../../assets/catalog/narrative-product.js#L6185) | [SCENARIO.md:627](../../../lore/SCENARIO.md#L627) | `card` `진입 56` · `클리어 55` | 7 | `p04-forest` | `clean:fox` · `clean:bori` · `clean:mungchi` |
| [`c1p04_ep2`](../../../assets/catalog/narrative-product.js#L6355) | [SCENARIO.md:639](../../../lore/SCENARIO.md#L639) | `card` `진입 61` · `클리어 60` | 12 | `p04-forest` | `clean:fox` · `clean:sprite` |
| [`c1p04_ep4`](../../../assets/catalog/narrative-product.js#L7037) | [SCENARIO.md:676](../../../lore/SCENARIO.md#L676) | `card` `진입 66` · `클리어 65` | 10 | `p04-forest` · `town-plaza` | `clean:sprite` · `fullbody.resident.vn.base` · `clean:penguin` · `clean:cat` · `clean:bori` |
| [`c1p04_infirmary_after`](../../../assets/catalog/narrative-product.js#L7264) | [SCENARIO.md:687](../../../lore/SCENARIO.md#L687) | `after` `클리어 66` | 4 | `town-plaza` | `clean:bori` · `fullbody.medic.vn.base` |
| [`c1p04_ep5`](../../../assets/catalog/narrative-product.js#L7363) | [SCENARIO.md:694](../../../lore/SCENARIO.md#L694) | `card` `진입 71` · `클리어 70` | 17 | `p04-memorial` | `clean:fox` · `clean:sprite` · `clean:mungchi` · `fullbody.bogeul.vn.general` |
| [`c1p04_scout_after`](../../../assets/catalog/narrative-product.js#L7749) | [SCENARIO.md:712](../../../lore/SCENARIO.md#L712) | `after` `클리어 71` | 4 | `town-lit` | `clean:sprite` · `clean:cat` · `fullbody.resident.vn.base` |
| [`c1p04_ep6`](../../../assets/catalog/narrative-product.js#L7866) | [SCENARIO.md:721](../../../lore/SCENARIO.md#L721) | `after` `클리어 75` | 6 | `p04-memorial` | `fullbody.bogeul.vn.king` · `clean:sprite` |
| [`dawn1_4`](../../../assets/catalog/narrative-product.js#L7994) | [SCENARIO.md:728](../../../lore/SCENARIO.md#L728) | `after` `클리어 75` | 11 | `p04-memorial` | `clean:cat` · `clean:mungchi` · `clean:penguin` |
| [`c1p04_ep8`](../../../assets/catalog/narrative-product.js#L8258) | [SCENARIO.md:741](../../../lore/SCENARIO.md#L741) | `after` `클리어 75` | 10 | `p04-memorial` | `clean:sprite` · `clean:fox` |
| [`br_sprite_discover`](../../../assets/catalog/narrative-product.js#L29909) | [sprite.md:46](../../../work/base-remaster/cast/sprite.md#L46) | `after` `클리어 60` | 7 | `p04-forest` | `clean:sprite` · `clean:mungchi` |

## C1-P05 · 11개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p05_l05`](../../../assets/catalog/narrative-product.js#L847) | [SCENARIO.md:1144](../../../lore/SCENARIO.md#L1144) | `after` `클리어 80` | 3 | `p05-workshop` | `fullbody.hareuruk.vn.general` |
| [`boss_p05_l10`](../../../assets/catalog/narrative-product.js#L925) | [SCENARIO.md:1149](../../../lore/SCENARIO.md#L1149) | `after` `클리어 85` | 2 | `p05-plant` | `fullbody.hareuruk.vn.general` |
| [`boss_p05_l16`](../../../assets/catalog/narrative-product.js#L988) | [SCENARIO.md:1153](../../../lore/SCENARIO.md#L1153) | `after` `클리어 91` | 3 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` |
| [`br_p05_volcano_entry`](../../../assets/catalog/narrative-product.js#L8501) | [SCENARIO.md:783](../../../lore/SCENARIO.md#L783) | `card` `진입 76` · `클리어 75` | 8 | `town-night` | `clean:fox` · `clean:penguin` · `clean:cat` · `clean:sprite` · `clean:mungchi` |
| [`c1p05_ep2`](../../../assets/catalog/narrative-product.js#L8673) | [SCENARIO.md:799](../../../lore/SCENARIO.md#L799) | `card` `진입 81` · `클리어 80` | 13 | `p05-plant` | `clean:mungchi` · `clean:newt` · `fullbody.hareuruk.vn.general` |
| [`c1p05_ep3`](../../../assets/catalog/narrative-product.js#L8969) | [SCENARIO.md:814](../../../lore/SCENARIO.md#L814) | `after` `클리어 85` | 7 | `p05-workshop` · `p05-valley` | `clean:newt` · `clean:fox` · `clean:mungchi` · `clean:cat` |
| [`c1p05_ep3_l15`](../../../assets/catalog/narrative-product.js#L9149) | [SCENARIO.md:814](../../../lore/SCENARIO.md#L814) | `after` `클리어 90` | 5 | `p05-workshop` | `clean:newt` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`c1p05_ep4`](../../../assets/catalog/narrative-product.js#L9287) | [SCENARIO.md:834](../../../lore/SCENARIO.md#L834) | `card` `진입 91` · `클리어 90` | 12 | `p05-plant` | `clean:newt` · `fullbody.hareuruk.vn.general` · `clean:mungchi` · `clean:cat` |
| [`c1p05_ep5`](../../../assets/catalog/narrative-product.js#L9580) | [SCENARIO.md:849](../../../lore/SCENARIO.md#L849) | `card` `진입 95` · `클리어 94` | 9 | `p05-plant` | `clean:newt` · `fullbody.hareuruk.vn.king` · `clean:mungchi` |
| [`c1p05_ep6`](../../../assets/catalog/narrative-product.js#L9810) | [SCENARIO.md:861](../../../lore/SCENARIO.md#L861) | `after` `클리어 95` | 7 | `p05-plant` · `p05-control` | `clean:mungchi` · `clean:newt` · `clean:cat` |
| [`dawn1_5`](../../../assets/catalog/narrative-product.js#L9990) | [SCENARIO.md:871](../../../lore/SCENARIO.md#L871) | `after` `클리어 95` | 23 | `town-lit` | `clean:fox` · `clean:penguin` · `clean:sprite` · `clean:newt` · `clean:cat` · `fullbody.resident.vn.base` · `clean:mungchi` |

## C1-P06 · 13개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p06_l05`](../../../assets/catalog/narrative-product.js#L1072) | [SCENARIO.md:1158](../../../lore/SCENARIO.md#L1158) | `after` `클리어 100` | 1 | `p06-entrance` | `fullbody.gomgom.vn.general` |
| [`boss_p06_l11`](../../../assets/catalog/narrative-product.js#L1120) | [SCENARIO.md:1161](../../../lore/SCENARIO.md#L1161) | `after` `클리어 106` | 1 | `p06-plaza` | `fullbody.gomgom.vn.general` |
| [`boss_p06_l15`](../../../assets/catalog/narrative-product.js#L1168) | [SCENARIO.md:1164](../../../lore/SCENARIO.md#L1164) | `after` `클리어 110` | 1 | `p06-plaza` | `clean:mungchi` · `fullbody.gomgom.vn.general` |
| [`c1p06_ep1`](../../../assets/catalog/narrative-product.js#L10493) | [SCENARIO.md:938](../../../lore/SCENARIO.md#L938) | `card` `진입 96` · `클리어 95` | 23 | `p06-reopened` · `p06-entrance` · `town-lit` | `clean:mungchi` · `clean:fox` · `clean:penguin` · `clean:nabi` · `clean:sprite` |
| [`c1p06_ep4`](../../../assets/catalog/narrative-product.js#L10974) | [SCENARIO.md:970](../../../lore/SCENARIO.md#L970) | `card` `진입 106` · `클리어 105` | 10 | `p06-plaza` | `clean:sprite` · `fullbody.gomgom.vn.general` · `clean:mungchi` · `clean:fox` |
| [`c1p06_memory_before`](../../../assets/catalog/narrative-product.js#L11213) | [SCENARIO.md:985](../../../lore/SCENARIO.md#L985) | `card` `진입 110` · `클리어 109` | 3 | `p06-plaza` | `clean:mungchi` · `clean:fox` |
| [`c1p06_theatre_after`](../../../assets/catalog/narrative-product.js#L11305) | [SCENARIO.md:982](../../../lore/SCENARIO.md#L982) | `after` `클리어 106` | 1 | `p06-plaza` | — |
| [`confession`](../../../assets/catalog/narrative-product.js#L11346) | [SCENARIO.md:991](../../../lore/SCENARIO.md#L991) | `after` `클리어 110` | 15 | `town-campfire` | `clean:mungchi` |
| [`br_p06_empty_costume`](../../../assets/catalog/narrative-product.js#L11604) | [SCENARIO.md:1012](../../../lore/SCENARIO.md#L1012) | `card` `진입 115` · `클리어 114` | 8 | `p06-plaza` · `p06-entrance` | `clean:mungchi` · `fullbody.gomgom.vn.king` · `clean:fox` · `clean:nabi` |
| [`c1p06_empty_costume_after`](../../../assets/catalog/narrative-product.js#L11782) | [SCENARIO.md:1023](../../../lore/SCENARIO.md#L1023) | `ending` `클리어 115` | 7 | `p06-plaza` · `p06-entrance` | `clean:nabi` · `clean:mungchi` · `clean:fox` · `clean:puppy` |
| [`ending1`](../../../assets/catalog/narrative-product.js#L11962) | [SCENARIO.md:1033](../../../lore/SCENARIO.md#L1033) | `ending` — | 17 | `town-lit` | `clean:newt` · `clean:fox` · `clean:cat` · `clean:sprite` · `clean:penguin` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p06_ep9`](../../../assets/catalog/narrative-product.js#L12344) | [SCENARIO.md:1053](../../../lore/SCENARIO.md#L1053) | `ending` — | 7 | `town-lit` | `clean:penguin` · `clean:mungchi` · `fullbody.resident.vn.base` · `fullbody.chief.vn.base` |
| [`br_puppy_discover`](../../../assets/catalog/narrative-product.js#L35271) | [puppy.md:43](../../../work/base-remaster/cast/puppy.md#L43) | `after` `클리어 100` | 12 | `p06-entrance` | `clean:puppy` · `clean:mungchi` |

## 합류 · 12개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p02_nabi_training`](../../../assets/catalog/narrative-product.js#L3297) | [SCENARIO.md:338](../../../lore/SCENARIO.md#L338) | `event` `join:nabi` | 3 | `p02-watchtower` | `clean:nabi` · `fullbody.resident.vn.base` |
| [`c1p02_ep3`](../../../assets/catalog/narrative-product.js#L3380) | [SCENARIO.md:344](../../../lore/SCENARIO.md#L344) | `event` `join:penguin` | 5 | `p02-comms` | `clean:penguin` · `clean:mungchi` |
| [`c1p03_ep2`](../../../assets/catalog/narrative-product.js#L4517) | [SCENARIO.md:488](../../../lore/SCENARIO.md#L488) | `event` `join:cat` | 8 | `town-lit` · `p03-home` | `clean:fox` · `clean:mungchi` |
| [`c1p04_ep3`](../../../assets/catalog/narrative-product.js#L6648) | [SCENARIO.md:655](../../../lore/SCENARIO.md#L655) | `event` `join:sprite` | 17 | `town-lit` | `clean:sprite` · `clean:fox` · `clean:mungchi` · `clean:bori` |
| [`join_mungchi`](../../../assets/catalog/narrative-product.js#L12498) | [mungchi.md:70](../../../work/base-remaster/cast/mungchi.md#L70) | `event` `join:mungchi` | 9 | `p01-pass` | `clean:mungchi` |
| [`join_fox`](../../../assets/catalog/narrative-product.js#L16004) | [fox.md:70](../../../work/base-remaster/cast/fox.md#L70) | `event` `join:fox` | 12 | `p01-rest-stop` · `p01-rest-interior` | `clean:fox` · `clean:mungchi` |
| [`join_bori`](../../../assets/catalog/narrative-product.js#L18981) | [bori.md:77](../../../work/base-remaster/cast/bori.md#L77) | `event` `join:bori` | 5 | `p01-infirmary` | `clean:bori` |
| [`join_nabi`](../../../assets/catalog/narrative-product.js#L21446) | [nabi.md:63](../../../work/base-remaster/cast/nabi.md#L63) | `event` `join:nabi` | 17 | `p02-watchtower` | `clean:mungchi` · `clean:nabi` |
| [`br_penguin_join`](../../../assets/catalog/narrative-product.js#L23896) | [penguin.md:84](../../../work/base-remaster/cast/penguin.md#L84) | `event` `join:penguin` | 5 | `p02-comms` | `clean:penguin` |
| [`join_cat`](../../../assets/catalog/narrative-product.js#L27272) | [cat.md:95](../../../work/base-remaster/cast/cat.md#L95) | `event` `join:cat` | 8 | `p03-street` | `clean:cat` · `clean:mungchi` |
| [`join_sprite`](../../../assets/catalog/narrative-product.js#L30089) | [sprite.md:72](../../../work/base-remaster/cast/sprite.md#L72) | `event` `join:sprite` | 7 | `p04-memorial` | `clean:sprite` · `clean:mungchi` |
| [`join_newt`](../../../assets/catalog/narrative-product.js#L32391) | [newt.md:72](../../../work/base-remaster/cast/newt.md#L72) | `event` `join:newt` | 11 | `p05-workshop` | `clean:newt` · `clean:mungchi` · `clean:penguin` |

