# TL01 — 숫자부대 돌격 개발자 검수 환경
사용자 2026-12-15 승인. 별도 페이지에서 즉시 검수하며 제품 기능을 복제하지 않는다.

- `/squad/testlab/`: 실제 G01 레벨과 BR/L2 전투 세션, campaign-view, render. C1 1~115, 병력·화력·무기·탄·영웅·지원·특수병, 단독 상황, 배속, 봇, 일시정지/1틱, 충돌 표시, 조건 URL. 단독 상황의 배치는 검수용 입력일 뿐 제품 수치나 SSOT를 고치지 않는다.
- 마을은 [첫 마을 체험](town.html)에서 P01 정착을 마친 메모리 저장으로 제품을 실행한다. 새로고침하면 초기화된다. [VD04](../vd04-preview.html)는 기존 V1~V4 지도 레이어 검수용이다.
- `/squad/testlab/vn.html`: 제품 index의 장면 UI·CSS와 `storyview.play(...,{replay:true})`를 재사용한다. `scenePresentationList(appCatalog)`에서 선택 목록을 자동 생성해 런타임에 연결된 C1 장면을 제품 렌더러로 재생한다. 저장·점수·제품 `main.js`는 사용하지 않으며 미승인 원고와 미연결 장면은 노출하지 않는다.
- `/squad/testlab/art.html`: ART-DELIVERY.json의 assets 배열 직접 읽기. 원본/1×/2×/4×, 픽셀 필터, 재로드, URL. 미등록 아트·아틀라스 개별 프레임 추출은 후속.
- `/squad/testlab/hd.html` (BT-HD04): 실제 아틀라스로 예전 도트와 지금(고해상도 원본 있는 시트만 HD)을 프레임·먼 단계·변형·접지선으로 비교. 시트는 `pix/hd-sheets.js`(ART-DELIVERY 승인 binding 생성물)와 `pix/art.js` SHEETS에서 자동 발견. 전투 탭의 「고해상도 도트」「저사양 화질」은 실제 전투에서 즉시 전환(섞인 부대·원근·많은 적 확인용).
- `/squad/testlab/sprites.html` (BT-S03): 전투 스프라이트 제작 표준(`art-concepts/battle/sprite-standard/`) 검수. 시트·프레임·동작·fps·접지·총구·관절은 표준 `manifest.json`에서 자동 발견(ID 목록 없음). 전 프레임(칸·접지선·anchor·총구·뼈대), 실제 아틀라스(createAtlas HD 경로)로 예전 도트·지금 제품·표준 정속·표준 ×0.25 나란히 재생, 한 프레임 넘기기, 확대, 밝은/어두운 바탕, 고화질/저사양. 전투 탭 「표준 스프라이트」(`?std=1`)는 표준을 실제 전투에 겹쳐 그린다(Test Lab 안에서만, 제품 저장·binding 불변).

## UX 시각 기준 (독립 fixture)
- [#445 실행 코드 레퍼런스](ux-reference.html#stage), [성장](ux-reference.html#growth), [V1 Pilot](ux-reference.html#village), [수비대 밀도](ux-reference.html?guard=1#village). [사용 계약](../work/product-design/ux-reference/README.md). 승인 시안 기반 표현 예제이며 제품 엔진/저장과 격리. 실제 마을 검증은 기존 town.html 및 제품 경로로 수행. QA-08 실제 제품 before/after 비교 필수.

## 안전 경계
별도 페이지와 메모리 전투 세션; app.boot/dispatch, main.js, IndexedDB/LocalStorage/세이브/보상 정산, SW 등록 없음. 메인 제품 파일 수정 없음. 제품 SW가 이미 설치된 브라우저에서는 scope에 포함될 수 있으므로 온라인에서 최신 파일을 확인한다. 실제 저장 격리 브라우저 증거는 독립검증 필수. 개발 도구는 GitHub Pages 공개 경로이므로 출시 시 접근/배포 정책 별도 결정(비밀 보호 수단 아님).

## 인수 게이트
`node --test squad/tests/ar-testlab/unit.mjs`에서 입력·레벨 캐시 격리·6개 실제 세션 반복·등록 ID admission 검증. 브라우저 390×844에서 각 페이지 로드, 전투 실행/정지/재시작/게이트·적·보스 표시, V1~4, 실제 장면 재생/닫기, 정본 이미지 표시·확대, URL 재현, 일반 게임 저장 전후 동일 여부를 확인한다. 실패 시 HOLD. 성장/경제·방어전·전체 UI 갤러리, 보스 개별 패턴 강제 발동·무적·실시간 적 삽입은 후속 TL02. 신규 런타임 명령을 추가하거나 제품 규칙을 변경하지 않는다.

## TL-CONTRACT — 자동 연동 공통 개발 계약 (2026-12-15 사용자 승인)
**목표: 기존 규칙 유형으로 콘텐츠를 추가할 때 Test Lab 전용 코드·목록·등록 작업 0건.** Test Lab은 제품 엔진의 개발용 진입점이며 새 콘텐츠 원장이 아니다.

| 영역 | 자동 발견 원본 | 현재 범위 / 완료 조건 |
|---|---|---|
| 전투 레벨 | c1.js C1_LEVELS, core.prepareLevel | 새 C1 레벨은 제품 생성기에서 실제 실행 |
| 적·영웅·지원·특수병 | createProductBattleContent().battle.list(namespace) | 전체 등록 ID 표시. 제품 로스터 미연결 항목은 이유 표시 및 선택 금지; 제품 연결이 완료되면 자동 활성화 |
| 무기·탄 효과 | productBindings의 weapon:/ammo: | 모든 binding을 제품 projectWeaponModifiers 및 실제 세션 admission으로 자동 시험. 진화 등 아직 미지원 입력 축은 TL02 |
| 스킬 | 실제 영웅/특수병 키트 | 기존 키트에 연결된 새 스킬은 같은 제품 런타임을 통해 실행. 개별 스킬 강제 발동 UI는 별도 |
| 서사 | story.js SCENES와 storyview replay | 런타임에 등록된 장면 자동 노출. 새 원고만 작성하고 미이행인 것은 런타임 장면으로 가장하지 않음 |
| 어셋 | ART-DELIVERY.json assets | 등록된 지원 이미지 파일 자동 노출; 상태/파일 실패 표시. 실제 제품 바인딩 여부와 파일 열람은 구분 |
| 마을·성장·경제·UI | 제품 시설/건물/성장/화면 정의와 query/command | VD06 첫 마을에서 제품 화면과 명령을 사용한다. TL02 및 이후 유형별 범용 어댑터 1회 구축, 이후 ID별 연결 금지 |

### 신규 기능 PR의 공통 인수
1. 기존 유형의 콘텐츠·수치·어셋 추가는 소유 SSOT와 필요한 제품 binding만 변경한다. testlab에 별도 ID 목록/전용 분기/복제 수치/임의 등록을 만들지 않는다.
2. 새 규칙 유형·화면 유형이 꼭 필요한 경우 해당 기능 PR에서 기존 범용 검수 경로 재사용 가능성을 확인한다. 불가능하면 그 유형의 어댑터를 한 번만 만들거나 담당/후속 작업을 명시한다. 콘텐츠별 어댑터를 금지한다.
3. 테스트는 현행 카탈로그를 순회하여 등록 목록 누락·중복 및 제품 admission을 검출한다. 새 정의에 대응해 시험 ID를 수동 추가하는 구조는 피한다. 미연결 항목을 숨기거나 실행 성공으로 표시하지 않는다.
4. 제품 저장 격리 및 실제 렌더러/엔진 재사용은 계속 필수다. 신규 미지원 유형은 공통 계약의 예외로 명시한다. TL02 미구현 범위는 출시 기능 완료로 간주하지 않는다.

## TL01-FIX — 제품 마을 및 전투 진입
모든 Test Lab 탭의 마을 링크는 실제 제품 UI를 메모리 저장으로 실행하는 town.html로 통일한다. VD04는 지도 어셋 별도 검수 링크다. 전투는 최초 진입 시 기본 조건으로 즉시 실행하며 조작 버튼·초기화 상태를 캔버스 위에 둔다(모바일 스크롤 필요 없음). 모듈/렌더러 초기화 오류를 표시하고 10초 이상 준비 지연 시 기본 도트·저사양 재진입 링크를 표시한다. 실제 사용자 환경의 재현 원인은 아직 미확정이며 배포 브라우저 검증 필요.

## BG3-01 — 코드 기반 그래픽 계승
- [제품 비교 경로](index.html?hold=1) / [BG3-01 코드 기반](index.html?bg3=1&hold=1). 동일 조건 URL에서 `bg3`만 바꾼 뒤 시작 일시정지 및 1틱으로 동일 계산 상태를 비교한다. `bg3=1`은 승인 PNG HD 시트와 환경 소스를 주입하지 않으며, 기존 procedural atlas 경로를 명시적으로 선택한다. 제품 기본 렌더러 및 저장 경로는 그대로다. 초상화/컷인 등은 기존 표현 계층을 보존한다.
- 새 엔진을 복제하지 않는다. `946a562`와 현재 기준 `38be87f`의 `view.js` 및 `pix/raster.js` blob SHA가 동일하며 현행 `render.js`의 카메라/레이어/애니메이션과 `pix/atlas.js`의 코드 도트 굽기·캐시를 재사용한다. 과거 formation/보스/전투 계산 코드는 이관하지 않는다.
- BG3-01은 기존 코드 도트 기반선(1×/2× 버퍼)이며 HD3 도트 품질이나 3× 성능을 주장하지 않는다. BG3-02에서 코드 생성 HD3 소스와 대표 보병을 검증한다. `window.__bg3Lab()`은 Test Lab 전용 분리 snapshot을 제공한다. `squad-bg3-preview`는 동일 tick의 BR projection 비교 및 실제 canvas 캡처를 생성한다.
