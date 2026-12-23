---
wiki_kind: "squad-object"
object_id: "system:battle-hud"
object_kind: "systems"
aliases: ["전투 지표", "영웅 레벨", "HUD", "전투 화면 정보"]
---

# 전투 HUD

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

상단은 병력·처치·거리·구간 최고, 회복 가능 병력, 걸린 강화와 남은 시간을 실제 전투 상태에서 읽는다. 대장 얼굴을 누르면 스킬을 쓰고, 얼굴 위 버튼으로 수동·자동을 바꾼다. 준비와 충전은 게이지로만 보인다. 얼굴 아래 Lv는 영구 성장이고 전투 중 성장과 다르다.

## 원본

- [assets/battle/hud-status.js](../../../../../assets/battle/hud-status.js)
- [assets/battle/hud-status.css](../../../../../assets/battle/hud-status.css)
- [assets/battle/projection.js](../../../../../assets/battle/projection.js)
- [assets/training-guide.js](../../../../../assets/training-guide.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [병력 등장·등장 강화](troop-promotion.md) · [대장 스킬 자동 발동](hero-automation.md) · [동료·편성·지원](formation-roster.md) · [engine.md](../../engine.md) · [heroes-index.md](../../heroes-index.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
