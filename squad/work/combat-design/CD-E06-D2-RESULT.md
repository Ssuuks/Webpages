# CD-E06 D2 — 진화·강화·조합

- 기존 68행 유지: 진화 28, 강화 28, 조합 12. 특정 장비 ID는 데이터와 바인딩에서만 사용한다.
- 일반 탄종의 각 진화는 기본 또는 낮은 티어 modifier를 **대체**한다. 동일 탄종 여러 tier를 동시에 추가하지 않는다. 보통탄은 빈 목록. 치료탄의 190별 슬롯은 소멸탄으로 승계하며 역할은 즉사로 바뀐다. 충격탄은 일반 공급에서 제외한다.
- 무기는 기존 하나의 프로파일 슬롯으로 조립. 총기 기본/+1/+2와 관통 기본/+1/+2가 만나도 별도 tier를 잃지 않는다(총기 보정은 별도 scalar, 프로파일은 동일 총 최대 8).
- 기존 활성 8조합만 일반 원정 획득 효과에 들어간다. `pierceBurst`의 관통+작렬은 자연 조합으로 중복 지급 없음. 레거시 재설계 유효성은 E08/CD-BAL에서 실제 플레이로 판단한다.
- 특수병 Lv5/Lv10은 기존 타입의 새 Ability 참조. 의무병의 영구 전력은 보존하면서 방역은 기여점, 마지막 응급은 기존 구간 바닥선 연계 필요. 제품 활성화·선택 정책과 재화는 G02/E07 담당.
- 실제 검증: `node --test squad/tests/ar-cd-e06-d2/unit.mjs` 4/4. 3 무기 × 3 진화 × 3 탄종 단계 카탈로그 확인, 실전 패턴·효과 적용과 저장/복원, 실제 Lv5/Lv10 발동. 모든 대체 능력의 최종 밸런스 및 유사도 검증이 아니다.

| 원본 ID | 상태 | 바인딩/소유 | 차이/검증 |
|---|---|---|---|
| combo:pierceBurst | 비활성 | combo:pierceBurst | 개편 활성 풀 COMBO_IDS2 밖; pierceBurst는 별도 추가 지급 없이 자연 결합 |
| combo:frostSniper | 비활성 | combo:frostSniper | 개편 활성 풀 COMBO_IDS2 밖; pierceBurst는 별도 추가 지급 없이 자연 결합 |
| combo:burstRocket | 비활성 | combo:burstRocket | 개편 활성 풀 COMBO_IDS2 밖; pierceBurst는 별도 추가 지급 없이 자연 결합 |
| combo:pierceSniper | 등록/대안 | combo:pierceSniper | 직선 관통 대신 맞은 위치에서 근처 한 적에게 후속 저격 |
| combo:rapidMungchi | 등록 | combo:rapidMungchi | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| combo:frostFlame | 비활성 | combo:frostFlame | 개편 활성 풀 COMBO_IDS2 밖; pierceBurst는 별도 추가 지급 없이 자연 결합 |
| combo:rapidRocket | 등록 | combo:rapidRocket | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| combo:burstFlame | 등록 | combo:burstFlame | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| combo:frostMedic | 등록/대안 | combo:frostMedic | 접촉 분류별 즉시 회복 대신 의무병 기여 증폭 |
| combo:shockRocket | 등록 | combo:shockRocket | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| combo:acidSniper | 등록/대안 | combo:acidSniper | 기본·1/2차·강화 부식 상태에 저격 추가 피해. 부식 소모 없음 |
| combo:cureMedic | 등록/대안 | combo:executeMedic | executeMedic로 교체: 손실 완화 엄호, 치료탄/회복 효과 재등록 없음 |
| evo1:pierce | 등록 | evo1:pierce | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo1:burst | 등록 | evo1:burst | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo1:rapid | 등록 | evo1:rapid | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo1:frost | 등록 | evo1:frost | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo1:shock | 등록 | evo1:shock | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo1:acid | 등록 | evo1:acid | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo1:cure | 대체 | evo1:execute | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo2:pierce | 등록 | evo2:pierce | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo2:burst | 등록 | evo2:burst | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo2:rapid | 등록 | evo2:rapid | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo2:frost | 등록 | evo2:frost | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo2:shock | 등록 | evo2:shock | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo2:acid | 등록 | evo2:acid | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| evo2:cure | 대체 | evo2:execute | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| gunevo1:rifle | 등록/잠정 | gunevo1:rifle | 프로파일＋공통 보정. 소총의 사격 N번째 점사·파편·초과피해 등은 기존 공통 계약으로 재표현 |
| gunevo1:shotgun | 등록/잠정 | gunevo1:shotgun | 프로파일＋공통 보정. 소총의 사격 N번째 점사·파편·초과피해 등은 기존 공통 계약으로 재표현 |
| gunevo1:marksman | 등록/잠정 | gunevo1:marksman | 프로파일＋공통 보정. 소총의 사격 N번째 점사·파편·초과피해 등은 기존 공통 계약으로 재표현 |
| gunevo2:rifle | 등록/잠정 | gunevo2:rifle | 프로파일＋공통 보정. 소총의 사격 N번째 점사·파편·초과피해 등은 기존 공통 계약으로 재표현 |
| gunevo2:shotgun | 등록/잠정 | gunevo2:shotgun | 프로파일＋공통 보정. 소총의 사격 N번째 점사·파편·초과피해 등은 기존 공통 계약으로 재표현 |
| gunevo2:marksman | 등록/잠정 | gunevo2:marksman | 프로파일＋공통 보정. 소총의 사격 N번째 점사·파편·초과피해 등은 기존 공통 계약으로 재표현 |
| spevo1:sniper | 등록/승인 대안 | spevo1:sniper | 보스·티어 3–5·거대형·독침만 추가 피해. 기존 보스 추가 피해 한도는 복원하지 않음 |
| spevo1:rocket | 등록 | spevo1:rocket | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| spevo1:flame | 등록 | spevo1:flame | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| spevo1:medic | 등록/대안 | spevo1:medic | 독 계열 손실 완화; 독안개 생성 단계 보정 G02 |
| spevo2:sniper | 등록/대안 | spevo2:sniper | 처치 연쇄 폭발, 대상 HP 비례 대신 발사 전력 비례 |
| spevo2:rocket | 등록 | spevo2:rocket | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| spevo2:flame | 등록 | spevo2:flame | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| spevo2:medic | 등록/잠정 | spevo2:medic | 구간당 1회 전멸 시 10명까지; G02-FUT-REVIVE |
| enh:pierce.rare | 등록 | enh:pierce.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:pierce.legend | 등록 | enh:pierce.legend | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:burst.rare | 등록 | enh:burst.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:burst.legend | 등록 | enh:burst.legend | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:rapid.rare | 등록 | enh:rapid.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:rapid.legend | 등록/대안 | enh:rapid.legend | 연속 공격을 공속+화력으로; 과열 별도 상태 없음 |
| enh:frost.rare | 등록/대안 | enh:frost.rare | 접촉 연쇄 대신 감속 표적 추가 피격 피해 |
| enh:frost.legend | 등록/대안 | enh:frost.legend | 접촉 감소 대신 짧은 발동 제한형 정지 |
| enh:sniper.rare | 등록/대안 | enh:sniper.rare | 처치 충전량 대신 충전 속도 |
| enh:sniper.legend | 등록/대안 | enh:sniper.legend | 전역 받는 피해 표식 대신 저격수 전력 |
| enh:rocket.rare | 등록 | enh:rocket.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:rocket.legend | 등록/대안 | enh:rocket.legend | 자탄 다섯 오브젝트 대신 근접 범위 추가 피해 |
| enh:flame.rare | 등록/대안 | enh:flame.rare | 지대 위 위치 판정 대신 화염병 속도 |
| enh:flame.legend | 등록/승인 대안 | enh:flame.legend | 상시 접촉 손실 15% 감소, 지대 조건 없음 |
| enh:shock.rare | 등록 | enh:shock.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:shock.legend | 등록/대안 | enh:shock.legend | 적은 확률의 일반 적 정지, 보스 제외 |
| enh:acid.rare | 등록 | enh:acid.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:acid.legend | 등록/대안 | enh:acid.legend | 부식 복사 대신 처치 위치 범위 피해; 원래 지속시간 복사는 미지원 |
| enh:cure.rare | 대체 | enh:execute.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:cure.legend | 대체 | enh:execute.legend | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:rifle.rare | 등록 | enh:rifle.rare | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:rifle.legend | 등록/승인 대안 | enh:rifle.legend | 소총의 보스·거대형 추가 피해 35%, 피격 누적 없음 |
| enh:shotgun.rare | 등록/대안 | enh:shotgun.rare | 레인 기반 탄 분포와 전력; 펠릿 수 제한 유지 |
| enh:shotgun.legend | 등록 | enh:shotgun.legend | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:marksman.rare | 등록/대안 | enh:marksman.rare | 추가 조준폭 대신 전력; 구 조준폭 제한 없음 |
| enh:marksman.legend | 등록 | enh:marksman.legend | 기존 획득 정책 유지; 데이터상 역할에 맞춘 잠정값 |
| enh:medic.rare | 등록/대안 | enh:medic.rare | 회복 시 차례 당김 대신 공격/회복 주기 감소 |
| enh:medic.legend | 등록/잠정 | enh:medic.legend | 구간당 1회, 손실 후 9명 이하에서 15명까지. 구간 시작 병력 연동은 G02-FUT-REVIVE |
