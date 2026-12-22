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
| [`boss_p01_l05`](../../../assets/catalog/narrative-product.js#L8) | [SCENARIO.md:1095](../../../lore/SCENARIO.md#L1095) | `after` `클리어 5` | 3 | `p01-rest-stop` | `fullbody.urak.vn.general` |
| [`boss_p01_l10`](../../../assets/catalog/narrative-product.js#L86) | [SCENARIO.md:1100](../../../lore/SCENARIO.md#L1100) | `after` `클리어 10` | 3 | `p01-infirmary` | `fullbody.urak.vn.general` |
| [`prologue`](../../../assets/catalog/narrative-product.js#L1222) | [SCENARIO.md:105](../../../lore/SCENARIO.md#L105) | `first` `클리어 0` | 9 | `black` · `p01-dawn` | `clean:mungchi` |
| [`p01_ep2`](../../../assets/catalog/narrative-product.js#L1369) | [SCENARIO.md:118](../../../lore/SCENARIO.md#L118) | `card` `진입 5` · `클리어 4` | 6 | `p01-pass` · `p01-rest-stop` | `clean:mungchi` |
| [`p01_ep3`](../../../assets/catalog/narrative-product.js#L1495) | [SCENARIO.md:129](../../../lore/SCENARIO.md#L129) | `card` `진입 10` · `클리어 9` | 4 | `p01-pass` · `p01-infirmary` | `clean:mungchi` · `fullbody.medic.vn.base` |
| [`p01_boss`](../../../assets/catalog/narrative-product.js#L1608) | [SCENARIO.md:140](../../../lore/SCENARIO.md#L140) | `card` `진입 15` · `클리어 14` | 8 | `p01-shuttle` | `clean:mungchi` · `fullbody.urak.vn.king` |
| [`dawn1_1`](../../../assets/catalog/narrative-product.js#L1802) | [SCENARIO.md:153](../../../lore/SCENARIO.md#L153) | `after` `클리어 15` | 5 | `p01-shuttle` · `p01-dawn` | `fullbody.urak.vn.king` · `clean:mungchi` |
| [`p01_settlement`](../../../assets/catalog/narrative-product.js#L2137) | [SCENARIO.md:166](../../../lore/SCENARIO.md#L166) | `after` `클리어 15` | 23 | `town-plaza` · `town-campfire` | `clean:mungchi` · `fullbody.resident.vn.base` · `clean:fox` · `fullbody.p01Elder.vn.base` |
| [`br_fox_discover`](../../../assets/catalog/narrative-product.js#L15973) | [fox.md:44](../cast/fox.md#L44) | `card` `진입 5` · `클리어 4` | 4 | `p01-rest-stop` | — |
| [`br_bori_discover`](../../../assets/catalog/narrative-product.js#L18691) | [bori.md:51](../cast/bori.md#L51) | `after` `클리어 10` | 15 | `p01-infirmary` | `clean:mungchi` · `clean:bori` · `fullbody.bori.vn.base` |

## P02 · 첫 경보, 안전 복귀와 촌장 호칭

[시나리오](../../../lore/SCENARIO.md#L309-L329)는 첫 방어가 정산된 안전 복귀 후 촌장 취임, 이후 안전 방문에서 ‘낯익은 얼굴’을 둔다. 제품의 [촌장 취임](../../../assets/catalog/narrative-product.js#L2641)은 안전 복귀 여부를 확인하지만, [낯익은 얼굴](../../../assets/catalog/narrative-product.js#L2757)은 L21~24와 `raid_form` 열람만 확인한다. 실제 N01 큐에 동일한 L21 방문 조건을 넣으면 경보 미정산 상태에서는 ‘낯익은 얼굴’만 열리고, 정산을 넣으면 ‘촌장 취임 → 낯익은 얼굴’이 된다. 전자는 첫 취임 전에 촌장 호칭이 나올 수 있는 상태다. 소스·합성 큐 검증이며 전체 제품 경로로 재생한 결과는 아니다. 해당 수정을 검토할 때 첫 방어 자체를 필수로 만들지 않고, 안전 조건 및 선택 이벤트의 유효 기간을 따로 정한다.

## C1-P02 · 12개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p02_l05`](../../../assets/catalog/narrative-product.js#L164) | [SCENARIO.md:1105](../../../lore/SCENARIO.md#L1105) | `after` `클리어 20` | 2 | `p02-watchtower` | `fullbody.bingsu.vn.general` |
| [`boss_p02_l10`](../../../assets/catalog/narrative-product.js#L227) | [SCENARIO.md:1109](../../../lore/SCENARIO.md#L1109) | `after` `클리어 25` | 3 | `p02-watchtower` | `fullbody.bingsu.vn.general` |
| [`boss_p02_l15`](../../../assets/catalog/narrative-product.js#L305) | [SCENARIO.md:1114](../../../lore/SCENARIO.md#L1114) | `after` `클리어 30` | 2 | `p02-comms` | `fullbody.bingsu.vn.general` |
| [`c1p02_ep0`](../../../assets/catalog/narrative-product.js#L2819) | [SCENARIO.md:267](../../../lore/SCENARIO.md#L267) | `card` `진입 16` · `클리어 15` | 15 | `town-plaza` · `p02-outskirts` | `clean:fox` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`br_p02_chief`](../../../assets/catalog/narrative-product.js#L2641) | [SCENARIO.md:278](../../../lore/SCENARIO.md#L278) | `after` — | 7 | `town-plaza` | `fullbody.resident.vn.base` · `fullbody.p01Elder.vn.base` · `clean:mungchi` |
| [`raid_form`](../../../assets/catalog/narrative-product.js#L2910) | [SCENARIO.md:278](../../../lore/SCENARIO.md#L278) | `after` `클리어 20` | 21 | `town-night` · `town-plaza` | `fullbody.resident.vn.base` · `fullbody.bcast.vn.base` · `fullbody.p01Elder.vn.base` · `clean:bori` · `clean:fox` · `clean:mungchi` |
| [`c1p02_ep2`](../../../assets/catalog/narrative-product.js#L3248) | [SCENARIO.md:329](../../../lore/SCENARIO.md#L329) | `card` `진입 25` · `클리어 24` | 2 | `p02-watchtower` | `clean:mungchi` |
| [`c1p02_ep2_after`](../../../assets/catalog/narrative-product.js#L3319) | [SCENARIO.md:335](../../../lore/SCENARIO.md#L335) | `after` `클리어 25` | 1 | `p02-watchtower` | `clean:nabi` |
| [`c1p02_arsenal`](../../../assets/catalog/narrative-product.js#L4265) | [SCENARIO.md:393](../../../lore/SCENARIO.md#L393) | `card` `진입 31` · `클리어 30` | 8 | `p02-outskirts` | `clean:mungchi` · `clean:penguin` |
| [`dawn1_2`](../../../assets/catalog/narrative-product.js#L4702) | [SCENARIO.md:412](../../../lore/SCENARIO.md#L412) | `after` `클리어 35` | 12 | `p02-watchtower` · `p02-dawn` · `p02-comms` | `clean:nabi` · `fullbody.bingsu.vn.king` · `clean:mungchi` · `clean:penguin` |
| [`c1p02_bingsu_before`](../../../assets/catalog/narrative-product.js#L4187) | [SCENARIO.md:359](../../../lore/SCENARIO.md#L359) | `card` `진입 35` · `클리어 34` | 8 | `p02-watchtower` | `clean:nabi` · `clean:penguin` · `clean:mungchi` · `fullbody.bingsu.vn.king` |
| [`br_penguin_discover`](../../../assets/catalog/narrative-product.js#L23754) | [penguin.md:58](../cast/penguin.md#L58) | `card` `진입 30` · `클리어 29` | 11 | `p02-comms` | `clean:penguin` |


## 마을 귀환 · 9개

출격에서 마을로 돌아올 때 하나씩 나오는 선택 장면이다. 밤 행렬 경보 중에는 나오지 않고, 놓쳐도 본편 조건에 영향이 없다. 장면이 끝나면 실제로 열려 있고 아직 쓰지 않은 기능만 기존 해금 안내로 이어진다([`MAJOR_UNLOCKS`](../../../assets/br.js)).

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p01_town_soup`](../../../assets/catalog/narrative-product.js#L5217) | [SCENARIO.md:437](../../../lore/SCENARIO.md#L437) | 마을 귀환 · L15–19 | 10 | `town-plaza` | `clean:fox` · `clean:mungchi` · `fullbody.p01Elder.vn.base` |
| [`c1p01_town_clinic`](../../../assets/catalog/narrative-product.js#L5475) | [SCENARIO.md:449](../../../lore/SCENARIO.md#L449) | 마을 귀환 · L15–19 | 10 | `town-plaza` | `fullbody.resident.vn.base` · `clean:bori` |
| [`br_p02_roof`](../../../assets/catalog/narrative-product.js#L2603) | [SCENARIO.md:461](../../../lore/SCENARIO.md#L461) | 마을 귀환 · L15–19 | 8 | `town-plaza` | `fullbody.resident.vn.base` · `fullbody.p01Elder.vn.base` · `clean:fox` |
| [`br_p02_familiar_face`](../../../assets/catalog/narrative-product.js#L3276) | [SCENARIO.md:286](../../../lore/SCENARIO.md#L286) | 마을 귀환 · L21–35 · 촌장 취임 뒤 | 8 | `town-plaza` | `fullbody.chief.vn.base` |
| [`c1p02_nabi_training`](../../../assets/catalog/narrative-product.js#L4023) | [SCENARIO.md:359](../../../lore/SCENARIO.md#L359) | 마을 귀환 · L25–55 · 나비 보유 → 저격조 안내 | 8 | `town-plaza` | `clean:nabi` · `fullbody.resident.vn.base` |
| [`c1p02_town_bell`](../../../assets/catalog/narrative-product.js#L5715) | [SCENARIO.md:471](../../../lore/SCENARIO.md#L471) | 마을 귀환 · L30–55 · 방울 보유 → 종탑 안내 | 12 | `town-plaza` | `clean:penguin` · `fullbody.resident.vn.base` · `clean:fox` |
| [`c1p02_town_crater`](../../../assets/catalog/narrative-product.js#L6009) | [SCENARIO.md:485](../../../lore/SCENARIO.md#L485) | 마을 귀환 · L31–115 · 중화기조 개방 → 중화기조 안내 | 11 | `town-plaza` | `clean:mungchi` · `fullbody.resident.vn.base` · `clean:fox` |
| [`c1p02_town_lamp`](../../../assets/catalog/narrative-product.js#L6279) | [SCENARIO.md:498](../../../lore/SCENARIO.md#L498) | 마을 귀환 · L35–55 · 촌장 취임 뒤 → 조명등 안내 | 10 | `town-night` | `clean:mungchi` · `clean:fox` · `fullbody.chief.vn.base` · `fullbody.resident.vn.base` |
| [`c1p02_town_high_place`](../../../assets/catalog/narrative-product.js#L6521) | [SCENARIO.md:510](../../../lore/SCENARIO.md#L510) | 마을 귀환 · L35–55 · 나비·방울 보유 | 10 | `town-lit` | `clean:penguin` · `clean:nabi` |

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
| [`boss_p03_l05`](../../../assets/catalog/narrative-product.js#L368) | [SCENARIO.md:1118](../../../lore/SCENARIO.md#L1118) | `after` `클리어 40` | 3 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`boss_p03_l10`](../../../assets/catalog/narrative-product.js#L446) | [SCENARIO.md:1123](../../../lore/SCENARIO.md#L1123) | `after` `클리어 45` | 3 | `p03-home` | `fullbody.jangchang.vn.general` |
| [`p03_l15_boss_encounter`](../../../assets/catalog/narrative-product.js#L524) | [SCENARIO.md:1128](../../../lore/SCENARIO.md#L1128) | `card` `진입 50` · `클리어 49` | 2 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`boss_p03_l15`](../../../assets/catalog/narrative-product.js#L595) | [SCENARIO.md:1128](../../../lore/SCENARIO.md#L1128) | `after` `클리어 50` | 1 | `p03-street` | `fullbody.jangchang.vn.general` |
| [`br_p03_city_entry`](../../../assets/catalog/narrative-product.js#L4396) | [SCENARIO.md:476](../../../lore/SCENARIO.md#L476) | `card` `진입 36` · `클리어 35` | 8 | `town-plaza` | `fullbody.chief.vn.base` · `clean:fox` · `clean:penguin` · `clean:mungchi` |
| [`c1p03_ep3`](../../../assets/catalog/narrative-product.js#L7182) | [SCENARIO.md:627](../../../lore/SCENARIO.md#L627) | `after` `클리어 50` | 23 | `town-lit` | `clean:cat` · `clean:fox` · `clean:mungchi` · `clean:nabi` · `clean:bori` · `fullbody.chief.vn.base` |
| [`c1p03_ep4`](../../../assets/catalog/narrative-product.js#L5295) | [SCENARIO.md:531](../../../lore/SCENARIO.md#L531) | `card` `진입 55` · `클리어 54` | 10 | `p03-office` | `clean:cat` · `fullbody.resident.vn.base` · `fullbody.jangchang.vn.king` |
| [`c1p03_ep4_after`](../../../assets/catalog/narrative-product.js#L5497) | [SCENARIO.md:542](../../../lore/SCENARIO.md#L542) | `after` `클리어 55` | 8 | `p03-office` | `clean:cat` · `fullbody.jangchang.vn.king` · `clean:mungchi` |
| [`c1p03_ep5`](../../../assets/catalog/narrative-product.js#L5674) | [SCENARIO.md:554](../../../lore/SCENARIO.md#L554) | `after` `클리어 55` | 10 | `p03-archive` | `clean:penguin` · `clean:nabi` · `clean:mungchi` · `clean:cat` |
| [`dawn1_3`](../../../assets/catalog/narrative-product.js#L5853) | [SCENARIO.md:568](../../../lore/SCENARIO.md#L568) | `after` `클리어 55` | 5 | `p03-open-road` | `clean:penguin` |
| [`c1p03_ep7`](../../../assets/catalog/narrative-product.js#L5940) | [SCENARIO.md:575](../../../lore/SCENARIO.md#L575) | `after` `클리어 55` | 16 | `town-lit` · `p03-street` | `clean:mungchi` · `clean:cat` · `clean:resident` · `clean:bori` · `clean:fox` |
| [`c1p03_cat_before`](../../../assets/catalog/narrative-product.js#L26567) | [cat.md:69](../cast/cat.md#L69) | `card` `진입 40` · `클리어 39` | 9 | `p03-office` | `clean:cat` · `clean:mungchi` |
| [`br_cat_discover`](../../../assets/catalog/narrative-product.js#L26797) | [cat.md:43](../cast/cat.md#L43) | `after` `클리어 40` | 15 | `p03-office` | `clean:cat` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`br_cat_sortie`](../../../assets/catalog/narrative-product.js#L27127) | [cat.md:1534](../cast/cat.md#L1534) | `card` `진입 45` · `클리어 44` | 8 | `town-lit` | `clean:mungchi` · `clean:cat` |

### 쪽지와 마을 행정부

- [쪽지](heroes/hero-cat.md) → [인물 정본의 마을 업무](../cast/cat.md#L7-L15) → [`c1p03_ep3`](../../../assets/catalog/narrative-product.js#L4761): C1 전역 L50(P03 내부 L15) **승리 후** 쪽지가 주민들과 배식·수비대 교대·경보를 조율하고 운영 모임을 ‘마을 행정부’라 부른다. [승인 장면](../../../lore/SCENARIO.md#L501-L529).
- 정착지 주민으로 등장, 전투 동료로 획득, 마을에서 맡는 일, 실제 메뉴 해금은 서로 다르다. 이 장면은 메뉴·직책 슬롯·재화 등 새 시스템의 권한이 아니다. [마을 기능·해금·현재 분류](engine.md#마을-기능해금현재-분류).

## C1-P04 · 13개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p04_l05`](../../../assets/catalog/narrative-product.js#L643) | [SCENARIO.md:1133](../../../lore/SCENARIO.md#L1133) | `after` `클리어 60` | 2 | `p04-forest` | `fullbody.bogeul.vn.general` |
| [`boss_p04_l10`](../../../assets/catalog/narrative-product.js#L706) | [SCENARIO.md:1137](../../../lore/SCENARIO.md#L1137) | `after` `클리어 65` | 3 | `p04-forest` | `fullbody.bogeul.vn.general` |
| [`boss_p04_l16`](../../../assets/catalog/narrative-product.js#L784) | [SCENARIO.md:1142](../../../lore/SCENARIO.md#L1142) | `after` `클리어 71` | 2 | `p04-memorial` | `fullbody.bogeul.vn.general` |
| [`br_p04_forest_entry`](../../../assets/catalog/narrative-product.js#L6255) | [SCENARIO.md:629](../../../lore/SCENARIO.md#L629) | `card` `진입 56` · `클리어 55` | 7 | `p04-forest` | `clean:fox` · `clean:bori` · `clean:mungchi` |
| [`c1p04_ep2`](../../../assets/catalog/narrative-product.js#L6425) | [SCENARIO.md:641](../../../lore/SCENARIO.md#L641) | `card` `진입 61` · `클리어 60` | 12 | `p04-forest` | `clean:fox` · `clean:sprite` |
| [`c1p04_ep4`](../../../assets/catalog/narrative-product.js#L7107) | [SCENARIO.md:678](../../../lore/SCENARIO.md#L678) | `card` `진입 66` · `클리어 65` | 10 | `p04-forest` · `town-plaza` | `clean:sprite` · `fullbody.resident.vn.base` · `clean:penguin` · `clean:cat` · `clean:bori` |
| [`c1p04_infirmary_after`](../../../assets/catalog/narrative-product.js#L7334) | [SCENARIO.md:689](../../../lore/SCENARIO.md#L689) | `after` `클리어 66` | 4 | `town-plaza` | `clean:bori` · `fullbody.medic.vn.base` |
| [`c1p04_ep5`](../../../assets/catalog/narrative-product.js#L7433) | [SCENARIO.md:696](../../../lore/SCENARIO.md#L696) | `card` `진입 71` · `클리어 70` | 17 | `p04-memorial` | `clean:fox` · `clean:sprite` · `clean:mungchi` · `fullbody.bogeul.vn.general` |
| [`c1p04_scout_after`](../../../assets/catalog/narrative-product.js#L7819) | [SCENARIO.md:714](../../../lore/SCENARIO.md#L714) | `after` `클리어 71` | 4 | `town-lit` | `clean:sprite` · `clean:cat` · `fullbody.resident.vn.base` |
| [`c1p04_ep6`](../../../assets/catalog/narrative-product.js#L7936) | [SCENARIO.md:723](../../../lore/SCENARIO.md#L723) | `after` `클리어 75` | 6 | `p04-memorial` | `fullbody.bogeul.vn.king` · `clean:sprite` |
| [`dawn1_4`](../../../assets/catalog/narrative-product.js#L8064) | [SCENARIO.md:730](../../../lore/SCENARIO.md#L730) | `after` `클리어 75` | 11 | `p04-memorial` | `clean:cat` · `clean:mungchi` · `clean:penguin` |
| [`c1p04_ep8`](../../../assets/catalog/narrative-product.js#L8328) | [SCENARIO.md:743](../../../lore/SCENARIO.md#L743) | `after` `클리어 75` | 10 | `p04-memorial` | `clean:sprite` · `clean:fox` |
| [`br_sprite_discover`](../../../assets/catalog/narrative-product.js#L29973) | [sprite.md:46](../cast/sprite.md#L46) | `after` `클리어 60` | 7 | `p04-forest` | `clean:sprite` · `clean:mungchi` |

## C1-P05 · 11개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p05_l05`](../../../assets/catalog/narrative-product.js#L847) | [SCENARIO.md:1146](../../../lore/SCENARIO.md#L1146) | `after` `클리어 80` | 3 | `p05-workshop` | `fullbody.hareuruk.vn.general` |
| [`boss_p05_l10`](../../../assets/catalog/narrative-product.js#L925) | [SCENARIO.md:1151](../../../lore/SCENARIO.md#L1151) | `after` `클리어 85` | 2 | `p05-plant` | `fullbody.hareuruk.vn.general` |
| [`boss_p05_l16`](../../../assets/catalog/narrative-product.js#L988) | [SCENARIO.md:1155](../../../lore/SCENARIO.md#L1155) | `after` `클리어 91` | 3 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` |
| [`br_p05_volcano_entry`](../../../assets/catalog/narrative-product.js#L8571) | [SCENARIO.md:785](../../../lore/SCENARIO.md#L785) | `card` `진입 76` · `클리어 75` | 8 | `town-night` | `clean:fox` · `clean:penguin` · `clean:cat` · `clean:sprite` · `clean:mungchi` |
| [`c1p05_ep2`](../../../assets/catalog/narrative-product.js#L8743) | [SCENARIO.md:801](../../../lore/SCENARIO.md#L801) | `card` `진입 81` · `클리어 80` | 13 | `p05-plant` | `clean:mungchi` · `clean:newt` · `fullbody.hareuruk.vn.general` |
| [`c1p05_ep3`](../../../assets/catalog/narrative-product.js#L9039) | [SCENARIO.md:816](../../../lore/SCENARIO.md#L816) | `after` `클리어 85` | 7 | `p05-workshop` · `p05-valley` | `clean:newt` · `clean:fox` · `clean:mungchi` · `clean:cat` |
| [`c1p05_ep3_l15`](../../../assets/catalog/narrative-product.js#L9219) | [SCENARIO.md:816](../../../lore/SCENARIO.md#L816) | `after` `클리어 90` | 5 | `p05-workshop` | `clean:newt` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`c1p05_ep4`](../../../assets/catalog/narrative-product.js#L9357) | [SCENARIO.md:836](../../../lore/SCENARIO.md#L836) | `card` `진입 91` · `클리어 90` | 12 | `p05-plant` | `clean:newt` · `fullbody.hareuruk.vn.general` · `clean:mungchi` · `clean:cat` |
| [`c1p05_ep5`](../../../assets/catalog/narrative-product.js#L9650) | [SCENARIO.md:851](../../../lore/SCENARIO.md#L851) | `card` `진입 95` · `클리어 94` | 9 | `p05-plant` | `clean:newt` · `fullbody.hareuruk.vn.king` · `clean:mungchi` |
| [`c1p05_ep6`](../../../assets/catalog/narrative-product.js#L9880) | [SCENARIO.md:863](../../../lore/SCENARIO.md#L863) | `after` `클리어 95` | 7 | `p05-plant` · `p05-control` | `clean:mungchi` · `clean:newt` · `clean:cat` |
| [`dawn1_5`](../../../assets/catalog/narrative-product.js#L10060) | [SCENARIO.md:873](../../../lore/SCENARIO.md#L873) | `after` `클리어 95` | 23 | `town-lit` | `clean:fox` · `clean:penguin` · `clean:sprite` · `clean:newt` · `clean:cat` · `fullbody.resident.vn.base` · `clean:mungchi` |

## C1-P06 · 14개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p06_l05`](../../../assets/catalog/narrative-product.js#L1072) | [SCENARIO.md:1160](../../../lore/SCENARIO.md#L1160) | `after` `클리어 100` | 1 | `p06-entrance` | `fullbody.gomgom.vn.general` |
| [`boss_p06_l11`](../../../assets/catalog/narrative-product.js#L1120) | [SCENARIO.md:1163](../../../lore/SCENARIO.md#L1163) | `after` `클리어 106` | 1 | `p06-plaza` | `fullbody.gomgom.vn.general` |
| [`boss_p06_l15`](../../../assets/catalog/narrative-product.js#L1168) | [SCENARIO.md:1166](../../../lore/SCENARIO.md#L1166) | `after` `클리어 110` | 1 | `p06-plaza` | `clean:mungchi` · `fullbody.gomgom.vn.general` |
| [`c1p06_ep1`](../../../assets/catalog/narrative-product.js#L10563) | [SCENARIO.md:940](../../../lore/SCENARIO.md#L940) | `card` `진입 96` · `클리어 95` | 23 | `p06-reopened` · `p06-entrance` · `town-lit` | `clean:mungchi` · `clean:fox` · `clean:penguin` · `clean:nabi` · `clean:sprite` |
| [`c1p06_ep3`](../../../assets/catalog/narrative-product.js#L13304) | [SCENARIO.md:1114](../../../lore/SCENARIO.md#L1114) | `after` `클리어 105` | 11 | `p06-entrance` | `clean:puppy` · `clean:mungchi` |
| [`c1p06_ep4`](../../../assets/catalog/narrative-product.js#L11044) | [SCENARIO.md:972](../../../lore/SCENARIO.md#L972) | `card` `진입 106` · `클리어 105` | 10 | `p06-plaza` | `clean:sprite` · `fullbody.gomgom.vn.general` · `clean:mungchi` · `clean:fox` |
| [`c1p06_memory_before`](../../../assets/catalog/narrative-product.js#L11283) | [SCENARIO.md:987](../../../lore/SCENARIO.md#L987) | `card` `진입 110` · `클리어 109` | 3 | `p06-plaza` | `clean:mungchi` · `clean:fox` |
| [`c1p06_theatre_after`](../../../assets/catalog/narrative-product.js#L11375) | [SCENARIO.md:984](../../../lore/SCENARIO.md#L984) | `after` `클리어 106` | 1 | `p06-plaza` | — |
| [`confession`](../../../assets/catalog/narrative-product.js#L11416) | [SCENARIO.md:993](../../../lore/SCENARIO.md#L993) | `after` `클리어 110` | 15 | `town-campfire` | `clean:mungchi` |
| [`br_p06_empty_costume`](../../../assets/catalog/narrative-product.js#L11674) | [SCENARIO.md:1014](../../../lore/SCENARIO.md#L1014) | `card` `진입 115` · `클리어 114` | 8 | `p06-plaza` · `p06-entrance` | `clean:mungchi` · `fullbody.gomgom.vn.king` · `clean:fox` · `clean:nabi` |
| [`c1p06_empty_costume_after`](../../../assets/catalog/narrative-product.js#L11852) | [SCENARIO.md:1025](../../../lore/SCENARIO.md#L1025) | `ending` `클리어 115` | 7 | `p06-plaza` · `p06-entrance` | `clean:nabi` · `clean:mungchi` · `clean:fox` · `clean:puppy` |
| [`ending1`](../../../assets/catalog/narrative-product.js#L12032) | [SCENARIO.md:1035](../../../lore/SCENARIO.md#L1035) | `ending` — | 17 | `town-lit` | `clean:newt` · `clean:fox` · `clean:cat` · `clean:sprite` · `clean:penguin` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p06_ep9`](../../../assets/catalog/narrative-product.js#L12414) | [SCENARIO.md:1055](../../../lore/SCENARIO.md#L1055) | `ending` — | 7 | `town-lit` | `clean:penguin` · `clean:mungchi` · `fullbody.resident.vn.base` · `fullbody.chief.vn.base` |
| [`br_puppy_discover`](../../../assets/catalog/narrative-product.js#L35335) | [puppy.md:43](../cast/puppy.md#L43) | `after` `클리어 100` | 12 | `p06-entrance` | `clean:puppy` · `clean:mungchi` |

## 합류 · 11개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p02_ep3`](../../../assets/catalog/narrative-product.js#L3450) | [SCENARIO.md:346](../../../lore/SCENARIO.md#L346) | `event` `join:penguin` | 5 | `p02-comms` | `clean:penguin` · `clean:mungchi` |
| [`c1p03_ep2`](../../../assets/catalog/narrative-product.js#L4587) | [SCENARIO.md:490](../../../lore/SCENARIO.md#L490) | `event` `join:cat` | 8 | `town-lit` · `p03-home` | `clean:fox` · `clean:mungchi` |
| [`c1p04_ep3`](../../../assets/catalog/narrative-product.js#L6718) | [SCENARIO.md:657](../../../lore/SCENARIO.md#L657) | `event` `join:sprite` | 17 | `town-lit` | `clean:sprite` · `clean:fox` · `clean:mungchi` · `clean:bori` |
| [`join_mungchi`](../../../assets/catalog/narrative-product.js#L12568) | [mungchi.md:70](../cast/mungchi.md#L70) | `event` `join:mungchi` | 9 | `p01-pass` | `clean:mungchi` |
| [`join_fox`](../../../assets/catalog/narrative-product.js#L16046) | [fox.md:70](../cast/fox.md#L70) | `event` `join:fox` | 12 | `p01-rest-stop` · `p01-rest-interior` | `clean:fox` · `clean:mungchi` |
| [`join_bori`](../../../assets/catalog/narrative-product.js#L19045) | [bori.md:77](../cast/bori.md#L77) | `event` `join:bori` | 5 | `p01-infirmary` | `clean:bori` |
| [`join_nabi`](../../../assets/catalog/narrative-product.js#L21510) | [nabi.md:63](../cast/nabi.md#L63) | `event` `join:nabi` | 17 | `p02-watchtower` | `clean:mungchi` · `clean:nabi` |
| [`br_penguin_join`](../../../assets/catalog/narrative-product.js#L23960) | [penguin.md:84](../cast/penguin.md#L84) | `event` `join:penguin` | 5 | `p02-comms` | `clean:penguin` |
| [`join_cat`](../../../assets/catalog/narrative-product.js#L27336) | [cat.md:95](../cast/cat.md#L95) | `event` `join:cat` | 8 | `p03-street` | `clean:cat` · `clean:mungchi` |
| [`join_sprite`](../../../assets/catalog/narrative-product.js#L30153) | [sprite.md:72](../cast/sprite.md#L72) | `event` `join:sprite` | 7 | `p04-memorial` | `clean:sprite` · `clean:mungchi` |
| [`join_newt`](../../../assets/catalog/narrative-product.js#L32455) | [newt.md:72](../cast/newt.md#L72) | `event` `join:newt` | 11 | `p05-workshop` | `clean:newt` · `clean:mungchi` · `clean:penguin` |
