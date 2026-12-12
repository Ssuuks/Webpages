# CD-E05-B/C — 적·보스·환경·방어시설 통합 엔진 인수 문서

- 작업 ID: CD-E05-B(적·보스·환경) + CD-E05-C(방어시설 8종·방어전 규칙) + 통합 검증, 한 세션·한 PR [#324](https://github.com/Ssuuks/Webpages/pull/324). 브랜치 `chat/engine-cd-e05-bc` · 기준 main `d2b9926`(#308·#312·#315·#322 머지 포함, 작업 시작은 `65b8803`).
- 정본: #308 CD-E03 v4.3 [아키텍처](CD-E03-ARCHITECTURE.md) §6.10~6.13·§7.3~7.5·§8, [E04 인수](CD-E04-HANDOFF.md) §2·§7·§8, [E05-A 인수](CD-E05-A-HANDOFF.md) §6~7, [기능 매핑](CD-E03-FEATURE-MAPPING.md) F03~F05 행, [차이 대장](CD-DIFF-LEDGER.md). 재분석·재설계 없음. E05-A §7 U-1~U-3은 다시 정하지 않았다.
- 범위: 승인된 계약의 엔진 구현과 대표 fixture. 콘텐츠 237종 이관(E06), 제품 연결·구 코드 삭제(E07), 밸런싱(CD-BAL), 모드 정책(G02/G03)은 제외. 제품 미연결, 제품 버전·`PATCH.ver`·`sw.js` 불변. 구 파일(`opponents.js`·`hazards.js`·`terrain.js`·`assets/facilities.js`·`assets/core.js`)은 참고만 했고 신규 코드가 호출하지 않는다.

## 1. 파일과 규칙

| 모듈 | 파일 | 이번 변경 |
|---|---|---|
| BC | `squad/assets/battle/content.js` | `BATTLE_RULES_VERSION` 3. rules 계열 `bfoeMove`(walk·charge·leap·burrow), `bdeath`(event·spawn), `bpropMove`(sway·roll), `breward`(troops·special·lose·none), `bfacBehavior`(attack·barricade·supply·restore). 스키마 `bfoe`(contact·abilities·move·evade·death·drain), `bprop`(contact.every·trigger·reward·move·cycle·hittable), `bzone`, `bboss`(slots·phases·patterns·gap·move·stagger, pattern kind strike·charge·summon, weight·repeat·line), `bfacility`(behavior·dur·breach·select). `MOD_POINTS` 6행 추가(§2). `KIT_ACTIONS`에 `fieldAction`(`FIELD_ACTIONS` gatePull·pathGuard). 교차 검사: 공정 예고(`fairWarn`), 사건형 능력(이동·사망·trigger), 순환 금지(사망 spawn·소환 체인), zone·지속 접촉 `every` ≥ 능력 주기, charge speed·length ≥ 0.1, 셔터 open < period, 소환 line gaps < count. `requiredAhead`가 적 몸체 반폭·사망 자식·시설 능력(능력 있는 시설만)을 포함 |
| BE | `squad/assets/battle/foes.js` | 이동 의도(walk 정지거리, charge 예고 시작 시 방향 고정, leap 착지점 고정, burrow 잠복 중 S8 building → 출현 시 원래 유형), evade(ai 스트림), 접촉, 사망 payload(L2 kill 지점), 소환(line·gaps·rows), 보스 단계(S2→S8→S1 한 tick), 패턴 가중 선택·gap·repeat·charge·summon, `canStart`(예고 = 약속), `boss.rate`, 경직(stagger), 도둑(drain) 목록 |
| BF | `squad/assets/battle/field.js` | 사격 변경 게이트(`shot`), `gate.bonus`, 분리대·사다리(`field.cross`), 발판·바람, prop 이동·지속 접촉·trigger 예고, 상자·철창 보상, 행운 상자 그룹, 셔터 주기, 바닥 zone, 도둑 감소(`drainNear`), `fieldAction` gatePull·pathGuard |
| BD | `squad/assets/battle/facilities.js` | 시설 8종을 행동 4종 + 데이터로: attack(tower 표식·mg `markFirst`·mortar `densest`+`minRange`·lamp 상태), barricade(흡수), supply(magazine 주기 보급), restore(bell 1회·infirmary 주기·예산). 상태 READY/INACTIVE/BROKEN, 내구·흡수·돌파·파손, `facility.attack`/`facility.dur`, BS 공동 회복 명부(`recoveryByCause`, `restoreLosses`), `setActive`, 기여 집계 |
| BR | `squad/assets/battle/runtime.js` | `BATTLE_STATE_VERSION` 3. R2~R8에 BE/BF/BD 연결, 사망·소환 follow-up, 보상, 보스 피해 → 경직, 명령 `setFront{hold}`·`reroll{offerId, choices}`·`facility{index, active}`, 결과 `facilities`·`heal`, restore 검증 확장 |
| BS/BA | `squad.js`, `forces.js` | 시설 회복 반환 경로(`gain.mul` 미적용), kit `fieldAction` 사전 검사(원자 발동) |
| BP | `squad/assets/battle/projection.js` | `telegraphShape`(판정과 같은 모양 데이터), `fieldTelegraphs`(mine·leap·charge), view `facilities`·`gates`·`drain`·`boss.staggerUntil` |
| L2 | `l2/engine.js`, `l2/contracts.js` | kill 이벤트에 사망 지점 `x`·`z`(E04 P2-1). `L2_RULES_VERSION` 7 |
| 시험 | `squad/tests/ar-cd-e05bc/{enemies,field,facilities,integration,gaps}.mjs` | 56건(B 35·C 14·통합 7). `compare.mjs`·`perf.mjs`는 수동 측정 |
| E04 시험 | `ar-cd-e04/runtime.mjs` E04-O2, `ar-cd-e04/review.mjs` V1-05 | `setFront`→`bad-front`, `reroll`→`unknown-offer`로 기대값 갱신(미지원이던 명령이 Runtime 경계로 들어옴), `rv-lob`(고정 영역 보스 패턴) 승인. 계약 변경에 따른 의도된 갱신 |

## 2. 스키마와 조합

- **적(BE):** `bfoe{defense, hp, r, speed, attack, contact{ability, reach}, abilities?[], move?, evade?, death?[], drain?}`. 이동은 typed rule 하나: `walk{stopAt?}`, `charge{trigger, warn, speed, length}`, `leap{trigger, warn, ability?}`, `burrow{trigger, time, ability?}`. 사망은 `event{ability, attack, team?}`·`spawn{foe, count, spread}`를 최대 4개, L2 kill 지점에서 follow-up으로 실행(사건 예산·deferred·epoch는 E04 계약). 같은 진영 회복은 L2 friendly 능력(`abilities`)으로.
- **보스(BE):** 단계 `phases[{below, slots, defense, depth, rate?}]`는 한 방향(회복해도 되돌아가지 않음), 한 tick에 S2→S8→S1. 단계가 지운 능력의 예고는 취소, 나머지는 유지. 패턴 `{role, every, warn, kind, weight?, repeat?, foe?/count?/spread?/line?}`. `gap`이 없으면 기한 된 패턴 전부 시작(E04), 있으면 ai 스트림 가중 추첨으로 한 번에 하나. 예고 시작 시 점·원점 고정, 예고 중에는 이동하지 않음. charge는 판정 뒤 선 끝으로 이동. summon은 사건 경로(예산 계수). `stagger{damage, time, push?}`: 경직 밖에서 받은 피해 누적 → 문턱에서 `time`초 이동·패턴 시작 정지, 대기 예고·repeat 취소, 분대 반대쪽으로 `push` m.
- **예고 = 판정(BP):** `telegraphShape`가 판정에 쓰는 능력의 shape(circle·line·cone)·점·원점·`judgeAt`(고정 영역 delay 포함)을 그대로 낸다. `canStart`: 판정 시각에 능력이 준비될 때만 예고를 시작하므로 예고가 쿨다운 거절로 끝나지 않는다.
- **환경(BF):** StageSpec `rows`(cells, `shot{per, step, cap}`), `props[{def, x, z, group?}]`, `zones[{z0, z1, x0, x1, def}]`, `walls`, `pads`, `winds`, `foes[{def, x, z, at?}]`. prop: `contact.every`(톱날 지속 접촉), `trigger{dist, warn, ability, attack, team}`(지뢰·낙석 예고 후 고정 지점 사건), `move` sway·roll, `reward`, `cycle{period, open, offset?}`(셔터: 열림 동안 피격·접촉 없음, 절대 시각에서 도출하므로 상태 없음), `group`(행운 상자: 하나를 열면 나머지는 보상 없이 사라지고 아직 창 밖인 상자는 나오지 않음). 보상 `lose{n}`은 BS 게이트 산술(전투 파이프라인·회복 풀 밖), `none`은 빈 상자. 도둑 `drain{reach, frac}`: 미통과 행 중 가장 가까운 add 칸이 초당 `frac × |원값|`만큼 줄고(소수 누적, 0 아래 가능), 통과 시 `floor(값 − 감소량)`.
- **시설(BD):** `bfacility{ability?, select?, attack, behavior, dur{value, per: flat|troops}, breach?}`. 레벨 배율: 내구 1 + 0.3(lv−1), 공격·회복 1 + 0.25(lv−1). attack: `mark`(표식 초), `markFirst`(표식 우선 표적), `minRange`. barricade: 접촉 손실을 내구만큼 흡수(4단계, 바리케이드 먼저), 0이 되면 BROKEN `absorb`, 다음 바리케이드가 이어받음. 돌파: 흡수 뒤 남은 손실 단위가 근처 READY `breach` 시설(손실원과 |dx| 최소)의 내구를 깎고 0이면 BROKEN `breach`, L2 source 제거(발사된 고정 영역은 착탄·기여 유지). supply: `every`초마다 능력(예: 공속 상태). restore: `below`(N 비율 이하 1회) 또는 `every`(주기), `frac`·`budget`, BS 공통 미회복 전투 손실에서 시설별 `exclude`를 적용해 반환.
- **기여점 6행(`MOD_POINTS`):** `foe.move`(BE R4 곱), `boss.rate`(BE R4 패턴 간격 ÷, 곱), `gate.bonus`(BF R3 양의 게이트에 v명 합, BS 획득 경로 원인 `rally`), `field.cross`(BF R2 분리대당 추가 통과 횟수 합), `facility.attack`(BD R5 곱), `facility.dur`(BD 생성 시 곱). 인스턴스·합성·정렬은 E05-A 규칙 그대로.
- **kit `fieldAction`:** `{kind:'fieldAction', field:'gatePull'}`(가장 가까운 앞 사격 변경 게이트 행을 cap으로), `{field:'pathGuard', dist?}`(앞 dist 안 미발동 위험물 제거). 대상이 없으면 발동 전체 거절(자원 미소비, 원자 발동).
- **명령(Runtime 경계만, 모드 정책은 G02/G03):** `setFront{hold}`(run·offer, 방어 전선 정지/해제), `reroll{offerId, choices}`(offer, 모드 정책이 만든 typed 명령으로 선택지 교체, `rerolls` 집계), `facility{index, active}`(READY↔INACTIVE). 거절: `bad-front`, `unknown-offer`, `bad-offer`, `bad-offer-choice`, `bad-facility`, `unknown-facility`, `broken`, `unchanged`, 단계 밖 `phase`.

## 3. 요구사항 추적 (요구사항 → 파일·심벌 → 시험 → 판정)

| 요구사항 | 파일·심벌 | 시험 | 판정 |
|---|---|---|---|
| B1 typed 적 AI: walk·원거리 정지 | `foes.js` `moveFoes` walk | E05B-E1 | 충족 |
| B1 charge(방향 고정, 예고 선) | `moveFoes` charge, `projection.js` `fieldTelegraphs` | E05B-E2 | 충족 |
| B1 leap(착지점 고정, 착지 능력) | `moveFoes` leap | E05B-E3 | 충족 |
| B1 burrow(잠복 building, 출현 원유형, DL13) | `moveFoes` burrow, L2 S8 | E05B-E4 | 충족 |
| B1 evade·`foe.move` | `moveFoes` evade, `foeMul` | E05B-E5 | 충족 |
| B1 같은 진영 회복(DL06) | L2 friendly 능력 slot | E05B-E6 | 충족 |
| B1 도둑(F05-10) | `drainers`, `field.js` `drainNear`/`crossGates` | E05B-G3 | 충족 |
| B2 보스 단계 S2→S8→S1, 예고 취소, enrage rate | `bossUpdate` | E05B-B6 | 충족 |
| B2 예고 = 판정 모양(circle·line·cone), 고정 원점 | `startTele`, `resolvePatterns`, `telegraphShape` | E05B-B1 ×3 | 충족 |
| B2 피할 수 있음(공정 예고) | `canStart`, BC `fairWarn` | E05B-B2, E05B-C1, `compare.mjs` FT | 충족 |
| B2 charge·summon·가중 gap·repeat·`boss.rate` | `bossUpdate`, `resolvePatterns` | E05B-B3, B4, B5, B7 | 충족 |
| B2 보스 경직(F05-18) | `onBossDamage`, `bossUpdate` | E05B-G4 | 충족 |
| B2 빈틈 소환 줄(F05-22) | `resolvePatterns` line, `spawnChildren` | E05B-G5 | 충족 |
| FOE-BOARD §5.1 장교 주변 적 강화(공통 지원 검토) | L2 `friendly` 필터 + source 펄스 + `stat` 상태(`refresh`), BE walk가 L2 유효 이동속도를 읽음 | E05B-G6 | 기존 조합으로 표현 가능(§6.1) |
| B2 보스 피해 budget 폐지(DL02) | 별도 budget 없음, 기여 = L2 피해 | E05I-E1 | 충족 |
| B3 사격 변경 게이트·`gate.bonus` | `gateWindow`, `onPort`, `crossGates` | E05B-F1, F2 | 충족 |
| B3 지뢰·낙석 예고·톱날·굴러오는 물체 | `moveProps`, `detectContacts` | E05B-F5, F6 | 충족 |
| B3 상자·철창 보상, 행운 상자 그룹(F04-13) | `onKill`, BR `reward` | E05B-F7, G2 | 충족 |
| B3 셔터(F04-17) | `isOpen`, `moveProps` | E05B-G1 | 충족 |
| B3 바닥 zone(불·안개) | `zoneWindow`, `detectContacts` | E05B-F8 | 충족 |
| B3 분리대·사다리·발판·바람 | `constrainSquad`, `forwardMul`, `windAt` | E05B-F9 | 충족 |
| B3 드럼 사격·접촉·연쇄(DL09) | E04 경로 유지 | E04-27a~d | 충족(계약 불변) |
| B4 사망 지점 x/z·payload·분열 중첩·예산·restore | L2 kill x/z, `onKill`, follow-up | E05B-D1, D2, D3 | 충족 |
| B5 기여점 6행·`fieldAction`(DSL 없음) | `MOD_POINTS`, `bmodEffect`, `fieldAction` | E05B-F2, F3, F4, F9, E5, B7, E05C-A4, D3 | 충족 |
| B restore(예고 중·도약 중·경직 중·셔터) | restore 검증 | E05B-F10, G1, G4 | 충족 |
| C 시설 8종 catalog | `bfacility`, `semanticFacility` | E05C-C1 | 충족 |
| C tower 표식·mg `markFirst`(G-3) | `facilities.js` attack | E05C-A1 | 충족 |
| C mortar densest·minRange·지연 착탄 | attack + `densest` | E05C-A2 | 충족 |
| C lamp 상태·비활성화 | attack(coefficient 0) | E05C-A3 | 충족 |
| C `facility.attack`·`facility.dur` | `facilities.js` | E05C-A4, D3 | 충족 |
| C magazine 보급·비활성 종료(DL10) | supply | E05C-S1 | 충족 |
| C 바리케이드 흡수·파손·인계 | `absorbLoss` | E05C-D1 | 충족 |
| C 돌파·파손·L2 제거·명령 거절 | `absorbLoss` breach, `setActive` | E05C-D2 | 충족 |
| C 회복 명부(bell·infirmary·공유·전멸 뒤 없음) | BS `recoveryByCause`, `restoreLosses` | E05C-H1~H3, E05A-H2 | 수정 후 CI 확인 |
| C raidFac restore·고정 영역 착탄 | restore 검증 | E05C-R1, R2 | 충족 |
| 통합: 전멸 tick 사건 차단 | barrier | E05I-W1 | 충족 |
| 통합: 같은 tick 시설·아군 순서 | R6b | E05I-O1 | 충족 |
| 통합: setMods upsert·합성 | E05-A 경로 | E05I-M1 | 충족 |
| 통합: 혼합 결정론·restore·cue | 전체 | E05I-D1, E1 | 충족 |
| 통합: bossDown→offer→restore→choose | FACT_ORDER, hooks | E05I-O2 | 충족 |
| setFront·reroll·facility 명령 경계(G-1) | `runtime.js` COMMANDS | E05I-C1, E04-O2 | 충족 |
| G-5 구 분할 비교 | `compare.mjs` G-5 | 수동(§5) | 충족 |

## 4. E05-A 불변식 유지

- `MOD_POINTS`가 유일한 기여점 정본(행 추가만, 다른 등록 경로 없음). 인스턴스 (mod, owner, src) 유일, 합성 고정, `finiteProduct` 공통 사용.
- 손실 7단계 순서·한 번 정수화 그대로. BD는 4단계 흡수·5단계 장부 연계점만 채웠다. 게이트(행운 상자 `lose` 포함)는 BS 게이트 경로만.
- kit L2 활성 ≤ 1. 수동 발동은 정상 대상 부재 효과만 생략하며 한 번 소모, 자동 발동의 사전 조건 및 기술적 거절 유지(§11).
- 회복은 공동 미회복 손실 명부에서만(§11). 시설 회복은 `gain.mul`을 거치지 않는다(회복 반환이지 획득이 아님).
- 결정론: ai·field·squad 난수 스트림 분리, 같은 seed 같은 digest, restore 뒤 동일(E05I-D1: 300·750 tick).
- 모드별 엔진 분기 없음. 모드 차이는 StageSpec·명령·hook 데이터.

## 5. 승인된 변경과 측정

**버전:** L2 rules 8/schema 5, battle rules/state 4, battle schema 2. E04·E05-A checkpoint는 복구하지 않는다(구 저장 호환 불필요 방침).

**이번에 정한 엔진 동작(계약 범위 안, 기록용):**
- catalog: zone·지속 접촉 `every` ≥ 능력 주기, charge speed·length ≥ 0.1(무한 루프·정지 방지).
- 예고는 약속: 판정 시각에 능력이 준비될 때만 시작. 준비 안 되면 패턴은 기한 상태로 다음 tick 재시도.
- `facility.dur`는 생성 시에만 읽는다(중간 변경은 다음 생성부터).
- restore 시 시설 회복은 `gain.mul` 없이 반환.
- magazine 파손·비활성: 이미 걸린 상태는 L2 지속시간까지(구 "파손 시 즉시 종료"와 다름, DL10 기록). 새 보급만 멈춤.
- pattern cue에 거절 이유 포함, kill cue에 x·z.
- 시설 거절 활성화는 매 tick `allied` cue(reason `cooldown`).
- 같은 tick 시설 큐는 runFacilities 전에 만든다(그 tick 표식은 다음 tick 표적부터 반영).
- 행운 상자 두 개가 같은 tick에 부서지면 먼저 처리된 kill 이벤트만 보상.
- 수정: 능력 없는 시설(barricade·restore)이 `requiredAhead`에서 실패하던 문제, restore가 소수 시설 피해를 거절하던 문제.
- fixture: bell·infirmary는 전선 뒤 배치(breach 없음).

**G-5 구 분할 비교(`compare.mjs`, N 1~100):** 신규 탄당 공격력은 N에 대해 줄지 않는다. 구 분할은 탄수 경계 N = 4, 9, 16, 25, 36, 49, 64, 81, 100에서 탄당 피해가 줄어든다. 일제 사격 총량 신/구 비 1.0~1.196(최대 N 4). 엔진 실측 = 해석값(모든 N에서 1.0).

**공정 예고 수치 확인(FT):** fixture 패턴 전부 공정. 지뢰 0.8 s(필요 0.7), cone 1.2 s(필요 1.012), line·circle 필요 0.7에 1~2 s. 구 `slamFairWarn`(차선 중앙)은 R 0.53~1.4에서 0.7, 구 `slamWarn`은 0.85~1.25.

**추세(E04 compare 3·8·15, 변화 없음):** E04 인수 §6 수치와 동일.

| L | 구 N(25/50/75/100%)·처치 | 신 N·처치 |
|---|---|---|
| 3 | 22/39/63/72 · 6 | 17/26/37/44 · 7 |
| 8 | 18/32/60/120 · 16 | 18/13/33/88 · 9 |
| 15 | 24/10/전멸 · 1 | 24/12/8/29 · 0 |

E04 비교 하네스는 E05 계열(spit·saw·crate)을 걸러낸다. 포함 비교는 P2(E06).

**성능(Node v22.23.5, 3000 샘플·워밍업 300, 단독 실행, 예산 p95 ≤ 4 ms·최대 ≤ 8 ms 잠정, 단위 ms):**

| 시나리오 | p50 | p95 | p99 | 최대 | 비고 |
|---|---|---|---|---|---|
| M1 필드: 적 100(8계열)·위험물 12·불 2·게이트 4행·시설 8·영웅·특수병 3 | 0.039 | 0.299 | 0.625 | 3.316 | 최대 개체 125 |
| M2 경기장: mixer 보스·시설 8·영웅·특수병 3 | 0.040 | 0.108 | 0.292 | 2.569 | 최대 개체 11 |
| M3 경기장: 소환 보스·시설 8·영웅·특수병 3 | 0.060 | 0.140 | 0.311 | 2.687 | 최대 개체 36 |

E04 비교값(2000 샘플): A p95 0.45 / 최대 2.38, A1 0.295 / 0.753, B 0.062 / 1.377. 최대값은 GC·동시 부하에 민감하다(구 엔진 시험과 동시에 돌렸을 때 M2 최대 11.9 ms 단발). 위 표는 최종 커밋 기준 단독 실행 값이다.

## 6. E06 예시 정의 (대표 fixture, 수치는 임의)

정의 전체: `squad/tests/ar-cd-e05bc/content.mjs`. 아래는 구 콘텐츠 역할별 대응 예.

```js
// 원거리 정지형(구 spit/cannon): L2 투사체 능력 + walk stopAt
{ id: 'bfoe:archer', defense: 'human', hp, r: 0.35, speed: 3, attack: 2, contact: bite, abilities: ['l2ability:rt-spit'], move: { kind: 'walk', stopAt: 8 } }
// 분열(구 split): 사망 사건 + 자식
{ id: 'bfoe:splitter', ..., death: [{ kind: 'event', ability: 'l2ability:rt-blast', attack: 2 }, { kind: 'spawn', foe: 'bfoe:mite', count: 3, spread: 1 }] }
// 두더지(구 mole): 잠복 building → 출현 원유형 + 출현 능력
{ id: 'bfoe:digger', ..., move: { kind: 'burrow', trigger: 10, time: 1, ability: 'l2ability:bc-emerge' } }
// 도둑(구 thief): 미통과 add 게이트 감소
{ id: 'bfoe:thief', ..., drain: { reach: 3, frac: 0.5 } }
// 톱날: 지속 접촉 + 좌우 왕복, 피격 불가
{ id: 'bprop:saw', defense: 'building', contact: { ability: 'l2ability:rt-crash', reach: 1, every: 1 }, hittable: false, move: { kind: 'sway', amp: 2, period: 4 } }
// 지뢰: 예고 후 고정 지점 사건
{ id: 'bprop:mine', hittable: false, trigger: { dist: 4, warn: 0.8, ability: 'l2ability:bc-mine', attack: 3, team: 'enemy' } }
// 셔터 / 행운 상자(StageSpec props 행에 group) / 꽝
{ id: 'bprop:shutter', contact: {...}, cycle: { period: 3, open: 1.2 } }
{ id: 'bprop:blank', hp: 2, reward: { kind: 'lose', n: 3 } }   // props: [{ def, x, z, group: 'luck1' }, ...]
// 보스: 가중 추첨·repeat·이동, 단계, 경직, 빈틈 소환
{ id: 'bboss:mixer', gap: 0.6, move: { speed: 2 }, patterns: [{ role: 'slam', every: 0.5, warn: 1, weight: 3, repeat: { count: 2, gap: 1 } }, ...] }
{ id: 'bboss:phaser', phases: [{ below: 0.5, slots: [...], defense: 'shield', depth: 0.4, rate: 2 }] }
{ id: 'bboss:brute', stagger: { damage: 300, time: 2, push: 1.5 } }
{ id: 'bboss:liner2', patterns: [{ kind: 'summon', foe: 'bfoe:walker', count: 5, spread: 4, line: { gaps: 1, rows: 2, dz: 1.5 } }] }
// 시설 8종 = 행동 4종 + 데이터
{ id: 'bfacility:tower', ability: 'l2ability:bc-tower', behavior: { kind: 'attack', mark: 2 }, dur: { value: 6, per: 'flat' }, breach: true }
{ id: 'bfacility:mg', behavior: { kind: 'attack', markFirst: true } }
{ id: 'bfacility:mortar', select: 'densest', behavior: { kind: 'attack', minRange: 6 } }
{ id: 'bfacility:lamp', ability: 'l2ability:bc-lamp' /* coefficient 0, chill */ }
{ id: 'bfacility:magazine', behavior: { kind: 'supply', every: 3 } }
{ id: 'bfacility:barricade', behavior: { kind: 'barricade' }, dur: { value: 0.6, per: 'troops' } }
{ id: 'bfacility:bell', behavior: { kind: 'restore', below: 0.5, frac: 0.3 } }
{ id: 'bfacility:infirmary', behavior: { kind: 'restore', every: 1, frac: 0.1, budget: 0.3 } }
```

**E03 매핑 대조(F03~F05 E05 행, 새 규칙 종류 필요 여부):** 적 F05-01~14·27~28, 보스 F05-15~26, 환경 F03-05·F03-09·F04-01~25, 시설(E03-C §7.5 8종)을 위 rule 계열로 표현할 수 있다. 대조 중 기존 rule로 표현할 수 없던 5건(셔터 F04-17, 행운 상자 F04-13, 도둑 F05-10, 보스 경직 F05-18, 빈틈 소환 F05-22)은 이 PR에서 typed 필드로 추가하고 시험했다(E05B-G1~G5). 남은 항목은 데이터 선택이다: 장갑문·방패·빙결(F04-05, F05-05, F05-14) = 방어 유형·L2 상태·사망 사건, 불 원소(F05-11) = 사망·능력 고정 영역, 안개(F04-24) = zone 배치, 굴러오는 드럼(F04-16, F05-24) = roll prop 또는 접촉·사망 사건 가진 적 소환, 늦게 보이는 길(F04-14·15) = E07 표현.

### 6.1 FOE-BOARD §5 장교(주변 적 강화) 공통 지원 검토

결론: **기존 펄스·상태 조합과 공통 선택적 `targetLabels`로 표현한다. 새 오라 엔진은 추가하지 않는다.** 장교의 능력 하나를 `targeting self` + `filter friendly` + source 고정 area 펄스로 두고, 효과를 `stat` 상태로 둔다. 시험 fixture(수치는 임의, 확정값 아님):

```js
ability('bc-rally', { coefficient: 0, period: 0.5s, range: 4m, targeting: { mode: 'self' }, filter: 'friendly', targetLabels: ['foe', 'boss'],
  delivery: area(0, 1, 0, 'source'), shape: { kind: 'circle', radius: 4m, maxTargets: 12 }, effects: ['l2effect:bc-rallied'] })
effect('bc-rallied', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 1.5 }, duration: 1s, group: 'officer-command', stacking: { policy: 'refresh', max: 1 } })
{ id: 'bfoe:officer', abilities: ['l2ability:bc-rally'] }
```

E05B-G6이 확인한 것: 반경 안의 적만 받는다, 받은 적은 같은 기본 속도의 적보다 1.5배 빠르게 걷는다, 반경을 벗어나면 갱신이 멈추고 `duration` 뒤 풀린다, 버프 중 restore가 같은 digest로 이어진다.

CD-E06 상세 계약에 넘기는 항목(값은 이 PR에서 정하지 않음):

- **대상 필터:** 진영 + 선택적 `targetLabels`(L2 label allowlist). 장교 fixture는 `foe`, `boss`를 대상으로 하고 `prop`, `gate`, `zone`은 제외한다. 자기 제외 전용 규칙은 추가하지 않는다. 실제 E06 수치·대상 결정은 별도.
- **범위·갱신:** shape 반경 = 적용 범위, `period` = 갱신 주기. 반경 이탈 시 해제까지 지연은 `duration` 이하.
- **사망 해제:** source 고정 펄스는 장교가 죽으면 멈춘다(L2 규칙). 이미 걸린 상태는 `duration`까지 남는다. 즉시 해제가 필요하면 짧은 `duration`으로 맞춘다.
- **중첩:** 개체 ID가 아니라 원천 유형을 `group`으로 명시한다. 같은 그룹/스탯은 strongest 한 개, 서로 다른 그룹은 곱연산. 개체 src는 귀속·잔여 기간용이고 기존 BR 아군 modifier 계약은 유지한다.
- **스탯:** `attack`·`attackSpeed`·`moveSpeed` 중 하나 이상(효과별 1개). 후보인 공격력·이동속도 둘 다 이 범위 안이다.
- **결정론·검증:** 추첨 없음(ai stream 미사용). E06은 admission(효과·능력 참조)과 G6 같은 반경 안/밖·해제 시험을 실제 정의로 다시 돌린다.

## 7. E06이 채울 필드와 검사

- 계열별 필수: `bfoe`(defense, hp, r, speed, attack, contact), `bprop`(defense, hp, halfX, halfZ, attack), `bzone`(ability, attack, every), `bboss`(slots, phases, patterns), `bfacility`(attack, behavior, dur), 손실 단위 `bpolicy`(능력별 lossUnit·threat·cause).
- admission이 막는 것: 불공정 예고(피하는 데 필요한 시간 > warn), 사건형이 아닌 이동·사망·trigger 능력, 사망 spawn·소환 순환, zone·지속 접촉 `every` < 능력 주기, charge speed·length 0, 셔터 open ≥ period, 소환 gaps ≥ count, summon이 아닌 패턴의 `foe`/`line`, 단계 문턱 비감소, attack·supply 시설의 ability 누락, restore의 below/every 둘 다·둘 다 없음, 기여점 값 범위.
- StageSpec: z 정렬(rows·foes·props), 대역(walls·pads·winds·zones) z0 정렬, prop `group` 1~64자, 창 `ahead` ≥ `requiredAhead`(적 몸체·사망 자식·시설 도달 포함).
- 수치(HP·피해·주기·내구·회복 비율·문턱)는 CD-BAL. E06은 역할 대응과 admission 통과만 확인한다.

## 8. 엔진 공백

총괄로 반환할 엔진 계약 결손은 없다. E03 매핑 대조에서 찾은 규칙 종류 부족 5건은 이 PR에서 메웠다(§6). FOE-BOARD §5 장교의 주변 적 강화도 기존 조합으로 표현된다(§6.1). 공통 `targetLabels` 및 원천 유형별 상태 그룹을 보완했고 실제 대상·수치·콘텐츠 ID는 E06에서 확정한다.

## 9. P0/P1/P2

자체 점검 P0 0건, P1 0건.

| ID | 내용 | 처리 |
|---|---|---|
| G-1 | `setFront`·`reroll` 명령 | Runtime 경계 구현(본 PR). 방어 전선 정책·카드 경제는 G02/G03 |
| G-2 | `fieldAction` | 구현(본 PR) |
| G-3 | 표식 우선 표적 | 구현(mg `markFirst`, 본 PR) |
| G-5 | 구 분할 비교 | 측정(§5) |
| P2-1(E04) | 움직이는 적 사망 위치 | L2 kill x/z(본 PR) |
| P2-A | E04 비교 하네스가 E05 계열을 거름 | E06 콘텐츠 이관 때 포함 비교 · owner E06 · 게이트 E08 추세 |
| P2-B | 성능 최대값이 동시 부하에 민감 | E08 실제 기기 측정 · owner E08 |
| P2-C | 같은 tick 시설 표식은 다음 tick 표적부터 | 의도된 순서(R6b 큐 선작성). 변경 필요 시 총괄 · owner 총괄 |
| U-1~U-3 | E05-A §7 미승인 제안 | 다시 정하지 않음(총괄·E06) |

## 10. 실행한 시험과 실행하지 않은 시험

- `node --test squad/tests/ar-*/unit.mjs`: **290 / 290 통과**(최초 구현 기준; 후속 독립 리뷰 보완 및 CI는 §11–12 참조).
- 구 엔진 `node --test squad/tests/run.mjs`: 61 통과, 0 실패, 23 todo(제품 경로 영향 없음 확인).
- 변경 파일 구문 검사(`node --check`), 구 `core.js` import smoke: 통과.
- 수동: `ar-cd-e05bc/compare.mjs`(G-5·FT), `ar-cd-e04/compare.mjs 3 8 15`(추세), `ar-cd-e05bc/perf.mjs`·`ar-cd-e04/perf.mjs`.
- 실행 안 함: squad-engine 대상 워크플로(economy·recovery·raidfront, 수동 dispatch 전용), 브라우저·oracle, `art.mjs`, squad-tests.yml 끝판 패턴 검사. 제품 미연결이라 영향 없음(DEFERRED). 실제 기기 성능은 E08.

## 11. #324 독립 리뷰 V1 보완 (2026-12-12)

- P1-01: BS 공동 미회복 전투 손실 `recoveryByCause`, 보통 회복의 `pool`은 검증되는 파생 소계. 시설별 제외 적용, 부활 초과분은 증원. 게이트 손실 제외. `raidFac.eligible` 제거. 같은 원인 내 명부는 수량으로 관리하고 원인 순서(사전순)로 소비한다. 구조의 종 증원 전환은 E06 후보 유지.
- P1-02: L2 `targetLabels` 선택적 allowlist와 BR 대상 선택, 장교 원천 유형 그룹. 기존 그룹 strongest 및 독립 기간을 재사용. 아군 modifier 계약 불변. 오라 엔진 추가 없음.
- P1-03: 수동 스킬은 ready 충족 시 정상 대상/게이트/위험물 부재 효과를 건너뛰며 한 번 소모한다. 기술적 거절은 그대로. 자동 조건 유지. `skillSkipped` cue.
- P1-04: barrier 표식 정리, 같은 tick 제거 뒤 restore.
- P1-05: 선택적 `bfoe.contact.events`의 양 진영 사건; 직접 접촉 손실 분배 후 소스 consume, 같은 C1에서 부가 사건 실행, 사망 payload와 분리. 사건 예산 유지. 드럼 오폭 제외 기존 계약 유지. 균사 접촉 DoT는 기존 접촉 능력의 상태 효과 조합 후보(E06 실제 정의·시험). 신규 제품 ID/밸런스 확정 없음.
- P1-06: 사건 admission 및 deferred restore에서 target 모드 금지.
- 계약 버전 BR rules/state 4, battle schema 2; L2 rules 8/schema 5. 기존 checkpoint 호환 불필요. 제품 버전 및 연결 변경 없음.
- `f8c3683` CI 289/290, `70f0442` CI 290/291: 모두 이전 스킬 거절 기대값 E05I-O1 단독 실패, 새 규칙에 맞게 수정. 최종 head CI를 별도 확인해야 함. 기존 레거시 61 pass/23 todo는 구현자 보고이며 수정 후 재실행 증거 없음. E06 콘텐츠 이관·E07 단일화·E08 성능/동등성 게이트 유지.

## 12. 독립 리뷰 V2 보완

- 1c9f725 기준 Actions [48981906604](https://github.com/Ssuuks/Webpages/actions/runs/48981906604): 294/294 통과, 구문·core import 성공(원본 로그 확인).
- V2-01: C1 직접 접촉 손실/부활 판정 후 전멸이면 소스 consume/cull 정리만 수행하고 아직 실행하지 않은 접촉 부가 사건을 중단한다. 생존 시 기존 D4 사건 처리 유지. E05B-D6은 전멸 후 사건/주변 적 피해 없음 및 종료 checkpoint restore/digest 검증.
- 최종 수정 커밋의 CI 결과는 PR Checks를 정본으로 한다. 레거시 전체 재실행은 별도 증거가 없으며 E07/E08 제품 게이트 유지.
