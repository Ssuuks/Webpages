# BG3-04 영웅 11인 SD 정본과 도트화 인수

**11명 전원의 기본 정면 · 공격 정면 · 최신 후면 8프레임을 SD 정본으로 확정했다(2026-12-18).** 이 셋만 도트화의 시각 입력이다. [통합 비교판](hero-motion-review.png) · [전후면 재생판 10fps](hero-motion-review.gif) · [생성 바이트·프레임 순서 manifest](manifest.json).

## 개발 에이전트 작업 시작 순서

1. 이 저장소에서 이 문서와 [manifest.json](manifest.json)을 먼저 연다. 영웅 ID마다 `assets.frontNeutral`, `assets.frontAction`, `assets.rearAdvance`의 정확한 `path`를 열고 파일의 SHA-256이 manifest와 일치하는지 확인한다. 11명 × 3 = 33개 승인 입력만 사용한다. 셋 중 없는 파일이 있거나 해시가 다르면 **해당 영웅 HOLD**. 다른 경로를 검색해 대체하지 않는다.
2. 정면 기본형에서 비례·색·의상을 잡되 공격형과 동일 인물인지 대조한다. **쪽지는 [전투 정면](cat/front-action.png)의 머리·얼굴이 기준**이고 [비무장 정면](cat/front-neutral.png)은 파생이다. 으뜸은 [기본 정면](eutteum/front-neutral.png)의 보정된 머리통을 유지한다. 영웅 전체의 머리 비례나 색을 일괄 수정하지 않는다. 
3. 후면은 `rearFrames.rectsPxHalfOpen`(4×2 생성 원본 행 우선 좌표)과 `playbackOrder`(1부터 시작하는 실제 재생 순서)를 읽는다. 프레임을 인덱스 순으로 무조건 나열하지 말고 지정 순서로 8개를 추출한다. 원본 PNG의 크기·알파·바이트는 바꾸지 않는다.
4. [현행 BG3 도트 표준](../../../../work/product-design/BG3-SPRITE-PRODUCTION-STANDARD.md)에 따라 별도 파생본을 만든다. 작성용 64×64 투명, 발 앵커 (32,62). 1px 투명 패딩을 더한 엔진용 66×66, 앵커 (33,63), 3×/nearest. 기존 전투 화면 크기·판정은 바꾸지 않는다. 원본 단순 자동 축소를 완료로 처리하지 말고, 실루엣·장비·표정이 읽히도록 도트를 별도로 정리한다.
5. 실시간 재생(10fps 비교와 저속), 양발 교대, 08→01 연결, 프레임 경계·앵커·투명도, 1×/확대/모바일 Test Lab 표시를 검수한다. 투사체, 효과점, 장비·능력 발동은 엔진 이벤트와 별도 검증하며 원본에 굽지 않는다. 옆모습·다른 각도가 필요하면 이 SD 정본에서 새로 만들고 기존 방향 연구를 끼워 넣지 않는다.

## 다른 이미지를 입력으로 사용하지 않기

- 이 BG3 영웅 **도트화**의 입력은 위 33개 파일뿐이다. 기존 [v5 원화 모음](../../revision-v5/README.md), 투명 Master/Clean, 웹·Library 비교판·GIF, `direction-study-2x2.png`, #521/#526/#528 실험 도트, #520 별도 나비 후보, 과거 엔진 스프라이트는 대체 제작 입력이 아니다. 다른 용도(서사, VN, 기존 제품 바인딩)의 원래 정본은 삭제하거나 덮지 않는다.
- 정본 파일들이 없는 작업 브랜치에서는 **#531의 승인 소스 커밋을 먼저 가져오거나 선행 머지를 기다린다.** 이 상태에서 새 버전을 추정하거나 예전 자산으로 이어가지 않는다.
- **SD 디자인/도트화 입력 승인 ≠ 제품 READY.** 여기에 채택된 것은 원본 세트이며 제품 스프라이트, 저장·전투 수치·해금·런타임 연결은 이 문서로 승인하지 않는다.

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
- 11인 88컷의 실루엣 분리·중복·가장자리와 8프레임 GIF 디코딩을 확인했다. 현 단계는 도트화 입력 승인이다. 제품 납품 전 HD3 정규화와 실제 모바일 Test Lab 검수가 필요하다. 합성 이펙트·발사 앵커·실제 게임 반응은 현재 미검증.
- [SD 이전 시안·원래 용도 이력](../../revision-v5/README.md) · [전투 도트 제작 표준](../../../../work/product-design/BG3-SPRITE-PRODUCTION-STANDARD.md) · [제품 승인·연결 정본](../../../ART-DELIVERY.json).

### 영웅 mungchi
뭉치 · [mungchi 캐릭터 설정](../../../../work/base-remaster/cast/mungchi.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#mungchi) · [장비 원화](../../heroes/mungchi/gear-v05.png)

### 영웅 fox
모루 · [fox 캐릭터 설정](../../../../work/base-remaster/cast/fox.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#fox) · [장비 원화](../../weapons/05-moru.png)

### 영웅 bori
보리 · [bori 캐릭터 설정](../../../../work/base-remaster/cast/bori.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#bori) · [장비 원화](../../weapons/02-bori.png)

### 영웅 nabi
나비 · [nabi 캐릭터 설정](../../../../work/base-remaster/cast/nabi.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#nabi) · [장비 원화](../../weapons/03-nabi.png)

### 영웅 penguin
방울 · [penguin 캐릭터 설정](../../../../work/base-remaster/cast/penguin.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#penguin) · [장비 원화](../../heroes/penguin/gear-radio-v05.png)

### 영웅 cat
쪽지 · [cat 캐릭터 설정](../../../../work/base-remaster/cast/cat.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#cat) · [장비 원화](../../heroes/cat/gear-crossbow-v05.png)

### 영웅 sprite
이슬 · [sprite 캐릭터 설정](../../../../work/base-remaster/cast/sprite.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#sprite) · 공용 무기 없음

### 영웅 newt
영차 · [newt 캐릭터 설정](../../../../work/base-remaster/cast/newt.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#newt) · [장비 원화](../../weapons/07-yeongcha.png)

### 영웅 puppy
짤랑 · [puppy 캐릭터 설정](../../../../work/base-remaster/cast/puppy.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#puppy) · 공용 무기 없음

### 영웅 eutteum
으뜸 · [eutteum 캐릭터 설정](../../../../work/base-remaster/cast/eutteum.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#eutteum) · [장비 원화](../../weapons/04-eutteum.png)

### 영웅 click
딸깍 · [click 캐릭터 설정](../../../../work/base-remaster/cast/click.md) · [구 SD/투명 원화 이력](../../revision-v5/README.md#click) · 공용 무기 없음
