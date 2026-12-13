# CD-E06-0 — 콘텐츠 재설계·등록 실행 계약

> **2026-12-14 사용자 재결정(#375, 검증 중):** 본대는 SMG·Shotgun·Rifle 3종이며 모두 전방 직진, 무유도·자동조준 없음. #303 D-E03-1 중 본대 저격총 제한 조준 정책을 대체한다. 전용 저격총/중화기·5×4 상성·공통 L2 규칙은 유지한다. 저장/공급 키 `rifle` / `shotgun` / `marksman` → 전투 ID `bweapon:smg` / `bweapon:shotgun` / `bweapon:rifle`; 이전 구현/증거의 문자열은 역사적 ID로 해석한다. 정본: [CD-BODY-WEAPON-RESTORE](CD-BODY-WEAPON-RESTORE.md).

기준 main `9d926451077acb64c3234c78fb5d74e49284e8ee`, #324 머지 `95b42f3b8e671b2ea19daa32c2752f0cba980055`, 최종 head `ab066c217c41e26f09cdc27f265f4f8445de2ce9` Actions 48982535512 success(295/295 수치는 사용자 제공 기준). L2 8/5, Battle 4/2. E05 종결, 엔진 추가 설계 금지. 목표는 30→80, 실제 실행 가능한 생산 catalog. 제품 연결/삭제/버전 변경은 E07(신규 파일 SW SHELL 등록은 각 생성 PR에서 필수), 수치 최적화 CD-BAL.

## 1. 담당·실행 순서
| 담당 | 추적 행 | 단독 소유 파일(squad/assets/catalog/ 아래) | 선행 |
|---|---:|---|---|
| AB(A 14+B 18) | 32 | battle-allies.js | 0 |
| C | 48 + FOE §5 및 환경 동적 정의 | battle-foes.js, battle-field.js | 0 |
| D1 | 89 | battle-growth.js, battle-facilities.js | 0; C/AB ID 의존은 참조 계약으로 먼저 전달 |
| D2 | 68 | battle-variants.js | AB 기본 ID, D1 성장 참조 확정 |
| T | 237 전수 | ../battle/product.js, 통합 검증·CD-PROVISIONAL.md | AB/C/D1/D2 |

공통 파일 battle-common.js는 0/T 소유. T의 단일 entry는 squad/assets/battle/product.js에 둔다(C01: catalog 모듈은 동일 catalog 또는 kernel만 import 가능하므로 catalog→battle 역의존 금지). 각자 tests/ar-cd-e06-{ab,c,d1,d2}/unit.mjs, CD-E06-{AB,C,D1,D2}-RESULT.md 소유. PLAN §0 공통 갱신은 0/T만, 담당 PR은 결과 문서로 현황 관리. C는 FOE-BOARD §5 인수 결과를 소유 원본과 같은 PR에 갱신(동시 아트 PR의 행 유실 금지). 별도 작업 PR, main에 순차 머지. AB/C/D1 병렬 가능, D2는 AB/D1 확정 뒤. 신규 catalog 파일은 C01 dependency/SW 계약 및 AGENTS §2에 따라 각 생성 PR에서 sw.js SHELL에 자기 파일만 추가한다. 병렬 PR은 최신 main과 대조해 타 담당 SHELL 행을 보존한다. 제품 버전·실제 런타임 연결은 E07.

## 2. 조립 계약
- 기존 battle/content.js의 assembleBattleContent({profile:'product',l2,battle,affinity,descriptor})를 유일 조립기로 호출한다. L2/BR 계약 및 identity는 그대로 사용. 각 데이터 모듈은 named exports l2, battle, bindings(제품 연결용 ID 매핑), 모두 순수 데이터. 중복 정의/런타임 변형 생성/fixture import 금지. 서로의 모듈을 실행 의존으로 import하지 않는다. 공통 battle-common.js의 l2 정의와 AFFINITY_ID만 공유. 제품 entry T는 공통+각 모듈을 한 번씩 모아 assembleBattleContent로 컴파일한다. 부분 검증은 필요한 정의만 테스트에서 명시적으로 조립, fixture는 테스트에만 사용. 최종 entry는 빈 파티션 또는 활성 능력 누락을 성공 처리하지 않는다.
- 기존 제품 ID는 binding의 key로 보존; namespace:id는 실제 스키마에 맞춰 사용(bweapon, bspecial, bhero, bsupport, bfoe, bboss, bprop, bzone, bfacility, bmod, bsquad 등). 예(#375): weapon:rifle → bweapon:smg, weapon:marksman → bweapon:rifle, kit:mungchi → bhero:mungchi. 실제 능력/효과는 l2ability/l2effect, 공통 공격 유형 l2attack:light/rifle/shotgun/heavy/sniper. 제품용 참조용 binding은 엔진 실행 분기 또는 새로운 저장 정본이 아니다. 별칭·튜닝·외부 owner는 가짜 catalog ID를 만들지 않는다. 제품 ID별 엔진 if/switch 금지.
- binding의 각 key는 기존 inventory namespace:id 또는 승인 신규 ID, value는 실제 등록 ID 문자열 배열(하나 이상). 기존 키 중복 금지. 단순 외부 정책·튜닝 필드는 결과 문서로 인계, 별칭은 같은 등록 ID를 가리킬 수 있다. T에서 모든 binding 및 L2/BR 참조 검증. 정의의 source는 해당 catalog 파일·출처 앵커; 임의 수치는 provisional 대장에 값/원본/경로/사유 기록. 공통 공격 상성은 E01 INITIAL_AFFINITY(사용자 초기 후보, CD-BAL 대상), TEST_AFFINITY 사용 금지. 5×4 전체 coverage.
- 무기 profile/진화 조합은 현행 bweapon profiles 및 BC의 expandVariants 계약만 사용. AB가 기본 template/profile/role와 파생 확장용 ID를 먼저 공개. D2는 같은 bweapon 정의를 중복 등록하지 말고 데이터 변형 기여를 별도 export한 뒤 T가 기존 schema에 맞춰 최종 정의를 조립한다(AB는 profile 확장 지점과 한계 명시). profiles 최대 8 등 현행 admission을 넘지 않는다. 단일 선택 profile과 독립 rider/modifier를 활용해 조합 수 폭증을 피한다. 계약으로 표현 불가하면 역할 유지 대체/보류, 엔진 변경 금지.
- StageSpec의 고정 ahead는 해당 모드에서 획득 가능한 무기/profile/특수병/영웅/지원/시설 및 전체 rider, 적 몸체/자식 등에서 requiredAhead 최대치로 검증. 시작 loadout만 검증하지 않는다. G/E07 공급 정책 유지, 실제 stage 생성 변경 금지. admission 실패/순환/예고 불공정은 데이터 수정으로 해결.

## 3. 중요 결정 및 기본값
| 항목 | 처리 원칙 |
|---|---|
| 톱날 특수병 사망 U-1/DL08 | 현재 bsquad 공통 임계 정책 안에서 기존 제외의 보존 가능 여부 확인. 전용 로직 추가 금지. 기존 보호를 상실하는 실질 차이는 사용자에게 반환 |
| 회복 전량 적립 U-2 | 현행 적격 손실 공동 명부 유지. 확률·비율은 기존 회복 행동량으로 표현하고, 명부 적립률 차이는 결정 필요 시만 반환 |
| U-3 수동 스킬 | #324 최종 규칙 우선: ready 충족 후 정상 대상 부재 효과만 생략/한 번 소비, 자동 사전 조건·기술적 거절 유지. 구 E05-A 미결을 다시 열지 않음 |
| 표식·집중사격/치명타 | 실제 E05 표식 선택과 현행 rider/modifier로 역할 유지. 신규 취약/치명타 시스템 금지. 실질적 역할 변경만 후보·대안 반환 |
| 화상/빙결 | 독립 상태 기본(원소 상호작용 폐기). 별도 상호배제 추가하지 않는 provisional 방향 |
| 드럼 연쇄 | 12-13 사용자 변경: 드럼통·수레·굴러오는 드럼은 동일 사격 파괴 적 피해+분대 근접 오폭. 자폭은 별도(사격 파괴 아군 오폭 없음). 직접 접촉 별도; 기존 유한 사건 경로 유지, 연쇄 전용 규칙 금지. #328 |
| 유물·콤보·보급 | RELIC_CUT 12 및 bag 제외, COMBO_IDS2 8, SUPPLY_IDS 3 + 별도 시작 유물 등 현행 선택 정책 확인; 임의 활성화 금지 |
| 장교 | source pulse + friendly + targetLabels, group='officer-command' 동일 원천 strongest, 다른 원천 곱. 자기 제외 금지 아님(전용 규칙 없음). 공격/이속 후보 중 단일 버프 우선, 보스 포함은 실제 역할 판단 후 기록. 이탈·사망 후 짧은 만료 시험 |
| 균사 | 접촉 상태 DoT와 독 웅덩이 별개. 원천 유형 group/refresh, 스택 정책·틱·지속시간 provisional, 직접 피해와 독립 loss 단위. 실제 port 피해 시험 필수 |
| 중간보스 | 길 잃은 거인·설인·철거 작업자·균사 거인·석탄 노동 거인 등 승인/후보별 기존 패턴 조합. 외형 채택≠배치 승인; assetKey 없으면 미등록/요청, G01/서사 배치 판단. C의 구체안 승인 범위 벗어나면 HOLD |

장교/균사 신규 기능 방향은 명시 인수 대상. 의무병=elite:healer, 박격포병=elite:cannon, 굴착=elite:mole 기존 ID 재사용. FOE §5 최신 main 전체 판정(현재 10행; 신규 행 추가 시 함께 처리). 후보를 제품 출현으로 승격하지 않는다. 최종 미결 목록은 T가 실제 구현 결과에서만 작성; 위 기본 방향은 사용자 확정값이 아닌 실행용 제안/현행 계약 해석.

## 4. 담당 프롬프트
모든 담당 공통: 최신 main/AGENTS/PLAN §0, 본 문서, CD-E06-WORKBOARD.md 자기 행, CD-E03 인벤토리 원문 해당 행, FEATURE-MAPPING·DIFF-LEDGER 관련 행, E05 해당 handoff와 fixture 및 실제 contracts/content.js만 조회. 서사 인물은 BR4-NARRATIVE-INDEX의 해당 승인 원본, 적은 FOE-BOARD 해당 ID, 아트는 manifest metadata만. 기존 역할·ID·활성 상태 유지, 능력은 데이터 조합으로 재설계. 현행 runtime 계약 불변. 실제 작성·admission·대표 실행·정확한 head 경량 CI/독립검증. 결과 문서는 inventory ID → 처리 분류 → 실제 ID/필드/owner → 역할 변화·활성 상태 → 검증·판정 → provisional 값/근거. P0/P1 수정, P2 이연. 별도 연구 금지. PR에 요구사항 추적/변경/검증/요청/직접 확인 명기.

### AB — 무기·탄종·특수병 + 영웅·지원
battle-allies.js만 소유. A/B 32개 행 처리. E05-A/BC 최종 수동 정책, 본대 N 탄수 10단계·탄당 독립 비감소·R1.4, lane pad spread+0.12/jitter 0.8, 특수병 레벨/전력, 9 hero/9 support typed kit/공통 modifier·rider. 영구 정산형 지원은 외부 owner. 회복/증원/부활 분리. D2에 모든 기본 능력 ID 및 profile 확장 지점을 공개. 무기별 탄수 경계, 특수병 레벨, 수동/자동 및 지원·회복 대표 실행. U-1/U-2는 현행 공통 규칙으로 표현하고 실질 차이만 반환.

### C — 적·정예·보스·환경
battle-foes.js/battle-field.js 소유. 48개 정적 행 및 인벤토리 §2 환경 동적 객체(게이트/상자/셔터/장판 등)의 실제 정의·StageSpec 참조 경계, G01 공급 제외. 방어형 4·상성 5×4, lossUnit/threat, 보스 phase·공정 예고, 사망/접촉 분리, 드럼, 잠복, 치유 등 승인 차이 보존. FOE §5 전 행 실제 ID/재사용/보류, 장교·균사 실제 실행 및 원천/기간/사망/접촉 검증. 중간보스는 현행 strike/charge/summon 조합, 출현·서사·납품 제외. 형상 대비 원화 metadata 기록. 보스/장판/사망/접촉/분열/버프/DoT 대표 실행.

### D1 — 시설·유물·변이·기타 성장
battle-growth.js/battle-facilities.js 소유. 89행: 시설8, 유물23, 변이14, supply4, upgrade3, final3, lab12, equipment6, guardclass5, card8, cons3. 전투 기여만 bmod/profile/시설 behavior로 작성, 공급/경제/정산/영구 상태는 G/M 인수. 8시설 공격/지원/흡수/파손/공동 회복 명부, 활성·비활성/모드 조건은 기존 근거 확인. 카드 종류를 신규 능력으로 착각하지 말 것. D2에 공통 성장/mod ID 공유. 시설별 대표 실행과 복수 modifier 합성, 회복 명부 중복 소비·비활성 검증.

### D2 — 진화·강화·시너지
AB/D1 머지/ID 확인 후 battle-variants.js 단독. 68행: 탄종·무기·특수병 진화 28, enh28, combo12. 현행 기본 template/role/모디파이어 참조만 사용하고 기존 ID·선택 정책 유지. 조합을 profile/공통 rider/기여점으로 구성, 해금·공급/영구 성장은 G/M. AB 정의 중복 등록 금지, T에 변형 조립 데이터와 참조 전달. 신규 조합 폭증 금지. 대표 진화/각성/시너지의 실제 피해·상태·성장 및 중첩 실행, 잘못된 참조/초과 profile 입증.

### T — 통합
squad/assets/battle/product.js 단일 entry, 공통 파일/필요한 데이터 조립만 소유. 모든 모듈의 실제 정의·binding 수집, 237행 중복/누락/분류, FOE §5 최신 전체, 활성/비활성 및 외부 owner, 참조/순환·admission·최대 도달·결정론/identity·신규 합성 ID 실행. 결과/수치 대장 통합, E04 비교 하네스 E05 계열 포함 여부 및 제한 명기. 신규 엔진 불변식·기존 경량 AR 유지. 기존 전체 플레이·모바일·cutover는 E07/E08. 모든 획득 가능 조합의 전수 플레이는 금지(정적 최대 도달+대표 극단 시험). 최종 사용자 결정 필요한 P0/P1만 반환. E07에 catalog entry/ID binding/외부 owner 및 StageSpec window/표시·학습 차이/삭제 목록/검증 SHA 전달.

## 5. 완료 게이트
- 237 unique 처리, 미확인 0. HOLD는 명시적 승인 이관이 아니면 완료 불가. FOE §5 전체 최신 행 인수/보류·다음 게이트.
- 모든 등록 정의 실제 compile/admission, duplicate/dangling/cycle 검사, 모든 획득 가능 능력의 window 상한 검증, 대표 전투/회복/시설/보스·신규 합성 ID, 동일 입력 결정론·identity 검증. 변경 요구사항 정본→코드→실행 증거→판정 추적. 최종 경량 CI 정확한 head, 독립 검증 P0/P1=0. no fixture import / no product wiring / no legacy deletion. 사용자 승인 없는 실질 변경·비활성 출현 금지.
- E07: 5모드 단일 cutover, G/M/N/P/A/U 경계, 기존 공급/해금 및 외부 owner, 런타임 checkpoint·BP view, 혼성 대형/학습 안내·SW/버전, 삭제 대상, E08 요구사항·모바일·성능/회귀. 최종 밸런스 CD-BAL. E06-0은 착수 계약과 공통 데이터만이며 237행 구현 완료가 아니다.

## 6. E06-0 CI 보완
최초 head 0ed49a8 Actions 48983610647: 295/296, C01 dependency direction and SW registration 단독 실패. 신규 battle-common.js SHELL 등록 누락. 시험 변경 없이 SW 등록을 추가하고 후속 담당도 같은 계약 준수. 조립 entry는 catalog→battle 역의존 방지를 위해 battle/product.js로 확정. 제품 버전/실제 런타임 연결 불변. 최종 수정 head의 CI를 별도 확인한다.

## 7. 통합 진행 (12/13, 최신 사용자 첨부 실행 기준)
계약상 D1 → AB 최종 영웅/탄종 → D2 → T 순서로 단일 통합 브랜치와 PR에서 수행한다. 앞의 병렬/별도 PR 지침보다 이번 사용자 실행 지시가 우선한다. [T 결과](CD-E06-T-RESULT.md)의 상태는 Draft/HOLD이며 독립 검증과 이관 결정 전 E06 완료 또는 E07 실행 승인으로 간주하지 않는다. 신규 런타임 라이브 연결·버전·UI는 E07이다.
