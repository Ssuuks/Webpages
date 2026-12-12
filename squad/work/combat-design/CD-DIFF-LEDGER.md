# CD-E03-B 변경 차이 대장 — E03-C 판단용
기준: #303 merge e32856e1668acdcd2a2b8d8084ba4e956060600c, v3 §15/17.2; #302 handoff e1808e37aee521498abcf3c546594cb3d9ccf6bb. 사용자 확정 방향과 미확정 콘텐츠 효과를 분리한다. 세부 AS-IS 동등성 대신 게임 구조·콘텐츠 역할·성장 동기를 검증한다. E05~08 신규 계약 fixture와 연결한다. 수치는 provisional.

| ID | 기존 동작 / 근거 | 신규 방향 | 승인 상태 / 영향 | 재현 fixture / 관련 GAP |
|---|---|---|---|---|
| DL01 | projectiles.js fire: 분대 D/(HZ*b), N 기반 탄 수·분산·공속 | 탄별 공격 단위 + L2 profile, 집계 출력을 명시적으로 환산 | 구조 승인, 수치와 실제 탄 배치 보존 여부 미결; 본대/지원/속사 | 동일 N/HZ에서 단일/다중 탄, far/wide/crit, 명중·DPS 비교 G08/G09/G11 |
| DL02 | boss bonus 및 각 주체 budget, 시설 별도 기여 상한 | 보스 추가 피해 budget 폐지; 공격 자체의 조건·귀속·성장 효과는 유지 | 방향 승인, 개별 성장 가치 치환 미결; 보스/시설/특수병 | 한 보스에 기본탄·특수병·시설·환경 폭발, 기여 합계 G03/G04/G11 |
| DL03 | 방패/얼음/장갑문/AP/acid 특수 배율 및 sniper mark/rifle stack | 5×4 상성·기존 공통 규칙으로 가능한 것만 매핑; S6 철회 유지, S8 채택 | 상성/경감 통합 확정; 약점 표시와 집중사격의 새 효과 미확정 | 방패/문/얼음 대상 총·관통·로켓·폭발, mark 시설 예외 G03/G05 |
| DL04 | lose()의 원인별 감소·방호·막기·게이트 보호·회복 | BS 손실 경감/회피/회복, 본대 portAffinity none; 게이트 별도 | 방향 승인; 순서/기존 게이트 및 saw 특수병 사망 제외는 유지 후보; 계수 미결 | 동일 N·손실량으로 일반/게이트/톱날/보스/방어전 비교 G10 |
| DL05 | marksman: gunAims의 제한 폭/기울기/다중 표적, 발사 후 직진 | 발사 순간 제한 조준·고속 직진·무유도; 특수 중화기는 제한 유도 가능 | 정책 승인, 조준 원점·동시 표적·속도 수치 미결 | 표적 이동 후 비추적, 400/4000 병력 다발, boss fallback G09 |
| DL06 | healer: 살아 있는 다른 foe에 최대HP×.15×DT 회복, 사각 범위, 자기·보스 제외 | 기존 L2 동일 진영 범위 회복. 적대 회복 금지 | 방향 확정; 회복량·대상 정책 E06 | 자기/동료/보스/장애물/죽은 대상, 다른 maxHP·중복 healer G06 |
| DL07 | 분대 폭/깊이, 타원·사각·원 혼용, boss 몸통·공격 예고 분리 | 일반 적 단일 원 기본, 분대/대형/긴 구조물 복수 원 후보, 개체당 HP/ID 1 | 단일 원 강제 미승인; 형상 및 K/성능 계약 E03-C | 경계·모서리·예고·복수 하위 원 중복 vs pellet G01 |
| DL08 | soft 손실만 특수병 이탈, 임계치 또는 slam; guard/newt 보호 | v3 hitId/root/inherit/own·DoT 분리, 단발 임계치 정책 유지 | 방향 승인; 구 gate/saw 제외·보호 순서 및 provisional 값 유지 여부 명시 필요 | 일반 1 hit vs 산탄·DoT·slam·gate·saw, guard/newt G10 |
| DL09 | 사망/접촉 때 동기 폭발·분열·보급·장판; 재귀 체인 및 phys 모드 차이 | v3 사건 payload→일시 source; 드럼통 사격 파괴 적 원형 피해, 직접 접촉 분대 손실, 고유 위력, 오폭 제외 | 드럼통 단순화 확정, 연쇄 후순위; 다른 사건의 대상 정책 E06 | drum 사격/접촉/고유 위력/오폭 없음, toxic pool, split, crate G04 |
| DL10 | damage/kill/slot 변화와 source death·시설 파손 시 시점별 지속 효과 | v3 barrier, deferred, slot 교체·event snapshot; 기존 파손 시 효과 종료 보존 | 구조 승인, 기존 효과 종료 시점 재현 필요 | magazine break, source 제거 뒤 DoT/area, segment epoch G05/G11 |
| DL11 | rifle 4번째 일제 강화, 집중사격 target stack, 무기 진화·각성 | 공통 profile/rider 조합; 초과 피해 관통 폐지 | 초과 피해 관통 폐지 확정; 진화·집중사격 대체 효과 미확정 | 공통 volley/burst/pierce, Lv5/10, 교체/복구 G08/G03 |
| DL12 | COMBO_FIELD=false, RELIC_CUT, 구 모드와 개편 모드별 공급/활성 조건 | 등록과 활성 분리, 모드별 공급·진행·해금 유지, 단일 BR/L2 | 모드 공통 엔진 확정; 개별 비활성 콘텐츠 처리 E06 | 각 mode card/relic/combo 공급 및 학습 G12/G13 |

| DL13 | mole 잠복 중 폭발만 피격 (opponents.js:314) | S8 방어 유형 변경: 잠복 building, 출현 본래 유형 | 방향 확정; 기존 폭발 전용과 동치 아님 | 동일 ID/HP, 전후 상성, 학습 안내 G07 |
| DL14 | 화염·빙결·부식 등 원소 반응 | 독립 상태 효과 | 원소 상호작용 제거 확정, 상호배제 미확정 | 상태별 효과·기간, 학습 안내 G05 |

**대장 사용 기준:** 승인 방향이 있어도 신규 계약의 기능·성장 연결을 확인하고 미확정 효과는 E06/CD-BAL에서 결정한다. DL02~05 등은 숫자/성장 가치 최적화가 아니다. 개별 콘텐츠 매핑은 CD-E03-CONTENT-INVENTORY.md, 직접 기능/추가 묶음은 CD-E03-FEATURE-MAPPING.md.
