# 숫자부대 · 아트 디렉팅과 제품 연결

[위키 홈](index.md) · [아트 원본 전체 트리](directory/art.md). 초안, 디자인 채택, 납품, 제품 사용, 화면 검수는 다른 단계다.

| 하위 가지 | 공식 원본 | 찾는 기준 |
| --- | --- | --- |
| **디렉팅 원칙과 브랜드** | [아트 디렉팅과 운영](../ART-PIPELINE.md) · [게임 CI](../../../art-concepts/game-ci/README.md) · [공통 부대 문장](../../../art-concepts/common-emblem/README.md) · [UI 디자인 표준](../../product-design/UX-DESIGN-STANDARD.md) | 톤과 형태의 승인, 로고·문장·제품 UI 사용 규칙. 시안은 제품 채택과 구분. |
| **제작용 원화와 동작 정본** | [영웅 11인 SD 입력](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md) · [병사 6종 SD 입력](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/README.md) · [개별 무기·공구 참조](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md) | 승인 경로·매니페스트·프레임 순서만 사용. 구 작업본이 눈에 더 잘 보인다고 정본을 대체하지 않는다. |
| **납품과 제품 연결** | [ART-DELIVERY](../../../art-concepts/ART-DELIVERY.json) · [납품 계약](../ART-HANDOFF-CONTRACT.md) · [HD3 엔진·등록 지도](engine.md) | demand·asset·binding 상태로 요구와 납품을 확인하고, 기본 HD3 실제 등록은 코드로 따로 확인. |
| **화면 검수와 이력** | [Test Lab](../../../testlab/README.md) · [개발 검수 경로](development.md) · [아카이브](directory/archive.md) | 정확한 SHA, 해상도, 실제 본편 또는 Lab 구분. 아카이브의 시안이 현재 채택됐다고 취급하지 않는다. |

현재 조회 예시: [영웅 SD/HD3](heroes-index.md), [적·보스 HD3](combat-index.md), [우락이의 VN·전투 아트 구분](urak.md).

**모루 L5:** 기존 v10 WebP의 [원투 컷](../../../assets/storyview.js)에서만 [승인 삽화](../../../art-concepts/br-character/moru-sol/p01-rescue-cg-v01.json)를 영상 뒤에 표시한다. 영상이 꺼지거나 실패하면 기존 정지 화면, 삽화만 실패하면 기존 크기의 영상으로 표시한다. 이 승인은 합류 카드·기본 원화 교체가 아니다.

- [인·아웃라인 전수 비교판](../../../testlab/bg3-lines.html): 현재 등록된 비영웅 도트 44종의 원본·후보를 같은 프레임으로 비교한다. 우측은 기본 전투와 같은 로더·배율. 도약·굴착·도둑·화염 좀비는 Refined, 균사 거인은 수작업선, 나머지는 Previous pass. 영웅은 변경하지 않는다.

- [특수병과 철창·보급 상자](hd3-product-links.md#특수병과-철창보급-상자): 철창 위에는 승인 정면 SD에서 머리만 잘라낸 철창 전용 표식을 띄운다. 철창 안에는 별도 기존 전신 도트를 창살 뒤에 표시한다. 합류 후 전투 시트와 보급 상자 아트는 별개다.

### 철창 구조 병과 표식 (전장 HUD)

철창의 실제 구조 보상 `reward.k`가 의무병·저격수·로켓병·화염병 전용 얼굴을 고른다. 체력 위에 표시하는 전장 표식이며, 기존 공용 HUD 병과 아이콘이나 일반 보급 상자에는 적용하지 않는다. [제품 바인딩·원본 해시](../../../assets/pix/bg3-cage-heads.generated.js) · [정면 원화 승인 목록](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/manifest.json) · [재생성·검수](../../../tools/build-cage-heads.py). 원화가 바뀌면 원화 승인과 머리 마스크를 다시 확인한다. 이번 합성본은 PR 검수 후보이며 ART-DELIVERY READY 승격 아님.

**철창 안 전신:** #579 검수본 [`b0bc9a1e`](https://github.com/Ssuuks/Webpages/commit/b0bc9a1e2d998621d0683115f879734be55d7b4a)의 [160×64 정면 시트](../../../assets/battle-art/env/bg3-captive-specials.png) 바이트를 그대로 복구한다. 승인 정면 원화 4개를 축소한 파생본이며, 의무병·저격수·로켓병·화염병 순 40×64 셀이다. SHA-256 `42df61ded40a0ca9018fc97125c1cc243797b4d95caa23f5f2e55290387a7db1`. 원화 승인과 이 파생본의 ART-DELIVERY READY 여부는 별개다.

### 동료·출격 편성 초상
- 동료 편성의 슬롯·목록과 출격 카드/함께 출격은 [승인 전신 스틸](../../../assets/vn-pose.js)을 같은 방식으로 표시한다. 위 두 줄/빠른 선택은 머리 위주 정지 썸네일, 하단 상세는 전체 정본을 쓴다. 예전 마을 초상 아틀라스와 전투 HD3 도트는 교체 범위 밖.
- 하단에서만 눌러 [승인된 합류 영상](../../../assets/join-art.js)을 1회 재생하고 정지 초상으로 돌아온다. 영상 없는 인물, 저사양·동작 줄이기·로딩 실패에서는 정지 초상이 기본이다. 초상이 없으면 기존 제품 도트/이름으로 대체한다.
- [편성 저장 계약과 두 화면 차이](engine.md#동료-편성과-함께-출격).
