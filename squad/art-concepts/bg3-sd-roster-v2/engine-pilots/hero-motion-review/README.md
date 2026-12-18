# BG3-04 영웅 11인 도트 제작 원본

**정면 기본형 · 정면 공격/능력 자세 · 정후면 전진 8프레임**의 최신 검수 묶음이다. [통합 비교판](hero-motion-review.png) · [전후면 재생판 10fps](hero-motion-review.gif) · [생성 바이트·프레임 순서 manifest](manifest.json).

## 승인과 제품 경계

- **쪽지 정면 도트 외형 정본:** 2026-12-18 18:17 KST 사용자 결정으로 [석궁을 든 전투 정면](cat/front-action.png)의 머리·얼굴로 교체. [무기 없는 기본 정면](cat/front-neutral.png)은 해당 정본에서 파생했다. [전후 비교](cat-front-review.png). 이전 큰 머리 정면 및 2×2 회전 시트는 이력/포즈 참고이며 쪽지 정면 머리의 재제작 입력으로 쓰지 않는다.
- **으뜸:** 포니테일과 별개로 머리통을 키운 [정면 비례 보정](eutteum/front-neutral.png)을 기본 도트 참조로 보존. 조준·반동 모션 승인이나 엔진 적용으로 확대하지 않는다.
- 나머지 기본 정면은 현재 검수 기준이며 공격 시트는 **제작 후보**다. 기존 투명 원화/Clean 및 장비 SD의 색·눈매·의상·공개 조건 유지. 상·하·좌·우 연구 시트는 방향 탐색 이력으로만 보존하며 이 파일이 최신 정면·모션보다 우선하지 않는다. 해당 자세 사이에 얼굴·턱·머리 폭을 같은 키에서 대조한 뒤 전후좌우로 확장한다.
- 이 묶음은 원본 PNG 보관 및 디자인 정본화 PR이다. 제품 슬롯·READY·사용자 저장·판정·무기·해금은 바뀌지 않는다. 4×2 원본은 64×64 엔진 납품이 아니다. #521의 구 54×66 후보 및 #520 나비 연결은 이 PR에서 바꾸지 않는다. 8×1은 manifest 의 재생 순서대로 원본에서 셀을 분리해 제작한다(원본 4×2에 손대지 않음).

## 영웅별 원본

| 영웅 | 기본 정면 | 공격 정면 | 전진 후면 8F | 동작·장비 기준 |
| --- | --- | --- | --- | --- |
| [뭉치](#영웅-mungchi) | [정면](mungchi/front-neutral.png) | [공격](mungchi/front-action.png) | [4×2](mungchi/rear-advance-4x2.png) | 남색·금색 권총 / 왼손 빨간 확성기 |
| [모루](#영웅-fox) | [정면](fox/front-neutral.png) | [공격](fox/front-action.png) | [4×2](fox/rear-advance-4x2.png) | 붉은 글러브 가드와 양팔 전방 타격. 총기·투사체 없음. |
| [보리](#영웅-bori) | [정면](bori/front-neutral.png) | [공격](bori/front-action.png) | [4×2](bori/rear-advance-4x2.png) | 산호색·상아색 기관단총을 양손으로 잡고 정후면에서 화면 위를 향함. |
| [나비](#영웅-nabi) | [정면](nabi/front-neutral.png) | [공격](nabi/front-action.png) | [4×2](nabi/rear-advance-4x2.png) | 나무 몸체 저격총. 회녹색 머리, 후면 기준 나비핀과 낮은 조준 실루엣 유지. |
| [방울](#영웅-penguin) | [정면](penguin/front-neutral.png) | [공격](penguin/front-action.png) | [4×2](penguin/rear-advance-4x2.png) | 걸으면서 송수화기에 대고 말함. 직접 사격하지 않음. |
| [쪽지](#영웅-cat) | [정면](cat/front-neutral.png) | [공격](cat/front-action.png) | [4×2](cat/rear-advance-4x2.png) | 활대가 양어깨 바깥으로 보이게 올린다. 발사 이펙트나 화살은 원본에 굽지 않는다. |
| [이슬](#영웅-sprite) | [정면](sprite/front-neutral.png) | [공격](sprite/front-action.png) | [4×2](sprite/rear-advance-4x2.png) | 땅을 향해 손을 뻗는 능력 동작. 공용 무기 없음. |
| [영차](#영웅-newt) | [정면](newt/front-neutral.png) | [공격](newt/front-action.png) | [4×2](newt/rear-advance-4x2.png) | 세 번째 컷 들기 → 네·다섯 번째 컷 전방 휘두르기 → 회수. 빠루·발사체 없음. |
| [짤랑](#영웅-puppy) | [정면](puppy/front-neutral.png) | [공격](puppy/front-action.png) | [4×2](puppy/rear-advance-4x2.png) | 손으로 트랩 지점을 끌어당기는 능력 동작. 공용 무기 없음. |
| [으뜸](#영웅-eutteum) | [정면](eutteum/front-neutral.png) | [공격](eutteum/front-action.png) | [4×2](eutteum/rear-advance-4x2.png) | 세 번째 컷에 자주·금색 장비와 팔이 짧게 뒤로 밀렸다가 돌아옴. |
| [딸깍](#영웅-click) | [정면](click/front-neutral.png) | [공격](click/front-action.png) | [4×2](click/rear-advance-4x2.png) | 한 손은 헤드폰, 다른 손은 화면 전방으로 음공 동작. 공용 무기 없음. |

## 재생과 인계

- 정후면, 화면 위 방향으로 이동. 걸음이 멈추거나 카메라가 옆으로 틀어지는 방향 보정은 하지 않는다. 8프레임 10fps는 비교 속도이며 게임 공격 시간과 동일하다는 의미는 아니다.
- 보리·쪽지·영차·으뜸은 사용자가 요청한 마지막 보정본을 수록. #517과 [CD-HR2 전투 규칙](../../../../work/combat-design/CD-HR2-HERO-REWORK.md)이 각각 제작·게임 판정 권위를 갖는다. 방울은 무전, 이슬·짤랑·딸깍은 능력 동작이며 공용 무기 시안은 미포함.
- 11인 88컷의 실루엣 분리·중복·가장자리와 8프레임 GIF 디코딩을 확인했다. 각 영웅의 일부 보행·후면 장비는 원본 검토 후보이며 승인 전 HD3 정규화와 실제 모바일 Test Lab 검수 필요. 합성 이펙트·발사 앵커·실제 게임 반응은 현재 미검증.
- [SD 입력·승인 원화](../../revision-v5/README.md) · [전투 도트 제작 표준](../../../../work/product-design/BG3-SPRITE-PRODUCTION-STANDARD.md) · [제품 승인·연결 정본](../../../ART-DELIVERY.json).

### 영웅 mungchi
뭉치 · [mungchi 캐릭터 설정](../../../../work/base-remaster/cast/mungchi.md) · [승인 SD/투명 원화](../../revision-v5/README.md#mungchi) · [장비 원화](../../heroes/mungchi/gear-v05.png)

### 영웅 fox
모루 · [fox 캐릭터 설정](../../../../work/base-remaster/cast/fox.md) · [승인 SD/투명 원화](../../revision-v5/README.md#fox) · [장비 원화](../../weapons/05-moru.png)

### 영웅 bori
보리 · [bori 캐릭터 설정](../../../../work/base-remaster/cast/bori.md) · [승인 SD/투명 원화](../../revision-v5/README.md#bori) · [장비 원화](../../weapons/02-bori.png)

### 영웅 nabi
나비 · [nabi 캐릭터 설정](../../../../work/base-remaster/cast/nabi.md) · [승인 SD/투명 원화](../../revision-v5/README.md#nabi) · [장비 원화](../../weapons/03-nabi.png)

### 영웅 penguin
방울 · [penguin 캐릭터 설정](../../../../work/base-remaster/cast/penguin.md) · [승인 SD/투명 원화](../../revision-v5/README.md#penguin) · [장비 원화](../../heroes/penguin/gear-radio-v05.png)

### 영웅 cat
쪽지 · [cat 캐릭터 설정](../../../../work/base-remaster/cast/cat.md) · [승인 SD/투명 원화](../../revision-v5/README.md#cat) · [장비 원화](../../heroes/cat/gear-crossbow-v05.png)

### 영웅 sprite
이슬 · [sprite 캐릭터 설정](../../../../work/base-remaster/cast/sprite.md) · [승인 SD/투명 원화](../../revision-v5/README.md#sprite) · 공용 무기 없음

### 영웅 newt
영차 · [newt 캐릭터 설정](../../../../work/base-remaster/cast/newt.md) · [승인 SD/투명 원화](../../revision-v5/README.md#newt) · [장비 원화](../../weapons/07-yeongcha.png)

### 영웅 puppy
짤랑 · [puppy 캐릭터 설정](../../../../work/base-remaster/cast/puppy.md) · [승인 SD/투명 원화](../../revision-v5/README.md#puppy) · 공용 무기 없음

### 영웅 eutteum
으뜸 · [eutteum 캐릭터 설정](../../../../work/base-remaster/cast/eutteum.md) · [승인 SD/투명 원화](../../revision-v5/README.md#eutteum) · [장비 원화](../../weapons/04-eutteum.png)

### 영웅 click
딸깍 · [click 캐릭터 설정](../../../../work/base-remaster/cast/click.md) · [승인 SD/투명 원화](../../revision-v5/README.md#click) · 공용 무기 없음
