# FOE — 일반·특수 적 통합 참조 작업판

2026-12-12 / 기준 main `5190cf99cd95439b237171ca0026bd51b538813b`. AP3/4 지역 원화와 CD-E05~07 콘텐츠 이관 공통 참조. **색인이지 새 전투·서사·납품 SSOT가 아니다.** 실제 수치/조건은 소유 원본, 등장 구간은 SCENARIO, 디자인 채택은 제작 manifest, 제품 요구/상태/연결은 ART-DELIVERY만 변경한다. 현재는 기존 구현과 이관 설계의 인수이며 신규 엔진 완료 선언이 아니다.

## 1. 적 16종 — ID·행동·첫 등장·디자인 참조

아래 ID는 E03 인벤토리의 논리 ID(기존 opponent/elite 프로필과 대응). 기본 몸체 4종, 특수 행동 12종이며 특수 적마다 독립 몸체·애니메이션을 강제하지 않는다. 첫 등장은 신규 C1의 월드 내부 레벨; 기존 캠페인/무한모드 LEARN 번호와 다르다. 미결은 미배치 확정이 아니라 신규 시나리오의 최초 배치 미확인이다.

표의 아트 키 약칭 `X`는 ART-DELIVERY의 `battle.foe.X.default` / `demand.battle.foe.X.default`를 참조한다. 등록 11종; 미등록 5종은 임의 키 발급 금지. 아래 외형 키워드 중 공통 4종은 채택 원화 요약, 나머지는 식별 방향 후보이며 사용자 채택 또는 신규 설정 확정이 아니다.

| 적 / 전투 ID | 기존 행동·전투 식별 | C1 첫 등장 | 아트 키 X / 외형 참조 | E03 기능 |
|---|---|---|---|---|
| 기본 / foe:grunt | 접근·추적·접촉, 잔여 HP 비례 손실 | P01 L1 | grunt / 생활복·인간형·국소 침식 | F05-01 |
| 질주 / foe:runner | 빠른 이동·강한 추적·접촉 | P01 L5 | runner / 낮은 추격 자세·긴 사지 | F05-27 |
| 거구 / foe:brute | 높은 HP·큰 충돌 범위·느린 이동 | P01 L10 | brute / 과대 상체·비대칭 | F05-28 |
| 독침 / foe:spit | 예측 지점 지연 착탄·회피 예고; 일반 캠페인 이동 없음 | P04 L1~5 | spit / 팽창한 목·커진 입, 인간형 | F05-02 |
| 오염 / elite:toxic | 사망 시 예고된 독 웅덩이·접촉 손실 | P04 L11~15 | contaminated / 균사·오염액, 웅덩이와 구별 | F05-03 |
| 분열 / elite:split | 사망 시 질주형 자식 2개체 | P04 L16~19 | split / 분열 가능한 불완전 융합체 후보 | F05-04 |
| 방패 / elite:shield | 일반 총격 저항·관통/공격 상성 | P02 L6 | shield / 진압 방패, 몸과 장비 분리 후보 | F05-05 |
| 자폭 / elite:bomb | 빠른 추격·접촉/사망 폭발, 주변 적·근접 분대 피해 | P03 L5 | suicide / 채택 #319: 구형 팽창 몸통·작은 사지·큰 보라 균열, 폭발 예고/효과 별도 | F05-06 |
| 수레 / elite:cart | 사망/접촉 시 운반 드럼통 1회 폭발(phys 조건) | P03 L6~9 | cart / 채택 #319: 붉은 드럼통·황색 외바퀴 수레·미는 사람, 아래 §2 | F05-07 |
| 도약 / elite:leap | 웅크림 예고→고정점 도약, 일부 CC로 중단 | 미결 | 미등록 / 도약 자세·변이된 다리 후보 | F05-08 |
| 치유 / elite:healer | 주변 아군 적 지속 회복 | 미결 | 미등록 / 회복원·대상 효과 구분 | F05-09 |
| 게이트 도둑 / elite:thief | 미통과 덧셈 게이트 수치 감소 | 미결 | 미등록 / 게이트 흡수 동작 | F05-10 |
| 불 / elite:firez | 이동·사망 시 도로 불, 구 엔진 둔화/빙결 해제 | P05 L1~5 | fire / 탄화 신체·붉은 불꽃, 단순 용암 팔레트와 구별 | F05-11 |
| 땅굴 / elite:mole | 지하 이동·폭발 예외·출현 예고/타격 | 미결 | 미등록 / 지면 들썩임·출현 실루엣 | F05-12 |
| 대포 / elite:cannon | 원거리 예고 포탄·범위 폭발 | 미결 | 미등록 / 원거리 발사 장비·착탄 표식 | F05-13 |
| 얼음 / elite:ice | 총격 저항·사망 주변 적 둔화, 구 엔진 폭발 취약 | P02 L11 | ice / 결정 피복, 단순 눈 지역 팔레트와 구별 | F05-14 |

## 2. 무너진 도시 — 자폭 vs 수레

- 자폭: 기존 FOE2.bomb 및 bombBlast. 자체 폭발, 접촉과 사망의 손실 조건 구분. 빠른 접근을 읽을 실루엣. 외부 드럼통을 필수로 하지 않는다.
- 수레: 기존 TRAP3.cart, grunt에 elite:cart 부여, cartBlast→drumBlast(...,'shot'), cartDone으로 1회 제한. 기존 UI·코드 주석은 **등에 드럼통을 진 좀비**. 드럼통 기본 반경·위력 및 PHYS.near의 근접 분대 손실을 상속; 구 구현에서는 근접 폭발 3% 손실 가능(접촉 기본 손실과 구별). E06 대상 정책은 별도 확정; 일반 드럼통의 TOBE 사격 오폭 제외와 자동 동일시 금지. #319에서 수레를 직접 미는 대표 조형 채택. 현재 규칙/이동 변경 없음. 굴러오는 드럼통(장애물)과 별개.
- #319 [채택 디자인](../../art-concepts/br-world/c1-p03/DESIGN.md) / [manifest](../../art-concepts/br-world/c1-p03/manifest.json): 자폭은 구형 팽창 신체와 작은 사지, 수레는 붉은 드럼통과 황색 외바퀴 수레로 차별화. 보라색은 국소 침식. 인간 출신·개별 생사·회복 여부 단정 금지. 실제 도트 시트 및 규격은 후속.

## 3. AP3/4 월드별 전달용 축약표

| 월드 | 신규 적 | 대표 원화 우선 대상 | 기존 재사용 |
|---|---|---|---|
| P01 모래 고개 | 기본/질주/거구 | 신규 적 필수 없음 | 공통 3종 채택 원화 |
| P02 눈보라 기지 | 방패·얼음 | 방패·얼음 | 공통 적 팔레트 |
| P03 무너진 도시 | 자폭·수레 | 자폭·수레 채택 완료 [#319 manifest](../../art-concepts/br-world/c1-p03/manifest.json); 중간보스 ID 미정 | 공통 적 팔레트 |
| P04 버섯 숲 | 독침·오염·분열 | 오염·분열 | 독침 채택 원화 및 공통 적 팔레트 |
| P05 용암 협곡 | 불 | 불 | 공통 적 팔레트 |
| P06 놀이공원 | 신규 첫 적 미확인; 기존 조합 | 신규 후보 별도 결정 | 방패·거구·질주 등 |

공통 대표 원화 4종은 [AP3-C DESIGN](../../art-concepts/br-foe/common/DESIGN.md) / [manifest](../../art-concepts/br-foe/common/manifest.json) (#313) 참조. 후속 7종은 신규 원화 우선 후보이며 이미 진행된 작업의 실제 manifest를 먼저 확인하여 중복 생성 금지. 공통 적의 지역 차이는 도트 팔레트 변주(A36~40)만. 월드 중간보스는 별도 대표 디자인 후보이며 신규 전투 ID/규칙/납품 확정 아님. 기존 8개 보스 패턴(slam/volley/line/charge/wide/double/drumroll/firespray)과 적 능력 조합 가능성은 전투 담당 검토 대상; [보스 작업판](BOSS-ART-BOARD.md)과 혼동하지 않는다.

## 4. 소유 원본 및 갱신 규칙

- [combat-data.js](../../assets/catalog/combat-data.js) — 기본/특수 행동 프로필; [combat-tuning.js](../../assets/catalog/combat-tuning.js) — FOE_BASE/FOE2/TRAP3/PHYS 수치. [core.js](../../assets/core.js) — 기존 ELITE/생성·접촉; [roster.js](../../assets/roster.js) — OBSTACLES/LEARN/BOSS_PAT.
- [opponents.js](../../assets/battle/opponents.js), [hazards.js](../../assets/battle/hazards.js) — 기존 실행 규칙. [E03 인벤토리](../combat-design/CD-E03-CONTENT-INVENTORY.md), [기능 매핑](../combat-design/CD-E03-FEATURE-MAPPING.md) — 신규 엔진 이관·변경·후속 게이트. 구 수치를 신규 승인 수치로 복제하지 않는다.
- [SCENARIO](../../lore/SCENARIO.md) — 월드별 최초 체험·서사. [ART-DELIVERY](../../art-concepts/ART-DELIVERY.json) — 유일 제품 요구/납품/binding SSOT. [ART-PIPELINE](ART-PIPELINE.md) — 공통 아트·전담 인계. 지역 manifest가 실제로 존재할 때 해당 링크만 추가한다.
- 전담 프롬프트는 이 표의 해당 월드 행 및 해당 적 행, 핵심 환경·침식 키워드, 관련 이미지 2~3장·manifest만 전달. 전체 코드/시나리오/과거 PR 반복 탐색 금지(충돌 시 소유 원본 확인).
- 미결 5종의 배치·추가 시각 요구는 CD-E06/AR-I G01~03 및 서사/아트 총괄 협의 후 결정. 임의 삭제·신규 키·별도 행동 엔진 분기 금지. E05는 공통 행동/효과 구현, E06은 등록/수치, G/서사 단계는 실제 등장 배치, AP/U02는 표현. 최종 밸런싱 별도.
- 이번 검증은 4+12 ID, F05 매핑, 11 demand 키, C1 앵커, 공통 manifest 4종의 문서 정합 확인. 신규 엔진 실행·모바일·제품 에셋 검수는 범위 밖.
