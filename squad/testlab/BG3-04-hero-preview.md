# BG3-04 영웅 HD3 후보

## 범위

- 범용 BG3 프리뷰만 추가. 플레이·전투 저장·캐릭터 해금·히트박스·편성·연출 위치와 기존 판정은 건드리지 않는다.
- 기준: `db46bd6c383990ab4cc206d1413d39ea4a761470` (#473 머지).
- 원화는 현행 Clean 제작 manifest를 따르고 원본을 변경하지 않는다. AR hero ID 9개만 연결한다. 으뜸·딸깍처럼 현 레벨에서 실제 전투 아이디 없는 캐릭터는 임의 해금/등록하지 않는다.
- 대표 보병 기준에 맞춰 후면 8포즈를 새 이미지로 제작했다. 그린키 제외 → body/foot anchor 및 같은 척도 → 개별 팔레트/픽셀 매트릭스. 54×66 HD 픽셀(18×22 논리 픽셀), KO 54×48(18×16); 발 anchor (27,63 / KO 27,45). 배율 3 외 고정 전투 배율을 변경하지 않는다. 보행 재생 10 FPS. 9인 모두 보행 8 + 대기 2 + KO 1 + 시전 2 + 시선/눈 깜박임 2, 총 135개 새 프레임. 쪽지·이슬의 원본 공중 강조 요소는 분리하여 인물 실루엣만 사용하고, 기존 전투 VFX를 유지한다. 원본 이미지 해시는 매트릭스 데이터에 남긴다.
- P01 정식 렌더러를 바꾸지 않고 기존 `hdSheetSource`, atlas 캐시와 `drawHero` 사용. UI/연출 후보만이며 ART-DELIVERY binding, SW, 제품 셸을 고치지 않는다.

## 직접 확인

`squad/testlab/index.html?pilot=1&bg3Heroes=1&hero=mungchi&troops=11&hold=1`  
Hero: `mungchi`/뭉치, `fox`/모루, `bori`/보리, `nabi`/나비, `penguin`/방울, `cat`/쪽지, `sprite`/이슬, `newt`/영차, `puppy`/짤랑.

비교: `bg3Heroes=0`, 1명은 도트와 포즈에 집중, 11명은 기존 대열에서 가려지는 정도 확인. 작아지는 것이 아니라 기존 배치에서 병사와 겹쳐 모자나 몸통 일부가 가려진다. 재배치·후속 UX는 이 후보와 분리한다.

## 재현

`squad/tools/bg3-hero-normalize.py` (Pillow·NumPy·SciPy)에 원본 시트와 출력 접두어를 지정한다. 보행과 행동의 원본 해시·프레임 순서는 매트릭스 헤더에 포함. 행동 7포즈는 보행의 `sourceScale`과 같은 배율을 사용한다. 원본 4×2는 작업층, 검수 8×1은 엔진 논리 크기로 정규화한 결과다.

## 검증

`node --test squad/tests/ar-bg3/unit.mjs squad/tests/ar-bg3/hero-unit.mjs`

Chromium Test Lab, 390×844·360×640·320×568. L1 실제 전투 엔진, 기존 보병 pilot/hero pilot 사이 동일 tick BR projection 비교. 로컬 테스트 및 아틀라스 확인은 제품 적용이나 기기 성능 판정이 아니다. 손 입력·Galaxy 실기기·분대 후열 가독성 개선은 범위 외.
