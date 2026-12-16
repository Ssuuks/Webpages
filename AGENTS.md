# AGENTS — 숫자부대 돌격 공통 작업 지침

> **공통 부대 문장:** [디자인 정본](squad/art-concepts/common-emblem/README.md) 적용. 문장이 필요한 신규/수정 아트는 정식·약식 용도 및 원본 참조 규칙을 따른다. 기존 채택/제품 상태는 변경하지 않는다.

모든 도구·역할·신규/이어받기 세션에 적용한다. `travel/`은 별도 사용자 지시 없이 변경하지 않는다. **사람(Ssuuks)은 전달·결정·머지만 한다.** 승인된 일은 자율 수행한다.

**착수 필수:** 최신 main/기준 SHA → [PLAN.md](squad/PLAN.md) 0절 현재 작업판 → 열린 PR/중복 담당 확인 → 해당 작업의 소유 정본만 읽는다. 명시된 사용자 작업/승인 범위가 우선한다. 선행 PR 기반 작업은 정확한 head와 의존성을 고정한다. 현재 최우선은 UX-E 기능 완성 및 실제 제품 통합이며 세부 진척은 PLAN과 해당 작업판에서 관리한다. 완료·비활성·과거 계획은 평소 읽지 않거나 재실행하지 않는다. 세션/끝 보고 규격은 [PLAN §6](squad/PLAN.md#6-세션-운영--사람은-전달--머지--결정만).

## 공통 UX·Asset 개발원칙 — 필수 (2026-12-16 사용자 승인)

**최신 사용자 결정 — 기능 우선, 디자인 후속:** [UX-E/UX-P 기능 우선 실행 계획](squad/work/product-design/UX-FUNCTION-FIRST-PLAN.md)을 먼저 적용한다. UX-E 기능 단계는 기본 HTML/CSS 목업, 실제 엔진 연결 및 기능 완결성에 집중한다. 이미지 생성·미적 품질·최종 배치·QA-08은 UX-P로 이관하며 UX-E의 승인 조건으로 삼지 않는다. UX-E는 기존 U01~03/VD/VN/BT의 기능 계층을 재사용·분리하는 작업 라벨이지 신규 거대 엔진/제품/상태 원장이 아니다. 정상 동작 중인 제품 화면·어셋은 유지한다. 모형 데이터는 격리하고 실제 기능/권위 상태는 기존 query/command로 연결한다. 디자인 단계는 기능을 재작성하지 않는다. 아래 시각 및 어셋 기준은 UX-P/시각 변경 범위에 적용하고 기본 조작성과 기능 검증은 UX-E에서도 유지한다.

화면·입력·UI 어셋·표시를 설계/구현/수정/리뷰하는 모든 에이전트(ChatGPT, Codex, Claude Code 등)는 [UX·Asset Design Standard v1.0](squad/work/product-design/UX-DESIGN-STANDARD.md)를 단일 시각 UX 정본으로 적용한다. 착수 시 변경 화면에 해당하는 규칙과 기존 [UX-R 계획](squad/work/product-design/UX-R-PRODUCT-PLAN.md), [UI Manifest](squad/assets/ui/manifest.json)를 확인한다. 기존 소유권 및 엔진·콘텐츠·저장·아트 승인 계약을 변경하지 않는다.

- 주요 행동은 엄지 접근 가능한 위치, 실제 터치 48×48 CSS px 기본(승인 예외만 44px 하한), 인접 터치 영역 8px 기본, 화면별 주요 CTA·정보 위계·공통 토큰·safe area를 준수한다. 전투/서사/마을은 해당 화면 유형별 예외를 따른다.
- 기존 채택 시안과 어셋 우선. Manifest의 renderMode·slice·contentSafeArea를 준수하고 이미지 비율을 임의 왜곡하지 않는다. 명시된 Slice 후보만 브라우저 검증 후 확장. 적합한 어셋이 있는데 임시 CSS/SVG/이모지로 대체하거나 신규 어셋을 양산하지 않는다. DOM 텍스트와 이미지 표현 분리. 후보 채택·제품 binding은 기존 ART-DELIVERY 절차 준수.
- **시각 품질 P0 (2026-12-16 사용자 결정):** 기존 기능/데이터/채택 원화는 보존하되 기존 저품질 UI/CSS 배치는 보존 대상이 아니다. [#445 실행 가능한 코드 레퍼런스 및 공통 키트](squad/work/product-design/ux-reference/README.md)를 실제 구현 기준으로 먼저 열어 보고 재사용한다. 화면 변경 PR은 승인 시안과 변경 전후 실제 제품 캡처를 같은 해상도에서 비교하고 구도·위계·타이포·간격·어셋 조화·가독성을 별도로 판정한다. 기계적 규격/CI 통과로 시각 품질을 대체하지 않는다. 사용자 승인 수준에 크게 미달하면 HOLD. 30→80은 사용자가 보는 제품 품질이며 구현율이 아니다. 참조 코드는 fixture이고 제품 엔진/수치/데이터를 복제하지 않는다.
- 기존 CSS/HTML/JS 표현 계층과 공통 컴포넌트를 재사용한다. 화면별 임의 토큰/중복 어셋 원장/중복 엔진 신설 금지. 기존 기능 계층의 필요한 분리는 UX-E에서 허용. 기능·판정·경제·저장 변경은 UX 표준의 승인 범위가 아니다.
- 시각 변경 UX-P PR은 규칙 ID·적용 어셋·예외·실제 제품 before/after 캡처 및 관련 검증을 기록한다. UX-E PR은 기능 계획의 실제 입력/명령/상태/결과 증거를 기록한다. 변경 화면의 최종 통합 검수는 320×568/360×640/390×844 기준과 표준 QA를 따른다. P0 미충족/필수 미검증 HOLD, P1 해결 또는 명시적 잔여 승인. 정적 시안·CI만으로 UX 합격을 단정하지 않는다. 초벌 진행과 최종 머지 게이트 구분.
- 기존 화면 전체를 즉시 재작성하지 않는다. 진행 중인 UX-R/VD/VN/BT 작업은 담당자가 변경 범위에서 본 표준을 인수하고, 나머지 미준수는 기존 UX-R 작업판에 순차 반영한다. 30→80 및 P0/P1 원칙 유지.

## 기본 아키텍처 — 필수

**Data-Driven Modular Game Architecture.** [TOBE-ARCHITECTURE.md](squad/work/base-remaster/br-c-functional-analysis/TOBE-ARCHITECTURE.md)가 상세 정본이다. 모든 목표 설계 및 승인된 신규/변경 구현·리뷰에 적용한다.

- 단일 앱의 모듈러 모놀리스, 상속보다 컴포지션. MSA/특정 ECS 프레임워크를 기본 도입하지 않는다.
- 엔진은 공통 규칙/효과 실행기, 서사는 범용 재생기. 콘텐츠는 ID·변수·참조·선언적 조건으로 정의한다. 캐릭터는 스킬 ID를 참조하고 스킬 정의는 효과·수치를 소유하며 엔진이 실행한다.
- 콘텐츠 정의·밸런스·판 내 상태·영구 저장·에셋/표현 분리. 상태 소유권과 command/query/event 경계, 단일 정본을 유지한다.
- 콘텐츠 ID/이름/스테이지 번호별 전용 엔진 분기, 중복 처리 함수, 임의 스크립트/eval 금지 원칙. 검증된 규칙 유형과 변수 조합으로 신규 콘텐츠·수치·에셋을 추가한다.
- 서사는 대사/CG → 시각 변화 → 기존 시스템 데이터·조건·효과 → 독립 기능 순으로 검토. 실질적 새 플레이 가치가 있을 때만 규칙을 추가한다. 기존 재미·검증된 규칙 임의 축소 금지.
- **이관과 복잡도 통제 (2026-12-14 사용자 결정):** 기존 경량 하드코딩의 구현·보정·세부 패턴을 기계적으로 복원하지 않는다. 핵심 게임 규칙·전략적 선택·정체성은 보존하되, 도입 목적이 해소된 보정은 폐지하고 기존 공통 타입/변수 조합으로 단순화한다. 콘텐츠 전용 분기·공격 간 전용 기억·중복 상태·저장 필드 증설을 지양한다. 신규 엔진 primitive는 핵심 플레이 가치와 범용 재사용성이 있고 기존 데이터로 표현 불가할 때만 검토한다. [TOBE §1.1](squad/work/base-remaster/br-c-functional-analysis/TOBE-ARCHITECTURE.md#11-이관-및-복잡도-통제)가 판단 정본. 승인 변경은 기존 oracle/시험 삭제가 아니라 기능 ID별 APPROVED-DIFF와 신규 계약 증거로 기록한다. 의견 없는 안건은 권장안으로 진행하되 중요한 설계 선택은 목적·대안·복잡도·효과를 먼저 보고한다. 저장/정산/결정론/공정한 회피 등 기본 계약은 단순화 명분으로 축소하지 않는다.
- PR과 리뷰에서 책임 분리, 신규 규칙 필요성, ID/조건 무결성, 상태/정산 및 결정론, 공통 규칙으로 새 콘텐츠 실행 가능 여부를 변경 범위에 맞춰 검증한다. 실질적 예외는 사유·대안·영향과 사용자 승인 필요.
- **Test Lab 자동 연동 (2026-12-15 사용자 승인):** [TL-CONTRACT](squad/testlab/README.md#tl-contract--자동-연동-공통-개발-계약-2026-12-15-사용자-승인) 적용. 기존 규칙 유형의 콘텐츠·스킬·어셋 추가 시 개발용 검수 화면의 별도 ID 등록·목록·분기 수정은 0건이어야 한다. 제품 SSOT/카탈로그/런타임에서 동적 발견하고 동일 엔진/렌더러를 사용하며 제품 저장과 완전히 격리한다. 새 규칙/화면 유형의 PR만 범용 검수 어댑터의 재사용/추가/정상 이관 여부를 확인한다. 미연결 항목은 이유를 표시하고 숨기지 않는다. 검수 도구의 미구현 범위를 제품 완료로 오인하지 않는다.

**적용 경계:** 2026-12-11 사용자 결정: 운영 배포판 없음. `main`의 `squad/`가 유일한 활성 제품 개발 경로이며 기존 JavaScript ESM·무빌드 구조를 유지한다(JSDoc/checkJs 등 개발 전용 검증 허용). `squad-v2/` 신설 및 장기 통합 브랜치 불필요; 작업별 PR을 main에 순차 반영한다. #276(`852774c98665797137cc8087a9433403dfa4b3c1`)은 분석 전용 동결 정본으로 머지/개발 금지, #280의 제품 SHA `c8e037a9b3da520f09ee154a573154ffab7cd5df`는 독립 실행 oracle, `squad-next/`는 동결된 선택적 재사용 자산이다. 기존 기능·규칙·검증 기준은 보존하되 파일/함수/상태 구조는 재편하고 대체 완료 코드는 제거한다. 구 저장 마이그레이션·하위호환·병행 운영 불필요; 신규 저장/복구 계약은 유지한다. 구현 착수 및 최종 출시 승인은 별도. [AR 상세 설계](squad/work/base-remaster/br-c-functional-analysis/AR-ARCHITECTURE.md)가 구현 계약 정본이며 이 결정은 과거 #273/#274의 제품 경로 관련 문구보다 우선한다.

## 0. BR4 서사 단일 진입점 — 필수

서사·설정·인물·이벤트·관련 해금/아트/제품 이행·검수는 [BR4-NARRATIVE-INDEX.md](squad/work/base-remaster/BR4-NARRATIVE-INDEX.md)에서 시작한다. 해당 작업의 소유 원본/승인·공개·성장·아트 계약과 WRITING-GUIDE만 따라간다. 이 절은 서사 작업의 일반 제품 경로보다 우선한다.

- 동일 항목의 최신 사용자 승인 및 소유 원본이 정본이다. 구 코드/원화/과거 PR·채팅·archive/는 비교/역사 자료이며 미결·후보를 사실로 승격하지 않는다.
- 소유 원본 한 곳만 수정하고 연관 사건·공개·관계·해금·아트 참조·생성 색인을 같은 PR에서 검수한다. 승인된 대사·맥락·캐릭터성·ID/기존 권리를 보존한다. 신규 설정/실질적 개편은 기존 집필·승인 절차 준수. 생성 색인 직접 편집 금지.
- **아트·에셋 단일 진입점:** [ART-PIPELINE](squad/work/base-remaster/ART-PIPELINE.md) (디렉팅·운영·현재 AP), [ART-DELIVERY.json](squad/art-concepts/ART-DELIVERY.json) (제품 요구·납품·binding SSOT), [ART-LEGACY-MIGRATION.json](squad/art-concepts/ART-LEGACY-MIGRATION.json) (기존 재고 이관 증거), [납품 계약](squad/work/base-remaster/ART-HANDOFF-CONTRACT.md) / [스키마](squad/work/base-remaster/ART-HANDOFF-SCHEMA.json). 먼저 관련 demand/assetKey 및 소유 제작 manifest만 조회한다. 과거 PR 반복 탐색, 재인벤토리화, 중복 에셋맵/SSOT 신설 금지. 개별 제작 manifest는 대표 디자인·후보·원본 이력, ART-DELIVERY만 제품용 승인/연결 정본이다. 대표 디자인 채택 시 기존 관련 demand에 제작 manifest/디자인 참조를 연결하되 기술 규격 미확정이면 READY 승격 금지. 런타임 registry는 승인 데이터의 생성 결과이며 활성 `squad/` 연결은 개발 담당. 개발·설계 모델은 원화·갤러리·Drive 이미지·inline 픽셀/RLE/base64를 직접 컨텍스트에 넣지 않는다. 필요한 metadata만 조회하고 파일 검사·copy/hash/디코딩은 자동화한다. 부족하면 아트 담당에게 요청/HOLD. 직접 시각 검수는 아트 전담 또는 지정된 화면/결함 검증만.
- **아트 저장소·계정:** [ART-PIPELINE의 저장소·계정 운영](squad/work/base-remaster/ART-PIPELINE.md#아트-저장소계정-운영-2026-12-14-전환-정책안)을 단일 정본으로 사용한다. 메인/가족용 Drive에 신규 게임 파일을 쓰지 않는다. 게임 전용 `개인용` 계정과 검증된 프로젝트 루트만 사용하며 전환 중 루트 미확인 시 Drive 쓰기 HOLD(직접 GitHub 등록은 가능). GitHub는 승인 Master/Clean·필수 참조·제품/manifest 정본, Drive는 원본 아카이브 및 전달. 실행·빌드·CI의 Drive 의존 금지. 기존 파일·이력·권한 변경/삭제는 별도 승인.
- **아트 파일 전달:** ImageGen 원본을 GitHub에 직접 등록할 수 없으면 [ART-PIPELINE의 Drive → GitHub 바이너리 전달](squad/work/base-remaster/ART-PIPELINE.md#drive--github-바이너리-전달)을 먼저 실행한다. Drive 원본 업로드 → raw Base64 조회 → GitHub blob/tree/commit → 정확한 commit readback 대조 → 기존 manifest/PR 기록. 미리보기나 텍스트를 바이너리로 대체하지 않고 Base64는 도구 간 직접 전달한다. 사용자에게 동일 방법을 반복 설명하게 하지 않는다. 세부 절차는 ART-PIPELINE 단일 정본.
- **캐릭터 제작 기본 입력:** AP1 11인의 후속 시각 에셋 생성은 개별 제작 manifest의 사용자 채택 Clean(`defaultGenerationReference: true`)에서 시작한다. 대표 Master는 불변 디자인 정본, 제품 납품/READY/binding은 별도다. [ART-PIPELINE §0](squad/work/base-remaster/ART-PIPELINE.md#투명-배경-우선-제작-2026-12-13-사용자-결정)의 예외 및 공개 가드를 따른다. 합격 Clean 재생성·과거 PR 반복 탐색 금지.
- **캐릭터 GIF 사용처/로딩:** 편성·인연 조회·로딩 화면 또는 관련 에셋을 변경하기 전에 [ART-PIPELINE §GIF 사용처와 로딩 결정](squad/work/base-remaster/ART-PIPELINE.md#gif-사용처와-로딩-결정)과 해당 캐릭터의 제작 manifest를 읽는다. GIF 전체를 모델에 넣어 용도·구도·해금을 추론하지 않는다. 제품 슬롯과 승인 상태는 ART-DELIVERY를 따른다.
- **애니메이션 후처리 Skill (단계별 승인):** [animated-webp-cleaner](.agents/skills/animated-webp-cleaner/SKILL.md)는 후처리 참조·검증 도구. **2026-12-14 사용자 승인 갱신:** 쪽지 `jjokji_medium_plus_outline.webp` 및 `jjokji_blend_verified.webp`, 보리 `bori_air_noise_clean.webp`가 시각 품질 기준이다. 투명 애니메이션의 허공 저알파 잔상 제거 `air_noise.py`는 승인된 최종 단계로 사용한다. #370 미채택 자동 변환 및 원본 GIF→중간본 전체 자동화의 일괄 적용 HOLD는 유지한다. 이미 채택된 모션은 재처리하지 않는다. 원본 크기/프레임/시간/loop 보존, ImageGen 후처리·중복 보정 금지. U02 제품 승인 경계 유지.
- **적 콘텐츠 공통 참조:** 적의 설계·배치·아트·검증 작업은 [FOE-BOARD](squad/work/base-remaster/FOE-BOARD.md)의 해당 ID/월드 행부터 확인한다. 전투 규칙·수치는 승인 전투 계약/카탈로그, 등장·서사는 SCENARIO, 외형 채택은 제작 manifest, 제품 납품은 ART-DELIVERY가 소유한다. 적 추가·변경 시 소유 원본 및 관련 색인 행의 정합을 같은 PR에서 확인하고 필요한 경우 갱신한다. 신규 기능·배치·중간보스 후보는 FOE-BOARD §5 인계표에 기록한다. CD-E05~06 및 AR-I-G01~03/시나리오 담당은 관련 미결 행을 착수 시 확인하고 인수 결과(수용/보류 사유·담당·다음 게이트)를 소유 원본과 색인에 같은 PR로 남긴다. 기존 전투 ID와 미정 후보를 구분하며, 사용자 채택 기능 방향의 묵시적 누락 금지. 전체 적 자료 반복 조회나 색인을 별도 SSOT로 승격하는 작업 금지.
- S-DONE/A-DONE 및 제품 통합/출시, 별도 구현 착수 승인 게이트는 유지한다. C1 상세·캐릭터 원고 1차 완료를 전체 서사/아트 완료로 간주하지 않는다.

## 1. 역할

| 역할 | 책임 | 브랜치 / PR 제목 |
|---|---|---|
| 설계 총괄 | 기능 구조, 모듈·데이터 계약, 매핑·통합 판단 | `chat/design-…` / [설계 총괄] |
| 엔진 | 판 규칙·데이터·저장·정산·측정 | `chat/engine-…` / [엔진] |
| UX | 화면·그림·소리·입력·글 배치 | `chat/ux-…` / [UX] |
| 테스트 | 독립 리뷰·시험·CI·실제 화면 확인 | `chat/test-…` / [테스트] |
| 서사/아트 총괄·전담 | 승인 원본·요구·공급·검수 및 지정 범위 | 해당 정본의 분업 계약 |

[CHAT-FIRST](squad/work/CHAT-FIRST.md)와 [UX-INTEGRATION](squad/work/UX-INTEGRATION.md) 적용. ChatGPT 직접 수행/별도 독립 Chat 검토 및 §6의 경량 CI 우선; 기존 제품 최종 통합(X-T4) 전 외부 Codex/Claude Code 실행·리뷰·사용량을 선행 조건으로 만들지 않는다. 사용자 지정 도구/역할은 해당 승인 범위에서 적용. 실제 작업과 필수 검증을 프롬프트 작성만으로 대체하지 않는다.

## 2. 파일 주인

지정 소유자만 변경한다. 아래는 기존 `squad/` 제품 계약으로, 새 모듈의 소유권은 승인된 상세 설계에서 확정한다.

| 주인 | 파일 (`squad/` 아래) |
|---|---|
| 엔진 (제품 구현) | `assets/core.js` · `store.js` · `save.js` · `roster.js` · `town.js` · `guard.js` · `defense.js` · `mates.js` · `chronicle.js` · `story.js` · `insight.js` · `playlog.js` · `caltable.js` · `cyctable.js` · `raidtable.js` · (새로 만들 셈 모듈) `village.js` · `bond.js` · `deco.js` · `send.js` · `quest.js` · `lab.js` · `tools/`(`townart.py` 빼고) · `RULES.md` · `DESIGN.md`(판 → 화면 약속) · `ENGINE.md`(엔진 설계서) · `work/`의 엔진 작업지시서(아래 BR4 콘텐츠 소유 문서 제외) · `ENDGAME.md` · `STORY.md`(제품 계약) |
| UX | 화면 · 그림 전부: `assets/*view.js`(`townview` · `matesview` · `storyview` · `raidview` · `fortview`) · `render.js` · `view.js` · `townworld.js` · `townscene.js` · `townart.js` · `settlementart.js` · `pix/` · `audio.js` · `music.js` · `settlement.css` · `index.html` · `assets/town/` · `assets/fonts/` · 아이콘 · `art-src/` · `art-concepts/` · `tools/townart.py` · `manifest.webmanifest` |
| 서사 총괄 / 전담 | `lore/`의 서사 원고·설정 참조 및 `work/base-remaster/`의 서사 소유 원본·색인·집필/성장 계약. 총괄은 공통 원본 및 교차 정합, 전담은 지정 월드/인물/공동 이벤트 owner만 편집. 세부 권한은 0절 진입점의 콘텐츠 SSOT 및 콘텐츠 총괄 운영을 따른다. |
| 아트 총괄 / 전담 (BR4 콘텐츠) | `work/base-remaster/ART-PIPELINE.md`와 `art-concepts/`의 BR4 작업판·원화·manifest. 총괄은 공통 운영/채택, 전담은 지정 에셋 범위. 실제 게임 화면·제품 적용은 UX와 별도 이행한다. |
| 테스트 | `tests/` · `../.github/workflows/` |
| 같이 | `PLAN.md` · `assets/main.js` · `assets/patch.js` · `sw.js` — 아래 규칙대로 |

서사/아트 소유권은 일반 엔진/UX 경로보다 우선한다. 런타임 대사 코드는 엔진, 실제 표시·제품 적용은 UX. 설계 총괄은 공동 계약/경계의 변경을 관리한다. PLAN은 자기 작업 줄만 갱신하고 총괄이 공통 작업판을 정리한다. `main.js` 판 흐름은 엔진, 화면/입력은 UX; 큰 일은 모듈로 분리. 새 제품 파일의 SW `SHELL` 등록은 생성 담당. 엔진 PR에는 규칙 시험을 포함하고 독립 테스트는 별도 담당이 수행한다.

## 3. 협업·요청

GitHub 브랜치·PR·댓글·이슈 및 사용자가 전달하는 프롬프트로 협업한다. 다른 소유자의 변경은 PR 요청 또는 이슈, 새 일은 PLAN에 `제안`으로 기록한다. 역할은 [엔진], [UX], [테스트], [서사 총괄], [아트 총괄]처럼 표기한다. 사용자 명시 승인 없이 외부 GitHub 계정 멘션·담당자 지정·리뷰 요청 금지(#140); 게시 전 본문/인용/템플릿 전체 확인. 의존 기능 미제공은 임시 fixture/기존 화면으로 독립 작업 가능하되 미구현 mock을 출시하지 않는다.

## 4. 경계 약속

- 엔진은 DOM/document/window를 모르며 계산·판정·저장을 소유. UX는 읽기 전용 상태/query 및 승인 command만 사용한다. 기능은 엔진(규칙·시험·최소 연결) → UX; 화면만 변경 시 UX 단독.
- [PLAN §1](squad/PLAN.md#1-지키는-것)의 기존 SIM/해시/규칙은 검증 기준으로 유지한다. 구 저장 호환은 요구하지 않으며 신규 저장 계약은 AR 상세 설계를 따른다. UX·테스트는 판 수치·고정 해시를 수정하지 않는다.
- 제품 버전은 최신 main 통합 후 머지 직전에 `patch.js` PATCH.ver · `sw.js` VERSION · RULES.md 머리를 함께 올린다. 기능은 가운데 자리, 화면/고침은 끝자리. 패치 노트는 해당 변경만. 문서/후보/분석 PR은 제품 버전 불변.

## 5. PR

본문: **변경 사항 / 검증 / 요청 / 직접 확인**. 작업 ID, 기준 SHA, 변경 범위·출처, 실제 명령/결과·미검증, 결정/예외, 다음 담당을 명시한다. 사용자만 머지. 최신 main과 충돌 확인, 타인 브랜치 강제 푸시 금지. 선행 계약·착수 승인이 명확한 경우 선행 PR 브랜치 위에서 병렬 작업 가능; base는 main, 본문 첫머리에 선행 머지 순서 명시. 선행 검증 실패 시 영향받는 부분만 HOLD. 독립 검토 결과는 PR 댓글로 전달하며 다른 담당 브랜치에 직접 커밋하지 않는다.

## 6. 시험

**AR 리팩토링 기간 사용자 승인 CI 경량화: 변경 영향 기반 단위/계약 검증 + 정확한 head 독립 검토, AR-EQ 및 최종 출시 전 전체 검증.** P0/P1 해결, P2 이연, 30→80. 기존 시험 자산·기대값·표본·oracle·기술 선행은 보존한다. 자동 PR CI는 `squad-ar-light` 1 job(변경 JS 문법, core import, 빠른 `squad/tests/ar-*/unit.mjs`)만 기본 운영한다. 구 제품 전수/브라우저, 설계 자료, 동결 squad-next, T01 oracle 및 패키지 차등 검증은 수동/필요 시 실행한다. 신규 패키지는 빠른 unit.mjs 규약을 따르고 별도 자동 workflow를 기본 추가하지 않는다. 직접 실행 또는 정확한 SHA의 수동 CI 증거도 인정한다. 보호 규칙 우회·미실행 PASS 금지. 이 결정은 과거 CI 자동 실행 의무보다 우선한다.

- **요구사항 추적 검증 (모든 구현 PR 및 독립 리뷰 필수):** 개발 전 승인된 상세 설계·작업 패키지·사용자 결정에서 해당 범위의 요구사항을 추출한다(구현/개발자 보고서에서 역으로 목록을 만들지 않는다). PR 또는 인수 문서에 `요구사항/정본 앵커 → 구현 파일·심벌 → 검증 명령·실제 증거 → 판정`을 간단히 남긴다. 판정은 충족 / 부분 충족 / 미구현 / 정상 이관(담당·게이트 명시) / 증거 부족으로 구분한다. 독립 리뷰는 원본 요구사항 대비 누락·부분 구현·설계 위반, 정상·경계·반례 및 관련 legacy 동등성을 확인한다. CI 성공만으로 요구사항 충족을 선언하지 않는다. 필수 계약 누락·잘못된 구현·필수 증거 부족은 P0/P1 또는 HOLD; 범위 밖 합의 이관·P2는 후속 owner/게이트에 기록한다. 기존 시험 증거는 정확한 SHA와 변경 영향에 따라 재사용하며, 별도 전수 CI나 반복 리뷰를 기본 추가하지 않는다. 전체 기능 ID의 AR-EQ 게이트는 유지한다.
- 엔진: 변경 함수/호출부와 관련 시험. 저장·보상/정산·경제·공통 전투·난수/해시 또는 변경 목적의 통계 검증은 즉시 해당 정밀 시험. 영향 좁히기 불가 시 관련 전체 파일. 예: `node --test squad/tests/run.mjs`, `node --test squad/tests/endgame.mjs` (필요 시 --test-name-pattern).
- UX: 변경된 화면/입력/캐시 등 관련 범위만 실제 모바일 화면(390×844)·콘솔 및 관련 시험. 무관한 엔진/전수 브라우저 시험은 이연.
- 관련 필수 미실행은 HOLD/머지 불가, 무관한 전체 시험 이연은 DEFERRED. 문서/분석은 실제 범위에 맞춰 검증하고 미실행을 PASS로 계산하지 않는다.
- CI 대기 중 독립 작업 가능. 정확한 SHA/run/job/step과 미검증 사유 기록, 동일 SHA 증거 재사용. 대체된 같은 PR의 자동 CI만 취소 가능; 현재 필수 CI/다른 PR/main/수동 최종 검증 취소·보호 우회 금지. 이전 head 결과는 영향 없는 범위의 근거로만 인수.
- AR-EQ는 247 ID 동등성·고정 oracle·모드별 통합 및 전체 관련 회귀, 최종 출시 전은 `node --test squad/tests/*.mjs`, 신규 AR 패키지 시험 및 기존 필수 실측·플레이·성능 기준. 승인된 동작 변경/폐기된 구 저장 호환 시험은 적용 여부를 명시하고 대상 신규 계약으로 검증한다. 독립 Chat 검토; 기존 제품 X-T4 또는 후속 승인 통합 게이트에서만 필요 시 외부 보조 도구. 시험 삭제·기능 비우기·고정값 조정으로 합격 만들기 금지.

## 7. 이 문서

AGENTS는 지속 적용할 규칙, PLAN은 현재 작업판, 상세 문서는 소유 정본이다. 중복·완료·과거 방향 전환 이력을 활성 지침에 쌓지 않는다. 변경은 사용자 승인 후 머지한다. [이전 AGENTS 원문](AGENTS-ARCHIVE-20261211.md)은 이력·근거 확인용이며 현행 지침이 아니다. 과거 유효 계약이 필요한 경우 해당 정본을 확인하고 현재 지침과 충돌하면 총괄에 알린다.
