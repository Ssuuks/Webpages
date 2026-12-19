# 숫자부대 · 엔진 상태 지도

[조회 시작점](index.md) · [개발 상태 확인](development.md). **지금 구현**, **설계 계약**, **검증 근거**는 같은 말이 아니다. 실제 행동은 main의 호출 지점과 데이터를 확인하고, 바꿔도 되는지는 소유 계약·사용자 결정을 따로 확인한다.

| 영역 | 지금 구현을 읽는 곳 | 설계·검증 자료와 구분 |
| --- | --- | --- |
| 본편이 시작되는 곳 | [제품 HTML](../../../index.html) · [앱 흐름](../../../assets/main.js) · [패치 버전](../../../assets/patch.js) | [개발 계획](../../../PLAN.md)이 현재 제품 경계를 정의. [과거 v2 설계 설명](../../../DESIGN.md)은 이행 근거로만 참조한다. |
| 스테이지와 전투 진입 | [캠페인 세션](../../../assets/battle/campaign-session.js) · [C1 스테이지](../../../assets/c1.js) | 실제 스테이지 배치와 카탈로그 등록은 별개다. [적·보스 표](combat-index.md)는 등록만 표시하며 출현을 보증하지 않는다. |
| 전투 계산·대상·스킬 | [전투 런타임](../../../assets/battle/runtime.js) · [L2 엔진](../../../assets/battle/l2/engine.js) · [표적 처리](../../../assets/battle/targeting.js) | [제품 카탈로그 조립](../../../assets/battle/product.js)의 L2·전투 정의가 연결점이다. [엔진 설계서](../../../ENGINE.md), [목표 아키텍처](../br-c-functional-analysis/TOBE-ARCHITECTURE.md)는 설계·이행 경계이며 코드 실행 증거가 아니다. |
| HD3 표시·전투 모션 | [제품 HD3 연결](../../../assets/pix/bg3-source.js) · [스프라이트 등록](../../../assets/pix/bg3-native-roster.js) · [표시 코드](../../../assets/render.js) | [HD3 리마스터 계획](../../product-design/BG3-HD3-REMASTER-PLAN.md)과 [아트 납품](../../../art-concepts/ART-DELIVERY.json)은 요구·승인 근거. 실제 등록과 플레이 화면은 별도로 확인한다. |
| 전투 계산 → 화면·HUD | [캠페인 화면 변환](../../../assets/battle/campaign-view.js) · [전투 투영](../../../assets/battle/projection.js) · [전투 HUD](../../../assets/battle/hud-status.js) | 충돌·사거리·이동을 바꾸는 것과 단순 렌더링 변경을 구분한다. 브라우저에서 실제 경로와 표시를 검수한다. |
| 저장·진행·정산 | [저장 경로](../../../assets/save.js) · [상태 저장소](../../../assets/store.js) · [앱 흐름](../../../assets/main.js) | [규칙](../../../RULES.md)과 [성장·해금 계약](../BR4-CONTENT-PROGRESSION.md) 대조. 새 저장에서 승리·패배·재접속·중복 지급 여부를 나눠 확인. |
| 서사·합류·마을의 표시 | [서사 진입점](../BR4-NARRATIVE-INDEX.md) · [런타임 서사 카탈로그](../../../assets/catalog/narrative-product.js) · [서사 뷰](../../../assets/storyview.js) · [마을 뷰](../../../assets/townview.js) | 원고는 승인 서사 소유 파일. C02 R05 초안은 런타임 장면이 아니다. UI 실제 경로는 제품에서 확인한다. |
| 로딩·성능·캐시 | [서비스 워커](../../../sw.js) · [성능 측정 정본](../../ENGINE-PERF.md) | 측정 기준 SHA·화면·망·기기를 먼저 확인한다. PC에서의 헤드리스 측정과 Galaxy 실기기 결과를 동일시하지 않는다. |

지도를 펼치면 어디서 사실을 확인할지 알 수 있지만, 아직 별도 감지기가 구현 상태를 자동 판정하는 것은 아니다. 새 엔진 변경을 인수할 때는 구현 심벌·실제 테스트 또는 캡처·검증 SHA를 해당 PR에 연결한다. 범위 밖이거나 테스트가 없으면 미검증으로 남긴다.
