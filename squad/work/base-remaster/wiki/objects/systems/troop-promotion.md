---
wiki_kind: "squad-object"
object_id: "system:troop-promotion"
object_kind: "systems"
aliases: ["진화", "승격", "troopPromotion", "등장 강화", "새 병종", "일시 강화", "기관총병", "트랙터", "전차"]
---

# 병력 등장·등장 강화

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

한 출격에서 최고 병력이 처음 문턱을 넘으면 새 병종이 등장하고 본대 화력이 잠시 오른다: <!--fact:promotion.steps-->100명 기관총병 +20%/4초, 500명 트랙터 +30%/5초, 1000명 전차 +50%/6초<!--/fact-->. 가장 높은 단계 하나만 적용하고 중첩·재발동은 없다. 특수병 구출과 별개다.

## 원본

- [assets/battle/growth.js](../../../../../assets/battle/growth.js)
- [assets/battle/forces.js](../../../../../assets/battle/forces.js)
- [assets/battle/campaign-session.js](../../../../../assets/battle/campaign-session.js)
- [assets/battle/endless-product.js](../../../../../assets/battle/endless-product.js)
- [assets/render.js](../../../../../assets/render.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [HD3 전투 표시](battle-presentation.md) · [전투 HUD](battle-hud.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
