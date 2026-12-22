---
wiki_kind: "squad-object"
object_id: "system:campaign"
object_kind: "systems"
aliases: ["본편", "BR 캠페인"]
---

# 캠페인 출격

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

현행 C01 115판·C02 90판. 같은 P 번호가 같은 지역을 뜻하지 않는다. 출격 시 실제 레벨/지역을 읽고, 승리 정산으로 다음 판을 연다. [#645](https://github.com/Ssuuks/Webpages/pull/645) 이후 C01 115판·C02 90판 총 205판의 새 본편 출격에서 V3가 기본이다. 학습·순찰 및 마을 방어는 기존 규칙. 동일 데이터의 이어하기는 기존 세션 규칙을 유지하되, 전투 데이터가 변경된 업데이트 전 진행 중인 판은 처음부터 다시 출격한다(진도·보상 유지).

## 원본

- [assets/c1.js](../../../../../assets/c1.js)
- [assets/c02.js](../../../../../assets/c02.js)
- [assets/battle/campaign-session.js](../../../../../assets/battle/campaign-session.js)
- [assets/mode/campaign.js](../../../../../assets/mode/campaign.js)
- [assets/battle/stage-routes.js](../../../../../assets/battle/stage-routes.js)
- [assets/mode/c02-balance.js](../../../../../assets/mode/c02-balance.js)
- [assets/battle/growth.js](../../../../../assets/battle/growth.js)

## 관련 객체

[chapters/c01](../chapters/c01.md) · [chapters/c02](../chapters/c02.md) · [전투 실행](battle-runtime.md) · [맵 유형·출격 브리핑](map-briefing.md) · [출격 해금·전투 정산](progress-settlement.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
