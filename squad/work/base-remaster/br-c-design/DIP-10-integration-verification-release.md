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
- 에셋 보고서(`content/build/asset-report.json`, DIP-01 §4f): release scope 내 required demand 미해소 0, HOLD/미등록 슬롯 참조 0, 선택 누락은 경고. 납품 manifest의 sourceCommit과 asset-audit 결과(bytes/sha256/치수)를 출시 증거에 첨부.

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

### 6.1 V1~V3 인수 조건 A101~A312 (판정 가능 형태)

정본 ID 목록은 `tests/acceptance-registry.test.mjs`. 각 항목은 **엔진 판정**(합성 fixture로 지금 데이터 없이 판정 가능)과 **실데이터 인수**(승인 데이터 공급 후 같은 테스트를 release catalog로 재실행)로 나눈다. 실데이터가 없으면 엔진 판정 PASS + 실데이터 HOLD로 기록한다(PASS로 합치지 않는다). 공통 판정: 모든 명령은 같은 `commandId` 재전송 시 같은 receipt·재화/지급 변화 0(Q02), 재로드 후 `stateHash` 동일, 재화 음수 0.

| ID | 설정 | 조작 | 합격 기준 | 형태 | 실데이터 |
|---|---|---|---|---|---|
| A101 | P01 L1~L15 stage·encounter | HubView 목록 → 각 stage `start-stage` → 봇 승리 → 정산 | 목록 순서 = (cycle, world, localIndex), 각 RunnerConfig가 catalog encounter와 일치, 15개 모두 maxTicks 안 종료·bestStars 기록, 코드에 stage 번호 분기 0(boundaries) | Node 봇 + Playwright 1경로 | V1-01 |
| A102 | 모루 합류 장면·지급 규칙 | 합류 stage 승리 → 정산 → 장면 스킵/열람 각각 | actor 지급 1회(ledger `actor:<id>`), 재승리·재전송 지급 0, 장면 스킵해도 소유 유지, 합류 notice 1회 | Node + Playwright | 서사 runtime 블록 |
| A103 | 보리 npc 단계·medic | npc-stage 지급 → 다음 출격 | npc stage=accompanying, actor-owned=false(전투 소유 아님), medic 특수병은 unlock 조건대로 snapshot 포함 | Node | V1-01 |
| A104 | L15 보스 승리 | 정산 → reconcile | feature town latch 생성 1회, notice 1회, HubView에 마을 진입, 재로드 후 유지, latch는 조건이 이후 거짓이 돼도 유지 | Node + Playwright | V1-01 |
| A105 | 보리 settled·미소유 | `town()` → 의료 `service-action` | ServiceView.state=open(소유 무관), 비용 지불 후 효과, 부재(dispatch·accompany 아님)면 locked/absent + reason, 명령 거절 시 재화 변화 0 | Node | 데이터 |
| A106 | upgradeTracks | `upgrade-track` 반복 | 비용 = steps[level-1], cap = 참인 CapRule 최대, cap 도달 시 `capped`, 다음 snapshot 수정자 반영, 재전송 이중 차감 0 | Node | HL01 수치 |
| A107 | heroLevel/heroRank/supportSlots | `hero-level`·`hero-rank`·`set-loadout` | level ≤ min(caps, rankCap[rank-1]), 성급 비용은 shards만, 편성은 소유·슬롯 수 이내만, snapshot leader/support 키트(DD29) | Node | HL01 |
| A108 | 별50 grant rule | 별 49 → 정산으로 50 도달 | 49에서 지급 0, 50 도달 정산에서 1회, 이후 재정산·재접속 0, reconcile 반복 ≤ 16(I05) | Node | 정책 데이터 |
| A109 | town-pool 장면 | day 경과 | 생성 = `unitRoll(saveSeed,"pool",day,…)` 결정론(같은 seed 같은 목록), 강조 수 ≤ townRules 상한, stale 조건 참이면 제거, once 장면 열람 후 재생성 0 | Node | 서사 |
| A110 | relationship 규칙·choice 효과 | 선택지 응답·장면 다시보기 | 점수 가산은 발생 건당 1회, bond-level = count(t ≤ points), 임계 통과 시 bond-stage 발생 1회, 모닥불 index 순, 다시보기 가산 0 | Node | 55장면 데이터 |
| A111 | 열람 기록 | `replayFrame`·도감 조회 | 다시보기 전후 revision·stateHash 동일, reveal=false 항목은 직렬화된 view에 id·이름 0(누출 검사) | Node | — |
| A112 | V1 명령 전체 | L5 실패 주입(commit 직전/직후 중단) | 각 명령에서 지급·차감 중복 0, 복구 후 receipt 동일, 미커밋 변경 0 | Playwright L5 | — |
| A201 | P02·P03 stage(÷ 게이트·3칸·door·fork·drum·saw, 적 shield·ice·bomber·cart) | A101과 같음 | applyGate 나눗셈 반올림 규칙 테스트, BT02-c/d(해당 kind), 봇 완주, 결정론 V07 동형 | Node 봇 | V2-04·V2-08 |
| A202 | 첫 경보(UD-02 필수) | 트리거 stage 승리 → reconcile | AlarmRecord 생성 1회, mandatory → 출격 차단·auto/delegate `locked`·AlarmView.auto/delegate null·만료 없음·패배 후 재도전(DF01-c), raid_form 장면 필수 큐, guard feature latch + 해금 장면(feature-unlocked, 공급 시) | Node + Playwright | 서사·V2-04 |
| A203 | 방어 encounter | `start-defense` → 봇 승리 → 정산 | DefenseConfig = guard snapshot + 시설 배치, 결과 승리 → resolved(direct) 1회, 방어 보상 표 적용, receipt 1개 | Node + Playwright | V2-04 |
| A204 | 같은 경보 패배 | 정산 | penalty 1회(penalized), retryAfterFailure면 open 유지·아니면 failed, 부상 대상 = level desc·id asc, 재전송 추가 효과 0 | Node | — |
| A205 | 시설 8 | `facility-buy/upgrade/place` | 비용·한도, 슬롯 1칸 1시설, 판 내 hp·파손 ledger는 정산 후 저장에 남지 않음 | Node | 수치 |
| A206 | 병과·장비 | `guard-class-up`·`equipment-up`·패배 | cap·비용, 부상 중 level-up 거절, guardPower 식(DIP-06 §4)에서 부상 병과 제외, day ≥ injuredUntilDay면 복귀 | Node | 수치 |
| A207 | 자동 방어 | `auto-defend` | p = oddsAt(curve, R), u = unitRoll(saveSeed,"auto",alarmId,attempt), u<p 성공·아니면 failure, 같은 seed 같은 결과 | Node | 곡선 승인 |
| A208 | 위임(UD-07) | feature 해금 → `delegate-defense` | 해금 전 locked, 비용 지불, 해당 경보만 resolved(delegate) 확정 성공 | Node | — |
| A209 | 만료·경합 | 기한 경과, 같은 경보 3경로 동시 명령 | onExpire auto: 성공 resolved(auto) / 실패 penalty→expired. 경합 시 하나만 반영, 나머지 stale/invalid, 해결 1회(Q03) | Node + L5 | — |
| A210 | 나비·펭귄·냥 | npc 단계 지급·서비스 | npc 생애주기 전이가 전투 소유와 독립(ST01), 서비스 가용성은 present 기준 | Node | 서사 |
| A211 | 파견 | `dispatch` → day 경과 | 슬롯 상한, 파견 중 snapshot 제외·present=false, returnDay ≤ newDay 정산에서 보상 1회(unitRoll "dispatch"), notice 1회 | Node | 수치 |
| A212 | 호출 | `call` 반복 | 후보는 소유 캐릭터만(미소유 0), 후보 없으면 invalid·차감 0, callSeq % pityEvery = 0에서 pity 조각, 소유권 지급 0 | Node | 수치 |
| A301 | 승인 전 stage(C1-P01~P06·C2 전 월드) | release 컴파일 → 각 stage 봇 | provisional 0, approved-without-runtime(required) 0, 모든 stage maxTicks 안 종료, 별 분포 기록(기준 HL01), 데이터가 쓰는 모든 behavior/hazard/cell kind에 BT02-c/d 테스트 존재(work-packages §1.2 대조) | Node 봇 | 전 데이터·V3-09·V3-10·V3-11 |
| A302 | 탄종 보장 개발 | `develop` | 쪽지·소유·인연 조건 없이 가능(GR03, parseCatalog + 런타임), 1회성, ammo-unlocked fact, 치료탄 reveal 가드 | Node | 데이터 |
| A303 | 딸깍 | C1+C2 집합 3성 | set complete=true일 때만 판정, 전 stage 3성 → 지급 1회, 미완료 집합은 unknown → 지급 0(I09) | Node | 집합 확정 |
| A304 | C2 엔딩 | 엔딩 stage 승리 | 조건 variant 선택, 으뜸 지급 1회, endless feature latch, 선택 열람과 무관(I10) | Node + Playwright | 서사 |
| A305 | 무한 | 봇 3종 × 20 seed | generateSegment 결정론, 제시 = 해금 풀, 리롤 ≤ rerollsPerOffer, 스택 ≤ maxStacks, 시너지 조건, 정산에 최고 구간·유물 기록, 전부 maxTicks 전 종료 | Node 봇 | 수치 |
| A306 | 연구 vs 개발 | `research`·`develop` | 연구는 레벨·cap 반복, 개발은 1회·보장, 비용 표 별개, 효과가 snapshot/facts에 반영 | Node | 수치 |
| A307 | 인연 55·모닥불 | release 컴파일 report | 승인 장면 전부 trigger 대상 매핑(unmapped 0), reference_only/draft 미포함 | Node(compiler) | 서사 승인 |
| A308 | 상점·장식·외형 | `buy`·`decor-*`, day 경과 | 구매 한도(total/per-day), 장식 spot 유일, visual tier = 참인 when 중 최대 order, TownView 배경 반영 | Node + Playwright | 데이터 |
| A309 | 총기3·탄종8·특수병4 | 효과 단위 테스트 + 봇 | 효과 kind마다 테스트 1개 이상, 각 조합 봇 완주, 미해금 장비 선택 거절 | Node | 수치 |
| A310 | 에셋 | `compile --profile release --scope V3` | asset-report: scope 내 required demand 미해소 0, HOLD/미등록 슬롯 참조 0, audit bytes/sha256/치수 일치 | Node | 아트 binding |
| A311 | 성능·장시간 | §5 절차 | p95 프레임 ≤ 20ms(초안), 무한 25분 + 마을 왕복 50회 누수 0, 첫 화면 전송 ≤ 1.5MB(DIP-09 §4) | Playwright + 실기기 | — |
| A312 | 출시 후보 head | 전체 | 같은 SHA에서 verify·battle·content·e2e·release-check PASS, 42 요구 PASS 또는 HL01/HL02 제외 확인, 독립 검토 기록 | CI + 테스트 세션 | 전부 |

## 7. 릴리스 체크 (`npm run release-check`)

1 release profile 컴파일(provisional 0, required runtime 누락 0) 2 asset-report(DIP-01 §4f): release scope 내 required demand 미해소 0·HOLD/미등록 슬롯 참조 0 3 `verify` + battle/content 하네스 4 번들에 tests/fixtures·실패 주입 코드 없음(빌드 산출물 문자열 검사) 5 구 앱 경로/키/SW scope 충돌 없음 6 L4 e2e 전체 7 성능 측정 기록 존재.

## 8. 독립 검토 운영

엔진/UX PR은 테스트 담당 세션이 exact head에서 관련 층을 실행하고 PR 댓글로 결과를 남긴다(남의 브랜치 커밋 금지). 실패 시 영향받는 후속 작업만 HOLD. 이전 head의 증거는 영향 없는 범위에 한해 SHA와 함께 재사용.
