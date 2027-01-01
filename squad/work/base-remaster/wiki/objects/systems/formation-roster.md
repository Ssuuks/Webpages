---
wiki_kind: "squad-object"
object_id: "system:formation-roster"
object_kind: "systems"
aliases: ["대장", "지원칸", "숙소", "무전탑", "편성", "지원", "지원 칸"]
---

# 동료·편성·지원

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

동료를 발견하는 것, NPC로 정착하는 것, 보유하는 것, 전투에 편성하는 것은 서로 다른 사건이다. 합류 조건은 [영웅 조회표](../../heroes-index.md)에서 본다. 지원 칸은 C02 첫 출발 장면(`prologue2`)을 본 뒤 1칸, <!--fact:unlock.slot2-->C02 L70<!--/fact--> 승리로 2칸, <!--fact:unlock.slot3-->C02 L90<!--/fact--> 승리 후 엔딩을 확인하면 3칸이다. 코인으로 사지 않는다. 인연·일상·특별 대화는 전투에 합류한 뒤에 열린다. 호출·파견은 침식 수색 첫 보스를 이기면 열린다. 잠긴 영웅은 숙소와 무전탑에 나오지 않는다. 지원 효과는 대장 성장 유형과 별개다.

특화 영웅은 평균 승률을 동일하게 만드는 대신 특화 조건(나비와 저격수·강한 단일 표적, 방울과 로켓병·밀집전, 보리와 실제 전투 손실·의무병)의 성능과 체감 성장으로 평가한다. 기존 대장 성장 곡선 유지, 방어전 대장은 Lv3 고정. 훈련소의 기본 공격력은 모든 대장에게 현재·최고 병력 100명(카드 없음) 기준의 실제 중립 1회 피해를 표시한다. 전투에서는 현재 병력과 강화로 계산된 초당 피해를 보여 준다.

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
