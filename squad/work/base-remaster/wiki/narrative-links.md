# C01 서사 연결 인덱스 · 본편과 합류

[서사 정합 · 사건 타임라인과 인물 상태](narrative-continuity.md)

[엔진 연결 지도](engine.md) · [정본과 공개 순서](canon.md) · [서사 검토 보드 #562](https://github.com/Ssuuks/Webpages/pull/562)

[C01 본편·합류](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

표와 집계는 `node squad/tools/wiki.mjs`가 만든다. 장면은 ID로, 원고는 적힌 제목으로 찾는다.

<!-- narrative-summary:begin -->
현재 C01 제품 등록: **423개 장면 · 2313프레임 · 배경 키 58개 · 배우 아트 키 29개.** C02 별도 실제 등록: **46개 장면** ([C02 P별 조회](objects/chapters/c02.md)).

C1-P01 10 · C1-P02 13 · C1-P03 16 · C1-P04 12 · C1-P05 14 · C1-P06 17 · 대장과 동료 9 · 해금 장면 15 · 마을 귀환 9 · 합류 8 · 인연 55 · 모닥불 33 · 일상 212
<!-- narrative-summary:end -->

- 연결 방향: **승인 원고 → 연결 대장 ID → 제품 장면 → [장면 조건](../../../assets/domain/narrative-condition.js)·[장면 큐](../../../assets/domain/scene.js) → [서사 화면](../../../assets/storyview.js)·[VN 플레이어](../../../assets/vn-player.js)**.
- 표시 키: 배경은 [장면 배경 매핑](../../../assets/settlementart.js), 배우 키·표정은 [초상 매핑](../../../assets/vn-pose.js)과 [납품 대장](../../../art-concepts/ART-DELIVERY.json). 표는 카탈로그가 **요청한 키**만 표시한다. 개별 그림 픽셀, 크롭, fallback, 승인 여부 및 실제 화면 확인을 대신하지 않는다.
- `after`/직전 장면 확인, 별·인연 포인트·동료·재출격 조건 등은 장면 ID를 눌러 전체 조건을 본다. 아래 순서는 조회용이며 플레이 순서가 아니다. 합류 이벤트 장면은 별도 표, 비이벤트 등장 장면은 지역 표에 있다. 선택 이벤트 시점은 플레이에 따라 달라진다.
- 검수는 [Test Lab 계약](../../../testlab/README.md)과 #562 기록으로 확인. 여기서 완료한 건 전체 정적 연결 대조이며, **전체 장면을 재생하거나 개별 그림을 새로 검수하지 않았다.** 판정은 관련 PR과 실제 검수 기록을 따른다.

## P01 · 실제 통과 순서와 획득의 차이

이 표는 기본 1회차에서 다음 판으로 진행할 때의 경로다. 승리 뒤 장면과 합류 카드는 결과 화면보다 먼저 나오고, 다 끝나면 결과 화면에서 다음 레벨이나 마을을 고른다. 결과 화면을 닫고 다시 접속하는 경우에는 저장된 장면/이어서 갈 경로가 먼저 복원될 수 있다. 장면을 본 것, 전투용 동료를 얻은 것, 합류 카드를 확인한 것은 서로 다른 상태다.

| 시점 | 플레이 화면에서 따라갈 순서 | 실제 상태 변화 |
| --- | --- | --- |
| L1 첫 출격·승리 | 프롤로그 → L1 → `join_mungchi` → 뭉치 합류 카드 | 승리 정산에서 소유를 먼저 지급하고, 합류 VN이 끝나면 카드 확인을 받는다. |
| L5 첫 출격·승리 | `p01_ep2` → `br_fox_discover` → L5 → `boss_p01_l05` → `join_fox` → 모루 합류 카드 | 문 뒤 첫 대화에서는 소유 없음. 승리 정산이 모루를 지급하며, 합류 카드는 `join:fox` 장면 종료 뒤 표시된다. |
| L10 첫 출격·승리 | `p01_ep3` → L10 → `boss_p01_l10` → `br_bori_discover` | 보리는 환자와 동행하는 NPC다. 철창의 의무병과 보리 전투 해금은 별개다. |
| L15 첫 출격·승리 | `p01_boss` → L15 → `dawn1_1` → `p01_settlement` → 결과 화면 → 첫 마을 | 두 장면은 같은 승리 조건과 우선순위 0→1을 쓴다. 마을 해금은 L15 진행과 `dawn1_1` 완료(읽음 또는 건너뜀)로 판단한다. |
| 첫 정착 이후 | 별 50개 획득 → 보리 소유 → `join_bori` → 보리 합류 카드 | P01 15판에서 가능한 별은 최대 45개다. L10 출현이나 L15 개소가 전투 멤버 해금이라는 뜻은 아니다. |

근거: [승리 후 진행과 합류 열기](../../../assets/main.js) · [동료 소유 지급](../../../assets/domain/roster.js) · [승리와 마을 진입](../../../assets/c1.js) · [카탈로그 조건 평가](../../../assets/domain/scene.js). 위는 소스 추적이며 실제 화면 전 구간 재생 결과는 아니다.

## 모래 고개 본편의 앞뒤 단서 (#599 후속)

- **L1 합류:** 뭉치가 떠나려 할 때 손을 들어 멈춘다. 뒤처진 한 명이 줄에 서고 나서 마지막 인원까지 다시 센다. 프롤로그에서 받은 역할을 첫 승리에서 행동으로 보여준다.
- **L5 발견 → 합류:** 길에서 소리를 들은 뒤 휴게소 문 앞에서만 출처를 확인한다. 문이 닫혀 있을 때 모루의 모습이나 행동을 직접 보지 않는다. 승리 뒤 문이 열리고 모루가 직접 이름을 말한 다음 뭉치가 이름을 부른다.
- **L10 구조:** L5 표지판에 뭉치가 그은 금을 다시 보면서 길이 반복됐음을 확인한다. 출격 전에는 일반 의료 인력의 요청, 승리 뒤에는 보리가 다친 주민을 치료하고 동행을 요청하는 순서다.
- **L15 → 첫 정착:** 셔틀 정류장에서도 같은 표지를 보고, 우락이가 물러난 뒤에는 같은 고개로 돌아오지 않는다. 불 꺼진 놀이공원이 보이지만 주민들을 먼저 모은다. 그 길을 계속 걷다가 풀밭과 우물을 만나 밥만 먹고 가려던 것이 하룻밤이 되고, 파가 클 때까지 머물기로 하면서 첫 마을이 된다. 우락이가 누구를 기다렸는지와 생사는 이 구간에서 확정하지 않는다.

## C1-P01

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p01_l05`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P01-L05` | `after` `(회차 = 1 그리고 클리어 = 5)` | 9 | `p01-rest-stop` | `fullbody.urak.vn.general` · `clean:mungchi` |
| [`boss_p01_l10`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P01-L10` | `after` `(회차 = 1 그리고 클리어 = 10)` | 5 | `p01-infirmary` | `fullbody.urak.vn.general` |
| [`prologue`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**prologue — L1 첫 출격 전 / MAIN.** “…서른아홉, 마흔,` | `first` `(클리어 = 0 그리고 회차 = 1)` | 9 | `black` · `p01-dawn` | `clean:mungchi` |
| [`p01_ep2`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**EP2 — L5 휴게소 탈환.** 휴게소 앞, 기울어진 표지판.` | `card` `(회차 = 1 그리고 진입 = 5 그리고 클리어 = 4)` | 6 | `p01-pass` | `clean:mungchi` |
| [`p01_ep3`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**EP3 — L10 보건소 구조.** 보건소 앞에도 그 표지판이 있었다. 뭉치가` | `card` `(회차 = 1 그리고 진입 = 10 그리고 클리어 = 9)` | 4 | `p01-pass` · `p01-infirmary` | `clean:mungchi` · `fullbody.medic.vn.base` |
| [`p01_boss`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**L15 대왕전 — 기존 최종 출격 직전.** 셔틀 정류장 옆 표지판에 뭉치가 그은` | `card` `(회차 = 1 그리고 진입 = 15 그리고 클리어 = 14)` | 13 | `p01-shuttle` | `clean:mungchi` · `fullbody.urak.vn.general` · `fullbody.urak.vn.king` |
| [`dawn1_1`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**dawn1_1 — L15 승리 뒤 / MAIN.** 우락이는 한참 빈 길을` | `after` `(회차 = 1 그리고 클리어 = 15)` | 6 | `p01-shuttle` · `p01-dawn` | `fullbody.urak.vn.king` · `clean:mungchi` |
| [`p01_settlement`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**정착 에필로그 — dawn1_1에 이어지는 같은 메인 사건.** 모래 길이 끝나고` | `after` `(회차 = 1 그리고 클리어 = 15)` | 23 | `town-first-site` · `town-first-night` | `clean:mungchi` · `fullbody.resident.vn.base` · `clean:fox` · `fullbody.p01Elder.vn.base` |
| [`br_fox_discover`](../../../assets/catalog/narrative-product.js) | [fox.md](../cast/fox.md) · `### br_fox_discover` | `card` `(회차 = 1 그리고 진입 = 5 그리고 클리어 = 4)` | 6 | `p01-rest-stop` | — |
| [`br_bori_discover`](../../../assets/catalog/narrative-product.js) | [bori.md](../cast/bori.md) · `### br_bori_discover` | `after` `(회차 = 1 그리고 클리어 = 10)` | 17 | `p01-infirmary` | `clean:mungchi` · `clean:bori` · `fullbody.bori.vn.base` |

## P02 · 첫 경보, 안전 복귀와 촌장 호칭

[시나리오](../../../lore/SCENARIO.md#ep1--raid_form--l5-승리-뒤-첫-밤-행렬)는 첫 방어가 정산된 안전 복귀 뒤 촌장 취임을, 그 뒤 안전 방문에서 ‘낯익은 얼굴’을 둔다. 제품도 같은 순서다. [촌장 취임 · `br_p02_chief`](../../../assets/catalog/narrative-product.js)은 첫 방어 뒤 안전하게 돌아왔는지 확인하고, [낯익은 얼굴 · `br_p02_familiar_face`](../../../assets/catalog/narrative-product.js)은 취임 장면을 본 뒤 경보가 없는 마을 귀환에서만 나온다. 그래서 취임 전에 촌장 호칭이 나오지 않는다.

## C1-P02

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p02_l05`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P02-L05` | `after` `(회차 = 1 그리고 클리어 = 20)` | 3 | `p02-watchtower` | `fullbody.bingsu.vn.general` · `clean:mungchi` |
| [`boss_p02_l10`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P02-L10` | `after` `(회차 = 1 그리고 클리어 = 25)` | 3 | `p02-watchtower` | `fullbody.bingsu.vn.general` · `clean:mungchi` |
| [`boss_p02_l15`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P02-L15` | `after` `(회차 = 1 그리고 클리어 = 30)` | 7 | `p02-comms` | `fullbody.bingsu.vn.general` · `clean:mungchi` |
| [`c1p02_ep0`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP0 — 마을의 아침 / L1 출격 전` | `card` `(회차 = 1 그리고 진입 = 16 그리고 클리어 = 15)` | 15 | `town-camp-soup` · `p02-outskirts` | `clean:fox` · `clean:mungchi` · `fullbody.resident.vn.base` |
| [`br_p02_chief`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP1 — raid_form / L5 승리 뒤 첫 밤 행렬` | `after` `first-raid-safe-return` | 8 | `town-yard` | `fullbody.p01Elder.vn.base` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`raid_form`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP1 — raid_form / L5 승리 뒤 첫 밤 행렬` | `after` `(회차 = 1 그리고 클리어 = 20)` | 26 | `town-yard-fire` | `fullbody.resident.vn.base` · `clean:fox` · `fullbody.p01Elder.vn.base` · `clean:bori` · `clean:mungchi` |
| [`c1p02_ep2`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP2 — 경계탑 / L10 전후` | `card` `(회차 = 1 그리고 진입 = 25 그리고 클리어 = 24)` | 7 | `p02-outskirts` | `clean:mungchi` |
| [`c1p02_ep2_after`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**L10 승리 뒤 — 경계 초소.**` | `after` `(회차 = 1 그리고 클리어 = 25)` | 1 | `p02-watchtower` | — |
| [`c1p02_ep3`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP3 — 통신실 / L15 전후` | `after` `(회차 = 1 그리고 클리어 = 32 그리고 member-owned:mate:penguin)` | 10 | `p02-comms` | `clean:mungchi` · `clean:penguin` |
| [`c1p02_arsenal`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**L16 출격 전 — 무기고 앞.**` | `card` `(회차 = 1 그리고 진입 = 31 그리고 클리어 = 30)` | 8 | `p02-outskirts` | `clean:mungchi` · `clean:penguin` |
| [`dawn1_2`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 후반 — dawn1_2 / 교대와 여명` | `after` `(회차 = 1 그리고 클리어 = 35)` | 8 | `p02-watchtower` · `p02-dawn` | `clean:nabi` · `fullbody.bingsu.vn.king` · `clean:mungchi` · `clean:penguin` |
| [`c1p02_bingsu_before`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 — dawn1_2 / L20 대왕 빙수, 여명` | `card` `(회차 = 1 그리고 진입 = 35 그리고 클리어 = 34)` | 16 | `p02-watchtower` | `clean:nabi` · `clean:penguin` · `fullbody.bingsu.vn.general` · `clean:mungchi` · `fullbody.bingsu.vn.king` |
| [`br_penguin_discover`](../../../assets/catalog/narrative-product.js) | [penguin.md](../cast/penguin.md) · `### br_penguin_discover` | `card` `(회차 = 1 그리고 진입 = 30 그리고 클리어 = 29)` | 12 | `p02-comms` | `clean:penguin` |

## 본편 순서 검수 · P02–P06

검수 기준: 제품 main `de8759c`의 생성 카탈로그와 실제 N01 `enqueue-scenes` / `start-scene`를 분리 저장 문맥에서 실행. 새 게임 브라우저 완주 검증은 아니다.

- **P02 지붕 한 칸 (2026-12-23 해결)**: 전투 직후 큐(`after`)에 묶여 있던 `br_p02_roof`를 마을 귀환 장면(`town-talk`)으로 옮겼다. 출격하고 마을로 돌아올 때 하나씩만 나오며, 결과 화면에서 다음 레벨로 바로 가면 나오지 않는다.
- **P03 행정부 현장 불가 대사**: [원고](../../../lore/SCENARIO.md#ep3--l15-마을-행정부)는 동료가 현장에 없으면 주민 의견이나 지문으로 대체하도록 정한다. 현재 `c1p03_ep3`는 L50에서 편성/보유 없이 큐에 오르고 [N01의 프레임 복사 경로 · `reduceScene`](../../../assets/domain/scene.js)를 탄다. 동료 보유를 묻는 조건이 없어 모루·나비·보리의 대사가 보유 여부와 상관없이 나온다. 조건 분기가 없다는 증거이며, 이 문맥 그대로 신규 플레이에서 도달 가능한지는 미확인이다. 보리의 NPC 현장 여부와 플레이 가능 여부는 구분한다.
- **P06 으뜸 첫 방문**: [본편 원고](../../../lore/SCENARIO.md#ep10--당대-최고의-지성--잔치에-온-손님)의 `br_eutteum_discover`는 1장 엔딩에서 `ending1`과 `c1p06_ep9` 사이에 나온다. 엔딩을 확인하면 관통탄이 열리므로, 탄을 준 사람이 먼저 보인다. 선택 정착 `br_eutteum_settle`은 발행하지 않았다.

| 첫 회차 전역 레벨·진입 | N01 큐 실측 순서 |
|---|---|
| L55 승리 직후 | 길과 표지판 → 오래된 경위서 → 송신탑의 불 → 솥 바닥이 보인다 |
| L75 승리 직후 | 뽀글이 → 비석에 적힌 이름 → 내일 또 오자 |
| L95 승리 직후 | 발전소가 조용해졌다 → 오늘은 불을 켜고 밥을 먹자 |
| L115 엔딩 진입 | 빈 탈 승리 뒤 → 우리가 해냈다 → 이제는 맡길 수 있다 |

## C1-P03

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p03_broadcast_first`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### BROADCAST-FIRST` | `after` `(회차 = 1 그리고 클리어 = 38)` | 9 | `town-comms` | `clean:penguin` · `clean:mungchi` · `clean:nabi` |
| [`boss_p03_l05`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P03-L05` | `after` `(회차 = 1 그리고 클리어 = 40)` | 3 | `p03-street` | `fullbody.jangchang.vn.general` · `clean:mungchi` |
| [`boss_p03_l10`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P03-L10` | `after` `(회차 = 1 그리고 클리어 = 45)` | 7 | `p03-street` | `clean:cat` · `fullbody.jangchang.vn.general` · `clean:mungchi` |
| [`p03_l15_boss_encounter`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P03-L15` | `card` `(회차 = 1 그리고 진입 = 50 그리고 클리어 = 49)` | 8 | `p03-street` | `clean:cat` · `fullbody.jangchang.vn.general` · `clean:mungchi` |
| [`boss_p03_l15`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P03-L15` | `after` `(회차 = 1 그리고 클리어 = 50)` | 4 | `p03-street` | `fullbody.jangchang.vn.general` · `clean:cat` · `clean:mungchi` |
| [`br_p03_city_entry`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP0 — 집을 지으러 가자 / L1 전` | `card` `(회차 = 1 그리고 진입 = 36 그리고 클리어 = 35)` | 10 | `town-camp-soup` | `fullbody.chief.vn.base` · `clean:fox` · `clean:mungchi` · `clean:penguin` |
| [`c1p03_ep2`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP2 — L10 제가 직접 가겠습니다 / 건축 물자 완료` | `after` `(회차 = 1 그리고 클리어 = 47 그리고 member-owned:mate:cat)` | 8 | `town-lane` · `p03-home` | `clean:mungchi` · `clean:fox` · `fullbody.chief.vn.base` |
| [`c1p03_ep3`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP3 — L15 마을 행정부` | `after` `(회차 = 1 그리고 클리어 = 50)` | 23 | `town-lane` | `clean:cat` · `clean:fox` · `clean:mungchi` · `clean:nabi` · `clean:bori` · `fullbody.chief.vn.base` |
| [`c1p03_ep4`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 — L20 와장창 / dawn1_3 전반` | `card` `(회차 = 1 그리고 진입 = 55 그리고 클리어 = 54)` | 17 | `p03-office` | `clean:cat` · `fullbody.jangchang.vn.general` · `clean:mungchi` · `fullbody.jangchang.vn.king` |
| [`c1p03_ep4_after`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**L20 승리 뒤 — 길과 표지판이 남았다.**` | `after` `(회차 = 1 그리고 클리어 = 55)` | 9 | `p03-office` · `p03-open-road` | `fullbody.jangchang.vn.king` · `clean:cat` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p03_ep5`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP5 — 오래된 경위서 / dawn1_3 후반` | `after` `(회차 = 1 그리고 클리어 = 55)` | 8 | `p03-archive` | `clean:mungchi` · `clean:cat` |
| [`dawn1_3`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP6 — 송신탑의 불 / dawn1_3 종료` | `after` `(회차 = 1 그리고 클리어 = 55)` | 5 | `p03-open-road` | `clean:penguin` |
| [`c1p03_ep7`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP7 — 솥 바닥이 보인다 / 귀환 후` | `card` `(회차 = 1 그리고 진입 = 56 그리고 클리어 = 55)` | 10 | `town-lane` | `clean:fox` · `clean:mungchi` · `fullbody.resident.vn.base` · `clean:cat` · `clean:bori` |
| [`c1p03_cat_before`](../../../assets/catalog/narrative-product.js) | [cat.md](../cast/cat.md) · `### c1p03_cat_before` | `card` `(회차 = 1 그리고 진입 = 39 그리고 클리어 = 38)` | 12 | `p03-office` | `clean:mungchi` · `clean:cat` |
| [`br_cat_discover`](../../../assets/catalog/narrative-product.js) | [cat.md](../cast/cat.md) · `### br_cat_discover` | `after` `(회차 = 1 그리고 클리어 = 40)` | 17 | `p03-office` | `clean:mungchi` · `clean:cat` · `fullbody.resident.vn.base` |
| [`br_cat_sortie`](../../../assets/catalog/narrative-product.js) | [cat.md](../cast/cat.md) · `### br_cat_sortie` | `card` `(회차 = 1 그리고 진입 = 45 그리고 클리어 = 44)` | 10 | `town-lit` | `clean:mungchi` · `clean:cat` |

### 쪽지와 마을 행정부

- [쪽지](heroes/hero-cat.md) → [인물 정본의 마을 업무](../cast/cat.md#br4-쪽지cat--독립-시나리오-원고-사용자-승인-리워크) → [`c1p03_ep3`](../../../assets/catalog/narrative-product.js): C1 전역 L50(P03 내부 L15) **승리 후** 쪽지가 겹치는 저녁 식사와 수비대 교대 시간을 주민들과 정리하고 운영 모임을 ‘마을 행정부’라 부른다. [승인 장면](../../../lore/SCENARIO.md#ep3--l15-마을-행정부).
- 정착지 주민으로 등장, 전투 동료로 획득, 마을에서 맡는 일, 실제 메뉴 해금은 서로 다르다. 이 장면은 메뉴·직책 슬롯·재화 등 새 시스템의 권한이 아니다. [마을 기능·해금·현재 분류](engine.md#마을-기능해금현재-분류).

## C1-P04

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p04_l05`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P04-L05` | `after` `(회차 = 1 그리고 클리어 = 60)` | 2 | `p04-forest` | `fullbody.bogeul.vn.general` · `clean:fox` |
| [`boss_p04_l10`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P04-L10` | `after` `(회차 = 1 그리고 클리어 = 65)` | 9 | `p04-forest` | `clean:sprite` · `fullbody.bogeul.vn.general` · `clean:mungchi` · `clean:fox` |
| [`boss_p04_l16`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P04-L16` | `after` `(회차 = 1 그리고 클리어 = 71)` | 4 | `p04-forest` | `clean:sprite` · `fullbody.bogeul.vn.general` · `clean:mungchi` |
| [`br_p04_forest_entry`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP0 — 숲으로 / L1 전` | `card` `(회차 = 1 그리고 진입 = 56 그리고 클리어 = 55)` | 8 | `p04-forest` | `clean:bori` · `clean:fox` · `clean:mungchi` · `clean:nabi` |
| [`c1p04_ep2`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP2 — 이슬의 장보기 / L6~10` | `card` `(회차 = 1 그리고 진입 = 62 그리고 클리어 = 61)` | 24 | `p04-forest` | `clean:sprite` · `clean:mungchi` · `clean:fox` · `clean:nabi` |
| [`c1p04_ep3`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP3 — 새로운 단골 / L10 안전 귀환` | `after` `(회차 = 1 그리고 클리어 = 67 그리고 member-owned:mate:sprite)` | 14 | `town-lit` | `clean:fox` · `clean:sprite` · `clean:mungchi` |
| [`c1p04_ep4`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 — 대답하는 버섯 / L11~15` | `card` `(회차 = 1 그리고 진입 = 66 그리고 클리어 = 65)` | 14 | `p04-forest` | `clean:sprite` · `clean:mungchi` · `clean:fox` · `fullbody.resident.vn.base` |
| [`c1p04_ep5`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP5 — 맨날 또 이래 / L16~19` | `card` `(회차 = 1 그리고 진입 = 71 그리고 클리어 = 70)` | 7 | `p04-memorial` | `clean:sprite` · `clean:mungchi` · `fullbody.bogeul.vn.general` |
| [`c1p04_ep6`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP6 — 뽀글이 / L20` | `after` `(회차 = 1 그리고 클리어 = 75)` | 5 | `p04-forest` | `fullbody.bogeul.vn.king` · `clean:sprite` · `clean:mungchi` |
| [`c1p04_ep8`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP8 — 내일 또 오자 / 종료 및 귀환` | `after` `(회차 = 1 그리고 클리어 = 75)` | 8 | `p04-memorial` · `p04-forest` | `clean:sprite` · `clean:fox` |
| [`c1p04_covered_road`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-ROAD-P04-L15` | `card` `(회차 = 1 그리고 진입 = 70 그리고 클리어 = 69)` | 8 | `p04-forest` | `clean:sprite` · `clean:mungchi` · `clean:fox` |
| [`br_sprite_discover`](../../../assets/catalog/narrative-product.js) | [sprite.md](../cast/sprite.md) · `### br_sprite_discover` | `after` `(회차 = 1 그리고 클리어 = 60)` | 17 | `p04-forest` | `clean:mungchi` · `clean:fox` · `clean:sprite` |

## C1-P05

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p05_l05`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P05-L05` | `after` `(회차 = 1 그리고 클리어 = 80)` | 4 | `p05-workshop` | `fullbody.hareuruk.vn.general` |
| [`boss_p05_l10`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P05-L10` | `after` `(회차 = 1 그리고 클리어 = 85)` | 5 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` |
| [`boss_p05_l16`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P05-L16` | `after` `(회차 = 1 그리고 클리어 = 91)` | 4 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` |
| [`br_p05_volcano_entry`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP0 — 불이 모자란 마을 / L1 전` | `card` `(회차 = 1 그리고 진입 = 76 그리고 클리어 = 75)` | 13 | `town-lit` · `town-lane-outage` | `clean:fox` · `clean:penguin` · `clean:cat` · `clean:sprite` · `clean:nabi` · `clean:mungchi` |
| [`c1p05_ep2`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP2 — 바쁘게 아무것도 안 하는 기계 / L6~10` | `card` `(회차 = 1 그리고 진입 = 81 그리고 클리어 = 80)` | 21 | `p05-plant` | `clean:mungchi` · `clean:newt` · `fullbody.hareuruk.vn.general` |
| [`c1p05_ep3`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP3 — 힘을 아껴야 또 쓰지 / L10~15` | `after` `(회차 = 1 그리고 클리어 = 85)` | 14 | `town-garage` | `clean:fox` · `clean:newt` · `clean:mungchi` · `clean:cat` · `fullbody.resident.vn.base` |
| [`c1p05_ep3_l15`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP3 — 힘을 아껴야 또 쓰지 / L10~15` | `after` `(회차 = 1 그리고 클리어 = 90)` | 5 | `town-garage` | `clean:newt` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p05_ep4`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 — 일보다 사람이 먼저 / L16~19` | `card` `(회차 = 1 그리고 진입 = 91 그리고 클리어 = 90)` | 17 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` · `fullbody.resident.vn.base` · `clean:mungchi` · `clean:bori` |
| [`c1p05_ep5`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP5 — 화르륵 / L20 전 및 보스` | `card` `(회차 = 1 그리고 진입 = 95 그리고 클리어 = 94)` | 14 | `p05-plant` | `fullbody.hareuruk.vn.general` · `clean:newt` · `fullbody.hareuruk.vn.king` · `clean:mungchi` |
| [`c1p05_ep6`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP6 — 발전소가 조용해졌다 / dawn1_5 전반` | `after` `(회차 = 1 그리고 클리어 = 95)` | 11 | `p05-plant` · `p05-control` | `fullbody.hareuruk.vn.general` · `clean:mungchi` · `clean:newt` · `clean:cat` |
| [`dawn1_5`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP7 — 불이 켜진 밤 / dawn1_5 후반·귀환` | `after` `(회차 = 1 그리고 클리어 = 95)` | 11 | `town-lit` | `clean:newt` · `clean:sprite` · `clean:fox` · `clean:mungchi` |
| [`dawn1_5_supper`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP7 후반 — 오늘은 불을 켜고 밥을 먹자 / L98 승리 뒤` | `after` `(회차 = 1 그리고 클리어 = 98)` | 19 | `town-lit` | `clean:fox` · `clean:penguin` · `clean:sprite` · `clean:newt` · `clean:mungchi` |
| [`c1p05_cart_road`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-ROAD-P05-L10` | `card` `(회차 = 1 그리고 진입 = 85 그리고 클리어 = 84)` | 8 | `p05-plant` | `clean:newt` · `clean:mungchi` · `clean:fox` |
| [`c1p05_shutter_road`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-ROAD-P05-L15` | `card` `(회차 = 1 그리고 진입 = 90 그리고 클리어 = 89)` | 9 | `p05-plant` | `clean:mungchi` · `clean:newt` · `clean:nabi` |

## C1-P06

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`boss_p06_l05`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P06-L05` | `after` `(회차 = 1 그리고 클리어 = 100)` | 2 | `p06-entrance` | `fullbody.gomgom.vn.general` · `clean:mungchi` |
| [`boss_p06_l11`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P06-L11` | `after` `(회차 = 1 그리고 클리어 = 106)` | 1 | `p06-plaza` | `fullbody.gomgom.vn.general` |
| [`boss_p06_l15`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-BOSS-P06-L15` | `after` `(회차 = 1 그리고 클리어 = 110)` | 1 | `p06-plaza` | `clean:mungchi` · `fullbody.gomgom.vn.general` |
| [`c1p06_ep1`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP1 — 다시 켜진 불빛 / L1 전` | `card` `(회차 = 1 그리고 진입 = 96 그리고 클리어 = 95)` | 16 | `town-plaza` | `clean:mungchi` · `clean:fox` · `clean:penguin` · `clean:nabi` · `clean:bori` · `fullbody.resident.vn.base` |
| [`c1p06_ep1_gate`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP1 후반 — 공원 입구 / L2 전` | `card` `(회차 = 1 그리고 진입 = 97 그리고 클리어 = 96)` | 12 | `p06-entrance` | `clean:mungchi` · `clean:nabi` · `clean:fox` · `clean:sprite` · `clean:penguin` |
| [`c1p06_shortcut_road`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-ROAD-P06-L10` | `card` `(회차 = 1 그리고 진입 = 105 그리고 클리어 = 104)` | 11 | `p06-entrance` | `clean:sprite` · `clean:mungchi` · `clean:fox` |
| [`c1p06_ep3`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP3 — 단골손님 / L10 승리 뒤 기존 진행 컷` | `after` `(회차 = 1 그리고 클리어 = 105)` | 11 | `p06-entrance` | `clean:puppy` · `clean:mungchi` |
| [`c1p06_ep4`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 — 손님 어디 계세요? / L11~14 구간 진입` | `card` `(회차 = 1 그리고 진입 = 106 그리고 클리어 = 105)` | 14 | `p06-plaza` | `fullbody.gomgom.vn.general` · `clean:mungchi` · `clean:sprite` · `clean:fox` |
| [`c1p06_memory_before`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 연결 — 함께 서 있던 사람 / L15 출격 직전` | `card` `(회차 = 1 그리고 진입 = 110 그리고 클리어 = 109)` | 3 | `p06-plaza` | `clean:mungchi` · `clean:fox` |
| [`c1p06_theatre_after`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 후반 — 공연장 통로 / L11 승리 뒤` | `after` `(회차 = 1 그리고 클리어 = 106)` | 1 | `p06-plaza` | — |
| [`confession`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP5 — 둘만의 약속 / L15 승리 뒤 (confession)` | `after` `(회차 = 1 그리고 클리어 = 110)` | 24 | `town-campfire` | `clean:mungchi` |
| [`br_p06_empty_costume`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP7 — 빈 탈 / L20` | `card` `(회차 = 1 그리고 진입 = 115 그리고 클리어 = 114)` | 13 | `p06-plaza` | `fullbody.gomgom.vn.general` · `clean:mungchi` · `fullbody.gomgom.vn.king` · `clean:nabi` · `clean:fox` |
| [`c1p06_empty_costume_after`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP7 후반 — 빈 탈 / L20 승리 뒤` | `after` `(회차 = 1 그리고 클리어 = 115)` | 15 | `p06-plaza` · `p06-reopened` · `p06-entrance` | `clean:mungchi` · `clean:fox` · `clean:nabi` · `clean:puppy` |
| [`ending1`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP8 — 우리가 해냈다 / ending1` | `ending` `(회차 = 1)` | 26 | `town-lit` | `clean:fox` · `clean:newt` · `clean:cat` · `clean:bori` · `clean:sprite` · `clean:penguin` · `fullbody.resident.vn.base` · `clean:nabi` · `clean:mungchi` |
| [`br_eutteum_discover`](../../../assets/catalog/narrative-product.js) | [eutteum.md](../cast/eutteum.md) · `### br_eutteum_discover` | `ending` `(회차 = 1)` | 17 | `town-lit` | `clean:eutteum` · `clean:mungchi` · `clean:fox` · `clean:newt` |
| [`c1p06_ep9`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP9 — 이제는 맡길 수 있다 / C1 종료 해금` | `after` `(회차 = 2 그리고 클리어[2장] = 3)` | 13 | `town-lane` · `town-lit` | `fullbody.resident.vn.base` · `clean:mungchi` · `clean:eutteum` · `clean:penguin` · `fullbody.chief.vn.base` |
| [`br_puppy_discover`](../../../assets/catalog/narrative-product.js) | [puppy.md](../cast/puppy.md) · `### br_puppy_discover` | `after` `(회차 = 1 그리고 클리어 = 100)` | 16 | `p06-entrance` | `clean:puppy` · `clean:mungchi` |

## 대장과 동료

지역 대장이 왜 나타났고 어느 동료와 엮이는지 보여 주는 장면이다(2026-12-23). 짝: 빙수↔나비·방울, 와장창↔쪽지, 뽀글이↔이슬, 화르륵↔영차, 곰곰이↔뭉치. 결전과 전투 뒤 대화는 각 지역 표에 있다. 인간 정체는 C2에서만 밝힌다.

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p02_bingsu_first`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P02-L05` | `card` `(회차 = 1 그리고 진입 = 20 그리고 클리어 = 19)` | 9 | `p02-watchtower` | `fullbody.bingsu.vn.general` · `clean:mungchi` |
| [`c1p02_nabi_bingsu`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P02-NABI` | `after` `(회차 = 1 그리고 클리어 = 27 그리고 member-owned:mate:nabi)` | 7 | `p02-watchtower` | `fullbody.bingsu.vn.general` · `clean:nabi` · `clean:mungchi` |
| [`c1p02_penguin_bingsu`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P02-PENGUIN` | `event` `(이벤트 = join:penguin 그리고 member-owned:mate:penguin)` | 8 | `p02-comms` · `p02-watchtower` | `clean:penguin` · `clean:mungchi` · `fullbody.bingsu.vn.general` |
| [`c1p04_bogeul_first`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P04-L05` | `card` `(회차 = 1 그리고 진입 = 60 그리고 클리어 = 59)` | 10 | `p04-forest` | `clean:fox` · `clean:mungchi` · `fullbody.bogeul.vn.general` |
| [`c1p04_bogeul_basket`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P04-L10` | `card` `(회차 = 1 그리고 진입 = 65 그리고 클리어 = 64)` | 8 | `p04-forest` | `clean:sprite` · `clean:mungchi` · `fullbody.bogeul.vn.general` · `clean:nabi` |
| [`c1p04_bogeul_last`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P04-L20` | `card` `(회차 = 1 그리고 진입 = 75 그리고 클리어 = 74)` | 9 | `p04-forest` | `fullbody.bogeul.vn.general` · `clean:sprite` · `fullbody.bogeul.vn.king` · `clean:mungchi` |
| [`c1p05_hareuruk_first`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P05-L05` | `card` `(회차 = 1 그리고 진입 = 80 그리고 클리어 = 79)` | 10 | `p05-workshop` | `fullbody.hareuruk.vn.general` · `clean:mungchi` · `clean:fox` |
| [`c1p06_gomgom_first`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P06-L05` | `card` `(회차 = 1 그리고 진입 = 100 그리고 클리어 = 99)` | 10 | `p06-entrance` | `fullbody.gomgom.vn.general` · `clean:sprite` · `clean:mungchi` · `clean:fox` · `clean:nabi` |
| [`c1p03_jangchang_first`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### AP-MEET-P03-L05` | `card` `(회차 = 1 그리고 진입 = 40 그리고 클리어 = 39)` | 12 | `p03-office` | `clean:cat` · `fullbody.jangchang.vn.general` · `clean:mungchi` · `clean:fox` |

## 해금 장면

기능이 실제로 열렸고 아직 쓰지 않았을 때, 출격이나 방어를 마치고 돌아온 마을에서 하나씩 나온다. 레벨 조건은 없다. 판정은 [unlocks.js](../../../assets/unlocks.js) 하나이며 장면이 끝나면 같은 판정으로 안내가 이어진다. 경보 중과 1장 엔딩 뒤에는 나오지 않는다.

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`c1p02_town_bell`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P02-BELL` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:bell 그리고 member-owned:mate:penguin)` | 12 | `town-camp-soup` | `clean:penguin` · `fullbody.resident.vn.base` · `clean:fox` |
| [`c1p02_town_crater`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P02-CRATER` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:heavy)` | 11 | `town-training` | `clean:mungchi` · `fullbody.resident.vn.base` · `clean:fox` |
| [`c1p02_town_lamp`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P02-LAMP` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:lamp 그리고 scene-seen:br_p02_chief)` | 10 | `town-yard-fire` | `clean:mungchi` · `clean:fox` · `fullbody.chief.vn.base` · `fullbody.resident.vn.base` |
| [`c1_unlock_sniper`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-SNIPER` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:sniper)` | 11 | `town-plaza` | `clean:mungchi` · `fullbody.resident.vn.base` · `clean:fox` |
| [`c1_unlock_mg_tower`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-MG-TOWER` | `event` `(이벤트 = town-unlock 그리고 ended-cycles ≥ 1 그리고 feature-new:mg_tower 그리고 member-owned:mate:nabi)` | 11 | `town-plaza` | `clean:fox` · `fullbody.resident.vn.base` · `clean:mungchi` · `clean:nabi` |
| [`c1_unlock_engineer`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-ENGINEER` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:engineer)` | 10 | `town-plaza` | `clean:fox` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1_unlock_mortar`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-MORTAR` | `event` `(이벤트 = town-unlock 그리고 ended-cycles ≥ 1 그리고 feature-new:mortar 그리고 member-owned:mate:nabi)` | 10 | `town-plaza` | `fullbody.chief.vn.base` · `fullbody.resident.vn.base` · `clean:nabi` · `clean:mungchi` |
| [`c2_unlock_endless`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-ENDLESS` | `event` `(이벤트 = town-unlock 그리고 ended-cycles ≥ 1 그리고 feature-new:endless 그리고 member-owned:mate:penguin 그리고 member-owned:mate:nabi)` | 12 | `town-comms` | `clean:penguin` · `clean:mungchi` · `clean:nabi` |
| [`c2_unlock_dispatch`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-DISPATCH` | `event` `(이벤트 = town-unlock 그리고 ended-cycles ≥ 1 그리고 feature-new:dispatch 그리고 member-owned:mate:cat 그리고 member-owned:mate:sprite)` | 11 | `town-hq` | `clean:cat` · `clean:mungchi` · `clean:sprite` |
| [`c2_unlock_quests`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-QUESTS` | `event` `(이벤트 = town-unlock 그리고 ended-cycles ≥ 1 그리고 feature-new:quests 그리고 member-owned:mate:cat)` | 13 | `town-square` · `town-dining` | `clean:mungchi` · `clean:fox` · `clean:cat` |
| [`c2_unlock_lab`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-LAB` | `event` `(이벤트 = town-unlock 그리고 ended-cycles ≥ 1 그리고 feature-new:lab 그리고 member-owned:mate:sprite)` | 7 | `town-lab` | `clean:eutteum` · `clean:sprite` |
| [`c1_unlock_magazine`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-MAGAZINE` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:magazine)` | 3 | `town-plaza` | `clean:fox` · `fullbody.resident.vn.base` |
| [`c1_unlock_medic`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-MEDIC` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:medic)` | 12 | `town-clinic-front` | `fullbody.resident.vn.base` · `clean:bori` · `fullbody.medic.vn.base` |
| [`c1_unlock_scout`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### UNLOCK-SCOUT` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:scout 그리고 member-owned:mate:cat)` | 12 | `town-plaza` | `clean:cat` · `fullbody.resident.vn.base` · `clean:mungchi` |
| [`c1p04_infirmary_after`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP4 후반 — 보건소 앞 / 귀환` | `event` `(이벤트 = town-unlock 그리고 ended-cycles = 0 그리고 feature-new:infirmary)` | 9 | `town-infirmary` | `clean:bori` · `fullbody.resident.vn.base` · `clean:fox` |

## 마을 귀환

출격에서 마을로 돌아올 때 하나씩 나오는 선택 장면이다. 밤 행렬 경보 중에는 나오지 않고, 놓쳐도 본편 조건에 영향이 없다. 장면이 끝나면 실제로 열려 있고 아직 쓰지 않은 기능만 기존 해금 안내로 이어진다([`MAJOR_UNLOCKS`](../../../assets/br.js)).

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`br_p02_roof`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P01-ROOF` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 15 그리고 클리어 < 20 그리고 no-alarm 그리고 scene-seen:dawn1_1)` | 8 | `town-yard` | `fullbody.resident.vn.base` · `fullbody.p01Elder.vn.base` · `clean:fox` |
| [`br_p02_familiar_face`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP1 — raid_form / L5 승리 뒤 첫 밤 행렬` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 21 그리고 클리어 < 36 그리고 no-alarm 그리고 scene-seen:br_p02_chief)` | 8 | `town-yard` | `fullbody.chief.vn.base` |
| [`c1p02_nabi_training`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `**L10 합류 뒤 — 나비와 사격 훈련.**` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 25 그리고 클리어 < 56 그리고 no-alarm 그리고 member-owned:mate:nabi)` | 8 | `town-range` | `clean:nabi` · `fullbody.resident.vn.base` |
| [`c1p01_town_soup`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P01-SOUP` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 15 그리고 클리어 < 20 그리고 no-alarm 그리고 scene-seen:dawn1_1)` | 10 | `town-camp-soup` | `clean:fox` · `clean:mungchi` · `fullbody.p01Elder.vn.base` |
| [`c1p01_town_clinic`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P01-CLINIC` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 15 그리고 클리어 < 20 그리고 no-alarm 그리고 scene-seen:dawn1_1)` | 10 | `town-infirmary` | `fullbody.resident.vn.base` · `clean:bori` |
| [`c1p02_town_high_place`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P02-HIGH-PLACE` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 35 그리고 클리어 < 56 그리고 no-alarm 그리고 member-owned:mate:penguin 그리고 member-owned:mate:nabi)` | 10 | `town-watch` | `clean:penguin` · `clean:nabi` |
| [`c1p03_town_bricks`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-P03-BRICKS` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 45 그리고 클리어 < 75 그리고 no-alarm 그리고 member-owned:mate:cat)` | 7 | `town-lane` | `clean:mungchi` · `clean:cat` · `clean:fox` |
| [`c2_town_relics`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `##### TOWN-C2-RELICS` | `event` `(이벤트 = town-talk 그리고 ended-cycles ≥ 1 그리고 no-alarm 그리고 scene-seen:narrative-scene:c2_unlock_dispatch 그리고 member-owned:mate:cat 그리고 member-owned:mate:sprite)` | 5 | `town-hq` | `clean:cat` · `clean:sprite` |
| [`c1p04_scout_after`](../../../assets/catalog/narrative-product.js) | [SCENARIO.md](../../../lore/SCENARIO.md) · `#### EP5 후반 — 숲길 지도 / 귀환` | `event` `(이벤트 = town-talk 그리고 클리어 ≥ 65 그리고 클리어 < 116 그리고 no-alarm 그리고 member-owned:mate:sprite 그리고 member-owned:mate:cat)` | 8 | `town-plaza` | `clean:sprite` · `fullbody.resident.vn.base` · `clean:cat` |

## 합류

| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`join_mungchi`](../../../assets/catalog/narrative-product.js) | [mungchi.md](../cast/mungchi.md) · `### join_mungchi` | `event` `(이벤트 = join:mungchi 그리고 member-owned:mate:mungchi)` | 9 | `p01-pass` | `clean:mungchi` |
| [`join_fox`](../../../assets/catalog/narrative-product.js) | [fox.md](../cast/fox.md) · `### join_fox` | `event` `(이벤트 = join:fox 그리고 member-owned:mate:fox)` | 15 | `p01-rest-stop` · `p01-rest-interior` | `clean:fox` · `clean:mungchi` |
| [`join_bori`](../../../assets/catalog/narrative-product.js) | [bori.md](../cast/bori.md) · `### join_bori` | `event` `(이벤트 = join:bori 그리고 member-owned:mate:bori)` | 7 | `p01-infirmary` | `clean:bori` |
| [`join_nabi`](../../../assets/catalog/narrative-product.js) | [nabi.md](../cast/nabi.md) · `### join_nabi` | `event` `(이벤트 = join:nabi 그리고 member-owned:mate:nabi)` | 18 | `p02-watchtower` | `clean:mungchi` · `clean:nabi` |
| [`br_penguin_join`](../../../assets/catalog/narrative-product.js) | [penguin.md](../cast/penguin.md) · `### br_penguin_join` | `event` `(이벤트 = join:penguin 그리고 member-owned:mate:penguin)` | 6 | `p02-comms` | `clean:penguin` |
| [`join_cat`](../../../assets/catalog/narrative-product.js) | [cat.md](../cast/cat.md) · `### join_cat` | `event` `(이벤트 = join:cat 그리고 member-owned:mate:cat)` | 10 | `p03-street` | `clean:mungchi` · `clean:cat` |
| [`join_sprite`](../../../assets/catalog/narrative-product.js) | [sprite.md](../cast/sprite.md) · `### join_sprite` | `event` `(이벤트 = join:sprite 그리고 member-owned:mate:sprite)` | 9 | `p04-forest` | `clean:fox` · `clean:sprite` · `clean:mungchi` |
| [`join_newt`](../../../assets/catalog/narrative-product.js) | [newt.md](../cast/newt.md) · `### join_newt` | `event` `(이벤트 = join:newt 그리고 member-owned:mate:newt)` | 15 | `p05-workshop` | `clean:newt` · `clean:mungchi` · `clean:penguin` |
