---
wiki_kind: "squad-object"
object_id: "system:formation-roster"
object_kind: "systems"
aliases: ["대장", "지원칸", "숙소", "무전탑"]
---

# 동료·편성·지원

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

동료를 발견/NPC 정착/보유/전투 편성하는 사건은 별개. C01 8명과 C02 짤랑·으뜸·딸깍의 조인 조건을 hero 객체에서 조회. 지원 칸은 C01 엔딩 후 1, C02 L10·L50의 단계별 개방과 보유 상태 확인. 잠긴 영웅은 숙소와 무전탑에 표시하지 않는다. [으뜸](../../heroes/hero-eutteum.md)은 C02 엔딩 확인 뒤 전투 합류(방어형), [딸깍](../../heroes/hero-click.md)은 C01·C02 전판 ★3 뒤 전투 합류(운영형); 둘 다 지원 가능. 지원 효과는 성장 역할·NPC 등장과 구분한다.

## 원본

- [assets/domain/roster.js](../../../../../assets/domain/roster.js)
- [assets/roster.js](../../../../../assets/roster.js)
- [assets/catalog/roster-legacy-data.js](../../../../../assets/catalog/roster-legacy-data.js)
- [assets/training-guide.js](../../../../../assets/training-guide.js)
- [assets/c02.js](../../../../../assets/c02.js)

## 관련 객체

[마을 홈](village-home.md) · [대장 스킬 자동 발동](hero-automation.md) · [출격 해금·전투 정산](progress-settlement.md) · [chapters/c01](../chapters/c01.md) · [chapters/c02](../chapters/c02.md) · [heroes-index.md](../../heroes-index.md) · [guide/characters.md](../../guide/characters.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
