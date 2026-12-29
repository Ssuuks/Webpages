---
wiki_kind: "squad-object"
object_id: "system:battle-runtime"
object_kind: "systems"
aliases: ["BR", "L2", "HD3", "전투 엔진", "V3", "V3 적용 범위", "전투 성장"]
---

# 전투 실행

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

전투 규칙·세션·출격 저장과 화면 투영을 구분한다. HD3는 그림의 등록과 선택이며 판정을 소유하지 않는다. 시험용 Lab 설정을 제품 활성으로 추정하지 않는다. V3 전투 성장은 새 본편 출격(<!--fact:v3.scope-->1장 L1–115·2장 L1–90<!--/fact-->)과 새 무한에 적용하고 학습·순찰·마을 방어에는 적용하지 않는다. 직접 방어에서는 대장의 기본 공격만 V3의 역할별 화력(병력 비례)을 쓰고 처치·전진 성장은 없다. 성장 공식과 대장 유형은 [V3 핵심 변경](../../engine.md#v3-핵심-변경)과 [영웅의 정의와 역할](../../engine.md#v3-영웅의-정의와-역할)에서 읽는다.

새 표적 지정 투사체는 발사원과 부대 앞의 적만 고른다. 이미 발사한 탄, 회복, 근접·고정 영역, 시설 표적 선정은 유지한다. 질주 좀비와 수레 좀비 기본 실제 이동속도는 각각 5.58m/s, 4m/s(일반 2.56m/s)이며 맵·상태 보정을 따로 적용한다. 자폭 좀비는 기본 2.8m/s, 8m 안에서는 4.48m/s로 돌진한다. 2장 공격전 길에서는 `bomb-dodge`(같은 겉모습)로 바뀌어, 사격을 피해 비켜 오다 달려들고 닿으면 병력의 8%를 잃는다. 체력은 기존보다 25% 높다. 생성/승인 맵의 배치·지문을 바꾸지 않고 제품 투영에서 배수를 적용한다. 1장 레벨 50은 보스 수치를 유지하고 길의 적 체력 계수를 1.6으로 조정한다. 레벨 40 보스 체력 계수는 전투 지속 시간을 유지하도록 2.0으로 조정한다. 레벨 84·93 중간 보스의 공격력은 회피 시 생존 기준을 유지하도록 각각 27·20으로 조정한다. 레벨 99·111·114 길의 난이도 계수는 .95·.8·.95이며 레벨 111 보스 체력 계수·공격력은 1.65·34로 조정한다. 1장 레벨 115 길은 종전 보스 도착 병력 기준을 유지하도록 계수를 0.75로, 2장 레벨 70은 보스전 지속 시간을 회복하도록 보스 체력 배수를 4.7로 조정한다.

대포·독침은 발사 시 전진 속도로 낙하지점을 한 번 정하고, 도약·땅굴은 예고 시작에 출현점을 고정한다. 좌우 이동으로 피할 수 있으며 대포와 독침의 반경·피해는 다르다. 땅굴은 잠복 중 일반 접촉으로 소비되지 않고 출현 뒤 자기 공격을 낸다.

적의 피해는 자기 공격력과 지금 병력의 몫(`bpolicy.share`) 가운데 큰 쪽이다. 몫이 있는 공격은 같은 순간에 여럿이 맞아도 한 번이고, 물기와 충돌(`each`)만 한 마리마다 센다. 옆바람은 드래그 목표를 바람 쪽으로 옮긴다(`squad.js WIND_LEAN`).

대포 좀비는 전진하는 부대의 진행 방향을 반영해 착탄 위치를 한 번 확정한다. 붉은 예고·포탄·실제 피해가 같은 지점에 연결되며, 옆으로 피할 수 있다. 전진 중 예측 피해 보정은 0.21, 정지 시 기존 피해를 유지한다. 독침의 보정은 그대로다.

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
