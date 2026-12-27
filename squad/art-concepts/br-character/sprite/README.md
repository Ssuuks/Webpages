# 이슬 — BR-A1 아트 후보 검토

원고 정본: [sprite.md](../../../work/base-remaster/cast/sprite.md) · 통합 색인: [manifest.json](../manifest.json) · 아트 총괄 작업판: [ART-DIRECTOR-BOARD.md](../ART-DIRECTOR-BOARD.md)

상태: 아래 초기 인연 후보 기록은 사용자 채택과 별개입니다. 2026-12-27 전신 표정 5종은 사용자 채택 완료, 제품 연결은 별도입니다. 장면 기준은 최신 cast 원고와 sceneID입니다.

## 대표 원화 · 최신 전신 표정 정본

2026-12-27 사용자 승인: 전신 정본 5종 교체. [제작 manifest](manifest.json)의 `fullbodyExpressionCanon`이 후속 전신·표정 제작 기준이다.

| 표정 | 정본 |
|---|---|
| 기본 | [sprite-fullbody-base-v09-canon.webp](sprite-fullbody-base-v09-canon.webp) |
| 기쁨 | [sprite-fullbody-happy-v09-canon.webp](sprite-fullbody-happy-v09-canon.webp) |
| 슬픔 | [sprite-fullbody-sad-v09-canon.webp](sprite-fullbody-sad-v09-canon.webp) |
| 진지 | [sprite-fullbody-serious-v09-canon.webp](sprite-fullbody-serious-v09-canon.webp) |
| 대표 | [sprite-fullbody-signature-v09-canon.webp](sprite-fullbody-signature-v09-canon.webp) |

원본 PNG는 사용자 Library에 보존하고, WebP는 무손실 RGBA·원래 캔버스 크기 유지. 기존 게임에서 쓰는 VN·합류·모닥불 모션과 인연 CG는 별도 승인 전 변경하지 않는다.

## 전신 GIF 모션 정본 V09 · v06

2026-12-27 09:32 KST 사용자 승인. [제작 manifest](manifest.json)의 `motionPilot.fullbodyExpressionCanon`은 승인된 전신 5종 모션의 원본 및 표시용 참조를 지정한다.

| 표정 | 저장소 표시 참조 (WebP q92) |
|---|---|
| 기본 | [sprite-fullbody-base-v09-motion-v06-canon.webp](sprite-fullbody-base-v09-motion-v06-canon.webp) |
| 기쁨 | [sprite-fullbody-happy-v09-motion-v06-canon.webp](sprite-fullbody-happy-v09-motion-v06-canon.webp) |
| 슬픔 | [sprite-fullbody-sad-v09-motion-v06-canon.webp](sprite-fullbody-sad-v09-motion-v06-canon.webp) |
| 진지 | [sprite-fullbody-serious-v09-motion-v06-canon.webp](sprite-fullbody-serious-v09-motion-v06-canon.webp) |
| 대표 | [sprite-fullbody-signature-v09-motion-v06-canon.webp](sprite-fullbody-signature-v09-motion-v06-canon.webp) |

360×640, 30프레임, 100ms/프레임, 3초 반복; 150프레임 알파 동일 검증. 승인 원본 무손실 WebP·검수용 GIF 및 Gemini 원본은 Drive 개인 보관소에 분리 보존. 기존 제품 모닥불/VN 연결은 변경하지 않음.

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

## 인연1~5 — 최신 sceneID 기준

| 단계 | 장면 | 상태 | 후보 / 판정 |
|---|---|---|---|
| 01 | 세상에서 제일 큰 개구리 | **REUSE** | 기존 제품 초상 + 원고 지문 (재사용안, 제품 적용 미완료) |
| 02 | 비 오는 날의 탐험 | **REUSE** | 기존 제품 초상 + 원고 지문 (재사용안, 제품 적용 미완료) |
| 03 | 주인 있는 보물 | **REUSE** | 기존 제품 초상 + 원고 지문 (재사용안, 제품 적용 미완료) |
| 04 | 가족의 이름 | **REUSE** | 기존 제품 초상 + 원고 지문 (재사용안, 제품 적용 미완료) |
| 05 | 우리 집에 가자 | **REUSE** | 기존 제품 초상 + 원고 지문 (재사용안, 제품 적용 미완료) |

독립 CG 추천 0/5, 대안 0, 초상·지문 재사용 5, 미제작 0. 초상·전신 확보를 인연 CG 완료로 계산하지 않습니다.

## 검수 상태

- 실제 파일: 통합 PR 상위 색인에 원본 PR/head/blob SHA, Drive 원본 여부, 크기·차원·SHA-256을 기록했습니다.
- 외형·장면 정합: 이미지 자체와 최신 원고를 대조했습니다. **사용자 채택 대기**.
- 실제 제품 노출·모바일 UI 적용: 미검증 / 미적용.
