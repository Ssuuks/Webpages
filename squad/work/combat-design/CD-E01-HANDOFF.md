# CD-E01 — 요구사항 추적·검증 결과·성능·후속 인계 (v3)
기준 main `e4b20441b01c5a360f16407ec1963bb8e9ee7f7d`. 계약: [CD-E01-L2-CONTRACT](CD-E01-L2-CONTRACT.md) v3. 작업 계약: [COMBAT-TRANSITION §2](COMBAT-TRANSITION.md#cd-e01--독립-엔진-구현-작업지시). 리뷰 이력은 PR #297의 CD-E02 댓글(최초 HOLD → §0 추가 결정 → 재검토 HOLD + 범위 확대)에 있다.

## 1. 산출물
| 구분 | 경로 |
|---|---|
| 엔진 | `squad/assets/battle/l2/{contracts,geometry,engine}.js` |
| 시험용 Catalog/fixture (제품 아님; 아군 HP 회복 healgun/healzone은 비제품) | `squad/tests/ar-cd-e01/fixtures.mjs` (대표 18 + 확장 6: `REPRESENTATIVE`, `EXTENDED`) |
| port 소비 계약 fixture (시험 전용) | `squad/tests/ar-cd-e01/adapter.mjs` |
| 독립 시뮬레이션 | `squad/tests/ar-cd-e01/harness.mjs`, CLI `node squad/tests/ar-cd-e01/sim.mjs` |
| 단위·계약 시험 (squad-ar-light 자동 대상) | `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` |
| 성능 측정 (수동, CI 아님) | `node squad/tests/ar-cd-e01/perf.mjs` |

## 2. 요구사항 추적 (원 지시 + 사용자 후속 결정 → 구현 → 증거 → 판정)
출처는 CD-E01 지시(1~9절), COMBAT-TRANSITION §2, CD-E02 검토 §0·§1-A, 재검토 §3이다. 증거의 #N은 unit.mjs의 `ok N`이다.
| 요구 | 구현 | 증거 | 판정 |
|---|---|---|---|
| 4×4 단일 상성(대형=주로 보스), 별도 방어·방탄·AP·보스 추가 상한 없음 | `l2affinity`, `AFF[at][defense]` | #3, #2, #22 | 충족 (실배율 미결) |
| 공격력·공격속도 독립 | `period/attackSpeed`(≥DT) | #4 | 충족 |
| 단발·연발·점사·산탄 = 변수 조합 | volley/burst/spread/period | #5, #21, sim | 충족 |
| 표적 전방·특정·지점·자기, 결정론 자동 선정 | `targeting`, `nearest`/`mostInjured` | #10, #16, #20, #21 | 충족 |
| 필터 아군/적군/자신 | `filter` | #16, #2 | 충족 |
| 탄별 피해: 1회 = 공격력×계수, 적중 탄 합산 | `unit = atk·coef` | #5 | 충족 |
| 본대 집계 논리탄 §1-A (N 1e2…1e8, 개체·탄·RNG 불변, 이중 배수 없음) | port + `setBase(D)` + 고정 volley | #6, perf aggregate-N1e2/N1e8 | 충족 (N→D는 B02) |
| 발사 후 변경 비소급, source별 귀속 | act snapshot, ledger | #7, #32 | 충족 |
| 원장 보존 한도(고유 label 포함) | retire 이벤트 + label 집계 64 + overflow | #30 | 충족 |
| 즉시·투사체·영역, 지점 지연 착탄, 지점 폭발 | `l2delivery`, `det` | #10, #20, #38 | 충족 |
| **유도: 무유도/제한/완전을 한 규칙으로, 실제 충돌로만 적중, 목표 상실, source별 허용** | `homing{turnRateDeg,onLost}`, `guidanceOf`, spawn `guidance` | #37, perf homing | 충족 (수치 fixture) |
| 단일·원·직선·부채꼴 경계 | geometry | #10 | 충족 |
| 관통·잔여·재적중 제한 | `pierce`, `hits[]` | #9, #8 | 충족 |
| 고속 탄·이동 대상·폭발탄 교차 누락 방지 | 상대 sweep, 접촉 시점 판정 | #8, #26, #33 | 충족 |
| 효과 5종 + 후속 | `l2op` + `cast` | #11~#14, #21, #40 | 충족 |
| **연쇄 전격**(횟수·거리·감쇠·미방문·동률·처리량) | `chain`, `runChain` | #39, perf chain16 | 충족 |
| **도탄·상태 전이**(관통·후속 공격·처치 시 주변 상태) | `cast` 후속(self/target, depth 1, 재귀 금지) | #40, #2 | 충족 |
| 피해/회복 분리, 부활 금지, 단일 처치, 적 회복 없음 | `changeHp` | #12, #9 | 충족 (아군 HP 회복은 비제품) |
| 처형 조건·면역, 보스 확률 처치 제외 | `execute` + `killable:false` | #11, #41 | 충족 |
| **합의 상태 규칙**: DoT·stat 같은 그룹 최강/다른 그룹 누적, 기절·빙결 갱신이 단축하지 않음, 중복 제한 | 키 인스턴스 + `strongest`, refresh=max, `targetCooldown` | #24, #32, #41, #13, #14 | 충족 |
| 지속 공격·기절 (§0): 종속 출력은 영구 중단, 독립 출력은 유지 | act `halt` (부여 시·명령·step sweep) | #27, #36 | 충족 |
| 발동 기준 7종·한도 | trigger·상태 주기·반응·when | #14, #15, #13 | 충족 |
| tick당 1회 발동(자동·수동·반응 공통) | `fired` | #29, #35 | 충족 |
| 18 대표 + 확장 조합 데이터만으로 실행, ID 분기 없음 | fixtures | #1, #21, #22, #42 | 충족 |
| 결정론·세션 격리·정지 보장 | 세션 상태, `MIN_INTERVAL`, 주기 상한 | #17, #25 | 충족 |
| 스냅샷/복구 동일 결과(비행 탄·유도·상태·예약) | JSON state v3 | #18, #6, #24, #34, #37 | 충족 |
| 잘못된 데이터·참조·조합·비유한·과대 수치 거절, 작업량 제한 | C01 + semantic + 상한 + grid 상한 | #2, #19, #28, #31, #34 | 충족 |
| port 소비 계약(병력 손실·회복, 특수병 확률 사망, D(N) 재주입) | 시험 전용 adapter | #43 | 충족 (정책 수치는 owner) |
| 기존 제품 경로·기대값 불변 | 제품 import 없음, SW 미등록 | #23, §3 run.mjs | 충족 |
| 성능 실측 | perf.mjs | §4 | 충족 (모바일 미측정) |
| 실제 제품 연결·콘텐츠 매핑·밸런스·표현 | — | — | 정상 이관 (§6) |

## 2-A. CD-E02 처분 이력
### 최초 검토 (head `9188e64`) → `c4119d2`/`c05a14f`
| 항목 | 조치 | 증거 |
|---|---|---|
| E02-01 | 주기 ≥ DT, 주기 적용 상한 | #2, #25 |
| E02-02 | 철회 | — |
| E02-03 | (효과, source) 인스턴스, 그룹 최강 | #24 |
| E02-04 | 탄별 피해, `DUPLICATE_REF` | #5, #2 |
| E02-05 | 영역+single 거절 | #2, #26 |
| E02-06 | move/place 분리, 상대 sweep | #26 |
| E02-07 | 입력 상한, 포화, 유한성 검사 | #28 |
| E02-08 | tick당 1회 | #29 |
| E02-09 | retire 집계 | #30 |

### §0 추가 결정 → `b9c6cd7`
- 지속 영역·기절 halt.
- 4×4, 방어 체계·보스 상한 폐지 방향을 문서에 반영.

### 재검토 (head `b9c6cd7`, HOLD P0 1 / P1 6 + 범위 확대) → 이번 head
| ID | 원인 | 조치 | 증거 |
|---|---|---|---|
| E02-R01 (P0) | range 1e9 등으로 grid 칸 순회 폭주 | 데이터 길이 ≤ 1e4 m(Catalog), grid 상자 > 256칸이면 칸 순회 대신 항목 순회 또는 항상 반환 목록 | #31, #2 |
| E02-03R | 약한 재적용이 귀속 ab를 덮음 | 더 강할 때만 양·src·ab 교체, 만료는 max 연장 | #32 |
| E02-06R | 폭발 원형이 현재 위치로만 판정 | 접촉 시점 보간 위치로 판정, 접촉 대상은 항상 포함 | #33 |
| E02-07R | overflow × 0 = NaN | 곱셈마다 1e18 포화 | #34 |
| E02-08R | 반응이 tick 상한을 우회 | (source, 능력) `fired`를 자동·수동·반응이 공유, 상대별 반응 대기는 추가로 유지 | #35 |
| E02-09R | 고유 label로 retired 무한 증가, `__proto__` 키 | label 집계 64 + overflow, 배열 저장(일반 키) | #30 |
| E02-R02 | 예약 사이의 짧은 기절 누락 | 공격 불가가 되는 순간(상태 부여, setBase, remove) 및 step sweep에서 halt | #36 |
| §3 유도 | — | 하나의 projectile `homing`, 수준 `guidanceOf`, source `guidance` admission | #37 |
| §3 연쇄 | — | `chain` | #39 |
| §3 도탄·상태 전이 | — | `cast` 후속(ricochet / kill 주변 전이), 지점 폭발 | #38, #40 |
| §3 합의 상태 규칙 | — | stat 그룹 최강, refresh 비단축, 보스 처형 면역 | #41 |
| §3 port fixture | — | `adapter.mjs` | #43 |

## 3. 실행 결과 (2026-12-12, 로컬 Node v22.23.5, linux x64, 이번 head 작업 트리)
- `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` → **43/43 pass**.
- squad-ar-light 동등:
  - 변경 JS `node --check` 통과.
  - core import smoke 통과.
  - `node --experimental-default-type=module --test squad/tests/ar-*/unit.mjs` → **131/131 pass**(기존 88 + 43).
- 기존 전수 `node --test squad/tests/run.mjs` → 이번 head 코드에서 재실행: tests 84 / pass 61 / fail 0 / todo 23(기존 TODO), 297 s.
- 미실행(DEFERRED): 브라우저·다른 전수 `*.mjs`, T01/K01 oracle parity(제품 규칙·호출부 무변경), 실기 모바일.
- `node squad/tests/ar-cd-e01/sim.mjs` (seed 7, 6초, source attack 20, 대상 6체 HP 100):
  - 대표 18종 수치는 v2와 동일하다(pistol 200/2처치 … gas 411.5, healzone port 회복 이벤트 7).
  - 확장 6종:

| 능력 | 발동(후속 포함) | 발사 | 적중 | 피해 | 처치 | 특징 |
|---|---|---|---|---|---|---|
| seeker | 5 | 5 | 9 | 536 | 4 | 제한 유도 + 착탄 원형 |
| marksman | 5 | 5 | 5 | 440 | 4 | 완전 유도 저격 |
| airburst | 4 | 4 | 10 | 584 | 4 | 지점 폭발 |
| chainshock | 7 | 7 | 28 | 464 | 3 | 연쇄 3회·감쇠 0.5 |
| ricochet | 22 | 11 | 22 | 297 | 2 | 적중 시 도탄(후속 11) |
| harvester | 11 | 7 | 19 | 415 | 4 | 처치 시 주변 감속 전이 |

## 4. 성능 (perf.mjs; Intel Xeon @2.30GHz 4코어, Node v22.23.5; 예열 60 tick 제외, step+drain 시간; 같은 컨테이너에서 2회 측정, 실행 간 ±20~30 % 변동)
| 시나리오 | tick | 개체 | 최대 탄 | 이벤트/tick | 적중 | 평균 ms | p95 ms | 최대 ms |
|---|---|---|---|---|---|---|---|---|
| wave-300 (적 300 이동·접촉, 아군 15능력) | 1200 | 168 | 24 | 6.6 | 2388 | 0.27~0.30 | 0.54~0.57 | 1.2~4.6 |
| stress 10 source × 8연장 20회/s, 표적 1000 | 600 | 1010 | 2434 | 53 | 14542 | 0.78~0.86 | 1.41~1.66 | 3.2~3.8 |
| **homing** 10 source × 8연장 유도(360°/s), 이동 표적 1000 | 600 | 1010 | 1200 | 56.7 | 16000 | 0.96 | 1.75~1.83 | 5.7~6.8 |
| **chain16** 10 source 연쇄 16회 20회/s, 표적 1000 | 600 | 1010 | 0 | 170 | 34000 | 0.46~0.54 | 1.50~1.79 | 1.7~4.6 |
| **aggregate** N=1e2 / N=1e8 (논리탄 5, 표적 1000) | 600 | 1001 | 50 | 3.7 | 1000 | 0.065~0.074 | 0.13~0.15 | ≤1.2 |

- 체크포인트(wave-300, 300 tick): 167 KB, snapshot 3.7~4.8 ms, restore 2.4~2.6 ms.
- 집계 N=1e2와 N=1e8의 비용은 같다(병력 수에 비례하지 않음).
- 유도 회전은 투사체당 O(1)이다. 연쇄 단계당 질의는 range 상자로 제한된다(16 jumps ≤ 16 질의).
- **실제 모바일 성능은 미측정·미보장**이다.

## 5. 제약 / P2 백로그
- 반응(struck) 대상 거리를 검사하지 않는다(반격 사거리 무제한).
- 지원(버프) 기여의 정량 귀속이 없다. restore 검증은 버전·해시·참조·유한성 수준이다(손상 검출 checksum은 P01).
- 장애물·지형 차폐, 곡사 장애물 우회, 개체별 정면 방향은 L2에 없다. 현재는 owner가 `setHittable`과 대상 개체로 차폐를 표현한다. 유도탄의 장애물 충돌은 장애물을 hittable 개체로 두면 같은 상대 sweep으로 처리된다.
- `move`는 step 사이 직선 경로로 근사한다. 후속·연쇄는 대상의 현재 위치를 기준으로 한다.
- 은퇴 원장은 이벤트로만 개별 방출한다(P01 소비 순서 계약 필요). overflow 집계는 label별로 나누지 않는다.
- 이벤트·후보 배열의 tick 할당 축소. 대량 탄은 GC 압력이 있다.

## 6. 후속 연결 인계 (CD-M: 실제 연결·콘텐츠 매핑·밸런스 위주. L2 판정 기능은 이번 PR에서 완결)
| owner | 연결 지점 / 결정 필요 |
|---|---|
| B01 BattleStep | L2 `step()`을 `07.attack` 대체 후보로 호출한다(차등 시험 필수). 이동 AI는 `move`, 스폰·순간이동은 `place`. checkpoint에 `snapshot()`을 포함한다. |
| B02 본대 (CD-M01) | 본대 = port 개체, `setBase(D(N))`. 논리탄 수·N→D·반올림·한도. 기존 분할 피해의 탄별 계수 환산(D01) 차이 대장. 가상 개별 탄 확률 정책. 본대 일반 총기는 spawn `guidance:'none'`. |
| CD-M02 특수병·영웅·무기 | 무기 역할 표(SMG=light, 라이플=sniper 계열, 샷건=shotgun, 중화기=heavy, 저격총=sniper; 사용자 제안안)를 `homing`/`chain`/`cast` 데이터로 매핑한다. 실제 회전율·탄속·연쇄 수치는 밸런스 승인 대상. 방탄·AP 가치의 병력 확보·회복 재매핑. |
| B03 게이트·병력 | `port` 이벤트를 병력 손실 장부로 변환한다(adapter fixture가 계약 예시). 숫자 게이트는 L2 밖이다. |
| B04 적·보스 (CD-M03) | 적 회복 없음. 보스 추가 피해 상한은 L2에 없다(비교·이행 레거시만). HP·상성(대형)·패턴 재밸런스. 보스 처형 면역은 `killable:false`. |
| B05 회복·상태 | port heal → 병력 회복 장부(cap). DoT·stat 그룹 ID 분류와 수치(D07). |
| M/G 생존 정책 | 특수병 손실 비례 사망(K, 판정 단위·RNG 순서), 영웅 생존, 시설 장부. L2는 port 이벤트와 `killable`만 제공한다. |
| P01/A01 | **순서 계약:** step → `drainEvents()`(port·retire 포함) 소비·장부 적용 → `setBase` 재주입 → checkpoint. v3·catalogHash 불일치는 거절한다. A01 admission에서 L2 contracts 병합과 source `guidance` 정책. |
| U02 | 이벤트 투영: activate/hit/damage/heal/kill/port/status/displace/expire/detonate/chain/cast/retire. 논리탄과 그래픽 탄 분리, 유도 궤적·연쇄 표현. |
| SW | 제품 import 시점에 SHELL을 등록한다(현재 미등록이 정상). |

다음 담당: [테스트]/독립 Chat 재검토(CD-E02). 새 head를 고정해 E02-R01·03R·06R·07R·08R·09R·R02와 §3 범위를 확인한다.
