# Remaster v13 아트 인수 자료

2026-12-07 기준 `Ssuuks/Webpages`의 `main` 커밋 `1bd6d23ad02f3dda2ebf9d4067eb372a74f07f73` 루트에 있던 `remaster_v13_pack_01.zip`~`remaster_v13_pack_08.zip`을 보존한 인수 디렉터리다. 원본 ZIP의 내부 경로를 `v13/` 아래에 그대로 풀었으며, 제작 원본·파생 시험 이미지·참고/기각 이미지·내부 제작 기록을 수정하지 않았다.

## 파일

- [`NEXT_SESSION.md`](NEXT_SESSION.md): 대화 이력 없이 다음 아트 세션을 시작할 작업 순서, 이미지 경로, 규격, 완료 게이트.
- [`PROGRESS.md`](PROGRESS.md): v13까지의 제작 상태와 이번 인수 검증 결과.
- [`MANIFEST.json`](MANIFEST.json): ZIP별 SHA-256 및 Git blob, 192개 파일별 원본 ZIP/경로, 크기, CRC-32, SHA-256.
- [`v13/README.md`](v13/README.md): pack 01에 담긴 원본 제작 기록. v01부터 v13까지의 진행 및 미완료 상태를 보존한다.
- [`v13/manifest.json`](v13/manifest.json): pack 06에 담긴 원본 제작 manifest. 별도 편집 없이 보존했다.
- `v13/allies/`, `v13/enemies/`, `v13/heroines/`, `v13/regions/`: 원본, 정리된 격자, 축소/밀도 시험, 프리뷰 및 지역 재료.
- `v13/reference-only/`: 기각 또는 참고 전용으로 기록된 후보. 제작 이력을 보존하기 위해 삭제하거나 채택 자산으로 재분류하지 않았다.

## 범위와 상태

8개 ZIP은 모두 CRC 무결성 검사를 통과했다. 내부 파일은 pack별 35, 13, 17, 18, 31, 5, 20, 53개로 총 192개다. 추출 후 경로와 SHA-256을 원본 구성원과 대조했고 누락·중복·경로 충돌은 없다. 상세 결과는 `MANIFEST.json`에 있다.

이 디렉터리는 **후보 자료와 제작 기록의 보관본**이다. 원본 제작 기록에 적힌 대로, 축소 시험이나 후보 격자는 게임 반영·프레임 순서·발/총구 앵커·팔레트·애니메이션 검증 완료를 뜻하지 않는다. 실사용 에셋과 게임 코드는 건드리지 않았다. 다음 세션은 먼저 [`ART_REVIEW.md`](../../work/gpt/ART_REVIEW.md) 및 [`G11.md`](../../work/gpt/G11.md)의 AR0 감사부터 이어간다.
