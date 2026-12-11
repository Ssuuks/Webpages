# 숫자부대 돌격 — 신규 제품의 실행 가능한 계약

기준 main 750602fb368266199fee85a6b9f1f95bf94d0d76; #233 기술 승인 + #234 병렬 게이트 머지 이후. 사용자 후속 "계속해줘"를 공통 계약/검증 명세 사전 작성 승인으로 해석했다. 실제 V0 기능/출시 승인 아님. V0-01 테스트 도구만, V0-02 최소 타입/스키마, V0-05 일부 독립 산식 추출; 나머지는 미실행.

## 에이전트 진입
AGENTS.md → requirements-map.json → 해당 계약/테스트. 승인된 설계·원고 소유권은 기존 BR-C 문서와 서사 단일 진입점에 있다.

| 파일 | 의미 |
|---|---|
| src/contracts/condition.ts | 유한 조건 AST, unknown fail closed |
| src/contracts/catalog.ts | V0 실행 데이터 구조·참조 검증·immutable catalog |
| src/contracts/battle.ts | runner 세션·factory·입출력·checkpoint |
| src/contracts/save.ts | 영구 상태·command·작성권·원자적 저장 interface |
| src/battle/common/math.ts | A01 RNG/게이트/반지름/volley/contact 추출 |
| tests/save-contract.suite.mjs | 실제 adapter에 연결할 실행 assertion과 정산 oracle |
| tests/v0-acceptance.test.mjs | V01~22 미구현 HOLD 등록 (실제 제품 검수 아님) |

## 실행
Node 22.16 이상, npm install --ignore-scripts 후 npm run verify. TypeScript 5.8.3 고정, Node 내장 테스트 사용. 실제 앱 입구·Vite 설정·패키지 lock은 V0-01 구현 승인 후 함께 추가한다(이번에는 빌드/배포하지 않음). 별도 PR CI는 계약/순수 함수만 검증한다.

## 경계 및 미결
- 승인 데이터 컴파일러의 source digest 및 승인 원본 대조, encounter/kit 실체 검증, 필수 이미지 실물 검수는 아직 없음. parseCatalog는 구조/참조를 검사하며 status 문자열만으로 실제 승인 증거를 보장하지 않는다.
- 실제 IndexedDB adapter, transaction durability/epoch, application/settlement, runner/scene runtime, 실제 모바일은 미구현. TODO를 제거하려면 실제 실행으로 대체한다. 테스트 suite의 초기 fixture는 active=null을 전제한다.
- A01 산식 출처: squad/assets/core.js L255–315 at 750602fb368266199fee85a6b9f1f95bf94d0d76. RNG 수열/ceil/상한 보존; radius cap 명시, gate 미지 연산/잘못된 수치 거부. 음수 병력은 0으로 정규화하고 전멸 상태의 후속 게이트는 부활시키지 않는 신규 경계. legacy hash 호환 의무 없음. 실제 이식 비교/난이도 검증은 V0-05 및 이후.
- V0 최소 타입이며 후속 모드/마을/성장/인연/도감의 구현 계약은 실제 슬라이스에서 추가한다. production fixture/공백 구현 없음. 원고/수치/아트 및 기존 제품 수정 없음.

