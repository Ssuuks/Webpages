# CD-E03-B GAP 및 총괄 인수 — 정적 매핑 검토
기준 main e32856e1668acdcd2a2b8d8084ba4e956060600c (#303 v3), #302 e1808e37aee521498abcf3c546594cb3d9ccf6bb. 아래는 설계/증거 반환이며 신규 API 확정·제품 코드 변경이 아니다. 직접 ID는 기능 매핑 표, 콘텐츠 ID는 인벤토리 표에서 교차 참조한다. E04 착수 전 G01/G02/G07/G08/G09 등 핵심 계약 및 v3 S1/S2/S3/S7 결정 필요; 구현 시점과 계약 확정 시점을 구분한다.

## 1. 통합 GAP
| ID | 반환 코드 | 기능 및 콘텐츠 | 현행 근거 / 계약 결손 | 최소 보완 후보 (미승인) | 단계 |
|---|---|---|---|---|---|
| G01 | R-GEO | 분대 이동·접촉, 적/보스/시설/벽·장애물, slam/charge/volley/line | battle/geometry.js:1–28 직사각 분대(hx/hz) vs 타원, CONTACT_GRACE=.12, SQUAD_DEPTH=.55, core BOSS_HIT=1.8 몸통, props x0/x1; facilities.js:7 부품 배치 및 :26–28 흡수/돌파 기반 피해. L2 단일 원은 화면·경계 불일치, 시설은 단순 신규 표적화 시 게임 변화 | compound circles 후보 + K 및 전체 budget, 개체 단위 중복 제거, world shape/telegraph projection 공유, 기존 시설 피격 자격 별도, 모서리 검증 | E04 계약 차단, E05/E07 fixture |
| G02 | R-L2/R-OWN | foe contact, brute/rock, boss slam/stomp/spit, road hazard, mine, toxic, kill explosion, wall | opponents.js 접촉 및 패턴, hazards.js 접촉/폭발, core lose; 잔여 HP/최대HP·N 비례·겹침 비율·최소 1·특수 원인 등. L2 unit/attack/flat만으로 수신자 자원 비례 전부 표현 불가; BS N은 L2 소유 아님 | typed 사건 payload의 발동 순간 값 캡처, domain 산정 vs L2 효과 책임 경계, 공통 기준 확장 필요성만 반환. 현재 N/HP 읽기·floor 순서와 fractional carry 명시 | E04 접촉 및 E05 패턴 차단 |
| G03 | R-L2/R-DEC | shield, ice, door, relic ap, acid, rifle.legend, sniper.legend, big target bonus | opponents.js:312–333 markT(시설 제외)·rifle stk 총알만·얼음 .7; kits.js:371–437 특수 저격 big/mark/acid; OBSTACLES/ENH. S6 철회; 단일 defense 전환은 모든 무기에 영향, 기존 증폭의 의미와 다름 | 조건형 기존 damage coefficient·공격 유형/표적 정책으로 가능한 부분만, 나머지 가치 보존 변경 승인 필요. S8 실제 동적 defense 필요 증거 미발견: armor 변이는 spawn shield, mole은 eligibility, ice thaw는 elite trait 소멸이지 반드시 defense 변환 아님. S8 보류 권고 | E05/E06; 계약 E03-C |
| G04 | R-TEAM/R-ORD/R-OWN | drum/cart/bomb/mine/rock/fire/rocket/kill burst/powder/charge, split/toxic/ice/firez | hazards.js:214–260 drum 폭발, phys일 때 props/지뢰/보스/아군 near 3%·touch 별도, legacy crate/cage 소실; opponents.js:270–333 사망 분열/풀/폭발/불/slow, cartDone 1회. 단일 team filter로 양 진영 및 환경 중립 처리, 동기 chain→v3 deferred 순서/종료 조건 미정 | v3 §6.13 자기완결 payload(x/z, team, def, creditRole, 원 trigger, maxHP, D snapshot, mode, exclusion, 필요 child seed) 및 phase별 typed event. 양 진영 효과를 명시적 사건으로 나눌지 E03-C 판단, 이중 피해/보상 금지, 연쇄 한도·순서 차이 대장 DL09 | E04 사건 계약, E05 환경 차단 |
| G05 | R-L2/R-ORD | acid/frost/fire/ice/firez, acidSniper, frostSniper/frostFlame, cryo, source anchor flame | kits.js:391–437 acid 잔여량 소모, opponents.js hitFoe/elites81의 thaw·freeze 해제/사망 전이; 기존 상태 저장·그룹 refresh/가장 강한 것 선택과 다른 stack/소모·동적 D·면역. source-bound 불은 이동/사망 수명 확인 필요 | 실제 효과별 조건/rider·주기/고정 area 우선, 부족한 상태 제거/전이/소모만 typed 후보 또는 승인 변경; 원소 반응 엔진 금지 | E05/E06 |
| G06 | R-L2/R-GEO | 치유 적 healer (F05-09 직접 행), trap heal | opponents.js:703–719: 살아 있고 awake인 healer가 다른 alive foe(o!==f, hp<max)에게 abs(dx)<3 AND abs(dz)<3에서 o.max*.15*DT, cap max. 다른 정예도 포함, boss는 s.foes 밖, 대상 awake 조건 없음, 복수 healer 합산 가능. 현재 friendly 포함 자기, hittable 제한, hp basis unit/attack/flat, circle과 사각 차이. 범위 회복 자체는 기존 L2 가능 | 수신자 maxHp 기준 및 제한된 target eligibility 후보, self/boss/props 제외 및 dormant 대상 보존, 동일 진영만. overlap/중첩과 source anchor geometry 명시; 별도 회복 엔진/탄 불필요. exact 보존 불가 시 승인 차이 | E05/E06 |
| G07 | R-L2 | mole, shutter, shock.legend boss 제외, 특수 target eligibility | opponents.js:312–314 잠복 중 폭발만 허용(s.blastNow); shutter 열림 통과; stun boss 제외 등. setHittable(false)는 폭발까지 차단 | 공격 전달/효과 태그 기반 최소 자격 계약 검토; defense 변환/S6 사용 금지 | E04 공통 자격, E05 구현 |
| G08 | R-CNT/R-L2 | rifle/gunevo1/2, rapid/evo2, manual, ENH rifle.legend | projectiles.js:76–80 q.volley 4회마다 피해 배율, Lv10 overflow; heat engagement 및 split, roster BUILD/ENH, core manualPick. rider hit/kill로 발동 전 매 n번째 강화 불가 | 카운터 owner 및 성공 발동 기준, reset/restore/swap 시점, profile 선택/공통 카운터 최소 계약; manual은 G02 카드 카운터 | E04 슬롯 계약, E05/E06 |
| G09 | R-L2/R-GEO | marksman/rifle/shotgun, pierce/burst/rocket/flame, special sniper, combos | projectiles.js:42–57 distinct target HP sort, width R+aim/slope, boss fallback; :60–132 muzzle가 폭 내 분산, marksman N400/4000 rounds, 고정 bl.dx. 한 발동 1 target/원점 L2 vs 다중 조준, 잔여 피해 관통 vs 고정 retain, 거리 falloff, 폭발/도탄 및 pull 방향. kits.js:371–437 표적 가중/직선 추가/소모 | profile+발동 시점 고정 aim 우선, 다중 발별 origin/target·overflow·거리 계수/제한된 후속만 필요한 만큼 반환; 고속 저격은 유도 금지 | E04 본대 계약, E05/E06 |
| G10 | R-OWN/R-DEC/R-ORD | BS loss/gate, medic, cat/mungchi/bori/sprite/newt, guard/ward, armor, FIN.start, lab.trap | core.js:3602–3740 lose의 원인별 floor·lossFrac·raid wall→armor→final/start→medic→block→실손실→수혈/부활→회복 pool→특수병 손실. gate와 saw는 soft=false로 특수병 직접 사망 제외. kits.js:165–166 cat gate 손실 감경. 1회 보호/누적·기대값·분기까지 v3 §7.1/7.2 정책과 대조 필요 | 아래 보존표에 따라 BS typed 경감/회피/회복, gate 독립 modifier, 기존 특수병 사망 자격 및 guard/newt 우선순서 보존. 장갑/AP를 L2 재도입하지 않음 | E04 BS 계약, E05/E06 |
| G11 | R-L2/R-ORD | support crit/far/wide, cureKill, rare cooldown, magazine/lamp, facility mortar, bonus healing | projectiles.js:94–132 crit 탄별 RNG, far/wide 일제별 RNG(avg 분기); kits.js sniper target 및 cooldown; facilities.js:28/31/32/34–58 파손 즉시 supply clear, lamp 직사각과 활성 gate, minRange, 표식 우선, burst. L2 status가 제거 후 존속 가능한 것과 다른 수명; 동일 RNG/지원 발동 단위 필요 | 원 발동 단위·source-bound/expiry/cooldown·target rule 명시. S2/S3 조합만으로 부족한 것 반환; 회복 cap/charge는 BS/BA/G02 | E05/E06 |
| G12 | R-DEC | 추가 37 묶음 및 현행 분기 근거, mode/grade/legacy branch 및 성장 공급 | ownership/requirements/COMBAT-MAPPING 및 #302 중심 정적 근거. B01 15개 #275 원문 대조 완료; 현행 분기별 심벌 검증 일부 미수행; 등록/실행/해금이 다른 legacy 경로, 추가 37의 개별 신규 계약 검증 일부 미수행 | 원본 §3/§4 색인 및 #275/#295 필요 절만 대조, 외부 owner 인수/테스트 지정 구체화. 미확인 삭제·PASS 금지 | E03-B 보완, E06/E07/E08 차단 |
| G13 | R-DEC/R-PERF | 동적 gate·reward·hazard·prop·card·stage/raid 배치, 성장·각성·해금 연결 | 명시 등록 테이블 237 행 추출·키 대조는 완료. 합성 생성형 kind·실제 활성 분기/해금 참조의 전수 script 대조는 미완; 등록 효과 수 ≠ 실행 조합 수 | 생성 루트별 manifest와 실제 선택/등록/alias 분리, E06 등록/admission과 E08 도달성 추적. 동적 인벤토리·근거가 완성되기 전 최종 E03-B PASS 금지 | E03-B 보완, E06/E08 차단 |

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
- 분대: 현재 x/z와 radiusWithCap 기반 가로 폭 및 깊이, CONTACT_GRACE. 복수 원 후보, K 고정·상한 미확정.
- grunt/runner/spit: FOE_BASE.r .42/.36/.5 단일 원 기본 후보; brute .95 및 cart 등 대형/부품 복수원 후보. 기존 접촉 타원과 실제 피격 형상 차이 fixture.
- 보스 6 지역: 기존 공통 몸통 폭 BOSS_HIT=1.8, 패턴 예고는 별도 기하. 복수원 후보, 외형별 차이 자료 미확인(G12). 실제 art는 보지 않음.
- 시설 8종: barricade/lamp 좌우 부품 anchor(±3.3, ±4.75)와 나머지 단일 anchor. 기존 내구는 흡수/돌파 경로, 모든 시설을 자유 피격 대상으로 만드는 것은 승인하지 않음. 별도 기존 geometry 없는 것은 증거 부족.
- wall/door/shutter/box/cage/drum: 폭 x0/x1+z; 긴 폭은 복수원 후보, 기존 통과/파괴 조건. fire/wind/lanes/게이트/line telegraph는 영역/지형 기하로 따로 취급.

## 4. E03-C 판단 및 단계별 인수
- E03-C: G01 기하/S1, G02 자원 비례 효과, G07 자격, G08 카운터, G09 발사 계약과 G04 사건 provenance를 우선 확정. G03의 피해 증폭 가치(특히 sniper mark/rifle stack)·AP 치환은 사용자 승인 필요. S8은 현 증거로 보류, S6 철회 유지. G06은 heal basis/target 최소 보완, G10은 gate/saw·감경 순서, G11은 발동/RNG·시설 파손. G12/G13은 설계 GAP과 달리 B 작업 증거의 미완 항목이다.
- E04: BS N·loss·gate 경계, BR event/barrier/rollback, BC/S1/S2/S3/S7, 본대 발사·접촉의 fixture. portAffinity none, 별도 raw 금지. 기존 L2 시험 기대값 유지.
- E05: 모든 직접 전투 규칙과 시설·환경·특수병·보스·지원의 구 동작 fixture; G 반환 해소 승인 후 구현. 양 진영 폭발/회복/피격 자격 검증 필수.
- E06: 인벤토리 각 등록 ID/효과를 새 catalog에 적재, 실제 생성 루트·해금·별칭·레벨·mode 공급과 일대일 대조; 미승인 삭제 금지. G13 보완 필수.
- E07: core→runtime 단일 제품 경로/저장·표현 projection 및 기존 모드·시설·경제 경계 연결. G01 실제 화면 회피.
- E08: 85/37 및 콘텐츠별 추적, 동결 oracle 변경 없이 승인 차이만 별도 기준, 결정론/저장/모바일 성능 및 실제 플레이; 전체 247 AR-EQ 별도.
