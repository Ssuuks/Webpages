# 전투 스프라이트 제작 표준 (BT-S03)

막대·단순 몸·단순 도형으로 만든 **동작 기준 그림**이다. 캐릭터 그림이 아니다. 역할 `STANDARD_REFERENCE` — 제품 아트·승인 binding이 아니며 READY/APPROVED_ASSET로 올리지 않는다. 규격: [BT-SPRITE-SPEC](../../../work/product-design/BT-SPRITE-SPEC.md).

| 파일 | 내용 |
|---|---|
| `<sheet>.png` | 투명 시트. 제품 HD 원본과 같은 프레임 rect·anchor(battle-hd 납품 검수 통과) |
| `<sheet>.svg` | 같은 그림의 벡터 원본 |
| `<sheet>.board.svg` · `.board.png` | 검수판: 칸(회색) · 접지선(청록) · anchor(자홍) · 총구(빨강 +) · 뼈대(파랑 = 왼쪽, 주황 = 오른쪽) · 프레임 이름 |
| `manifest.json` | 시트별 대신하는 제품 시트(targets) · 계열 · 방향 · s · 프레임(id, rect, anchor, muzzle, joints) · 동작 묶음과 fps · 납품 행(demand) · sha256 |

- `virtual`이 있는 시트(`midboss`)는 제품 시트가 아직 없는 표준이다. targets가 비어 있고, 팔레트·동작 묶음은 `virtual`이 가리키는 기존 시트를 따른다. Test Lab 표준 탭은 이 시트를 PNG에서 바로 재생한다(전투 `?std=1`에는 겹칠 제품 시트가 없다).
- 모두 `node squad/tools/bt-sprite.mjs`가 만든다. 손으로 고치지 않는다(`--check`가 어긋남을 잡는다).
- 아티스트: 이 시트를 밑그림으로 같은 rect·같은 anchor·같은 프레임 순서로 캐릭터를 입힌다. 프레임마다 다리·팔 위치는 뼈대를 따른다.
- 보기: Test Lab `testlab/sprites.html`(정속·저속 재생, 예전 도트·지금 제품과 비교), 전투 탭 「표준 스프라이트」(`?std=1`)로 실제 전투에서.
