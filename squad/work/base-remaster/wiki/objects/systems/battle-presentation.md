---
wiki_kind: "squad-object"
object_id: "system:battle-presentation"
object_kind: "systems"
aliases: ["도트", "군집", "도로", "VFX", "이펙트", "대형", "렌더"]
---

# HD3 전투 표시

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

화면의 부대 그림은 실제 병력 수·판정과 별개다. 전차와 트랙터가 앞줄에 겹치지 않게 서고 병사가 사이를 채우며, 부대는 멈춰 있을 때도 걷는다. 특수병과 대장의 탄은 병사 탄 위에 그리고, 등장 강화 중에는 탄이 금빛으로 바뀐다. 승인된 SD 원화가 곧 화면 연결을 뜻하지는 않는다.

영웅의 타격·스킬과 공용 피격·폭발·쓰러짐·파워업 효과는 장면마다 새로 그린 도트를 한 번 구워 두고 순서대로 넘긴다. 색과 장면은 `hero-fx-clips.js`, 영웅별 순서는 `hero-vfx.js`의 `HERO_FX`, 공용 신호와 장면의 짝은 `common-fx.js`에 있다. 맞은 몸은 하얗게 지우지 않고 밝은 면만 달아오른다. 저사양 화질은 예전 그림을 쓴다.

2026-12-24 HUD 확정: 오른쪽 상단 한 정보판에 대장 이름·Lv와 고정 기본 공격 증가, 처치·거리·구간 최고, 전투 중 성장 유형과 추가 피해를 순서대로 표시한다. 레벨 보너스와 전투 성장은 서로 다른 효과이며 합산 수치를 만들어내지 않는다. 왼쪽 무기·탄종·특수병, 아래 일시 강화 효과와 얇은 시간 막대. 특수병 레벨은 개수만큼 행을 균등 분할하고 가운데에 아이콘·레벨을 둔다. 병력 수에 따라 늘어나는 성장 깃발 장식을 제거한다. 회복은 BR의 자동 회복 용량(지속 회복과 현재 의무병 자동 슬롯의 실효 공격·공격속도·주기·회복 배수 합)이 양수이고 되살릴 병력이 있을 때만 0.0명/초 형식으로 표시한다. 실제 복귀는 기존 손실 풀과 병력 상한을 따른다. 스킬 얼굴 위는 수동/자동만, 기본 스킬 이름·준비 문구는 숨기고 준비 완료는 금빛 윤곽, 실제 증원은 숫자로 표시한다. 좌우는 SSD 반투명 패널 폭(35vw 최대 132px), 동일 여백과 글자. 표시를 위해 전투/저장 규칙을 바꾸지 않는다.

드럼통·수레·자폭 좀비의 실제 파괴 또는 접촉 소비 신호를 화면 어댑터가 기존 폭발 효과에 연결한다. 통에 닿는 경우에는 작은 접촉 연출만 내며 판정·피해·처치·보상은 추가하지 않는다. 그냥 지나쳐 제거되거나 저장을 복원할 때는 폭발을 재생하지 않는다.

영차는 공격 대기 중에도 스패너 준비 동작이 이어지고 실제 타격 때만 충격·흙먼지가 나타난다. 선제 타격 거리는 7m·140도이며, 전방 원뿔형 실제 공격은 범위 안 적을 확인한다.

용암의 어두운 판과 발광 균열, 적 불의 붉은 불꽃, 아군 화염의 금빛 불꽃을 각각 다른 픽셀 재질로 표시한다. 축소 모션에서도 불과 경계가 남으며 실제 공간·피해·시간은 바꾸지 않는다.

## 원본

- [assets/render.js](../../../../../assets/render.js)
- [assets/pix/bg3-source.js](../../../../../assets/pix/bg3-source.js)
- [assets/pix/bg3-native-roster.js](../../../../../assets/pix/bg3-native-roster.js)
- [assets/pix/hero-vfx.js](../../../../../assets/pix/hero-vfx.js)
- [assets/pix/common-fx.js](../../../../../assets/pix/common-fx.js)
- [assets/battle/hud-status.js](../../../../../assets/battle/hud-status.js)
- [assets/battle/hud-status.css](../../../../../assets/battle/hud-status.css)
- [assets/battle/projection.js](../../../../../assets/battle/projection.js)

## 관련 객체

[전투 실행](battle-runtime.md) · [보스 전투·경고](boss-duel.md) · [병력 등장·등장 강화](troop-promotion.md) · [art.md](../../art.md) · [hd3-product-links.md](../../hd3-product-links.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
