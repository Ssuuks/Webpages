---
wiki_kind: "squad-object"
object_id: "system:boss-duel"
object_kind: "systems"
aliases: ["보스전", "피하기", "빙결 감속", "보스 패턴", "중간보스 패턴", "공격 예고"]
---

# 보스 전투·경고

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

보스마다 고유한 싸움에 공통 공격이 섞여 나온다. 예고가 다 차는 순간이 피해 시점이고, 피할 자리는 실제 위치에서 계산한다. 빙결 같은 감속은 보스의 이동에도 걸리지만 공격 예고 시점은 바꾸지 않는다. 네임드·진보스·중간보스·소환물은 서로 다른 ID다. 각 보스가 쓰는 패턴은 [적·보스 조회표](../../combat-index.md)의 개별 문서에 코드에서 읽어 적는다. 마지막 퍼레이드 차는 곰곰이와 별개다.

## 원본

- [assets/battle/boss-duel.js](../../../../../assets/battle/boss-duel.js)
- [assets/battle/strike-aim.js](../../../../../assets/battle/strike-aim.js)
- [assets/battle/telegraph-view.js](../../../../../assets/battle/telegraph-view.js)
- [assets/battle/foes.js](../../../../../assets/battle/foes.js)
- [assets/catalog/battle-foes.js](../../../../../assets/catalog/battle-foes.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [HD3 전투 표시](battle-presentation.md) · [ammo/frost](../ammo/frost.md) · [regions/park](../regions/park.md) · [combat-index.md](../../combat-index.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
