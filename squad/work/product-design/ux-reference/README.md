# UX-445 실행 가능한 시각 레퍼런스 및 공통 UI Kit

2026-12-16 사용자 후속 결정. #445 UX 표준의 실제 시각적 구현 기준을 코드로 남긴다. 기존 #447은 조작성 보정과 실제 UI 품질을 구분하며, 시각 품질 QA-08을 P0로 적용한다.

## 실행
저장소 루트에서 `python -m http.server 8060` 실행.
- [출격 Reference](../../../testlab/ux-reference.html#stage)
- [성장 Reference](../../../testlab/ux-reference.html#growth)
- [V1 Pilot](../../../testlab/ux-reference.html#village)
- [V1 + 수비대 메뉴 밀도 시험](../../../testlab/ux-reference.html?guard=1#village)

#445 승인 시안에서 기존 토큰, 화면 구성, 5열 스테이지, 강화 전후/비용, 금색 CTA, 하단 내비, 48px hit, 8px 간격을 인수했다. 기존 독립 HTML의 저해상도 base64 파생 이미지 대신 현재 UI manifest의 원본 파일을 읽는다. 이 때문에 원본 시안과 바이트/픽셀 동일한 보관본이 아닌 **원본 경로 기반 재구성본**이다. 본대 성장의 예시 수치와 작전 선택은 독립 fixture로, V1 화면의 진행 상태와 일치하는 제품 데이터가 아니다. 화면 이동은 표현 비교용이며 실제 저장/정산/출격/서사 연결이 없다. V1은 #444의 승인 `v1.webp` 및 기존 본부/정비 anchor(53%,38%;70%,58%)를 유지한다. V1 pilot의 금색 CTA 독립 배치, 재화/상태 그룹, 하단 아이콘 바는 이번 시각 방향 후보이고 개별 최종 제품 승인은 아니다.

## 코드 사용 계약
- [공통 CSS kit](../../../assets/ui/ux-reference-kit.css): `.ux445` scope, tokens, header/wallet, heading, panel, card/state, CTA, nav, stat delta, responsive.
- [HTML](../../../testlab/ux-reference.html), [fixture JS](../../../testlab/ux-reference.js): 레이아웃/기능별 표현 예제. `manifest.json`에서 원본 ID, 경로, 비율, contentSafeArea를 읽는다. 금색 CTA/명판은 DOM 텍스트와 별도 hit rect.
- 기존 `panel`은 #445 시안의 CSS 표면 재현. 아직 검증되지 않은 9-slice를 임의 적용하지 않는다. 후속 구현에서 원본 패널 합성 품질이 실제로 우수할 경우 명시된 후보만 검증하여 대체한다.
- 실제 제품은 기존 CSS/컴포넌트에 필요한 표현을 통합한다. 공통 스타일 파일을 재사용할 수 있지만 fixture JS·예시 수치·별도 상태/서비스는 제품 코드에 복사하지 않는다. 기존 스타일 토큰 중복을 정리하고 원장·저장/경제/진행 권위·레이어를 유지한다. 제품 적용 전 SW/asset binding 및 승인 절차 별도.

## 검수 및 인계
1. Reference → 동일 화면의 실제 제품 before/after 비교(320×568, 360×640, 390×844).
2. 시각 검수: 출격 CTA 위계, 타이포, 정렬·간격, 어셋 크기·비율·조화, 화면 밀도, 원화 가림. 화면별 3개 이상의 근거를 기록, 품질 미달 HOLD. 숫자 점수나 CI 자체는 합격 증거 아님.
3. 기능 검수: 실제 제품 터치/기능/저장/해금/복귀/성능; reference fixture 시험으로 대체 금지.
4. #447은 현재의 터치 개선과 수비대 접근 결손 수정은 인수하되 기존 화면을 유지하기 위해 품질을 희생하지 않는다. 해당 PR 담당이 실제 V1 및 시설/출격/성장 화면에 적용하고 사용자가 확인할 수 있는 exact HEAD 캡처를 제출한다. 다른 owner 브랜치에는 이 PR에서 직접 커밋하지 않는다.
5. #445의 §7 QA-08 P0, AGENTS의 사용자 머지 원칙 및 기존 ART-DELIVERY를 준수한다.
