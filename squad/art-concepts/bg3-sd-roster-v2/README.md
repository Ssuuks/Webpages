# BG3 · 전종 SD 원화 검수판 v2

> **후속 도트 제작 표준(2026-12-18 사용자 채택):** [4방향 정지 도트 V3 → 전진 사격 8프레임 V1](../../work/product-design/BG3-SPRITE-PRODUCTION-STANDARD.md). 아래 원화 승인 게이트를 통과한 참조에서 시작한다. 원화 자체의 승인과 도트 납품/제품 적용은 구분한다.

숫자부대 돌격의 전투용 SD **원화 제작 후보**다. 기존 원화를 비율 변경 없이 작게 줄인 파일이 아니다. 원 캐릭터·장비·게임 ID를 참고해, SD 비율과 전투 시점에 맞춰 다시 그렸다. [#503 승인 기준·원화](https://github.com/Ssuuks/Webpages/pull/503)와 기존 Master/Clean은 교체하지 않는다.

## 영웅 11인 제작 참조 경로

2026-12-18 · BG3 도트 제작 담당은 이 표로 해당 영웅 ID의 실제 입력을 찾는다. 새 제품 에셋맵이나 승인 원장이 아니다. 기존 개별 제작 manifest의 Master/Clean 채택과 [ART-DELIVERY](../ART-DELIVERY.json) 제품 승인/납품/binding을 변경하지 않는다.

- **승인 Clean**: 개별 manifest의 `ADOPTED` + `defaultGenerationReference: true` 파일. 11인 모두 기존 일반 디자인의 제작 입력이며, SD 승인과 별개다.
- **채택 SD / 지정 입력**: 사용자가 승인하거나 지정한 해당 이미지·영역만 참조한다. #503의 채택 3/4는 비율·스타일 참조이지 정정면/전투 자세 승인이 아니다. #503이 아직 미머지이므로 해당 이미지들은 검증된 고정 commit 링크로 연결한다. 나비는 최신 지정 두 장이 우선한다.
- **후보**: v5 정면과 무기 개별 시안의 실제 위치를 고정하되, 최신 파일이라는 이유로 승인으로 승격하지 않는다. 정면 자세 승인 전 4방향/8프레임 양산 및 제품 적용은 HOLD. 기존 합격 에셋은 재제작하지 않는다.
- **미등록**: 파일/승인 증거가 아직 확정되지 않은 상태. 일반 Clean을 SD 승인본으로 부르거나 후보를 자동 채택하지 않는다. 장비 파일 없음/해당 없음은 구분한다.

| 영웅 / 게임 ID | 승인 Clean (일반 디자인) | 채택 SD / 지정 입력 | 정면 SD 후보 (검수용) | 전용 무기·장비 원화 |
|---|---|---|---|---|
| 뭉치 / `mungchi` | [Clean](../br-character/mungchi/mungchi-hero-v07-transparent.png) · [manifest](../br-character/mungchi/manifest.json) | 별도 승인 SD 경로 미등록 | [그룹 1](revision-v5/hero-front-1-v5.png) 1번째 | [권총](weapons/01-mungchi.png) · 후보/외형 참조; 확성기는 Clean 소품 |
| 모루 / `fox` | [Clean](../br-character/moru-sol/moru-fullbody-sol-v07-transparent.png) · [manifest](../br-character/moru-sol/manifest.json) | 별도 승인 SD 경로 미등록 | [그룹 2](revision-v5/hero-front-2-v5.png) 1번째 | [붉은 글러브](weapons/05-moru.png) · 후보/외형 참조 |
| 보리 / `bori` | [Clean](../br-character/bori/bori-rework-fullbody-v06-transparent.png) · [manifest](../br-character/bori/manifest.json) | 기존 짧은 다리 채택 시트 기록 있음([기존 기록](heroes/index.md)); 정확한 파일 경로 미확인 | [그룹 1](revision-v5/hero-front-1-v5.png) 2번째 | [소형 기관단총](weapons/02-bori.png) · 후보/외형 참조 |
| 나비 / `nabi` | [Clean](../br-character/nabi/nabi-fullbody-v23-transparent.png) · [manifest](../br-character/nabi/manifest.json) | **지정 입력** [주 참조](revision-v5/nabi-reference-proportions-correction.jpg) 최하단 오른쪽 + [보조 참조](revision-v5/nabi-reference-turnaround.jpg) 두 번째 줄 왼쪽; 이 두 장만 SD 인물 입력 | 그룹 1 및 v5b 나비는 이력/사용 제외; [이전 승인 3/4 상단](https://github.com/Ssuuks/Webpages/blob/a748d7322ff949b26eed9091787697e21864283e/squad/art-concepts/bg3-sd/nabi-v2.png)은 이력 | [저격총](weapons/03-nabi.png) · 후보/외형 참조 |
| 방울 / `penguin` | [Clean](../br-character/penguin/penguin-fullbody-v07-transparent.png) · [manifest](../br-character/penguin/manifest.json) | [채택 3/4 하단 방울](https://github.com/Ssuuks/Webpages/blob/a748d7322ff949b26eed9091787697e21864283e/squad/art-concepts/bg3-sd/penguin-v2.png) (#503, 미머지) | [그룹 2](revision-v5/hero-front-2-v5.png) 2번째 | 별도 무기 파일 없음 · Clean의 무전기/포격 호출 |
| 쪽지 / `cat` | [Clean](../br-character/cat/cat-fullbody-v14-transparent.png) · [manifest](../br-character/cat/manifest.json) | 별도 승인 SD 경로 미등록 | [그룹 2](revision-v5/hero-front-2-v5.png) 3번째 | [나무 석궁](weapons/06-jjokji.png) · 후보/외형 참조 |
| 이슬 / `sprite` | [Clean](../br-character/sprite/sprite-fullbody-v08-transparent.png) · [manifest](../br-character/sprite/manifest.json) | 별도 승인 SD 경로 미등록 | [그룹 2](revision-v5/hero-front-2-v5.png) 4번째 | 해당 없음 · 뿌리 기술, 총기 추가 금지 |
| 영차 / `newt` | [Clean](../br-character/newt/newt-fullbody-v08-transparent.png) · [manifest](../br-character/newt/manifest.json) | 몽키스패너 외형/공격 장비 사용자 확정; SD 전신 별도 승인 미확인 | [단독 몽키스패너 보정안](revision-v5/hero-yeongcha-front-v5.png); 그룹 3의 빠루 안 사용 금지 | [몽키스패너](weapons/07-yeongcha.png) · 확정 외형 참조 |
| 짤랑 / `puppy` | [Clean](../br-character/puppy/puppy-fullbody-v04-transparent.png) · [manifest](../br-character/puppy/manifest.json) | [채택 3/4 상단 짤랑](https://github.com/Ssuuks/Webpages/blob/a748d7322ff949b26eed9091787697e21864283e/squad/art-concepts/bg3-sd/puppy-click-v2.png) (#503, 미머지) | [그룹 3](revision-v5/hero-front-3-v5.png) 2번째 | 해당 없음 · 침식 트랩, 총기 추가 금지 |
| 으뜸 / `eutteum` | [Clean](../br-character/eutteum/eutteum-fullbody-v07-transparent.png) · [manifest](../br-character/eutteum/manifest.json) | 별도 승인 SD 경로 미등록 | [단독 v5b 양손 보정안](revision-v5/hero-eutteum-front-v5b.png); 그룹 1 및 v5a는 이력 | [충격탄 장비](weapons/04-eutteum.png) · 후보/외형 참조 |
| 딸깍 / `click` | [Clean](../br-character/click/click-fullbody-v15-transparent.png) · [manifest](../br-character/click/manifest.json) | [채택 3/4 하단 딸깍](https://github.com/Ssuuks/Webpages/blob/a748d7322ff949b26eed9091787697e21864283e/squad/art-concepts/bg3-sd/puppy-click-v2.png) (#503, 미머지) | [그룹 3](revision-v5/hero-front-3-v5.png) 3번째 | 해당 없음 · 음공, 총기/확성기 추가 금지 |

### 신규 SD 원화 3종의 등록 방법

- 기본형(캐릭터 SD), 전용 무기/공구 단독, 전용 무기를 든 전투형(SD)은 별도 결과물로 유지한다. 전투형은 4방향 도트와 구분한다. 별도 물리 무기가 없는 영웅은 무기 파일을 억지로 생성하지 않으며 전투형은 실제 기술 표현을 따른다.
- 신규 개별 원본은 이 폴더의 `heroes/<게임 ID>/basic-vNN.png`, `heroes/<게임 ID>/weapon-vNN.png`, `heroes/<게임 ID>/combat-vNN.png`에 버전별로 보존하는 경로를 사용한다. 이는 향후 등록 규칙이며 현재 존재/승인한 파일이 아니다. 기존 `revision-v5/` 그룹과 `weapons/` 원본은 이동·복제하지 않는다.
- 등록 시 이 표에서 기본형/무기/전투형의 실제 파일 링크, 승인 여부 및 근거를 갱신하고 승인/후보 링크를 분리한다. 미등록은 그대로 표시한다. 승인된 파일을 새로운 후보로 덮어쓰지 않는다. 4방향 V3 및 전진 사격 8프레임 V1은 [제작 표준](../../work/product-design/BG3-SPRITE-PRODUCTION-STANDARD.md)을 따른다.

## 원화 → 도트 전환 게이트

1. 일반 원화에서 얼굴·헤어·복식·장비·식별 실루엣을 참조한다. **N:1 축소본은 SD 원화 납품으로 보지 않는다.**
2. 사람형 기본 자세는 장식 없는 키 H를 100으로 놓고, 정수리 0 → 턱 33 → 골반 60 → 밑창 100을 맞춘다. 머리의 좌우 한계는 같은 시점의 기준 폭 W_ref/H_ref로 고정한다. 모자·헤드셋 등은 별도 여유칸이다. 같은 기준선을 정면·후면 모두에 대고, 원화 가로세로를 늘리거나 눌러 숫자만 맞추지 않는다.
3. 인간형이 아닌 적·차량·시설·오브젝트는 머리 대신 기준 카메라, 접지선, 역할별 비례·실루엣을 맞춘다. 크기 위계와 기존 디자인은 유지한다.
4. 장식이나 옷에 가린 정수리·골반은 합격으로 추정하지 않는다. 기본 포즈가 정량 기준을 통과하고 같은 크기로 봤을 때 얼굴·발·장비 구분이 되는 **승인 SD 원화만** 다음 HD3 도트 제작의 참조로 사용한다. 이 PR은 도트화, 애니메이션, 제품 적용 및 기술 검수 승인이 아니다.

[공통 비율 검수 격자 보기](allies/BG3-SD-공통비율-검수격자.png)

## 바로 보기

| 범위 | 검수판 | 원본·ID |
|---|---|---|
| 아군 병과·차량 | [앞·뒤 검수판](allies/BG3-SD-아군-검수판.jpg) | [범위와 ID](allies/INDEX.md) |
| 영웅 | [비교 1](heroes/heroes-v2-review-1.jpg) · [비교 2](heroes/heroes-v2-review-2.jpg) | [나머지 7인 후보](heroes/index.md), [채택 4인 #503](https://github.com/Ssuuks/Webpages/pull/503) · [11인별 참조 경로](#영웅-11인-제작-참조-경로) |
| 일반·특수 적 18종 | [5분류 전후 비교](enemies/BG3-05-enemies-before-after-v2.jpg) | [원본과 ID](enemies/README.md) |
| C1 보스 18형태 | [P01–P03](bosses/review-1.jpg) · [P04–P06](bosses/review-2.jpg) | [원본과 ID](bosses/README.md) · [ID 매핑](bosses/manifest.json) |
| 시설·오브젝트·게이트·지역 | [시설/장애물](field/BG3-07-review-1.jpg) · [게이트/판정 표현](field/BG3-07-review-2.jpg) · [지역 소품](field/BG3-07-review-3.jpg) · [지형](field/BG3-07-review-4.jpg) | [11개 원본 시트](field/README.md) · [ID 매핑](field/sheet-index.json) |

## 남은 시각 확인

- 기본 적은 머리 외곽 높이가 전체의 약 25%→32%로 가까워졌지만 투척형·얼음·오염·분열은 여전히 상대적으로 길다. 폭발형은 앞뒤 소품 위치를 다시 맞춰야 한다. 모두 수치 통과나 출시 승인으로 치지 않는다.
- 모루·쪽지·영차는 1차보다 다리를 줄였다. 장식 없는 구조선으로 재는 정량 검수는 남았다. 사람형 보스도 옷과 장비 아래 기준점이 확인되지 않으면 미검증이다.
- 비인간형·시설·지역은 시안에서 형태와 각도만 판정했다. 실제 모바일 전투에서 크기·배치·접근감은 아직 확인하지 않았다.
- 원화: ImageGen 시안. 기존 제품 코드, 렌더러, 콘텐츠, ART-DELIVERY 및 기존 승인 원화 불변.


## 후속: 정정면 무장·적군 비율 검수 (2026-12-18)

- 영웅 11인: [정정면 검수 1](hero-front/first-five/hero-armed-front-review-half1.jpg) · [정정면 검수 2](hero-front/BG3-영웅-무장-정정면-2.jpg) · [채택 무장 정리](hero-front/README.md). [#505 CD-HR2](https://github.com/Ssuuks/Webpages/pull/505) 기준. 무전·권투·뿌리·트랩·음공에 총을 덧붙이지 않고, 총기·석궁은 캐릭터의 전방 축을 향한 정면 작화로 검수한다.
- 일반·특수 적 18종: [정정면 검수판](enemy-front/BG3-05-enemies-front-review-v3.jpg) · [ID와 보완 상태](enemy-front/README.md). 기존 #507 초벌 3/4 시트와 구분하여 별도 보존한다. 균사 추가 보정은 v3b이며, 기본·얼음·분열과 전후 장비 연속성은 추가 검수 대상이다.
- 장식 없는 정수리와 골반은 가려진 경우 정량 미검증이다. 정정면 후보 승인 전 정후면·좌/우 방향과 실제 도트 프레임에는 적용하지 않는다. 이 이미지 등록은 무장 설계/제품 머지, 히트박스, 발사 원점, 게임 변경을 포함하지 않는다.

## 보정 v4 · 정면 SD와 42px 가독성

[보정 검수 인덱스](revision-v4/REVIEW.md) · [영웅 11인](revision-v4/BG3-hero-v4-review.png) · [기본·굴착·분열 전후](revision-v4/BG3-enemy-v4-review.png).

- 정면 원화는 무장 곁면을 펼쳐 보여주는 자세가 기준이다. 앞 절의 ‘전방 축’은 **후속 전투용 정후면 사격**에만 적용한다. 원화에 스킬 발동 효과는 넣지 않는다.
- 적은 원형을 다시 참고해 18종을 보정했다. 이 시안은 아트 검수용이며 도트·본편 반영·정량 승인과 별개다.

## v5 · 영웅 SD 정면 마무리 검수

[영웅 11인 원화](revision-v5/hero-front-v5-review.png) · [42px 전후](revision-v5/hero-42px-v4-v5.png) · [원본과 기준](revision-v5/README.md). 적은 v4 개선판을 유지한다. 도트화·본편 반영은 하지 않았다.

## BG3 영웅 SD 무기·공구 원화

[7종 장비 제작 참조](weapons/README.md). 영웅 외형 원화와 분리한 도트 제작용 장비 참조. 개별 PNG와 비교판을 제공한다.

## BG3 영웅별 SD 캐릭터 원화

[영웅 11인 원화 입력·승인 상태](revision-v5/README.md#영웅별-도트-제작-입력과-승인-상태)에서 개인별 참조와 시트 안 위치를 먼저 확인한다. 장비 외형, 정면 SD 후보, 기존 Master/Clean, 제품 스프라이트와 바인딩은 별개다.
