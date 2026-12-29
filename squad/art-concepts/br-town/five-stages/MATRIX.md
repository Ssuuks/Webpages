# 모래 고개 · 공간과 장면

[정본 안내](README.md) · [원고](../../../lore/SCENARIO.md) · [시설 위치와 #719 이후 키](../../../work/product-design/AP-VN-BG.md) · [실제 장면별 배경 목록](scenes.tsv)

`town-`을 생략한 영문 키는 [현행 VN 파일](../../../assets/town/) 이름에서 `story-town-`과 확장자를 뺀 것이다. 장면 ID에서는 `narrative-scene:`을 생략했다. **굵은 글씨**는 제작 대상. 열의 시기는 미술 검토용이고, 선택·인연 장면은 실제 열람 시점이 달라질 수 있어 최초 장면의 상황을 따른다. 시간대가 명시되지 않은 경우 그림의 광원에 맞춘 제안이다.

| 공간 · 위치 | 발전 단계 · 시간 | 실제 사용 장면과 현재 키 | 후보 또는 재사용 기준 |
|---|---|---|---|
| 첫 빈터 · 우물 | V1 이전→첫날 낮·밤 | p01_settlement · first-site / first-night | #719의 빨래와 우물 유지. 아직 지어지지 않은 본부를 넣지 않는다. |
| 임시 취사장 · 광장 가장자리 | V1 아침 | c1p02_ep0 첫 부분, c1p01_town_soup, c1p02_town_bell, br_p03_city_entry · soup | **soup**. 산이 보여야 한다. 솥·밥상은 남기고 포장길·전구·완성 상가는 뺀다. 기지로 넘어가는 컷은 제외. |
| 공동 마당 · 중앙 | V1 낮 | br_p02_roof · plaza | **yard**. 지붕이 모자라는 시기라 목재와 흙마당을 둔다. #719 이후 VN에는 천막 금지. |
| 모닥불과 어귀 | V1 밤 | raid_form · night → plaza, c1p02_town_lamp · night | **fire**. 횃불과 모닥불만. 행렬 CG는 유지. L24 감시탑·L33 종탑·L35 조명등은 L95와 독립. |
| 훈련 마당 · 본부 아래 | V1 낮 → V2~V4 낮·해질녘 | c1p02_nabi_training, c1p02_town_crater · training / br_fox_bond_05 · training-dusk | **range**. 초기에는 과녁과 흙바닥이 핵심. 후기는 기존 야외 장애물과 #719·BG12의 역광 사용. |
| 감시 초소 · 외곽 | V1 후기 노을 | c1p02_town_high_place, br_nabi_daily_08 · watch | 마을에서 가장 높은 자리. 전망과 망원경을 살린다. 눈보라 기지 초소와 구분. |
| 보건소 입구 · 광장 동쪽 | V2 낮 | c1_unlock_medic · plaza | **clinic**. 수비대원이 다친 팔을 감추는 장소는 보건소 앞. 지붕과 의료 표식, 문을 상단에 둔다. |
| 보건소 · 광장 오른쪽 | V1~V4 낮 | c1p01_town_clinic, c1p04_infirmary_after, dawn2_2 · infirmary / br_bori_bond_02 · infirmary-window | 침대 위 몬스터 그림이 원고 단서라 #719 유지. 커튼이 시기 차를 가린다. 초반 타일과 전등은 검토 필요. L66은 침대와 바닥을 언급하므로 실내 유지. 방어 의무실과 별개. |
| 주거 골목 · 아래 테라스 | V2 자재 확보 직후 낮 | c1p03_ep2 · lit → p03-home, c1p03_ep3 / c1p03_ep7 · lit | **lane**. 새 지붕과 국밥집. 창문을 여닫는 집 안은 기존 p03-home. |
| 국밥집 앞 · 골목 | V2 저녁 정전 → 복구한 밤 | br_p05_volcano_entry · lit → night / dawn1_5, ending1 · lit | **outage**. 불이 꺼진 뒤에만 사용. 복구 뒤는 기존 lit 창과 전등을 유지. 마지막 의자 CG는 그대로 둔다. |
| 작전본부 · 왼쪽 상단 | V2 낮 → V3·V4 낮 | br_cat_bond_03 · hq / c02p06_slot2, c2_unlock_dispatch, c02p06_slot3, c02p05_depart · hq | **office**. 이른 회의에는 컨테이너 본부와 종이 배식표. 후기에는 현행 현대식 회의실. |
| 본부 통신 별실 | V2~V4 실내 | br_penguin_daily_10·14·15·16·20 · comms | 흐린 작은 창과 무전기 유지. 마을 방송 부스와 구분. |
| 정비고 · 서비스 도로 | V2 낮 → V3·V4 낮 | c1p05_ep3, c1p05_ep3_l15, br_newt_bond_02 · workshop / br_eutteum_progress_c2_05 · workshop | **garage**. 비어 있던 창고의 첫 작업대. 후기에는 전용 차량 정비고 외관 재사용. |
| 광장 · 벤치와 불자리 | V2 복구 후~V4 낮·밤 | br_mungchi_bond_02 · plaza-open, br_bori_bond_05 · plaza-bench, c02p03_kong · plaza / confession, c02p06_haru · campfire / chief56 · plaza | 전구를 쓸 수 있는 시기. 인연 CG 앞뒤 시점 보존. 추모비는 아직 없다. |
| 주거 · 약초 테라스 | V2~V4 실내·낮 | br_mungchi_bond_05, br_fox_bond_02 · dorm / br_cat_bond_04, br_sprite_daily_01 · herb | 공동 숙소의 흐린 창과 정원 재사용. 설산으로 이식하지 않는다. |
| 공동 식당 · 방송 부스 | V3~V4 낮·밤 | c02p01_meal · dining / br_click_pair_penguin_01 · broadcast | 급식 장면과 주민 방송을 분리. 딸깍 정착 전 방송실 선공개 금지. |
| 시장 · 굽이 | V3~V4 낮 | c02p04_half, c02p05_guest · market | L43의 쇳조각 거래부터 기존 거래대. |
| 성문 · 마을 어귀 | V4 낮 | c02p04_evidence · plaza | **gate**. 발전소 귀환 뒤 기록을 펼칠 곳. 성문과 감시탑을 위쪽에, 인물은 게임에 맡긴다. |
| 연구 별실 · 정비고 옆 | V4 낮 | c2_unlock_lab · lab | 현행 온실형 작업대. 연구소 전 장면에는 일반 정비고 사용. |
| 숲에서 광장으로 | V3 숲 → V5 낮 | c02p03_memorial · p04-memorial, br_sprite_bond_04 · p04-memorial-clean / ending2 · memorial | 숲의 41인과 광장 이장 시점을 분리. 기존 이장 컷 보존. **square**는 이장 이후의 같은 둥근 비석과 생활 광장. 이름을 노출하지 않는다. |
| 생활 거리 | V5 엔딩 뒤 | SCENARIO C2-P06 선택 마을 후일담 · 국밥집 | 신규 장면 ID를 가정하지 않는다. **diner**. 모루의 솥과 나무 밥상을 현대식 동네 식당에 남기는 미배정 후보. c02p01_meal은 화면 가림 시험에만 사용. |

[전체 장면표](scenes.tsv)는 기준 커밋의 `appCatalog.list('narrative-scene')`와 `catalogScenePresentation`에서 마을·새집·숲 추모비 배경을 읽은 검수용 스냅숏이다. 같은 장면 안에서도 장소가 바뀌므로 프레임 번호(1부터)를 묶었다. CG의 뒤쪽 배경도 포함한다. 2장 관련 항목은 후반 통합 시점에 갱신했다. 제품은 이 파일을 읽지 않는다.
