# BR-C — 모델별 개발 인수: 설계 입력 패키지

사용자 2026-12-11 방향: 최고 추론 모델은 설계·판단에 집중, 상대적으로 저렴한 코드 모델은 확정 계약을 구현. 준비 모델이 기존 소스·테스트·요구사항·대안을 선별하고 근거를 붙인다. 이는 모델/제품의 특정 요금 또는 토큰 절감률을 보장하지 않는다. 사용자 모델 선택을 존중하며 특정 모델 연결·자동 세션 실행을 가정하지 않는다.

## 1. 단일 진입점

[실행 계획](BR-C-DELIVERY-PLAN.md)에서 착수 범위를 확인하고 [설계 입력 manifest](BR-C-DESIGN-INPUTS.json)를 사용한다. 기존 C00~C10/Req/Asset ID를 유지하며 DIP는 새로운 작업판/승인 원본이 아니라 탐색 비용 절감용 인수 뷰다. 원고와 수치는 소유 문서가 SSOT. 기술 D01~D08 불변.

| 입력 패키지 | 설계 대상 | 선행 |
|---|---|---|
| DIP-01 | 콘텐츠 컴파일러 | V0 |
| DIP-02 | 영구 상태·IndexedDB·정산 | V0 |
| DIP-03 | 공통 사건 실행·인연/모닥불 | V0 최소 / V1~V3 확장 |
| DIP-04 | 일반 전투·보스·캐릭터 키트 | V0 우선 |
| DIP-05 | 무한모드·구간 성장·유물 | V3 |
| DIP-06 | 방어전·수비대·시설·자동/위임 | V2 |
| DIP-07 | 마을·NPC·서비스·외형 | V1 |
| DIP-08 | 성장·편성·경제·연구·호출/파견 | V0 뭉치 지급 / V1~V3 확장 |
| DIP-09 | Canvas/DOM·아트·음향·입력 | V0~V3 |
| DIP-10 | 수직 통합·독립 테스트·출시 인수 | V0~V3 |

2026-12-11 DIP-01~10 상세설계 결과: [br-c-design](br-c-design/README.md). 이후 코드 모델은 이 입력 패키지 대신 [작업 카드](br-c-design/work-packages.md)와 해당 DIP 절을 먼저 읽고, 레거시 근거가 더 필요할 때만 이 패키지의 locator를 쓴다.

## 2. 모델 호출 전 입력 생성

Repo 루트에서 Node 22+ (외부 dependency 없음), git의 pinned commit이 있는 checkout:

```sh
node squad/work/base-remaster/build-design-input.mjs --list
node squad/work/base-remaster/build-design-input.mjs --check
node squad/work/base-remaster/build-design-input.mjs DIP-02
node squad/work/base-remaster/build-design-input.mjs DIP-04 --source --max-source-chars 24000
```

기본 출력은 최신 요구사항/자산 행·현재 계약 경로·관찰 사실·후보/금지·대안/추천·미결·인수 테스트·정확한 소스 locator. --source는 실제 해당 소스 구간만 붙이며 24,000자 기본 상한(최대 80,000자, 토큰 수 아님). 생략 구간은 경로와 anchor를 남긴다. 고정된 기존 코드 SHA를 Git에서 읽으므로 잘못된 과거/현재 섞임을 피한다. 현재 원고는 checkout에서 anchor/해시를 확인하며 이동 시 오류로 명시한다. 계약 #235 미머지라면 missing 표시; 사용자 승인 또는 정확한 선행 head 없이 사용 금지. Git shallow clone은 pin을 가져온 뒤 실행(자동 network 사용 없음).

## 2.1 기존 코드/데이터·아트 접근 제한

DIP-09 신규 제품 납품 입력: [아트 납품 Manifest 계약](ART-HANDOFF-CONTRACT.md) 및 [스키마 제안](ART-HANDOFF-SCHEMA.json). 기존 제작 manifest는 후보 재고, 실제 delivery는 채택 파일/슬롯·표시 규격이며 compiler가 승인 행만 runtime registry로 생성한다. 아트 총괄 승인 전 HOLD.

기존 안내는 함수 위치/설계 근거를 제공하는 탐색 지도이지 전수 의존 그래프나 런타임 데이터 덤프가 아니다. 필요한 추가 심볼 및 표의 행만 다음 도구로 조회한다. 현행 SSOT는 current checkout, 구 코드/보정표/실측은 legacyPin 고정. 표에서 발견한 수치를 신규 승인으로 승격하지 않는다.

```sh
node squad/work/base-remaster/inspect-design-data.mjs --list
node squad/work/base-remaster/inspect-design-data.mjs symbol squad/assets/core.js bossUpdate
node squad/work/base-remaster/inspect-design-data.mjs campaign-cal --at /levels/1
node squad/work/base-remaster/inspect-design-data.mjs cycle-cal --at /cycles/2/levels/1
node squad/work/base-remaster/inspect-design-data.mjs raid-d8 --at /1:1
node squad/work/base-remaster/inspect-design-data.mjs dr3-config --at /price --keys
node squad/work/base-remaster/inspect-design-data.mjs scene-index --match id=join_mungchi
node squad/work/base-remaster/inspect-design-data.mjs character-art --match character=penguin --limit 5
node squad/work/base-remaster/inspect-design-data.mjs art-scenes --match sceneID=br_mungchi_bond_01
node squad/work/base-remaster/inspect-design-data.mjs remaster-batch --batch B02 --keys
```

- 데이터셋 ID별 owner/구 데이터/경로/주의를 출력. --keys는 객체 key/배열 크기와 대표 record key만, --at은 JSON pointer(/ 시작, / 단독은 root), --match는 직접 필드의 정확한 문자열/배열 원소 일치. 기본 5행, 최대 20행; 긴 문자열/배열·깊이·전체 출력은 제한, 잘린 결과를 전수 확인으로 간주하지 않는다. 코드 symbol은 고정 SHA의 선언 위치만 반환한다(완전한 AST/의존성 그래프 아님).
- 기존 cal/cyc/raid 생성표는 숫자와 JSON 객체만 들어있는 생성 산출물로 파싱하며 legacy JS를 실행/import하지 않는다. 형식이 달라지면 fail closed. 거대한 bench JSON도 필요한 key만 조회한다.
- **개발/설계 모델의 이미지 직접 열람 금지:** manifest에서 assetID/sceneID, 경로, 크기, frame/grid/pose/anchor, 검수·채택·공개·대체를 필요한 행만 읽는다. PNG/WebP/JPEG/ZIP/Drive 원본 및 갤러리, JS에 내장된 RLE/픽셀/팔레트 대량 배열을 컨텍스트에 첨부하지 않는다. 필요한 파일은 도구로 복사·해시·존재/차원 검사하고 요약 결과만 읽는다.
- 통합 BR-A1 manifest 우선. 하위 후보/제작 기록, remaster 원본 인벤토리 및 배치 manifest는 필요할 때만 조회한다. RECOMMENDED/REUSE/DONE/파일 존재/머지와 사용자 채택·실제 제품 적용은 별개. 현재 채택 미결 또는 metadata 결손은 아트 총괄에게 요청하고 HOLD/승인 대체로 처리한다. 새 runtime asset registry는 채택된 행만 compiler가 생성하며 이 도구가 채택을 판정하지 않는다.
- 아트 제작 전담의 직접 시각 작업, 지정된 독립 화면/구체 결함 검증의 제한된 캡처는 예외. 기존 필수 실물 검수 게이트는 낮추지 않는다. 전체 이미지 열람은 하지 않는다. 추가 필드가 필요하면 해당 manifest의 정확한 key만 조회하며 후보 이미지에서 의미를 추측하지 않는다.

## 2.2 추가 탐색 없이 재사용 검토

기존 위치 안내에 더해 TypeScript 5.8.3 개발 의존성으로 AST/lexical symbol 분석. 구 JS 실행/import 없이 참조 위치·선별 literal·테스트 이름만 출력한다.

```sh
npm --prefix squad/archive/squad-next install --ignore-scripts --no-package-lock
node squad/work/base-remaster/inspect-legacy-code.mjs deps squad/assets/core.js step
node squad/work/base-remaster/inspect-legacy-code.mjs deps squad/assets/core.js castHero
node squad/work/base-remaster/inspect-legacy-code.mjs data squad/assets/roster.js HEROES /mungchi/num
node squad/work/base-remaster/inspect-legacy-code.mjs tests squad/tests/drfacilities.mjs "loss ledger"
node squad/work/base-remaster/audit-art-metadata.mjs --character penguin
```

- DIP별 probe 명령을 제공. direct-static-references는 정의 위치/참조 횟수, let/var, 직접 parameter access를 표시한다. 간접 상태 변경·실행 순서·전이적 의존성은 미증명.
- literal-source-only는 정적 필드만 출력; 계산/함수/getter/spread는 미확정 또는 오류. 구 수치이며 신규 승인 아님. 픽셀 모듈 직접 조회 금지.
- test locator의 argv는 구 테스트 실행 예시, PASS 아님. 실제 구현은 새 계약 검증. 기존 장시간 endgame/브라우저 테스트는 필수 범위와 실제 위험에 맞춰 선택.
- 아트 감사는 committed HEAD tree의 blob SHA·바이트 수·경로와 manifest 기록 및 cast blob을 비교한다. 원본 이미지 파일을 읽지 않는다. 불일치/원고 변경은 owner 검토 사유이며 자체 채택·시각 오류 판정 아님.

## 3. 최고 모델 설계 계약

1. 해당 DIP만 읽고 최신 owner/승인 및 불확실한 소스 범위를 확인한다. 기존 전체 repo 스캔은 근거 누락·충돌이 있을 때만.
2. 관찰/가정/추천/사용자 미결을 분리. 코드 추출의 종속·의미 변경·성능/동시성 위험을 비판적으로 평가.
3. 산출물은 모듈 owner, 정확한 인터페이스/함수·입출력·실패/상태 전이·불변조건, 이식·제외 단위, 구현 순서/파일 경로, 합격 테스트 및 사용자 승인 쟁점. 미확정 수치/서사 임의 결정 금지.
4. 같은 출력에서 해당 코딩 모델에게 넘길 짧은 작업 계약을 생성(작업 ID, 읽을 파일, 수정 가능 파일, 변경 금지, 테스트 명령/합격 기준, 남은 판단). 설계 변경은 총괄 검토, 단순 구현 실패를 최고 모델 재호출 근거로 삼지 않는다.

## 4. 코드 모델 및 독립 검증

코드 모델은 계약 안에서 작성/실행/수정하고 새 공유 타입·정책을 임의로 만들지 않는다. 구현 범위를 넘는 결정·실제 계약 불일치·P0/P1 발견은 구체 재현/대안만 반환. 독립 검증은 exact head CI·실제 모바일/정산/게임 검증으로 인수. TODO/HOLD/이전 제품 PASS로 신규 PASS 주장 금지. P2 이연, 30→80, 직접 머지 금지.

## 5. 준비 자료의 범위와 신뢰도

- 비교 pin: `750602fb368266199fee85a6b9f1f95bf94d0d76`. 실제 소스 함수 및 대표 테스트 일부 본문/정의/entry를 확인한 자료. locator는 전체 의존성 감사/이식 완료/실측 결과가 아니다.
- 10개 패키지, Req 42개 및 Asset 21개를 포함하는 탐색 매핑. 동일 Req의 교차 관심은 중복 참조를 의도했으며 별도 구현/SSOT 중복 아님.
- --check는 현재 Req/Asset 행 coverage, 경로/anchor/range, pinned source 접근 및 계약 존재 상태를 검증. 실제 제품 기능 PASS가 아니다. source sha256은 파일 전체의 원본 바이트 해시가 아닌 읽은 UTF-8 텍스트 기준.
- 아직 미실행: 42개 기능 실제 구현, 전수 소스 종속 그래프, 현행 원고 전체 승인 대조, 실제 아트 채택/성능, 신규 엔진·IDB·모바일. 핵심 모델에 맡길 쟁점을 의도적으로 남겼다.
- 사전 준비 및 설계 검토만. 별도 구현 착수 승인 및 개별 콘텐츠 승인, S-DONE/A-DONE 전체 통합/출시 게이트 유지.

## 6. 우선 실행 추천

[V0 재사용 핵심 수식·수치 및 검증 Quickstart](BR-C-REUSE-QUICKSTART.md)는 첫 설계 모델의 시작 자료다. 구 수치와 신규 승인 정책을 분리한 표.

V0 핵심은 DIP-01/02/04, 이어서 DIP-03/09, DIP-10으로 검증. DIP-07/08의 V1 확장과 DIP-06 V2, DIP-05 V3를 승인 슬라이스에 맞춰 실행한다. 모든 10개를 동시에 상세 설계하거나 무조건 최고 모델에 전달할 필요 없음.

측정: 실제 세션에서 (a) 원본 탐색 tool calls/읽은 파일, (b) 입력/출력 토큰(환경이 제공할 때), (c) 구현 재작업/실패, (d) 독립 검증 결과를 기록. 값이 없으면 미측정으로 남긴다.

## 기존 아트 이관 조회
[기존 아트 이관 계약](ART-LEGACY-MIGRATION.md). DIP-09는 `delivery-demands`, `delivery-assets`, `delivery-bindings`의 해당 승인 행을 먼저 확인한다. `legacy-art-files`, `legacy-art-links`, `legacy-art-batches`, `legacy-art-bosses`는 일회성 재사용 후보/결손 증거만 조회하며 runtime 입력 금지. 원본 이미지·대량 픽셀 직접 열람 금지.

추가 조회: `legacy-art-bond-review --match sceneId=br_nabi_bond_04`, `legacy-art-selected-v13 --match assetId=<assetId>`, `legacy-art-town-slots --match legacySlot=watch`. 후보 연결의 `coverage`를 구분하며 partial component를 완성 CG로 취급하지 않는다. `legacy-art-files`의 `visualEvidence`는 기존 제작 설명/검수 근거이지 신규 실물 승인 아님.
