# E06 D1 — 시설·성장 통합 체크포인트 (진행 중)

Main `34fa5a3`. D1 > AB > D2 > T 순서. 제품 경로 또는 버전을 바꾸지 않았으며 통합 PR의 머지는 사용자 담당이다.

- 시설 8종 등록: 목책 흡수→파손, 감시탑 표식·저격, 조명등 일반 적 감속, 종탑 위기 회복, 탄약고 본대 공속, 의무실 공동 명부 한도 회복, 기관총탑 표식 우선 점사, 박격포 밀집 지연 범위 공격. 최신 AR 계약으로 실행되며 rank별 공격/회복 양과 내구도는 현행 공통 곡선으로 처리한다. 시설 구매·해금·유료/무료 복구는 G03/M05 연계, 본 PR의 새 출격 상태 검증과 별개.
- 초기 출격에 `bmod:ally-saw-special-guard`를 공급해야 한다(AB/E07 공급 계약, 엔진 기본 적용 변경 없음).
- 시설 damage 4/1x3/12는 기존 reference DPS를 고정 무기 공격으로 직접 번역할 수 없어 잠정값. 감속·공속의 레벨별 효과는 현재 effect 스키마에 없는 항목이며 CD-BAL/설계 검토로 남긴다.
- 전투 Modifier 15개 및 병과 4개 연결. 레벨 표 1–10은 카탈로그 한도이며 기존 영구 성장 상한을 바꾸지 않는다. E07은 10 초과 성장의 의미를 검증하고 필요시 계약을 조정한다.

시험: `node --test squad/tests/ar-cd-e06-d1/unit.mjs` 10/10. 실제 시설 공격/감속/공속 상태/흡수·파손/명부 회복/결정론 및 화력 합성. 탄약고 공속 1.2 및 840틱 표적 대조에서 추가 발사 수 검증.

## 89행 추적

등록은 compile/대표 시험과 구분한다. 각 행은 E03 인벤토리와 E06 작업판의 같은 ID를 인수한다. 부분 및 HOLD는 T의 완료 판정에서 별도 집계한다. 방패막은 톱날 2회와 독침·불·낙석·지뢰 각각 1회, 원천별 공통 피해 회피 Modifier의 uses를 소모한다. G02가 구간별 공급을 책임진다. 근위대의 중피해 특수병 보호와 별개인 호위 병력 비용은 G02 미연결. 질주의 실제 도약 적 교체는 G02. 장화의 발판 전용 배율과 모래주머니의 판정 단위는 후속 계약 검토.

| 원본 ID | 판정 | 구현/잔여 계약 |
|---|---|---|
| facility:barricade | 등록 | bfacility:barricade; 실제 facility 시험 |
| facility:tower | 등록 | bfacility:tower; 실제 facility 시험 |
| facility:lamp | 등록 | bfacility:lamp; 실제 facility 시험 |
| facility:bell | 등록 | bfacility:bell; 실제 facility 시험 |
| facility:magazine | 등록 | bfacility:magazine; 실제 facility 시험 |
| facility:infirmary | 등록 | bfacility:infirmary; 실제 facility 시험 |
| facility:mg_tower | 등록 | bfacility:mg_tower; 실제 facility 시험 |
| facility:mortar | 등록 | bfacility:mortar; 실제 facility 시험 |
| relic:compass | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:dice | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:megaphone | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:coil | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:loot | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:scope | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:fourth | 이관 | G02: 카드 확률·증원 제외·슬롯/호위는 공급/편성 계약 |
| relic:resonator | HOLD | 현재 스키마에 기존 역할의 범위·조건을 동등 표현할 조합이 부족함; D2/G02와 검토. 새로운 효과를 꾸며 넣지 않음 |
| relic:pledge | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:drum | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:bag | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:charge | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:ladder | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:pouch | 이관 | G02: 카드 확률·증원 제외·슬롯/호위는 공급/편성 계약 |
| relic:ward | 등록 | bmod:growth-relic-ward-{saw,spit,fire,rock,mine}; 불 실제 횟수 소모/타 원천 보존, G02 구간 재부여 |
| relic:lucky | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| relic:guard | 등록/부분 | bmod:growth-relic-guard; 후속 공급은 G02/G03/E07 |
| relic:hoard | 이관 | G02: 카드 확률·증원 제외·슬롯/호위는 공급/편성 계약 |
| relic:boots | 등록/부분 | bmod:growth-relic-boots; 후속 공급은 G02/G03/E07 |
| relic:cryo | HOLD | 현재 스키마에 기존 역할의 범위·조건을 동등 표현할 조합이 부족함; D2/G02와 검토. 새로운 효과를 꾸며 넣지 않음 |
| relic:powder | HOLD | 현재 스키마에 기존 역할의 범위·조건을 동등 표현할 조합이 부족함; D2/G02와 검토. 새로운 효과를 꾸며 넣지 않음 |
| relic:ap | HOLD | 현재 스키마에 기존 역할의 범위·조건을 동등 표현할 조합이 부족함; D2/G02와 검토. 새로운 효과를 꾸며 넣지 않음 |
| relic:manual | 비활성 | RELIC_CUT 또는 bag 제외; 신규 획득 정의 미등록 |
| mutation:armor | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:swarm | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:rush | 등록/부분 | bmod:growth-mutation-rush; 후속 공급은 G02/G03/E07 |
| mutation:rage | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:thick | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:fog | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:sawroad | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:hurry | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:night | 이관 | G02/UX: 표시 제한, 전투 효과 없음 |
| mutation:thieves | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:rollroad | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:fireroad | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:minefield | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| mutation:tunnel | 이관 | G02: StageSpec 공급에서 적·패턴·지형 교체 또는 추가; 기존 C 카탈로그 활용 |
| supply:men | 이관 | G02/G01/E07: Runtime 생성 직전 시작 병력 투영; 기존 영구 규칙 보존 |
| supply:legend | 이관 | G02: 원정 offer/reroll·시작 지급; relic은 시작 유물 별도 공급 정책 |
| supply:revive | HOLD | G02: 현행 구간 바닥선에 연동하는 사용 한 번의 부활; 잘못된 고정 부활 미등록 |
| supply:relic | 이관 | G02: 원정 offer/reroll·시작 지급; relic은 시작 유물 별도 공급 정책 |
| upgrade:start | 이관 | G02/G01/E07: Runtime 생성 직전 시작 병력 투영; 기존 영구 규칙 보존 |
| upgrade:fire | 등록 | bmod:growth-upgrade-fire; 후속 공급은 G02/G03/E07 |
| upgrade:coin | 이관 | M01/G02: 정산 전용 |
| final:start | 등록 | bmod:growth-final-start; 후속 공급은 G02/G03/E07 |
| final:fire | 등록 | bmod:growth-final-fire; 후속 공급은 G02/G03/E07 |
| final:coin | 이관 | M01/G02: 정산 전용 |
| lab:card4 | 이관 | G02: 원정 offer/reroll·시작 지급; relic은 시작 유물 별도 공급 정책 |
| lab:rr | 이관 | G02: 원정 offer/reroll·시작 지급; relic은 시작 유물 별도 공급 정책 |
| lab:crate | 등록 | bmod:growth-lab-crate; 후속 공급은 G02/G03/E07 |
| lab:trap | 등록 | bmod:growth-lab-trap; 후속 공급은 G02/G03/E07 |
| lab:sp2 | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| lab:fx1 | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| lab:men | 이관 | G02/G01/E07: Runtime 생성 직전 시작 병력 투영; 기존 영구 규칙 보존 |
| lab:gun2 | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| lab:tier | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| lab:rr2 | 이관 | G02: 원정 offer/reroll·시작 지급; relic은 시작 유물 별도 공급 정책 |
| lab:coin | 이관 | M01/G02: 정산 전용 |
| lab:sig | 이관 | M01/G02: 정산 전용 |
| equipment:sandbag | 등록/부분 | bmod:growth-equipment-sandbag; 후속 공급은 G02/G03/E07 |
| equipment:scope | 이관 | G03: 저격수·로켓병 preload 레벨 |
| equipment:flare | 이관 | G03: 우두머리 몸체 생성 보정, 장비·소모품 별도 원천 |
| equipment:ammo | 이관 | G03: 저격수·로켓병 preload 레벨 |
| equipment:kit | 이관 | G03/M05: 주민 부상·기상·출현 정보 |
| equipment:megaphone | 이관 | G03/M05: 주민 부상·기상·출현 정보 |
| guardclass:sniper | 별칭 | bspecial:sniper; G03가 수비대/편성/레벨 적용 |
| guardclass:heavy | 별칭 | bspecial:rocket; G03가 수비대/편성/레벨 적용 |
| guardclass:engineer | 별칭 | bfacility:barricade; G03가 수비대/편성/레벨 적용 |
| guardclass:medic | 별칭 | bspecial:medic; G03가 수비대/편성/레벨 적용 |
| guardclass:scout | 이관 | G03/M05: 주민 부상·기상·출현 정보 |
| card:gun | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| card:curse | 이관 | G02: offer 및 확정 시 Runtime command; active 공급 조건 재사용 |
| card:gunlv | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| card:unit | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| card:fx | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| card:relic | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| card:men | 이관 | G02: offer 및 확정 시 Runtime command; active 공급 조건 재사용 |
| card:ammo | 이관 | G02/E07: 카드·연구의 단계/타입 투영; 신규 전투 효과 아님 |
| cons:guard | 이관 | G03: 방어전 시작 병력 +10% 구성 |
| cons:ammo | 등록 | bmod:growth-cons-ammo; 후속 공급은 G02/G03/E07 |
| cons:flare | 이관 | G03: 우두머리 몸체 생성 보정, 장비·소모품 별도 원천 |
