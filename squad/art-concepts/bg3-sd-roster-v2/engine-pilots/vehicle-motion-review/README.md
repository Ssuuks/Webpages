# BG3 탈것 3종 · 전진·행동 모션 검수

기준은 [#530에서 사용자가 선택한 정면 SD 시트](https://github.com/Ssuuks/Webpages/blob/1658b1d7ce0defc9e085f284e75822f10edc8931/squad/art-concepts/bg3-sd-roster-v2/front-review/allied-vehicles-front-v1.png)다. 해당 시트를 approved-vehicle-front.png에 바이트 그대로 보존한다. [병사 SD 인수 #532](https://github.com/Ssuuks/Webpages/pull/532)와 같은 방법으로 기본 정면, 행동 정면, 후면 전진 8프레임을 분리한다.

| ID (아트 전용) | 탈것 | 기본 정면 | 행동 정면 | 후면 8프레임 |
| --- | --- | --- | --- | --- |
| tank | 전차 01 | [정면](tank/front-neutral.png) | [행동](tank/front-action.png) | [4×2](tank/rear-advance-4x2.png) |
| tractor | 트랙터 12 | [정면](tractor/front-neutral.png) | [행동](tractor/front-action.png) | [4×2](tractor/rear-advance-4x2.png) |
| walker | 워커 33 | [정면](walker/front-neutral.png) | [행동](walker/front-action.png) | [4×2](walker/rear-advance-4x2.png) |

- [통합 검수판](vehicle-motion-review.png) · [GIF](vehicle-motion-review.gif) · [파일·해시·재생 순서](manifest.json).
- 기본 정면/행동 정면은 투명 2×1 시트의 원본 셀 분리다. 후면 조건은 등과 뒤통수가 보이고 화면 위로 전진하는 것. 전차·트랙터는 접지/구동부 움직임, 워커는 좌우 교대 발걸음이 읽혀야 한다.
- manifest의 사각형은 픽셀 기준 반열린 범위, 재생은 1부터 세는 순서를 따른다. 10 fps는 검수용 재생이며 엔진 발사 주기와 연결하지 않는다.
- 검수 후보로 등록한다. 기존 엔진 유닛 ID나 승격 티어에 임의로 바인딩하지 않고, 영웅/보병 셀 규격을 탈것에 일괄 적용하지 않는다. 원본을 줄여 저장하지 않는다. 채택 뒤에도 픽셀 변환 및 실제 게임 크기 검수는 별도다. 이번 변경에는 엔진·판정·본편·효과 파일이 없다.
