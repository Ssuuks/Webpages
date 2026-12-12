# CD-E06-AB — 아군 콘텐츠 등록·인수

기준 main 4885514e29a1d60292a60fe4405f63cba227f7da (#326 머지). 범위: A14+B18=32. catalog/battle-allies.js의 l2/battle/bindings를 T가 공통 정의와 조립한다. 서사/로스터/제품 연결/엔진/PLAN/타 담당 파일 변경 없음. 기존 해금은 G/M/E07 소유이며 아래 표는 이행 비교용 레거시 값, 신규 서사 앵커를 덮어쓰지 않는다. cast 9인 최신 승인 원본을 확인했으며 특히 짤랑 C1 전투 소유 금지를 준수한다. 모든 수치는 provisional, CD-BAL에서 조정한다.

## 1. 인벤토리 32행
표의 B=기존 battle namespace, A=l2ability:ally-, E=l2effect:ally-, M=bmod:ally-. 실제 binding은 코드의 전체 ID 배열. 등록은 제품 출현 승인 아님. 외부 해금/활성 정책은 기존 공급 및 최신 서사 원본을 E07에서 연결한다.

| 기존 ID | 분류 / 실제 ID | 기존 활성/해금 | provisional 효과 및 변경 / owner |
|---|---|---|---|
| weapon:rifle | 등록 bweapon:rifle / A gun-rifle | 기본 0별 | 30m, 10Hz, coef 1, pad .42, 균등 전방 |
| weapon:shotgun | 등록 bweapon:shotgun / A gun-shotgun | 50별 | 24m, 4Hz, coef 2, pad 1.52, 넓은 전방; 거리 감쇠 폐지, 상성으로 근접 광역 역할 |
| weapon:marksman | 등록 bweapon:marksman / A gun-marksman | 90별 | 40m, 3Hz, coef 2.5, pad .12, 최고 HP 조준 후 직선; 구 ±1.5m/slope 제한은 현행 BA 선택 규칙에 없음; D2 성장/헤드샷 |
| ammo:pierce | 등록 M ammo-pierce | 20별, 캠페인/무한 | profile pierce: 2대상, 잔존 .6, coef .96 |
| ammo:burst | 등록 M ammo-burst / E burst / A burst-splash | 40별 | hit 후 1m, coef .35 범위, 최대 8; 동일 표적 재피해 가능 |
| ammo:rapid | 등록 M ammo-rapid | 70별 | body attack.speed ×1.25, 구 사거리 페널티 없음 |
| ammo:frost | 등록 M ammo-frost / E frost | 100별 | 이속 ×.75/0.8초, group ally-frost |
| ammo:shock | 등록 M ammo-shock | 130별, build2 무한 전용 | profile shock: 1회 2m 점프, .4 피해 |
| ammo:acid | 등록 M ammo-acid / E acid | 160별, build2 무한 전용 | 3초 매1초 attack×.1, ally-acid strongest/refresh; 누적 대신 독립 지속피해 |
| ammo:cure | 등록 M ammo-cure / E cure | 190별, build2 무한 전용 | body kill 10% 확률 공동 명부 1명 회복, 적의 병력화/증원 아님. 실질 차이 사용자 검토 |
| special:medic | 등록 bspecial:medic / A special-medic | L5 | friendly 2m, 1초마다 .7×전력 회복, 공동 명부 |
| special:sniper | 등록 bspecial:sniper / A special-sniper | L9 | 40m 강적 선택, coef 3, 1.2→1.05→.9초, 무유도 |
| special:rocket | 등록 bspecial:rocket / A special-rocket | L13 | 30m 밀집 표적, coef 2.5, 2.4→2.2→2초, 반경 2.2→2.6→3m |
| special:flame | 등록 bspecial:flame / A special-flame | 무한 전용 기존 unlock | 20m 밀집 지점, 반경 2→2.4m, 3초마다 5회 .5초 간격 coef .55 |
| kit:mungchi | 등록 bhero:mungchi | L2 레거시; 서사 소유 | 접촉 손실 .1 감소; 수동 16초, 전방 6m 밀기/정지 + body/special ×1.12 5초 |
| kit:bori | 등록 bhero:bori | L8 레거시 | .3명/s 명부 회복; 20초마다 수동 6 회복 + 손실 .5 감소 2.5초 |
| kit:nabi | 등록 bhero:nabi | 30별 레거시 | 특수병 ×1.15; 수동 15초 강적 8발 coef 8 / .35초 간격; 짝별 시너지 D2 |
| kit:fox | 등록 bhero:fox | L3 레거시 | 5% 추가 피해 rider; 수동 15초 4m 전방 공격/밀기/정지 및 접촉 손실 면제 3초 |
| kit:penguin | 등록 bhero:penguin | L14 레거시 | 본대 공속 ×1.1(구 사거리 증가 대체); 수동 16초 35m 밀집지 1초 지연 6펄스 coef 4 반경2.4 |
| kit:cat | 등록 bhero:cat | L23 레거시 | gate.reduce .2, 수동 16초 gatePull |
| kit:sprite | 등록 bhero:sprite | L33 레거시 | 환경 손실 .42 감소; 수동 18초 명부 4 회복 + 환경 면제 2초 |
| kit:newt | 등록 bhero:newt | L43 레거시 | 특수병 사망 방어 .5; 수동 18초 특수병 ×1.6 및 heavy 손실 .5 감소 4초 |
| kit:puppy | 등록 bhero:puppy | L53 레거시, 최신 C1 전투 소유 없음 | 상자 증원 ×1.2, 수동 18초 5명 증원(상자 생성 대체); G/E07 서사 앵커 |
| support:fox | 등록 bsupport:fox / M support-fox | SUP_IDS 기존 획득/지원 편성 | body 5% 추가 피해; crit rider |
| support:penguin | 등록 bsupport:penguin | 동일 | 자동 5초, 40m 강적 저격 coef 3; 확률 사거리 연장 대체 |
| support:cat | 등록 bsupport:cat | 동일 | 자동 5초, 24m 전방 3발 20도 coef 1.5; 별도 사격으로 본대 N 탄수 불변 |
| support:sprite | 등록 bsupport:sprite | 동일 | 병력 손실 회피 .04 |
| support:newt | 등록 bsupport:newt | 동일 | 특수병 공속 ×1.1; 영웅 게이지/지속시간 대체 |
| support:puppy | 외부 G/M01 정산 / binding 없음 | 동일, 최신 C1 전투 소유 없음 | 기존 코인 정산 보너스 유지, 전투 진입 금지/정산 주체 외부; 실제 효과 연결 E07 |
| support:mungchi | 등록 bsupport:mungchi | 동일 | 양수 게이트 +1명 고정 bonus; 구 확률 대신 안정적 지원 |
| support:bori | 등록 bsupport:bori | 동일 | 공동 명부 .2명/s 회복; 구 확률 대체 |
| support:nabi | 등록 bsupport:nabi | 동일 | 강적 자동 4초 40m coef 4 |

## 2. 공통 수치/계약 및 D2 인수
- 본대 1/4/9/16/25/36/49/64/81/100 → 3~12발, 탄당 독립 1@N1→2@100→4@1000→8@9999, 선형 보간. 세 무기 공통 곡선으로 특수병 전력이 무기 교체로 왜곡되지 않게 함. 무기 차이는 능력 coefficient/period/shape/affinity. R1.4는 기존 엔진, lane jitter .8. 탄속 45/40/120m/s.
- bsquad:main 초기값 10, cap9999, escortMin3, 공통 death minLoss3/frac .2/chance .25, 전투 손실 전량 공동 명부(게이트 제외). 톱날 특수병 사망 제외는 공통 임계에 포함되어 기존 보호 상실 가능; 현행 엔진으로 cause-filter death.guard 100% modifier 가능하나 모든 모드의 기본 공급은 E07/D1 소유. 해당 원인 이름 C/T 합의 후 부여 여부 사용자 판단. 회복은 공동 명부 소진, grantTroops는 별도 gain, 부활은 기존 loss.revive; 기본 아군에 전멸 부활 신규 부여 없음(D2 기존 의무병 진화).
- 무기 template: l2ability:ally-gun-{rifle,shotgun,marksman}; role gun. 각 profile key pierce/shock -> template suffix -pierce/-shock. 8개 제한 중 2개 사용, 나머지 6개. 단일 profile: 관통/전격 동시 적용 불가, 공통 선언 순서 우선. D2는 별도 기여 정의 후 T가 동일 bweapon에 합성. 기본 탄수/조준/role 유지. rider ammo-burst/frost/acid/cure와 attack.speed ammo-rapid 독립 조합. 관통×전격의 별도 조합은 D2가 선택/대체, 엔진 추가 금지.
- 특수병 A special-{medic,sniper,rocket,flame}; role heal/snipe/rocket/flame. lv2/3 능력 suffix -lv2/-lv3(의무병 제외); Lv4~10 마지막 능력 유지, 전력 1→2.8 (+.2/level), 중복 획득 fallback4. 캠페인 Lv3 및 무한 획득 정책 G/E07, 엔진 최대10. 기존 무한 상한 없음과의 차이는 D2/G에 인계. 의무병 비율은 회복량으로, 회복률·진화 효과 D2/BAL.
- 영웅/지원 정의는 roster/cast와 분리; 수동 영웅만, 자동 지원 3개, 나머지 지원 passive. typed action과 bmod, l2 effect만 사용. 비L2 키트의 required ability 참조는 dormant, actions가 실제 효과. 같은 crit effect 중복은 엔진 동일 rider dedup. 영웅/지원 영구 레벨별 강화 및 짝 특화는 별도 성장/시너지 owner(G/M/D2); 기본 maxLv1 정의는 임의 추가 단계 없이 인수. 수동 준비 완료 후 no-target/no-field만 생략하고 소비, 기술 거절은 현행 그대로.
- 신규 능력/모드 해금·활성화 없음. 짤랑 지원은 settlement-only: T 237행 집계에서 외부 owner로 처리(31 binding + 1 외부).
- E07/E08: 기존 지원 최대/동일 캐릭터 동시 편성 제한/해금, 서사 배치, 스킬 설명·cooldown 표시, 필요한 StageSpec ahead, 합성 출격 테스트. T: 모든 도달 거리, C와 환경 원인 문자열(road filter), profile 조합, source stack 검증. 본 문서 road 후보 saw/wall/rock/mine/fire/fog/pool/spit은 C 원인과 합치 필요. D2: 기본 ID 재등록 금지, 성장 곡선 및 재설계 상호작용 검토.

## 3. 검증
- 신규 tests/ar-cd-e06-ab/unit.mjs: 생산 정의+공통+최소 적/스쿼드 fixture 명시 조립, 31 binding/1 외부, 3무기 10구간·경계·독립 탄당·radius, 4특수병 Lv1~10, profile/rider 결합과 checkpoint, manual/auto, 전력·게이트·증원·회복 명부의 대표 실행 assertion.
- 로컬 실행 환경에서 GitHub clone DNS 제한. 이 브랜치에 실행용 시험 등록; 정확한 head CI/독립 검증 미확인 상태는 HOLD. 테스트 파일 존재를 PASS로 세지 않는다. 제품 미연결, 기존 전체 플레이/모바일은 E07/E08. P0/P1 미결은 실제 실행 및 통합 후 판정.
- 사용자가 직접 검토할 실질 차이: 치료탄의 구 적 병력화 대신 공동 회복, 저격총의 구 각도/폭 제한 부재, 톱날 특수병 보호 기본 공급, 지원 영차의 게이지 보조 대신 특수병 공속. 나머지 provisional 수치는 CD-BAL.
