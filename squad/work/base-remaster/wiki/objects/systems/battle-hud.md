---
wiki_kind: "squad-object"
object_id: "system:battle-hud"
object_kind: "systems"
aliases: ["전투 지표", "영웅 레벨"]
---

# 전투 HUD

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

상단 공통 병력·처치·거리·구간 최고, 회복 가능/자동 회복 상태와 강화 안내를 실제 상태에서 읽는다. 얼굴 아래 Lv는 영구 기본 공격 성장과 전투 성장의 혼동을 피한다. 충전 퍼센트는 현재 제거; 게이지는 별개. #653 새 토글은 아직 후보.

## 원본

- [assets/battle/hud-status.js](../../../../../assets/battle/hud-status.js)
- [assets/battle/hud-status.css](../../../../../assets/battle/hud-status.css)
- [assets/battle/projection.js](../../../../../assets/battle/projection.js)
- [assets/training-guide.js](../../../../../assets/training-guide.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [병력 등장·등장 강화](troop-promotion.md) · [대장 스킬 자동 발동](hero-automation.md) · [동료·편성·지원](formation-roster.md) · [engine.md](../../engine.md) · [heroes-index.md](../../heroes-index.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
