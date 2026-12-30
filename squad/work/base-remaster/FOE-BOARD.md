# FOE — 일반·특수 적 통합 참조 작업판

2026-12-12 / 기준 main `5190cf99cd95439b237171ca0026bd51b538813b`. AP3/4 지역 원화와 CD-E05~07 콘텐츠 이관 공통 참조. **기존 적 색인 및 미결 콘텐츠 인계 작업판이며 새 전투·서사·납품 SSOT가 아니다.** 실제 수치/조건은 소유 원본, 등장 구간은 SCENARIO, 디자인 채택은 제작 manifest, 제품 요구/상태/연결은 ART-DELIVERY만 변경한다. 현재는 기존 구현과 이관 설계의 인수이며 신규 엔진 완료 선언이 아니다.

## 1. 적 16종 — ID·행동·첫 등장·디자인 참조

아래 ID는 E03 인벤토리의 논리 ID(기존 opponent/elite 프로필과 대응). 기본 몸체 4종, 특수 행동 12종이며 특수 적마다 독립 몸체·애니메이션을 강제하지 않는다. 첫 등장은 신규 C1의 월드 내부 레벨; 기존 캠페인/무한모드 LEARN 번호와 다르다. 미결은 미배치 확정이 아니라 신규 시나리오의 최초 배치 미확인이다.

표의 아트 키 약칭 `X`는 ART-DELIVERY의 `battle.foe.X.default` / `demand.battle.foe.X.default`를 참조한다. 등록 11종; 미등록 5종은 임의 키 발급 금지. 외형 키워드의 '채택'은 개별 제작 manifest의 사용자 채택 요약이며 실제 납품·구현 완료가 아니다. 미채택 행은 식별 방향 후보. 기존 16개 ID 외 신규 기능/개체 및 배치 후보는 §5에서 별도 추적한다.

| 적 / 전투 ID | 기존 행동·전투 식별 | C1 첫 등장 | 아트 키 X / 외형 참조 | E03 기능 |
|---|---|---|---|---|
| 기본 / foe:grunt | 접근·추적·접촉, 잔여 HP 비례 손실 | P01 L1 | grunt / 생활복·인간형·국소 침식 | F05-01 |
| 질주 / foe:runner | 빠른 이동·강한 추적·접촉 | P01 L5 | runner / 낮은 추격 자세·긴 사지 | F05-27 |
| 거구 / foe:brute | 높은 HP·큰 충돌 범위·느린 이동 | P01 L10 | brute / 과대 상체·비대칭 | F05-28 |
| 독침 / foe:spit | 예측 지점 지연 착탄·회피 예고; 일반 캠페인 이동 없음 | P04 L1~5 | spit / 팽창한 목·커진 입, 인간형 | F05-02 |
| 오염 / elite:toxic | 사망 시 예고된 독 웅덩이·접촉 손실 | P04 L11~15 | contaminated / 채택 #323: 황록색 독성 낭·누출액, 사망 웅덩이 별도 | F05-03 |
| 무리 / foe:mob | 큰 무리로 걸어오는 약한 적. 물면 그때 병력의 1.5%(같은 순간에는 한 번). 한 마리가 1처치다 | C02 L1 | grunt 그림을 그대로 쓴다 | — |
| 무리 질주 / foe:mob-runner | 무리에 섞인 질주형. 무는 규칙은 무리 좀비와 같다 | C02 L1 | runner 그림을 그대로 쓴다 | — |
| 분열 / elite:split | 사망 시 질주형 자식 2개체 | P04 L16~19 | split / 채택 #323: 공통 골반 위 두 상체·머리, V자 윤곽·중앙 균사 | F05-04 |
| 방패 / elite:shield | 일반 총격 저항·관통/공격 상성 | P02 L6 | shield / 채택 #321: 넓은 청록색 진압 방패·군복·헬멧, 몸과 장비 분리 후보 | F05-05 |
| 자폭 / elite:bomb | 빠른 추격·접촉/사망 폭발(2장 길: 비켜 오다 마지막에 돌진), 주변 적·근접 분대 피해 | P03 L5 | suicide / 채택 #319: 구형 팽창 몸통·작은 사지·큰 보라 균열, 폭발 예고/효과 별도 | F05-06 |
| 수레 / elite:cart | 사망/접촉 시 운반 드럼통 1회 폭발(phys 조건) | P03 L6~9 | cart / 채택 #319: 붉은 드럼통·황색 외바퀴 수레·미는 사람, 아래 §2 | F05-07 |
| 도약 / elite:leap | 20m 앞에서 전진 거리만큼 앞을 예고→고정점 도약, 일부 CC로 중단 | 미결 | 미등록 / 도약 자세·변이된 다리 후보 | F05-08 |
| 치유 / elite:healer | 주변 아군 적 지속 회복 | 미결 (P02 배치 후보, §5) | 미등록 / 채택 #321 의무병: 흰 의무 배낭·녹색 십자, 회복원/대상 효과 구분 | F05-09 |
| 게이트 도둑 / elite:thief | 미통과 덧셈 게이트 수치 감소 | 미결 (P06 배치 후보, §5) | 미등록 / 채택 P06: 거대한 밝은 손·노란 티켓 가방·청록 매표복 | F05-10 |
| 불 / elite:firez | 이동·사망 시 도로 불, 구 엔진 둔화/빙결 해제 | P05 L1~5 | fire / 채택 P05: 탄화 인간형·몸을 휩싼 큼직한 적색/주황 화염, 화염 전사 아님 | F05-11 |
| 땅굴 / elite:mole | 지하 이동·폭발 예외·출현 예고/타격 | 미결 (P05 배치 후보, §5) | 미등록 / 채택 P05: 상체만큼 큰 밝은 은회색 드릴·황색 안전모, 출현 예고 별도 | F05-12 |
| 대포 / elite:cannon | 원거리 예고 포탄·범위 폭발 | 미결 (P02 배치 후보, §5) | 미등록 / 채택 #321 박격포병: 큰 포신·탄약 배낭·낮은 자세, 착탄 표식 별도 | F05-13 |
| 얼음 / elite:ice | 총격 저항·사망 주변 적 둔화, 구 엔진 폭발 취약 | P02 L11 | ice / 채택 #321 v02: 얼어붙은 옷·살, 비대칭 동결 덩어리·고드름, 얼음 전사 갑옷 아님 | F05-14 |

**BT-AI-01 (#490, 2026-12-17):** 현행 후보는 일반·질주·거구·자폭형에 제한 횡추적을 복원하고, 모든 모드의 일반 적 기본 이동(판별 속도 override 포함)을 0.8배로 조정한다. 보스·굴러오는 드럼통·특수 공격 패턴·접촉 판정은 유지. 수치 원본은 `assets/catalog/battle-foes.js`, 실행은 `assets/battle/foes.js`. 실제 제품 반영은 PR 머지 기준이며 후속 전술 이동/근접전은 별도 백로그 #493에 보존한다.

**CD-BAL AI P0·P1 (2026-12-19):** 걸어오는 근접·지원 적 13종에 공통 추적 프로필(반응 지연·측면 접근·근거리 가속·호위·군집 분리)을 적용한다. 수치 원본은 `assets/catalog/battle-foes.js`의 `PURSUIT` 표, 모드 기본값은 `PURSUIT_MODE_SCALE`(캠페인·무한 0.7, 방어 1). 고정·원거리 정지·도약·땅굴·장애물과 보스 소환 줄은 기존 이동을 유지한다. 설계: [CD-BAL 전체 설계](../combat-design/CD-BAL-DESIGN.md).

**CD-BAL 3·4단계 (2026-12-20, v2.116.0):** V3 성장 무한모드만 — 1구간 보스 체력 배수 0.7(다른 보스 0.85), 추적 세기 1, 2구간부터 적 공격력 성장(모든 적 같은 배수, 일반병 한 번 닿을 때 min(구간 시작 병력, T(k)=4×B(k))의 7%). 수치 원본 `ENDLESS_ATTACK_GROWTH`. 캠페인·방어 불변. 설계 §3.5. v2.117.0: 새 무한 출격이 V3 기본, 정예·대왕 구간 공격력 성장은 `endlessAttackGrade`(0.79·0.59)로 낮춤(설계 §3.6).

## 2. 무너진 도시 — 자폭 vs 수레

- 자폭: 기존 FOE2.bomb 및 bombBlast. 자체 폭발, 접촉과 사망의 손실 조건 구분. 빠른 접근을 읽을 실루엣. 외부 드럼통을 필수로 하지 않는다.
- 수레: 기존 TRAP3.cart, grunt에 elite:cart 부여, cartBlast→drumBlast(...,'shot'), cartDone으로 1회 제한. 기존 UI·코드 주석은 **등에 드럼통을 진 좀비**. 드럼통 기본 반경·위력 및 PHYS.near의 근접 분대 손실을 상속; 구 구현에서는 근접 폭발 3% 손실 가능(접촉 기본 손실과 구별). 2026-12-13 사용자 변경: 수레·일반/굴러오는 드럼통은 동일 사격 파괴 폭발 정책(주변 적 피해+분대 근접 오폭), 직접 충돌 별도 손실; 자폭은 별도(사격 파괴 아군 오폭 제외). #328 공통 데이터/사건 계약 구현. #319에서 수레를 직접 미는 대표 조형 채택. 현재 규칙/이동 변경 없음. 굴러오는 드럼통(장애물)과 별개.
- #319 [채택 디자인](../../art-concepts/br-world/c1-p03/DESIGN.md) / [manifest](../../art-concepts/br-world/c1-p03/manifest.json): 자폭은 구형 팽창 신체와 작은 사지, 수레는 붉은 드럼통과 황색 외바퀴 수레로 차별화. 보라색은 국소 침식. 인간 출신·개별 생사·회복 여부 단정 금지. 실제 도트 시트 및 규격은 후속.

## 3. AP3/4 월드별 전달용 축약표

| 월드 | 신규 적 | 대표 원화 우선 대상 | 기존 재사용 |
|---|---|---|---|
| P01 모래 고개 | 기본/질주/거구 | [#316 manifest](../../art-concepts/br-world/c1-p01/manifest.json): 길 잃은 거인 중간보스 채택·설계 인계 §5 | 공통 3종 채택 원화 |
| P02 눈보라 기지 | 방패·얼음; 의무병/박격포병/장교 배치 후보 | [#321 manifest](../../art-concepts/br-world/c1-p02/manifest.json): 방패·얼음·설인·의무병·박격포병·장교 채택, 미결 §5 | 공통 적 팔레트 |
| P03 무너진 도시 | 자폭·수레 | 자폭·수레 채택 완료 [#319 manifest](../../art-concepts/br-world/c1-p03/manifest.json); 중간보스 ID 미정 | 공통 적 팔레트 |
| P04 버섯 숲 | 독침·오염·분열 | 오염·분열 외형 채택; 균사 좀비는 C1 L70~75 배치(2026-12-23 사용자 승인), 중간보스 신규 후보(§5) | [P04 manifest](../../art-concepts/br-world/c1-p04/manifest.json), 독침 채택 원화 및 공통 적 팔레트 |
| P05 용암 협곡 | 불; 굴착 배치 후보 | [P05 manifest](../../art-concepts/br-world/c1-p05/manifest.json): 불·굴착·석탄 노동 거인 외형 채택, 미결 §5 | 공통 적 팔레트 |
| P06 놀이공원 | 신규 첫 적 미확인; 게이트 도둑 배치 후보 | [P06 manifest](../../art-concepts/br-world/c1-p06/manifest.json): 지휘자 중간보스·게이트 도둑 외형 채택, 미결 §5 | 방패·거구·질주 등 |

공통 대표 원화 4종은 [AP3-C DESIGN](../../art-concepts/br-foe/common/DESIGN.md) / [manifest](../../art-concepts/br-foe/common/manifest.json) (#313) 참조. 기존 16 ID 중 대표 조형은 15종 확보(공통 4, 지역 11); 도약 elite:leap만 미채택·배치 미결. 미배치 기존 ID의 실제 출현·납품은 후속 승인 사항이며 별도 신규 원화 제작을 강제하지 않는다. 6지역 대표 디자인 제작 종료. #330 보스 최신 조형은 BOSS-ART-BOARD와 개별 manifest를 우선한다. 공통 적의 지역 차이는 도트 팔레트 변주(A36~40)만. 월드 중간보스는 별도 대표 디자인 후보이며 신규 전투 ID/규칙/납품 확정 아님. 기존 8개 보스 패턴(slam/volley/line/charge/wide/double/drumroll/firespray)과 적 능력 조합 가능성은 전투 담당 검토 대상; [보스 작업판](BOSS-ART-BOARD.md)과 혼동하지 않는다.

## 4. 소유 원본 및 갱신 규칙

- [combat-data.js](../../assets/catalog/combat-data.js) — 기본/특수 행동 프로필; [combat-tuning.js](../../assets/catalog/combat-tuning.js) — FOE_BASE/FOE2/TRAP3/PHYS 수치. [core.js](../../assets/core.js) — 기존 ELITE/생성·접촉; [roster.js](../../assets/roster.js) — OBSTACLES/LEARN/BOSS_PAT.
- [opponents.js](../../assets/battle/opponents.js), [hazards.js](../../assets/battle/hazards.js) — 기존 실행 규칙. [E03 인벤토리](../combat-design/CD-E03-CONTENT-INVENTORY.md), [기능 매핑](../combat-design/CD-E03-FEATURE-MAPPING.md) — 신규 엔진 이관·변경·후속 게이트. 구 수치를 신규 승인 수치로 복제하지 않는다.
- [SCENARIO](../../lore/SCENARIO.md) — 월드별 최초 체험·서사. [ART-DELIVERY](../../art-concepts/ART-DELIVERY.json) — 유일 제품 요구/납품/binding SSOT. [ART-PIPELINE](ART-PIPELINE.md) — 공통 아트·전담 인계. 지역 manifest가 실제로 존재할 때 해당 링크만 추가한다.
- 전담 프롬프트는 이 표의 해당 월드 행 및 해당 적 행, 핵심 환경·침식 키워드, 관련 이미지 2~3장·manifest만 전달. 전체 코드/시나리오/과거 PR 반복 탐색 금지(충돌 시 소유 원본 확인).
- 기존 5개 미결 ID의 배치·추가 시각 요구와 §5 신규 콘텐츠 인계 항목은 CD-E05~06/AR-I G01~03 및 서사/아트 총괄 협의 후 결정. 임의 삭제·신규 키·별도 행동 엔진 분기 금지. E05는 공통 행동/효과 구현, E06은 등록/수치, G/서사 단계는 실제 등장 배치, AP/U02는 표현. 최종 밸런싱 별도.
- 이번 검증은 4+12 ID, F05 매핑, 11 demand 키, C1 앵커, 공통 manifest 4종의 문서 정합 확인. 신규 엔진 실행·모바일·제품 에셋 검수는 범위 밖.

## 5. 미결 콘텐츠 인계 — 신규 기능·배치·중간보스

기존 16개 전투 ID 표와 분리한다. `기능 방향 채택`은 사용자 결정이며 상세 계약/구현 승인은 아니다. `외형 채택`은 제작 manifest의 사실, `배치 후보`는 SCENARIO 미반영 상태다. 이름/manifest subjectId는 검색용 참조이지 신규 전투 ID가 아니다. ID·등록 assetKey가 없으면 미정/미등록으로 유지한다. 신규 지역 아트 인수 PR마다 추가 후보를 이 표에 기록한다.

| 대상 / 월드 | 기존 전투 ID | 기능·외형 상태 | 배치 상태 | 담당 / 다음 결정 | 채택 근거 |
|---|---|---|---|---|---|
| 모래 고개 / C02 P01 | elite:shield · leap · bomb | 기존 적과 지뢰·낙석 재사용 | L1 방패·도약, L2 방패·자폭, L6 세 종류 시험. 도약·자폭은 양쪽에서 짝으로 접근 | 전투 · 2장 전체 확대, 실기 검증 대기 | #762 독립 검증, CD-BAL §3.27 |
| 장교 / P02 | 미정 | **주변 적 버프 신규 지휘관 속성 방향 채택**; 공격력·이동속도는 후보; 외형 채택, 미구현/assetKey 미등록 | P02 후보, 레벨 미정 | CD-E05 확인: 기존 조합(우군 source 펄스 + stat 상태) + 공통 `targetLabels`로 표현 가능, 원천 유형 그룹 적용([E05-B/C 인수 §6.1](../combat-design/CD-E05-BC-HANDOFF.md#61-foe-board-5-장교주변-적-강화-공통-지원-검토)); CD-E06 상세 계약/등록, G01·서사 배치, AP/U02 납품 | [#321 manifest: officer](../../art-concepts/br-world/c1-p02/manifest.json) |
| 의무병 / P02 | elite:healer | 기존 주변 적 회복 기능 재사용, 외형 채택, assetKey 미등록 | P02 후보, 레벨 미정 | CD-E06 기존 ID 이관 확인, G01·서사 배치, AP/U02 요구 등록 | [#321 manifest: medic](../../art-concepts/br-world/c1-p02/manifest.json) |
| 박격포병 / P02 | elite:cannon | 기존 원거리 예고 범위 공격 재사용, 외형 채택, assetKey 미등록 | P02 후보, 레벨 미정 | CD-E06 기존 ID 이관 확인, G01·서사 배치, AP/U02 요구 등록 | [#321 manifest: mortar](../../art-concepts/br-world/c1-p02/manifest.json) |
| 길 잃은 거인 / P01 | 미정 | 중간보스 외형 채택, 패턴·등록·assetKey 미정 | P01 중간보스 방향 채택, 등장 조건 미정 | CD-E06 보스 프로필/기존 패턴 조합, G01·서사 등장, AP/U02 납품 | [#316 manifest](../../art-concepts/br-world/c1-p01/manifest.json) |
| 설인 / P02 | 미정 | 중간보스 외형 채택, 빙수와 별개, 패턴·등록·assetKey 미정 | P02 중간보스 방향 채택, 등장 조건 미정 | CD-E06 보스 프로필/기존 패턴 조합, G01·서사 등장, AP/U02 납품 | [#321 manifest: yeti](../../art-concepts/br-world/c1-p02/manifest.json) |
| 철거 작업자 / P03 | 미정 | 중간보스 외형 채택, 패턴·등록·assetKey 미정 | P03 중간보스 방향 채택, 등장 조건 미정 | CD-E06 보스 프로필/기존 패턴 조합, G01·서사 등장, AP/U02 납품 | [#319 manifest](../../art-concepts/br-world/c1-p03/manifest.json) |
| 균사 거인 / P04 | 미정 | 중간보스 외형 채택, 패턴·등록·assetKey 미정 | P04 중간보스 후보, 등장 조건 미정 | CD-E06 보스 프로필/기존 패턴 조합, G01·서사 등장, AP/U02 납품 | [P04 manifest: miniboss](../../art-concepts/br-world/c1-p04/manifest.json) |
| 균사 좀비 / P04 | elite:mycelium | 분대 접촉 후 균사 부착·지속 피해: 구현·등록 완료(수치 정본 `assets/catalog/battle-foes.js`), 외형 채택, `battle.foe.mycelium.default` 연결 | **C1 L70 첫 등장, L70~75 버섯 숲만 (2026-12-23 사용자 승인)** | 완료. 수량·비중은 [CD-BAL §3.14](../combat-design/CD-BAL-DESIGN.md) 최종 밸런싱에서 조정 | [P04 manifest: mycelium](../../art-concepts/br-world/c1-p04/manifest.json) |
| 석탄 노동 거인 / P05 | 미정 | 중간보스 외형 채택; 삽으로 석탄 퍼 던지기·내려찍기 후보, 패턴·등록·assetKey 미정 | P05 중간보스 후보, 등장 조건 미정 | CD-E06 보스 프로필/기존 패턴 조합, G01·서사 등장, AP/U02 납품 | [P05 manifest: miniboss](../../art-concepts/br-world/c1-p05/manifest.json) |
| 굴착 좀비 / P05 | elite:mole | 기존 지하 접근·출현 예고·돌출 타격 재사용, 외형 채택, assetKey 미등록 | P05 후보, 레벨 미정 | CD-E06 기존 ID 이관 확인, G01·서사 배치, AP/U02 요구 등록 | [P05 manifest: mole](../../art-concepts/br-world/c1-p05/manifest.json) |
| 악단 지휘자 / P06 | 미정 | 중간보스 외형 채택; 지휘봉 내려찍기·휘두르기 후보, 패턴·등록·assetKey 미정 | P06 후보, 등장 조건 미정 | CD-E06 보스 프로필/기존 패턴 조합, G01·서사 등장, AP/U02 납품 | [P06 manifest: miniboss](../../art-concepts/br-world/c1-p06/manifest.json) |
| 게이트 도둑 / P06 | elite:thief | 기존 미통과 덧셈 게이트 감소 기능 재사용, 외형 채택, assetKey 미등록 | P06 후보, 레벨 미정 | CD-E06 기존 ID 이관 확인, G01·서사 배치, AP/U02 요구 등록 | [P06 manifest: thief](../../art-concepts/br-world/c1-p06/manifest.json) |
| 단단해지는 적 / 미정 | 미정 | **2026-12-28 사용자 제안(후보):** 앞에서 길을 막고 단단해져(방어 유형 변경) 폭발이나 공격을 준비한다. 톱날에 기대는 정도를 줄이려는 것. 엔진은 땅굴 좀비의 `burrow`(잠깐 `building` 방어)로 표현할 수 있다. 외형·ID·assetKey 미정 | 미정 | 기존 적(방패·땅굴)에 붙일지 새 적으로 할지 사용자 결정, 그 뒤 세 판 시범 | #762에서 자폭 좀비에 붙여 본 측정: [CD-BAL §3.27](../combat-design/CD-BAL-DESIGN.md) |

2026-12-12 지역 제작 종료 시점 총 12행(중간보스 6·기존 ID 배치 후보 4·신규 기능 방향 2). [CD-E06 실행 계약](../combat-design/CD-E06-EXECUTION.md)은 최신 §5 전수 인수를 요구하며 237개 기존 인벤토리 행과 별도 관리한다. 기존 작업판의 10행 표기는 작성 시점 스냅샷으로, #327 추가 악단 지휘자·게이트 도둑을 포함한 최신 12행을 C/T가 판정한다. 진행 중인 C/T 소유 파일 및 계약은 아트 총괄이 수정하지 않는다.

### 5.1 담당별 필수 인수 게이트

- CD-E05 적/보스 공통 엔진 담당: 장교의 주변 적 강화 방향을 인수하여 공통 aura/status/modifier 등 기존 조합으로 표현 가능한지 확인한다. 대상 필터(적/자신/보스), 범위, 적용/갱신·이탈/사망 해제, 출처별 중첩·연산, 지속 시간, 결정론 및 검증 항목을 상세 설계로 인계한다. 기존 E05 범위를 무단 확대하거나 임의 값을 확정하지 않는다. 부족한 공통 기능은 명시적 후속 보완 결정으로 기록한다.
- CD-E05 적/보스 공통 엔진 담당: 균사 좀비의 접촉 후 지속 피해를 인수하여 기존 접촉 트리거 및 상태이상/주기 피해 조합으로 표현 가능한지 확인한다. 대상, 출처별 중첩·갱신·해제, 피해 틱, 지속시간, 결정론을 후속 계약으로 이관한다. 사망 시 독 웅덩이와 별개이며 신규 ID·수치·배치는 확정하지 않는다.
- CD-E06 콘텐츠 담당: §5 모든 행을 검토하여 기존 ID 재사용 / 신규 계약·등록 / 보류(사유·담당·다음 게이트)로 명시한다. 신규 기능 방향 채택 건은 누락하거나 단순 외형 후보로 강등하지 않는다. 기존 16종 이관과 신규 승인 범위는 구분한다.
- AR-I-G01~03 및 시나리오 담당: 관련 월드/모드의 §5 항목을 검토하고 배치/보류 및 근거를 기록한다. 배치 후보를 첫 등장 확정으로 간주하지 않는다. 승인 후에만 SCENARIO 및 encounter/catalog를 소유자가 갱신한다.
- AP/U02: 승인된 콘텐츠 요구를 ART-DELIVERY에 수동 등록/연결하고 실제 표시/도트 검증을 수행한다. 제작 manifest의 채택을 READY로 승격하지 않는다.
- 각 게이트의 인수/보류 결과를 해당 소유 원본과 §5에 같은 PR로 반영하고, 승인 원본/PR 링크 및 다음 담당을 남긴다. 결정되지 않은 항목은 삭제하지 않는다. 미결 후보 자체가 기존 엔진 전환 완료를 무조건 막는 것은 아니며, 사용자 승인 신규 방향은 명시적 이관 없이는 누락 처리 금지.

### 5.2 CD-E06-C 전투 인수 (후보 배치·납품 미승인)

실제 정의: [battle-foes.js](../../assets/catalog/battle-foes.js), [C 결과](../combat-design/CD-E06-C-RESULT.md). 모든 신규 assetKey 미등록, G01/서사 배치·AP/U02 납품. CI 및 T 조립/독립검증 전 구현 완료로 승격하지 않는다. 아래 행은 §5 원본/동시 아트 변경을 대체하지 않는다.

| 대상 | 전투 인수 | 실제 ID / 다음 게이트 |
|---|---|---|
| 장교 | 신규 등록: 이동속도 1.25배, 4m, 원천 유형 refresh | bfoe:officer / T, G01, AP/U02 |
| 의무병 | 기존 재사용 | bfoe:healer / G01, AP/U02 |
| 박격포병 | 기존 재사용 | bfoe:cannon / G01, AP/U02 |
| 길 잃은 거인 | 신규 후보 등록 | bboss:mid-lost-giant / G01, AP/U02 |
| 설인 | 신규 후보 등록 | bboss:mid-yeti / G01, AP/U02 |
| 철거 작업자 | 신규 후보 등록 | bboss:mid-demolition / G01, AP/U02 |
| 균사 거인 | 신규 후보 등록 | bboss:mid-mycelium / G01, AP/U02 |
| 균사 좀비 | 신규 등록: 접촉 DoT, group strongest | bfoe:mycelium / T, G01, AP/U02 |
| 석탄 노동 거인 | 신규 후보 등록 | bboss:mid-coal / G01, AP/U02 |
| 굴착 좀비 | 기존 재사용 | bfoe:mole / G01, AP/U02 |
| 악단 지휘자 (#327 후보) | 신규 후보 등록, 아트 PR 머지 확인 후 인수 | bboss:mid-conductor / G01, AP/U02 |
| 게이트 도둑 (#327 후보) | 기존 재사용, 아트 PR 머지 확인 후 인수 | bfoe:thief / G01, AP/U02 |

### 5.3 S1 G01/G03 배치 인수

12행 모두 인수. 현행 배치·D8 시간표 유지, 신규 배치 및 납품 미승인.

| 대상 | 판정 및 다음 게이트 |
|---|---|
| 장교 P02 | bfoe:officer 등록 인수. 2026-12-28 사용자 결정으로 C02 눈보라 기지 L18·22에 한 마리씩 배치 (§5.7). C01·다른 모드는 유지. |
| 균사 좀비 P04 | bfoe:mycelium, C1 L70~75 배치 완료(2026-12-23 사용자 승인). 남은 게이트 없음 |
| 의무병 / 박격포병 / 굴착 좀비 / 게이트 도둑 | 기존 ID 재사용. 2026-12-28 C02 배치 승인 (§5.7); D8 게이트 없는 전선 도둑의 grunt 전환 유지. |
| 길 잃은 거인 / 설인 / 철거 작업자 / 균사 거인 / 석탄 노동 거인 / 악단 지휘자 | §5.2 bboss:mid-* 6종 등록 인수. 일반/정예/대왕 슬롯 대체·추가 배치 보류, ST-03R/서사·총괄 승인 → BR10/AP/U02 |

G02는 도로/아레나의 자기 배치 정책에서 후보 인수. S1의 배치 승인은 아님. [S1 인수](br-c-functional-analysis/AR-G01-G03-HANDOFF.md).

### 5.4 S2 G02 배치 인수

§5/5.2의 12행 및 S1 인수 결과 확인. 현행 도로·정예/대왕 arena 등급 및 변이(도둑·굴착 포함) 배치 유지. 장교·균사 및 중간보스 6종의 새 원정 등장/슬롯 미승인으로 보류. 의무병·박격포·굴착·도둑은 기존 등록·배치 정책만 재사용. SCENARIO/ST-03R 및 총괄 등장 승인 → BR10/AP/U02, 수치는 CD-BAL. [S2 인수](br-c-functional-analysis/AR-G02-HANDOFF.md).

### 5.5 밤 행렬 배치 — 2026-12-22 사용자 결정

중간보스 5종(설인·철거 작업자·균사 거인·석탄 노동 거인·악단 지휘자)을 밤 행렬의 우두머리로 배치한다. 지역은 기존 행렬 표(`guard.raidInfo`)를 따르고 체력은 행렬 표 값을 그대로 쓴다. 길 잃은 거인은 모래 고개 행렬이 없어 정의만 연결한다. 기존 등록·그림을 재사용하며 신규 패턴·원정 배치는 없다.

### 5.6 보스가 데려오는 몸 — 2026-12-22 사용자 결정

얼어붙은 보초(`bfoe:sentry`, 빙수) · 분신(`bfoe:decoy`, 뽀글이) · 밀려오는 벽 / 금 간 벽(`bfoe:wall`, `bfoe:wall-weak`, 와장창) · 불붙은 드럼통(`bfoe:hot-drum`, 화르륵) · 눈덩이(`bfoe:snowball`, 설인과 2장 25판 빙수) · 불붙은 석탄(`bfoe:hot-coal`, 석탄 노동 거인) · 행진 악대(`bfoe:band`, 악단 지휘자)는 보스전에서만 나온다. 길 배치에는 쓰지 않는다. 그림은 기존 방패 좀비(실행 중 얼음 색), 보스 자신, 길의 벽, 드럼통을 재사용한다. 눈덩이·석탄은 `render.js`가 그린다. 악대는 64px 전용 행진·북치기 각 8프레임을 같은 박자 상태에서 전환한다. [제작 정본](../../art-concepts/bg3-sd-roster-v2/engine-pilots/folk-band-review/manifest.json)의 원본과 납품을 사용하며 그림을 불러오기 전 기존 표현으로 대체한다. 길 잃은 거인·철거 작업자·균사 거인은 지역 보스의 몸을 적은 수로 쓰고, 설인·석탄 노동 거인·악단 지휘자는 제 몸을 쓴다(2026-12-23). 규칙과 결과는 [보스 대결](../combat-design/boss-duel-2026-12-22/README.md).

**밀려오는 벽은 물체다 (2026-12-28, v2.157.1):** `bfoe:wall` · `bfoe:wall-weak`는 `targetLabel:'prop'` · `pushable:false`다. 눈덩이 · 불붙은 드럼통 · 불붙은 석탄처럼 대장의 묶기 · 기절 · 밀치기를 받지 않는다. 전에는 이슬의 덩굴이 한 장만 2초 붙잡아 줄이 어긋났고, 빈 칸에서 돌아오던 부대가 늦게 온 벽에 병력의 3분의 1을 잃었다.

### 5.7 C02 기존 적 활용 — 2026-12-28 사용자 결정

이미 전투 정의·도트가 있지만 본편 미등장/희소한 여섯 유형을 C02에 편입한다. 배치 원본은 [C02_FOE_REPLACEMENTS](../../assets/mode/c02-balance.js), 발동·수치 원본은 [battle-foes.js](../../assets/catalog/battle-foes.js). C01·방어·무한·보스·서사/해금은 그대로. 한 판에 기존 일반 적 한 마리(대포는 독침 1~2마리)를 교체하므로 추가 체력·공격력 성장·물량은 없다.

| 지역 | C02 L | 기존 적 활용 | 역할 |
| --- | --- | --- | --- |
| 눈보라 기지 | 18·22 | 지휘 (장교) | 거구 가까이에서 기존 4m 이동속도 25% 지원 |
| 눈보라 기지 / 버섯 숲 | 23·36 | 치유 | 거구 등 앞선 적 회복 |
| 버섯 숲 | 31·33 | 도약 | 웅크림 예고 후 기존 도약 |
| 용암 협곡 | 43·47 | 땅굴 | 기존 잠복·출현 |
| 무너진 도시 | 57·58·61·62·63·67·68 | 대포 | 독침 1~2마리 대체, 총 11마리. 기존 C02 L13의 17마리도 유지 |
| 놀이공원 | 73·79 | 게이트 도둑 | 선택 가능한 낮은 양의 덧셈 칸 앞; 다른 안전한 증원 선택 유지. L79는 기존 졸개 대체 |

거구는 전방을 가로막는 육중한 적으로 유지하고 돌진 패턴은 넣지 않는다. 스킬 발동 조건과 적 개별 고유 행동은 변경하지 않는다. 같은 편성/시드 51쌍으로 비교했을 때 승리 47→47, 별 합계 114→113. L77·82 도둑 후보는 저성장 편성에서 기존 승리 하락이 있어 제외했다. 실제 제품 전투 12판에서 신규 배치 적 출현, 지휘·치유·대포·게이트 감소를 확인했고, 낮은 성장 편성에서 도약/잠복 발동도 확인했다.


**2026-12-28 실제 플레이 수정:** 대포 좀비는 이동 중 전방에 고정 착탄점을 예고하고 포탄·착탄을 표시한다. 기존 반경 2m·지연 1.2초·공격 간격·배치 유지. 전진 예측 시 독침과 같은 0.3 피해 보정을 쓰며 정지·방어 시 기존 피해를 유지한다. L13(17마리) 모루/방울 시험은 기존 ★2/★3 → ★2/★2, 도시 7판 비교는 14쌍 중 1쌍(L63 방울) 추가 패배로 복합 밸런싱 인계. 실제 기기 검증은 대기.

## 6. 적 티어·전술 유형·표적 우선순위 (CD-TARGET, 사용자 승인)

정본은 [battle-foes.js](../../assets/catalog/battle-foes.js)의 tier/tags/targetPriority. 아래는 인수용 색인이다. 티어는 T1 일반, T2 특수, T3 정예, T4 중간보스, T5 정식 보스. 방어 상성·실제 HP와 독립. tags 복수 허용, 우선순위는 0~100 정수(높을수록 우선), 티어와 독립. 아래 점수는 초기값이며 CD-BAL 조정 대상이다. 후보의 등장/아트 승격 아님.

| 실제 ID | 티어 | 우선순위 | 유형 |
|---|---|---:|---|
| bfoe:grunt | T1 | 10 | melee |
| bfoe:runner | T2 | 34 | melee, fast |
| bfoe:brute | T3 | 76 | melee, tank |
| bfoe:spit | T2 | 60 | ranged, area |
| bfoe:toxic | T2 | 37 | melee, area |
| bfoe:split | T2 | 42 | melee, summon |
| bfoe:shield | T3 | 66 | melee, tank |
| bfoe:bomb | T2 | 83 | fast, explosive |
| bfoe:cart | T2 | 81 | melee, explosive |
| bfoe:leap | T2 | 71 | fast, area |
| bfoe:healer | T3 | 89 | support |
| bfoe:thief | T2 | 53 | drain |
| bfoe:firez | T2 | 45 | melee, area |
| bfoe:mole | T3 | 73 | burrow, area |
| bfoe:cannon | T3 | 92 | ranged, area |
| bfoe:ice | T2 | 62 | tank, control |
| bfoe:officer | T3 | 95 | support |
| bfoe:mycelium | T2 | 49 | melee, control |
| bfoe:rolling-drum | T2 | 55 | fast, explosive, obstacle |
| bfoe:sentry | T1 | 11 | melee |
| bfoe:decoy | T2 | 16 | melee |
| bfoe:wall | T2 | 17 | obstacle |
| bfoe:wall-weak | T2 | 14 | obstacle |
| bfoe:hot-drum | T2 | 15 | explosive, obstacle |
| bfoe:snowball | T2 | 19 | obstacle |
| bfoe:hot-coal | T2 | 20 | explosive, obstacle |
| bfoe:band | T1 | 21 | melee |
| bboss:desert | T5 | 85 | tank, melee |
| bboss:snow | T5 | 86 | tank, melee, summon |
| bboss:city | T5 | 87 | tank, melee, area, summon |
| bboss:forest | T5 | 88 | tank, ranged, summon |
| bboss:lava | T5 | 91 | tank, area, ranged |
| bboss:park | T5 | 90 | tank, melee, summon |
| bboss:parade (공원 첫 대면 V01, 이동 둔화) | T5 | 74 | tank, melee |
| bboss:last-parade (공원 결전 V04, 이동 둔화와 연속 공격) | T5 | 100 | tank, melee |
| bboss:grand (무한모드 대왕) | T5 | 75 | tank, melee, summon |
| bboss:mid-lost-giant | T4 | 77 | tank, melee |
| bboss:mid-yeti | T4 | 78 | tank, area, summon |
| bboss:mid-demolition | T4 | 79 | tank, area, summon |
| bboss:mid-mycelium | T4 | 80 | tank, ranged, summon |
| bboss:mid-coal | T4 | 82 | tank, ranged, melee |
| bboss:mid-conductor | T4 | 84 | tank, melee, summon |

파괴 가능한 환경 물체는 적 티어가 아닌 T0 취급, 별도 targetPriority([battle-field.js](../../assets/catalog/battle-field.js)). 점수 없음/분류 없음은 0, 비피격 개체는 후보에서 제외. 현재 모든 등록 적/보스 및 피격 가능 prop 점수는 서로 다름. 같은 개체 종류가 여러 마리인 경우 거리 및 L2 id로 결정론적 동점 처리. highestTier / valueTarget 공통 선택 지원, 기존 highestHp 유지. 동적 상황 점수·AI 모드 UI는 #332 미래 후보.
