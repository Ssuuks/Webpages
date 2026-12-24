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

대장 레벨·레벨에 따른 기본 공격 증가분은 얼굴과 수동/자동 버튼 위에 표시한다. 전투 중 성장으로 증가한 기본 공격은 오른쪽 상단에 기본 공격력 증가 수치와 병력·처치·진군 성장 유형명을 함께 표시한다. 처치·거리·구간 최고는 오른쪽 상단에 모으고 무기·특수병·탄종과 일시 강화는 왼쪽에 모은다. 일시 강화는 BR의 실제 효과값(지원 증폭 포함), 적용 대상과 남은 시간을 읽고, 무기 단계 화력은 기본 무기 대비 누적 증가율로 표시한다. 정보 그룹은 SSD 공통 반투명 패널(동일 폭(35vw, 최대 132px)·글자·여백)을 공유하고 아이콘이나 상태를 제외한 개별 장식 박스를 만들지 않는다. 표시를 위해 전투/저장 수치를 바꾸지 않는다.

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
