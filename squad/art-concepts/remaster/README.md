# Remaster v13 아트 인수 자료

2026-12-07 기준 숫자부대 돌격의 그래픽 리마스터 후보 자산 보관 디렉터리다.

사용자 승인 방향은 ART_REVIEW/G11의 기존 구조 유지, 고품질 이미지 도트 리마스터, 기존 마을·전투 캐릭터 일체화 및 귀여운 SD 좀비다.

이 디렉터리의 모든 자산은 제작 후보이며 실사용 에셋이 아니다.

## 1. v13 전체 원본

`Ssuuks/Webpages`의 main 커밋 `1bd6d23ad02f3dda2ebf9d4067eb372a74f07f73` 루트에 업로드된 `remaster_v13_pack_01.zip`~`remaster_v13_pack_08.zip`을 인수했다.

원본 ZIP의 내부 경로를 `v13/` 아래에 그대로 풀었으며, 제작 원본·파생 시험 이미지·참고 및 기각 이미지·내부 제작 기록을 수정하지 않았다.

### 파일 및 디렉터리

- [NEXT_SESSION.md](NEXT_SESSION.md): 다음 아트 세션의 목표, 제작 경과, 미완료 작업, 우선순위, 참조 이미지 및 제작 규격.
- [PROGRESS.md](PROGRESS.md): v13까지의 제작 상태와 인수 검증 결과.
- [MANIFEST.json](MANIFEST.json): ZIP별 SHA-256 및 Git blob, 192개 파일별 원본 ZIP/경로, 크기, CRC-32, SHA-256.
- [v13/README.md](v13/README.md): v01부터 v13까지의 원본 제작 기록.
- [v13/manifest.json](v13/manifest.json): 원본 제작 manifest.
- `v13/allies/`: 병력 및 특수병과 후보.
- `v13/enemies/`: 좀비 및 적군 후보.
- `v13/heroines/`: 동료 9명의 디자인 및 애니메이션 후보.
- `v13/regions/`: 지역 환경 및 소품 후보.
- `v13/reference-only/`: 기각 또는 참고 전용 자료.

### 인수 검증 결과

8개 ZIP은 모두 CRC 무결성 검사를 통과했다. 내부 파일은 pack별 35, 13, 17, 18, 31, 5, 20, 53개로 총 192개다.

추출 후 경로와 SHA-256을 원본 구성원과 대조했으며 누락·중복·경로 충돌은 없다. 상세 결과는 MANIFEST.json에 있다.

## 2. 기존 Phase 1 v04 저장소 축소본

v13 전체 원본을 인수하기 전에 별도로 등록했던 16색 인덱스 PNG 시험본이다.

기존 파일과 경로를 유지하며 v13 원본과의 비교 및 기술적 검증 자료로 활용한다.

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

모든 PNG는 실제 이미지 생성 원본의 축소 시험본을 16색 인덱스 PNG로 변환한 파생물이며 Git blob SHA 검증을 거쳤다.

각 시트는 외곽선을 포함한다. 병력 및 일반 적은 3×2 행 우선 배열이며 거구와 뭉치는 예외다.

기존 논리 해상도에서 디테일 손실이 크므로 최종 아트로 채택하지 않는다.

뭉치 외형, 발·총구 앵커, 프레임 의미, 투명도 및 팔레트, 전차 비율, 질주형의 의미색·먼지, 독침형 예고 자세, 거구형 동작은 추가 검증이 필요하다. 자동 변환 시 이중 외곽선에 주의한다.

이 10개 축소본은 v13 인수 파일 192개와 별도로 관리한다.

## 3. 자산 관리 원칙

- v13 원본 및 제작 기록을 후속 아트 제작의 기준으로 삼는다.
- 기존 v04 축소본은 기술적 비교 및 제작 이력으로 보존한다.
- 기존 우수 자산을 불필요하게 재제작하지 않는다.
- 신규 제작물은 v14 이후 증분 단위로 축적한다.
- 이미지 원본, 파생본, 참고 시안, 기각 자료, 실사용 에셋을 구분한다.
- 실제 게임 적용 및 검증 전에는 최종 채택 상태로 표시하지 않는다.
- 기존 게임 구조, 엔진, PLAN 및 캐시 계약을 유지한다.

## 4. 다음 세션

공통 설계 기준:

- [ART_REVIEW.md](../../work/gpt/ART_REVIEW.md)
- [G11.md](../../work/gpt/G11.md)

ChatGPT 아트 제작은 [작업판](work/README.md)에서 ID 하나를 선택해 독립 지시서로 진행한다. [NEXT_SESSION.md](NEXT_SESSION.md)는 관리 세션의 시작점이며 생성 프롬프트가 아니다. [ART_PLAN.md](ART_PLAN.md)와 [PACKAGING.md](PACKAGING.md)는 관리·검수 전용이다.

Codex UX 구현 및 검증 세션은 AR0~AR7의 구현 로드맵에 따라 변환, 실제 화면 검증, 성능 측정 및 게임 적용을 수행한다.

두 작업은 역할을 구분하여 진행한다.

## 5. 검증 범위

현재까지는 후보 이미지 제작, 원본 보존, 축소 시험 및 파일 무결성 검증이 완료된 상태다.

실제 게임에서의 프레임 계약, 팔레트, 앵커, 애니메이션, 충돌, FPS, 캐시 및 렌더링 검증은 별도 작업으로 남아 있다.

게임 코드 및 실사용 에셋은 변경하지 않았다.
