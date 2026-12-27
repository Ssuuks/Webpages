---
wiki_kind: "squad-object"
object_id: "system:formation-roster"
object_kind: "systems"
aliases: ["대장", "지원칸", "숙소", "무전탑", "편성", "지원", "지원 칸"]
---

# 동료·편성·지원

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

동료를 발견하는 것, NPC로 정착하는 것, 보유하는 것, 전투에 편성하는 것은 서로 다른 사건이다. 합류 조건은 [영웅 조회표](../../heroes-index.md)에서 본다. 지원 칸은 C01 엔딩 뒤 1칸, <!--fact:unlock.slot2-->C02 L10<!--/fact--> 승리로 2칸, <!--fact:unlock.slot3-->C02 L50<!--/fact--> 승리로 3칸이다. 잠긴 영웅은 숙소와 무전탑에 나오지 않는다. 지원 효과는 대장 성장 유형과 별개다.

본편·무한 대장 나비·방울의 레벨당 공격력 상승폭은 Lv1 대비 18%·15%다. Lv1과 기존 지원 효과는 그대로, 방어전에서는 고정 Lv3 기존 공격력 곡선을 쓴다.

## 원본

- [assets/domain/roster.js](../../../../../assets/domain/roster.js)
- [assets/roster.js](../../../../../assets/roster.js)
- [assets/catalog/roster-legacy-data.js](../../../../../assets/catalog/roster-legacy-data.js)
- [assets/catalog/battle-allies.js](../../../../../assets/catalog/battle-allies.js)
- [assets/training-guide.js](../../../../../assets/training-guide.js)
- [assets/c02.js](../../../../../assets/c02.js)

## 관련 객체

[마을 홈](village-home.md) · [대장 스킬 자동 발동](hero-automation.md) · [출격 해금·전투 정산](progress-settlement.md) · [chapters/c01](../chapters/c01.md) · [chapters/c02](../chapters/c02.md) · [heroes-index.md](../../heroes-index.md) · [guide/characters.md](../../guide/characters.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
