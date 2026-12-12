# CD-E06-C — 적·보스·환경 콘텐츠 인수 (검증 진행)
기준 `4885514e29a1d60292a60fe4405f63cba227f7da` (#326). E06 실행 계약, E03 inventory §1/2, E05-BC §6~9/11~12, FOE-BOARD §1/5, CANON/bosses 7종, roster BOSS_PAT/BIOMES, combat-tuning, ART-DELIVERY assetKey 기준. 제품 연결·버전·스테이지 배치 없음. 숫자는 초기 provisional; CD-BAL에서 조정한다.

## 기존 48행 추적
아래는 각 catalog bindings의 등록/별칭 결과. 자세한 효과·손실 정책은 실제 정의의 data 및 bpolicy 참조. `trap:wind`는 catalog 정의 없는 typed StageSpec band 정상 이관이므로 가짜 ID를 만들지 않는다.

| inventory | 처리 | 실제 ID/계약 | 역할·차이 |
|---|---|---|---|
| foe:grunt | 등록 | bfoe:grunt | 접촉·몸체/속도/방어형 |
| foe:runner | 등록 | bfoe:runner | 접촉·몸체/속도/방어형 |
| foe:brute | 등록 | bfoe:brute | 접촉·몸체/속도/방어형 |
| foe:spit | 등록 | bfoe:spit | 고정 위치, 지연 착탄 |
| elite:toxic | 등록 | bfoe:toxic | 사망 지연 독 웅덩이 |
| elite:split | 등록 | bfoe:split | 사망 runner 2개 |
| elite:shield | 등록 | bfoe:shield | shield 상성 |
| elite:bomb | 등록 | bfoe:bomb | 접촉/사망 양 진영 사건 |
| elite:cart | 등록 | bfoe:cart | 접촉/사망 1회 양 진영 폭발 |
| elite:leap | 등록 | bfoe:leap | 예고 후 고정점 도약 |
| elite:healer | 등록 | bfoe:healer | 주변 foe HP 회복 |
| elite:thief | 등록 | bfoe:thief | 미통과 add 수치 감소 |
| elite:firez | 등록 | bfoe:firez | 이동 지점 고정 펄스/사망 불 |
| elite:mole | 등록 | bfoe:mole | 잠복 building→human |
| elite:cannon | 등록 | bfoe:cannon | 지연 원거리 포격 |
| elite:ice | 등록 | bfoe:ice | shield 상성 및 사망 주변 적 둔화 |
| pattern:slam | 등록 | l2ability:c-slam + bboss patterns | 좁은 선형 타격 |
| pattern:volley | 등록 | l2ability:c-volley + bboss patterns | 반복 지연 원형 타격 |
| pattern:line | 등록 | l2ability:c-line + bboss patterns | 빈틈 2열 소환 |
| pattern:charge | 등록 | l2ability:c-charge + bboss patterns | 예고 선형 돌진 |
| pattern:wide | 등록 | l2ability:c-wide + bboss patterns | 넓은 선형 타격 |
| pattern:double | 등록 | l2ability:c-double + bboss patterns | 재예고 두 번 |
| pattern:drumroll | 등록 | l2ability:c-drumroll + bboss patterns | 굴러오는 파괴 가능 몸체 소환 |
| pattern:firespray | 등록 | l2ability:c-firespray + bboss patterns | 고정 지점 연속 불 펄스 |
| boss:desert | 등록 | bboss:desert | 우락이: 좁은 타격/벽/돌진 |
| boss:snow | 등록 | bboss:snow | 빙수: 줄 소환/연속 타격 |
| boss:city | 등록 | bboss:city | 와장창: 넓은 타격/드럼 |
| boss:forest | 등록 | bboss:forest | 뽀글이: 포자 연타/벽 |
| boss:lava | 등록 | bboss:lava | 화르륵: 넓은 타격/지속 불 |
| boss:park | 등록 | bboss:park | 곰곰이: 돌진/공연 연타/행렬 |
| obstacle:door | 등록 | bprop:door | 건물·접촉 |
| obstacle:drum | 등록 | bprop:drum | 사격 폭발 적/보스/prop, 접촉 별도 |
| obstacle:shield | 별칭 | bfoe:shield | 중복 정의 금지 |
| trap:roll | 등록 | bprop:roll | 기존 선택/배치 G01~03 유지 |
| trap:cart | 별칭 | bfoe:cart | 기존 선택/배치 G01~03 유지 |
| trap:fire | 등록 | bzone:fire | 기존 선택/배치 G01~03 유지 |
| trap:rock | 등록 | bprop:rock | 기존 선택/배치 G01~03 유지 |
| trap:heal | 별칭 | bfoe:healer | 기존 선택/배치 G01~03 유지 |
| trap:firez | 별칭 | bfoe:firez | 기존 선택/배치 G01~03 유지 |
| trap:mine | 등록 | bprop:mine | 기존 선택/배치 G01~03 유지 |
| trap:wind | 정상 이관 | StageSpec.winds / G01~03 | 기존 선택/배치 G01~03 유지 |
| trap:cannon | 별칭 | bfoe:cannon | 기존 선택/배치 G01~03 유지 |
| trap:ice | 별칭 | bfoe:ice | 기존 선택/배치 G01~03 유지 |
| trap:overlap | 조합/이관 | bindings의 실제 구성요소 / G01~03 배치 | 기존 선택/배치 G01~03 유지 |
| trap:shutter | 등록 | bprop:shutter | 기존 선택/배치 G01~03 유지 |
| trap:mole | 별칭 | bfoe:mole | 기존 선택/배치 G01~03 유지 |
| trap:bossRoll | 별칭 | l2ability:c-drumroll + bfoe:rolling-drum | 기존 선택/배치 G01~03 유지 |
| trap:bossFire | 별칭 | l2ability:c-firespray | 기존 선택/배치 G01~03 유지 |

## 신규 후보 및 미등록 assetKey
장교 bfoe:officer: source pulse 0.5s/4m, moveSpeed×1.25, 1s refresh, group officer-command; foe만(장교 자기 자신 가능, 보스/prop 제외). 사망/이탈 후 1초 내 만료. 다른 group은 기존 엔진 곱연산.
균사 bfoe:mycelium: 접촉 + attack×0.2 / 0.5s / 3s, mycelium-contact group strongest; 사망 웅덩이와 독립. 둘 다 G01/서사 배치 및 AP/U02 assetKey 신규 요구. 의무병/박격포병/굴착/게이트 도둑은 healer/cannon/mole/thief 기존 ID, assetKey 미등록.
중간보스(모두 assetKey 미등록, AP/U02·G01/서사): mid-lost-giant(길 잃은 거인: slam/charge), mid-yeti(설인: slam/double), mid-demolition(철거 작업자: wide/drumroll), mid-mycelium(균사 거인: volley/line), mid-coal(석탄 노동 거인: volley/slam), mid-conductor(악단 지휘자: double/wide; #327 외형 후보, 머지 전 제품 출현 금지).
기존 foe assetKey `battle.foe.{grunt,runner,brute,spit,contaminated,split,shield,suicide,cart,fire,ice}.default`; leap/healer/thief/mole/cannon 미등록. 보스 `battle.boss.{uragi,bingsu,wajangchang,ppogeuli,hareuruk,gomgom}.normal`; 최종 퍼레이드 별개 서사, 6 보스 인벤토리와 혼동 금지. 장판 `battle.hazard.poison-pool`/`battle.hazard.fire`. 추가 가칭 assetKey 발급 없음.

## 동적 StageSpec 및 조립 인수
- 게이트 add ±/mul/div/unit, shot, walls/pads/winds/zones, lucky group: 기존 StageSpec의 실제 기하·공급은 G01~03. fog는 시야 표현 U02, 독 장판은 bzone:poison. prop wall/door/drum/roll/saw/rock/mine/shutter/crate/cage/lucky 3종 정의. cage는 bspecial:medic(AB 의존; 단위시험은 test stub, T 실제 결합 필수).
- 상자의 gun/fx/gunlv/coin/gunx 보상 및 mode별 선택은 현 breward 4종 밖. **G/E07 HOLD**: 외부 보상 연결 확인 필요. 새 엔진 규칙/가짜 ID 없음. 다른 특수병 철창은 G/AB/T 참조 계약 확인.
- rolling boss drum: summon은 bfoe만 가능하므로 bfoe:rolling-drum(건물형, 사격 파괴/직접 접촉 분리). StageSpec의 bprop:roll과 별개이며 foe 대상 회복/강화·충돌 차이는 T/사용자 확인. firespray는 사각 생성 대신 fixed circle 펄스, 기존 시각 표시 U02와 일치 필요.
- 보스 50% phase rate×1.25, depth/defense 유지. 넓은 선형 패턴은 단일 넓은 띠로 대체, 기존 2차선 안전구역/교대 위치와 완전 동등하지 않음. 기존 charge block은 stagger 가능한 우락이로 근사. 원소 상호 배제는 승인 폐기.
- 카트 근접 피해는 직접 접촉과 별개로 enemy 원형 사건; 사격 파괴 때도 근접 피해 가능(일반 드럼통은 제외). 카트/자폭은 ally collateral 별도이며 소스 사망/접촉 사건 중복 없음. 기존 잔여 HP 비례/개별 모드 배율의 완전 동등성 미보장. 회복량/기본 HP는 flat 초기 설계. 원본 역할 유지, 수치 전부 CD-BAL.

## 요구사항 추적 및 검증
| 요구사항 | 코드 | 검증/판정 |
|---|---|---|
| 48행 및 신규 §5 | bindings, 이 문서, FOE §5.2 | 정적 추적 47 binding + wind 1 외부. 통합 T에서 정확한 ID 및 도달 확인 |
| 4방어형·5×4 | common + bfoe/bprop/bboss | unit admission; 수치 provisional |
| 분열·사망/접촉, 드럼·잠복·치유·장교·균사 | bfoe, bprop, bpolicy, l2 | unit 일부 대표 실행 및 admission. 사망 분열 실제 실행, 독 웅덩이/드럼 사격/치유/서로 다른 원천/장교 사망 추가 필요 |
| phase, warning/shape | bboss, c-* | admission, 실제 패턴 회피/표시 검증 추가 필요 |
| 환경 | bprop/bzone, StageSpec | unit zone/접촉 일부; 나머지 G/E07/T |
| SW, 경계 | sw.js, 두 catalog | 경량 CI; 직접 로컬 실행 불가(연결 도구만), **CI 미확인, 완료/머지 HOLD** |

실행 명령: `node --test squad/tests/ar-cd-e06-c/unit.mjs` 및 경량 CI. 본 문서 시점 실행 전; CI 정확한 head 및 independent review에서 P0/P1 해결 전 머지 금지.

### 1차 CI
346d827 / Actions 48985029162: 296/297, 신규 unit admission 실패(비공격 능력 attackType 및 test forward instant shape). 해당 정의 보완 및 분열/드럼 사격/치유/보스 대표 실행 추가. 수정 head CI 별도 확인.

150a477 / Actions 48985190701: 296/297, 테스트용 selected-target weapon의 aim 필드 누락. 테스트 fixture aim 추가. 제품 콘텐츠 정의 변경 없음.

d61a61c / Actions 48985272129: 303/304, split 실제 사망/2 runner 소환 통과 후 null-prototype 정의와 plain object 비교에서 실패. 비교를 값 기준으로 수정. 다른 원천 group 곱연산 실제 합성 검증 추가. 다음 head 결과 별도 확인.

72cf7a1 / Actions 48985463913: 304/305, cross-group 곱연산 통과. 드럼 사격 파괴 테스트의 cue what 값은 field.onKill이 반환하는 death.kind인 explode이므로 계약에 맞게 assertion 수정. 실행 결과는 다음 head에서 확인.

## 사용자 후속 결정 — 2026-12-13 (이전 임시 설계/폭발 정책보다 우선)
- 장교: 이동속도 버프만. 의무병: 고정량 회복. 얼음 사망 주변 적 둔화 유지 방향, 실제 발동 시험 추가. 균사 접촉 DoT 독립 유지.
- 수레 및 드럼통: 사격 파괴 시 주변 적 피해와 가까운 분대의 오폭을 모두 허용한다. 직접 충돌 손실과 사격 파괴는 구별하고 중복 폭발은 방지한다. 기존 DL09의 드럼 근접 오폭 제외 결정을 변경한다. 자폭의 사격 파괴 시 분대 오폭 제외는 현 세션 해석으로 기록하며 사용자 명시 승인과 구분한다. 폭발 위력·범위는 데이터, 근접 오폭은 공통 사건 경로. 현재 PR 코드에는 아직 이 변경이 반영되지 않음.
- 보스 공통 엔진: F05-16/17 기존 전방 접근·좌우 추적·도달 후 주기적 근접 공격·넉백/경직 후 재접근을 복원하는 구현 과제. 재설계 토의 불필요. 현재 BE는 선택적 좌우 추적 및 돌진만 제공하며 전방 접근·clash 누락. 이동형 기본, 고정형 향후 가능, 패턴 예고/판정 정합 유지. 공통 엔진 구현 및 검증 필요.
- 별도 보스 콘텐츠 세션: 개별 정식 보스/중간보스/최종 퍼레이드 차의 고유 스킬, 패턴 조합, 페이즈 및 서사·원화와의 연계만 사용자 논의. 임시 공통 50% rate 값은 확정 아님. 공통 엔진 복원 논의 반복 금지.
- 별도 영웅 콘텐츠 세션: 메인 자체 공격+고유 능력, 지원 효과 중심 재설계.
- 상자: 무기 변경은 지양; 범용 획득 사건과 모드별 보상 해석/중복 방지/결정론 보완 필요. 랜덤/복합/대체 보상은 설계 후보, 확률과 무한모드 세부 성장·밸런싱은 후속. 적 티어는 방어 유형과 독립된 분류 후보(개별 배정 미확정).
- 이 절은 의사결정 인계 기록이며 구현·검증 완료를 뜻하지 않는다. 관련 공통 계약(특히 DL09) 갱신은 실제 구현 PR에 포함하고 타 세션과 소유권 조율.

### 후속 구현 1 — 공통 드럼 폭발
- stationary/rolling prop와 cart/boss rolling-drum은 동일 `drumExplosion`, `drumContact` 데이터를 공유한다. 사격 파괴는 적 반경 피해 + 분대 근접 오폭 두 typed 사건, 접촉은 한 번의 직접 손실 후 제거(사격 파괴 사건 미발동). 자폭은 직접 접촉의 양 진영 사건 유지, 사격 제거 시 적 피해만. 반경 2.2, 고유 attack 8, 적 계수 2 / 분대 0.5는 CD-BAL 임시 값.
- bprop.death.extra 선택 필드로 기존 단일 death 계약 호환 유지. BF는 복수 payloads를 반환하고 BR은 기존 follow-up budget 경로에 전달. 엔진의 ID별 분기 없음. 실제 근접/원거리 파괴와 얼음 사망 시험 추가. CI 확인 전.

### 후속 구현 2 — 보스 공통 접근/접촉 복원
- 근거 F05-16/17 및 사용자 12-13 결정, 이전 DIP-04 #268 확인. 선택적 move.approach, phase.moveRate, clash 역할(전 phase의 수동 target slot), contactOnly stagger 도입. BE가 예고 없는 동안 전방 접근·좌우 추적, 접촉에 도달하면 패턴 중단과 0.5초 능력 쿨다운의 R6a 접촉 공격, 접촉 중 누적 피해→경직/후퇴/재접근. 돌진 종료가 분대 뒤로 지나치지 않도록 접근형만 clamp. 기존 move만 가진 정의에는 종전 좌우 추적 유지. 런타임 신규 상태 없음.
- 기존 12개 boss에 공통 기본값(좌우 0.6, 전진 1.3, phase 이동×1.25, 근접 고정 공격, 경직 문턱)은 provisional. 원본 병력 비례 stomp 손실·정밀 계수 및 공정 예고 중 연속 걷기의 정확한 legacy 재현은 별도 통합/밸런싱 검토. 신규 엔진은 고정 예고 원점 계약으로 예고 중 정지. 실제 이동/접촉/복원 테스트 추가, CI 확인 전. 개별 보스 스킬·페이즈는 별도 세션.

### 후속 구현 3 — 범용 상자 보상 연결 계약
- `breward.external{key}`, `bprop:reward-crate`, StageSpec prop `rewardKey` 선택 공급. 실제 보상 확률/상한/대체 정책은 G 소유. 파괴 시 run 내 유일한 prop domain ID를 receipt ID로 사용, `stats.rewards`에 영속화(결과에도 포함), R10 `rewardEarned` fact에 사본 전달. runId+id는 외부 정산 멱등키. 그룹 상자 기존 차단 유지.
- `claimReward{id,commands}`로 기존 전투 성장 명령(grantTroops/setMods/setWeapon/addSpecial/levelSpecial) 최대 8개를 기존 transact에서 원자 실행. 실패 전체 rollback, 재청구 거절, checkpoint 검증. 무기 교체는 사용자 지양 정책이므로 G에서 공급하지 않음; 계약 자체는 기존 기능 활용 가능. `setMods`로 실제 강화 연결은 G/T 대상. 코인 등의 영구 경제 지급은 G/M01 외부 receipt 소비에서 멱등 정산(현재 BR이 지갑을 소유하지 않음). terminal receipt는 결과 조회, 전투 성장 청구는 live phase만.
- 이 보완으로 상자 파괴→모드 정책→복합 전투 보상 연결이 가능해짐. 구 `crateNow` 우선순위/랜덤 및 경제를 임의 구현하지 않음. 실제 G01/02 공급·정산·cutover 미연결. 신규 시험은 복합 청구 실패 rollback, 중복, checkpoint 및 R10 hook. CI 확인 전.

### 후속 구현 검증 이력
- `7ffe9f7` Actions 48989297339 success: 공통 드럼 정책 및 얼음 사망 시험.
- `c62a727` Actions 48989597651 success: 접근/접촉/복원 시험.
- `6a65860` Actions 48989857501 job 150681664847 **310/310 PASS**: 복합 보상 원자 청구·중복 거절·restore/R10 hook 포함. 이전 임시 오폭/상자 계약 HOLD 문구는 이 후속 계약으로 대체(실제 모드 공급/경제 정산은 여전히 G/E07).
- 추가 증거: 실제 근접 폭발 적 피해 및 접촉 중 boss stagger/후퇴 시험 등록; 추가 HEAD CI 확인 필요.
- DL09, E06 실행 계약 및 FOE-BOARD 수레 행 최신 결정 동기화. 티어 분류 미확정·개별 보스/영웅 스킬 별도 세션, 수치 CD-BAL. 제품 컷오버 및 T 통합/독립 검증 미수행.

### 사용자 후속 승인 — CD-TARGET 적 분류 및 참조
- T1~T5, 복수 전술 tags, 독립 정수 targetPriority(0~100) 등록. 19 bfoe + 12 bboss 31개 및 11 피격 가능 prop 점수 모두 상이. 비피격 prop 3개 0. FOE-BOARD §6 색인, 기존 배치/수치/상성 유지.
- Battle rules 5/schema 3, state version 4 및 L2 계약 그대로. 분류는 catalog 정본에서 registry.def를 통해 읽고 신규 상태에 복제하지 않는다. 기존 fixture는 선택 필드 미등록 허용(0 fallback), C 생산 정의 전체 검증.
- highestTier: tier desc, priority desc, 거리 asc, id asc. valueTarget: priority desc, 거리 asc, id asc. 사거리/필터/시설 표식 기존 우선 조건 유지. 기존 4개 정책과 production loadout 선택값은 그대로. BA 무기/특수병/kit와 BD 시설 공통 참조. 현재 점수는 정적, 거리·HP의 동적 가중합이나 AI mode 선택은 미래 #332.
- 검증: C 단위시험 및 경량 CI에서 schema 범위/유형/누락/중복, 생산 분류 및 유일 점수, 실제 표적 피해, 사거리/동점/restore 및 기존 정책 회귀 확인. PR 결과를 근거로 판정.

### #334 독립 리뷰 P1 — 지점형 사거리
- 지점형 skill/support/facility는 중심이 range 안인 후보만 순위 비교. 개체 지정/자기/전방의 기존 body reach 유지. 시설 markFirst도 같은 필터 적용. 신규 TARGET06~08: 14m/14.75m 경계, 두 우선순위+nearest, 실제 발동/복구 및 사거리 밖 표식 무시. 최종 실행 증거는 PR 본문 참조.
