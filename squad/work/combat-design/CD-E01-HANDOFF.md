# CD-E01 — 요구사항 추적·검증 결과·성능·후속 인계 (v4)
기준 main `e4b20441b01c5a360f16407ec1963bb8e9ee7f7d`. 계약: [CD-E01-L2-CONTRACT](CD-E01-L2-CONTRACT.md) v4. 작업 계약: [COMBAT-TRANSITION §2](COMBAT-TRANSITION.md#cd-e01--독립-엔진-구현-작업지시). 리뷰 이력은 PR #297의 CD-E02 댓글(최초 HOLD → §0 추가 결정 → 재검토 HOLD + 범위 확대 → v3 재검토 HOLD + 사용자 5×4 결정)에 있다.

## 1. 산출물
| 구분 | 경로 |
|---|---|
| 엔진 | `squad/assets/battle/l2/{contracts,geometry,engine}.js` |
| 시험용 Catalog/fixture (제품 아님; 아군 HP 회복 healgun/healzone은 비제품) | `squad/tests/ar-cd-e01/fixtures.mjs` (공격 분류 5 `l2attack`, 상성 `l2affinity:test`(칸별 구분값)·`l2affinity:initial`(사용자 초기 후보), 대표 18 + 확장 6: `REPRESENTATIVE`, `EXTENDED`) |
| port 소비 계약 fixture (시험 전용) | `squad/tests/ar-cd-e01/adapter.mjs` |
| 독립 시뮬레이션 | `squad/tests/ar-cd-e01/harness.mjs`(초기 무기 후보 비교 `CANDIDATE_WEAPONS`·`candidateMatrix` 포함), CLI `node squad/tests/ar-cd-e01/sim.mjs` |
| 단위·계약 시험 (squad-ar-light 자동 대상) | `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` |
| 성능 측정 (수동, CI 아님) | `node squad/tests/ar-cd-e01/perf.mjs` |

## 2. 요구사항 추적 (원 지시 + 사용자 후속 결정 → 구현 → 증거 → 판정)
출처는 CD-E01 지시(1~9절), COMBAT-TRANSITION §2, CD-E02 검토 §0·§1-A, 재검토 §3, v3 재검토, 2026-12-12 사용자 5×4 추가 결정이다. 증거의 #N은 unit.mjs의 `ok N`이다.
| 요구 | 구현 | 증거 | 판정 |
|---|---|---|---|
| **5×4 단일 상성**(SMG/라이플/샷건/중화기/저격총 × 인간형/방패형/대형/건물형), 공격 분류는 Catalog 데이터, 20칸·누락/중복/미등록 거절, 라이플/저격 구분, 별도 방어·방탄·AP·보스 추가 상한 없음 | `l2attack`, `l2affinity.rows`, `assertAffinityCoverage`, `AFF.get(at)[defense]` | #3, #2, #22, sim 후보 표 | 충족 (초기 후보 값은 비교용, 실배율 미결) |
| 공격력·공격속도 독립 | `period/attackSpeed`(≥DT) | #4 | 충족 |
| 단발·연발·점사·산탄 = 변수 조합 | volley/burst/spread/period | #5, #21, sim | 충족 |
| 표적 전방·특정·지점·자기, 결정론 자동 선정 | `targeting`, `nearest`/`mostInjured` | #10, #16, #20, #21 | 충족 |
| 필터 아군/적군/자신 | `filter` | #16, #2 | 충족 |
| 탄별 피해: 1회 = 공격력×계수, 적중 탄 합산 | `unit = atk·coef` | #5 | 충족 |
| 본대 집계 논리탄 §1-A (N 1e2…1e8, 개체·탄·RNG 불변, 이중 배수 없음) | port + `setBase(D)` + 고정 volley | #6, perf aggregate-N1e2/N1e8 | 충족 (N→D는 B02) |
| 발사 후 변경 비소급, source별 귀속 | act snapshot, ledger | #7, #32 | 충족 |
| 원장 보존 한도(고유 label 포함) | retire 이벤트 + label 집계 64 + overflow | #30 | 충족 |
| 즉시·투사체·영역, 지점 지연 착탄, 지점 폭발(연발도 확정 지점) | `l2delivery`, `det`, point 방향 재계산 | #10, #20, #38, #46 | 충족 |
| **유도: 무유도/제한/완전을 한 규칙으로, 실제 충돌로만 적중, 목표 상실, source별 허용** | `homing{turnRateDeg,onLost}`, `guidanceOf`, spawn `guidance` | #37, perf homing | 충족 (수치 fixture) |
| 단일·원·직선·부채꼴 경계 | geometry | #10 | 충족 |
| 관통·잔여·재적중 제한 | `pierce`, `hits[]` | #9, #8 | 충족 |
| 고속 탄·이동 대상·폭발탄 교차 누락/오적중 방지 | 상대 sweep, 접촉 시점 판정, 마지막 구간 비율 f | #8, #26, #33, #47 | 충족 |
| 효과 5종 + 후속 | `l2op` + `cast` | #11~#14, #21, #40 | 충족 |
| **연쇄 전격**(횟수·거리·감쇠·미방문·동률·처리량) | `chain`, `runChain` | #39, perf chain16 | 충족 |
| **도탄·상태 전이**(관통·후속 공격·처치 시 주변 상태) | `cast` 후속(self/target, depth 1, 재귀 금지, 후속 효과는 hit trigger만) | #40, #2, #48 | 충족 |
| 피해/회복 분리, 부활 금지, 단일 처치, 적 회복 없음 | `changeHp` | #12, #9 | 충족 (아군 HP 회복은 비제품) |
| 처형 조건·면역, 보스 확률 처치 제외 | `execute` + `killable:false` | #11, #41 | 충족 |
| **합의 상태 규칙**: DoT·stat 같은 그룹 최강/다른 그룹 누적, 기절·빙결 갱신이 단축하지 않음, 중복 제한 | 키 인스턴스 + `strongest`(그 시각 유효 인스턴스만), refresh=max, `targetCooldown` | #24, #32, #41, #45, #13, #14 | 충족 |
| 지속 공격·기절 (§0): 종속 출력은 영구 중단, 독립 출력은 유지 | act `halt` (부여 시·명령·step sweep) | #27, #36 | 충족 |
| 발동 기준 7종·한도 | trigger·상태 주기·반응·when | #14, #15, #13 | 충족 |
| tick당 1회 발동(자동·수동·반응 공통) | `fired` | #29, #35 | 충족 |
| 18 대표 + 확장 조합 데이터만으로 실행, ID 분기 없음 | fixtures | #1, #21, #22, #42 | 충족 |
| 결정론·세션 격리·정지 보장 | 세션 상태, `MIN_INTERVAL`, 주기 상한 | #17, #25 | 충족 |
| 스냅샷/복구 동일 결과(비행 탄·유도·상태·예약) | JSON state v4, 현재 rules/schema 버전만 허용 | #18, #6, #24, #34, #37, #44, #49 | 충족 |
| 잘못된 데이터·참조·조합·비유한·과대 수치 거절, 작업량 제한 | C01 + semantic + 상한 + grid 상한 + **발동당·능력당·세션 예약 상한** | #2, #19, #28, #31, #34, #44, perf flood | 충족 |
| port 소비 계약(병력 손실·회복, 특수병 확률 사망(선형·지수 비교), D(N) 재주입) | 시험 전용 adapter, `deathChance` | #43, #50 | 충족 (정책 수치는 owner) |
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

### 재검토 (head `b9c6cd7`, HOLD P0 1 / P1 6 + 범위 확대) → `fc22201`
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

### v3 재검토 (head `fc22201`, HOLD P0 1 / P1 4) + 사용자 5×4 결정 → 이번 head
| ID | 원인 | 조치 | 증거 |
|---|---|---|---|
| E02-V3-01 (P0) | 개별 상한만 있어 delay 100 s·매 step 발동 영역의 예약이 무한 증가(64×64×600 컴파일 승인) | ① 발동당 volley×burst ≤ 256 ② 능력당 지속 예약량(공격속도 1) ≤ 2048을 컴파일에서 거절 ③ 세션 `state.work` 선예약 ≤ 4096, 초과 발동은 `saturated` 거절(자동·수동·반응) ④ 영역 펄스를 영역당 레코드 1개로 압축(시각 동일) | #44(선예약 제거 시 4191로 초과 → 실패 확인), #2, perf flood |
| E02-V3-02 | 이미 만료된 강한 DoT가 같은 그룹 비교에 남아 약한 DoT를 억제 | `strongest(e, ref, τ)`: 적용 시각 τ에 유효한 인스턴스만 비교, 마지막 정상 tick 유지 | #45 [20,10,10,…] |
| E02-V3-03 | point 연발이 발동 당시 방향으로 고정되어 source 이동 후 다른 지점에 착탄 | point 모드는 발사마다 현재 위치→확정 지점 방향, point 분산 거절 | #46, #2 |
| E02-V3-04 | 마지막 짧은 비행 구간에서 대상의 전체 step 이동을 sweep | 대상 경로를 같은 비율 f로 잘라 sweep, 폭발 접촉 시각 s·f | #47(음성·양성) |
| E02-V3-05 | 후속 능력의 activation 효과가 승인되지만 무시됨 | 후속 능력 효과는 hit trigger만 허용(그 외 COMBINATION) | #48 |
| 비차단: 버전 | 구 rules/schema로 컴파일한 Catalog가 세션 생성·복구됨 | `compileL2Catalog` 버전 고정, 세션 생성·복구에서 현재 버전만 허용, v4 | #49 |
| 사용자: 5×4 | 4×4 고정 분류 | 공격 분류 `l2attack` Catalog 데이터, `l2affinity.rows` 20칸, 누락 REQUIRED·중복 DUPLICATE_REF·미등록 REF_MISSING, 라이플 분리, 초기 후보표 `l2affinity:initial` | #3, #2, #22, sim |
| 사용자: 초기 후보 | — | 무기 5종 초기 후보(발동/탄속/사거리/유도)를 비교 시뮬레이션으로 실행(탄당 계수 1, 비밸런스) | sim 후보 표 |
| 사용자: 특수병 사망식 비교 | — | adapter `deathModel` 선형 min(1,KL/N) / 지수 1−(1−L/N)^K, 지수식 분할 불변 시험 | #50 |

### v4 재검토 (head `dcdadbf`, P0 0 / P1 1) → 이번 head
| ID | 원인 | 조치 | 증거 |
|---|---|---|---|
| E02-V4-01 | 지점 도달 폭발이 step 종료 위치로 판정 | 도달 시각 f의 보간 위치로 판정(충돌 폭발과 같은 `opt.s`) | #51(진입·이탈 반례, 수정 되돌리면 실패) |

### 최종 검증 (head `aeae786`, P0 0 / P1 1) → 이번 head
| ID | 원인 | 조치 | 증거 |
|---|---|---|---|
| E02-V5-01 | 취소된 연발·source 종속 펄스가 예정 시각까지 예약량을 점유해 새 공격이 `saturated` | 중단 즉시 큐에서 제거하고 `work`·act 참조를 1회 반환. 같은 tick 처리 중 항목은 재삽입하지 않음. 발사된 탄·fixed 영역 유지. rules/state 5 | #52(반례 3780→0·즉시 재발동·복구, 같은 tick 반응 기절, 탄·장판 유지; 수정 전 엔진에서 실패) |

## 3. 실행 결과 (2026-12-12, 로컬 Node v22.23.5, linux x64, 이번 head 작업 트리)
- `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` → **52/52 pass**.
- squad-ar-light 동등:
  - 변경 JS `node --check` 통과.
  - core import smoke 통과.
  - `node --experimental-default-type=module --test squad/tests/ar-*/unit.mjs` → **140/140 pass**(기존 88 + 52).
- 기존 전수 `node --test squad/tests/run.mjs` → 이번 head 코드에서 재실행: tests 84 / pass 61 / fail 0 / todo 23(기존 TODO), 285 s.
- 수정 효과 확인: V3-01·02·03·04 수정을 각각 되돌리면 해당 시험(#44~#47)이 실패함을 확인했다(작업 트리 임시 변경 후 원복).
- 미실행(DEFERRED): 브라우저·다른 전수 `*.mjs`, T01/K01 oracle parity(제품 규칙·호출부 무변경), 실기 모바일.
- `node squad/tests/ar-cd-e01/sim.mjs` (seed 7, 6초, source attack 20, 대상 6체 HP 100):
  - 대표 18종: rifle만 공격 분류가 rifle로 바뀌어(시험표 인간형 1.1) 발동 31·적중 10·피해 200·처치 2이고, 나머지 17종은 v3와 같다(pistol 200/2처치 … gas 411.5, healzone port 회복 이벤트 7). 펄스 압축 후에도 gas·flamer·healzone 값이 같다.
  - 확장 6종:

| 능력 | 발동(후속 포함) | 발사 | 적중 | 피해 | 처치 | 특징 |
|---|---|---|---|---|---|---|
| seeker | 5 | 5 | 9 | 536 | 4 | 제한 유도 + 착탄 원형 |
| marksman | 5 | 5 | 5 | 440 | 4 | 완전 유도 저격 |
| airburst | 4 | 4 | 10 | 584 | 4 | 지점 폭발 |
| chainshock | 7 | 7 | 28 | 464 | 3 | 연쇄 3회·감쇠 0.5 |
| ricochet | 22 | 11 | 22 | 297 | 2 | 적중 시 도탄(후속 11) |
| harvester | 11 | 7 | 19 | 415 | 4 | 처치 시 주변 감속 전이 |

  - **사용자 초기 후보 비교**(`l2affinity:initial`, 공격력 1·탄당 계수 1·샷건 6펠릿 20°, 10초, 15 m 단일 대상; 밸런스 아님, 역할 표현 확인용):

| 무기 | 인간형 | 방패형 | 대형 | 건물형 | 횡이동 4 m/s 인간형 |
|---|---|---|---|---|---|
| SMG (10/s, 48 m/s, 무유도) | 107.8 | 88.2 | 98 | 98 | 15.4 |
| 라이플 (5/s, 80 m/s, 무유도) | 50 | 60 | 60 | 50 | 5 |
| 샷건 (3/s, 35 m/s, 6펠릿, 무유도) | 87 | 40.6 | 58 | 87 | 43.5 |
| 중화기 (0.5/s, 25 m/s, 제한 유도 90°/s, 원형 2 m) | 4 | 6 | 7.5 | 7.5 | 4 |
| 저격총 (1/s, 150 m/s, 완전 유도) | 12 | 15 | 13 | 5 | 12 |

    무유도 3종은 횡이동 대상에 명중률이 크게 떨어지고 유도 2종은 유지된다. 탄당 계수가 미확정이어서 무기 간 절대 피해 비교는 의미가 없다.

## 4. 성능 (perf.mjs; Intel Xeon @2.30GHz 4코어, Node v22.23.5; 예열 60 tick 제외, step+drain 시간; 같은 컨테이너에서 다른 작업 없이 2회 측정, 실행 간 ±20~30 % 변동)
| 시나리오 | tick | 개체 | 최대 탄 | 최대 예약량 | 이벤트/tick | 적중 | 평균 ms | p95 ms | 최대 ms |
|---|---|---|---|---|---|---|---|---|---|
| wave-300 (적 300 이동·접촉, 아군 15능력) | 1200 | 165 | 24 | 27 | 6.6 | 2378 | 0.23~0.29 | 0.44~0.59 | 0.8~1.6 |
| stress 10 source × 8연장 20회/s, 표적 1000 | 600 | 1010 | 2434 | 2434 | 53 | 14542 | 0.71~0.85 | 1.10~1.70 | 1.5~4.5 |
| **homing** 10 source × 8연장 유도(360°/s), 이동 표적 1000 | 600 | 1010 | 1200 | 1200 | 56.7 | 16000 | 0.84~0.98 | 1.53~1.83 | 2.8~3.5 |
| **chain16** 10 source 연쇄 16회 20회/s, 표적 1000 | 600 | 1010 | 0 | 0 | 170 | 34000 | 0.44~0.50 | 1.47~1.67 | 1.7~3.5 |
| **aggregate** N=1e2 / N=1e8 (논리탄 5, 표적 1000) | 600 | 1001 | 50 | 50 | 3.7 | 1000 | 0.058~0.085 | 0.13~0.17 | ≤1.5 |
| **flood-live** (V3-01 최악 허용: 64×4 영역, 매 step 발동·매 step 펄스, 10 source, 표적 1000) | 600 | 1010 | 0 | **4054 ≤ 4096** | 27863 | 8.36M | 15.6~18.3 | 19.5~24.1 | 38~56 |
| **flood-long** (64×4 영역, 5초 지연 후 600펄스, period 3 s, 10 source) | 600 | 1010 | 0 | **3855 ≤ 4096** | 15307 | 4.59M | 8.0~8.3 | 17.3~19.2 | 22~50 |

- 체크포인트(wave-300, 300 tick): 166 KB, snapshot 3.5~3.7 ms, restore 2.2~2.7 ms.
- 집계 N=1e2와 N=1e8의 비용은 같다(병력 수에 비례하지 않음).
- 유도 회전은 투사체당 O(1)이다. 연쇄 단계당 질의는 range 상자로 제한된다(16 jumps ≤ 16 질의).
- **예약량 상한:** 허용된 최악 조합으로 10개 source를 쌓아도 예약 레코드·메모리는 4096 이하로 유지된다(이전: 5 tick에 566 → 무한 증가). 다만 상한에 도달한 상태에서 **모든 레코드가 매 step 펄스하는** 적대적 조합은 step당 약 2.8만 이벤트·평균 16~18 ms(desktop)로 프레임 예산을 넘는다. 작업량은 유한하고 결정론적이지만, 이런 콘텐츠는 제품 admission(A01)에서 예산으로 막아야 한다(§5).
- **실제 모바일 성능은 미측정·미보장**이다.

## 5. 제약 / P2 백로그
- 반응(struck) 대상 거리를 검사하지 않는다(반격 사거리 무제한).
- 지원(버프) 기여의 정량 귀속이 없다. restore 검증은 버전·해시·참조·유한성 수준이다(손상 검출 checksum은 P01).
- 장애물·지형 차폐, 곡사 장애물 우회, 개체별 정면 방향은 L2에 없다. 현재는 owner가 `setHittable`과 대상 개체로 차폐를 표현한다. 유도탄의 장애물 충돌은 장애물을 hittable 개체로 두면 같은 상대 sweep으로 처리된다.
- `move`는 step 사이 직선 경로로 근사한다. 후속·연쇄는 대상의 현재 위치를 기준으로 한다.
- 은퇴 원장은 이벤트로만 개별 방출한다(P01 소비 순서 계약 필요). overflow 집계는 label별로 나누지 않는다.
- 이벤트·후보 배열의 tick 할당 축소. 대량 탄은 GC 압력이 있다.
- **상한 도달 시 step 비용:** 세션 예약량은 4096으로 유한하지만, 영역 하나당 펄스·대상 수(maxTargets ≤ 1000)에 비례하는 step 비용은 상한에서 수십 ms가 될 수 있다(§4 flood-live). 콘텐츠별 예산(초당 펄스×대상)은 A01 admission·CD-M 데이터 검수 몫이며, 필요하면 `MAX_PENDING`을 제품에서 낮출 수 있다.
- `saturated`는 자동 발동에서 매 tick 재시도한다(슬롯당 tick 1회 이벤트). 우선순위·공정 분배 정책은 없다(세션 전체 선착순).

## 6. 후속 연결 인계 (CD-M: 실제 연결·콘텐츠 매핑·밸런스 위주. L2 판정 기능은 이번 PR에서 완결)
| owner | 연결 지점 / 결정 필요 |
|---|---|
| B01 BattleStep | L2 `step()`을 `07.attack` 대체 후보로 호출한다(차등 시험 필수). 이동 AI는 `move`, 스폰·순간이동은 `place`. checkpoint에 `snapshot()`을 포함한다. |
| B02 본대 (CD-M01) | 본대 = port 개체, `setBase(D(N))`. 논리탄 수·N→D·반올림·한도. AS-IS `6·N^0.8·WEAPON·(1+0.05·fireLv)` 대비 TO-BE 선형 D(N) 후보는 적 HP 곡선 실측 후 확정(시나리오 1~1e3, 무한 1e3~1e8+; L2 비용은 N과 무관 §4). 기존 분할 피해의 탄별 계수 환산(D01) 차이 대장. 가상 개별 탄 확률 정책. 본대 일반 총기는 spawn `guidance:'none'`. |
| CD-M02 특수병·영웅·무기 | 5×4 공격 분류(SMG=light, 라이플=rifle, 샷건=shotgun, 중화기=heavy, 저격총=sniper)를 제품 `l2attack`/`l2affinity`로 등록하고 무기를 `homing`/`chain`/`cast` 데이터로 매핑한다. 사용자 초기 후보(상성·발동·탄속·사거리·유도, 연쇄 추가 3회·3 m·유지율 0.7, 상태 그룹 후보)는 실측 후 확정. 탄당 계수·산탄 분산·성장 배율 미확정. 방탄·AP 가치의 병력 확보·회복 재매핑. |
| B03 게이트·병력 | `port` 이벤트를 병력 손실 장부로 변환한다(adapter fixture가 계약 예시). 숫자 게이트는 L2 밖이다. |
| B04 적·보스 (CD-M03) | 적 회복 없음. 보스 추가 피해 상한은 L2에 없다(비교·이행 레거시만). HP·상성(대형)·패턴 재밸런스. 보스 처형 면역은 `killable:false`. |
| B05 회복·상태 | port heal → 병력 회복 장부(cap). DoT·stat 그룹 ID 분류와 수치(D07). |
| M/G 생존 정책 | 특수병 손실 비례 사망(K=0.5 권고 시작값, 선형 vs 지수식 선택 — 지수식은 분할 불변 #50, 판정 단위·RNG 순서·회복 순서), 영웅 생존, 시설 장부. L2는 port 이벤트와 `killable`만 제공한다. |
| P01/A01 | **순서 계약:** step → `drainEvents()`(port·retire 포함) 소비·장부 적용 → `setBase` 재주입 → checkpoint. v4·rules/schema·catalogHash 불일치는 거절한다. A01 admission에서 L2 contracts 병합, source `guidance` 정책, 콘텐츠 작업량 예산(`MAX_PENDING` 조정 포함). |
| U02 | 이벤트 투영: activate/hit/damage/heal/kill/port/status/displace/expire/detonate/chain/cast/retire/saturated. 논리탄과 그래픽 탄 분리, 유도 궤적·연쇄 표현. |
| SW | 제품 import 시점에 SHELL을 등록한다(현재 미등록이 정상). |

다음 담당: [테스트]/독립 Chat 재검토(CD-E02). 새 head를 고정해 E02-R01·03R·06R·07R·08R·09R·R02와 §3 범위를 확인한다.
