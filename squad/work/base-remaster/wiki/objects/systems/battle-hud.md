---
wiki_kind: "squad-object"
object_id: "system:battle-hud"
object_kind: "systems"
aliases: ["전투 지표", "영웅 레벨", "HUD", "전투 화면 정보"]
---

# 전투 HUD

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

하단은 되도록 비우고 길 양옆 위쪽을 쓴다(2026-12-23 사용자 결정). 병력은 부대 옆 숫자가 맡고, HUD에서는 되풀이하지 않는다.

| 자리 | 보이는 것 |
| --- | --- |
| 위 — 주요 정보·영구 성장 | 레벨(구간)·시간, 캠페인 별 셋 기준 병력(채우면 금색), 진행 막대 또는 보스 이름·체력. 그 아래 한 줄에 총·탄종·특수병·탄 효과·유물·적 변이. 많아지면 이름을 빼고 그림과 숫자만 |
| 왼쪽 — 임시 성장 | 구간 최고, 걸린 강화와 줄어드는 시간 막대(한 줄에 하나) |
| 오른쪽 — 영웅 | 이름·Lv·영구 기본 공격 증가, 전투 중 성장, 그 밑에 처치·거리. 성장 기준이 되는 숫자는 노랗다 |
| 부대 숫자 밑 | 되살릴 병력은 회복 여지가 있는 인원 수. 실제 자동 회복량이 양수일 때만 초당 숫자를 함께 표시한다. 되살릴 병력이 없으면 숨긴다 |
| 아래 — 안 봐도 되는 것 | 지역 이름, 코인. 짧은 알림도 여기에 뜬다 |

대장 얼굴을 누르면 스킬을 쓰고, 얼굴 위 버튼으로 수동·자동을 바꾼다. 준비와 충전은 게이지로만 보인다. 영웅 칸의 Lv는 영구 성장이고 전투 중 성장과 다르다. 운영형 뭉치·쪽지·짤랑은 구간 시작 병력 대비 현재 병력 비례 기본 피해의 변화를 따로 표시한다. 단계형 추가 피해나 영구 레벨 효과와 합산하지 않으며 손실 시 내려간다. 딸깍은 별도 군집 성장 보너스를 기존처럼 표시한다.

## 원본

- [assets/battle/hud-status.js](../../../../../assets/battle/hud-status.js)
- [assets/battle/hud-status.css](../../../../../assets/battle/hud-status.css)
- [assets/battle/projection.js](../../../../../assets/battle/projection.js)
- [assets/training-guide.js](../../../../../assets/training-guide.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [병력 등장·등장 강화](troop-promotion.md) · [대장 스킬 자동 발동](hero-automation.md) · [동료·편성·지원](formation-roster.md) · [engine.md](../../engine.md) · [heroes-index.md](../../heroes-index.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
