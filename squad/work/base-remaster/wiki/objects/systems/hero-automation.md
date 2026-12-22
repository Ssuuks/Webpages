---
wiki_kind: "squad-object"
object_id: "system:hero-automation"
object_kind: "systems"
aliases: ["hero-auto", "수동/자동"]
---

# 대장 스킬 자동 발동

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

자동과 수동은 발동 경로·정책을 구분한다. 방울은 예전 즉시 방식 예외를 유지한다. UI의 스킬 효과 설명은 발동 조건과 별개이며, 실제 발동 가능 여부를 카탈로그·엔진에서 확인한다. #653의 새 토글 배치는 이 기준 커밋에는 반영되지 않았다.

## 원본

- [assets/battle/hero-auto.js](../../../../../assets/battle/hero-auto.js)
- [assets/battle/forces.js](../../../../../assets/battle/forces.js)
- [assets/training-guide.js](../../../../../assets/training-guide.js)
- [assets/catalog/battle-allies.js](../../../../../assets/catalog/battle-allies.js)

## 관련 객체

[동료·편성·지원](formation-roster.md) · [전투 HUD](battle-hud.md) · [전투 실행](battle-runtime.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
