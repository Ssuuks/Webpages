---
wiki_kind: "squad-object"
object_id: "system:boss-duel"
object_kind: "systems"
aliases: ["보스전", "피하기", "빙결 감속", "보스 패턴", "중간보스 패턴", "보스 다가오기", "보스 근접 공격", "공격 예고"]
---

# 보스 전투·경고

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

보스마다 고유한 싸움에 공통 공격이 섞여 나온다. 싸움 사이에는 제자리를 떠난다: 근접형은 부대 앞까지 다가와 가까이에서만 쓰는 공격(내려치기 · 밟기 · 두 주먹 · 휩쓸기)을 하고 물러나며, 그 밖의 보스는 앞으로 나와 기존 공격을 하고 돌아간다. 다가와 치는 공격은 비켜서 헛치게 했을 때만 빈틈이 열린다. 던진 불통이나 석탄이 길 위에 남아 있으면 지나간 뒤에 다가온다. 언제 얼마나 다가오는지는 보스 데이터의 `advance`가 정한다. 예고가 다 차는 순간이 피해 시점이고, 피할 자리는 실제 위치에서 계산한다. 빙결 같은 감속은 보스의 이동에도 걸리지만 공격 예고 시점은 바꾸지 않는다. 네임드·진보스·중간보스·소환물은 서로 다른 ID다. 각 보스가 쓰는 패턴은 [적·보스 조회표](../../combat-index.md)의 개별 문서에 코드에서 읽어 적는다. 마지막 퍼레이드 차는 곰곰이와 별개다.

## 원본

- [assets/battle/boss-duel.js](../../../../../assets/battle/boss-duel.js)
- [assets/battle/strike-aim.js](../../../../../assets/battle/strike-aim.js)
- [assets/battle/telegraph-view.js](../../../../../assets/battle/telegraph-view.js)
- [assets/battle/foes.js](../../../../../assets/battle/foes.js)
- [assets/catalog/battle-foes.js](../../../../../assets/catalog/battle-foes.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [HD3 전투 표시](battle-presentation.md) · [ammo/frost](../ammo/frost.md) · [regions/park](../regions/park.md) · [combat-index.md](../../combat-index.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
