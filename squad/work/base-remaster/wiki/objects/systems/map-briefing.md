---
wiki_kind: "squad-object"
object_id: "system:map-briefing"
object_kind: "systems"
aliases: ["T0~T5", "맵 정의", "전투편성"]
---

# 맵 유형·출격 브리핑

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

단일 유형만 있는 맵으로 읽지 않는다. 실제 배치에서 비중과 특성을 도출해 출격 정비 전에 제공한다. 설계 후보/승인 route fingerprint/실제 stage route는 구분하고, P 번호 대신 region ID를 연결한다. 내부 T0~T5 측정 축과 제품 5가지 유형 기본·대량발생·정예 등장·험난한 길·변칙 공격은 구분한다. 생성기 실제 적용은 C02 P01 L3·4·7·8·13이다. 기존 맵은 유불리를 추정하여 권하지 않는다.

## 원본

- [assets/battle/stage-routes.js](../../../../../assets/battle/stage-routes.js)
- [assets/battle/campaign-view.js](../../../../../assets/battle/campaign-view.js)
- [assets/c1.js](../../../../../assets/c1.js)
- [assets/c02.js](../../../../../assets/c02.js)
- [assets/mode/campaign-stage-definition.js](../../../../../assets/mode/campaign-stage-definition.js)
- [assets/mode/map-types.js](../../../../../assets/mode/map-types.js)
- [assets/mode/c02-balance.js](../../../../../assets/mode/c02-balance.js)

## 관련 객체

[캠페인 출격](campaign.md) · [regions/desert](../regions/desert.md) · [regions/snow](../regions/snow.md) · [regions/city](../regions/city.md) · [regions/forest](../regions/forest.md) · [regions/lava](../regions/lava.md) · [regions/park](../regions/park.md) · [guide/map-briefing.md](../../guide/map-briefing.md) · [기본](../map-types/basic.md) · [대량발생](../map-types/swarm.md) · [정예 등장](../map-types/elite.md) · [험난한 길](../map-types/rough.md) · [변칙 공격](../map-types/trick.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
