---
wiki_kind: "squad-object"
object_id: "system:boss-duel"
object_kind: "systems"
aliases: ["보스전", "피하기", "빙결 감속"]
---

# 보스 전투·경고

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

보스 단계·공격 예고·안전한 회피 공간은 실제 패턴과 위치에서 결정. #642 회피 여유, #643 보스별 이동/빙결 감속을 반영한 런타임. 네임드·진보스·중간보스·소환물은 서로 다른 카탈로그 ID. 마지막 퍼레이드 차는 곰곰이와 별도.

## 원본

- [assets/battle/boss-duel.js](../../../../../assets/battle/boss-duel.js)
- [assets/battle/strike-aim.js](../../../../../assets/battle/strike-aim.js)
- [assets/battle/telegraph-view.js](../../../../../assets/battle/telegraph-view.js)
- [assets/battle/foes.js](../../../../../assets/battle/foes.js)
- [assets/catalog/battle-foes.js](../../../../../assets/catalog/battle-foes.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [HD3 전투 표시](battle-presentation.md) · [ammo/frost](../ammo/frost.md) · [regions/park](../regions/park.md) · [combat-index.md](../../combat-index.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
