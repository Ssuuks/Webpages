# S9 AR-EQ 결과 / 작업 중 (HOLD)

[247행 제품 검증판](AR-EQ-TRACE.tsv), [S8 30행](AR-U01-U03-P03-HANDOFF.md), [실행 작업판](AR-S8-S9-WORKBOARD.md). 고유 원본 247/247, 소유권 247/247, 중복 0. 현재 집계 **PASS 31 / APPROVED-DIFF 2 / FAIL 0 / UNVERIFIED 214 / P2-DEFERRED 0**. 코드·시험 후보 열은 기능 도달 완료 증거가 아니다. FAIL 0은 “검증된 열린 결함 없음”이지 247개 결함 0을 뜻하지 않는다. 출시 또는 AR-EQ GO 선언 금지.

## 실행 기준 대조
- 고정 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df`를 shallow checkout으로 검증. `node squad/tests/ar-m02/parity.mjs <oracle>`: 상한·해금 81, 호출 42, 성 63, 무한 projection 입력 108, 캠페인 projection 입력 324, 탄 슬롯 56 일치. 투입 입력 동등은 모든 실제 전투 소비 검증과 분리한다.
- `node squad/tests/ar-m04/parity.mjs <oracle>`: 대표 레거시 경제 트랜잭션 일치.
- `node squad/tests/ar-cd-e08/perf-parity.mjs <tree>`: #363과 후보의 캠페인·학습·순찰·직접 방어·복구·무한 **34,404틱**, 이벤트/내부 digest 및 checkpoint 관측 동일. 보강한 연구 반례는 별도이며, 이 비교는 실기 프레임 시간이나 CD 이전 동작과의 동일성을 주장하지 않는다.

- 실제 Chromium 동일 origin의 구·신 제품(v2.107.0/v2.108.0) 두 탭에서 takeover 전 새 탭 읽기 전용, 인수 뒤 구 탭 설정 쓰기 거절과 revision 불변, 새 탭을 다시 로드해 이전 탭의 쓰기가 영구 반영되지 않았고 같은 checkpoint에 이어가는 것까지 검증했다. 재현: `python squad/tests/ar-s8/old-writer-browser.py --old-root <f8f0d488 checkout> --chromium <binary>`. SW a/b 갱신 시험은 별도다. 실제 HTTPS 제품의 자동 SW 등록·오프라인 갱신과 모바일 뷰포트 키보드/터치 이동은 `python squad/tests/ar-s8/offline-browser.py --chromium <binary>`에서 재현한다.

- Chromium 390×844 DPR2에서 BR 동일 입력 두 판을 480틱 실행 (한 판만 실제 canvas를 high→low로 렌더). 고정 195×422/late bake 0, 최종 checkpoint 동일, 병력 projection 106=BR 106. 모바일 실기 성능 수치로 해석하지 않는다.

- S9 추가: 캠페인 별 평가(실제 첫 승리 화면·영구 별·영수증과 기존 공식 경계 대조), 출격 날짜와 마을 노을(연타 1일/재개 0일), 비상 시 상점 거절 및 이후 구매, 장식 배치·중복 거절·해제를 현재 제품 대역과 기존 경계 시험에서 확인했다. 브라우저 실기 결과로 적지 않는다.

### 승인 의뢰와 서사 장애 경계
- `node --test squad/tests/ar-s8/quest-witness.mjs`: #355 승인 의뢰 **18/18**. 사전 진행 상태를 준비한 뒤 새 BR에서 실제 조작 입력을 공급해 승리했고, 750틱에 P01에서 checkpoint를 읽어 재개했다. M01/M05의 의뢰 완료 및 노트 +1, 실제 영구 상태와 동일 run 재정산 거절을 확인했다. L17·L60은 합법적 후반 강화로 재도전한 사례다. 첫 진입 난이도, Galaxy, 나머지 42개별 완주를 주장하지 않는다.
- `python squad/tests/ar-s8/scene-route-browser.py --chromium <binary>`: 실제 Chromium/IndexedDB에서 #363 카드·엔딩 목적지를 별개로 2/2 검증. 목적지 도착 후 확인 저장 한 번 실패, 원래 장면의 후속 동선이 남음, ‘다시 저장’으로 revision +1만 발생, 재화·엔딩 진행 불변. 브라우저에서 시뮬레이트한 일회성 오류이지 실제 디스크 고갈은 아니다.

### 마을, 설정, 손상 저장 (실제 Chromium 390×844)
- `town-platform-browser.py`: 훈련소·대장간·보급창에서 표시된 가격을 각각 한 번만 지불, 동일 버튼 연타 무효, 새로고침 뒤 단계·코인 유지, 실제 L3 출격에 시작 병력 14/화력 1 반영. 설정 8개 변경 및 새로고침 round-trip과 충돌 표시 스위치 실제 적용. L3 코인 표기와 전투 합계 일치, 레벨·진행 막대 확인. 전투 병력 숫자의 캔버스 글자, 모든 설정의 물리 출력은 별도.
- 기존 마을이 열린 동안 자동 시연이 실행되지 않아 판·일수·잔액·revision 불변. 고정 oracle도 동일한 `townSceneVisible` 가드. 현재 보이는 자동 시연 진입점 증거가 없으므로 F31-09는 UNVERIFIED 유지, 본 변경의 회귀로 분류하지 않았다.
- `save-recovery-browser.py`: 실제 손상 슬롯을 열어 원본 JSON 그대로 다운로드, 확인 전 원본 유지, 사용자 확인으로 정상 백업 복구, 원본 격리와 다시 로드 뒤 진척 유지까지 확인. 별도 브라우저에서는 IndexedDB 미지원 조건을 주입했고, 진행 비영구 경고와 설정 ‘저장 꺼짐’을 확인했다. 물리 고갈을 재현한 것은 아니다.

- `node --test squad/tests/ar-s8/owner-ledger.mjs`: 실제 A01/P01 명령으로 부품 구매(600코인→10부품), 2회 제한/무변경, 다음 출격 뒤 제한 갱신, 호출 10부품→한 동료 3신호, 동일 명령 재호출 무정산을 검증했다. P02의 부품 지급/차감 및 원인별 집계와 영구 잔액 대조. 부품 원장 다른 출처/과거 `pack/call` 대 현행 코드명이 함께 표시될 때의 묶음은 미검증.

## 확인한 차단 사례 및 수정
- **F25-02 P1, 선택 연구 선임 특수병:** 기존 cap은 처음 한 명만 강화하는데 기존 G02의 임시 보상 상태가 항상 누적 영입을 0으로 시작했다. BR 실제 상자 두 개 fixture: 기존 후보는 Lv3/Lv3이어서 실패, 패치 후 Lv3/Lv1, 첫 상자 뒤 JSON 복원과 미복원 판의 최종 checkpoint 일치. 이미 저장된 판의 BR 누적 영입을 G02 보상 후보가 읽게 수정했다. 밸런스/엔진 또는 미매핑 무한모드 효과를 개발하지 않았다. 연구 전체는 아직 UNVERIFIED.
- **art 레거시 1:** main.js가 직접 `Math.random()<eggP(s)`를 부를 것을 요구하는 문자열 검사. 지금은 G02 `bossTerms`가 같은 `eggP`를 전달하며 BR/K01 실행이 소비. 기존 테스트는 수정하지 않았고, 개별 유물 확률의 제품 경계 시험은 남아 있다.
- **story 레거시 1 / bond 레거시 1:** 예전 `beginFirstSortie(data)` 및 `onRaid(data,…)` 호출을 요구한다. A01의 `run.launch` 첫 출격 플래그 및 M03 경보 정산/관계 owner 경로로 이관되었다. 현재 프롤로그/복구 실행은 각각 실제 제품 경로에서 확인; 구 호출을 추가하여 시험을 통과시키지 않았다.
- **quest 레거시 2:** 승인 #355 이전 10개 조건 배열 및 변경되기 전 L4의 실제 목표를 단언. 비상 예외 `boardShut` 자체의 앞선 단언 3개는 통과했고, 현재 M05 60조건 테스트는 정확한 완전/누락 사실을 구분하며 경보 발생 직전 첫 승리 예외를 검증한다. 변경 조건 18개는 아래 현행 BR 정산 경로에서 달성했다.
- **lab 레거시 2:** 분리된 옛 `core.js` 파일에 손실·영입 직접 처리 코드를 요구하는 문자열 검사. 실제 출격 투영을 뒤지면서 위 영입 P1을 별도로 재현해 수정했다. 함정 연구 네 손실 종류 정확성은 신규 BR/카탈로그 경로를 개별 재확인해야 한다.

## 독립 검증 인계 (진행 기록)
- 기준 제품: main `f8f0d488874292c938313e3bfcee687bb8c31571`; 후보 v2.108.0 / BR rules 10 / L2 rules 11; 단일 [#366](https://github.com/Ssuuks/Webpages/pull/366), Draft/HOLD. 정확한 현재 후보는 PR head를 읽고 아래 증거의 커밋 범위를 대조한다.
- S8 통합 단계 실행: `node --test squad/tests/ar-*/unit.mjs squad/tests/ar-a01/{product,reload,savefail}.mjs`, S8 셸 단계 562/562. S9 연구 수정 및 247 ID 경량 검사 반영 후 같은 명령 **564/564**. 이후 승인 의뢰 18건까지 포함한 동시 실행 **582/582**(제품 코드 동일 기준 `6a20d4d`). 추가 `node --test squad/tests/sound.mjs` 6/6 (실청·물리 진동을 증명하지 않음).
- 요구사항에서 역으로 우선 볼 지점: (1) 승인 의뢰의 대표 1~2개 독립 재현과 보통 성장 상태에서의 추가 접근성, (2) G02의 이미 승인된 공급·유물 권리·보상은 보존하되 신설 효과 제외, (3) 모바일 전투/HUD 실제 대응 및 실기 성능, (4) N01 선택/보류/복귀/과거 열람, (5) 저장·복원·경쟁 탭 및 App Shell 버전 조합.
- 현재 실행 증거는 브라우저/대역/소스 비교를 구분한다. Galaxy 실기·OS 강제 종료·물리 quota·PWA 설치 OS UI는 미검증, 배포/머지 및 BR10/S10 작업은 하지 않는다.
