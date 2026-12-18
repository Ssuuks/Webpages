# BG3 영웅 전투 도트 양산 절차 (V1, 보리 파일럿)

> 지시서: "BG3 영웅 전투 도트 양산 지시서 V1" (2026-12-18). 기준 원화: PR #531 승인 SD 정본(ce82f59).
> 이 문서는 절차와 도구 사용법이다. 승인은 사용자 검수로만 하며, 보리 승인 전에는 다른 영웅을 시작하지 않는다.

## 1. 한 영웅을 만드는 순서

| 단계 | 하는 일 | 자동/수작업 | 명령·파일 |
|---|---|---|---|
| 0 | #531 manifest에서 원화 3장(front-neutral, front-action, rear-advance 4×2) 경로·SHA-256 확인. 다르면 중단 | 자동 | `herodot.py verify <id>` |
| 1 | 자동 1차 변환: 모자 폭 기준 같은 배율·같은 발 기준점으로 64×64 팔레트 투영 | 자동(참고용) | `herodot.py rough <id>` → `auto/auto-pass.json` |
| 2 | 팔레트 정하기(주요 색마다 어두움·기본·밝음 + 진한 유채색 외곽선) | 수작업 | `heroes/<id>/art.py` `PALETTE` |
| 3 | 4방향 정지 포즈: DOWN(정면 공격 원화), UP(후면 원화에서 추출), LEFT/RIGHT(추론, 단순 반전 금지) | 수작업 | `art.py` `views()` |
| 4 | 4방향 나란히 자체 검토(비례·머리·장비 크기·축·앵커) | 수작업 검토 | `02-four-direction.png` |
| 5 | 후면 전진 8프레임: manifest `rectsPxHalfOpen`·`playbackOrder`·`fps` 그대로. 공통 배율·공통 앵커, 프레임별 재배율 금지 | 수작업 | `art.py` `rear()` |
| 6 | 프레임별 총구 좌표 기록 | 수작업(art.py) + 자동 기록 | `metadata.json` |
| 7 | 빌드: 마스터 PNG, 엔진 모듈(15칸), 메타데이터 | 자동 | `herodot.py build <id>` |
| 8 | 검수판·GIF·크기 비교 | 자동 | `herodot.py review <id>` |
| 9 | 자동 검증 | 자동 | `herodot.py validate <id>` → `validation.json` |
| 10 | 엔진 연결(해당 영웅만), 실제 전투 캡처 | 수작업 연결 + CI 캡처 | `bg3-source.js` `productBattleSheets`, `squad-hero-dot-preview` |

`python3 squad/tools/hero-dot/herodot.py all <id>`는 0·1·7·8·9를 한 번에 돌린다. 필요한 것은 Python 3, numpy, Pillow뿐이다.

## 2. 영웅마다 다른 것과 공통인 것

- **영웅별(`heroes/<id>/`)**: `hero.json`(엔진 시트 이름, 슬롯 배치, 자동 1차 배율 기준, 원화 없는 슬롯 메모), `art.py`(팔레트, 픽셀, 총구 규칙). 보리의 자세·총구 규칙(위로 향한 기관단총 윗면 중앙)을 다른 영웅에 쓰지 않는다. 무기가 없는 영웅(모루 권투 글러브 등)은 총구 대신 타격점 없음(null)으로 둔다.
- **공통(`core.py`, `rough.py`, `review.py`, `validate.py`)**: 원화 확인, 자동 1차, 검수판, 검증. 원화 목록·후면 사각형·재생 순서·fps는 항상 #531 manifest에서 읽는다.
- **엔진 규격(공통)**: 마스터 64×64, 발 앵커 (32,62). 엔진 셀 66×66, 앵커 (33,63), 1px 투명 여백, `bg3-hero64`, HD3 s=3(66px 셀을 3배 버퍼에 1:1로 찍는다 — 그림을 키우지 않는다). 알파 0/255.
- **엔진 슬롯(15칸, `FRAMES.hero`)**: walk 0–7(후면 전진 8F), idle 8–9, ko 10, cast 11–12, look 13, blink 14. 원화가 없는 슬롯은 기존 포즈를 재사용하고 `hero.json` `slotNotes`에 적는다.

## 3. 자동 검증 항목 (`validate.py`)

canon SHA-256 · 셀 크기·프레임 수 · 팔레트(알 수 없는 색 없음) · 여백·알파 · 발 접지(가장 아래 줄 61–62) · 잘림·옆 셀 침범 · 중복 프레임 · 재생 순서 · 좌우 흔들림(상체 중심 x 변화 ≤1px) · 프레임별 재배율 없음(머리 폭 동일) · 총구 일관성(총 위, x 고정, y 변화 ≤2px) · 슬롯별 총구.
기존 전투·회복 유지는 단위 테스트(`squad/tests/ar-*`, `squad/tests/ar-hero-dot`)와 브라우저 캡처(`squad/tests/hero-dot/browser.py`)로 본다. 정체성·가독성은 사람이 검수판으로 본다 — 규격 통과가 그림 품질을 뜻하지 않는다.

## 4. 자동과 수작업의 경계

- 자동 1차 변환은 위치 참고용이다. 원화가 규칙적인 픽셀 격자가 없는 AI 의사 픽셀화라 축소·필터·감색만으로는 머리카락과 산호색 옷, 피부와 상아색 옷이 섞인다. 보리 기준 최종 도트와 자동 1차의 픽셀 차이: 정면 1,289/1,638, 후면 F1 1,119/1,430(`auto/diff-stats.json`).
- 최종 픽셀은 모두 `art.py`에 손으로 찍는다. 좌우 측면은 100% 수작업(원화 없음).
- 엔진 데이터·검수판·검증은 모두 자동 생성이며, CI가 다시 빌드해 커밋된 엔진 데이터와 같은지 확인한다.

## 5. 엔진 연결 원칙

- 해당 영웅 시트만 `productBattleSheets`에 넣는다. 전투 계산·이동·공격 주기·피해·사거리·스킬·성장·대형·카메라·다른 영웅·병사·VN·마을은 건드리지 않는다.
- 렌더러는 HD3 영웅 시트의 `walkFPS`와 `aimMuzzles`를 그대로 쓴다(`render.js` drawHero의 `aim`이 본편 HD3에서도 켜진다 — PR #533과 같은 한 줄).
- 비교: Test Lab `?heroDot=0`은 기존 절차 도트, 기본은 새 도트. `?pilot=1&heroDot=1`은 파일럿 렌더러에서 새 도트.

## 6. 다음 영웅으로 넓힐 때

1. 보리 승인 후에만 시작한다. 2. `heroes/<id>/hero.json`을 보리 것을 본떠 만들고 `capWidthSrc`를 그 영웅 원화에서 잰다. 3. `rough` → `art.py` 수작업 → `all`. 4. `productBattleSheets`에 그 영웅만 추가하고 `squad/tests/ar-hero-dot`에 같은 검사를 넣는다. 5. 영웅별 무기·타격 방식에 맞는 총구(또는 null)를 정한다.
