# AR S8–S9 작업판 (통합 PR 하나 · 자동 머지 금지)

- 착수 main `f8f0d488874292c938313e3bfcee687bb8c31571` (#363 병합), v2.107.0 / BR 10 / L2 11. 고정 분석 #276과 실행 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df`는 읽기 전용. 아트·서사·런타임 규칙과 원본은 수정하지 않는다.
- 공개 열린 PR 목록 2026-12-14 KST 확인: 현행 S8/S9 실행과 겹치는 통합 PR 없음. 구 #265~302 및 원형 아트/서사 PR은 대상 아님. 매 체크포인트 최신 main과 교차 변경을 다시 확인한다.
- 명령/조회 정본: A01 app.dispatch/view/subscribe 및 owner 명령. 영구 상태·revision·writer·영수증은 P01, 전투는 BR/L2. 브라우저 시험과 Node 테스트 대역을 별도로 표기.
- 기존 승인 예외: E08 차이 대장, #355 의뢰 18건 승인 변경, 레거시 저장 변환 제외. 무한모드는 현재 연결·권리만 검증하고 미래 부활/공명기/미매핑 효과 완성은 C01/C02 이후. 기존 승인 에셋 우선; 신규 투명화·CG·서사 원고 및 BR10 적용 제외.

| 단계 | 소유 파일 및 검증 경계 | 종료 조건/현황 |
|---|---|---|
| 0 인수 | PLAN §0, 요구사항/소유권/T01, A01/CD 인수, 아트 메타, 브라우저·CI | 기준 SHA 고정. 기준선 및 레거시 실패 분류 중 |
| U01 (12) | main.js, raidview.js, 실제 제품 시험: 화면·입력·중복 출격·라우팅·재접속 | 같은 판 연타·켜둔 키 재입력·기존 저장 장애 경계 증거 필요 |
| U02 (12) | 기존 BR view/cues, render.js, storyview/townview 및 승인 binding | 실제 390×844 표시 정합성, fallback, 렌더로 인한 해시 변화 없음 |
| U03 (4) | A01 설정→audio/music/render/진동/wake-lock | 다시 켜도 유지, 기능 미지원 및 저사양에서 판정 불변 |
| P03 (2) | sw.js/SHELL/manifest/patch.js/RULES.md | 실제 첫 설치·오프라인 재실행/갱신·구버전 쓰기 차단 및 import 폐쇄성 |
| S8 통합 | 30 ID 추적, 대표 10 흐름, U01~03/P03 인수 | 미검증은 표시, P0/P1 닫고 S9 진입 |
| S9 | 247 중복/누락 검사, 요구사항↔제품 진입점↔실행 증거, P0/P1 회귀 | 사용자 승인 변경/UNVERIFIED 명시, 독립 인수/HOLD까지. 자체 최종 GO 금지 |

기준선 반복 명령: `node --test squad/tests/ar-*/unit.mjs squad/tests/ar-a01/{product,reload,savefail}.mjs`.
레거시 기준선: `node --test squad/tests/{art,story,bond,lab,quest}.mjs`. art의 알/유물 예전 기대값, bond의 `onRaid(data,...)` 문자열, story의 `beginFirstSortie(data)` 문자열, lab 두 건과 quest는 제품 동작·승인 이력 대조 후 분류한다. 초기 sparse checkout에서 questcheck.mjs 미포함은 실행 환경 오류로 분리하고 파일을 포함해 재실행한다. 기존 실패를 무조건 승인 차이로 넘기지 않는다.
검증 제약: Galaxy 실기기/OS 강제 종료/물리 고갈은 별도 인수; Chromium의 quota 주입, 재실행 및 다중 탭은 별도 시행 가능.
