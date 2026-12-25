---
wiki_kind: "squad-object"
object_id: "system:battle-guides"
object_kind: "systems"
aliases: ["튜토리얼", "전투 안내", "안내창", "게임 설명"]
---

# 전투 안내

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

전투를 멈추고 띄우는 설명이다. **보면 아는 것은 넣지 않고, 겪어 봐도 까닭을 알 수 없는 이 게임만의 규칙만 넣는다**(2026-12-25 사용자 지적). ×2와 ÷2, 벽 숫자, 톱날, 상자, 철창, 거구는 설명하지 않는다.

| 묶음 | 언제 | 무엇을 짚나 |
| --- | --- | --- |
| 특수 좀비 · 길의 장치 | 처음 다가올 때 | 그 좀비나 장치 |
| 사격 게이트 | 쏴서 숫자가 오르는 칸이 처음 다가올 때 | 그 칸 |
| 대장 스킬 | 수동일 때 처음 준비된 순간 | 대장 얼굴 |
| 보스 예고 · 밀기 · 빈틈 | 처음 일어난 순간. 예고는 길을 가로지르는 공격이 반쯤 찼을 때 | 보스 머리 위 표시, 예고는 어둡게 하지 않는다 |
| 별 3개 기준 · 대장 성장 · 되살릴 병력 · 구간 최고 · 새 병종 | 앞이 비었을 때 하나씩 | 화면의 그 숫자 |

글은 사실 한 줄과 할 일 한 줄이다. 같은 안내는 저장에 한 번만 나온다. 한 판(무한모드는 한 구간)에 나오는 수를 제한하고, 못 본 것은 다음 판에 나온다.

새 특수 좀비나 길의 장치를 본편에 넣으면 안내도 같은 PR에서 넣는다. 빠지면 시험이 실패한다. 수치를 적은 글은 시험이 전투 데이터와 대조한다. 안내를 이벤트에 걸 때는 지금 전투가 그 이벤트를 실제로 내는지 먼저 확인한다: 전투 엔진을 바꾼 뒤 옛 이벤트에 걸린 안내가 한 번도 뜨지 않던 적이 있다.

## 원본

- [assets/battle/guides.js](../../../../../assets/battle/guides.js) — 글, 때, 짚을 곳. `nextGuide`
- [assets/battle/growth.js](../../../../../assets/battle/growth.js) — 대장 성장과 새 병종 글의 수치
- [assets/battle/campaign-view.js](../../../../../assets/battle/campaign-view.js) — 안내가 읽는 화면 상태
- [assets/main.js](../../../../../assets/main.js) — `watchTips` · `placeGuide`
- [tests/ar-battle-guides/unit.mjs](../../../../../tests/ar-battle-guides/unit.mjs)

## 관련 객체

[전투 HUD](battle-hud.md) · [맵 유형·출격 브리핑](map-briefing.md) · [보스 전투·경고](boss-duel.md) · [병력 등장·등장 강화](troop-promotion.md) · [대장 스킬 자동 발동](hero-automation.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
