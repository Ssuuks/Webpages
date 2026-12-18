# 뭉치 BG3 Hero64 파일럿

**상태:** 시각 승인 대기 후보. 이 변경은 뭉치에만 적용되며, 나머지 10명 작업은 이 결과 승인 전까지 시작하지 않는다.

## 정본과 규격

기준은 PR [#531](https://github.com/Ssuuks/Webpages/pull/531)의 확정 커밋 `ce82f59b7ca8dfe2880605ff7a05509b08ff816a` 및 병합 커밋 `50fc3995cea19832e7e4393196242b8163991af6`이다. `hero-motion-review/manifest.json`에서 뭉치의 세 입력 경로와 SHA-256을 확인한다. 이 파일럿의 `manifest.json`에는 원본 경로, 바이트 크기, Git blob SHA와 SHA-256을 기록했다. 제작 스크립트는 세 파일 중 하나라도 누락되거나 해시·픽셀 크기가 다르면 중단한다.

사용한 시각 정본은 다음 세 파일뿐이다.

- `front-neutral.png` — `db02e10ee09478247574a579135223c83a6ba5568b9198a297a84b7a6391ac65`
- `front-action.png` — `17c2f84f0adf014baff7c13d426b54f0ed6c2bfb37d28e64b65424494d096443`
- `rear-advance-4x2.png` — `8d33d6f789e567ae9212ccd0c3c2a9aae514d290618f0465109b55f705d2bcc9`

정본 crop은 manifest의 half-open 좌표와 playback order `[1,2,3,4,8,6,7,5]`를 쓴다. 제작 입력에는 승인 정본으로 만든 `sources/*-draft.png`만 둔다. 정본 원본 파일은 PR에서 복제하지 않는다.

확인한 표준은 `BG3-SPRITE-PRODUCTION-STANDARD.md`, HD3 리마스터 설계 문서, `matrix.js`, `atlas.js`, `render.js`의 현재 소비 경로다. 수치는 master 64×64 / 앵커 (32,62), 엔진 66×66 / 앵커 (33,63), 1px 투명 패딩, 3배 nearest-neighbor로 일치한다. 8개 걷기 프레임은 별칭 시트 `hero_mungchi_hero64`에만 연결한다. 기존 정지·시전·기절 프레임, 카메라, 레이어, 이동, 공격 주기, 피해 계산 및 다른 영웅은 건드리지 않는다. 발사 효과는 엔진 VFX 경로로 남고 스프라이트에는 들어가지 않는다.

## 산출물

- `sprites/up-64.png`, `down-64.png`, `left-64.png`, `right-64.png`
- `sprites/rear-advance-master-8f.png` — 8개 64×64 master 셀
- `sprites/rear-advance-engine-8f.png` — 8개 66×66 엔진 셀
- `review/source-to-dot.png` — 승인 SD와 도트 비교
- `review/directions-4way.png` — 네 방향 비교
- `review/rear-advance-4x2.png`, `review/rear-muzzle-check.png`
- `review/rear-advance-10fps.gif`, `review/rear-advance-5fps.gif`
- `review/size-comparison.png` — 48/64/192px
- `review/engine-before-*.png`, `engine-after-*.png` — 실제 제품 렌더러 캡처
- `review/engine-before-crowd-10-50-200.png`, `engine-after-crowd-10-50-200.png`
- `review/engine-before-mobile-320-360-390.png`, `engine-after-mobile-320-360-390.png`
- `review/engine-after-product-10fps.gif` — 실제 제품 렌더러 영상 캡처
- `review/engine-main-before-after-comparison.png` — 본편 기존/신규 화면 비교
- `review/engine-main-before-screen-360x640.png`, `engine-main-after-screen-360x640.png` — 본편 전체 화면
- `review/engine-main-before-360x640.png`, `engine-main-after-360x640.png` — 실제 본편 렌더 캔버스
- `review/engine-main-after-10fps.gif` — 본편 렌더러 영상 캡처

Test Lab과 본편은 `createProductBattleRenderer`를 공유한다. 브라우저 검수는 Test Lab의 실제 제품 렌더러 경로를 사용하며 320×568, 360×640, 390×844 뷰포트와 병력 10/50/200을 캡처한다. 본편 경로는 `assets/main.js`에서 같은 생성자를 호출한다.

## 재현과 검증

PR 병합 기준 체크아웃에서 정본 경로를 기본값으로 쓴다.

```sh
python3 squad/tools/bg3-hero64-pilot.py --build
python3 squad/tools/bg3-hero64-pilot.py --check
node --test squad/tests/ar-bg3/hero-unit.mjs
```

브라우저 캡처는 저장소 루트에서 정적 서버를 띄운 뒤 실행한다.

```sh
python3 -m http.server 8060 --bind 127.0.0.1
BG3_MUNGCHI_PHASE=after SQUAD_URL=http://127.0.0.1:8060/squad \
  python3 squad/tests/ar-bg3/mungchi-review.py
BG3_MUNGCHI_PHASE=after SQUAD_URL=http://127.0.0.1:8060/squad \
  python3 squad/tests/ar-bg3/mungchi-main-review.py
```

스크립트는 입력 해시·크기, 셀과 프레임 수, 엔진 패딩, 이진 알파, 중복 프레임, 투명 경계, 앵커, 재생 순서, 총구 좌표를 검사한다. 엔진 테스트는 8프레임 시트와 제품 렌더러 bake 상태를 확인한다. 나머지 기존 테스트와 CI는 PR에서 함께 확인한다.

다른 영웅도 같은 도구를 쓰려면 `--hero-id`, `--draft-dir`, `--output-dir`, `--asset-module`을 바꾼다. 무기별 사양을 강제하지 않도록, 뭉치 외에는 8개 총구 좌표 JSON을 `--muzzles-json`으로 전달해야 한다. 픽셀 높이는 `--pixel-height`로 지정하며, 다른 영웅의 총구 색 강조는 해당 영웅을 검수한 뒤 필요할 때만 `--muzzle-highlight`로 준다.

## 자동 공정과 수작업 검토

| 공정 | 방식 |
| --- | --- |
| 정본 해시·크기, crop 경계, playback order | 자동 검증 |
| 공통 크기·발 앵커, 48색 공통 팔레트, nearest 확대, alpha 0/255, 투명 패딩 | 스크립트로 제작·검증 |
| 정면/측면 초안 구성 | 승인된 정본만 참고한 아트 초안에서 각 방향을 별도로 제작; 좌우 반전은 하지 않음 |
| 후면 프레임의 공통 scale과 소스 발 이동 | 공통 scale 적용; manifest의 source bounds와 playback order 사용 |
| 총구 좌표 | 프레임별 지정·검수; 각 좌표가 불투명 무기 픽셀에 있는지 자동 확인 |
| 최종 수작업 픽셀 보정 | 후면 8프레임의 총구 좌표에 공통 팔레트의 금색 강조 픽셀 1개씩 추가. 실루엣과 비례는 바꾸지 않음 |
| 최종 시각 승인 | 사용자 검토 필요. 검수판에서 모자·머리카락·목도리·제복·권총·확성기, 뒷모습 식별성 및 이동 연결을 확인 |

## 남은 품질 검토

측면 방향과 후면 이동 프레임은 SD 정본에 기반한 초안이며, 저해상도에서 권총 파지법·확성기 위치·목도리 끝의 픽셀 표현이 승인 원화와 충분히 일치하는지 사람이 최종 확인해야 한다. 지금 상태를 승인된 정식 자산으로 표시하지 않는다. 품질 의견은 이 PR에서 뭉치에 한해 반영하며, 나머지 10명으로 확장하지 않는다.
