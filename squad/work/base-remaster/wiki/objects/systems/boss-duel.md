---
wiki_kind: "squad-object"
object_id: "system:boss-duel"
object_kind: "systems"
aliases: ["보스전", "피하기", "빙결 감속", "보스 패턴", "중간보스 패턴", "보스 다가오기", "보스 근접 공격", "빠른 던지기", "공격 예고"]
---

# 보스 전투·경고

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

보스마다 고유한 싸움에 공통 공격이 섞여 나온다. 싸움 사이에는 제자리를 떠나 중간 거리와 가까운 거리를 오가며 서는 곳마다 공격한다: 근접형은 부대 앞에서 가까이에서만 쓰는 공격(내려치기 · 밟기 · 두 주먹 · 휩쓸기)을 하고, 그 밖의 보스는 기존 공격을 한다. 아무 예고가 없는 때에는 부대가 선 자리로 빠른 던지기(`quick`)를 해서 걸어올 때나 벽이 굴러올 때도 가만히 서 있을 수 없다. 던지기는 피했다가 돌아올 시간이 있을 때만 나온다. 다가와 치는 공격은 비켜서 헛치게 했을 때만 빈틈이 열린다. 벽·눈덩이·보초를 보낸 보스는 곧바로 뒤따라 내려와(`trail`) 사거리가 짧은 총도 막아 낸 뒤의 빈틈을 쏠 수 있다. 던진 불통이나 석탄이 길 위에 남아 있으면 지나간 뒤에 다가온다. 언제, 어떤 순서로 오가는지는 보스 데이터의 `advance.routes`가 정한다. 예고가 다 차는 순간이 피해 시점이고, 피할 자리는 실제 위치에서 계산한다. 빙결 같은 감속은 보스의 이동에도 걸리지만 공격 예고 시점은 바꾸지 않는다. 네임드·진보스·중간보스·소환물은 서로 다른 ID다. 각 보스가 쓰는 패턴은 [적·보스 조회표](../../combat-index.md)의 개별 문서에 코드에서 읽어 적는다. 마지막 퍼레이드 차는 곰곰이와 별개다.

2장 25판에는 빙수의 보초들 앞에 눈덩이가 온다. 40판에는 뽀글이를 찾는 데 필요한 피해를 절반 이상 채우면 공격 예고가 끝난 뒤 멀리 남은 분신과 한 번 자리를 바꾼다. 앞서 맞힌 피해는 그대로 쌓인다. 55판에는 화르륵이 정면과 다른 줄로 드럼통을 굴린다. 보스 곁에서 두 통을 깨면 두 번 반격한다.

공원에서 처음 만나는 차는 좌우로 움직이며 잠시 이동을 늦추는 자국을 남긴다. 물러날 때에는 곰곰이를 놓지 않는다. 마지막 차는 더 빨리 움직이며 부대를 두 번 겨눈다. 각 공격은 1.8초 전에 예고하고 두 예고의 시작은 0.6초 차이다.

## 원본

- [assets/battle/boss-duel.js](../../../../../assets/battle/boss-duel.js)
- [assets/battle/strike-aim.js](../../../../../assets/battle/strike-aim.js)
- [assets/battle/telegraph-view.js](../../../../../assets/battle/telegraph-view.js)
- [assets/battle/foes.js](../../../../../assets/battle/foes.js)
- [assets/catalog/battle-foes.js](../../../../../assets/catalog/battle-foes.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [HD3 전투 표시](battle-presentation.md) · [ammo/frost](../ammo/frost.md) · [regions/park](../regions/park.md) · [combat-index.md](../../combat-index.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
