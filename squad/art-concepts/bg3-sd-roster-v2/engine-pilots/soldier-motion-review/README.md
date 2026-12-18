# BG3 병사 6종 SD 정본 · HD3 도트화 인수

[승인 정면 SD 6종](approved-soldier-sd.png) → 기본 정면·행동 정면 → 정후면 8프레임의 도트화 입력 정본. [11인 영웅 SD 인수 #531](https://github.com/Ssuuks/Webpages/pull/531)과 같은 원본 보존·해시·프레임 순서 검수 방식을 사용하되 영웅 파일이나 엔진 규격은 가져오지 않는다.

[통합 비교판](soldier-motion-review.png) · [후면 루프 GIF](soldier-motion-review.gif) · [파일·SHA-256·재생 순서](manifest.json)

| 병과 | 기본 정면 | 행동 정면 | 전진 후면 | 식별 요소 |
| --- | --- | --- | --- | --- |
| 기본 보병 | [정면](infantry/front-neutral.png) | [행동](infantry/front-action.png) | [8컷](infantry/rear-advance-4x2.png) | 갈색 원형 철모, 베이지 군복과 어두운 조끼 |
| 기관총병 | [정면](machine-gunner/front-neutral.png) | [행동](machine-gunner/front-action.png) | [8컷](machine-gunner/rear-advance-4x2.png) | 남보라 철모, 굵은 팔과 탄띠, 큰 장비 |
| 저격수 | [정면](marksman/front-neutral.png) | [행동](marksman/front-action.png) | [8컷](marksman/rear-advance-4x2.png) | 올리브 길리 망토, 길고 가는 장비 |
| 화염병병 | [정면](flame/front-neutral.png) | [행동](flame/front-action.png) | [8컷](flame/rear-advance-4x2.png) | 붉은 재킷·고글, 주황 병을 앞으로 던지는 동작 |
| 의무병 | [정면](medic/front-neutral.png) | [행동](medic/front-action.png) | [8컷](medic/rear-advance-4x2.png) | 아이보리 망토·하트 가방, 앞으로 붕대를 내미는 지원 자세 |
| 로켓병 | [정면](rocket/front-neutral.png) | [행동](rocket/front-action.png) | [8컷](rocket/rear-advance-4x2.png) | 남보라 작업복·노란 목도리, 과장된 어깨 장비 |

## 후속 도트화 인수

1. 먼저 [manifest](manifest.json)의 `assets` 3개와 SHA-256을 병과별로 대조한다. 파일이 없거나 해시가 다르면 **HOLD**하고 구버전을 대체로 쓰지 않는다.
2. `rearSourceCellRectsPx`는 픽셀 단위 반열린 `[x0,y0,x1,y1)`이고, 재생에는 `rearPlaybackOrder1Based`를 따른다. `rearActionSourceFrame1Based`는 원본 좌표상의 순서이며 전투 타이밍이 아니다.
3. 승인된 원본은 덮어쓰지 않는다. 도트화 산출물은 별도로 만들고 기본 보병 42×42 및 특수병별 현재 계약을 적용한다. 예전 그림과 비교판·GIF·정면 합성 원본은 제작 입력이 아니다.
4. 본편 투입 전에 동일 크기·배율에서 후면 전진 방향·발 앵커·공격/지원·군집 가독성을 Test Lab으로 확인한다.

- 사용자가 채택했던 원본 정면 SD 6종은 바이트 그대로 보존한다. manifest의 기본 정면·행동 정면·후면만 **6종 × 3장 = 18개 도트화 입력 정본**이다. 입력 승인과 실제 제품 연결의 승인은 별개다.
- 정면 2×1 생성 원본도 병과별 폴더의 `front-pair-source.png`에 남기고, 기본/행동 정면은 재채색·리사이즈 없이 셀만 분리했다. 4×2 후면 PNG는 수정하기 전 생성 원본 크기 그대로 보관하며, 8×1 재생 순서는 manifest의 1-based `rearPlaybackOrder1Based`로 고정한다.
- [BG3-02 기본 보병 게이트](../../../../work/product-design/BG3-HD3-REMASTER-PLAN.md#21-bg3-02-기본-보병-상품-품질-게이트-2026-12-16-사용자-결정)와 [전투 소비 규격](../../../../work/product-design/BT-SPRITE-SPEC.md)이 우선이다. **기본 보병 42×42와 화면 배율 유지**. 영웅 64×64를 병사에게 일괄 적용하지 않는다. 특수병은 기존 역할·스프라이트 계약에 맞게 인수한다.
- 원본은 발사체나 효과를 포함하지 않는다. 8프레임은 아트 확인용 동작이며 의무병은 지원, 화염병병은 투척 자세다. 공격 타이밍·발사체 생성·장착·리소스 경로·저장·승격/해금·대열은 바꾸지 않는다. 실전에서 크기·투명도·겹침·앵커·동작을 확인하기 전 제품 READY로 표기하지 않는다.
- 기존 병사 SD 원화 외에 차량, 적, 영웅은 범위 밖이다. 비교판과 GIF의 축소는 검수용이며 개별 원본의 디테일을 줄이지 않는다.

## 후면 시트 v2 · 정위쪽 동작

- 기관총병·저격수: 화면 위쪽 축에 조준한다. 반동 확인은 원본 배열 3→4→5/6번을 비교한다. 저격수의 대각선 총구를 정위쪽으로 고쳤다. 기관총병은 가볍게 연속 반동, 저격수는 한 번의 큰 반동을 보여준다.
- 로켓병은 어깨 장비를 전방에 두고 짧게 몸을 버틴 뒤 돌아온다. 같은 총기 반동을 공통 적용하지 않는다. 화염병병은 전방 투척, 의무병은 전방에 붕대를 내미는 지원 동작을 사용한다.
- 정면 원본은 첫 검수판 그대로다. 효과나 엔진 발사 이벤트는 포함하지 않으며, 기존 후면 원본은 [첫 검수 커밋](https://github.com/Ssuuks/Webpages/tree/8f588c4bcb54d5388472dbd25836ac675c94a36a/squad/art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review)에 남겨둔다.

## 기본 보병 · 첫 검수 원본 기준

기본 보병의 후면은 사용자가 다시 선택한 첫 검수판을 기준으로 한다. 4번 프레임의 원래 총이 짧게 뒤로 밀리는 부분만 교체했다. 걸음·장비·디자인 및 다른 5개 병과는 유지한다. 반동은 검수용 이미지 동작이고 엔진의 발사 판정과 연결하지 않았다.
