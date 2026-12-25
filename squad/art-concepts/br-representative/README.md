# BR8 대표 마을 비제품 원형 — 후보 / HOLD

기준 main `b8f2979415d55275c5857a63a3349da54b413f6b` (#151, #153~159 merged, v2.100.1). 제품 코드, 버전, SW, 기존 배경/기본 얼굴/전신/DR 24종/전투 그래픽 수정 0. G1 전 다른 6인·석조·강철 제작 금지. 이 PR은 실제 에셋 후보 공급이며 BR8 완료/출시 승인/제품 연결이 아니다.

## 제작물
- [BA/BP 실제 WebP 아틀라스](converted/representative-atlas.webp): BA 6개 + BP 6개, 256×168, 2배 논리 크기, 5,268B, ImageGen 원본에서 alpha 정리·개별 크롭·축소·pack. 기존 원화 위 국소 패치만. 각 셀은 manifest 좌표로 절단한다.
- [BC 행동 overlay](converted/actions-overlay.png): 288×288, 72×96 ×12, 3,060B. 기존 9인 cast에서 대표 3인의 원본 얼굴·전신을 직접 재사용한다. 손과 도구만 신규; 모루 가드 A는 기존 그대로, 펀치 B·배식 A/B는 팔/글러브 후보 마스크를 적용한다. [행동 조합 시트](converted/BC01-03-actions.svg) / [마스크 원형](source/actions-keep-mask.svg).
- BE01 talk/icon/drawSpeech, BE02 signal/drawTool 재사용, 신규 파일 0. 중복 장비 금지. 실제 송수신은 해금·상태에 맞춰 가드.
- [manifest](manifest.json) — source blob, source crop, cell/px, pivot/anchor, alpha, tier/phase, 후보 hit/DR/도로 거리, 소비 예정 함수, SHA 및 HOLD 포함.
- [원본 출처와 보존](source/README.md).

## 실제 원화 합성 비교 (SVG 정적 이미지)
각 390×844 SVG에는 원본 1672×941 WebP와 cast/신규 atlas/overlay 실제 바이트를 포함한다. 위/아래 overview 및 normal zoom(390/360, 폭 360 scene) 전후의 같은 위치·원화·인물. SVG2 지원 브라우저로 raw 열람. GitHub 이미지 preview가 data URI를 제한하면 [review.html](review.html)에서 확인/PNG export. 이는 제품 screenshot이 아니며 실제 viewport/DOM/agent/시설/경보/파견/phase baseline을 실행한 결과가 아니다.
| | 천막 | 목재 |
|---|---|---|
| 보리 | [붕대 정리](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/tent-bori.svg) | [물 건넴](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/wood-bori.svg) |
| 방울 | [광장 기록, 무전탑 잠김](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/tent-penguin.svg) | [무전탑 수신, 해금된 경우](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/wood-penguin.svg) |
| 모루 | [펀치](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/tent-fox.svg) | [배식](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/wood-fox.svg) |

## 품질·결손
실제 배경/캐스트/초상/atlas를 직접 열람했다. 새로운 전체 배경이나 다른 얼굴을 그리지 않았다. 두 번째 생성 시안은 기존 캐릭터와 마을을 재해석하여 폐기했다. BA는 기존 건물과 규모 차이를 둔 국소 생활 작업대이며 기존 건물/클릭을 대체하지 않는다. BP04/BP05는 대체 후보로, 장면에서 동일 로그판/샌드백을 중복 배치하지 않는다. BP01 붕대 의료 가방, BP02 물 대야, BP03 휴대 무전기, BP06 조리 도구 후보.

정적 합성 좌표를 계산했고 DR 고정 앵커 사각형과 도로 중심선 거리를 기록했다. 중심선 검사만으로 실제 통행/가림/접지를 PASS하지 않는다. 미실행: SVG 브라우저 렌더링 실검, 실제 배경 픽셀 swatch 측정, 전체 alpha fringe 검사, 실기기/제품 모바일·phase·가림·동작 판독·CI·성능. 특히 모루 팔 mask와 방울 수신 동작은 대표 적용 전 시각 재검토 필요. 원본 1448×1086 생성 PNG와 크롭 12개/개별 WebP는 로컬 전달 아카이브에만 존재, 전체 원본의 GitHub 공급은 HOLD(연결 도구에 로컬 바이너리 직접 전달 기능 없음). 실제 적용/머지 준비 기준은 #151 §7 및 DR10/BR5/7/G1. 사용자가 최종 머지한다. 외부 계정 호출 없음.

## BA v2 대체 후보 (추가 제작)
[실제 WebP 아틀라스](converted/ba-variants-v2.webp) · 256×112 · 5,788B · 동일 BA 6셀 및 draw/pivot 계약. 보리의 의료 연구 선반, 방울의 통신 기록대, 모루의 훈련 거치대·조리 작업대 강화. 기존 BA 6종을 대체 검토하는 후보이며 중복 설치하거나 범위를 늘리지 않는다. 원본 합성/실제 모바일 검증은 미완료; 기존 비교 SVG는 v1이다. 원본 생성 PNG는 채팅 보관, 변환 바이너리 GitHub 등록. 제품 등록·버전 변경 없음. manifest의 alternativeAtlases 참조.

## BA v1/v2 동일 원화 비교
6개 비교 SVG를 추가했다. 각 파일의 v1·v2 overview/normal zoom은 기존 원본 배경·캐스트·소품·위치·카메라를 유지하며 해당 tier의 BA 3개만 대체한다. 기존 원본 대비 v1 비교 6장은 보존한다. 6/6 파일의 원본 data URI 동일성, tier별 정확히 3개 교체, 카메라 동일성, SVG 참조 무결성 검증. 실제 브라우저 표시 확인 및 선택은 HOLD.

| 인물 | 천막 v1/v2 | 목재 v1/v2 |
|---|---|---|
| 보리 | [비교](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/compare-tent-bori.svg) | [비교](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/compare-wood-bori.svg) |
| 방울 | [비교](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/compare-tent-penguin.svg) | [비교](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/compare-wood-penguin.svg) |
| 모루 | [비교](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/compare-tent-fox.svg) | [비교](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/br-representative/captures/compare-wood-fox.svg) |

잔여: 고해상도 원본 직접 등록, 실제 배경 렌더/색상 swatch/접지/가림 검증, 캐릭터 팔 마스크 개선과 역할 식별, 실제 제품 모바일 및 성능. 동일 수량의 BA 대안을 양산하지 않는다. BP04/BP05는 대체 후보이며 배경 비교에서 현재 미사용. G1 및 DR10/BR5/7 승인 전 범위 확대·런타임 등록 금지.
