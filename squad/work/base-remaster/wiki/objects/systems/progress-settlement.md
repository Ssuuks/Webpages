---
wiki_kind: "squad-object"
object_id: "system:progress-settlement"
object_kind: "systems"
aliases: ["보상", "별", "진행", "정산", "해금"]
---

# 출격 해금·전투 정산

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

전투 승리/보유/장면 큐는 독립 조건. 별은 보유 재화와 다르며 신규 모드, 탄종, 시설, 영웅에 별도 조건이 생긴다. 원고의 opens/joins/소개 시점만으로 자동 지급을 확정하지 않는다.

처치 코인, 처치 의뢰와 대장의 처치 성장은 마리 수가 아니라 적의 값으로 센다. 무리 좀비는 스무 마리가 1처치다(적 정의의 `worth`, `killWorth`, `addKill`).

패배 화면은 실제 보스 잔여 체력과 통과한 게이트의 손실을 표시한다. 추가 병력으로 보스 처치가 가능했을 것이라는 추정 인원 문구는 표시하지 않는다.

## 원본

- [assets/domain/progress.js](../../../../../assets/domain/progress.js)
- [assets/domain/settlement.js](../../../../../assets/domain/settlement.js)
- [assets/c02.js](../../../../../assets/c02.js)
- [assets/c02-scenes.js](../../../../../assets/c02-scenes.js)
- [assets/battle/campaign-quest-facts.js](../../../../../assets/battle/campaign-quest-facts.js)

## 관련 객체

[캠페인 출격](campaign.md) · [동료·편성·지원](formation-roster.md) · [VN 서사 실행](vn-engine.md) · [chapters/c02](../chapters/c02.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
