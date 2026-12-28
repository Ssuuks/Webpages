# 숫자부대 돌격 — 서사 정본 단일 진입점

> **2026-12-17 전투 설정 인수:** [CD-HR2 영웅 전투 정본](../combat-design/CD-HR2-HERO-REWORK.md)과 각 cast 상단 최신 승인을 함께 확인한다. 기존 SCENARIO·인연 원문/공개 순서는 보존한다. 아래 옛 기술 키트 및 아트 요구의 기본 공격과 충돌할 경우 새 정본 우선.

[루트 AGENTS.md 0절](../../../AGENTS.md#0-br4-서사-단일-진입점--필수)의 필수 진입 경로다. 현재 작업의 역할·범위에 필요한 소유 원본을 아래에서 선택한다. 이 문서 자체는 별도 설정 원본이 아니다.

후기 사용자 결정과 승인 원고만 현재 세계관이다. 초기 AI 생성 설정, 완료된 연구·작업 프롬프트, 과거 결정과 검수는 archive/에 격리되며 새 집필 입력이 아니다. 확정된 설정의 의미·관계·회수 및 승인 대사 원문을 보존한다.

**연결 조회:** [숫자부대 설정·제품 데이터 지도](wiki/index.md)는 기존 정본을 잇는 조회용이다. 영웅 표나 그래프를 설정·승인의 원본으로 사용하지 않는다.

## 기본 집필 자료
먼저 [핵심 서사와 배치](wiki/core-narrative.md)로 줄기를 확인한다. 사실과 대사의 원본은 아래 문서가 가진다.

1. [CANON](CANON.md) — 작품 정체성, 세계 법칙·개별 인물/보스 소유 원본 지도.
2. [SCENARIO](../../lore/SCENARIO.md) — 12월드 메인 사건/공개 순서 및 승인 상세 원고.
3. [WRITING-GUIDE](WRITING-GUIDE.md) — 집필·연출 품질 기준. 대사·지문·해금 수정은 [대사 디렉팅](WRITING-GUIDE.md#대사-디렉팅--처음-보는-플레이어-기준)과 [챕터·P별 핵심 메시지 및 검수](wiki/canon.md#llm-서사-수정-검수)를 먼저 확인한다.
4. [콘텐츠 SSOT](BR4-CONTENT-SOURCE-OF-TRUTH.md) — 캐릭터 원문·배치·가드·색인 및 마을 이벤트 계약.
5. [총괄 집필·납품 운영](BR4-SCENARIO-PLAN.md) — 월드 작업 및 검수 절차. [성장·해금 정책](BR4-CONTENT-PROGRESSION.md) — CP01~13 및 기술 설계. 소유권과 충돌 처리 규칙은 콘텐츠 SSOT 참조.

필요한 인물·세계 법칙만 CANON의 링크에서 추가로 읽는다. 용어집과 WORLD/CHARACTERS는 탐색·화면 용어 지도이며 소유 원본을 대체하지 않는다. 기존 제품의 ID와 서사 의미, 현재 확정 사항과 상세 연출 후보를 혼동하지 않는다. 실제 대사는 SCENARIO 또는 해당 cast 한 곳에서만 관리. [ROADMAP](BR4-ROADMAP.md)과 [DLC](DLC-ROADMAP.md), [미래 캐릭터 연구](BR-FUTURE-CHARACTER-NOTES.md)는 해당 미결·확장 작업 전용이다. 개발 운영은 [콘텐츠 총괄](BR4-CONTENT-DIRECTORS.md), 아트 운영은 [ART-PIPELINE](ART-PIPELINE.md), 실제 재고·채택·결손은 [아트 작업판](../../art-concepts/br-character/ART-DIRECTOR-BOARD.md)과 해당 manifest를 따른다. 기술 명세 BR01/BR56, 제품 코드·STORY, FIELD/SYSTEMS의 옛 수치·역할 표는 실제 구현 검증용이지 세계관 입력이 아니다.

**적/전투 관련 집필·배치 작업만:** [FOE-BOARD](FOE-BOARD.md)에서 적 ID·행동·지역별 첫 등장·아트 참조의 해당 행을 확인한다. SCENARIO와 승인 전투 계약의 소유권은 유지하며, 미결 배치·외형 후보를 설정으로 확정하지 않는다.

## 현재 인수 및 다음 착수: C2 상세 설계

**2026-12-21 사용자 결정:** C02 P03 버섯 숲 → P04 용암 협곡 → P05 무너진 도시. P01·P02 본 사건과 P06 결말은 유지. 해금 묶음은 지역과 함께 이동하며 현재 게임 지급·맵 ID는 변경하지 않는다. [공개 순서](wiki/narrative-continuity.md#c02-공개-순서--원고와-제품-연결) · [지역별 해금](BR4-CONTENT-PROGRESSION.md#5-2회차-6월드-해금표--사건-기준-기본안).

BR-N4A/B(#237/#239), BR-N4I(#241), C1-P05(#232), C1-P01~04 해금 대사(#246)는 머지 완료. P06·BR-N4C는 [#249](https://github.com/Ssuuks/Webpages/pull/249) 사용자 방향 및 상세 원고 승인(동행·점진 기억·짤랑 기묘함 보강 반영), 독립 검수·머지 대상. 해당 PR 머지 뒤 C1 전체 115판과 비인간 보스 방향을 인수한다. 승인 원고·기억/공개 조건·55 인연은 유지하고 완료 연구나 P01~05를 반복하지 않는다.

다음 R05는 C2 전체 분량/성장/공개 앵커 방향을 먼저 승인받고 C2-P01부터 순차 집필한다. [SCENARIO](../../lore/SCENARIO.md)의 C2 독립 출발과 공개 순서, [성장 정책](BR4-CONTENT-PROGRESSION.md), [ROADMAP](BR4-ROADMAP.md)을 따른다. P06 머지 전에는 선행 의존이 없는 준비만 진행하며 공유 원본 중복 수정 금지. #250 [어셋 연결 감사](BR4-ASSET-LINK-AUDIT.md)의 누락 요구는 아트 계약에 맞게 인수한다.

작업 순서 및 완료 조건은 [ROADMAP](BR4-ROADMAP.md), 제품 통합은 [BR-C 방향 전환 §0.0](BR-C-DELIVERY-PLAN.md#00-방향-전환--신규-제품-분기-중단-2026-12-11-사용자-결정-이-문서의-이하-전부보다-우선)에 따라 기존 `squad/` 게임에 서사를 연결한다(신규 제품 분기 중단). 별도 사용자 착수 승인 이후 확정 기능의 구현은 병렬 가능하며 S-DONE/A-DONE은 전체 통합·출시 선행 조건이다.

## 아트 요구사항 수동 인계
시각 자산 요구 등록은 [수동 인계 계약](BR4-ART-REQUIREMENTS.md)을 따른다. [공용 authoring manifest](../../art-concepts/ART-DELIVERY.json)의 demands를 담당자가 직접 갱신한다. #242 납품 규격 및 실제 assets/bindings는 아트 총괄 소유.

## BG3 영웅 SD 무기·공구 원화

[7종 장비 제작 참조](../../art-concepts/bg3-sd-roster-v2/weapons/README.md). 각 cast의 도트 제작용 장비 외형 링크와 연결한다. 서사·공개·기능 계약과 별도다.

## BG3 영웅별 SD 캐릭터 원화

[영웅 11인 원화 입력·승인 상태](../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#영웅별-도트-제작-입력과-승인-상태)에서 개인별 참조와 시트 안 위치를 먼저 확인한다. 장비 외형, 정면 SD 후보, 기존 Master/Clean, 제품 스프라이트와 바인딩은 별개다.
