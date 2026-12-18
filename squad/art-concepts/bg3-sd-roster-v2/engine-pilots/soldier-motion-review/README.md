# BG3 병사 6종 SD 및 전진 행동 검수 원본

[승인 정면 SD 6종](approved-soldier-sd.png) → 기본 정면·행동 정면 → 정후면 8프레임의 제작 후보. [11인 영웅 SD 인수 #531](https://github.com/Ssuuks/Webpages/pull/531)과 같은 원본 보존·해시·프레임 순서 검수 방식을 사용하되 영웅 파일이나 엔진 규격은 가져오지 않는다.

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

- 사용자가 채택했던 원본 정면 SD 6종은 바이트 그대로 보존한다. 이번 파생 시트는 **검수 후보**이며, 병과별 확인 전 기존 승인 제품 그래픽이나 동작을 자동으로 교체하지 않는다.
- 정면 2×1 생성 원본도 병과별 폴더의 `front-pair-source.png`에 남기고, 기본/행동 정면은 재채색·리사이즈 없이 셀만 분리했다. 4×2 후면 PNG는 수정하기 전 생성 원본 크기 그대로 보관하며, 8×1 재생 순서는 manifest의 1-based `rearPlaybackOrder1Based`로 고정한다.
- [BG3-02 기본 보병 게이트](../../../../work/product-design/BG3-HD3-REMASTER-PLAN.md#21-bg3-02-기본-보병-상품-품질-게이트-2026-12-16-사용자-결정)와 [전투 소비 규격](../../../../work/product-design/BT-SPRITE-SPEC.md)이 우선이다. **기본 보병 42×42와 화면 배율 유지**. 영웅 64×64를 병사에게 일괄 적용하지 않는다. 특수병은 기존 역할·스프라이트 계약에 맞게 인수한다.
- 원본은 발사체나 효과를 포함하지 않는다. 8프레임은 아트 확인용 동작이며 의무병은 지원, 화염병병은 투척 자세다. 공격 타이밍·발사체 생성·장착·리소스 경로·저장·승격/해금·대열은 바꾸지 않는다. 실전에서 크기·투명도·겹침·앵커·동작을 확인하기 전 제품 READY로 표기하지 않는다.
- 기존 병사 SD 원화 외에 차량, 적, 영웅은 범위 밖이다. 비교판과 GIF의 축소는 검수용이며 개별 원본의 디테일을 줄이지 않는다.
