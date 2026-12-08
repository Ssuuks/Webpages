# 후속 구현 인수 — 기획 진행 / 기반 게이트

**2026-12-08 최신 실행 결정 (#140, #118/#142 merged, main b61ca2dd):** 구버전 저장 마이그레이션·old/new 탭·롤백 호환·별도 저장 구조 및 저장 승인 제외. 기존 fort.fac 8종 확장, 현재 버전 저장/구매/정산 안전성 유지. 이 결정은 아래 역사적 호환 요구보다 우선. DR4~6 Draft 구현 및 DR3 병렬 실측 착수. 후보 수치 최종 승인 전 머지 금지. 역할은 평문 표기.

**2026-12-08 20:06 KST 최신 사용자 결정(이전 게이트에 우선):** DR0~DR10을 12/11 출시 범위에 포함한다. DR0~2 기획 즉시 착수. #138 및 #118 최신 main 정합·필수 CI·독립 검증·머지, D8 직접 방어 기본 활성 및 실제 필수 기능 검증 후 DR 제품 코드/에셋 구현 착수. 전체 X-E4/X-T4/X-T5는 DR10과 최종 통합 head에서 한 번에 수행한다. 중간 PR의 관련 필수 기술·경제/난이도 검증 및 기존 합격 기준은 유지한다. DR-D1~5 재논의 금지, 상세 미승인 수치/저장 계약은 별도 승인 전 제품 적용 금지. [실행계획](RELEASE-PLAN-20261211.md) · [DR2 확정안 후보 및 역할 지시](EXECUTION.md).

이전 기준선은 RESEARCH에 보존. 최신 main 6336cf10/v2.98.9에서 #117/#135 완료. #138/#118의 최종 delta를 확인한다. DR0~2 즉시, 제품 구현은 최신 게이트 이후.
## 기반 게이트 및 계약 확정 이후 실행 단위
DR3 엔진: ECONOMY의 공통 저장/시드 비교로 비용/해금/부품 및 기존 투자 승인 수치 산출. 로그/표본/목표 먼저 고정.
DR4 엔진: DOM 없는 시설 정의/스냅숏. 후보 계약: getDefenseLayout(data) -> [{id, level, active, slot, townAnchorKey, battleAnchorKey, state}], start snapshot immutable; raid-only state facilities [{id,level,x,z,hp,maxHp,cd,uses,active}], facility events {id,type,targetId,x,z,amount}; canonical 정렬 id/slot, 동일 tick 업데이트/목표 tie break by stable foe id. 좌표 및 timestep은 실제 D8 계약에 맞춘다. 전투 중 save 불필요(기존 방어 이어하기 없음), 영구 소유는 별도. 신규 hash는 raid fixed + 승인된 DR에서만; 캠페인/원정/fix/legacy 불변. UX는 read-only, 구매는 기존 엔진 함수 확장.
DR5 기존 직접 효과 전환: barricade 1종 수직 슬라이스 먼저, old wall counter/공병 중복 제거 검증 → 지원/정찰/나머지. scar/gift/기존 단계/설계도/기존 F 및 자동의 double-count 차단.
DR6 신규 MG 대표 → mortar 확장(둘 다 필수 범위); 전용 hardpoint 및 기존 설계도/진행 조건 재사용, 기존 nested normalization 안전, 구매 원자적, 가격/슬롯/중복 보상 검증.
DR7/8/9 UX: ART/UX와 DR4 승인 계약에 맞춰 마을·건설·브리핑·전투·결과/복구 연결. 마을/판 동일 ID/단계. 캐시/앵커/상태/조작·모바일 확인. 엔진 PR 다음 UX PR, 기존 파일 주인 규칙.
DR10 별도 테스트: 신규 시설 0/1/3, 파손/재시도/침식/복구/조준/지원/자동·위임/무료 선물 초과 슬롯/옛 저장·다중 탭·다시 불러오기. 결정론, 지급 멱등, 해시 유지, DR3 경제·승률/시간 독립 검증. 같은 head 실측과 390×844 실제 플레이, 관련 regression 먼저, 전체 통합 suite 최종 및 배포 전. 미실행 HOLD, 무관 이연 DEFERRED. 수치/목표 변경은 사용자 승인.
## 다음 세션
최신 main, 이 폴더 및 EXECUTION.md를 읽고 DR0~2 기획을 즉시 재개한다. 제품 적용은 최신 게이트와 상세 계약 승인 이후.

DR4/5/10 공통 필수: 판 내 파손 상태는 해당 전투에만 적용하고 다음 방어 스냅숏에서 기본 복구; 소유/단계·기존 침식/부상 상태는 별도 계약. 판 내 파손을 영구 저장/별도 비용으로 이중 적용 금지. 신규 공격시설이 기존 슬롯을 점유하지 않는지, 기존 도면 보유 수/순서·보상 유지, 기관총탑·박격포 각각의 독립 기여 및 수비대 조작 가치 검증.

## DR-P5 엔진 상세 계약 초안 (2026-12-08)
아래는 구현하지 않은 API 후보. 실제 D8 완료 코드에 맞춰 함수명/구조를 정합화. 기존 getDefenseLayout 배열 스냅숏과 일관된 ordered array를 정본 후보로 사용(키 맵은 조회용, 순회 순서 기준 아님).
```js
getDefenseLayout(save)
getFacilityLevel(save,id)
getFacilityCombatSpec(id,level,raidContext)
initRaidFacilities(save,raidContext)
stepRaidFacilities(raidState)
applyFacilityDamage(raidState,id,amount)
getFacilityAutoScore(save,raidProfile)
getFacilityResultStats(raidState)
// raid.facilities: [{id,level,slot,x,z,state,hp,maxHp,cdTicks,targetId,uses,contribution}]
// raid.facilityProjectiles: [{sourceId,impactTick,x,z,radius,damage,seq}]
// raid.lossLedger: active/wounded/eligibleLoss/unrecoverable + recovery budgets
```
순수 규칙 계층 DOM/사운드/이미지/renderer 의존 금지. 소유/활성/앵커/Lv snapshot immutable, 전투 객체 HP/timer/파손/발사/통계는 판 내만. ticks/정수 반올림·stable seq·canonical facility order, 목표 filter/score/distance/seq 및 mortar 예외 DESIGN 참조. Math.random 금지; 필요 시 승인된 전용 seeded stream, 기존 RNG 소비/해시 경로 영향 검증.
동일 tick 처리 우선순위는 D8 실제 step에서 명시(적 등장/이동, 활성/사격·착탄, contact 흡수·손실, 부상 복귀·종탑, 승패 판정, 이벤트 기록). 동일 tick 사망·발사·파손·전멸의 처리 및 이미 발사된 탄 명문화, 사망 대상 재선택, cooldown이 영원히 0에서 발사하지 않는 경우/과도 발사, 적 없는 상태, 작은 병력 반올림/풀 고갈 포함. 렌더는 state.ev의 fac_activate/fire/projectile/hit/mark/light/supply/stabilize/reserve/damage/break 이벤트(type/id/tick/seq/targetId/x/z/amount) 소비만. 엔진 결과와 기여 통계가 일치, renderer에서 피해 적용 금지.
Schema gate: 기존 FORT_IDS/fixFort/fixSave/save I/O/구버전 앱 다중 탭/롤백 round-trip 확인. 기존 ID/0~3단계/gift/scar/sleep/fixed/guard.bp 유지, 신규 mg_tower/mortar만 additive. 기존 탭이 신규 필드를 지울 수 있으면 별도 필드/버전 충돌 방지 계약 검토; 실제 필드 경로 미확정. 진행으로 파생 가능한 해금 저장 금지. 마이그레이션 멱등, 구매/정산 원자성, legacy/campaign/endless/fix 및 기존 해시 불변. 직접 fail 재도전은 기존 비용·보상 계약 유지, 판 내 파손은 다음 init 기본 복구. 기존 침식과 이중 패널티 없음.
### 실행 작업 단위 및 완료 조건
| ID | 산출물 / 선행 | 완료 증거 |
|---|---|---|
| DR0~2 | 최신 main+D8 재감사, 기존 기획 및 연구 인수, 상세 수치/규칙 승인 | 최신 delta, 미결/결정 기록, 상세 계약 승인. DR-P1~5 문서 완료가 정식 DR0~2 완료 아님 |
| DR3 | 경제 실측·자동/직접/위임·해금/가격 (DR2) | 고정 정책/표본·시드, ledger, 기존 투자 및 성장 경로 비교, 승인 수치 |
| DR4 | schema/시설 snapshot/state/event/hash, 최소 연결 (DR2) | pure Node 시험, old/new/rollback, deterministic targets·tick·break/restore, 기존 모드 회귀 |
| DR5 | 벽 수직 슬라이스→감시탑/조명등/탄약고/의무실/종탑 (DR3~4) | 역할별 실제 이벤트, 기존 효과 중복 제거·비전투 유지, 손실 원장/자동 모델 대조 |
| DR6 | MG 수직 슬라이스→mortar (DR3~5) | 신규 2종 모두, hardpoint/구매/최소사거리/AOE·지연/사각·파손 검증 |
| DR7 | 아트 재감사/대표 2종→결손 (DR2, DR4 계약) | 실제 크기/식별자/앵커/atlas·오프라인 검수 |
| DR8~9 | 마을/구매/브리핑/전투/결과 연결 (DR5~7) | 390×844 및 소형 화면, 실제 소유/상태·조작/보상/가독성·메모리 |
| DR10 | 독립 통합 검증 (DR3~9) | 정확한 head/merge SHA CI 및 실제 플레이, 기존 필수 기준, 경제·시드·회귀·전체 통합 |
관련 작업은 기존 AGENTS/CHAT-FIRST 방식으로 묶어 검증, 엔진→UX PR, 독립 테스트 세션. 기존 기준·시드·표본·필수 체크/해시 임의 수정 금지.
### 독립 테스트 매트릭스
- 시설 0, 개별 1/2/3, 기존 6종 L1, 신규 포함 L1, 혼합 L2, 전체 L3; 슬롯·설계도·진행으로 도달 가능한 실제 저장 우선, 불가능한 조합은 fixture임을 명시. 무료 tower 초과, 기존 scar, 신규 미해금, 전부 파손, 무이동/반대편/sloppy/정상, rush/horde/split/brute/elite/toxic/ambush/mix/king 대응 실제 타입 매핑.
- 사거리 안/밖, no target, tie, mortar 최소사거리·지연·동률·과잉 피해, 파손 이후 무발동, 이미 발사된 탄, 재전투 복구, 부상/예비대 중복 및 유한 예산, 전멸 당 tick, 지원 지표/자동 단조성, 구매 연타·재시도·중복 정산·구 저장/구버전 탭/롤백. 관련 Node/Playwright 실제 실행, 동일 head 증거와 실행 명령·환경·실패/미실행 구분.
- 기존 D8 36개 조건 및 정식 시드/표본 보존, 36×3 탐색 결과는 합격 증거 아님. 추가 DR paired 비교, 시설 on/off와 동시기 투자 및 시드 독립 holdout, 경제 장기 실험. 정상/부주의/무이동의 차이가 없거나 시설 없음 진행불능, 특정 시설 필수/만능, Lv3 체감 없음, 파손 즉시 필패 모두 결함 후보. 새 가설 임계치는 DR3에서 실측 전 사전 등록.
- 시험/플레이/픽셀/경제 실측 미실행. 현재 DR0~2 진행, 기반 게이트 및 상세 승인 전 제품 구현 금지.
