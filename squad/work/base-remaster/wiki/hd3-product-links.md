# HD3 · 배치와 화면 연결

[엔진 지도](engine.md) · [아트 디렉팅·납품](art.md) · [영웅 11인](heroes-index.md) · [적·보스 등록 목록](combat-index.md)

기준: [main `9583bb9`](https://github.com/Ssuuks/Webpages/commit/9583bb9fc999b4e50e64fbbf9150de449225cbd0). **승인 파일 → 제품 배치/데이터 → 기본 HD3 등록 → 행동별 화면 → 검수.** 이 문서는 소스 연결 점검이며 115판 재생 보고가 아니다.

## C01 보스 명판 · 난이도/형태와 분리

**중간보스와 네임드 일반형에는 이름만 표시한다.** ‘정예’는 어려움 판 등급이지 이름의 일부가 아니다. 지역 끝의 ‘대왕’은 기존 진보스 명판을 유지하되, 난이도 태그가 아니라 별도 진보스 ID(`-king`)로 결정한다. 같은 네임드 일반형과 진보스형의 VN 화자·인물 설정은 하나다. 이 규칙은 C01 본편 출격 카드·등장 띠·체력 바에 공통 적용하며, 2회차·무한·방어의 기존 표기를 이 규칙으로 바꾸지 않는다.

| 지역 | 중간보스 | 네임드 일반형 · 조우(전역) | 진보스 명판 · 결착(전역) |
| --- | --- | --- | --- |
| P01 모래 고개 | 길 잃은 거인 | [우락이](urak.md) · L5/10 | 대왕 우락이 · L15 |
| P02 눈보라 기지 | 설인 | [빙수](../bosses/bingsu.md) · L20/25/30 | 대왕 빙수 · L35 |
| P03 무너진 도시 | 철거 작업자 | [와장창](../bosses/jangchang.md) · L40/45/50 | 대왕 와장창 · L55 |
| P04 버섯 숲 | 균사 거인 | [뽀글이](../bosses/bogeul.md) · L60/65/71 | 대왕 뽀글이 · L75 |
| P05 용암 협곡 | 석탄 노동 거인 | [화르륵](../bosses/hareuruk.md) · L80/85/91 | 대왕 화르륵 · L95 |
| P06 한밤 놀이공원 | 악단 지휘자 | [곰곰이](../bosses/gomgom.md) · L100/106/110 | 대왕 곰곰이 · L115 |

[시나리오의 조우·결착](../../../lore/SCENARIO.md) · [기존 전투 형태 승인](../../product-design/BT-COMBAT-PRODUCT-PLAN.md) · [화면 명판 · `bossBand`](../../../assets/chronicle.js) · [보스 배치 원본 · `c1BossDef`](../../../assets/c1.js) · [난이도 원본 · `levelTag`](../../../assets/core.js). 카탈로그 기본 라벨, 대사 속 호칭, 화면의 진보스 명판은 각각 용도가 다르다. 미공개 인간형·정체나 신규 이름은 이 목록에서 확정하지 않는다.

## C01 115판: 보스 배치 → 파일

- **진보스 머리 침식 표식:** 대왕 우락이 정류장, 빙수 결정, 진 와장창 비콘, 보글 버섯 갓, 하르륵 투구 덮개, 곰곰 머리꽃만 진한 보라로 보강한다. 일반형·중간보스·몸통 색은 바꾸지 않는다. 진 와장창 검수 시안은 앞다리 2개와 뒤쪽 지지 다리 2개만 남기며 정중앙에 별도 다리를 두지 않는다.

- **균사 거인:** HD3 디코딩에서 8포즈의 팔·다리 안쪽에 남은 배경 픽셀을 투명하게 제거하고 실루엣에 붙은 밝은 잔여만 안쪽 색으로 보정한다. 원본 PNG, 밝은 균사, 발 접지, 화면 크기 및 판정은 그대로다. 8포즈에서 작은 외곽 잔여를 정리한 후 기존 픽셀 안에서만 외곽선과 주요 내부 경계를 보강한다. 투명 틈을 다시 메우지 않는다.

[제품 설계](../../product-design/BT-COMBAT-PRODUCT-PLAN.md) → [실제 C01 보스 결정 `c1BossDef`](../../../assets/c1.js) → [캠페인 세션 · `createCampaignSession`](../../../assets/battle/campaign-session.js) → [HD3 네이티브 레지스트리 · `createNativePixelGrid`](../../../assets/pix/bg3-native-roster.js) → [렌더러 보스 상태 분기](../../../assets/render.js). 표의 레벨은 **C01 전역 레벨**이다.

| 지역 | 실제 배치 레벨 | 보스 ID | 기본 HD3가 요청하는 파일 | [별도 ART-DELIVERY 바인딩](../../../art-concepts/ART-DELIVERY.json) |
| --- | --- | --- | --- | --- |
| P01 | 1 · 2 · 3 · 4 · 6 · 7 · 8 · 9 · 11 · 12 · 13 · 14 | `bboss:mid-lost-giant` | [boss-mid-mid-lost-giant-8x1.png](../../../assets/pix/native-actors/boss-mid-mid-lost-giant-8x1.png) | `battle.boss.mid-lost-giant` · HOLD |
| P01 | 5 · 10 | `bboss:desert` | [boss-named-desert-8x1.png](../../../assets/pix/native-actors/boss-named-desert-8x1.png) | `battle.boss.desert.general` · HOLD |
| P01 | 15 | `bboss:desert-king` | [boss-named-desert-king-8x1.png](../../../assets/pix/native-actors/boss-named-desert-king-8x1.png) | `battle.boss.desert.king` · HOLD |
| P02 | 16 · 17 · 18 · 19 · 21 · 22 · 23 · 24 · 26 · 27 · 28 · 29 · 31 · 32 · 33 · 34 | `bboss:mid-yeti` | [boss-mid-mid-yeti-8x1.png](../../../assets/pix/native-actors/boss-mid-mid-yeti-8x1.png) | `battle.boss.mid-yeti` · HOLD |
| P02 | 20 · 25 · 30 | `bboss:snow` | [boss-named-snow-8x1.png](../../../assets/pix/native-actors/boss-named-snow-8x1.png) | `battle.boss.snow.general` · HOLD |
| P02 | 35 | `bboss:snow-king` | [boss-named-snow-king-8x1.png](../../../assets/pix/native-actors/boss-named-snow-king-8x1.png) | `battle.boss.snow.king` · HOLD |
| P03 | 36 · 37 · 38 · 39 · 41 · 42 · 43 · 44 · 46 · 47 · 48 · 49 · 51 · 52 · 53 · 54 | `bboss:mid-demolition` | [boss-mid-mid-demolition-8x1.png](../../../assets/pix/native-actors/boss-mid-mid-demolition-8x1.png) | `battle.boss.mid-demolition` · HOLD |
| P03 | 40 · 45 · 50 | `bboss:city` | [boss-named-city-8x1.png](../../../assets/pix/native-actors/boss-named-city-8x1.png) | `battle.boss.city.general` · HOLD |
| P03 | 55 | `bboss:city-king` | [boss-named-city-king-8x1.png](../../../assets/pix/native-actors/boss-named-city-king-8x1.png) | `battle.boss.city.king` · HOLD |
| P04 | 56 · 57 · 58 · 59 · 61 · 62 · 63 · 64 · 66 · 67 · 68 · 69 · 70 · 72 · 73 · 74 | `bboss:mid-mycelium` | [boss-mid-mid-mycelium-8x1.png](../../../assets/pix/native-actors/boss-mid-mid-mycelium-8x1.png) | `battle.boss.mid-mycelium` · HOLD |
| P04 | 60 · 65 · 71 | `bboss:forest` | [boss-named-forest-8x1.png](../../../assets/pix/native-actors/boss-named-forest-8x1.png) | `battle.boss.forest.general` · HOLD |
| P04 | 75 | `bboss:forest-king` | [boss-named-forest-king-8x1.png](../../../assets/pix/native-actors/boss-named-forest-king-8x1.png) | `battle.boss.forest.king` · HOLD |
| P05 | 76 · 77 · 78 · 79 · 81 · 82 · 83 · 84 · 86 · 87 · 88 · 89 · 90 · 92 · 93 · 94 | `bboss:mid-coal` | [boss-mid-mid-coal-8x1.png](../../../assets/pix/native-actors/boss-mid-mid-coal-8x1.png) | `battle.boss.mid-coal` · HOLD |
| P05 | 80 · 85 · 91 | `bboss:lava` | [boss-named-lava-8x1.png](../../../assets/pix/native-actors/boss-named-lava-8x1.png) | `battle.boss.lava.general` · HOLD |
| P05 | 95 | `bboss:lava-king` | [boss-named-lava-king-8x1.png](../../../assets/pix/native-actors/boss-named-lava-king-8x1.png) | `battle.boss.lava.king` · HOLD |
| P06 | 96 · 97 · 98 · 99 · 101 · 102 · 103 · 104 · 105 · 107 · 108 · 109 · 111 · 112 · 113 · 114 | `bboss:mid-conductor` | [boss-mid-mid-conductor-8x1.png](../../../assets/pix/native-actors/boss-mid-mid-conductor-8x1.png) | `battle.boss.mid-conductor` · HOLD |
| P06 | 100 · 106 · 110 | `bboss:park` | [boss-named-park-8x1.png](../../../assets/pix/native-actors/boss-named-park-8x1.png) | `battle.boss.park.general` · HOLD |
| P06 | 115 | `bboss:park-king` | [boss-named-park-king-8x1.png](../../../assets/pix/native-actors/boss-named-park-king-8x1.png) | `battle.boss.park.king` · HOLD |

**발견:** 18종 모두 기본 HD3 레지스트리에 들어 있지만, ART-DELIVERY의 보스 스프라이트 18종 별도 배포 경로는 `bindings` 18건 모두 `HOLD`다. 같은 키의 `demands` 18건은 `READY`(`required: false`)이며, 요구 행의 상태가 해당 파일의 제품 바인딩 승인을 뜻하지 않는다. 예를 들어 L5/L10 우락이는 `boss-named-desert-8x1.png`가 기본 HD3 입력이며, 납품 대장의 `battle.boss.desert.general.png`와는 파일도 다르다. 대장의 HOLD를 제품 미적용으로 읽거나, 반대로 실제 기본 등록을 근거로 다른 파일을 자동 채택하지 않는다. [우락이 서사 초상과 교차 확인](urak.md). 18종의 실사용 경로를 대장에 덧붙이는 변경은 [#569 아트 행정 PR](https://github.com/Ssuuks/Webpages/pull/569)에서 추적한다. 머지되기 전에는 이 스냅샷의 대장 기록이 main에서도 보완됐다고 해석하지 않는다.

## 본대·특수병·영웅·적·필드

| 찾는 것 | 배치와 선택 근거 | 실제 표시·검수에서 볼 점 |
| --- | --- | --- |
| 본대 4단계 | [본대 렌더 분기](../../../assets/render.js)의 4단계 키: 보병·기관총병·트랙터·전차. `walker`는 네이티브 원본 행이 있어도 [레지스트리 · `buildActorCatalog`](../../../assets/pix/bg3-native-roster.js)에서 `no-battle-slot`으로 제외된다. | 편성 표시와 전투 배치 규칙은 구분. 도트 등록 여부와 티어 승격, 총구 효과·들썩임을 따로 본다. |
| 특수병 | [레벨 생성 및 해금 · `UNLOCK`](../../../assets/core.js)·[포로 보상→`bspecial:` 매핑](../../../assets/battle/campaign-session.js) → [네 병과 ID 기반 렌더](../../../assets/render.js): 저격·의무·화염·로켓. 기관총은 본대 승격. | 캠페인·실험실의 제품 HD3 전열은 화염병·로켓병, 후열은 의무병·저격수. 행동 중에도 동일 네이티브 시트를 사용한다. 회복 효과·투사체·실제 공격 위치와 판정은 별개이며 고정 방어·레거시 배치는 유지한다. |
| 영웅 | [승인 SD부터 11인 등록 표](heroes-index.md) → [기본 HD3 11인 등록](../../../assets/pix/bg3-source.js). 으뜸·딸깍도 등록되었지만 실제 보유·출격 조건과 분리한다. | [영웅 렌더](../../../assets/render.js)가 이동·정지·승리·전멸·발사 상태를 처리. 대장 표시, 지원 동료 얼굴, 스킬 컷인은 다른 경로다. |
| 적 | [적 생성과 해금 · `addFoe`](../../../assets/core.js) → [`bfoe:` 세션 투영](../../../assets/battle/campaign-session.js) → [기본/정예 렌더](../../../assets/render.js). 일반·회복형 좀비의 교체 근거는 [#550](https://github.com/Ssuuks/Webpages/pull/550). | 기본·정예 모두 로딩된 도트가 있으면 평상시와 공격 예고·도약·피격에 같은 시트를 사용한다. 굴러가는 드럼은 별도 오브젝트 렌더 경로. 카탈로그 18종이 C01 115판에 모두 자연 출현한다는 뜻은 아니다. |
| 장애물·배경 | [판의 장애물·상자/포로상자 · `projectCampaignStage`](../../../assets/battle/campaign-session.js) → [필드 표시](../../../assets/pix/bg3-field-art.js), 배경은 [HD3 지역 레이어](../../../assets/pix/bg3-source.js)와 [길·안개](../../../assets/pix/ground.js), [노변 아트](../../../assets/pix/bg3-field-scenery.js). 확대된 하늘은 한 장만 보관한다. 지형 색상표나 카메라의 가로 위치가 바뀌면 다시 만들고, 위아래 흔들림은 복사 위치로 반영한다. | [상자 알파 합성·피격](../../../assets/render.js)은 충돌/보상 로직과 분리. [#554](https://github.com/Ssuuks/Webpages/pull/554)의 L4 화면 근거와 달리 피격 번쩍임은 별도 실화면 확인 대상. |


## 편성·합류·VN·전투: 같은 영웅 키가 불러오는 다른 아트

정본 키 사례: 모루 `fox` ↔ 저장·편성 `mate:fox` ↔ 전투 `bhero:fox` ↔ 뒤에서 그리는 시트 `hero_fox`. 파일을 바꿀 때 **키를 유지하는 것**과 **모든 표현이 한 파일에서 자동 갱신되는 것**은 다르다. [11인 승인 SD와 작업 산출물 색인](heroes-index.md)을 원장으로 유지한다.

| 화면 | 실제 연결·대체 경로 |
| --- | --- |
| 훈련소 **영웅·편성**, 출격 카드 **전투 정비** | [숙소의 슬롯·목록·상세 · `createMatesView`](../../../assets/matesview.js)와 [출격 정비 선택 · `renderLoad`](../../../assets/main.js)은 같은 [`formationFaceEl`](../../../assets/main.js)을 쓴다. [출격 요약 칩 · `cardChip`](../../../assets/main.js)도 같은 경로다. 작은 슬롯·목록은 [`VN_STILLS`](../../../assets/vn-pose.js) 정본을 `FORMATION_HEAD_INSETS`로 머리 중심 크롭하고, 상세는 크롭하지 않는다. [브라우저의 크롭 지원 스타일](../../../assets/settlement.css), [로딩 중/실패 시 대체 얼굴 · `formationPortrait`](../../../assets/settlementart.js)은 별도다. |
| 대장 선택과 실제 출격 | 두 메뉴는 화면이 달라도 [M02 `set-lead`/`toggle-support`](../../../assets/domain/roster.js)로 같은 덱을 바꾼다. 미보유·파견·지원 잠금/정원 제약이 있고 대장과 지원엔 중복 넣을 수 없다. [`heroForRun`](../../../assets/main.js)이 해금·레벨·성급을 확인한 뒤 [세션 · `createCampaignSession`](../../../assets/battle/campaign-session.js)에 `bhero:`와 `bsupport:`로 전달한다. 이미지 크롭은 저장 또는 전투 능력에 영향이 없다. |
| 편성 **상세 정지 원화** | [편성 초상](../../../assets/settlementart.js)은 승인된 정지 전신을 사용한다. 훈련소 편성 상단의 큰 인물은 [상반신 모션](art.md#영웅-상반신)이다. |
| **합류 알림 카드** | [openJoin/확인 경로](../../../assets/main.js): 합류 VN을 먼저 처리하고, [presentJoinArt](../../../assets/join-art.js)는 승인된 정지 원화를 읽는다. 자동 동영상 없이 바로 확인할 수 있다. 모루 소유는 전투 정산에서 부여되고 카드 확인은 N03 수령 알림 확인이다. |
| **VN의 정지 포즈·CG·화자** | [`poseVisual`](../../../assets/vn-pose.js)이 해당 장면의 표현을 적용하고, 명시 CG·모션·별도 배역은 보존한다. [제품 렌더러 · `mountVN`](../../../assets/vn-player.js)는 배경·CG/좌우 인물을 구분한다. [현재 2인 배치](../../../assets/vn-player.css)는 좌우 20/80%, 너비 상한 85%, 뭉치 1.09배. 발화자만 [앞 레이어·밝기 강조 · `mountVN`](../../../assets/vn-player.js), [이름 옆 색 · `mountVN`](../../../assets/vn-player.js)으로 구분한다. 색은 [이름 옆 3px 표식](../../../assets/vn-player.css)이며, 전용 통신창이나 카메라 이동 규칙을 뜻하지 않는다. |
| **전투의 대장·지원 얼굴** | [11인 SD 입력 manifest](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/manifest.json)와 실제 [제품 도트 11인 등록](../../../assets/pix/bg3-source.js)은 별개. [모루 도트](../../../assets/pix/hero64/fox.js)는 `hero_fox`로 등록돼 [`HERO_ART.fox.back` · `HERO_ART`](../../../assets/pix/art.js) → [`drawHero`](../../../assets/render.js)가 이동/스킬/패배 등 프레임을 고른다. [지원 발동 얼굴](../../../assets/render.js)은 별개 아틀라스 얼굴로, 이미 준비됐을 때만 그린다. 으뜸·딸깍은 HD3 기본 등록에 포함되며, 얼굴·합류 카드·스킬 컷인 등록은 별도 확인한다. [Lab 이전 비교 `heroDot=0` · `heroDotOff`](../../../testlab/combat.js)은 [본편 `battleArt=legacy`/`hd=0`](../../../assets/main.js)과 범위가 다르다. |

검증 경계: 정지 초상 11인, 합류 카드 정지 9인. [편성 초상 단위 시험](../../../tests/ar-formation-art/unit.mjs)은 공통 정본·크롭·정지 상태를 확인한다. VN 정지/표정·합류 정지·후면 도트/지원 얼굴은 서로 다른 경로다.

## 전투 중 병력 숫자판

현재 병력은 [전투 뷰 `squad.n`](../../../assets/battle/campaign-view.js)에서 읽어 [렌더러 `drawCount` / `squadCountBadge`](../../../assets/render.js)로 표시한다. 높이는 화면 기준으로 선두 근처의 고정 줄(하단 HUD 위 높이의 공격전 78%·직접 방어 63% 안팎(논리 화면 높이 보정))에 두고, 대열 옆 기존 좌우 위치를 가능한 한 유지한다. 대열과 화면 가장자리 또는 스킬 버튼 때문에 기존 위치가 맞지 않을 때만 수평으로 옮긴다. 넓은 대열에서도 같은 높이를 유지하며 게이트 근처에서는 숫자를 흐리게 보여 준다. 아래에는 별도 표시를 추가하지 않는다. 탄·병력·전투 판정에는 영향을 주지 않으며 상단 보스 체력판과는 별도다.

## 대포 좀비와 지원 동료

대포 좀비의 기존 2m 범위·1.2초 지연은 [전투 능력 정의](../../../assets/catalog/battle-foes.js)가 소유한다. [BR](../../../assets/battle/runtime.js)은 진행 속도로 앞쪽 고정 착탄점을 커밋하고 전진 중 대포는 0.21 피해 보정(독침은 기존 0.3)을 적용한다. C02-P01:13의 목표 병력은 230으로 조정해 다수 대포가 등장하는 길의 진행 가능성을 확보한다. 정지/방어 중의 기존 피해는 유지하며 착탄점은 이후 이동을 추적하지 않는다. [투영](../../../assets/battle/projection.js)의 실제 예약 포탄을 [표시 상태](../../../assets/battle/campaign-view.js)에서 빨간 예고 원과 포탄으로 연결하고 실제 pulse 신호로 착탄을 보여준다. 발사와 착탄은 복원 시 중복 재생하지 않는다.

지원 동료는 [렌더러](../../../assets/render.js)의 `supportEscortSlots`로 대열 뒤에 같은 간격·순서의 단일 줄을 유지한다. 화면 경계 및 고정 스킬 버튼이 공간을 제한하면 줄 전체를 옮긴다. 개별 빈자리를 매 프레임 검색하지 않으며 실제 배치·공격·충돌·지원 효과는 변경하지 않는다.

## 화염병 투척과 실제 불 지대

특수병의 [능력 정의](../../../assets/catalog/battle-allies.js) → [L2 고정 펄스 영역](../../../assets/battle/l2/engine.js) → [BR 표시 투영](../../../assets/battle/projection.js) → [전투 화면 연결](../../../assets/battle/campaign-view.js) → [병·불바닥](../../../assets/render.js). 병은 새 지대가 확정된 순간에만 보이고, 활성 지대가 저장에서 돌아올 때는 바닥만 복원한다. 지대 반경과 마지막 펄스는 L2가 소유하며 렌더러가 피해나 지속시간을 예약하지 않는다. 맵의 기존 불 구역과는 별개다. [재현 단위 시험](../../../tests/ar-bg3/special-flame.mjs) · [전후열 시험](../../../tests/ar-bg3/special-rows.mjs). 특수병은 본대 왼쪽 폭 안의 전열(화염병·로켓병)과 후열(의무병·저격수)에 엇갈려 선다. 후열 영웅은 실제 표시된 본대 마지막 줄을 기준으로 왼쪽 뒤에 붙으며 하단 HUD 위에 머문다. 둘 다 표시 위치이며 공격 원점이나 고정 방어 대열은 바뀌지 않는다.

## 불 좀비의 불바닥

[불 좀비 능력 정의](../../../assets/catalog/battle-foes.js)의 fire-trail·fire-death → [L2 고정 펄스 영역](../../../assets/battle/l2/engine.js) → [BR 표시 투영](../../../assets/battle/projection.js)의 enemyFireZones → [전투 화면 연결](../../../assets/battle/campaign-view.js) → [실제 원의 예고·불꽃](../../../assets/render.js). 이동 중 불은 반경 0.8m·예고 0.1초·첫 펄스부터 마지막까지 1.5초, 사망 불은 반경 1.2m·예고 0.2초·2초다. 사망 불은 탄화 바닥과 밝은 불꽃으로 발자국 불보다 강하게 구분하며, 불규칙한 내부 그림은 실제 판정 원 안쪽에만 그린다. 저사양에서도 위험 원이 남고 저장 재개 시 현재 영역만 복원된다. 아군 화염병의 투척이나 피해를 추가하지 않는다. [회귀 시험](../../../tests/ar-bg3-foes/unit.mjs).

오염 좀비 사망 웅덩이는 동일한 L2 고정 펄스 영역의 반경 1.5m·예고 0.8초·활성 2초를 그대로 쓰며, 바깥쪽 실제 위험 원 안쪽에 어두운 보라 얼룩과 작은 반사 방울을 표시한다. 동작 감소 시 방울은 고정하고 위험 원과 예고는 남긴다.

## 특수병과 철창·보급 상자

[아트 진입점](art.md) · [승인 아트 대장](../../../art-concepts/ART-DELIVERY.json) · [병사 SD 제작 입력](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/README.md)

| 관계 | 따라갈 원본 | 화면에서 구분할 것 |
| --- | --- | --- |
| **보급 상자 → 보급 보상** | [스테이지 생성](../../../assets/core.js) → [보상 데이터와 지급](../../../assets/battle/campaign-session.js) → [필드 아트](../../../assets/pix/bg3-field-art.js)·[상자 그리기](../../../assets/render.js) | 보급 상자의 상자 그림을 철창 또는 특수병 그림과 동일시하지 않는다. 전투 엔진의 공용 `bprop:reward-crate`는 공통 보상 오브젝트이며, 화면에서는 [보상 종류에 따라 상자와 철창을 구분 · `syncCampaignView`](../../../assets/battle/campaign-view.js)한다. |
| **포로 철창 → 특수병 구조** | [철창 배치 · `placeSpecials`](../../../assets/core.js) → [`reward.type: unit` → `addSpecial`](../../../assets/battle/campaign-session.js) | 철창을 부숴 얻는 병과는 `reward.k`가 정한다. 철창 이미지나 머리 아이콘이 보상을 정하지 않는다. |
| **구조 전 특수병 → 철창 위 머리 아이콘** | [승인 정면 SD](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/manifest.json) → [병과별 정본·자르기](../../../assets/pix/bg3-cage-heads.generated.js) → [철창 표시](../../../assets/render.js) | `reward.type: unit`의 `reward.k`로 의무병·저격수·로켓병·화염병을 고른다. 얼굴·모자만 체력 위에 표시한다. 철창 안에는 같은 병과의 [기존 정면 파생 시트](../../../assets/battle-art/env/bg3-captive-specials.png)를 창살 뒤에 그린다. HUD·게이트·보상은 같은 머리 원본을 작은 아이콘으로 쓴다. 보급 상자·전투 시트·보상 로직은 그대로다. |
| **구조 후 의무병 → 전투 시트** | [네이티브 HD3 병사 레지스트리](../../../assets/pix/bg3-native-roster.js) → [특수병 전투 렌더](../../../assets/render.js) | `soldier-medic-8x1.png`의 전투 동작은 철창 안 포즈와 별도다. 구조 전 그림만 고쳐도 전투 이동·회복·보상은 바뀌지 않는다. |

**다음 검수:** L10 의무병 철창에서 창살이 인물 앞에 있고, 구조 뒤 같은 병과가 전투 시트로 표시되는지 본다. 다른 병과도 같은 방식으로 보상과 정면 아트가 일치하는지 확인한다. 보급 상자는 구조용 아트를 쓰지 않는다.


### 같은 병과 ID, 서로 다른 세 화면

[본편 `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4)의 보상 `reward.type=unit`·`reward.k` → [캠페인 세션의 보상 변환 · `projectCampaignStage`](../../../assets/battle/campaign-session.js) → [`bspecial:medic/sniper/rocket/flame`](../../../assets/catalog/battle-allies.js) 순으로 찾는다. 저격수의 보상·스킬 키는 `sniper`, 승인 입력·전투 도트 이름은 `marksman`이다.

| 사용처 | ID를 따라 찾을 실제 입력 | 변경이 전파되는 범위 |
| --- | --- | --- |
| **철창 위 머리와 안쪽 인물** · Canvas | [승인 정면 manifest](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/manifest.json) → [자르기와 출처 해시](../../../assets/pix/bg3-cage-heads.generated.js) → [머리 뱃지·안쪽 인물 분기](../../../assets/render.js). 머리는 40px 셀이 원본이고 화면에서는 위치·크기를 계산한다. 안쪽은 별도 160×64 합성본을 조회한다. | [생성 검사](../../../tools/build-cage-heads.py)는 승인 원본 해시가 달라지면 자르기 재검토 없이 진행하지 않는다. 머리 이미지 로딩 실패 시 체력은 유지하고 머리 표시를 생략한다. 안쪽 그림도 정확 규격이 아니면 생략. **실사용과 ART-DELIVERY 승인 상태는 별개**다. |
| **구조 뒤 특수병** · Canvas | [전투의 정식 병과/공격 키 · `battle`](../../../assets/catalog/battle-allies.js) → [보기의 병과와 레벨 · `syncCampaignView`](../../../assets/battle/campaign-view.js) → [렌더러 병과 별칭](../../../assets/render.js) → [네이티브 시트 목록 · `NATIVE_ACTORS`](../../../assets/pix/bg3-native-roster.js). | 네이티브 후면 전투 도트는 앞면 머리 합성본과 다른 납품 경로다. 전투 도트 변경만으로 철창이나 HUD 얼굴이 다시 생성되지 않는다. |
| **하단 병과·회복 줄 아이콘** · DOM에 붙인 소형 Canvas | [병과 칩](../../../assets/main.js)·[회복 HUD](../../../assets/battle/hud-status.js) → [공용 렌더러](../../../assets/render.js) → [병과 ID별 생성 등록부](../../../assets/pix/bg3-cage-heads.generated.js). | 철창 위와 같은 머리 셀에서 9×9 도트를 한 번 만들고, 일시정지·HUD·게이트·보상에 재사용한다. 로딩/실패 시 동일 병과 구형 도트를 쓴다. [등록표와 해시 갱신](art.md#전장-특수병-도트-소비처--실제-소스-지도). |

의무병의 회복 효과나 특수병 해금은 그림으로 바뀌지 않는다. 승인 정면을 바꾸면 머리와 공용 HUD가 같이 바뀐다. 철창 안 전신과 후면 전투 시트는 같은 병과로 묶이지만 각각의 파생·규격을 검토해야 한다.


## 상태 전환 검수 경로

### 전투 배우의 대기 모션 (2026-12-23 승인)

**살아 있는 전투 배우는 이동하지 않아도 정지 그림처럼 서 있지 않는다.** 캠페인·무한·직접 방어의 아군, 일반 적, 정예 및 보스에 공통 적용한다. 발·접지점·충돌 범위는 고정한 채 제자리걸음, 느린 대기 포즈 반복, 호흡·몸짓으로 움직임을 표현한다. 적의 공격 예고 및 실제 공격 포즈와 행진 박자를 우선하고, 기절·빈틈·공중·돌진·사망 및 일시정지·동작 줄이기의 의도된 정지는 보존한다. 고정 시설과 장애물에 무조건 배우 모션을 넣는다는 뜻은 아니다.

- 구현 원본: [render.js](../../../assets/render.js)의 `squadMarch`, `drawFoe`, `nativeFoeIdleFrame`, `drawBoss`, `bossIdleBreath`. 좌표·이동 여부는 화면 모션의 유일한 조건이 아니다. 시트 등록은 [HD3 네이티브 레지스트리](../../../assets/pix/bg3-native-roster.js), 실제 상태는 [전투 투영](../../../assets/battle/projection.js)에서 확인한다.
- 회귀 원칙: 모션 상태를 고칠 때 실제 게임에서 **좌표가 멈춘 동안 시간에 따라 다른 자세가 그려지는지** 연속 화면으로 확인한다. 한 장의 스크린샷이나 시트에 여러 프레임이 있다는 사실만으로 통과시키지 않는다. 동작을 살리기 위해 전투 이동 속도·AI·피해·판정·저장 규칙을 바꾸지 않는다. 새 대형 브라우저 CI는 추가하지 않고 기존 가벼운 단위 검사와 제품 QA에서 확인한다(사용자 결정).
- 변경 근거: [#675](https://github.com/Ssuuks/Webpages/pull/675), 빙수 칭호는 교대를 기다리는 수문장. [경량 모션 검사](../../../tests/ar-actor-idle/unit.mjs) 참조. PR 머지 여부와 제품 반영 상태는 별도 확인한다.

- **보스 정지·이동·돌진·피격·죽음:** [돌진 큐를 화면 경로로 변환 · `bossPatternStates`](../../../assets/battle/campaign-view.js) → [네이티브 프레임과 접지·사망 눌림](../../../assets/render.js). 현재 여러 자세는 준비된 시트 프레임의 재사용·변형이며, 전용 동작 그림을 모두 납품했다는 뜻이 아니다. [저지 계약 테스트](../../../tests/ar-cd-e04/charge-interrupt.mjs)는 판정 검증이고, 실제 연출은 [#563 통합 검수](https://github.com/Ssuuks/Webpages/pull/563)에서 확인된 범위만 인정한다.
- **구형 도트가 보일 때:** 실제 전투 ID → 레지스트리 키 → 디코딩·atlas 준비 여부 → 행동 분기 순으로 본다. 로딩 실패 또는 레거시 경로를 택하면 대체 그림을 쓸 수 있다. [Test Lab](../../../testlab/README.md) 결과와 본편 재생은 따로 기록한다.
- **이 단계에서 확인한 것:** C01 보스 115판 배치 및 18개 키·파일 연결, 다른 종류의 대표 실제 코드 경로. **미확인:** 적·장애물·특수병의 판별 전수 출현, 모든 행동의 실화면, Galaxy 실기기. 이미지 승인 또는 매니페스트 수정은 하지 않았다.

- **전장 톱날:** HD3는 [닳은 철 톱날 원본](../../../assets/battle-art/env/bg3-saw-beveled.png)으로 16개 회전 각도를 한 번 준비한다. 톱니의 두께와 축의 입체감을 보이되, 회전 중 축은 중심에 고정한다. 이미지가 없으면 기존 뾰족한 톱날을 쓴다. 제자리 회전은 화면 연출이며 좌우 주행, 접촉 피해·판정, 저장은 바뀌지 않는다. 동작 줄이기에서는 첫 프레임만 그린다.

### 기본·질주 좀비의 보행과 공격

- [기본 좀비 보행](../../../assets/pix/native-actors/enemy-grunt-walk-8x1.png)과 [질주 좀비 보행](../../../assets/pix/native-actors/enemy-runner-walk-8x1.png)은 승인된 정면 시안에서 분리한 보행 전용 8프레임(64×64 셀, 발 기준선 62, 10fps)이다. 기본 좀비는 팔 2개의 실루엣을 유지하고, 질주 좀비는 양발의 접지·들림을 번갈아 보여 준다. 배경 알파는 투명/불투명 두 값이다.
- [네이티브 레지스트리](../../../assets/pix/bg3-native-roster.js)는 보행 키를 별도로 등록한다. [렌더러](../../../assets/render.js)는 일반 적의 이동에만 사용하며, 보행 시트가 없으면 원래 시트로 돌아간다. 실제 접촉 공격 연출은 기존 [기본](../../../assets/pix/native-actors/enemy-grunt-8x1.png)·[질주](../../../assets/pix/native-actors/enemy-runner-8x1.png) 시트의 인덱스 2 → 4를 그대로 사용한다. 속도·거리·피해·판정 변경은 없다.
- 파생 PNG SHA-256: 기본 `8939c400bd87f514ddc7f2b3f996723f2279229082eb545d879fde911d35f08e`, 질주 `87054e41929774ecd5be27a4bf0d0ccb38ed2ec39751791d2ffefe3d2e2c89bb`.
