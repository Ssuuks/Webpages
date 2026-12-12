# CD-E03 인수팩 — B01~05 전면 대체 설계
기준 main `e83be182cb79b2480b5c744bf5b17971da1c764a` (#301 merged). 정적 코드/문서 조회 결과이며 실행 검증 및 상세 설계 확정이 아니다. 라인은 기준 SHA 1-based. #301 승인 방향 우선. 최신 main 변경 시 관련 blob만 비교. 전체 PR/소스/서사/아트 재독 금지.

## 1. 세션 분리
- E03-A(설계 총괄): 신규 Battle Runtime 구조, 상태 소유권, 실행 순서, L2 연동 및 외부 계약, 모듈/단계별 전환 설계. 기능군 수준 매핑만 하고 전수 ID 검토를 반복하지 않는다.
- E03-B(기능 매핑 전담): A의 계약을 고정해 기존 B01~05 직접 소유 **85개**(B01 15 + B02~05 70)와 기존 추가 37 묶음, 실제 콘텐츠 인벤토리를 새 owner/규칙/작업/시험에 대응. 매핑에 필요한 코드만 읽는다. A 설계의 표현 불가/누락/충돌은 총괄에 반환하며 독자적 신규 규칙을 확정하지 않는다. 원본 추출·기존 증거 정리는 A와 병행 가능, 최종 TO-BE 매핑은 A 계약 후.
- E03-C(총괄 합류, 별도 대형 세션 불필요): A/B 계약과 매핑 정합, 차단 항목·미결 정책/승인, E04~08 인수 기준 확정. A/B 양쪽 종료 및 총괄 승인 전 E04 제품 구현 착수 금지. 기존 E03의 분업 제안이며 #301 전체 게이트는 유지.

## 2. 최소 필수 자료
1. AGENTS.md 기본 아키텍처/적용 경계/§2,4,5,6; PLAN.md §0/0.2; [COMBAT-TRANSITION](COMBAT-TRANSITION.md) §2.1~2.4, §5.3 D01~08. #301 이후 AR 병행/CD-M 구 계획은 비활성.
2. [L2 계약](CD-E01-L2-CONTRACT.md) §2~5 + [E01 인계](CD-E01-HANDOFF.md) §5~6. 실제 코드 rules/state=5, schema=4(계약 §4.1의 4는 오래된 문구). #297 최종 head c5375f531de98fcfb7ee9d5c8cb09a3fd2d56e03, merge 274c30c770deaa1651fb12dda15a6ccd7c863df0. 개발자 unit 52/52, AR 140/140, [CI](https://github.com/Ssuuks/Webpages/actions/runs/48933328029/job/150500636553). 직전 독립 HOLD V5-01 수정은 기존 unit #52 집중 재현; 재차 전수 독립 리뷰 금지.
3. [AR 상세](../base-remaster/br-c-functional-analysis/AR-ARCHITECTURE.md) 29–122, 123–163, 186–233; [B 작업판](../base-remaster/br-c-functional-analysis/AR-B02-B05-WORKBOARD.md) §Shared inputs and writes/Owner handoff/Requirement-driven remediation round 2. #290/#294 머지 완료, 과거 HOLD는 이력.
4. B 전담: [기능 소유권](../base-remaster/br-c-functional-analysis/AR-FEATURE-OWNERSHIP.md) B01~05 행, [70 ID 추적](../base-remaster/br-c-functional-analysis/AR-B02-B05-REQUIREMENTS.md) ID 행, [CD 매핑](COMBAT-MAPPING.md) §1~3. #295 AS-IS 원문은 필요 시 고정 head e19dd0fe07553035610945bfa664dd2a9b4237c8의 ASIS-COMBAT{,-INVENTORY}.md. #295 open, 별도 머지 선행 불필요.
5. [M02](../base-remaster/br-c-functional-analysis/AR-M02-HANDOFF.md) §Data/API/F17-08, [P01](../base-remaster/br-c-functional-analysis/AR-P01-HANDOFF.md) §API/#288 후속. K01/C01/M04 재사용, 필요 API만 확인. #280 oracle c8e037a9b3da520f09ee154a573154ffab7cd5df 불변; #276 분석 동결 852774c98665797137cc8087a9433403dfa4b3c1; 별도 현행 전환 기준 SHA.

## 3. 직접 소유 범위 (실제 AR ownership 행 추출)
| owner | 수 | ID | 분류 후보 |
|---|---:|---|---|
| B01 | 15 | F01-01~03, F02-01~03, F04-09~15, F04-21, F04-23 | Runtime 이동·병력·시계·충돌/환경·정보 |
| B02 | 11 | F02-04, F07-01~05, F07-07~11 | L2 발사·탄·효과, 무기 선택 외부 |
| B03 | 23 | F03-01~06, F03-09, F04-01~08, F04-16~20, F04-22, F04-24~25 | 게이트/환경/선택·위험, 공격 L2 |
| B04 | 28 | F05-01~28 | AI/스폰/예고·패턴 유지, 공격/피격 L2 |
| B05 | 8 | F06-01~08 | 생존·편성·charge, 능력 L2 |
총 85개. 기존 70은 B02~05만 포함. 추가 37 묶음은 중복/외부 owner 포함이므로 단순 합산 금지. 247 전수 재매핑은 AR-EQ. 전담 B는 실제 등록 콘텐츠도 누락 없이 E06 인수 목록화(정확한 수는 실제 데이터 추출 후). F03-07/08 배치, F07-06/12 장착·해금, F08~16 모드·시설·성장 등 간접 영향은 원 소유 유지. 

## 4. 현행 코드 탐색 색인
경로 squad/assets/ 상대. 줄 번호는 기준 SHA 실제 소스에서 확인.
| 파일 | 위치/심벌 | 설계에 필요한 사실 |
|---|---|---|
| core.js (5332줄) | 1–29 imports; 69–170 physOf/nMax/START_N/dps; 1561 buildLevel, 1754 buildSegment, 2031 newEndless, 2682 pickCard, 2802 rerollCards, 2920 nextSegment, 2986 newGame, 3234 buildRaid, 3308 newRaid, 3421 advanceRaidFront, 3433 restore | 모드 생성/구간 전환/출격/재개·보정이 core에 남음. 모드 자체의 AR 추출은 후속; CD는 최소 연결. |
| core.js | 3576 emit, 3592 lxTick, 3602–3783 lose, 3784 gain, 3799 legacySlots, 3852 legacyContactPorts, 3866 modeSlotFacts, 3889 legacyStepPorts, 3901 createLegacyBattleShell, 3909 step | 병력 손실/회복/경감·분수 잔여·호위·기록, full-state bridge 및 RCAP 전역. 신규 owner 정본과 동기 순서 필요. |
| core.js | 5127 stateHash, 5248 createProjectiles 조립, 5259 accrueLoss, 5260 finishBattle, 5276 createHazards, 5279 finishEndlessBoss, 5325 createOpponents, 5330 createKits | 조립점 및 중복 실행 삭제 대상. mode 결과/생성 함수는 제거 대상과 구별. |
| battle/step.js 13–41 | createBattleStep, STEP_STAGES | 8 상위 단계, port full-state는 임시. 아래 순서 참고. |
| battle/state.js 2–41,55–95 | createBattleState, snapshot, addMen/removeMen, markWiped, ownerSlice/readBattleFacts/createOwnerPort | 현재 상태는 mutable root, ownerSlice는 제한된 accessor이나 깊은 상태 참조는 주의. 신규 state/ID/clock/RNG 소유 명확화. |
| battle/geometry.js 2–16,46,66,81–82; motion.js; terrain.js; gate.js | ROAD=5 EDGE=4.4 SOLDIER_HP=10 MAX_N=9999, radiusWithCap, fairWarn/slamFairWarn, applyGateOperation | 이동/게이트/충돌의 검증된 규칙 재사용. 분대 접촉 사각/폭과 L2 원형·sweep의 차이. |
| battle/slots.js 2–27,31–46; turn-context.js 4–41 | SLOT_KIND/createModifierSlots/resolveContact, WeakMap turnContext/action command | 23 named slot 종류(등록 수와 구별); 기존 guard/medic/facility 순서 및 action 계약 검토. L2 중복 판정 slot 폐기/대체. |
| battle/projectiles.js | 14 gunOf,35 dps,40 volleySize,42 gunAims,56 fire,153 projectileImpact,172 bulletsUpdate,274 ricochet,283 shockChain,312 acidAdd,317 acidPer,331 cureKill,351 fxNewUpdate,395 ammoHit,420 fxHit,439 wallThru,447 fxHit2,477 fxSplash,523 fxBoom,541 fxDeath | 기존 탄/피해/상태 실행을 L2로 대체. 무기 tier/선택·모드 효과 입력은 유지. 산성의 현재 D 동적 참조 등 차이 기록. |
| battle/hazards.js | 12 zonesUpdate,21 pickCell,27 rowsUpdate,49 marksUpdate,67 propsUpdate,106 hazardHit,115 sawsUpdate,143 poolsUpdate,162 cellShot,180 raiseCell,194 hitProp,214 drumBlast,246 blastWorld,261 crateGive,296 openCrate,340 roadFire,355 rocksUpdate,369 mineBoom,378 minesUpdate,406 pullGate | 게이트 숫자/선택/상자 보상·환경 움직임은 owner, 피해·공격 효과는 L2. gate/prop의 숫자/HP/피격 순서 구분. |
| battle/opponents.js | 25 enterArena,62 foesUpdate,127 leapStep,147 thiefDrain,162 bombBlast,182 spitEscape,247 spitsUpdate,270 eliteDeath,306 cartBlast,312 hitFoe,363 hitBossBonus,397 kingPhase,416 bossPatUpdate,550 bossLoss,563 bossUpdate,698 elites81,751 pushTarget,795 facilityBossDamage | AI/예고/행동·lifecycle 유지, HP/피해/상태는 L2. 보스 추가 피해 상한 폐지 방향, 처형 면역 유지. |
| battle/kits.js | 15 petBy,38 spDrop,49 escort,55 addSpecial,83 chargeHero,96 heroUpdate,108 castHero,190 kitCast,203 shellsCall,282 petSnipe,391 snipe,438 snipeThru,469 rocketTarget,502 flamesUpdate,523 specialActB,572 specialsUpdate | 영웅 charge/발동 조건·지원/병과 획득/생존 owner와 능력 L2 분리. 기존 본대 D 의존을 데이터 입력으로 이식. |
| facilities.js 2–61 | initRaidFacilities, absorbFacilityContact, damageFacilityOnBreach, recordFacilityLoss, facilitySupplyRate, facilityMoveRate, stepRaidFacilities, getFacilityResultStats | 8시설: barricade,tower,lamp,bell,magazine,infirmary,mg_tower,mortar. 배치/내구·파손·복구 및 실제 회복 ledger는 도메인; 공격/감속/버프 L2. 기존 bossBudget은 승인 변경 대상. |
| catalog/combat-data.js 30–65; combat-tuning.js; roster.js | compileCombatCatalog, combatDefinitions, weapon/kit/opponent/elite/special/bossPattern/ammo namespaces | 기존 behavior+수치 정의. L2 contracts와 production C01 단일 조립 필요; E06 데이터 인수/정본 통일. |
| battle/kit-loadout.js 36–59 | battleLoadout(projection,mode,options) | campaign/endless만 admission. hero kit/stat/charge/cd/duration, supports/chance/effect, start/fire/ammo/gun/res/final. defense 출격은 별도 경계 필요. |
| main.js | 243 settleIfOver,635 settleSideRaid,1461 startRaid,1536 prepareRun,1938 startEndless,2000 prepareEndless,2042 settleEndless,2636 pickCard→2642 handleEvents,3037 saveRunNow,3048 resumeRun,3599 finish,3626 finishNow,4058 step(s,inp)→4060 handleEvents(s.ev) | 제품 소비 계약. 기존 mode/UI loop, 종료/정산, 카드 중지, save/restore 보존. 현재 방어전 이어하기 없음(3039), 임의 신규 기능 금지. |
| render.js | 1256 이후 이벤트 소비,2026 squad,2894+ foe,3649–3665 bullets,3812 rockets,3967 flames,4146 boss | 기존 화면이 s.squad/foes/boss/bullets/rockets/flames/raid/endless와 event t를 읽음. read-only projection으로 보존; 표시용 논리탄과 실탄 구분. |
| save.js 1–31, store.js, sw.js | saveRun/loadRun/clearRun, squad.run.v1, store 영구 save, SW SHELL | 현재 제품 저장 경로와 P01 독립 repo는 구별. E07 최소 실제 저장 안전/identity/writer 계약 및 SW 등록/버전 동기화. A01 전체 재개는 후속. |

## 5. 현재 BattleStep와 상태 (A 설계 입력)
실제 step.js 23–38: 00.begin(cap 준비, ev 비움, 종료 시 endT/tick/t 증가, 카드 offer면 정지) → 01.clock(tick/t/log) → 02.motion(좌우/지형 제약) → 03.advance(전진/고정전선/arena) → 04.terrain(rows/zones/marks/props/saws/fog) → 05.threats(foes/탄 효과/spits/pools, wiped) → 06.facilityHero(시설→영웅) → 07.attack(boss bonus→fire→bullets→specials→boss→wiped). 변경 필요시 동작 차이 기록, 8단계/slot의 기계적 보존 불필요.
resolveContact: counter→bite→baseCost→bomb/cart→cost modifier→early action→final cost→medic snapshot→facility absorption/breach→lose→late shatter→medic heal. 예고/회피/정수 손실/중복 방지의 의미 유지. 전체 옛 피해 계산을 그대로 남기는 것은 목표 아님.
state.js 55–64 현재 owner 필드:
- B01 root tick,t,phase,endT,cause,speed,arenaZ,stopZ,divs,lanes,pads,winds,rs,nextId,ev; squad x,vx,z,vz,n,peak,boost,lossAcc,hurtT,lastGain,recent,lossFrac.
- B02 bullets,ammo,acids; squad tier,fireAcc,volley,heat,rushT.
- B03 rows,props,saws,marks,zones,pools,rocks,mines,mineAt; squad fogAcc,fireFrac.
- B04 foes,boss,spits. B05 hero,pet,pets,rockets,flames; squad sp,pool,healAcc.
- G01 L,cyc,learn; G02 endless; G03 raid; P02 stats. stage params/fireLv/bossHp/bossRef/refFire는 입력·mode 정본 구분.
- 기존 snapshot은 JSON clone 후 ev=[]; L2 snapshot도 events 제외. 소비 전 저장 금지. 새 checkpoint와 단일 writer/receipt 보호 필요.
- 기존 core RCAP, LEARN_ON, TEACH 및 table caches의 세션 간 영향을 검토; mutable 전역 상태 금지.

## 6. 신규 L2 정확한 연동 제약
engine.js 131 createL2Session({catalog,affinity,seed}),143 restoreL2Session({catalog,snapshot}),741–833 API. contracts.js 15–16 버전 5/4,173 l2Contracts,236 compileL2Catalog,241 assertAffinityCoverage. source spec: label/team/defense/vitals(hp|port)/hp,maxHp(hp만)/x,z,r/attack,attackSpeed,moveSpeed/killable,displaceable,hittable/guidance/abilities[{ability,auto}]/reactions[{on,ability}].
- 명령: spawn→id, remove, move(연속 sweep), place(순간이동), setBase(attack/attackSpeed/moveSpeed), setHittable, activate, step; query: entity/ids/projectiles/pending/load/ledger/retired/snapshot/digest/drainEvents. 외부에 임의 HP setter, radius setter, ability slot 교체 API는 현재 없음(741–833 확인). 기존 gate 성장에 따른 분대 반경, 무기/탄종/카드 변화, 스폰/제거/부활, 회복/파손·오너 제약을 어떻게 처리할지 E03 필수 설계. source 재생성으로 cooldown/RNG/귀속 손실 또는 비행탄 삭제가 생기지 않도록 한다. 필요한 최소 L2 API 보완은 별도 근거/시험과 함께 후속 구현.
- facing=ally +z, 그 외 -z(179). autoAim 433–450, activate 451–470: forward는 전방 후보 존재 확인 후 직진, target/point 선택. 발동당 공격력 snapshot, 탄별 attack×coef, 적중 탄 합산(분배 폐기). 공격 타입은 Catalog의 5종, 방어 4종; 실제 수치는 provisional. 본대 일반 총기 무유도, 특수병/영웅 허용 유도 범위 데이터 제한.
- step 792–808: tick/t→상태→queue→autoFire→projectiles→contacts→dead cleanup→gate prune→px,pz→haltSweep→retire. 수동 activate는 현재 t 즉시 실행 및 이벤트 발생. 정지/수동 스킬/이동·상태 적용 순서 및 이중 시간 진행 방지. 상태에 의한 이동 제한/넉백은 entity query/displace event와 owner movement의 정본 조정 필요.
- changeHp 247–273: HP 대상 actual clamp, kill 1회; port 대상은 실제 owner 상태를 모른 채 요청 amount를 원장에 기록하고 port 이벤트를 발행. 동일 tick 복수 피해/회복 시 전멸·부활 방지, 이미 사망/파손된 port 처리, 분수 반올림, 실제 손실/회복·기여 분리, source 제거·다음 tick 갱신 및 후속 효과 의미를 확정. L2 요청량을 실손실로 오인 금지. port hp-ratio 조건은 false, mostInjured는 HP 전용(442). 조건형 회복/종탑/병력 임계값은 owner. L2 contact 700–708은 원형 겹침으로 적대 반응; 기존 접촉 체력 비용·격자/폭·grace·소멸과 동일하다고 가정 금지. 공간 차폐/개별 방향/곡사 장애물 우회 미지원, 필요 최소 계약 설계.
- step→drainEvents→owner ledger/event 소비→setBase 재주입→checkpoint. manual activate로 생긴 이벤트도 같은 소비 규칙에 포함. event 배열 순서/정확히 한 번 소비 및 domain ID↔L2 ID 매핑, retire 집계(최대 64 label+overflow) 보존. 이미 발사 탄/고정 장판은 source 제거 후 유지, source 종속 연발/펄스만 즉시 예약 반환.
- L2 state v5/rules5/schema4/catalogHash/affinity/tick/t/rs/nextId/seq/entities/projectiles/queue/acts/work/gates/ledger/retired/retiredOther. plan/grid/event 제외. 단일 runtime snapshot은 owner 상태+L2 snapshot+ID/소비/clock 계약; P01 SHA256 productIdentity/receipt/CAS/epoch/writer 보호. 구 저장 migration 없음, 자동 wipe 금지.
- 성능: MAX_PENDING 4096(예약·탄), 발동당 volley×burst≤256, 능력당 지속 예약≤2048; 이것만으로 frame 보증 불가. HANDOFF §4 flood p95 약 20–24ms(개발자), 독립 보고 22.94–25.77ms. 대표 PC p95 0.15–2.66ms(독립 보고). 제품 admission에서 실제 동시 source/target/펄스/chain/공격속도 workload 제한 + E08 모바일 증거. 실기 미측정.

## 7. 설계 정책과 검증
- 유지: 단일 squad/ ESM, 기존 캠페인/학습/순찰/무한/방어/자동위임, 성장·편성·해금·보상·표현 계약. 기존 게임 구조/기능 보존 우선, 최종 밸런스 CD-BAL. 기존 산식/후보 수치는 임시 데이터. 승인된 방향은 5×4, 탄별 피해, 본대 무유도, 제한된 특수 유도, 방탄·장갑·AP 폐지→가치 재매핑, 보스 별도 추가 피해 budget 폐지, 분대 N·특수병/영웅 개별 HP 없음, 시설 내구 장부. 수치/특수병 사망식 등 미확정은 대장에 기록. 무조건 기존 해시 일치도, 임의 기능 삭제도 금지.
- E03-A가 해결할 핵심: HP/port/환경의 정본과 event timing; 능력 교체·반경/성장 동적 입력; 접촉/AI/예고/회피; 도메인 ID/수명/정산; 저장/결정론; 외부 모드 및 projection 경계; 최소 파일 구조/단계별 삭제 조건. L2를 재개발하거나 G/A 전체 선행 구현하지 않음.
- 기존 시험: squad/tests/ar-combat/{parity,boundaries,projection,features,perf}.mjs, ar-k01/parity.mjs, ar-cd-e01/{unit,sim,adapter,perf}.mjs, ar-p01/unit.mjs/browser.mjs, 기존 run/endgame/defense.mjs. #294 보고 28 cases/82361 ticks, boundaries29/8779, projection18/7560, features full 228 runs/78 markers; 이전 SHA 증거. 고정 oracle 유지, 승인 차이 대장과 새 기대값 별도. E08 기능 전수 추적/대표 실제 플레이/모바일·결정론/저장/단일 실행 검증; 247 AR-EQ 이후. P0/P1 우선.
- 이 인수팩 자체는 정적 조사. 모든 개별 콘텐츠 분기/실행/실기 검증을 완료한 것이 아니다. 실제 설계 A/B에서 필요한 구간만 확인하고 정확한 근거를 남긴다.
