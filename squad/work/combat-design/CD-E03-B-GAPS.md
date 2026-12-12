# CD-E03-B GAP 및 총괄 인수 — 정적 매핑 검토
기준 main e32856e1668acdcd2a2b8d8084ba4e956060600c (#303 v3), #302 e1808e37aee521498abcf3c546594cb3d9ccf6bb. 아래는 기존 조사 근거 및 사용자 후속 결정에 따른 처리 방향이다. 제품 코드는 변경하지 않는다. 직접 ID는 기능 매핑 표, 콘텐츠 ID는 인벤토리 표에서 교차 참조한다. E03-C는 G01 형상/S1 상세 및 S8 채택 계약, 기존 #303 v3의 S2/S3/S7 통합을 확정한다. G12/G13은 후속 이관·검증 작업으로 분류한다.

## 후속 확정 방향 (2026-12-12, #306 사용자 논의)
- 기존 게임 구조·콘텐츠 역할·성장 동기는 유지하되 세부 산식·효과·발동의 AS-IS 완전 동등성은 목표가 아니다. 캠페인/학습/순찰/무한/방어전은 각각 진행·배치·성장 데이터를 공급하고 동일 BR/L2를 사용한다. 모드 자체 폐지/통합 결정은 없다.
- S1/S2/S3/S7은 #303 계약에 따라 구현하며 S1 형상 상세는 E03-C에서 확정한다. S8 setDefense(id,type)를 채택한다(4종, 동일 ID/HP/slot, 적중 시 상성, 기존 DoT snapshot 유지). 잠복 적은 잠복 시 building, 출현 시 본래 유형으로 전환하는 방향. 
- 아군은 N+경감·회피·회복, 적은 HP+방어 유형/5×4. 게이트 연산은 전투 피해 경감과 분리. 병력은 공격형 특수병의 화력에도 기여하며 일반/특수병 성장 곡선의 정합성을 확보한다. 구체 산식·레벨과 본대 총기 성장의 결합/분리 방식은 미확정, CD-BAL.
- 초과 피해 관통은 폐지하고 공통 관통을 사용한다. 본대 일반 총기는 전방·무유도, 제한 조준 저격은 발사 후 무유도. 공격의 구 개별 보정은 공통 능력/상성으로 재구성한다.
- 원소 상호작용은 제거하고 독립 상태 효과를 사용한다. 드럼통은 사격 파괴 시 적 범위 피해, 직접 접촉 시 분대 손실, 드럼통 고유 위력, 아군 근접 오폭 제외. 연쇄는 후순위. 치유 적은 동일 진영 범위 회복을 기존 L2로 표현한다.
- 약점 표시의 최종 효과, 크리티컬 채택·확률·배율, 화상/빙결 상호배제, 성장 계수는 미확정이다. 확정 기능으로 세거나 신규 엔진 요구로 선등록하지 않는다.

## 1. 통합 GAP 및 처리 방향
| ID | 현 판정 | 기능 및 콘텐츠 | AS-IS 조사 근거 / 기존 차이 | 확정 방향 또는 인수 작업 | 단계 |
|---|---|---|---|---|---|
| G01 | **해소(E03-C S1)** | 분대 이동·접촉, 적/보스/시설/벽·장애물, slam/charge/volley/line | battle/geometry.js:1–28 직사각 분대(hx/hz) vs 타원, CONTACT_GRACE=.12, SQUAD_DEPTH=.55, core BOSS_HIT=1.8 몸통, props x0/x1; facilities.js:7 부품 배치 및 :26–28 흡수/돌파 기반 피해. L2 단일 원은 화면·경계 불일치, 시설은 단순 신규 표적화 시 게임 변화 | E03-C 확정: 복수 원 `rowCircles`, 개체 단위 중복 제거, `reach`/`near`, `inLine` 정확 판정, 상한, BP 공유([아키텍처 §6.12](CD-E03-ARCHITECTURE.md)). | E04 구현 → E05 보스·장애물 → E07 overlay |
| G02 | 처리 방향 확정 | foe contact, brute/rock, boss slam/stomp/spit, road hazard, mine, toxic, kill explosion, wall | opponents.js 접촉 및 패턴, hazards.js 접촉/폭발, core lose; 잔여 HP/최대HP·N 비례·겹침 비율·최소 1·특수 원인 등. L2 unit/attack/flat만으로 수신자 자원 비례 전부 표현 불가; BS N은 L2 소유 아님 | 공통 능력 피해 및 BS/BE 도메인 산정. 구 최대HP/N/겹침 공식의 완전 복제 대신 콘텐츠 역할에 맞는 산식. | E04/E05/E06 |
| G03 | 처리 방향 확정 | shield, ice, door, relic ap, acid, rifle.legend, sniper.legend, big target bonus | opponents.js:312–333 markT(시설 제외)·rifle stk 총알만·얼음 .7; kits.js:371–437 특수 저격 big/mark/acid; OBSTACLES/ENH. S6 철회; 단일 defense 전환은 모든 무기에 영향, 기존 증폭의 의미와 다름 | 5×4 상성/BS 경감; S8 채택. 약점 표시와 집중사격의 새 효과는 미확정, 크리티컬 채택도 미확정. | E06/CD-BAL |
| G04 | 처리 방향 확정 | drum/cart/bomb/mine/rock/fire/rocket/kill burst/powder/charge, split/toxic/ice/firez | hazards.js:214–260 drum 폭발, phys일 때 props/지뢰/보스/아군 near 3%·touch 별도, legacy crate/cage 소실; opponents.js:270–333 사망 분열/풀/폭발/불/slow, cartDone 1회. 단일 team filter로 양 진영 및 환경 중립 처리, 동기 chain→v3 deferred 순서/종료 조건 미정 | 드럼통 사격 파괴 적 원형 피해, 직접 충돌 분대 손실, 고유 위력, 근접 오폭 제외. 사건 payload/귀속은 #303 v3; 연쇄 후순위. | E04 사건 계약/E05/E06 |
| G05 | 처리 방향 확정 | acid/frost/fire/ice/firez, acidSniper, frostSniper/frostFlame, cryo, source anchor flame | kits.js:391–437 acid 잔여량 소모, opponents.js hitFoe/elites81의 thaw·freeze 해제/사망 전이; 기존 상태 저장·그룹 refresh/가장 강한 것 선택과 다른 stack/소모·동적 D·면역. source-bound 불은 이동/사망 수명 확인 필요 | 원소 상호작용 제거, 독립 상태 효과. 화상·빙결 상호배제는 미확정. | E05/E06 |
| G06 | 처리 방향 확정 | 치유 적 healer (F05-09 직접 행), trap heal | opponents.js:703–719: 살아 있고 awake인 healer가 다른 alive foe(o!==f, hp<max)에게 abs(dx)<3 AND abs(dz)<3에서 o.max*.15*DT, cap max. 다른 정예도 포함, boss는 s.foes 밖, 대상 awake 조건 없음, 복수 healer 합산 가능. 현재 friendly 포함 자기, hittable 제한, hp basis unit/attack/flat, circle과 사각 차이. 범위 회복 자체는 기존 L2 가능 | 기존 L2 friendly circle/source-area 회복. 회복량·대상 정책 E06. | E05/E06 |
| G07 | 처리 방향 확정 | mole, shutter, shock.legend boss 제외, 특수 target eligibility | opponents.js:312–314 잠복 중 폭발만 허용(s.blastNow); shutter 열림 통과; stun boss 제외 등. setHittable(false)는 폭발까지 차단 | S8 setDefense: 잠복 building, 출현 본래 유형. 동일 ID/HP/slot, 적중 시 상성, DoT snapshot 유지. **E03-C 계약 확정(아키텍처 §6.14.4).** | E04 구현/E05 적용 |
| G08 | 콘텐츠 재구성 | rifle/gunevo1/2, rapid/evo2, manual, ENH rifle.legend | projectiles.js:76–80 q.volley 4회마다 피해 배율, Lv10 overflow; heat engagement 및 split, roster BUILD/ENH, core manualPick. rider hit/kill로 발동 전 매 n번째 강화 불가 | 공통 profile/rider/연발 기반 진화·성장 효과. 기존 카운터 exact 동등성 대신 효과 구성 E06. | E06 |
| G09 | 처리 방향 확정 | marksman/rifle/shotgun, pierce/burst/rocket/flame, special sniper, combos | projectiles.js:42–57 distinct target HP sort, width R+aim/slope, boss fallback; :60–132 muzzle가 폭 내 분산, marksman N400/4000 rounds, 고정 bl.dx. 한 발동 1 target/원점 L2 vs 다중 조준, 잔여 피해 관통 vs 고정 retain, 거리 falloff, 폭발/도탄 및 pull 방향. kits.js:371–437 표적 가중/직선 추가/소모 | 본대 무유도·제한 조준 후 고속 직진; 일반 관통 유지, 초과 피해 관통 폐지. 나머지 발사 효과 공통 profile. | E04/E05/E06 |
| G10 | 기존 구현 범위 | BS loss/gate, medic, cat/mungchi/bori/sprite/newt, guard/ward, armor, FIN.start, lab.trap | core.js:3602–3740 lose의 원인별 floor·lossFrac·raid wall→armor→final/start→medic→block→실손실→수혈/부활→회복 pool→특수병 손실. gate와 saw는 soft=false로 특수병 직접 사망 제외. kits.js:165–166 cat gate 손실 감경. 1회 보호/누적·기대값·분기까지 v3 §7.1/7.2 정책과 대조 필요 | BS 경감·회피·회복, 게이트 분리, 단발 대량 손실 특수병 정책. 구체 수치/기여점 E05/CD-BAL. | E04/E05 |
| G11 | 기존 구현 범위 | support crit/far/wide, cureKill, rare cooldown, magazine/lamp, facility mortar, bonus healing | projectiles.js:94–132 crit 탄별 RNG, far/wide 일제별 RNG(avg 분기); kits.js sniper target 및 cooldown; facilities.js:28/31/32/34–58 파손 즉시 supply clear, lamp 직사각과 활성 gate, minRange, 표식 우선, burst. L2 status가 제거 후 존속 가능한 것과 다른 수명; 동일 RNG/지원 발동 단위 필요 | Runtime/L2 v3 및 S2/S3/S7 발동·수명·귀속 계약. 시설/지원 효과 데이터 매핑 E05/E06. | E05/E06 |
| G12 | 후속 인수 작업 | 추가 37 묶음 및 현행 분기 근거, mode/grade/legacy branch 및 성장 공급 | ownership/requirements/COMBAT-MAPPING 및 #302 중심 정적 근거. B01 15개 #275 원문 대조 완료; 현행 분기별 심벌 검증 일부 미수행; 등록/실행/해금이 다른 legacy 경로, 추가 37의 개별 신규 계약 검증 일부 미수행 | 추가 37 묶음 중 직접 중복 7·외부 소유 30. 기존 모드·성장·정산 owner 유지, 공통 BR/L2 입출력과 공급 계약 연결. | E05~07/E08·AR-EQ |
| G13 | 후속 인수 작업 | 동적 gate·reward·hazard·prop·card·stage/raid 배치, 성장·각성·해금 연결 | 명시 등록 테이블 237 행 추출·키 대조는 완료. 합성 생성형 kind·실제 활성 분기/해금 참조의 전수 script 대조는 미완; 등록 효과 수 ≠ 실행 조합 수 | 정적 237 정의/효과·별칭; CHUNK 18, UNLOCK 20, LEARN 34, MATES 9. 활성 ID/효과·해금·생성 참조/도달성을 E06~08에서 검증. | E06/E07/E08 |

## 2. 방어 성장 및 게이트 분리 — 실제 동작 보존 목록
| 원본 | 적용 자격·순서 | 목표 owner/규칙 | 확인 |
|---|---|---|---|
| lab trap, roster LAB / core lose | saw/fire/rock/mine만 ×0.8, fractional carry | BS LP 원인별 감경 | 대상 원인 4개 vs 기타 |
| cat passive paper / kits.js:165–166 | gate 손실만 경감 | BF/BS 별도 gate modifier | 음수 add와 div |
| sprite rope/pull, kitLoss | road 원인별 경감/일시 무효 및 최근 손실 회복 | BS LP/GP | ROAD_CAUSE·gate 분리 |
| bori guard/share/heal, core lose | active triage soft(게이트/톱날 제외), 회복 pool 원인/의무병 | BS LP/GP | 최근/전체 손실·cap |
| raid wall, core lose 3617~ | gate 제외, 잔여 wall 흡수 뒤 armor | BS/BD LP | 벽 소진·실손실 |
| raid armor + sandbag, core 3319/3625, defense raidOpts | gate 제외 k/(1+RAID.armor×RD.armor), sandbag +1 | BS LP 경감; M03 auto 방어와 분리 | gun/armor 레벨, sandbag |
| FIN.def + BUILD.startDef, core 3634~ | 무한 bld 비게이트 k/(1+FIN.def*fd+BUILD.startDef*sd) | BS LP 경감; M02 공급 | 별도 적 defense 없음 |
| medic build med, core 3640~ | MED_CAUSE(foe/brute/bomb/summon/spit/boss)만 | BS LP/GP | 대상별 경감·pool |
| PETS.sprite block, core 3657~ | gate 제외, 병사마다 RNG; k>40/avg 기대값·carry | BS LP 회피 | 40/41, 동일 seed |
| frost.legend, flame.legend, relic ward, medic 방역 | 둔화/불/위험 원인과 접촉·구간 횟수 조건 | BS LP/GP/BF hazard | 접촉·원인별 ward 카운터 |
| ENH.medic.legend, SP_EVO2.medic, SUPPLY.revive | 응급 수혈/전멸 직전 각 1회 정책 | BS LP/GP, mode state | 순서·구간 리셋 |
| guard, newt song, core 3733~ | soft 원인 한정, slam 또는 max(3,ceil(.15×before)); guard 먼저(횟수/호위 비용), newt 보호 후 spDrop | BS SV; v3 hitId/root; gate/saw 제외 명시 필요 | 소량·대량·heavy, gate/saw, 보호 |
| facilities.js:26–30 barricade/closest breach | 흡수와 별개 collateral, 시설 회복 적격 장부 | BD/BS PORT/LP | 이중 차감 금지 |
| facilities.js bell/infirmary | 실제 적격 손실 중 pool 중복 제외, cap·임계/주기 | BD/BS GP | gate/stomp 제외·파손 |
| gate shooting | mungchi pump, relic megaphone/scope, cure Lv3 gate coefficient, support rally +× | BF/BA/BS GT/GP | 빨강/파랑·덧셈/곱셈; 전투 경감과 분리 |
| old comment shield/armor, COMBO_FIELD | 주석과 실제 등록/활성 구분; COMBO_FIELD=false | G02/BS; 비활성 임의 활성 금지 | 실제 실행 경로 추가 확인 G12 |
| DEF.gear/cons/KITS auto | 자동·위임 방어 R/전력·보상은 전투 외 | M03 유지, 직접전 입력만 BA/BS/BE | 모드별 회귀 |

## 3. 형상 후보 및 판정
**E03-C 확정:** 아래 후보는 [아키텍처 §6.12](CD-E03-ARCHITECTURE.md) 2)의 종류별 표로 확정됐다(분대 3원, 일반 적 단일 원, 대형 적 단일 기본·외형 비율 1.25 초과만 복수, 보스 4원, 장애물 ≤4원, 시설 기본 비피격). 아래는 근거 기록이다.
- 분대: 현재 x/z와 radiusWithCap 기반 가로 폭 및 깊이, CONTACT_GRACE. 복수 원 후보, K 고정·상한 미확정.
- grunt/runner/spit: FOE_BASE.r .42/.36/.5 단일 원 기본 후보; brute .95 및 cart 등 대형/부품 복수원 후보. 기존 접촉 타원과 실제 피격 형상 차이 fixture.
- 보스 6 지역: 기존 공통 몸통 폭 BOSS_HIT=1.8, 패턴 예고는 별도 기하. 복수원 후보, 외형별 차이 자료 미확인(G12). 실제 art는 보지 않음.
- 시설 8종: barricade/lamp 좌우 부품 anchor(±3.3, ±4.75)와 나머지 단일 anchor. 기존 내구는 흡수/돌파 경로, 모든 시설을 자유 피격 대상으로 만드는 것은 승인하지 않음. 별도 기존 geometry 없는 것은 증거 부족.
- wall/door/shutter/box/cage/drum: 폭 x0/x1+z; 긴 폭은 복수원 후보, 기존 통과/파괴 조건. fire/wind/lanes/게이트/line telegraph는 영역/지형 기하로 따로 취급.

## 4. E03-C 판단 및 단계별 인수
- E03-C: G01 형상 상세, S8 채택 계약, #303 v3 S1/S2/S3/S7와 정합성 확정. 확정 방향을 설계 정본에 반영.
- E04: BS N·loss·gate 경계, BR event/barrier/rollback, BC 및 S1/S2/S3/S7/S8; 공통 엔진 수직 슬라이스.
- E05: 전투 도메인 통합, 시설·환경·특수병·보스·지원 및 각 모드 입출력 계약. 신규 규칙 기반 fixture.
- E06: 활성 콘텐츠 ID·효과·성장·해금 참조를 새 catalog로 연결. G12/G13 인수, 미확정 콘텐츠 효과 결정.
- E07: 단일 제품 경로, 저장·표현·모드/시설/경제 및 해금·학습 UI 연결.
- E08: 85/37 및 활성 콘텐츠 추적, 신규 계약·결정론·저장·모바일·실제 플레이 검증. 전체 247 AR-EQ 별도.

## 5. E03-C 최종 처리 (2026-12-12, main 5f5cca8)
GAP ID는 추적용으로 유지한다. 처리 근거는 [아키텍처 v4](CD-E03-ARCHITECTURE.md)와 [CD-E03-C-HANDOFF](CD-E03-C-HANDOFF.md) §3·§4.

| ID | 최종 상태 | 계약 위치 | 남은 일(단계) |
|---|---|---|---|
| G01 | 해소: S1 복수 원 확정 | 아키텍처 §6.12 | 구현·형상 fixture(E04), 보스·장애물 형상 데이터(E05/E06), overlay(E07), 모바일 회피(E08) |
| G02 | 방향 확정: 공통 능력 피해 + BS/BE 도메인 산정(접촉 = 도메인 감지 → L2 instant port) | §6.10, §7.1 | 콘텐츠별 접촉 피해 산식 provisional(E05/E06) |
| G03 | 방향 확정: 5×4·BS 경감, S8 채택. 약점 표시·집중사격·크리티컬은 콘텐츠 결정 | §6.14.4, HANDOFF §4 | 사용자 결정(E06 전), 수치 CD-BAL |
| G04 | 방향 확정: 드럼 = 사격 파괴 시 적 원형 피해(고유 위력), 직접 충돌 = 접촉 손실, 오폭 없음, 연쇄는 FOLLOW_MAX로 유한 | §6.13 | 사건 fixture(E04), 사망 행동 데이터(E05/E06), 연쇄 허용 범위(P2-06) |
| G05 | 방향 확정: 독립 상태 효과, 원소 상호작용 없음 | §6.11 | 상호배제 여부(P2-05, E06) |
| G06 | 방향 확정: L2 friendly circle 회복, 자기·보스 포함은 승인 차이 | §6.5, DL06 | 회복량·주기·범위(E06), 장애물 회복 측정(P2-07, E05) |
| G07 | 해소: S8 `building` 전환, 피격 자격 규칙 없음 | §6.14.4, §7.4, DL13 | 학습 안내(E07) |
| G08 | 콘텐츠 재구성: 카운터 발동은 rider로 만들지 않고 공통 profile·연발로 | §6.4, §6.14.2 | E06 |
| G09 | 방향 확정: 본대 무유도·제한 조준 후 직진, 일반 관통(대상 수·잔여 비율), 초과 피해 관통 폐지. (v4.1) 병력별 탄수 단계·S9 평행 폭(구 폭 내 분산 대체) | §6.9, §6.12-7, §6.15 | 단계 fixture(E04), 탄수 표 = 구 `volleySize` 10단계 확정(v4.2), 무기별 조정 CD-BAL |
| G10 | BS/Runtime 계약으로 흡수: 손실 파이프라인·게이트 분리·특수병 임계치 | §5, §7.1, §7.2 | 기여점 순서 fixture(E04/E05) |
| G11 | BS/Runtime/L2 계약으로 흡수: 발동 수명·귀속·RNG는 S2·S3·S7과 §6.7 | §6.7, §6.14 | 시설·지원 데이터(E05/E06) |
| G12 | 이관: 추가 37 묶음·분기 근거 | — | E05~E07, E08·AR-EQ |
| G13 | 이관: 활성 콘텐츠·해금·생성 참조 도달성 | — | E06~E08 |
