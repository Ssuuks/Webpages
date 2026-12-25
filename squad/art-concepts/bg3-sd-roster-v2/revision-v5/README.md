# BG3 영웅 SD 정면 원화 v5

> **BG3 영웅 도트화 입력 잠금 (2026-12-18 사용자 확정):** [영웅 11인 최종 SD 정본과 도트화 인수](../engine-pilots/hero-motion-review/README.md)의 manifest에 승인된 기본 정면·공격 정면·후면 8프레임만 제작 입력으로 사용한다. 명시 경로 및 SHA-256이 맞지 않으면 해당 작업을 HOLD하고, 기존 v5·투명 원화·지난 PR/Library 비교·2×2 방향 연구·구 도트로 대체하지 않는다. 기존 Clean 기본 입력 규칙에 대한 **BG3-04 도트화 한정 예외**이며 제품·VN·서사 정본은 유지한다.


## 영웅별 원화 입력과 승인 범위

- **색과 정체성은 각 영웅의 승인 투명 원화가 정본**이다. 눈매·눈동자색·머리색·헤어 형태·피부·복장 색과 장식을 고정한다. 기존 SD 검수판은 비율과 가독성 참고이며 색 정본을 대체하지 않는다.
- 정정면 SD의 공통 기준은 [머리·몸통·다리 33/27/40 및 장식 별도](../../bg3-sd/README.md). 장식이나 의상에 가려진 해부학적 경계는 수치 검증 완료로 보지 않는다.
- [11인 원본↔SD 비교 시트(얼굴 폭 보정 전)](hero-canon-review-v5.jpg)는 눈·머리·의상의 색이 흔들리지 않는지 확인하기 위한 검수용이다. 개별 파일을 제작 입력으로 쓰며, 그룹 v4/v5/v5b는 이력에 둔다.
- 전투형은 기본형과 같은 캐릭터 외형에 물리 장비만 더한다. '없음'은 누락이 아니다. 이슬·짤랑·딸깍의 능력 장면이나 추가 무기를 만들지 않는다. 방울의 무전기는 원화 소품이다.
- 새 개별 컷은 사용자 지시에 따른 제작 후보이며 제품·도트 승인과 별개다. 기존 Master/Clean, 사용자 승인한 3/4 비교 자료, 캐릭터 설정, 제품 바인딩·READY, 전투 판정은 보존한다.

### mungchi
[뭉치 설정](../../../work/base-remaster/cast/mungchi.md) · [승인 투명 원화](../../br-character/mungchi/mungchi-hero-v07-transparent.png) · 기존 채팅 검수본 보존 · 재생성 없음

- [기본형](../heroes/mungchi/basic-v05.png) · [전용 장비 단독](../heroes/mungchi/gear-v05.png) · [장비를 든 전투형](../heroes/mungchi/combat-v05.png)

### fox
[모루 설정](../../../work/base-remaster/cast/fox.md) · [승인 투명 원화](../../br-character/moru-sol/moru-fullbody-sol-v07-transparent.png) · 타이즈·허리 글러브 전투형 채택안 유지 · 기본형 별도 후보

- [기본형](../heroes/fox/basic-v06.png) · [전용 장비 단독](../weapons/05-moru.png) · [장비를 든 전투형](../heroes/fox/combat-v06.png)

### bori
[보리 설정](../../../work/base-remaster/cast/bori.md) · [승인 투명 원화](../../br-character/bori/bori-rework-fullbody-v06-transparent.png) · 기존 #503 개별 검수본 유지

- [기본형](../heroes/bori/basic-v01.png) · [전용 장비 단독](../weapons/02-bori.png) · [장비를 든 전투형](../heroes/bori/combat-v02.png)

### nabi
[나비 설정](../../../work/base-remaster/cast/nabi.md) · [승인 투명 원화](../../br-character/nabi/nabi-fullbody-v23-transparent.png) · 개별 v5 · V23 투명 원화색 보정 · 옛 검수판은 비율 이력

- [기본형](../heroes/nabi/basic-v05-headfit.png) · [전용 장비 단독](../weapons/03-nabi.png) · [장비를 든 전투형](../heroes/nabi/combat-v05-headfit.png)

### penguin
[방울 설정](../../../work/base-remaster/cast/penguin.md) · [승인 투명 원화](../../br-character/penguin/penguin-fullbody-v07-transparent.png) · 신규 검수 후보 · 무전기/송수화기만, 신규 총기 없음

- [기본형](../heroes/penguin/basic-v05.png) · [전용 장비 단독](../heroes/penguin/gear-radio-v05.png) · [장비를 든 전투형](../heroes/penguin/combat-v05.png)
- [전투형 v06 비율 보정 후보](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/penguin/combat-v06-proportion.png) · [기본형/기존/보정 비교](../heroes/penguin/combat-v06-proportion-review.jpg). 기본형의 머리통·재킷 밑단·발목과 부츠 비율을 참고하고, 무전기와 송수화기 동작을 유지했다. 개별 검수 후보이며 기존 v05, 승인 투명 원화, 도트 입력의 기본 참조와 본편 바인딩은 변경하지 않는다.

### cat
[쪽지 설정](../../../work/base-remaster/cast/cat.md) · [승인 투명 원화](../../br-character/cat/cat-fullbody-v14-transparent.png) · 신규 검수 후보 · 나무 석궁 외형

- [기본형](../heroes/cat/basic-v05-facefit.png) · [전용 장비 단독](../heroes/cat/gear-crossbow-v05.png) · [장비를 든 전투형](../heroes/cat/combat-v05-facefit.png)

### sprite
[이슬 설정](../../../work/base-remaster/cast/sprite.md) · [승인 투명 원화](../../br-character/sprite/sprite-fullbody-v08-transparent.png) · 신규 검수 후보 · 원화 소품 유지, 뿌리·침식은 능력 연출

- [기본형](../heroes/sprite/basic-v05-facefit.png) · 없음 · 없음

### newt
[영차 설정](../../../work/base-remaster/cast/newt.md) · [승인 투명 원화](../../br-character/newt/newt-fullbody-v08-transparent.png) · 신규 검수 후보 · 원화의 몽키스패너, 빠루 시안 제외

- [기본형](../heroes/newt/basic-v05.png) · [전용 장비 단독](../weapons/07-yeongcha.png) · [장비를 든 전투형](../heroes/newt/combat-v05-canon.png)

### puppy
[짤랑 설정](../../../work/base-remaster/cast/puppy.md) · [승인 투명 원화](../../br-character/puppy/puppy-fullbody-v04-transparent.png) · 신규 검수 후보 · 기존 금화 소품, 새 무기 없음

- [기본형](../heroes/puppy/basic-v05.png) · 없음 · 없음

### eutteum
[으뜸 설정](../../../work/base-remaster/cast/eutteum.md) · [승인 투명 원화](../../br-character/eutteum/eutteum-fullbody-v07-transparent.png) · 신규 검수 후보 · 자주·금색 전용 장비 형태 비교

- [기본형](../heroes/eutteum/basic-v05.png) · [전용 장비 단독](../weapons/04-eutteum.png) · [장비를 든 전투형](../heroes/eutteum/combat-v05.png)

### click
[딸깍 설정](../../../work/base-remaster/cast/click.md) · [승인 투명 원화](../../br-character/click/click-fullbody-v15-transparent.png) · 신규 검수 후보 · 기존 헤드폰, 그림자 기술 및 신규 무기 제외

- [기본형](../heroes/click/basic-v05.png) · 없음 · 없음

## 나비·이슬 얼굴 폭 미세 보정

[같은 전신 높이의 보정 전후](nabi-iseul-facefit-review.jpg). 나비 기본형/전투형과 이슬 기본형의 볼·턱 윤곽만 가볍게 좁힌 v5 파생본을 우선 검수한다. 눈매, 머리색, 복장과 장비 원칙은 기존 정본을 유지한다. 머리 외곽을 비율 맞추기용으로 확대하거나 줄이지 않았다. 이전 [나비 기본형](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/nabi/basic-v05-canon.png)·[전투형](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/nabi/combat-v05-canon.png)·[이슬 기본형](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/sprite/basic-v05.png)은 이력으로 보존한다.

## 나비 머리 크기 최종 보정

[기본형·전투형의 같은 키 비교](nabi-headfit-review.jpg). 볼만 좁힌 뒤에도 머리가 커 보인다는 검수 의견을 반영했다. 정수리~턱을 같은 발끝 기준 전신 높이로 비교하면 기존 약 31%에서 기본형 약 27.5%, 전투형 약 26.4%다(이미지 외곽과 보이는 턱의 근사 측정, 해부학적 치수 아님). 기존 회녹색 긴 머리, 나비핀, 눈매, 복장과 전용 장비는 유지한다. 이전 볼·턱 보정 [기본형](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/nabi/basic-v05-facefit.png)·[전투형](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/nabi/combat-v05-facefit.png)은 보존한다. 이 마지막 변경에는 다른 캐릭터 원화와 도트·제품 코드가 포함되지 않는다.

## 쪽지 얼굴 폭 미세 보정

[기본형·전투형의 보정 전후](jjokji-facefit-review.jpg). 볼과 턱 쪽 윤곽만 좁힌 v5 파생본을 우선 검수한다. 짙은 갈색 단발, 둥근 안경, 눈매·눈동자색, 복장과 원래 나무 석궁의 외형은 유지한다. 이전 [기본형](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/cat/basic-v05.png)과 [전투형](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/heroes/cat/combat-v05.png)은 이력으로 보존한다.

## 비교 이력: 그룹 v5 배열
- [그룹 1](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-front-1-v5.png): 뭉치, 보리, 나비, 으뜸. 비교판에는 아래에 지정한 나비 검수판과 [으뜸 양손 파지 보정](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-eutteum-front-v5b.png)을 사용한다. [으뜸 이전 보정안](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-eutteum-front-v5.png)은 보존.
- [그룹 2](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-front-2-v5.png): 모루, 방울, 쪽지, 이슬.
- [그룹 3](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-front-3-v5.png): 영차, 짤랑, 딸깍. 영차는 그룹 이미지의 빠루 안 대신 [투명 원화의 몽키스패너를 든 단독 보정안](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-yeongcha-front-v5.png)을 비교판에 사용.

## 마무리 기준
- 기본 머리 정수리/턱/골반/밑창은 0/33/60/100 목표, 머리 위 장식은 별도. 머리통 좌우 폭과 발목 테이퍼도 유지. 가려진 골반·정수리 때문에 전체 인원에 대한 수치 합격을 선언하지 않는다.
- 원화는 정면 전신. 들고 있는 장비의 형태가 드러나는 가로·대각선 자세. 관객을 겨누지 않으며 뿌리·침식 등 능력 효과는 넣지 않는다. 정후면 전방 사격, 좌우, 발사 원점은 후속 전투용 도트에서 별도 검증.
- 뭉치 노란 목도리와 확성기, 보리 흰 간호모와 붉은 하트 가방, 나비 긴 대각선 장비, 으뜸 낮게 든 자주·금색 장비, 모루 붉은 두 글러브, 방울 푸른 귀덮개와 사각 무전기, 쪽지 단순한 나무 석궁, 이슬 녹색 외투와 어깨 짐, 영차 노란 안전모와 어깨에 멘 은색 몽키스패너, 짤랑의 베레모와 금화, 딸깍 분홍 헤드폰과 짙은 재킷을 우선한다.
- 밝은 고정 배경에서 전신 높이 42px로 축소해 직접 비교했다. 보리·영차·이슬·딸깍은 큰 색 덩어리 구분이 개선됐다. 으뜸은 장비를 몸통 밖으로 분리했고, 짤랑의 금화나 방울의 무전기처럼 작은 개별 디테일이 실제 전투에서도 읽힌다고 단정하지 않는다.
- 원본 이미지는 생성물 그대로 보존했다. 비교판은 크롭·배열·축소한 정적 참고 자료일 뿐 제품용 도트가 아니다. 적은 v4 개선판 그대로 둔다. 기존 원화 덮어쓰기, 제품 연결, 도트화, 애니메이션, 머지는 범위 외다.

2026-12-18 사용자 정정: 영차의 기본 공격 장비도 몽키스패너다. 그룹 3의 빠루 그림은 과거 후보로만 보존하고 도트 제작에 사용하지 않는다. [개별 장비 SD 원화](../weapons/07-yeongcha.png)와 위 단독 보정안을 참조한다.

영차 소품 원본: 승인 투명 전신 `squad/art-concepts/br-character/newt/newt-fullbody-v08-transparent.png` (Git blob `5eb7cf1a28fa26ef505f66d931c42d7d02d06476`). 한 손으로 어깨에 메는 형태와 열린 렌치 헤드를 되살렸다. 다른 영웅과 적 원화는 변경하지 않았다.

v5b 이력: 나비 장비 보정은 인상 차이로 참조 제외. 으뜸은 정면 원화에 한 손은 뒤쪽을 쥐고 다른 손은 밑을 받치는 평상시 자세를 적용했다. 기존 디자인/동작 정본이나 게임 규칙을 바꾸지 않는다.

## 나비 전투 도트 참조 고정
2026-12-18의 아래 두 검수판은 얼굴과 하체 비율을 확정하던 과정의 이력이다. 최종 정정면 v5와 색 기준은 위 [나비 행](#nabi)을 우선한다. 원본 파일 바이트로 보존한 검수판이며, 개별 GitHub SD 원화를 따로 참조했다는 뜻이 아니다.

1. **주 참조** [BG3-SD-얼굴과-하체-전후.jpg](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/nabi-reference-proportions-correction.jpg): 최하단 오른쪽 보정안. 얼굴과 하체 비율, 구조와 인상을 참고한다. 색 정본은 위 V23 투명 원화다. 종합판의 나비 썸네일은 해당 정면 3/4 컷을 발췌한 것이며 새 정면 원화가 아니다.
2. **보조 참조** [BG3-SD-11인-비율-검수-1.jpg](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/nabi-reference-turnaround.jpg): 두 번째 줄 왼쪽의 나비 정면·후면 및 3등신 비율.

[직전 장비 후보](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-nabi-front-v5b.png)와 그룹 1의 나비는 이력으로만 보존한다. 이번에 공유된 4방향 도트는 결과 비교용으로만 확인했으며, 이 PR에는 추가하지 않는다. 도트 파일과 본편 코드는 변경하지 않는다.

## BG3 전투 도트 인계

[11인 원본·개별 링크·승인 범위](../engine-pilots/hero-motion-review/README.md). 쪽지는 [석궁을 든 전투 정면](../engine-pilots/hero-motion-review/cat/front-action.png)을 도트 머리·얼굴 정본으로 쓰고, 무기 없는 정면은 파생으로 관리한다. 으뜸 포니테일/얼굴 비례와 최신 공격 포즈는 위 인계에서 확인한다. SD 원화의 승인/색 정본이나 제품 슬롯은 교체하지 않는다.
