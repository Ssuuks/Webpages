# 이슬 — BR-A1 아트 후보 검토

원고 정본: [sprite.md](../../../work/base-remaster/cast/sprite.md) · 통합 색인: [manifest.json](../manifest.json) · 아트 총괄 작업판: [ART-DIRECTOR-BOARD.md](../ART-DIRECTOR-BOARD.md)

상태: 아래 초기 인연 후보 기록은 사용자 채택과 별개입니다. 2026-12-27 전신 표정 5종은 사용자 채택 완료, v2.149.5에 VN 정지 표정과 인연 5편을 연결했습니다. 장면 기준은 최신 cast 원고와 sceneID입니다.

## 대표 원화 · 최신 전신 표정 정본

2026-12-27 사용자 승인: 전신 정본 5종 교체. [제작 manifest](manifest.json)의 `fullbodyExpressionCanon`이 후속 전신·표정 제작 기준이다.

| 표정 | 정본 |
|---|---|
| 기본 | [sprite-fullbody-base-v09-canon.webp](sprite-fullbody-base-v09-canon.webp) |
| 기쁨 | [sprite-fullbody-happy-v09-canon.webp](sprite-fullbody-happy-v09-canon.webp) |
| 슬픔 | [sprite-fullbody-sad-v09-canon.webp](sprite-fullbody-sad-v09-canon.webp) |
| 진지 | [sprite-fullbody-serious-v09-canon.webp](sprite-fullbody-serious-v09-canon.webp) |
| 대표 | [sprite-fullbody-signature-v09-canon.webp](sprite-fullbody-signature-v09-canon.webp) |

원본 PNG는 사용자 Library에 보존한다. 무손실 WebP 5장을 [VN 정지 표정](vn-pose-manifest.json)으로 파생했다. 합류 정지 그림은 기존 V08, 모닥불 동작은 아래 v06 전신 모션을 사용한다.

## 전신 GIF 모션 정본 V09 · v06

2026-12-27 09:32 KST 사용자 승인. [제작 manifest](manifest.json)의 `motionPilot.fullbodyExpressionCanon`은 승인된 전신 5종 모션의 원본 및 표시용 참조를 지정한다.

| 표정 | 저장소 표시 참조 (WebP q92) |
|---|---|
| 기본 | [sprite-fullbody-base-v09-motion-v06-canon.webp](sprite-fullbody-base-v09-motion-v06-canon.webp) |
| 기쁨 | [sprite-fullbody-happy-v09-motion-v06-canon.webp](sprite-fullbody-happy-v09-motion-v06-canon.webp) |
| 슬픔 | [sprite-fullbody-sad-v09-motion-v06-canon.webp](sprite-fullbody-sad-v09-motion-v06-canon.webp) |
| 진지 | [sprite-fullbody-serious-v09-motion-v06-canon.webp](sprite-fullbody-serious-v09-motion-v06-canon.webp) |
| 대표 | [sprite-fullbody-signature-v09-motion-v06-canon.webp](sprite-fullbody-signature-v09-motion-v06-canon.webp) |

360×640, 30프레임, 100ms/프레임, 3초 반복; 150프레임 알파 동일 검증. 승인 원본 무손실 WebP·검수용 GIF 및 Gemini 원본은 Drive 개인 보관소에 분리 보존. 모닥불은 v06에서 키와 발 위치를 맞춘 제품 WebP와 첫 프레임 정지 그림을 쓴다. 기본 모션도 30프레임 전부를 재생한다. 상반신과 전투는 기존 연결 유지. 2026-12-27 v2.149.6 제품용 전신 5종·정지 컷 하단의 흐린 별 잔여 알파만 정리했다. 실제 150프레임에서 VP8 색상 비트스트림·마스크 밖 RGBA·전경 알파·캔버스·재생 시간·반복 동일 확인; 대표는 눈에 보이는 별 코어와 독립 저알파 가장자리만 정리하고 부츠 쪽 극미세 알파 보존. 제작 참조·Drive 원본은 변경 없음.

## 허벅지선 정지 원화 V09

2026-12-27 09:40 KST 승인. [제작 manifest](manifest.json)의 `thighExpressionCanon` 기준; 전신 원화의 픽셀·표정·장신구를 유지한 1024×1024 투명 크롭/축소.

| 표정 | 정본 |
|---|---|
| 기본 | [sprite-thigh-base-v09-canon.webp](sprite-thigh-base-v09-canon.webp) |
| 기쁨 | [sprite-thigh-happy-v09-canon.webp](sprite-thigh-happy-v09-canon.webp) |
| 슬픔 | [sprite-thigh-sad-v09-canon.webp](sprite-thigh-sad-v09-canon.webp) |
| 진지 | [sprite-thigh-serious-v09-canon.webp](sprite-thigh-serious-v09-canon.webp) |
| 대표 | [sprite-thigh-signature-v09-canon.webp](sprite-thigh-signature-v09-canon.webp) |

허벅지선 GIF도 각 정지 원화로 별도 생성하여 2026-12-27 09:55 KST 완본 승인. 기존 전신 모션에서 자르지 않았고 기존 제품 적용은 유지.

| 표정 | 승인 모션 저장소 표시 참조 |
|---|---|
| 기본 | [sprite-thigh-base-v09-motion-v01-canon.webp](sprite-thigh-base-v09-motion-v01-canon.webp) |
| 기쁨 | [sprite-thigh-happy-v09-motion-v01-canon.webp](sprite-thigh-happy-v09-motion-v01-canon.webp) |
| 슬픔 | [sprite-thigh-sad-v09-motion-v01-canon.webp](sprite-thigh-sad-v09-motion-v01-canon.webp) |
| 진지 | [sprite-thigh-serious-v09-motion-v01-canon.webp](sprite-thigh-serious-v09-motion-v01-canon.webp) |
| 대표 | [sprite-thigh-signature-v09-motion-v01-canon.webp](sprite-thigh-signature-v09-motion-v01-canon.webp) |

360×360, 30프레임, 각 100ms, 3초 반복. 150프레임 무손실 알파·타이밍 일치 확인. Gemini 원본 GIF 및 승인 무손실 WebP/검수 GIF는 Drive 개인 보관소에 보존.

## 대화용 초상

![이슬 초상](../sprite-base-v02.webp)

분류: **RECOMMENDED** · [sprite-base-v02.webp](../sprite-base-v02.webp)

## 인연 1~5

[제작 정본](manifest.json)의 `bondCgCanon`에서 원본과 제품 키를 관리한다. [장면별 지문과 제품 그림](../../bond-cg/README.md#이슬)은 첫 만남 이후 기존 공개 조건을 따른다. 5편은 사용자 정정에 따라 어제 승인된 별 수정·아웃포커싱 빵 장면으로 복귀하였다. v2.149.6 제품 5장은 어두운 여백을 넣지 않고 비율을 유지한 9:16 크롭으로 전환하였다. 01~04 원본은 그대로이며 05편 별 없는 어제 승인 원본을 복구했고 양옆만 아주 조금 자름.
