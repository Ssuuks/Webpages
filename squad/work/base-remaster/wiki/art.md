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

철창의 실제 구조 보상 `reward.k`가 의무병·저격수·로켓병·화염병 전용 얼굴을 고른다. 체력 위에 표시하는 전장 표식이며, 공용 HUD 병과 아이콘과 머리 원본을 공유하되, 일반 보급 상자에는 병과 얼굴을 적용하지 않는다. [제품 바인딩·원본 해시](../../../assets/pix/bg3-cage-heads.generated.js) · [정면 원화 승인 목록](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/manifest.json) · [재생성·검수](../../../tools/build-cage-heads.py). 원화가 바뀌면 원화 승인과 머리 마스크를 다시 확인한다. 이번 합성본은 PR 검수 후보이며 ART-DELIVERY READY 승격 아님.

**철창 안 전신:** #579 검수본 [`b0bc9a1e`](https://github.com/Ssuuks/Webpages/commit/b0bc9a1e2d998621d0683115f879734be55d7b4a)의 [160×64 정면 시트](../../../assets/battle-art/env/bg3-captive-specials.png) 바이트를 그대로 복구한다. 승인 정면 원화 4개를 축소한 파생본이며, 의무병·저격수·로켓병·화염병 순 40×64 셀이다. SHA-256 `42df61ded40a0ca9018fc97125c1cc243797b4d95caa23f5f2e55290387a7db1`. 원화 승인과 이 파생본의 ART-DELIVERY READY 여부는 별개다.

### 동료·출격 편성 초상
- 동료 편성의 슬롯·목록과 출격 카드/함께 출격은 [승인 전신 스틸](../../../assets/vn-pose.js)을 같은 방식으로 표시한다. 위 두 줄/빠른 선택은 머리 위주 정지 썸네일, 하단 상세는 전체 정본을 쓴다. 예전 마을 초상 아틀라스와 전투 HD3 도트는 교체 범위 밖.
- 하단에서만 눌러 [승인된 합류 영상](../../../assets/join-art.js)을 1회 재생하고 정지 초상으로 돌아온다. 영상 없는 인물, 저사양·동작 줄이기·로딩 실패에서는 정지 초상이 기본이다. 초상이 없으면 기존 제품 도트/이름으로 대체한다.
- [편성 저장 계약과 두 화면 차이](engine.md#동료-편성과-함께-출격).

<!-- product-image-registry:begin -->
### 저장소 전체 이미지와 제품 적용 범위

[전체 파일 색인 TSV](image-inventory.tsv): Git에 등록된 **2259개**. 제품 내보내기 목록 **320개**, 제품 폴더 내 내보내기 미등록 **211개**, 아트 원본·시안 폴더(제품 목록 제외) **1663개**, 그 외 저장소 이미지 **65개**.

바이트가 같은 그룹 **70개**, 추가 복사본 **70개**. 제품 내보내기 목록 안에서 같은 이미지가 두 경로에 들어 있는 그룹은 **0개**. 이는 제거 후보 수이지 삭제 승인이나 실제 용량 절감량이 아니다.

전투 실험실 원본 픽셀 검수 로더의 중복 44개는 제품 도트 경로를 읽도록 바꿨다. 고유 워커 후보와 원본·제작 증거·승인 데이터는 보존한다. 같은 바이트라도 용도나 검수 기준이 다른 나머지 파일을 자동 삭제하지 않는다.

파일 ID는 Git 경로와 바이트 지문으로 찾기 위한 값이다. `asset_roles`는 실제 ID 바인딩이 확인된 경우만 쓴다. 내보내기 포함·화면 실사용·디자인 승인·기술 납품은 각각 다르다. Drive 전용 원본, CSS로 그린 도형, 자바스크립트에 내장된 픽셀은 이 파일 수에 포함하지 않는다.

| 논리 ID | 원본 및 상태 | 지금 제품에서 사용하는 곳 |
| --- | --- | --- |
| `brand.title.composite` | [현재 첫 화면 합성 WebP](../../../assets/ux-r-art/ux-r-title-mungchi-v01.webp) | 첫 화면에서 로고 문구가 함께 보인다. 아래 별도 승인 CI 파일을 읽는 것은 아니다. |
| 별도 CI 글자·먼지·뭉치·전체 영웅 | [채택 기록](../../../art-concepts/game-ci/manifest.json); `NOT_MIRRORED` | 별도 런타임 연결 없음. Drive 설계 원본을 자동 공개하지 않는다. |
| `brand.troop.formal` | [정식 날개별 마크](../../../art-concepts/common-emblem/squad-emblem-formal-v01.png) / [디자인 원본 기록](../../../art-concepts/common-emblem/manifest.json) | 첫 정착 전 메뉴. 뭉치가 없으면 큰 중앙 마크, 있으면 이름 위 작은 마크. |
| `brand.troop.simple` | [약식 날개별 마크](../../../art-concepts/common-emblem/squad-emblem-simple-v01.png) | 디자인 채택. 별도 제품 이미지 연결은 확인되지 않음. 원화에 포함된 표식·UI 라이브러리 복사본과 구분한다. |
| `hero.mungchi.presettle` | [뭉치 전신](../../../art-concepts/br-character/mungchi/mungchi-hero-v07-transparent.png) | 첫 정착 전 메뉴의 뭉치 표시. |

위 화면과 별도 납품 파일의 주소는 ART-DELIVERY 하나에서 바꾼다. 남은 제품 연결은 VN·편성/초상 → 전투 스프라이트/장애물 → 마을/공용 UI 순으로 각 소비처를 옮긴 뒤 `asset_roles` 증거를 붙인다. 채택되지 않은 원화나 중복을 자동 배포하지 않는다.
<!-- product-image-registry:end -->

## 전장 특수병 도트 소비처 · 실제 소스 지도

파일 사용처는 [#591](https://github.com/Ssuuks/Webpages/pull/591) 검증 기준이다. 병과 ID마다 전투 몸·공용 머리·철창 전신을 따로 관리하되 동일 정본에서 조회한다.

| 제품에서 보는 곳 | 실사용 바인딩과 예외 |
| --- | --- |
| 일시정지 보유·쓰러짐 목록, 전투 병과 칩, 무한 보상 카드 | [화면에서 병과 ID 전달](../../../assets/main.js#L3545-L3564) → [공용 iconEl](../../../assets/main.js#L875-L882) → [combatIconRaster](../../../assets/pix/atlas.js#L483-L499). 철창 위와 같은 정면 머리 셀을 9×9로 줄여 쓴다. 로딩/오류 때는 같은 병과의 기존 도트로 대체하며 다른 병과 얼굴을 쓰지 않는다. |
| 금색 특수병 게이트, 구출·레벨업 팝업 | [게이트](../../../assets/render.js#L2696-L2718) · [구출·레벨업](../../../assets/render.js#L2026-L2039)도 동일 공용 머리 래스터. 게이트는 빈 값에서 의무병 기본값을 쓰며 이 예외는 현재 동작이지 새 정본이 아니다. 일반 보급 상자는 병과 얼굴을 쓰지 않는다. |
| 철창 위·안 | [보상의 `reward.k`](../../../assets/render.js) → 위는 [승인 정면을 자른 전용 머리](../../../assets/pix/bg3-cage-heads.generated.js), 안은 같은 병과의 [정면 전신 시트](../../../assets/battle-art/env/bg3-captive-specials.png)를 창살 뒤에 표시한다. 위 표식이 없을 때 다른 병과를 대신 그리지 않는다. |
| 구출 직후 합류 · 대열에서 싸우는 몸 | [편성 변경이 획득 큐를 만듦](../../../assets/battle/campaign-view.js#L181-L185) → [월드 도트](../../../assets/render.js#L4183-L4239). HD3가 준비되면 [네이티브 8프레임](../../../assets/pix/bg3-native-roster.js#L106-L136), 없으면 [기존 UNIT_ART](../../../assets/pix/art.js#L794-L795). 놓침·도주용 구형 captive 핸들러는 별도이며 현재 캠페인 경로에서 재생된다고 가정하지 않는다. |

- 실제 특수병은 의무병·저격수·로켓병·화염병 4종. 저격수 ID `sniper`의 네이티브 이름은 `marksman`. 기관총병은 **본대 승격 도트**이며 현재 특수병 보상/철창의 다섯째 병과가 아니다.
- **SSOT:** 전투 카탈로그는 병과 ID/기능을 소유한다. [ART-DELIVERY의 `specialArt`](../../../art-concepts/ART-DELIVERY.json)는 ID와 실사용 아트를 연결한다. 게임과 아래 표는 같은 생성 결과를 읽고, 머리 1종을 철창 위·HUD·게이트·보상에서 재사용한다. 골격·프레임·철창 안 전신은 별도 표현이다. 새 원화는 원본 해시와 크롭·전신의 파생 관계를 검토한 후 대장을 수정하고 `python squad/tools/build-cage-heads.py`로 갱신한다. 기존 제품 사용 기록은 별도 납품 READY 승격이 아니다.

<!-- special-art:begin -->
| 전투 병과 ID | 승인 정면 입력 | 후면 전투 시트 | 철창 안 전신 셀 | 공통 머리 셀 |
| --- | --- | --- | --- | --- |
| `bspecial:medic` | [정면](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/medic/front-neutral.png) | [8프레임](../../../assets/pix/native-actors/soldier-medic-8x1.png) | [0,0](../../../assets/battle-art/env/bg3-captive-specials.png) | [0,0](../../../assets/battle-art/env/bg3-cage-heads.png) |
| `bspecial:sniper` | [정면](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/marksman/front-neutral.png) | [8프레임](../../../assets/pix/native-actors/soldier-marksman-8x1.png) | [40,0](../../../assets/battle-art/env/bg3-captive-specials.png) | [40,0](../../../assets/battle-art/env/bg3-cage-heads.png) |
| `bspecial:rocket` | [정면](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/rocket/front-neutral.png) | [8프레임](../../../assets/pix/native-actors/soldier-rocket-8x1.png) | [80,0](../../../assets/battle-art/env/bg3-captive-specials.png) | [80,0](../../../assets/battle-art/env/bg3-cage-heads.png) |
| `bspecial:flame` | [정면](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/flame/front-neutral.png) | [8프레임](../../../assets/pix/native-actors/soldier-flame-8x1.png) | [120,0](../../../assets/battle-art/env/bg3-captive-specials.png) | [120,0](../../../assets/battle-art/env/bg3-cage-heads.png) |
<!-- special-art:end -->
