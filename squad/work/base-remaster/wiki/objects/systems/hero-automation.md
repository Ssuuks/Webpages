---
wiki_kind: "squad-object"
object_id: "system:hero-automation"
object_kind: "systems"
aliases: ["hero-auto", "수동/자동", "자동 스킬", "스킬 버튼", "수동", "자동"]
---

# 대장 스킬 자동 발동

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

수동과 자동은 발동 시점만 다르고 효과는 같다. 전투 중 얼굴 위 버튼으로 바로 바꾼다. 첫 스킬 안내 중에도 강조한 버튼을 정확히 누르면 안내 종료와 같은 설정 변경을 한 번 수행한다. 끌기·취소·다른 안내에서는 자동으로 실행하지 않는다. 자동은 대장별 조건이 맞을 때 쓰며, 방울은 부대 앞에 포격의 실제 유효 표적이 있을 때 쓴다. 뒤에만 적이 있으면 일반 포격과 자동 스킬은 기다린다. 이미 발사한 포격의 낙하·범위는 유지한다. 조건은 아래 `hero-auto.js`가 정하고 실제 발동 가능 여부는 전투 엔진이 다시 확인한다.

나비의 연속 저격은 8회의 발사 때마다 앞의 기존 유효 표적 방향을 새로 계산한다. 기존 표적이 없으면 사거리 내 전방의 최고 체력 적, 가까운 거리, 고정 ID 순. 표적이 없으면 해당 발사를 생략하며 이미 날아간 탄은 직선 그대로다. 수동·자동 동일, 일반 탄과 다른 연속 공격은 이전 판정 유지.

## 원본

- [assets/battle/l2/engine.js](../../../../../assets/battle/l2/engine.js)
- [assets/catalog/battle-allies.js](../../../../../assets/catalog/battle-allies.js)
- [assets/battle/hero-auto.js](../../../../../assets/battle/hero-auto.js)
- [assets/battle/forces.js](../../../../../assets/battle/forces.js)
- [assets/training-guide.js](../../../../../assets/training-guide.js)
- [assets/catalog/battle-allies.js](../../../../../assets/catalog/battle-allies.js)

## 관련 객체

[동료·편성·지원](formation-roster.md) · [전투 HUD](battle-hud.md) · [전투 실행](battle-runtime.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
