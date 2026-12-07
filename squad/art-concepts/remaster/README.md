# Phase 1 리마스터 후보 — v04 저장소 축소본 (2026-12-07)

사용자 승인: ART_REVIEW/G11의 기존 구조 유지·고품질 이미지 도트 리마스터 및 귀여운 SD 좀비. 이 디렉터리는 독립 아트 후보이며 실사용 assets가 아니다. 엔진·PLAN·캐시 변경 없음.

## 등록된 PNG (Git blob SHA 검증)
| ID | 파일 | 전체 픽셀 | 셀/목표 프레임 |
|---|---|---|---|
| soldier | [PNG](allies/soldier/soldier-size-test-indexed-v01.png) | 42×28 | 14×14, 6 |
| sq10 | [PNG](allies/sq10/sq10-size-test-indexed-v04.png) | 54×36 | 18×18, 6 |
| sq100 | [PNG](allies/sq100/sq100-size-test-indexed-v04.png) | 66×44 | 22×22, 6 |
| sq1000 | [PNG](allies/sq1000/sq1000-size-test-indexed-v04.png) | 90×44 | 30×22, 6 |
| hero_mungchi | [PNG](heroines/hero_mungchi/hero_mungchi-size-test-indexed-v04.png) | 90×66 | 18×22, 15 (5×3) |
| grunt | [PNG](enemies/grunt/grunt-size-test-indexed-v04.png) | 42×30 | 14×15, 6 |
| runner | [PNG](enemies/runner/runner-size-test-indexed-v04.png) | 42×30 | 14×15, 6 |
| spit | [PNG](enemies/spit/spit-size-test-indexed-v04.png) | 42×30 | 14×15, 5 (빈 셀 포함) |
| brute | [PNG](enemies/brute/brute-size-test-indexed-v04.png) | 60×66 | 30×33, 4 (2×2) |
| sand-pass road | [PNG](regions/sand-pass/sand-pass-road-repeat-test-indexed-v03.png) | 16×16 | 반복 텍스처 후보 |

모든 PNG는 실제 이미지 생성 원본의 축소 시험본을 16색 인덱스 PNG로 변환한 파생물이다. 각 시트는 외곽선 포함. 병력/일반 적은 3×2 행 우선(거구/뭉치 예외). 기존 논리 해상도에서 디테일 손실이 커서 이 파일들을 최종 아트로 채택하지 않는다. 뭉치 외형, 발/총구 앵커, 프레임 의미, 투명도/팔레트, 전차 비율, 질주형의 의미색·먼지, 독침형 예고 자세, 거구형 동작 모두 추가 검증 필요. 자동 변환에서 이중 외곽선 주의. 기존 게임에서 FPS, 충돌, 캐시, 동작은 미검증.

## 미등록 원본
채팅의 phase1_remaster_candidates_v03.zip에 원본, 정규화 시트, 2배 픽셀 밀도 비교, 환경·소품 후보, manifest.json과 제작 이력이 보존되어 있다. 이번 PR에 그 ZIP 또는 고해상도 원본 전체가 업로드된 것은 아니다. 종합 보드의 완료/업로드 표시는 사실로 취급하지 않는다.

## 후속
원본과 2배 시트를 확보한 구현 세션에서 AR0~2 기준 동일 상태 실제 화면 비교 및 채택. 모래 고개 독립 배경 레이어와 소품 정제는 계속 필요. 기존 엔진 작업과 별도로 유지.
