---
wiki_kind: "squad-object"
object_id: "system:map-briefing"
object_kind: "systems"
aliases: ["T0~T5", "맵 정의", "전투편성", "맵 유형", "상성", "유불리", "출격 브리핑"]
---

# 맵 유형·출격 브리핑

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

출격 전에 맵의 특성과 비중을 실제 배치에서 뽑아 보여 준다. 화면의 맵 유형은 <!--fact:maptype.names-->기본·대량발생·정예 등장·험난한 길·변칙 공격·보급로<!--/fact-->이고, 내부 T0~T5는 측정 축이다. 1장 115판은 모두 생성기로 만든 맵이고 이야기에 맞춘 판은 <!--fact:maptype.c01-->대량발생 L15·50·65·75·95·100·115, 정예 등장 L10·25·35·90·106, 험난한 길 L5·20·30·40·55·70·71·80·91·110, 변칙 공격 L45·60·85·105<!--/fact-->, 나머지는 기본이다. 2장에서 생성기로 만든 맵은 <!--fact:maptype.levels-->C02 P01 L3·4·7·8·13, C02 P02 L4, C02 P03 L3, C02 P04 L8, C02 P05 L4·11, C02 P06 L8·13<!--/fact-->이다. 유리한 편성은 봇으로 잰 판에만 표시한다(1장은 정예 등장의 소총만 차이가 확인됐다). 나머지 맵의 유불리는 재지 않았으므로 추정해서 권하지 않는다.

2장 78개 계승 맵에서는 마지막 큰 게이트를 길의 66~69%로 앞당긴 뒤 77~90% 작은 보급을 둔다. 다른 12개 맵은 기존 구조를 유지한다. 출격 카드의 정예 구간 경계도 현재 배치에 맞춰 79%, 98%를 쓴다. [성장 규칙](../../../../../RULES.md)에서 상세 조건을 확인한다.

## 원본

- [assets/battle/stage-routes.js](../../../../../assets/battle/stage-routes.js)
- [assets/battle/campaign-view.js](../../../../../assets/battle/campaign-view.js)
- [assets/c1.js](../../../../../assets/c1.js)
- [assets/c02.js](../../../../../assets/c02.js)
- [assets/mode/campaign-stage-definition.js](../../../../../assets/mode/campaign-stage-definition.js)
- [assets/mode/c01-campaign.js](../../../../../assets/mode/c01-campaign.js)
- [assets/mode/map-types.js](../../../../../assets/mode/map-types.js)
- [assets/mode/c02-balance.js](../../../../../assets/mode/c02-balance.js)

## 관련 객체

[캠페인 출격](campaign.md) · [regions/desert](../regions/desert.md) · [regions/snow](../regions/snow.md) · [regions/city](../regions/city.md) · [regions/forest](../regions/forest.md) · [regions/lava](../regions/lava.md) · [regions/park](../regions/park.md) · [guide/map-briefing.md](../../guide/map-briefing.md) · [기본](../map-types/basic.md) · [대량발생](../map-types/swarm.md) · [정예 등장](../map-types/elite.md) · [험난한 길](../map-types/rough.md) · [변칙 공격](../map-types/trick.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
