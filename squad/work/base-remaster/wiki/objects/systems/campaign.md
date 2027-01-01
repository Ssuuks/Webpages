---
wiki_kind: "squad-object"
object_id: "system:campaign"
object_kind: "systems"
aliases: ["본편", "BR 캠페인", "캠페인", "레벨"]
---

# 캠페인 출격

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

C01 <!--fact:c01.levels-->115판<!--/fact-->, C02 <!--fact:c02.levels-->90판<!--/fact-->. 같은 P 번호가 같은 지역을 뜻하지 않는다. 1장 길은 생성기 배치이고 보스 앞 기준 병력이 <!--fact:c01.troops-->40명 → 800명<!--/fact-->으로 커진다. 출격할 때 실제 레벨과 지역을 읽고, 승리 정산이 다음 판을 연다. 2장에서 생성기 맵이 아닌 레벨은 1장 길을 빌려 쓰고, 빈 구간을 약한 적의 큰 무리로 채운다(`addHordes`, 지역마다 섞이는 적이 다르다). 새 본편 출격의 전투 성장은 V3(<!--fact:v3.scope-->1장 L1–115·2장 L1–90<!--/fact-->)이고 학습·순찰·마을 방어는 기존 규칙이다. 전투 데이터가 바뀌기 전에 하던 판은 처음부터 다시 출격하며 진도와 보상은 남는다.

2장 길은 지역별 무리 선두와 추가 함정의 순서를 달리한다. 첫 증원 전에는 추가 무리를 두지 않고, 기존 위험물 밀도가 높은 길에는 더 얹지 않는다. 생성기 맵도 기존 유형을 유지하면서 적·함정 조합을 다르게 고른다.

2장에서 1장 길을 빌린 78판은 마지막 큰 게이트를 길의 3분의 2로 당겨 병력을 일찍 다 모으고, 남은 길에는 잃은 만큼 채우는 게이트와 더 오래 버티는 무리를 둔다(`growEarly`, [CD-BAL §3.33](../../../../combat-design/CD-BAL-DESIGN.md)).

2장 L13의 생성 기준 병력은 대포 공격 복원으로 진행이 막히지 않도록 190에서 230으로 조정했다. 다른 맵의 난도·별 기준은 이 변경에서 일괄 조정하지 않는다.

2장 공원은 지역 표의 encounters에서 5판 곰곰이와 15판 퍼레이드 차를 읽는다. 19판까지 기존 길을 쓰고 보스 체력과 공격을 따로 맞춘다. 20판만 진보스이며 길은 636m로 확장하고 기존 성장과 무리 생성기를 적용한다.

## 원본

- [assets/c1.js](../../../../../assets/c1.js)
- [assets/c02.js](../../../../../assets/c02.js)
- [assets/battle/campaign-session.js](../../../../../assets/battle/campaign-session.js)
- [assets/mode/campaign.js](../../../../../assets/mode/campaign.js)
- [assets/battle/stage-routes.js](../../../../../assets/battle/stage-routes.js)
- [assets/mode/c01-campaign.js](../../../../../assets/mode/c01-campaign.js)
- [assets/mode/c02-campaign.js](../../../../../assets/mode/c02-campaign.js)
- [assets/mode/c02-balance.js](../../../../../assets/mode/c02-balance.js)
- [assets/mode/c02-growth.js](../../../../../assets/mode/c02-growth.js)
- [assets/mode/c02-hordes.js](../../../../../assets/mode/c02-hordes.js)
- [assets/battle/growth.js](../../../../../assets/battle/growth.js)

## 관련 객체

[chapters/c01](../chapters/c01.md) · [chapters/c02](../chapters/c02.md) · [전투 실행](battle-runtime.md) · [맵 유형·출격 브리핑](map-briefing.md) · [출격 해금·전투 정산](progress-settlement.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
