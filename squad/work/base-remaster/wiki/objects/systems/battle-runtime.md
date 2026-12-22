---
wiki_kind: "squad-object"
object_id: "system:battle-runtime"
object_kind: "systems"
aliases: ["BR", "L2", "HD3"]
---

# 전투 실행

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

전투 규칙·세션·출격 저장과 화면 투영을 구분. 제품은 표준 세션 생성과 runtime, projection을 연결한다. HD3는 화면 표현의 등록/선택 경로이며 전투 판정의 소유 파일이 아니다. 실험 Lab 플래그를 제품 활성으로 추정하지 않는다. V3의 205판+새 무한 적용, 역할별 11인 기본 공격 성장 및 보스/일반 적 체력 보정은 [성장 정본](../../engine.md#v3-핵심-변경)과 아래 코드에서 조회한다.

## 원본

- [assets/battle/product.js](../../../../../assets/battle/product.js)
- [assets/battle/runtime.js](../../../../../assets/battle/runtime.js)
- [assets/battle/forces.js](../../../../../assets/battle/forces.js)
- [assets/battle/growth.js](../../../../../assets/battle/growth.js)
- [assets/battle/hud-status.js](../../../../../assets/battle/hud-status.js)
- [assets/battle/projection.js](../../../../../assets/battle/projection.js)
- [assets/battle/content.js](../../../../../assets/battle/content.js)
- [assets/render.js](../../../../../assets/render.js)

## 관련 객체

[캠페인 출격](campaign.md) · [무한 모드](endless.md) · [마을 방어전](defense-raid.md) · [보스 전투·경고](boss-duel.md) · [HD3 전투 표시](battle-presentation.md) · [전투 HUD](battle-hud.md) · [대장 스킬 자동 발동](hero-automation.md) · [병력 등장·등장 강화](troop-promotion.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
