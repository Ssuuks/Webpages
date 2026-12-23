---
wiki_kind: "squad-object"
object_id: "system:battle-runtime"
object_kind: "systems"
aliases: ["BR", "L2", "HD3", "전투 엔진", "V3", "V3 적용 범위", "전투 성장"]
---

# 전투 실행

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

전투 규칙·세션·출격 저장과 화면 투영을 구분한다. HD3는 그림의 등록과 선택이며 판정을 소유하지 않는다. 시험용 Lab 설정을 제품 활성으로 추정하지 않는다. V3 전투 성장은 새 본편 출격(<!--fact:v3.scope-->1장 L1–115·2장 L1–90<!--/fact-->)과 새 무한에 적용하고 학습·순찰·마을 방어에는 적용하지 않는다. 성장 공식과 대장 유형은 [V3 핵심 변경](../../engine.md#v3-핵심-변경)과 [영웅의 정의와 역할](../../engine.md#v3-영웅의-정의와-역할)에서 읽는다.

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
