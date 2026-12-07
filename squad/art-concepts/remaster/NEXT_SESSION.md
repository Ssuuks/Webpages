# 다음 아트 세션 시작 노트

이 파일만 읽어도 리마스터 후보와 남은 일을 파악하도록 정리했다. **현재 묶음은 후보 인수 자료이며, 게임 반영이나 채택을 승인하는 체크리스트가 아니다.** 새 세션은 최신 저장소와 열린 PR을 먼저 대조하고, 실제 검수에서 필요한 작업만 진행한다.

## 세션 시작 전 읽을 자료

1. 저장소 루트 `AGENTS.md`, `squad/PLAN.md`의 역할/작업판/UX 지침, `squad/work/gpt/DECISIONS.md`.
2. [`squad/work/gpt/ART_REVIEW.md`](../../work/gpt/ART_REVIEW.md) 전체, 특히 3~7절의 자산 등급·시각 기준·기존 프레임 규격·AR0~AR7 순서.
3. [`squad/work/gpt/G11.md`](../../work/gpt/G11.md) 1~3.5절, 5~8절. AR 번호는 아직 작업판 ID가 아니므로 `X-U5`, `X-U7`, `7-U3`과 열린 PR에 대조한다.
4. [`squad/art-concepts/README.md`](../README.md), 원본 제작 기록 [`v13/README.md`](v13/README.md), 출처 manifest [`v13/manifest.json`](v13/manifest.json), 전체 파일 검증표 [`MANIFEST.json`](MANIFEST.json).
5. 세션에서 현재 `main`을 다시 확인한다. 이 인수 문서의 원본 기준 커밋은 2026-12-07 `1bd6d23ad02f3dda2ebf9d4067eb372a74f07f73`이다. 그 뒤의 PR/머지에서 같은 작업이나 기준이 바뀌었을 수 있다.

## 우선순위 작업 목록

| 순서 | 우선순위/단계 | 작업과 완료 게이트 | 우선 참조 경로 |
|---|---|---|---|
| 1 | **P0 · AR0 감사** | 현재 런타임 시트/코드와 192개 파일을 연결하고 각 파일을 적용됨/후보/미확인/기각 기록으로 분류한다. 기존에 적용된 게이트/병력 숫자 조정을 중복 제작하지 않는다. 후보별 축소판/접촉 시트를 만들고, 실제 코드가 쓰는 현재 시트 및 상태를 기록한다. 390×844 동일 장면의 브라우저 기준 캡처를 확보하고 걷기/공격/피격을 실제 재생해 보지 않은 부분은 `U`로 둔다. | 후보 전체: `squad/art-concepts/remaster/v13/`; 제작 메모: `v13/README.md`; 기존 X-U5 검수: `squad/art-concepts/battle/README.md`, `sand-pass-1-audit-v01.png`, `sand-pass-10-audit-v01.png`, `sand-pass-100-audit-v01.png`, `sand-pass-1000-audit-v01.png`; 스타일 등급: `squad/work/gpt/ART_REVIEW.md` 3절. |
| 2 | **P0 · AR1 대표 변환** | 기존 atlas/문자 격자 계약에 맞춘 오프라인 변환 PoC를 만든다. 원본 → 크롭/알파 정리 → 정수 배율 양자화 → 격자/메타데이터 → 현행 굽기 순서로 비교한다. 대표 자산 soldier, hero_mungchi, grunt 각각에서 정지/걷기 시안과 전체 프레임 매핑, 발·총구 기준점, 외곽선 중복, 팔레트, 실제 표시 크기까지 통과해야 다음 가족으로 늘린다. | soldier: `v13/allies/soldier/soldier-source-v01.png`, `soldier-clean-grid-v01.png`, `soldier-size-test-14x14-v01.png`, `soldier-density2x-test-v01.png`; 뭉치: `v13/heroines/hero_mungchi/hero_mungchi-source-v01.png`, `hero_mungchi-clean-grid-v01.png`, `hero_mungchi-walk-preview-v01.gif`; 기존 디자인 정본: `squad/assets/town/portraits.webp`, `squad/assets/town/town-cast.webp`, `squad/art-src/town/cast.webp`; grunt: `v13/enemies/grunt/grunt-source-v01.png`, `grunt-clean-grid-v01.png`, `grunt-size-test-14x15-v01.png`. |
| 3 | **P0 · AR2 전투 세로 단면** | 같은 시드/전투 상태/카메라/설정으로 모래 고개 전후를 확인한다. 병력 1/10/100/1000, 영웅, 적, 보스, 장애물, 배경, FX, 게이트와 HUD/정산을 한 장면 묶음으로 비교한다. 게이트 부호/숫자 → 위험 예고 → 병력/적 → 효과 → 배경 위계를 지킨다. 실제 화면 비교가 통과한 후보만 채택 후보로 표시한다. | 기존 실화면 기준: `squad/art-concepts/battle/sand-pass-100-comparison-v01.png`, `sand-pass-1000-comparison-v01.png`; 보존 후보: `v13/remaster_v04_review.png`~`remaster_v13_review.png`, `v13/density-comparison.png`, `v13/density-comparison-v02.png`; 환경/소품: `v13/regions/sand-pass/README.md`, `v13/regions/sand-pass/sand-pass-battle-mockup-crop-v03.png`, `v13/regions/sand-pass/v04/sand-pass-env-source-v04.png`. 보드/목업은 엔진 화면 검수 대신 쓸 수 없다. |
| 4 | **P0~P1 · AR3 계열 확장** | 대표 세트 통과 이후 필요한 병력·동료·기본 적만 확장한다. 9인 모두의 디자인 정합성을 초상/마을 SD와 확인하되, 포즈 하나를 전체 애니메이션 완성으로 기록하지 않는다. 새 특수병은 실제 플레이/프레임 검수에서 결손이 확인된 경우만 만든다. | 병력: `v13/allies/sq10/`, `sq100/`, `sq1000/`; 동료: `v13/heroines/`; 기본 적: `v13/enemies/`; 원본 파일별 상태와 제외 사유: `v13/README.md`, `v13/manifest.json`. |
| 5 | **P1 · AR4 환경** | 모래 고개 후보의 실제 레이어/반복/가독성부터 확인하고, 눈보라 기지의 기존 시안을 먼저 실적용 검수한다. 이후 도시→숲→협곡→놀이공원은 지역별 작은 PR로 진행한다. 원경 장식은 도로나 전투 표식으로 오해되지 않게 한다. | 모래 고개: `v13/regions/sand-pass/`, 특히 `v04/`; 기존 눈보라: `squad/art-concepts/regions/README.md`, `snow-base-far-v01.webp`, `snow-base-mid-v01.webp`, `snow-base-props-v01.webp`, `snow-base-preview-v01.png`. |
| 6 | **P1 · AR5/AR6 전투 후반·UI** | B/C로 확인된 보스·장애물·FX만 리워크하고 기존 우수 보스는 유지한다. 이어 공통 토큰/패널/아이콘/정산에서 다음 출격과 성장 보상을 읽기 쉽게 한다. 경고 범위, 충돌, 입력, 프레임 시간, 낮은 품질/흔들림 끔 설정은 그대로 검수한다. | 보스: `squad/art-concepts/battle/parade-boss/README.md`; 현재 HUD/위험/정산: `squad/art-concepts/ux-audit/README.md`, `boss-hud.webp`, `raid-warning.webp`; 후보 기록: `v13/props-review-v03.png`, `v13/size-test-contact-sheet.png`. |
| 7 | **P2 · AR7 마을 성취** | 실제 활성 상태에서 주민/동료/놓은 꾸미기/생활 시설·축제가 보이는지 확인한다. 기존 마을 원화·atlas·SD·초상부터 재사용한다. 새 시설·주민 관리나 비활성 기능의 그림을 만들지 않는다. | 기존 정본: `squad/assets/town/scene-tent.webp`, `scene-steel.webp`, `atlas.webp`, `town-cast.webp`, `portraits.webp`; 적용 화면: `squad/art-concepts/story/first-victory-town-v02.webp`, `squad/work/gpt/G11.md` 1.2절/4절. |

## 제작 규격과 검수 조건

### 전투 캐릭터 시트

- 크기는 논리 셀 기준이다. 기존 규격을 유지하며 프레임 배열을 바꾸지 않는다.
  - soldier **12×12**, 기존 외곽선 뒤 표시 시험 **14×14**, 6프레임: walk 0–3, idle 4–5, 총구 앵커 6개.
  - sq10 **16×16**(외곽 포함 18×18), sq100 **20×20**(22×22), sq1000 **28×20**(30×22); 병력/무기 앵커 및 tier별 실루엣 유지.
  - `hero_<id>` **16×20**, 15프레임: walk 0–3, flutter-walk 4–7, idle 8–9, KO 10, skill 11–12, look 13, blink 14. 뭉치 후보도 원본만으로 계약 통과 처리하지 않는다.
  - grunt/runner는 기존 코드의 셀과 박스를 유지한다. 검토 기준표는 0–3 walk, 4–5 lunge/charge이며 grunt 후보 표시 시험은 14×15.
- 원본은 투명 배경 고정 그리드로 만들고, 논리 셀의 4배 이상 정수 배율을 사용할 수 있다. 프레임별 발 위치/여백을 일정하게 두고, 총구 위치 등은 프레임별 메타데이터로 적는다.
- 생성/가공 지침: `no text, no watermark, no ground disc, no antialiasing at final grid`. 기존 그림에 외곽선이 이미 있으면 렌더러 외곽선을 중복 적용하지 않는다. 같은 광원(좌상단), 계열 팔레트와 의미색을 지키며, 원화의 디테일을 작은 그리드에 무리하게 축소하지 않는다.
- 뭉치는 기존 초상/마을 SD의 귤빛 머리, 남색 장교 모자, 금색 견장, 확성기를 유지한다. 캐릭터 재디자인 금지. grunt는 녹색 피부/기존 위협 신호, runner는 주황 복장, spit은 발광 독침 신호를 유지한다.

### 환경·전투 화면

- 기존 후보 레이어 기준: 원경/중경 각각 384×128 투명 WebP, 소품은 64×64 소스 셀 후보(코드 도트로 옮길 때 기존 소품 격자 ≤16×20 유지), 최종 판단은 390×844 실게임 캡처에서 한다. 모래 고개 후보는 크롭/합성 자료라 독립 타일·반복·엔진 호환을 검증해야 한다.
- 배경은 중저대비, 기존 카메라/도로/충돌 크기를 바꾸지 않는다. 기존 계약인 도로 L* 30–42, 도로/연석 ΔE≥20을 확인하고, 밝은 배경이나 파티클이 파랑·빨강 게이트 및 위험 표식을 가리지 않도록 한다.
- 390×844 비교에서 화면 우선순위는 게이트 부호/숫자 → 위험 예고 → 병력/적 → 효과 → 배경. 기준 시드와 장면에서 변화 전후를 캡처하고, 정지 캡처만으로 움직임/타격감을 확인했다고 하지 않는다.

### 파이프라인·성능

- 후보 원본/프리뷰는 `art-concepts`에 둔다. 채택된 원본은 정식 art-src 경로를 확인한 별도 작업에서 관리한다. 원본 콘셉트를 런타임/오프라인 캐시에 자동 추가하지 않는다.
- 우선 오프라인 변환 도구와 기존 `SHEETS`/atlas 굽기를 사용한다. 신규 런타임 이미지 로더, 전체 렌더러 교체, 해상도 상향은 이번 승인에 포함되지 않는다. 현재 약 190px 버퍼와 기존 LOD/앵커/충돌 계약을 먼저 시험한다.
- 마을 atlas 700 KiB 상한과 전투 atlas 페이지·`lateBakes=0`, 첫 설치/오프라인 캐시 크기를 기록한다. 측정하지 않은 FPS/성능 개선은 보고하지 않는다.
- 실제 채택 전 프레임 누락/셀 겹침/투명 경계/앵커/팔레트/LOD와 기존 시각 테스트를 확인한다. 기존 테스트 기대값을 새 그림에 맞춰 느슨하게 하지 않는다.

## 첫 세션 완료물

첫 후속 세션의 최소 완료는 AR0 결과다: 현재 main 및 열린 작업 대조표, 192개 후보의 상태 분류, 3종 이상 대표 접촉 시트/실화면 링크, 확정된 AR1 시작 세트와 남은 검수 목록. AR1 제작을 시작하더라도 대표 자산에서 계약이 어긋나면 확장 전에 수정하거나 후보 상태로 남긴다. `PLAN.md`와 게임 코드/실사용 자산은 이 자료 인수 작업에서 변경하지 않았다. 작업판 ID가 필요한 구현 단계는 기존 작업판 및 열린 PR에 연결해 진행한다.
