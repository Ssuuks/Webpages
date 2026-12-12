# CD-E03-C — 전투 시스템 설계 동결 및 E04 인수

2026-12-12 / 설계 총괄(E03-C) / **문서 전용. 제품 코드·콘텐츠·수치·oracle·제품 버전 변경 없음.**

- 기준 main `5f5cca8588eb198f8d0e9aeca414cefa1a29e1f0`(#306 머지). #303 merge `e32856e1668acdcd2a2b8d8084ba4e956060600c`, #306 head `7ba5f4f3f86d46f8532b1eece3d98dabc7362310` 이후 main 변경 없음을 확인했다.
- L2: #297 merge `274c30c770deaa1651fb12dda15a6ccd7c863df0`, rules 5 / state 5 / schema 4.
- **계약 정본은 [CD-E03-ARCHITECTURE v4](CD-E03-ARCHITECTURE.md)다.** 이 문서는 결정 근거, 통합 검토 결과(P0/P1/P2), E04~08 인수 범위, E04 착수 자료를 모은다. 계약 문장을 여기에 다시 쓰지 않고 절 번호로 가리킨다(정본 중복 금지).
- 관련: [GAPS](CD-E03-B-GAPS.md) §5, [차이 대장](CD-DIFF-LEDGER.md) DL01~16, [기능 매핑](CD-E03-FEATURE-MAPPING.md), [매핑 계약](CD-E03-MAPPING-CONTRACT.md) §9, [전환 전략](COMBAT-TRANSITION.md) §2.3.

## 0. 최종 판정 — READY

- P0 0건, P1 10건(모두 이 PR에서 정본 수정), P2 11건(후속 단계·콘텐츠 결정으로 배정).
- S1·S2·S3·S7·S8 계약이 고정됐다. E04는 추가 조사 없이 §6의 파일·API·시험 목록으로 착수할 수 있다.
- 남은 사용자 결정(§4.2)은 콘텐츠 효과·수치이며 E04 엔진 구현을 막지 않는다. E06 전까지 정하면 된다.
- 판정 기준(사용자 지시): P0/P1 공백이 없고 S1·S2·S3·S7·S8 계약이 확정되면 READY. 콘텐츠 수치·데이터 이관 미완은 HOLD 사유가 아니다.

## 1. 범위와 읽은 근거
- 읽음: AGENTS.md, PLAN §0, CD-E03-ARCHITECTURE(전문), CD-E03-MAPPING-CONTRACT, CD-E03-FEATURE-MAPPING(머리말·반환 8행·§3 집계), CD-E03-B-GAPS, CD-DIFF-LEDGER, COMBAT-TRANSITION §1~§6, L2 `geometry.js`(전문)·`engine.js`(spawn·판정·상태·halt·activate·질의)·`contracts.js`(버전·방어 유형), `tests/ar-cd-e01/unit.mjs`(#10 경계 시험 등)·`fixtures.mjs`, 구 기하 근거(`battle/geometry.js`, `core.js` `BOSS_HIT`·`hitShapes`, `facilities.js` 접촉 흡수·돌파).
- 읽지 않음(지시 범위): #302 전문, 85 기능·237 콘텐츠 재분석, PR 토론 전문, 서사·아트·경제·UI.
- 새 기능 조사·제품 코드 변경은 하지 않았다. 아래 §8의 실험은 임시 수정 후 원복했다.

## 2. S1 피격 형상 — 결정 근거
계약은 아키텍처 §6.12(12개 항목)다.

### 2.1 대안 선택
| 대안 | 결론 | 이유 |
|---|---|---|
| A 단일 원 | 기각(사용자 D-E03-3) | 분대 폭(±2.28 m)과 깊이(±1.32 m) 차이, 보스 몸통 ±1.8 m 띠, 가는 벽을 표현하지 못한다 |
| **B 복수 원** | **채택** | 기존 `sweepCircle`·`inCircle`·직선·부채꼴 원 판정을 하위 원마다 재사용. 개체 단위 진입 1개 구조라 중복 제거가 자연스럽다. 단일 원 개체는 코드 경로가 그대로라 기존 시험이 바뀌지 않는다 |
| C 캡슐 | 기각 | sweep·직선·부채꼴 판정을 새로 작성해야 한다. 범용 기하 엔진에 가까워진다 |

### 2.2 `rowCircles` 산출 예(실측 계산, 깊이 계수 0.55·보스 깊이 0.8은 provisional)
| 몸체 | hx / hz | k | ρ | 중심 x | 이음매 높이 |
|---|---|---|---|---|---|
| 분대 N=1 (R 0.53) | 0.34 / 0.29 | 1 | 0.34 | 0 | — |
| 분대 N=2~3 | 비율 1.36~1.48 | 2 | — | — | — |
| 분대 N=10 (R 0.92) | 0.80 / 0.51 | 3 | 0.51 | 0, ±0.29 | 0.48 |
| 분대 N=40 (R 1.49) | 1.37 / 0.82 | 3 | 0.82 | 0, ±0.55 | 0.77 |
| 분대 N≥180 (R 2.4 상한) | 2.28 / 1.32 | 3 | 1.32 | 0, ±0.96 | 1.23 |
| 보스 몸통 | 1.8 / 0.8 | 4 | 0.80 | ±0.33, ±1.00 | 0.73 |
| 벽 폭 2.2 | 1.1 / 0.35 | 4 | 0.44 | ±0.22, ±0.66 | 0.38 |

- 좌우 끝은 구 판정 폭과 정확히 같다(분대 ±H, 보스 ±1.8). 깊이는 구 직사각보다 끝 쪽이 둥글다. 이 차이는 DL07 의도적 차이다.
- 분대 형상 변화는 R(=N의 함수)이 바뀔 때만 일어나고, R2에서 tick당 최대 1회 `setShape`다.

### 2.3 경계 오차 처리
- `inLine` 정확 판정(원–직사각형 거리)으로 교체: 임시 적용 후 기존 unit 52/52 통과(§8). 기대값 변경 없음 → E04에서 채택.
- `inCone` 정확 판정(중심 각도 또는 같은 쪽 경계선까지 거리 ≤ r): 임시 적용 시 unit #10 "shape boundaries"가 실패(부채꼴 점 [5.1, 5]가 비적중 → 적중). 기존 기대값을 바꾸므로 채택하지 않고 현행 유지. 오차는 회피하는 쪽에 유리하다(P2-03).

## 3. 통합 검토 결과

### 3.1 통합 불변식 확인 (사용자 지시 §6)
| 불변식 | 확인 | 판정 |
|---|---|---|
| 상태 단일 소유권 | 형상 `sh`·방어 유형·slot·rider는 L2 정본, BS는 (N, cap)에서 형상을 파생만 하고 저장하지 않음, BE는 원 유형을 정의 데이터로만 보유(§3, §6.12-8, §6.14) | 정합 |
| BR/L2 실행 순서 | S1 분대 R2·보스 R4, S2 R4(보스)·R9/R9′·command/R10(BA), S8 R4. 모두 L2 step 사이, barrier 분배 중 호출 금지(§5, §6.14) | 정합(P1-07 수정) |
| 손실·회복·전멸 순서 | barrier 안 손실 단위 → 전멸 → 특수병 → 회복 순서 불변. 손실 단위 키는 S7 `hitId`/`root`(§5, §7.1) | 정합(P1-08 수정) |
| 특수병 사망 시 같은 tick 공격 중지 | C1 `remove` → `haltActsOf`. S2 제거 능력도 같은 halt 경로(V5-01) | 정합 |
| 투사체·DoT 귀속 | registry·tombstone(§6.7). 교체로 제거된 능력의 비행탄은 원 능력 귀속, rider는 act snapshot | 정합(P1-09 수정) |
| 사망 이벤트와 후속 | payload 캡처 + 임시 사건 source(§6.13). 드럼은 단일 진영 사건 + 직접 충돌은 접촉 | 정합(P1-03 수정) |
| 복합 명령 원자성 | §4.3 트랜잭션. S1·S2·S8은 전체 검증 후 변경, 실패 시 상태·digest 불변 | 정합 |
| 모드 전환·deferred | epoch 규칙 불변. 형상·능력·방어 유형은 epoch와 무관한 L2 상태로 checkpoint에 포함 | 정합 |
| 결정론 RNG·checkpoint/restore | 새 상태 `sh`·`act.rd`·`hitSeq`·`portAffinity`·`act.root`는 snapshot·digest에 포함. S1·S2·S7·S8은 RNG를 소비하지 않음. S3 rider의 확률 효과는 기존 효과 관문과 같은 `rs` 소비 | 정합 |
| 모드별 데이터 공급·공통 엔진 | 5 모드는 BC 데이터만 다르고 같은 BR/L2(§4, D-E03B-1). 모드별 엔진 없음 | 정합 |
| 능력 변경·방어 변경 시점 | 보스 phase는 R4에서 S2 → S8 → S1. 직접 적중은 적중 시점 유형, DoT는 부여 시 snapshot(현행 `engine.js` 322행 산술) | 정합(P1-07 수정) |

### 3.2 P0/P1 — 이 PR에서 정본 수정
P0 없음.

| ID | 문제 | 수정 | 위치 |
|---|---|---|---|
| P1-01 | v3가 잠복을 `setHittable(false)`·"S8로 대체하지 않음"·반환으로 규정해 #306 S8 결정과 충돌 | S8 `building` 전환, 피격 자격 규칙 없음 | 아키텍처 §6.11·§6.14.4·§7.4, DL13 |
| P1-02 | S8이 §0·§6.11에서 조건부 | 필수 채택, state 6 | §0, §6.11 |
| P1-03 | 양 진영 환경 폭발 전제가 드럼 결정과 충돌 | 사격 파괴 = 적 진영 원형 사건(고유 위력), 직접 충돌 = 몸체 접촉 손실 후 `remove`, 오폭 없음 | §6.11, §6.13, DL09 |
| P1-04 | healer 자기·보스 제외를 반환으로 규정해 #306과 충돌 | L2 friendly 그대로, 차이는 승인 차이 | §6.5, DL06 |
| P1-05 | G01 반환 8건 미해소 | S1 확정, 매핑 8행 판정 변경(반환 0) | §6.12, 기능 매핑 §3 |
| P1-06 | S2 `from` 없는 신규 능력이 즉시 발동 가능해 같은 역할 교체로 쿨다운 우회 | 역할 slot 표와 BC admission이 같은 역할 교체에 `from` 강제 | §6.14.1 |
| P1-07 | S2·S8·S1 호출 시점 미정(보스 phase와 R8 해소·분배 경합) | R4 전용, 순서 S2 → S8 → S1, BA는 R9/R9′·트랜잭션 | §6.14.1, §6.14.4 |
| P1-08 | `hitId`를 `nextId`에서 뽑으면 기존 id가 밀려 "52 unit 불변" 위반 | 별도 카운터 `hitSeq` | §6.14.3 |
| P1-09 | rider의 연쇄·cast 후속 적용 범위와 실행 순서 미정 | 직접(depth 0)·연쇄 적중만, 능력 효과 → rider 순서, cast 후속은 rider 없음 | §6.14.2 |
| P1-10 | 시설 피격 자격 미정(아군 port 몸체가 피격 가능하면 적 탄을 막는 새 동작) | 시설 기본 `hittable:false`, 내구는 BD 장부만(구 동작과 같음) | §6.5, §7.5, DL16 |

### 3.3 P2 — 후속 배정
| ID | 항목 | 담당 단계 |
|---|---|---|
| P2-01 | 하위 원 상한 K·세션 예산·깊이 계수 provisional 확정 | E04 측정 → 총괄 |
| P2-02 | 대형 적(brute·cart)의 단일/복수 원 지정 | E06 인벤토리 |
| P2-03 | 정확한 원–부채꼴 판정 채택 여부(unit #10 기대값 변경 승인 필요) | 선택, 사용자 |
| P2-04 | 약점 표시·집중사격 최종 효과, 크리티컬 채택·확률·배율 | 사용자 결정, E06 전 |
| P2-05 | 화상/빙결 상호배제 여부(채택 시 상태 그룹 데이터) | 사용자 결정, E06 전 |
| P2-06 | 드럼 연쇄 폭발 허용 범위 | 콘텐츠 결정, E06 |
| P2-07 | healer가 같은 진영 장애물·보스를 회복하는 영향 측정 | E05 fixture, E06 데이터 |
| P2-08 | 외형(스프라이트)과 피격 형상 차이 표 | E06 인벤토리 |
| P2-09 | 학습 모드 잠복 안내를 새 의미로 수정 | E07 |
| P2-10 | 추가 37 묶음·활성 콘텐츠 경로 검증(G12/G13) | E05~E08 |
| P2-11 | 피격 가능 시설 도입 여부(기본 없음) | 콘텐츠 결정, E05 전 |

## 4. 사용자 결정 반영
### 4.1 반영 완료
- #303 D-E03-1~6: 아키텍처 §15 표(변경 없음, 잠복 관련 D-E03-5 문구는 #306 결정으로 갱신).
- #306 후속 결정 6묶음: 아키텍처 §15 "D-E03B-1~6" 표와 각 절. 요지는 모드 공통 엔진, S8 채택·잠복 building, 아군 N+경감·회피·회복/적 HP+유형, 초과 피해 관통 폐지·본대 무유도, 원소 상호작용 제거·드럼 단순화·healer L2, 미확정 콘텐츠 효과 비등록.
- 사용자 전제(지시 §3): 단일 BR+L2, 5×4, 분대 상성 미적용, 저격 제한 조준 후 직진, 특수 중화기 제한 유도, 일반 관통 유지, 특수병·영웅 개별 HP 없음, 단발 대량 손실 사망 정책, 병력의 특수병 화력 기여 — 모두 기존 정본과 일치함을 확인했다.

### 4.2 남은 사용자·콘텐츠 결정 (E04를 막지 않음)
1. 약점 표시·집중사격 최종 효과, 크리티컬 채택·값(P2-04)
2. 화상/빙결 상호배제(P2-05)
3. 드럼 연쇄 허용 범위(P2-06)
4. 피격 가능 시설 도입 여부(P2-11)
5. 정확한 부채꼴 판정 채택(P2-03, 선택)
6. 성장 곡선·모든 수치(CD-BAL)

## 5. E04~E08 인수 범위
공통: 각 PR은 기준·인수 SHA, 요구사항 원본 → 구현 → 실행 증거, 대장 행, P0/P1과 다음 담당을 적는다. 시험은 `squad/tests/ar-cd-e0N/unit.mjs`(CI `squad-ar-light`). oracle·기존 기대값은 바꾸지 않는다. 구현과 독립 검토는 다른 서비스가 맡는다.

| 단계 | 입력 | 범위 | 산출 | 시험 | 완료 기준 |
|---|---|---|---|---|---|
| E04 | 아키텍처 v4 §4~7.2·§6.11~6.14, 이 문서 §6 | L2 S1·S2·S3·S7·S8(state·rules 6), BR runtime·state·barrier·deferred·checkpoint, 본대 port·D(N)·논리탄·분대 형상, 걷는 적·접촉 물기, 숫자 게이트, 사건 발동, BP 최소 view(`bodies`·`telegraphs`). 제품 미연결 | 런타임 API 문서, 불변식 시험, Node 성능 초기 측정(하위 원 포함) | 이 문서 §6.3 전부 + 아키텍처 §13 E04 행 | 52 unit 불변 통과, §6.3 전부 PASS, 성능 측정 기록, 독립 검토 P0/P1 0 |
| E05 | E04 머지, 기능 매핑·GAPS | 손실 파이프라인 기여점, 특수병·영웅·지원, 장애물·드럼·위험물, 적·정예·보스 AI·패턴·예고(형상 데이터), healer, 시설 8종(비피격), mode hook, 보스 budget 제거 | 차이 대장 실측판 | 기능군 시나리오, 경감·게이트 분리, 공정 예고 회피(예고 = 판정 형상), 드럼 사격/접촉, 잠복 S8 전환, 구 엔진 비교 harness(시험 전용) | 매핑 "유지·흡수·L2 대체" 행 실행 증거, 대장 실측 |
| E06 | E05, 콘텐츠 인벤토리 237 | production catalog 전수, 형상·`lossUnit`·`threat`·역할 slot 표·rider 데이터, provisional 대장, P2-02/04/05/06/08 반영 | `CD-PROVISIONAL.md`, catalog | 등록 ID 전부 조립·실행, ID 분기 정적 검사, admission 예산(형상 상한 포함) 거절 | 인벤토리 커버리지 100% |
| E07 | E06 | 5 모드 단일 진입, 레거시 B01~05 삭제, BP view·render overlay(`hitShapes` 대체), run checkpoint, 학습 안내(P2-09) | 새 기준 SHA, 삭제 목록 | 모드별 시작→종료 봇, 390×844 화면·콘솔, oracle 불변 | 제품 단일 경로 |
| E08 | E07 정확한 head | 요구사항 전수 추적, 실제 플레이, 저장·결정론, 모바일 성능(하위 원 포함), admission | 신규 전투 계약, AR 인계 | 아키텍처 §14 전부 | P0/P1 0, AR 재개 승인 요청 |

## 6. E04 착수 자료

### 6.1 파일과 읽을 절
| 파일(신규·수정) | 담는 것 | 정본 절 |
|---|---|---|
| `squad/assets/battle/l2/geometry.js` | `rowCircles`, `reach`, `near`, 하위 원 순회 도우미, 정확한 `inLine` | 아키텍처 §6.12-2·5·6 |
| `squad/assets/battle/l2/engine.js` | `sh`·`setShape`, 하위 원 sweep·영역·연쇄·autoAim, `setAbilities`, rider 실행·`act.rd`, `portAffinity`, `act.root`·`hitSeq`·이벤트 필드, `setDefense`, state 6 검증·복구 | §6.11, §6.12, §6.14 |
| `squad/assets/battle/l2/contracts.js` | rules 6, rider 컴파일 검사, 상한 상수(`MAX_SUBCIRCLES` 8, `MAX_SHAPE_CIRCLES` 256, `MAX_SHAPE_OFFSET` 16) | §6.11, §6.12-11, §6.14.2 |
| `squad/tests/ar-cd-e01/fixtures.mjs` | port spawn에 `portAffinity:'l2'` 입력 보강만 | §6.14.3 |
| `squad/assets/battle/runtime.js`·`state.js`·`content.js`·`squad.js`·`forces.js`·`foes.js`·`field.js` | BR·BC·BS·BA·BE·BF 최소 골격 | §4, §5, §6.1~6.10, §6.13, §7.1~7.3 |
| `squad/tests/ar-cd-e04/unit.mjs` | §6.3 시험 | — |

### 6.2 API·불변식 요약 (정본 문장은 해당 절)
- `spawn({…, r} | {…, circles}, portAffinity?)`, `setShape(id, {r}|{circles})`, `setAbilities(id, {abilities, reactions})`, `setDefense(id, type)`; 질의 `entity(id).circles`. 모두 step 사이, 전체 검증 후 적용.
- 단일 원 개체의 모든 판정·이벤트·id는 S1~S8 도입 전과 같아야 한다(52 unit이 증거).
- 개체당 적중 1회 구조(sweep 진입 1개, 영역 목록 1항목), 관통·`maxTargets`·`pr.hits`·연쇄 미방문은 개체 id 단위.
- 이벤트 `act`·`root`·`hitId`: 상태 tick은 null, `hitId`는 `hitSeq` 카운터.
- 보스 phase 순서 R4에서 S2 → S8 → S1. 분대 형상은 R2에서 R 변화 시에만.

### 6.3 필수 시험 목록 (E04 `tests/ar-cd-e04/`)
**S1 형상**
1. 기존 52 unit 기대값 불변(port spawn `portAffinity:'l2'` 보강 외 수정 없음).
2. `rowCircles` 표 값(§2.2) 재현, 축 바꿈(hz > hx), kMax 제한 시 간격 ≤ ρ.
3. 복수 원 개체: 한 탄이 두 하위 원을 지나도 피해 1회, `hit` 이벤트 1개.
4. 산탄 펠릿 2발이 같은 개체의 다른 하위 원에 맞으면 피해 2회(`hitId` 다름).
5. 관통 탄: 관통 수·잔여 비율이 개체 단위로 감소(하위 원 수와 무관).
6. 영역 circle/line/cone: 하위 원 하나만 겹쳐도 적중, 목록에 1회, `maxTargets` 개체 단위.
7. 직선 모서리: 직사각형 모서리 대각 밖 원은 비적중(정확 판정), 변 근처 원은 적중.
8. 부채꼴: 현행 의미 유지(unit #10과 같은 점 판정이 하위 원에서도 성립).
9. 연쇄: `reach ≤ range` 입장, `near` 최소·id 동률, 홉 원점은 개체 중심.
10. autoAim·도메인 표적: 단일 원은 기존 `dist ≤ range + r`와 같은 결과, 복수 원은 가장 가까운 하위 원 경계 기준.
11. `setShape`는 다음 step부터 적용, 같은 step 안 판정은 이전 형상.
12. 상한: 하위 원 9개·세션 257개·오프셋 초과·`r`과 `circles` 동시 지정 거절, 상태·digest 불변.
13. snapshot/restore 왕복, digest 일치, 경계 반경 불일치 snapshot 거절.
14. 분대 R 변화 → `setShape` 1회, R 불변 → 호출 없음. 복구 후 BR 재계산 형상 일치 검증.

**S2·S3**
15. 유지 능력 `next`·`fired` 보존, `from` 상속, 신규 즉시 가능, 같은 역할 교체에 `from` 누락 시 BC 거절.
16. 제거 능력의 남은 연발·source-anchor 펄스 halt·작업량 1회 반환, 비행탄·고정 영역·상태는 유지·원 능력 귀속.
17. 검증 실패 시 slot·digest 불변(부분 적용 없음).
18. rider 순서(능력 `onHit` → rider slot 순), 중복·자기 효과 중복·trigger 위반 거절, 회복 rider의 hostile 거절.
19. act rider snapshot: 비행 중 slot rider 교체 후에도 그 탄은 이전 rider 적용.
20. rider는 직접·연쇄 적중에 적용, cast 후속 act에는 미적용, kill rider는 depth 0만.

**S7·S8**
21. `portAffinity` 필수·금지 검증, `none`에서 상성 0·0.5·1.5 칸의 직접·DoT 피해가 상성 전 값, `strongest`·refresh가 유효값 기준.
22. `root` 상속(cast 후속), 한 적중의 기본·`onHit`·rider·처치 이벤트가 같은 `hitId`, 상태 tick은 null·`cause:'status'`.
23. `hitSeq`가 `nextId`와 독립: 같은 시나리오에서 개체·act·투사체 id가 S7 전과 같음.
24. `setDefense`: 4분류 외 거절, `portAffinity:'none'` 거절, 같은 id·HP·slot·상태·형상 유지, 변경 후 직접 적중은 새 상성, 기존 DoT는 이전 snapshot, 새 DoT refresh는 새 값과 비교.
25. 잠복 → 출현 왕복(building ↔ 원 유형), checkpoint 중간 복구.
26. 보스 phase 같은 tick S2 → S8 → S1 후 다음 step 판정이 새 능력·유형·형상.

**통합(아키텍처 §13 E04 행과 함께)**
27. 드럼: 사격 파괴 → 적 진영 원형 사건(고유 위력, 처치자 전력 무관), 분대 피해 0. 직접 충돌 → 접촉 손실 + `remove`, 폭발 없음. 드럼 연쇄가 FOLLOW_MAX를 넘으면 deferred → 복구 후 실행.
28. healer friendly 원형 회복이 자기·같은 진영 대상에 적용, hostile 회복 거절.
29. 시설 `hittable:false`: 적 탄·영역이 시설을 대상으로 삼지 않음, 접촉 흡수는 BD 장부만.
30. 성능 측정(Node): 분대 3원 + 보스 4원 + 장애물 4원 ×6 + 일반 적 150 + 투사체 다수에서 step+drain 시간 기록.

### 6.4 핵심 fixture 정의
- `squadBody(N, cap)`: `rowCircles(hitHalf(R), 0.55R, 3)`로 만든 분대 port 몸체(`portAffinity:'none'`).
- `bossBody(depth)`: `rowCircles(1.8, depth, 4)` 보스 hp 몸체(`large`, `killable:false`).
- `wallBody(x0, x1, depth)`: 장애물 hp 몸체(`building`).
- `drumBody()`: 장애물 hp 몸체 + 사건 payload 정의(고유 `attack`, circle 반경).
- `burrower()`: 원 유형 인간형, 잠복 시 building.
- 각 fixture는 시험 데이터이며 production catalog가 아니다(수치 provisional).

## 7. 설계 동결 기준과 변경 절차
- 동결 대상: 아키텍처 v4 §3~§7, §6.11~6.14, §13. E04~E08은 이 계약을 바꾸지 않고 구현한다.
- 구현 중 계약으로 표현할 수 없는 사례가 나오면, 그 단계 PR에 사례·영향·최소 보완안을 적어 총괄에 반환한다(매핑 계약 §6 형식). 총괄 승인 없이 L2 규칙·API를 늘리지 않는다.
- provisional 수치(K·예산·깊이 계수·FOLLOW_MAX·성능 목표·사망 임계치)는 측정 근거로 총괄이 조정할 수 있으며 구조 변경이 아니다.
- 기존 시험 기대값 변경은 승인된 대장 행과 재현 fixture가 있을 때만 한다.

## 8. 검증 기록
| 명령 | 결과 |
|---|---|
| `node --version` | v22.23.5 |
| `node --test squad/tests/ar-cd-e01/unit.mjs` (main 5f5cca8) | tests 52, pass 52, fail 0 |
| 임시 정확 `inLine`(`du = u<0 ? −u : u>L ? u−L : 0`, `dv = max(0, |v|−W/2)`, `du²+dv² ≤ r²`) 적용 후 같은 시험 | 52/52 pass → 원복 |
| 임시 정확 `inCone`(중심 각도 또는 같은 쪽 경계선분 거리 ≤ r) 적용 후 같은 시험 | 51/52, `not ok 10 - shape boundaries` → 원복 |
| `rowCircles` 계산 스크립트(§2.2 표) | 표 값 산출 |
| 기능 매핑 판정 재집계 스크립트 | 85행: 유지 13, 흡수 26, 승인 변경 18, L2 대체 26, 이관 2, 반환 0 |
| `git status` (실험 후) | 제품 파일 변경 없음 |

**검증하지 않은 범위**
- S1~S8 실제 구현·성능(설계 단계, E04 측정).
- 보스 6종·장애물 외형별 실제 깊이 값(E05/E06 데이터).
- 브라우저·모바일 실기 회피(E05·E07·E08).
- 85 기능·237 콘텐츠의 행별 재검증(지시 범위 밖, #306 결과 인수).
