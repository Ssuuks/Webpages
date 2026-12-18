# CD-E06-AB — 아군 콘텐츠 등록·인수

> **2026-12-17 후속 사용자 승인:** 11인 메인 영웅 기본 공격의 최신 목표 스펙은 [CD-HR2](CD-HR2-HERO-REWORK.md)로 대체한다. 아래 등록 결과 및 수치는 기존 코드의 구현 이력이며 신규 스펙 적용 완료 증거가 아니다. 패시브·필살기·지원 계약 원칙적으로 유지. 인력(pull) 공통 규칙, 데이터·제품 설명·VFX 통합 및 검증 별도 필요.

> **2026-12-14 사용자 재결정(#375, 검증 중):** 본대는 SMG·Shotgun·Rifle 3종이며 모두 전방 직진, 무유도·자동조준 없음. #303 D-E03-1 중 본대 저격총 제한 조준 정책을 대체한다. 전용 저격총/중화기·5×4 상성·공통 L2 규칙은 유지한다. 저장/공급 키 `rifle` / `shotgun` / `marksman` → 전투 ID `bweapon:smg` / `bweapon:shotgun` / `bweapon:rifle`; 이전 구현/증거의 문자열은 역사적 ID로 해석한다. 정본: [CD-BODY-WEAPON-RESTORE](CD-BODY-WEAPON-RESTORE.md).

기준 main 4885514e29a1d60292a60fe4405f63cba227f7da (#326 머지). 범위: A14+B18=32. catalog/battle-allies.js의 l2/battle/bindings를 T가 공통 정의와 조립한다. 서사/로스터/제품 연결/엔진/PLAN/타 담당 파일 변경 없음. 기존 해금은 G/M/E07 소유이며 아래 표는 이행 비교용 레거시 값, 신규 서사 앵커를 덮어쓰지 않는다. cast 9인 최신 승인 원본을 확인했으며 특히 짤랑 C1 전투 소유 금지를 준수한다. 모든 수치는 provisional, CD-BAL에서 조정한다.

## 1. 인벤토리 32행
표의 B=기존 battle namespace, A=l2ability:ally-, E=l2effect:ally-, M=bmod:ally-. 실제 binding은 코드의 전체 ID 배열. 등록은 제품 출현 승인 아님. 외부 해금/활성 정책은 기존 공급 및 최신 서사 원본을 E07에서 연결한다.

| 기존 ID | 분류 / 실제 ID | 기존 활성/해금 | provisional 효과 및 변경 / owner |
|---|---|---|---|
| weapon:rifle | #375 bweapon:smg / A gun-rifle | 기본 0별 | 30m, 10Hz, coef 1, pad .42, 균등 전방 |
| weapon:shotgun | 등록 bweapon:shotgun / A gun-shotgun | 50별 | 24m, 4Hz, coef 2, pad 1.52, 넓은 전방; 거리 감쇠 폐지, 상성으로 근접 광역 역할 |
| weapon:marksman | #375 bweapon:rifle / A gun-marksman | 90별 | 40m, 3Hz, coef 2.5, pad .12, 전방 직진; 자동 조준·헤드샷 없음 |
| ammo:pierce | 등록 M ammo-pierce | 20별, 캠페인/무한 | profile pierce: 2대상, 잔존 .6, coef .96 |
| ammo:burst | 등록 M ammo-burst / E burst / A burst-splash | 40별 | hit 후 1m, coef .35 범위, 최대 8; L2 followUp은 원래 명중 대상을 제외 |
| ammo:rapid | 등록 M ammo-rapid | 70별 | body attack.speed ×1.25, 구 사거리 페널티 없음 |
| ammo:frost | 등록 M ammo-frost / E frost | 100별 | 이속 ×.75/0.8초, group ally-frost |
| ammo:shock | 등록 M ammo-shock | 130별, build2 무한 전용 | hit rider → A shock-arc: 명중 지점에서 2m 내 가장 가까운 다른 적 1명, 원 공격 전력×.4(rifle 상성). 관통 및 다른 탄종과 독립 결합 |
| ammo:acid | 등록 M ammo-acid / E acid | 160별, build2 무한 전용 | 3초 매1초 attack×.1, ally-acid strongest/refresh; 누적 대신 독립 지속피해 |
| ammo:cure | 등록 M ammo-cure / E cure | 190별, build2 무한 전용 | body kill 10% 확률 공동 명부 1명 회복, 적의 병력화/증원 아님. 사용자 승인 |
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
- bsquad:main 초기값 10, cap9999, escortMin3, 공통 death minLoss3/frac .2/chance .25, 전투 손실 전량 공동 명부(게이트 제외). 톱날 특수병 사망 제외 보존 사용자 승인: bmod:ally-saw-special-guard (death.guard 1, causes ['saw']) 등록. C #328 field-saw 원인 확인. E07/D1은 해당 모든 모드의 초기 loadout에 이 modifier를 필수 공급; T 조립 및 공급 검증 필요. escortMin에 의한 이탈은 별도 유지. 회복은 공동 명부 소진, grantTroops는 별도 gain, 부활은 기존 loss.revive; 기본 아군에 전멸 부활 신규 부여 없음(D2 기존 의무병 진화).
- 무기 template: l2ability:ally-gun-{rifle,shotgun,marksman}; role gun. profile key pierce -> template suffix -pierce. 8개 제한 중 1개 사용, 나머지 7개. 단일 profile 제약은 유지하되 전격을 독립 hit rider(A shock-arc)로 분리하여 기본 관통+전격 포함 7탄종 동시 사용 가능. 원 명중 대상 제외, 후속 공격에 rider 상속/재귀 cast 없음. 전격 위력은 원본 공격의 최종 명중 피해가 아니라 activation attack snapshot×.4(rifle 상성)이며 잠정 수치. D2는 별도 기여 정의 후 T가 동일 bweapon에 합성. 기본 탄수/조준/role 유지. rider ammo-shock/burst/frost/acid/cure와 attack.speed ammo-rapid 독립 조합. D2 진화/강화 역시 전격을 profile로 되돌리지 않고 rider 또는 기존 typed 효과 사용; 관통 profile 변형/무기 진화 우선순위는 통합 시 검증.
- 특수병 A special-{medic,sniper,rocket,flame}; role heal/snipe/rocket/flame. lv2/3 능력 suffix -lv2/-lv3(의무병 제외); Lv4~10 마지막 능력 유지, 전력 1→2.8 (+.2/level), 중복 획득 fallback4. 캠페인 Lv3 및 무한 획득 정책 G/E07, 엔진 최대10. 기존 무한 상한 없음과의 차이는 사용자 결정으로 Lv10 잠정 유지, 무한모드 개발 후 단일 병과 집중/다병과 조합 평가 뒤 결정(#332). 의무병은 병력 기반 전력×레벨 계수의 초당 절대 회복 유지 승인, 비율 회복 신규 엔진 금지, 계수/진화 CD-BAL/D2.
- 영웅/지원 정의는 roster/cast와 분리; 수동 영웅만, 자동 지원 3개, 나머지 지원 passive. typed action과 bmod, l2 effect만 사용. 비L2 키트의 required ability 참조는 dormant, actions가 실제 효과. 같은 crit effect 중복은 엔진 동일 rider dedup. 영웅/지원 영구 레벨별 강화 및 짝 특화는 별도 성장/시너지 owner(G/M/D2); 기본 maxLv1 정의는 임의 추가 단계 없이 인수. 수동 준비 완료 후 no-target/no-field만 생략하고 소비, 기술 거절은 현행 그대로.
- 신규 능력/모드 해금·활성화 없음. 짤랑 지원은 settlement-only: T 237행 집계에서 외부 owner로 처리(31 binding + 1 외부).
- E07/E08: 기존 지원 최대/동일 캐릭터 동시 편성 제한/해금, 서사 배치, 스킬 설명·cooldown 표시, 필요한 StageSpec ahead, 합성 출격 테스트. T: 모든 도달 거리, C와 환경 원인 문자열(road filter), profile 조합, source stack 검증. C #328의 실제 loss cause를 대조하여 road saw/prop/drum/rock/mine/fire/toxin/spit으로 정렬. prop은 벽/문/셔터 공유. T는 최종 C 변경과 재대조. D2: 기본 ID 재등록 금지, 성장 곡선 및 재설계 상호작용 검토.

## 3. 검증
- 신규 tests/ar-cd-e06-ab/unit.mjs: 생산 정의+공통+최소 적/스쿼드 fixture 명시 조립, 31 binding/1 외부, 3무기 10구간·경계·독립 탄당·radius, 4특수병 Lv1~10, profile/rider 결합과 checkpoint, manual/auto, 전력·게이트·증원·회복 명부의 대표 실행 assertion.
- 로컬 실행 환경에서 GitHub clone DNS 제한. 이 브랜치에 실행용 시험 등록; 정확한 head CI/독립 검증 미확인 상태는 HOLD. 테스트 파일 존재를 PASS로 세지 않는다. 제품 미연결, 기존 전체 플레이/모바일은 E07/E08. P0/P1 미결은 실제 실행 및 통합 후 판정.
- 2026-12-12 후속 사용자 결정: 치료탄 회복, 저격총 조준 변경, 톱날 보호, 영차 지원 공속 대체 승인. 영웅/지원은 별도 리워크 세션으로 분리(현재 데이터는 이관용). 사거리 증가 신규 modifier는 지금 만들지 않고 대체 효과 유지. highestHp 현재 잔여 HP 기준 유지, 가치표적/적 분류/AI 모드 후보는 미래. 특수병 Lv10 유지; 회복 병력 기반 전력 방식 유지, coefficient는 CD-BAL. 관련 미래 후보(고정형 보스, 가치표적/AI, 오라, 사거리, 무한 성장) 및 영웅 별도 설계는 [#332](https://github.com/Ssuuks/Webpages/issues/332). 총괄 PLAN §0 인계 대상, 현재 자동 착수 금지.
- 추가 검증 AB09: 7탄종 동시 장착, 실제 관통 명중 및 전격 피해, 원명중별 비재귀 cast. AB10: 동일 톱날 원인 손실에 특수병 보존, 병력 손실 자체 유지. 최신 CI 정확 SHA 및 결과는 PR 본문 참고.

## 독립 리뷰 P1 후속 — 지점형 특수병 실행
- #334가 머지된 main 기준으로 합류. 기존 C/SW의 common, foes, field 및 AB allies 등록 모두 보존.
- BA targeted queue가 실제 ability targeting.mode를 공통 pickTarget에 전달한다. point는 중심 사거리 판정 후 좌표 저장, target은 기존 몸체 판정 및 ID, self/forward는 별도 aim 없이 활성화한다. 영웅/시설의 기존 #334 경로와 같은 계약. L2/저장 구조/콘텐츠 수치 변경 없음.
- AB11~13: 화염병 Lv1~3 실제 발동·광역 두 적 피해·복원, 20m 중심 경계 및 21m 몸체 경계만 닿는 후보 제외, 저격수/로켓병 실동작 회귀. 정확 head CI 및 독립 재검토로 완료 판정.

## CD-HR 최종 영웅 등록 (E06 통합)

이 절이 이전 영웅·치료탄의 완료 결과를 대체한다. 이전 AB의 32행 분모 및 실행 증거는 이력으로 유지한다. `kit:* → bhero:*`, `support:* → bsupport:*`, `basic-* → 기존 L2 조합`. 9개 영웅 ID 보존 + 으뜸/딸깍. 모든 지원은 직접 공격이 없는 수치형 패시브 또는 외부 계약이다.

| 제품 키 | 메인 기본 공격 / 필살기 | 지원 | 판정/모드 |
|---|---|---|---|
| mungchi | 음파 / 넉백·기절 + 본대·특수병 공격력 | 게이트 증원 / 방어 본대 화력 | 등록, 접촉 피해 감소 |
| fox | 짧은 충격파·자체 치명타 / 넉백·기절·접촉 보호 | 메인 공격력 | 등록 |
| bori | 주사침 / 명부 회복과 보호 | 명부 지속 회복 | 등록, 의무병 ID 대상 공격값(회복 기반) 강화 |
| nabi | 저격 / 강적 우선 연속 저격 | 저격수 공격·공속 | 등록 |
| penguin | 착탄 소범위 포탄 / 군집 포격 | 메인 충전 | 등록 |
| cat | 다중 투사체 / 게이트+함정 또는 시설 집중 | 지원 증폭 | 등록, 방어전 시설형 |
| sprite | 독 투사체 / 지연 독성 구역(방어 감속) | 손실 감소 | 등록; 원소 엔진 없음 |
| newt | 근거리 충격파 / 특수병·방어시설 화력 | 메인 지속시간 | 등록, 특수병 사망 보호 |
| puppy | 동전 투사체 / 고정 증원 | 보급·스킬 증원량 | 등록; 정산 코인 유지 계약 M01/G02 |
| eutteum | 실험총 / 본대 공속·공격 특수병 충격탄 | 저격수 충격탄 | 등록, #336 기존 효과만 |
| click | 방송총 / 기준 병력 비례 증원 | 무한 잔류 | 메인 등록, 지원은 AR-I-G02 이관. 가짜 패시브 없음 |

- 현재 병력 대신 `loadout.referenceTroops`를 사용. 시작·구간 전환 기준 및 잔류 효과 취합은 G02.
- 탄종은 `ammo:cure → ammo:execute` 교체, 기존 성장 슬롯을 E07이 승계하고 서사 담당이 연구 문구 정합. 190별 및 활성 조건을 새로 두 번 등록하지 않는다.
- `kitLevels`는 Runtime에 들어오는 정수 유효 레벨 1–10. 실제 소유/성급/성장 환산과 해금은 M02/E07. 으뜸은 C2 엔딩, 딸깍은 C1+C2 실제 올3성. 키트 등록만으로 실제 편성·힌트에 노출되지 않는다. 짤랑 C1 NPC와 C2 전투 합류 구분.
- 임시 성장곡선: 표기 본체 Lv1×(1+0.09×(Lv-1)), 독립 부대 배율; 패시브/필살기는 데이터별 선형 증가. 잠정 수치/배치는 CD-BAL/E07. visualKey는 표현 요청, 에셋 공급 상태가 아님.
- 실행: `node --test squad/tests/ar-cd-e06-ab/unit.mjs` 36/36. 11명 저·고레벨 실피해와 시전/재개, 병과 표적 대조, 지원 무공격, 공격/방어 분기, 고정 기준 증원, 치료/증원, 충격·소멸 기존 회귀. 개별 궁극기의 모든 표적 조건 및 §10 대표 편성은 T에서 별도 검증.

검토 필요: L2 공격 주기와 실제 틱 갱신에서 시설·영웅 공속 버프가 경계값에 만들 수 있는 차이. 소비/정산·모바일·제품 연결은 검증하지 않음.
