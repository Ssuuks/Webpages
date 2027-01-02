---
wiki_kind: "squad-object"
object_id: "system:progress-settlement"
object_kind: "systems"
aliases: ["보상", "별", "진행", "정산", "해금"]
---

# 출격 해금·전투 정산

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

전투 승리/보유/장면 큐는 독립 조건. 별은 보유 재화와 다르며 신규 모드, 탄종, 시설, 영웅에 별도 조건이 생긴다. 원고의 opens/joins/소개 시점만으로 자동 지급을 확정하지 않는다.

패배 화면은 실제 보스 잔여 체력과 통과한 게이트의 손실을 표시한다. 추가 병력으로 보스 처치가 가능했을 것이라는 추정 인원 문구는 표시하지 않는다.

본편 보스전 패배는 결과 선택 전까지 정산하지 않는다. 같은 출격의 보스전 재도전은 보스 진입 체크포인트로 돌아가고, 처음부터 다시 또는 마을/타이틀로 나갈 때만 그 패배가 한 번 정산된다. 이후 승리하면 승리 정산 한 번으로 끝난다. 길의 보상과 영구 진행은 중복되지 않는다.

2장 엔딩에서는 침식 수색을 소개한 뒤 지급된 동료의 합류 장면과 카드를 보여 준다. 딸깍은 전 판 별 세 개로 먼저 지급되더라도 엔딩을 볼 때까지 카드를 보류한다.

## 원본

- [assets/domain/progress.js](../../../../../assets/domain/progress.js)
- [assets/domain/settlement.js](../../../../../assets/domain/settlement.js)
- [assets/c02.js](../../../../../assets/c02.js)
- [assets/c02-scenes.js](../../../../../assets/c02-scenes.js)
- [assets/battle/campaign-quest-facts.js](../../../../../assets/battle/campaign-quest-facts.js)

## 관련 객체

[캠페인 출격](campaign.md) · [동료·편성·지원](formation-roster.md) · [VN 서사 실행](vn-engine.md) · [chapters/c02](../chapters/c02.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
