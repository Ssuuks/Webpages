# DIP-10 — 수직 통합·독립 검증·출시 인수

요구: 전 영역(C09/C10), I01~I12, Q01~Q07, V01~V22, A101~A312 · 단계: V0부터 지속 · 정본 ID 목록: `squad-next/tests/v0-acceptance.test.mjs`, `tests/acceptance-registry.test.mjs`(todo = HOLD, PASS 아님)

## 1. 검증 층

| 층 | 도구 | 실행 시점 | 위치 |
|---|---|---|---|
| L0 타입·경계 | `tsc --noEmit`, `boundaries.test.mjs` | 매 PR(CI) | squad-next |
| L1 계약·단위 | node:test(`tests/*.test.mjs`) | 매 PR(CI) | squad-next |
| L2 결정론·봇 | node:test + 봇 입력 생성기(`tests/bots/*.mjs`) | 전투 변경 PR | squad-next |
| L3 컴파일러 | `tools/content/compile.mjs --check`(+ fixture MD) | 데이터/원고 변경 PR, CI | squad-next |
| L4 브라우저 통합 | Playwright(내장 Chromium, `--trace off`), 실제 IndexedDB, 390×844 | V0-10 이후 매 통합 PR | `squad-next/e2e/`(테스트 담당 소유) |
| L5 실패 주입 | Playwright + 테스트 전용 repository 래퍼(commit 실패/지연/중단) | V0-12, V1~V3 저장 변경 | e2e(출시 번들 제외 빌드 플래그) |
| L6 실기기·성능 | 실제 모바일 1대 이상 + 측정 스크립트 | 마일스톤 인수 | 수동 기록 |
| L7 릴리스 체크 | `npm run release-check` | 출시 후보 | squad-next |

`npm run verify`(L0+L1)는 CI 필수(`.github/workflows/squad-next-contracts.yml`). L2~L5는 V0-01에서 스크립트 추가(`verify:battle`, `verify:content`, `e2e`). 미실행 필수 항목은 HOLD, skip/todo는 PASS 아님.

## 2. 결정론 하네스 (V07~V10, Q01, SV02)

```
runBot(factory, config, catalog, bot): tick마다 input = bot(projection, tick) → session.step(input) → 종료까지
  반환 {result, inputs[], hashes[매 300 tick]}
검사:
  replay: 같은 config + inputs → 같은 result/finalHash
  interleave: 세션 A/B를 tick 교차 진행 → 각각 단독 실행과 동일
  framing: inputs를 프레임 묶음(1/2/5 tick)으로 공급하는 가짜 FrameClock 루프 → 동일
  restore: 임의 tick에서 snapshot → restore → 계속 = 단독 실행
  isolation: project()/drainCues() 임의 호출 삽입 → 동일
봇: idle(무입력), sweep(좌우 왕복), greedy(가장 좋은 게이트 칸 선택, 보스 예고 회피), skill(충전 즉시 스킬)
```

## 3. 저장·정산 하네스 (V11~V16, Q02, Q06, I11, I12)

- Node: `registerSaveContract`를 실제 어댑터에 연결(브라우저 IDB가 정본; Node 단위는 같은 어댑터 코드를 `fake-indexeddb` devDependency로 보조 실행 가능 — 정본 증거는 L4).
- `assertSettlement` 오라클: 기대 보상은 catalog 보상표에서 **테스트가 직접 계산**(구현 함수 호출 금지).
- 실패 주입 래퍼(테스트 빌드 전용): `commit`을 n번째 호출에서 storage-error/지연/페이지 종료로 바꾼다. 시나리오: §DIP-02 7 표 전부.
- 구 앱 격리(Q06/V16): 같은 origin에서 구 `squad` localStorage/IDB/캐시 키 목록을 전후 스냅샷 비교(키·값 동일).

## 4. 콘텐츠·에셋 하네스 (V17~V20, Q05, Q07, AS01)

- `compile --check` 통과 + release profile 컴파일 성공이 출시 후보 조건.
- 공개 누출 검사: 각 마일스톤 진행 상태 fixture(합성 save)마다 HubView/도감 query를 직렬화해 reveal=false id·미공개 이름 문자열이 없는지 검사.
- 필수 에셋 사용처 보고서: unresolved 0(release), 선택 누락은 경고.

## 5. 밸런스·공정성·성능 (BT05/DF03/A311)

| 항목 | 방법 | 기준(초안, 승인 시 확정) |
|---|---|---|
| 스테이지 완주 가능성 | greedy 봇 + 기대 성장 snapshot으로 각 stage 100 seed | 승률·별 분포를 PR에 기록. 기준값은 HL01 승인 |
| 공정 예고 | 모든 보스 패턴 warnSec ≥ fairWarn(필요 이동 거리) | 위반 0 |
| 무한 종료성 | 봇 3종 × 20 seed | 전부 maxTicks 전 종료 |
| 방어 D8/DR | 레거시 측정표(A05/A06, tools/dr3-*) 재현 실험을 새 엔진으로 | 표본·허용 오차는 측정 후 사용자 승인 |
| 프레임 | 390×844, 대상 기기, P01 보스전 최다 엔티티 장면 | 목표 60FPS, p95 프레임 ≤ 20ms(초안) |
| 메모리·장시간 | 무한 25분 봇 + 마을 왕복 50회 | 힙 증가 상한(측정 후 확정), 누수 0 |

## 6. 마일스톤 인수 (판정 가능 조건)

**V0 (최초 플레이)**: V01~V22 전부 PASS + I01 + I11/I12의 V0 범위 + Q01/Q02/Q05/Q06/Q07의 V0 범위. 증거: exact head SHA의 CI run, Playwright 보고(스크린샷은 지정 검증 담당 확인), 실기기 기록.
**V1 (마을 최초 개방)**: V0 회귀 + I02, I03, I05(의료·별50 규칙은 합성 fixture로도 검증), I06/I07 일부 + A101~A112.
**V2 (첫 방어)**: V1 회귀 + I04 + Q03 + A201~A212.
**V3 (본편 기능 완성)**: V2 회귀 + I06~I10 + Q04 + A301~A312 + 42개 요구 각각 traceability의 테스트 ID PASS 또는 HL01/HL02 제외 확인.
**출시**: V3 + C10 + S-DONE ∧ A-DONE + G1/G2 + release-check + 사용자 출시 승인. 미승인 콘텐츠·placeholder로 출시 PASS 금지.

## 7. 릴리스 체크 (`npm run release-check`)

1 release profile 컴파일(provisional 0, required runtime 누락 0) 2 필수 에셋 unresolved 0 3 `verify` + battle/content 하네스 4 번들에 tests/fixtures·실패 주입 코드 없음(빌드 산출물 문자열 검사) 5 구 앱 경로/키/SW scope 충돌 없음 6 L4 e2e 전체 7 성능 측정 기록 존재.

## 8. 독립 검토 운영

엔진/UX PR은 테스트 담당 세션이 exact head에서 관련 층을 실행하고 PR 댓글로 결과를 남긴다(남의 브랜치 커밋 금지). 실패 시 영향받는 후속 작업만 HOLD. 이전 head의 증거는 영향 없는 범위에 한해 SHA와 함께 재사용.
