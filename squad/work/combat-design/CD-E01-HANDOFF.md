# CD-E01 — 요구사항 추적·검증 결과·성능·후속 인계
기준 main `e4b20441b01c5a360f16407ec1963bb8e9ee7f7d`(#296 `1161a8a2…` 머지 완료 → 선행 PR 대기 없음). 계약: [CD-E01-L2-CONTRACT](CD-E01-L2-CONTRACT.md). 작업 계약: [COMBAT-TRANSITION §2](COMBAT-TRANSITION.md#cd-e01--독립-엔진-구현-작업지시).

## 1. 산출물
| 구분 | 경로 |
|---|---|
| 엔진 | `squad/assets/battle/l2/{contracts,geometry,engine}.js` |
| 시험용 Catalog/fixture (제품 아님) | `squad/tests/ar-cd-e01/fixtures.mjs` |
| 독립 시뮬레이션 harness | `squad/tests/ar-cd-e01/harness.mjs`, CLI `node squad/tests/ar-cd-e01/sim.mjs` |
| 단위/계약 시험 (squad-ar-light 자동 대상) | `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` |
| 성능 측정 (수동, CI 아님) | `node squad/tests/ar-cd-e01/perf.mjs` |

## 2. 요구사항 추적 (원 작업 지시 → 구현 → 증거 → 판정)
요구사항은 사용자 CD-E01 지시(1~9절)와 COMBAT-TRANSITION §2에서 추출. 시험 번호 = unit.mjs `ok N`.
| 요구 | 구현 | 증거 | 판정 |
|---|---|---|---|
| 4×4 단일 상성표, 테스트 값 주입, 방어력/관통/원소저항/보호막 없음 | `l2affinity` 스키마, engine `AFF[at][defense]` | #3 16칸, #2 칸 누락 거절 | 충족 (실배율 미결) |
| 공격력·공격속도 독립 | `base.attack/attackSpeed`, 유효 주기 `period/attackSpeed` | #4 (×2 공격력→피해×2·횟수 동일, ×2 속도→횟수×2·피해 동일) | 충족 |
| 단발/연발/점사/산탄 = 변수 조합(무기별 코드 없음) | volley/burst/spread/period | #5, #20, sim 표 | 충족 |
| 표적: 전방·특정·지점·자기, 최소 자동 선정 | `targeting.mode`, `select: nearest|mostInjured` | #9, #15, #19, #20 | 충족 |
| 대상 필터 아군/적군/자신 | `filter` + `eligible` | #15, #2 조합 거절 | 충족 |
| source별 전력 독립·성장과 탄 피해 분리 | 개체 `base`, act snapshot | #6 | 충족 |
| 발동 예산 → 다발 분배, 발사 수로 총피해 불증가 | `unit = atk·coef/(volley·burst·pulses)` | #5 (총합 30 보존) | 충족 |
| 발사 후 능력치 변경 비소급 | act `atk/unit` 고정 | #6 (발사 후 attack 1000, source 제거) | 충족 |
| 기여도·실피해 source별 추적 | `ledger` (+byAbility) | #6, #8 (초과 피해 제외) | 충족 (지원 기여 정량 미구현→§5) |
| 본대 집계 경계(병사 개체 없음) | `vitals:'port'` + `setBase` | #6, #14 port 피해 이벤트 | 충족 (병력 변환은 adapter) |
| 즉시·투사체·공간 영역, 지점 지연 착탄, 유도 없음 | `l2delivery` 3종 | #9, #19, #20 | 충족 |
| 단일·원·폭 있는 직선·부채꼴, 경계 | geometry + `applyShape` | #9 (경계값 포함/제외) | 충족 |
| 탄체 충돌 / 명중 범위 / 지속 영역 구분 | projectile.radius / shape on projectile / area | #7, #20 rocket·gas | 충족 |
| 관통: 최대 대상·잔여 피해·재적중 제한 | `pierce{maxTargets,retain}`, `hits[]` | #8, #7 | 충족 |
| 고속 탄 누락·중복 적중 방지 | `sweepCircle` 최초 접촉 정렬 | #7 (15m/tick) | 충족 (§5 대상 이동 sweep 제외) |
| 효과 5종(체력·능력치·행동 제한·위치·조건 처치) | `l2op` | #10~#13, #20 | 충족 |
| 피해/회복 의미 분리, 회복 상성·피격 없음, 부활 금지, 중복 처치 방지 | `changeHp`, `kill` | #11, #8 | 충족 |
| 처치: 조건·면역·공통 사망 처리 재사용 | `execute` + `when` + `killable` | #10, #2 | 충족 |
| 상태 명칭별 코드 없음 | op 조합만 | #21 소스 검사 | 충족 |
| 발동 기준 7종 구분 | trigger + 상태 주기 + 반응 + when | #13, #14, #12 | 충족 |
| 중복 발동 방지·재발동/지속/재적용/중첩 최소 정책 | `perActivation`, `targetCooldown`, refresh/stack/ignore | #12, #13, #10 | 충족 (수치 fixture) |
| 18개 대표 공격 데이터 조합 | fixtures `REPRESENTATIVE` | #20, sim 표 | 충족 |
| 신규 능력 ID·source 종류 데이터만으로 동작, ID 의존 없음 | — | #21 | 충족 |
| 동일 seed/입력 동일 결과, 세션 격리 | 세션별 state/rs, 모듈 전역 가변 상태 없음 | #16 | 충족 |
| 스냅샷/복구 동일 결과, 비행 탄·지속 효과 복구 | JSON state | #17 (탄·예약·상태·gate 존재 확인 후 400 tick 이벤트·digest·원장 일치) | 충족 |
| 잘못된 데이터·참조·금지 조합 거절 | C01 + semantic + `admitSpawn` | #2, #18, #17 | 충족 |
| 기존 제품 경로·기대값 불변 | 제품 import 없음, SW 미등록 | #22, 아래 §3 회귀 | 충족 |
| 성능 실측(공격/탄/대상/시간/환경) | perf.mjs | §4 | 충족 (모바일 미측정) |
| 책임 경계(분대·게이트·AI·보스·웨이브·시설·정산·저장·UI·표현) | 외부 명령/port/이벤트만 | 계약 §4.1, #22 | 정상 이관 (CD-M01~05) |

## 3. 실행 결과 (2026-12-12, 이 세션 로컬, Node v22.23.5, linux x64)
- `node --experimental-default-type=module --test squad/tests/ar-cd-e01/unit.mjs` → **22/22 pass**.
- squad-ar-light 동등 로컬 실행: 변경 JS 문법 검사 8파일 통과, core import smoke 통과, `node --experimental-default-type=module --test squad/tests/ar-*/unit.mjs` → **110/110 pass**(기존 ar-* 88 + 신규 22).
- 기존 전수 `node --test squad/tests/run.mjs` → tests 84 / **pass 61 / fail 0** / todo 23(기존 TODO, K01 인수 기록과 동일) / 284 s. 제품 파일 무변경 확인용.
- 미실행(DEFERRED, 무관): 브라우저/전수 다른 `*.mjs`, T01/K01 고정 oracle parity(제품 규칙·호출부 무변경), 실기 모바일.
- `node squad/tests/ar-cd-e01/sim.mjs` (seed 7, 6초, source attack 20, 대상 6체 HP 100):

| 능력 | 발동 | 발사 | 적중 | 피해 | 회복 | 처치 | 특징 |
|---|---|---|---|---|---|---|---|
| pistol | 13 | 13 | 11 | 200 | 0 | 2 | 단발 직선 |
| rifle | 31 | 31 | 11 | 200 | 0 | 2 | 반복 |
| machinegun | 76 | 152 | 36 | 200 | 0 | 2 | 고속·2연장 |
| burst | 7 | 19 | 11 | 200 | 0 | 2 | 3점사 |
| shotgun | 7 | 42 | 30 | 317.33 | 0 | 2 | 6펠릿 분배 |
| sniper | 4 | 4 | 5 | 450 | 0 | 4 | 관통 |
| rocket | 4 | 4 | 7 | 572 | 0 | 5 | 명중 후 원형 |
| mortar | 3 | 3 | 6 | 472 | 0 | 4 | 지점 지연 착탄 |
| laser | 7 | 7 | 6 | 200 | 0 | 2 | 직선 즉시 |
| flamer | 5 | 5 | 37 | 353.6 | 0 | 2 | 부채꼴 지속+화상 |
| frost | 11 | 11 | 11 | 198 | 0 | 0 | 피해+감속 |
| gas | 2 | 2 | 42 | 519.25 | 0 | 3 | 지속 영역+중독 중첩 |
| shock | 6 | 6 | 6 | 212 | 0 | 1 | 즉시+기절(발동당 1) |
| impact | 3 | 3 | 12 | 572 | 0 | 5 | 범위+넉백 |
| executioner | 5 | 5 | 4 | 120 | 0 | 4 | 조건 처치 |
| healgun | 13 | 13 | 13 | 0 | 50 | 0 | 아군 회복 |
| healzone | 2 | 2 | 28 | 0 | 56 | 0 | 반복 범위 회복 |
| warcry | 1 | 1 | 4 | 0 | 0 | 0 | 한시 공격력 강화 |

## 4. 성능 (perf.mjs, 이 컨테이너: Intel Xeon @2.30GHz 4 cores, Node v22.23.5; JIT 예열 60 tick 제외, step+drain 시간)
| 시나리오 | tick | 개체(종료) | 최대 탄 | 이벤트/tick | 적중 | 평균 ms | p95 ms | 최대 ms |
|---|---|---|---|---|---|---|---|---|
| wave-150 (적 150 이동+접촉 반응, 아군 7 source 15능력) | 1200 | 24 | 24 | 4.9 | 1685 | 0.09 | 0.27 | 1.07 |
| wave-300 | 1200 | 163 | 23 | 6.4 | 2363 | 0.23 | 0.45 | 0.74 |
| stress 10 source × 8연장 20회/s, 표적 400 | 600 | 410 | 2368 | 53 | 14608 | 0.64 | 1.13 | 3.22 |
| stress 표적 1000 | 600 | 1010 | 2434 | 53 | 14542 | 0.70 | 1.13 | 1.63 |
체크포인트(wave-300, 300 tick 시점 개체 278·탄 12): JSON 151 KB, snapshot 1.2 ms, restore 1.6 ms. 측정값은 실행마다 ±수십 % 변동.
점검: 후보 탐색은 4 m 균일 grid(AABB 질의) — 투사체/모양/자동 표적이 전체 개체를 매 tick 순회하지 않음(grid 재구성은 위치 변경 시 1회/step). 효과 호출은 적중·주기·반응에 한정, 재귀 없음(depth 1). 할당: 투사체별 후보 배열·이벤트 객체가 tick당 생성(대량 탄에서 GC 압력 원인) → P2 최적화 후보. **실제 모바일 성능은 미측정·미보장**(CD-M 통합 시 390×844 실기에서 측정).

## 5. 제약 / P2 백로그 (P0/P1 없음으로 자체 판정, 독립 검토 CD-E02 필요)
- 대상 이동 자체는 sweep하지 않음(외부 AI가 tick마다 위치 지정). 매우 빠른 대상+탄의 상대 운동 누락 가능 → 실측 후 필요 시 상대속도 sweep.
- source 고정 영역(화염)은 source 기절 중에도 남은 펄스 지속(연발은 취소). 정책 통일 여부 결정 필요.
- 반응(struck) 대상 거리 무검사(반격 사거리 무제한). 필요 시 range 적용.
- 지원(버프) 기여 정량 귀속 없음, `restore` 구조 검증은 버전/해시/참조 수준(손상 검출은 P01 checksum).
- 장애물/지형 차폐, 곡사 장애물 우회, 개체별 정면 방향, 대상 우선순위(강적 HP 가중·전선 우선) 미구현 — 필요 능력 이관 시 심사(TOBE §5).
- 이벤트/후보 배열 tick 할당 축소, 좌표 한계 ±100 km(grid 키).

## 6. 후속 연결 인계 (CD-M01~05; 제품 연결은 별도 승인)
| 기존 owner | 연결 지점 |
|---|---|
| B01 BattleStep | L2 `step()`을 `07.attack` 단계 대체 후보로 호출(B01 순서·slot 계약 유지, 차등 시험 필수). DT/tick 동기, 세션은 BattleState의 L2 slice로 보관(checkpoint에 `snapshot()` 포함). |
| B02 본대 | 본대 = `vitals:'port'` 개체 1개, 매 tick `setBase({attack: D(n)/HZ 환산, attackSpeed})`, 위치는 `place`(좌우 조작). 기존 fireAcc/volley·피해 한도·반올림 동등성은 CD-M01 차등. |
| B01/B03 병력·게이트 | `port` 이벤트(`mode,amount,src,cause`)를 병력 손실/회복 장부로 변환(removeMen/addMen, 호위·전멸 순서 유지). 숫자 게이트는 L2 밖. |
| B05/M02 특수병·영웅 | 능력 정의를 `l2ability/l2effect`로 이식, 성장 결과는 `setBase`로 주입, 수동 스킬은 `activate`. 원장 byAbility로 source/능력 귀속. |
| B04 적·보스 | 이동/페이즈/예고는 B04가 `place/setHittable/spawn/remove`. 보스 피해 budget·처형 면역은 `killable:false` + 모드 정책 adapter(D04 결정 후). |
| G03/M03 시설 | 시설=building 개체 또는 port vitals(파손 장부 외부). 시설 공격=능력 슬롯. |
| P01/A01 | `snapshot()`/`restoreL2Session`을 battle checkpoint에 포함, catalogHash/rulesVersion 불일치 거절 유지. 제품 Catalog admission(A01)에서 L2 contracts 병합(네임스페이스 충돌 검사). |
| U02 | `drainEvents()`(activate/hit/damage/heal/kill/port/status/displace/expire)와 `projectiles()/pending()` 투영만 읽음. 곡선 궤적·탄 그래픽 수는 표현. |
| SW | 제품 import 시점에 생성 담당이 SHELL 등록(현재 미등록이 정상). |
다음 담당: [테스트]/독립 Chat 검토(CD-E02) — 정확한 PR head 고정, P0/P1 판정. 이후 CD-M01 착수 승인 및 B01/B02/B04 관련 기준선.
