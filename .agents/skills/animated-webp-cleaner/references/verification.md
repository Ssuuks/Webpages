# 검증 — medium_plus_outline (2026-12-14)

원본 쪽지 GIF와 사용자 승인 medium-plus 결과를 기준으로 기본 알고리즘을 조정했다. 로컬에서 동일 clean.py를 실행한 결과:
- 360×640, 29프레임, 각 100ms, 총 2900ms, loop=0 일치.
- lossless_pixels_verified=true, max_components=1, 고립 픽셀 총 657 제거.
- 출력 1,913,378 bytes. 첫 프레임: 승인본 가시 픽셀 61,703 / 검정 1,967 / alpha>=128 59,312; 조정본 61,332 / 1,834 / 59,256. 이전 약한 Skill 검정 474.
- 코드 blob 기준 0bc04423083616d89afa0365f44ca28c7b69f33b. 검정 픽셀 수는 보조 지표이며 시각 품질이나 시간축 안정성의 완전한 증명이 아니다. 수동 승인본을 교체하지 않는다.
- 실제 재생 및 다른 캐릭터/키색/분리 소품 검증은 미수행. 제품용 U02 규격/성능 미검증, 제품 미적용.
- 원본/승인본은 사용자 파일이며 이 PR은 스킬과 지침만 등록한다.

## 사용자 재검수 — #370 미채택 (2026-12-14)

**2026-12-14 사용자 재검수: HOLD.** `jjokji_medium_plus_outline.webp`만 승인 정본이며 #370의 자동 후처리 결과는 사용자 미채택. 새 원본에 #370 자동 보정을 기본 적용하지 않는다. 원본→중간본 생성의 동일 품질 재현 및 사용자 승인 전에는 실험 후보로만 사용한다. 이미 채택된 모션은 변경하지 않는다.

- 승인 파일 SHA-256: `0f257e288432a2a727c65f76ec98284d220284004f6de159a6356e20cc8e005d` (`jjokji_medium_plus_outline.webp`). 원본 GIF SHA-256 `3cfd971a68d4ee5b8a1bf2bca6028b41f3b7d1a65415b925c8e0c4190d780aa3`.
- 복원 입력 medium SHA-256 `bf6473bcba39c65d51b61e799d98801f8e2c74dce44abfa372d4658bb27030e3`; strong SHA-256 `8bc845b5f96577f741617ff48957120f020c3c4f9440e92563c45f3651b0aabd`.
- `blend.py` (tested blob `c55608d95038968097086dd0c9d8c32066804c93`): premultiplied 70:30, 29/29 frames, 360×640, 2900ms, loop preserved, lossless readback. 승인본과 가시 영역 합집합 전수 1,787,128 픽셀 중 1,777,725 일치(99.4738%), 나머지 채널 최대 절대 차이 1. 중간 파일은 사용자 보관, 저장소 fixture 아님.
- 이 결과는 최종 합성 단계 복원 증거일 뿐 원본에서 중간본을 생성하는 자동 파이프라인 및 다른 캐릭터의 합격 증거가 아니다. #370 기준 픽셀 수 비교를 품질 승인으로 사용 금지. 자동 적용은 별도 사용자 승인까지 HOLD.

## 원본 직접 복원 후보 — 2026-12-14
- 사용자가 `jjokji_blend_verified.webp`의 시각 품질을 채택했다. 이를 비교 기준으로 삼아 `recover.py`를 개발했다. 이 신규 자동 출력은 아직 미채택이다.
- 실제 원본 `1000098721.gif`에 `python scripts/recover.py input.gif candidate.webp --key-rgb 8 154 16` 실행. 360×640, 29개 프레임 각 100ms, loop=0, lossless visible RGBA와 alpha readback 검증 통과. 실행 파일 blob `1daeb55129e0f7f05a4b67a05bd767e358e74a1f` GitHub 일치. 결과 SHA-256 `08c3138cbd9bac8f7858550eb79c1102b9fcce430940e560c6e7b9867c5675c5`.
- 외곽 오차: 프레임별 가시 영역 합집합 중 어느 한쪽이라도 alpha<255인 픽셀에서 검정/흰색 합성 RGB 절대차 평균(0–255)을 계산하고 29프레임 평균. 미채택 #370: 30.23, 신규 후보: 6.58 (78.2% 감소). 전체 가시 영역 동일 지표 2.757→0.824. 동일 픽셀 재현을 주장하지 않는다. 실제 프레임 14의 밝고 어두운 배경 머리 확대를 비교했다. 다른 캐릭터/키색, 시간축 재생 및 사용자 시각 검수는 미결. 수동 후보만 허용하며 자동 적용 HOLD 유지.

## 보리 승인 최종 alpha-only 단계 — 2026-12-14
- 사용자 채택 `bori_air_noise_clean.webp`. 입력 `bori_stabilized_candidate.webp` SHA-256 `55fedf105e897d0e1b5a9405d7d8d68961c8e1ebc71bc79721337ccca97946d9`. 사용자 파일이며 저장소 fixture 아님.
- 실제 실행: `python scripts/air_noise.py bori_stabilized_candidate.webp bori_skill_verified.webp`. 코드 blob `a605be7441dbe8f2eb02a32b00b486251d0e4809`. 출력 및 승인본 SHA-256 동일: `b5dbe8ed8be171871d15ce059f2cfac4815efea95c05564517a50fa99418dd7d`. 29개 전체 decoded RGBA 프레임 배열과 duration 일치. 360×640, 29×100ms, loop=0, lossless verification true. 11,466 제거, 11,485 alpha 변경, 2px 초과 저알파 4,693→0. alpha≥128 RGBA와 남은 RGB 불변.
- 최종 후처리 단계 승인. 원본 GIF→시간축 안정화 중간본의 자동화 코드 및 다른 캐릭터 일반화는 별도 검증 필요. 기존 승인본은 불변. #370 미채택 경로 HOLD 유지.
