# 숫자부대 · 아트 디렉팅과 제품 연결

[위키 홈](index.md) · [아트 원본 전체 트리](directory/art.md). 초안, 디자인 채택, 납품, 제품 사용, 화면 검수는 다른 단계다.

[모래 고개 발전 5단계와 VN 공간 정본](../../../art-concepts/br-town/five-stages/README.md) · [장소별 장면과 시간대](../../../art-concepts/br-town/five-stages/MATRIX.md). 전력 복구 전후, 마을 어귀와 광장 이장을 나눠 그린 전경 12장과 이야기 배경 12장이며 2026-12-27 사용자가 채택했다. 제품 연결 전까지 현재 [마을 홈](objects/systems/village-home.md)의 진행과 [제품 배경](../../../art-concepts/remaster/village-b-product-manifest.json)은 그대로다.

[인연 배경 초점과 전후 비교](../../../art-concepts/bond-cg/focus/README.md) · [인연 55편과 첫 정착 삽화](../../../art-concepts/bond-cg/README.md#제품-연결) · [이슬 표정과 합류 그림](../../../art-concepts/br-character/sprite/README.md)

## UX 작업 전 정본 확인

**화면은 다시 설계하되, 기존 로고·초상·아이콘 파일은 새로 만들거나 복사하지 않는다.** [SSD 화면 원칙](../../product-design/SSD.md)으로 배치·글자·여백을 정하고, 아래에서 현재 제품에 연결된 어셋을 먼저 찾는다.

| 새 UX에서 손볼 곳 | 먼저 참조할 제품 정본 | 새로 결정할 것 |
| --- | --- | --- |
| 첫 화면·첫 정착 전 메뉴 | [브랜드 실제 연결](#저장소-전체-이미지와-제품-적용-범위): `brand.title.composite`, `brand.troop.formal`, `hero.mungchi.presettle` | 배치·크기·대비. Drive에만 있는 별도 로고·약식 마크를 출시본으로 가정하지 않는다. |
| 동료·출격 편성·합류 | [동료 ID별 등록표](#합류와-편성이-참조하는-캐릭터-id) 및 [VN 정지 초상](../../../assets/vn-pose.js) | 썸네일은 기존 초상의 머리 크롭, 합류·상세는 같은 정지 초상의 전신. 훈련소 편성 상단은 [상반신 모션](#영웅-상반신)을 쓴다. |
| 전투 HUD·철창·보상 | [특수병 ID별 머리·몸·전투 시트](#전장-특수병-도트-소비처--실제-소스-지도) | 같은 병과 머리를 재사용하고 위치·가독성을 조정한다. 철창 안 전신과 전투 도트는 HUD 머리의 대체재가 아니다. |
| 공통 버튼·시설·아이콘 | [현행 UX CSS](../../../assets/ux-r.css), [UI 어셋 목록](../../../assets/ui/manifest.json) | 재사용 가능한 CSS/어셋을 먼저 찾는다. 목록의 디자인 채택과 실제 제품 연결 상태를 따로 확인한다. |
| VN 배경과 장면 연출 | [현재 장면 및 컷별 배경](../../../assets/settlementart.js), [VN 집필·편집 규격](../VN-P01.md) | 기존 장면·인물·배경을 보존한다. 서사 발동과 어셋 승인 변경은 별도로 합의한다. |

시안에는 **화면 슬롯 → 참조 ID 또는 파일 → 현행 사용/후보 상태**를 적는다. 기존 승인 어셋으로 못 채우는 슬롯만 새 제작 후보로 남긴다. 제품은 이 문서를 파싱하지 않으며, 승인·실사용 연결은 [ART-DELIVERY](../../../art-concepts/ART-DELIVERY.json)에서 갱신한다. 전체 이미지 소비처의 이관 완료가 UX 디자인의 선행 조건은 아니다.

### SSD7 화면별 재사용과 개선

#610 → #591 병합 후속 [SSD7 시안과 비교 캡처](../../../testlab/ssd7/README.md#5-검수-자료). 아래 경로는 squad/ 기준이다. 기존 승인·제품 연결은 유지한다. SSD6의 옛 표시는 비교용으로 보존하며 전역 교체·폐기·READY 승격은 없다.

| 화면과 ID | 기존 경로와 관계 | SSD7 적용 및 판단 |
| --- | --- | --- |
| 타이틀·홈·정착 · brand.title.composite, brand.troop.formal | assets/ux-r-art/ux-r-title-mungchi-v01.webp, art-concepts/common-emblem/squad-emblem-formal-v01.png | 기존 합성 로고 전체 폭과 정식 문장 재사용. 별도 CI·깃발 원본 변경 없음 |
| 홈·모닥불·지역·VN · product.assets.town.* | assets/town/town-b-v1.webp, story-town-campfire.webp, story-p01-pass.webp 등 [등록부](../../../assets/product-image-art.generated.js) | 기존 배경과 VN_POSE_ART 원화를 장면별로 표시. SSD6의 v1.webp는 모닥불 장면에서만 변경 |
| 훈련소·정비·합류·스킬 · mate:&lt;id&gt; | SSD6 assets/town/portraits.webp → [JOIN_ART.still](../../../assets/join-art.js)의 개별 원본 | [face](../../../testlab/ssd7/components.js)와 [인물별 크롭](../../../testlab/ssd7/components.css)으로 정지 초상 파생 표시. 원화 파일 불변. 합류는 전체 화면 정지 원화 |
| 자원·메뉴·승패 · icon.wallet.*, result.victory.blank, result.defeat.blank | [UI manifest](../../../assets/ui/manifest.json)의 icons/, results/result-*-blank-v01.png | [art.js](../../../testlab/ssd7/art.js)에서 #445 자원과 기능 아이콘 재사용. 승패 제목은 배너 중앙에 DOM 텍스트. 제품 미채택 항목은 계속 후보 |
| 출격·주요 행동·공통 조작 · SSD7 sortie, button.primary.gold | #613의 CSS 그라데이션 → [출격 SVG](../../../testlab/ssd7/sortie.svg) 및 assets/ui/buttons/button-primary-gold.png | 출격은 기존 주황 시안을 다듬어 남색 테두리와 금색 월계수를 적용한 벡터 후보. 주요 버튼은 기존 금색 월계수 이미지의 좌우를 보존하고 가운데만 확장한다. [뒤로·닫기·이어하기](../../../testlab/ssd7/art.js)는 1:1 벡터 후보. 제품 교체 없음 |
| 탄종·총기 · ordnance.svg#round0…7, #gun0…2 | 기존 assets/main.js의 색점과 [roster](../../../assets/roster.js) 명칭·색상 참조. 원본 아이콘 없음 | [신규 SVG](../../../testlab/ssd7/ordnance.svg) 한 파일에 탄종 8종·총기 3종. 작렬·빙결·치료 등의 표식과 총신 길이로 작은 칸에서 구별. SSD7 정비 전용 검토 후보, 전역 교체 없음 |
| 전장·방어 · bspecial:medic, bspecial:rocket, product.assets.pix.native-actors.* | assets/battle-art/env/bg3-cage-heads.png, bg3-gates.png, bg3-facility-a/b.png, assets/pix/native-actors/, assets/pix/hero64/ | [field.js](../../../testlab/ssd7/field.js)에서 specialArt의 머리 칸, 기존 전투 도트와 지형을 조합. 전장용 새 도트나 체력 계산 없음 |

| 하위 가지 | 공식 원본 | 찾는 기준 |
| --- | --- | --- |
| **디렉팅 원칙과 브랜드** | [아트 디렉팅과 운영](../ART-PIPELINE.md) · [게임 CI](../../../art-concepts/game-ci/README.md) · [공통 부대 문장](../../../art-concepts/common-emblem/README.md) · [UI 디자인 표준](../../product-design/UX-DESIGN-STANDARD.md) | 톤과 형태의 승인, 로고·문장·제품 UI 사용 규칙. 시안은 제품 채택과 구분. |
| **제작용 원화와 동작 정본** | [영웅 11인 SD 입력](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md) · [병사 6종 SD 입력](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/README.md) · [개별 무기·공구 참조](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md) | 승인 경로·매니페스트·프레임 순서만 사용. 구 작업본이 눈에 더 잘 보인다고 정본을 대체하지 않는다. |
| **납품과 제품 연결** | [ART-DELIVERY](../../../art-concepts/ART-DELIVERY.json) · [납품 계약](../ART-HANDOFF-CONTRACT.md) · [HD3 엔진·등록 지도](engine.md) | demand·asset·binding 상태로 요구와 납품을 확인하고, 기본 HD3 실제 등록은 코드로 따로 확인. |
| **화면 검수와 이력** | [Test Lab](../../../testlab/README.md) · [개발 검수 경로](development.md) · [아카이브](directory/archive.md) | 정확한 SHA, 해상도, 실제 본편 또는 Lab 구분. 아카이브의 시안이 현재 채택됐다고 취급하지 않는다. |

현재 조회 예시: [영웅 SD/HD3](heroes-index.md), [적·보스 HD3](combat-index.md), [우락이의 VN·전투 아트 구분](urak.md).

**모루 L5:** [승인 삽화](../../../art-concepts/br-character/moru-sol/p01-rescue-cg-v01.json)를 정지 장면으로 사용한다. 합류 카드·기본 원화 교체가 아니다.

- [인·아웃라인 전수 비교판](../../../testlab/bg3-lines.html): 현재 등록된 비영웅 도트 44종의 원본·후보를 같은 프레임으로 비교한다. 우측은 기본 전투와 같은 로더·배율. 도약·굴착·도둑·화염 좀비는 Refined, 균사 거인은 수작업선, 나머지는 Previous pass. 영웅은 변경하지 않는다.

- [특수병과 철창·보급 상자](hd3-product-links.md#특수병과-철창보급-상자): 철창 위에는 승인 정면 SD에서 머리만 잘라낸 철창 전용 표식을 띄운다. 철창 안에는 별도 기존 전신 도트를 창살 뒤에 표시한다. 합류 후 전투 시트와 보급 상자 아트는 별개다.

### 철창 구조 병과 표식 (전장 HUD)

철창의 실제 구조 보상 `reward.k`가 의무병·저격수·로켓병·화염병 전용 얼굴을 고른다. 체력 위에 표시하는 전장 표식이며, 공용 HUD 병과 아이콘과 머리 원본을 공유하되, 일반 보급 상자에는 병과 얼굴을 적용하지 않는다. [제품 바인딩·원본 해시](../../../assets/pix/bg3-cage-heads.generated.js) · [정면 원화 승인 목록](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/manifest.json) · [재생성·검수](../../../tools/build-cage-heads.py). 원화가 바뀌면 원화 승인과 머리 마스크를 다시 확인한다. 이번 합성본은 PR 검수 후보이며 ART-DELIVERY READY 승격 아님.

**철창 안 전신:** #579 검수본 [`b0bc9a1e`](https://github.com/Ssuuks/Webpages/commit/b0bc9a1e2d998621d0683115f879734be55d7b4a)의 [160×64 정면 시트](../../../assets/battle-art/env/bg3-captive-specials.png) 바이트를 그대로 복구한다. 승인 정면 원화 4개를 축소한 파생본이며, 의무병·저격수·로켓병·화염병 순 40×64 셀이다. SHA-256 `42df61ded40a0ca9018fc97125c1cc243797b4d95caa23f5f2e55290387a7db1`. 원화 승인과 이 파생본의 ART-DELIVERY READY 여부는 별개다.

### 영웅 상반신
전투 결과·훈련소 편성 상단·무전탑·방어 화면은 #707 상반신 11인 × 4표정(`product.bust.<동료>.<표정>.still|motion`)을 쓴다. [paintBust](../../../assets/settlementart.js)가 정지 컷을 먼저 놓고 보이는 한 장만 모션으로 바꾸며, 머리 위 빈칸은 `BUST_TOP`으로 맞춘다. 방어 대사의 표정은 [RAID_LINES](../../../assets/story.js)의 `mood`가 정한다. 제품은 무손실 정본 대신 품질 80 재압축본을 싣고, 그 판 대장의 결과 표정은 전투 중에 미리 받는다(`warmBusts`). 표정을 더 쓰거나 원본을 바꾸면 [hero-motions.py](../../../tools/hero-motions.py)로 정지 컷·재압축본과 등록을 다시 만든다. 사용처 결정은 [ART-PIPELINE](../ART-PIPELINE.md#gif-사용처와-로딩-결정).

### 모닥불 전신
모닥불은 전신 11인 × 5표정(`product.campfire.<동료>.<표정>.still|motion`)을 상반신과 같은 방식으로 쓴다. [paintCamp](../../../assets/settlementart.js)가 모션의 첫 프레임인 정지 컷에서 모션으로 이어 주고, `campMood`가 동료의 상황(할 이야기·오늘 대화·밤 행렬 경보·고칠 곳)으로 표정을 고른다. 받은 모션과 제품 정지 그림은 [서비스 워커](../../../sw.js)의 `HERO_MOTIONS`·`STATIC_IMAGES`에 적힌 내용 해시가 같으면 업데이트 뒤에도 서버에 묻지 않고 이어 쓴다. 일반 그림 해시는 `node squad/tools/wiki.mjs`로 실제 파일에서 생성한다. 처음 보지 않은 모션과 마을·인연 CG는 계속 필요할 때 받고, 화면이 기다리는 정지 컷과 기존 앞장면 미리 받기는 유지한다.

### 동료·출격 편성 초상
- 동료 편성의 슬롯·목록과 출격 카드/함께 출격은 [승인 전신 스틸](../../../assets/vn-pose.js)을 같은 방식으로 표시한다. 위 두 줄/빠른 선택은 머리 위주 정지 썸네일, 하단 상세는 전체 정본을 쓴다. 예전 마을 초상 아틀라스와 전투 HD3 도트는 교체 범위 밖.
- 상세도 승인된 정지 초상만 표시한다. 초상이 없으면 기존 제품 도트/이름으로 대체한다.
- [편성 저장 계약과 두 화면 차이](engine.md#동료-편성과-함께-출격).

<!-- product-image-registry:begin -->
### 저장소 전체 이미지와 제품 적용 범위

[전체 파일 색인 TSV](image-inventory.tsv): Git에 등록된 **2806개**. 제품 내보내기 목록 **704개**, 제품 폴더 내 내보내기 미등록 **191개**, 아트 원본·시안 폴더(제품 목록 제외) **1726개**, 그 외 저장소 이미지 **185개**.

바이트가 같은 그룹 **92개**, 추가 복사본 **92개**. 제품 내보내기 목록 안에서 같은 이미지가 두 경로에 들어 있는 그룹은 **0개**. 이는 제거 후보 수이지 삭제 승인이나 실제 용량 절감량이 아니다.

전투 실험실 원본 픽셀 검수 로더의 중복 44개는 제품 도트 경로를 읽도록 바꿨다. 고유 워커 후보와 원본·제작 증거·승인 데이터는 보존한다. 같은 바이트라도 용도나 검수 기준이 다른 나머지 파일을 자동 삭제하지 않는다.

파일 ID는 Git 경로와 바이트 지문으로 찾기 위한 값이다. 각 제품 이미지에는 고정 `product.*` ID가 있다. `runtime_source`가 납품 대장의 기존 정본을 가리키면 그 한 곳에서 수정한다. `current:`는 현재 배포 파일이라는 뜻이지 새 디자인·납품 승인이 아니다. `approved:`는 승인 기록과 현재 Git 바이트가 일치할 때만 표시한다.

제품 JS와 CSS는 [생성된 공용 이미지 바인딩](../../../assets/product-image-art.generated.js)을 사용한다. 파일을 바꾸더라도 이미 붙은 ID는 유지한다. `repository-only`는 저장소 버전의 기존 경로로, 독립 배포본에는 추가하지 않는다. 내보내기 포함·화면 실사용·디자인 승인·기술 납품은 각각 다르다. Drive 전용 원본, CSS 도형, 자바스크립트 내장 픽셀은 이 파일 수에 포함하지 않는다.

| 논리 ID | 원본 및 상태 | 지금 제품에서 사용하는 곳 |
| --- | --- | --- |
| `brand.title.composite` | [현재 첫 화면 합성 WebP](../../../assets/ux-r-art/ux-r-title-mungchi-v01.webp) | 첫 화면에서 로고 문구가 함께 보인다. 아래 별도 승인 CI 파일을 읽는 것은 아니다. |
| 별도 CI 글자·먼지·뭉치·전체 영웅 | [채택 기록](../../../art-concepts/game-ci/manifest.json); `NOT_MIRRORED` | 별도 런타임 연결 없음. Drive 설계 원본을 자동 공개하지 않는다. |
| `brand.troop.formal` | [정식 날개별 마크](../../../art-concepts/common-emblem/squad-emblem-formal-v01.png) / [디자인 원본 기록](../../../art-concepts/common-emblem/manifest.json) | 타이틀과 별개. 정착 전 로비에 남아 있는 표시 규칙: 뭉치가 있으면 이름 위 작은 마크, 없으면 미표시. 현행 본편의 정착 전 동선은 출격 지도이며 이 로비를 열지 않는다. |
| `brand.troop.simple` | [약식 날개별 마크](../../../art-concepts/common-emblem/squad-emblem-simple-v01.png) | 디자인 채택. 별도 제품 이미지 연결은 확인되지 않음. 원화에 포함된 표식·UI 라이브러리 복사본과 구분한다. |
| `hero.mungchi.presettle` | [뭉치 전신](../../../art-concepts/br-character/mungchi/mungchi-hero-v07-transparent.png) | 정착 전 로비에 남아 있는 전신 슬롯. HTML의 제품 이미지 ID를 main.js가 등록부에서 읽는다. 현행 정착 전 동선에는 노출되지 않는다. |

### 합류와 편성이 참조하는 캐릭터 ID

공개 중인 합류 정지 아트만 `characterJoinArt`에 등록한다. 애니메이션 WebP는 제품에서 제외하고 제작 이력으로 보존한다. [생성된 합류 등록부](../../../assets/join-art.js)를 읽는다. 편성·출격의 머리 크롭과 상세 전신은 같은 VN 정지 초상 원천을 사용하되, 승인된 [VN 표현 레지스트리](../../../assets/vn-pose-registry.js)의 개별 우선순위는 유지한다. 이름·합류/해금 조건은 바꾸지 않는다.

| 동료 ID | 합류 정지컷 | 기존 반복 모션 | 기존 서사 클립 |
| --- | --- | --- | --- |
| `mate:mungchi` | [제품 정지컷](../../../art-concepts/br-character/mungchi/mungchi-hero-v07-transparent.png) | 없음 | 없음 |
| `mate:fox` | [제품 정지컷](../../../art-concepts/br-character/moru-sol/moru-fullbody-sol-v07-transparent.png) | 없음 | 없음 |
| `mate:bori` | [제품 정지컷](../../../art-concepts/br-character/bori/bori-rework-fullbody-v06-transparent.png) | 없음 | 없음 |
| `mate:nabi` | [제품 정지컷](../../../art-concepts/br-character/nabi/nabi-fullbody-v23-transparent-standard.png) | 없음 | 없음 |
| `mate:penguin` | [제품 정지컷](../../../art-concepts/br-character/penguin/penguin-fullbody-v07-transparent.png) | 없음 | 없음 |
| `mate:cat` | [제품 정지컷](../../../art-concepts/br-character/cat/cat-fullbody-v14-transparent.png) | 없음 | 없음 |
| `mate:sprite` | [제품 정지컷](../../../art-concepts/br-character/sprite/sprite-fullbody-v08-transparent.png) | 없음 | 없음 |
| `mate:newt` | [제품 정지컷](../../../art-concepts/br-character/newt/newt-fullbody-v08-transparent.png) | 없음 | 없음 |
| `mate:puppy` | [제품 정지컷](../../../art-concepts/br-character/puppy/puppy-fullbody-v04-transparent.png) | 없음 | 없음 |

방울·쪽지 등 새 UI가 화면을 바꿔도 같은 ID를 참조한다. 이 표는 새 승인이나 노출을 뜻하지 않는다. VN 표정의 기존 승인 레지스트리를 보존하고 비공개 원화에는 제품 ID를 발급하지 않는다.

제품 바인딩과 개별 납품 파일의 주소는 ART-DELIVERY의 기존 소유 기록 또는 `runtimeImages` 한 곳에서 바꾼다. 파일 이름이 바뀌면 배포·오프라인 목록도 함께 맞춰야 하며, 누락된 바인딩은 생성기가 거절한다. 보관용 파일에 제품 ID를 부여하거나 중복을 자동 배포하지 않는다.
<!-- product-image-registry:end -->

## 제품 이미지 사용처

| 화면·기능 | 실제 등록부와 소비처 | 범위 |
| --- | --- | --- |
| 타이틀·마을 메뉴·로고 | [브랜드 CSS](../../../assets/product-brand-art.generated.css), [제품 HTML](../../../index.html), [앱 아이콘 manifest](../../../manifest.webmanifest) | 타이틀에는 합성 WebP만 쓴다. 별도 정식 부대마크는 정착 전 로비의 제목 위에만 바인딩돼 있다. 현행 본편 동선에서는 정착 전 지도·정착 후 마을을 열므로 그 로비는 노출되지 않는다. 약식 마크와 Drive의 개별 CI는 미연결. 설치 아이콘은 브라우저가 정적 URL을 읽는다. |
| 편성·합류·VN | [합류 등록부](../../../assets/join-art.js), [VN 표정 정본](../../../assets/vn-pose-registry.js), [배경 실제 연결](../../../assets/storyview.js) | 등록부는 기존 승인, 크롭과 대체 조건을 유지. 장면 순서는 [서사 인덱스](narrative-links.md)를 본다. |
| 마을·설정·공용 UI | [마을 정본 소비처](../../../assets/settlementart.js), [화면 CSS](../../../assets/ux-r.css), [서사 표면 CSS](../../../assets/vn-surfaces.css) | 제품에서 표시하는 경로와 UI 키트/검수 시안을 분리한다. 작은 등급 기호와 결과 별은 문자이며 파일 어셋이 아니다. |
| 전투·방어 | [HD3 도트](../../../assets/pix/bg3-native-roster.js), [지형](../../../assets/pix/bg3-source.js), [장애물](../../../assets/pix/bg3-field-art.js), [경관·시설](../../../assets/pix/bg3-field-scenery.js), [탄·철창·컷인 소비처](../../../assets/render.js), [구형 HD 선택지](../../../assets/pix/hd.js) | 전투 엔진·판정 불변. 파일 없는 픽셀 매트릭스와 절차 VFX는 기존 코드가 정본. 구형 선택지의 저장소 전용 35개는 독립 배포에 추가하지 않는다. |
| Lab·검수본 | [픽셀 Lab 어댑터](../../../testlab/pixel-grid/adapter.js), [UI 키트 manifest](../../../assets/ui/manifest.json) | 제품 도트 검수는 같은 파일 ID에서 읽는다. 고유 워커·디자인 키트·검수 시안은 배포하지 않으며 이미 채택된 제품 어셋으로 간주하지 않는다. |

- **정착 전 로비:** [배경과 뭉치 전신 슬롯](../../../index.html)의 `data-product-image`를 [메인 화면 초기화](../../../assets/main.js)에서 공용 등록부로 해석한다. 편성의 정지컷은 [합류 등록부](../../../assets/join-art.js)의 같은 승인 원본을 재사용한다. [전투 스킬 얼굴 · `SKILL_FACE_SOURCE`](../../../assets/main.js)은 별도 `SKILL_FACE_SOURCE` 슬롯으로, 뭉치 본편 전신이 아닌 `mungchi-vn-serious-v01` 표정을 쓴다.
- **뭉치 합류:** [정지 초상](../../../assets/vn-pose.js)을 사용한다. 이전 영상은 제작 이력이며 제품에서 재생하지 않는다.
- **부대마크 원본과 UI 키트:** [실제 정식 마크 바인딩](../../../assets/product-brand-art.generated.css)은 디자인 원본을 읽는다. [UI 키트의 정식 마크 복사본](../../../assets/ui/ornaments/ornament-emblem-formal.png)은 [UI 목록](../../../assets/ui/manifest.json)에 채택 기록만 있으며 제품 연결은 없다. 공통 문장 제작 manifest의 `productApplied: false`는 모바일 검수·머지 전 승인 상태이므로 유지한다. 바인딩 유무와 플레이어에게 보이는지는 별개다. [실제 화면 선택](../../../assets/main.js) 참고.

구형 HD2 보스의 HOLD 기록은 현행 HD3 보스 시트와 같은 파일이 아니다. 과거 전장 시트 제작 manifest 중 장애물·보급·방어시설 A/B 네 장은 현행 바이트와 달라 후보/이전 제작 이력으로 취급한다. 현행 매핑만 기록했으며 과거 해시나 승인을 덮어쓰지 않는다.

## 전장 특수병 도트 소비처 · 실제 소스 지도

파일 사용처는 [#591](https://github.com/Ssuuks/Webpages/pull/591) 검증 기준이다. 병과 ID마다 전투 몸·공용 머리·철창 전신을 따로 관리하되 동일 정본에서 조회한다.

| 제품에서 보는 곳 | 실사용 바인딩과 예외 |
| --- | --- |
| 일시정지 보유·쓰러짐 목록, 전투 병과 칩, 무한 보상 카드 | [일시정지 · `renderPauseUnits`](../../../assets/main.js) · [전투 칩 · `updateSpChips`](../../../assets/main.js) · [무한 카드 · `renderPick`](../../../assets/main.js) → [공용 iconEl · `iconEl`](../../../assets/main.js) → [combatIconRaster 폴백 · `combatIconRaster`](../../../assets/pix/atlas.js). [회복 표시](hd3-product-links.md#특수병과-철창보급-상자)도 공용 아이콘을 쓰는 별도 슬롯이다. 철창 위와 같은 정면 머리 셀을 9×9로 줄여 쓴다. 로딩/오류 때는 같은 병과의 기존 도트로 대체하며 다른 병과 얼굴을 쓰지 않는다. |
| 금색 특수병 게이트, 구출·레벨업 팝업 | [게이트](../../../assets/render.js) · [구출·레벨업](../../../assets/render.js)도 동일 공용 머리 래스터. 게이트는 빈 값에서 의무병 기본값을 쓰며 이 예외는 현재 동작이지 새 정본이 아니다. 일반 보급 상자는 병과 얼굴을 쓰지 않는다. |
| 철창 위·안 | [보상의 `reward.k`](../../../assets/render.js) → 위는 [승인 정면을 자른 전용 머리](../../../assets/pix/bg3-cage-heads.generated.js), 안은 같은 병과의 [정면 전신 시트](../../../assets/battle-art/env/bg3-captive-specials.png)를 창살 뒤에 표시한다. 위 표식이 없을 때 다른 병과를 대신 그리지 않는다. |
| 구출 직후 합류 · 대열에서 싸우는 몸 | [편성 변경이 획득 큐를 만듦 · `syncCampaignView`](../../../assets/battle/campaign-view.js) → [월드 도트](../../../assets/render.js). HD3가 준비되면 [네이티브 8프레임 · `createNativePixelGrid`](../../../assets/pix/bg3-native-roster.js), 없으면 [기존 UNIT_ART · `UNIT_ART`](../../../assets/pix/art.js). 놓침·도주용 구형 captive 핸들러는 별도이며 현재 캠페인 경로에서 재생된다고 가정하지 않는다. |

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

## 현재 제품 상태

과거 SSD7 시안 비교는 후보 제작 당시 기록이다. 지금 쓰는 그림은 코드의 바인딩에서 확인한다. [마을 단계](objects-index.md) · [HD3 표시 시스템](objects/systems/battle-presentation.md).
