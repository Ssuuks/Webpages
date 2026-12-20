# AP-VN-BG 서사 배경 작업표

2026-12-15 · 기준 main `61128373b8c36187a044337495387ae8b0e060f0`

사용자 지시에 따라 월드 채택 시안을 참조해 제작하고 자체 시각 검토 후 제품에 연결했다. 16:9 원본 구도에서 1672×941 WebP로 저장했다. 제품은 중앙 cover 크롭을 사용한다. 생성 PNG 이름은 제작 이력이며 PR에는 변환한 WebP를 보관한다. 마을은 VD04 지도와 초기 천막·후기 전력 복구 상태를 구분한다.

제품 연결 30장, 예비 2장, 기존 배경 1장 재사용. 기존 엔딩 마스크 CG도 유지한다. 장면 내 위치 전환은 원고의 원래 줄 순서로 판정한다. 인연·모닥불·편성 재열람은 기존 읽기 경로에서 배경만 지정한다.

## 고갯마을 진행 단계 (#612)

시점별 전경 비교는 산과 달의 크기·위치, 고갯길과 나무를 고정한다. P02·P05 서사 재생에서는 전경 대신 같은 골목을 눈높이에서 가까이 본다. 집과 우물의 배치는 유지하고, 시간이 지난 건 조명과 사람의 생활 흔적으로 보여 준다. 전경 비교본은 [변경 전 커밋](https://github.com/Ssuuks/Webpages/commit/11aeca32543267c4c844e01c95a44a53e109ae7f)에 보존한다. 월드 원정지의 외곽 초소 배경과 마을 정착 상태는 별개다. 아래는 서사 화면의 아트 구분이며 시설 제공이나 게임 단계 신설을 뜻하지 않는다.

| 시점 | 화면에서 달라지는 것 | 사용할 배경과 범위 |
|---|---|---|
| P01 첫 정착 | 임시 천막과 짐, 이제 마련되는 생활 터 | [새벽 야영지](../../assets/town/story-p01-dawn.webp) 및 기존 초기 배경 유지 |
| P02 첫 방어 · 전력 복구 전 | 수리한 상설 집·국밥집, 우물, 등불. 전깃불·후기 시설은 없음 | [전력 복구 전 골목 야경](../../assets/town/story-p02-settled-village-night.webp)을 `raid_form` 전체 및 그 장면의 CG 예비 배경에 연결 |
| P05 전력 복구 뒤 · C1 후반 | 같은 마을 창과 광장에 전깃불이 들어옴 | [같은 골목의 점등 뒤 야경](../../assets/town/story-p05-electrified-village-night.webp)을 `dawn1_5` 및 P06 고갯마을 야경이 확정된 컷에 연결 |

P02 낮과 P03~P05 전력 복구 전의 다른 야경 장면은 별도 검토 대상. 현재 동작·시점·공용 참조는 그대로 둔다.

| 월드 | 장소 | 참조 시안 | 생성 파일 | 제품 파일 | 연결된 장면 ID | 상태 | 후속 |
|---|---|---|---|---|---|---|---|
| P01 | 새벽 임시 야영지 | `squad/art-concepts/br-world/c1-p01/sand-pass-key-visual-v01.webp` | `exec-8d5881bb-caa1-4fc6-ba74-e20da1667430.png` | [story-p01-dawn.webp](../../assets/town/story-p01-dawn.webp) | `dawn1_1` | 연결 | 플레이 후 필요 시 |
| P01 | 고개 보건소 | `squad/art-concepts/br-world/c1-p01/sand-pass-key-visual-v01.webp` | `exec-b025dfe3-cacf-4d4c-9bb5-f5b6c0818125.png` | [story-p01-infirmary.webp](../../assets/town/story-p01-infirmary.webp) | `br_infirmary_approach`, `br_bori_discover`, `join_bori` | 연결 | 플레이 후 필요 시 |
| P01 | 황토 고갯길과 반복 표지판 | `squad/art-concepts/br-world/c1-p01/sand-pass-key-visual-v01.webp` | `exec-a241b299-cae2-4ef0-8d52-ad7c637bfcf5.png` | [story-p01-pass.webp](../../assets/town/story-p01-pass.webp) | `join_mungchi`, `br_infirmary_approach` | 연결 | 플레이 후 필요 시 |
| P01 | 휴게소 내부 | `squad/art-concepts/br-world/c1-p01/sand-pass-key-visual-v01.webp` | `exec-1b046701-8283-4edc-8e04-4eb4b8105cd5.png` | [story-p01-rest-interior.webp](../../assets/town/story-p01-rest-interior.webp) | `join_fox` | 연결 | 플레이 후 필요 시 |
| P01 | 무너진 휴게소 외부 | `squad/art-concepts/br-world/c1-p01/sand-pass-key-visual-v01.webp` | `exec-9999fbbf-043c-4feb-bb87-62de1dd5254a.png` | [story-p01-rest-stop.webp](../../assets/town/story-p01-rest-stop.webp) | `br_fox_discover`, `join_fox` | 연결 | 플레이 후 필요 시 |
| P01 | 오래된 셔틀 정류장 | `squad/art-concepts/br-world/c1-p01/sand-pass-key-visual-v01.webp` | `exec-658d2f87-0aa3-48cf-a9c1-3b3ecc555cda.png` | [story-p01-shuttle.webp](../../assets/town/story-p01-shuttle.webp) | `br_urak_standoff`, `dawn1_1` | 연결 | 플레이 후 필요 시 |
| P02 | 통신실 | `squad/art-concepts/br-world/c1-p02/outpost-concept-v01.png` | `exec-f0bafb21-f36f-4786-a9a5-c510fff79b08.png` | [story-p02-comms.webp](../../assets/town/story-p02-comms.webp) | `br_penguin_discover`, `join_penguin`, `dawn1_2` | 연결 | 플레이 후 필요 시 |
| P02 | 해방 후 기지 새벽 | `squad/art-concepts/br-world/c1-p02/outpost-concept-v01.png` | `exec-18a133df-f8b7-43be-a895-15d5f90068f1.png` | [story-p02-dawn.webp](../../assets/town/story-p02-dawn.webp) | `dawn1_2` | 연결 | 플레이 후 필요 시 |
| P02 | 눈보라 기지 외곽 | `squad/art-concepts/br-world/c1-p02/outpost-concept-v01.png` | `exec-cf528850-c179-4339-b245-fef802e95632.png` | [story-p02-outskirts.webp](../../assets/town/story-p02-outskirts.webp) | `dawn1_2` | 연결 | 플레이 후 필요 시 |
| P02 | 기지 경계탑 | `squad/art-concepts/br-world/c1-p02/outpost-concept-v01.png` | `exec-9fa4220f-4cec-4715-851a-b144be8be01a.png` | [story-p02-watchtower.webp](../../assets/town/story-p02-watchtower.webp) | `join_nabi` | 연결 | 플레이 후 필요 시 |
| P03 | 문서 보관실 | `squad/art-concepts/br-world/c1-p03/city-key-visual-v01.webp` | `exec-07ef179e-16e8-4ff3-afc3-e904edfbb7ed.png` | [story-p03-archive.webp](../../assets/town/story-p03-archive.webp) | `dawn1_3` | 연결 | 플레이 후 필요 시 |
| P03 | 새로 지은 집 | `squad/art-concepts/br-world/c1-p03/city-key-visual-v01.webp` | `exec-c9f638ea-7487-47cf-a8c7-c61725d33e43.png` | [story-p03-home.webp](../../assets/town/story-p03-home.webp) | `br_p03_houses` | 연결 | 플레이 후 필요 시 |
| P03 | 본사 사무실 | `squad/art-concepts/br-world/c1-p03/city-key-visual-v01.webp` | `exec-207002ec-2953-4cd4-be0b-659bca8bf28a.png` | [story-p03-office.webp](../../assets/town/story-p03-office.webp) | `join_cat` | 연결 | 플레이 후 필요 시 |
| P03 | 다시 열린 길 | `squad/art-concepts/br-world/c1-p03/city-key-visual-v01.webp` | `exec-8710a4a9-4f67-46e4-b48c-3b459b0c7a43.png` | [story-p03-open-road.webp](../../assets/town/story-p03-open-road.webp) | `dawn1_3` | 연결 | 플레이 후 필요 시 |
| P03 | 막힌 도시 거리 | `squad/art-concepts/br-world/c1-p03/city-key-visual-v01.webp` | `exec-f2e50bf2-05cc-4a6c-af02-c8e4d1369f85.png` | [story-p03-street.webp](../../assets/town/story-p03-street.webp) | `br_p03_open_road` | 연결 | 플레이 후 필요 시 |
| P04 | 깊은 침식 공터 | `squad/art-concepts/br-world/c1-p04/mushroom-forest-keyvisual-v01.png` | `exec-40628e80-f7f3-4308-8bc5-dfa524629cb7.png` | [story-p04-deep.webp](../../assets/town/story-p04-deep.webp) | `narrative-scene:br_p04_forest_entry` | 연결 | 플레이 후 필요 시 |
| P04 | 버섯 숲길 | `squad/art-concepts/br-world/c1-p04/mushroom-forest-keyvisual-v01.png` | `exec-f0d477f8-d176-4055-b5ee-8d057e3c860d.png` | [story-p04-forest.webp](../../assets/town/story-p04-forest.webp) | `narrative-scene:br_p04_forest_entry` | 연결 | 플레이 후 필요 시 |
| P04 | 숲속 추모비 | `squad/art-concepts/br-world/c1-p04/mushroom-forest-keyvisual-v01.png` | `exec-ee8a98d8-6d14-4de7-b044-e27a9c787315.png` | [story-p04-memorial.webp](../../assets/town/story-p04-memorial.webp) | `join_sprite`, `dawn1_4` | 연결 | 플레이 후 필요 시 |
| P05 | 발전소 제어실 | `squad/art-concepts/br-world/c1-p05/steelworks-keyvisual-v01.webp` | `exec-1bac3f5a-abbd-4e3d-ac23-df178f9ae45e.png` | [story-p05-control.webp](../../assets/town/story-p05-control.webp) | `dawn1_5` | 연결 | 플레이 후 필요 시 |
| P05 | 발전소 내부 | `squad/art-concepts/br-world/c1-p05/steelworks-keyvisual-v01.webp` | `exec-ee1ebe8b-5d96-4b33-a2bd-3a9606d8db82.png` | [story-p05-plant.webp](../../assets/town/story-p05-plant.webp) | `dawn1_5` | 연결 | 플레이 후 필요 시 |
| P05 | 용암 협곡 산업시설 외곽 | `squad/art-concepts/br-world/c1-p05/steelworks-keyvisual-v01.webp` | `exec-e3926456-6029-494d-88d3-1325bb91ee69.png` | [story-p05-valley.webp](../../assets/town/story-p05-valley.webp) | `join_newt` | 연결 | 플레이 후 필요 시 |
| P05 | 영차의 작업장 | `squad/art-concepts/br-world/c1-p05/steelworks-keyvisual-v01.webp` | `exec-26c7c444-0a78-405c-9ade-f1b2418c4f8b.png` | [story-p05-workshop.webp](../../assets/town/story-p05-workshop.webp) | `join_newt` | 연결 | 플레이 후 필요 시 |
| P06 | 놀이공원 입구와 매표소 | `squad/art-concepts/br-world/c1-p06/midnight-park-keyvisual-v01.webp` | `exec-6455960d-dbb1-4f0d-935f-636ba74ab110.png` | [story-p06-entrance.webp](../../assets/town/story-p06-entrance.webp) | `dawn1_5`, `join_puppy`, `br_p06_park_entry` | 연결 | 플레이 후 필요 시 |
| P06 | 퍼레이드 이동 구역 | `squad/art-concepts/br-world/c1-p06/midnight-park-keyvisual-v01.webp` | `exec-f8ad00bf-4c81-4aa9-a86b-36bd31ad18af.png` | [story-p06-parade.webp](../../art-concepts/ap-vn-bg/reserve/story-p06-parade.webp) | 없음 | 예비 · 장면 없음 | 실제 퍼레이드 장면 추가 시 |
| P06 | 야간 중심 광장 | `squad/art-concepts/br-world/c1-p06/midnight-park-keyvisual-v01.webp` | `exec-08f9faa7-961d-4017-bb5f-eef663193c45.png` | [story-p06-plaza.webp](../../assets/town/story-p06-plaza.webp) | `br_p06_empty_costume` | 연결 | 플레이 후 필요 시 |
| P06 | 해방 이후 놀이공원 | `squad/art-concepts/br-world/c1-p06/midnight-park-keyvisual-v01.webp` | `exec-59138d6a-fe9c-4ea8-8993-ceb62f958811.png` | [story-p06-reopened.webp](../../assets/town/story-p06-reopened.webp) | `ending1` | 연결 | 플레이 후 필요 시 |
| P06 | 공연장과 무대 | `squad/art-concepts/br-world/c1-p06/midnight-park-keyvisual-v01.webp` | `exec-377ad727-3ed9-4158-aa54-94247795e7e8.png` | [story-p06-stage.webp](../../art-concepts/ap-vn-bg/reserve/story-p06-stage.webp) | 없음 | 예비 · 장면 없음 | 실제 무대 장면 추가 시 |
| BG07 | 모닥불 | `squad/assets/vd04/base.webp` | `exec-cb105374-c372-4174-bf6b-3a5078a00b61.png` | [story-town-campfire.webp](../../assets/town/story-town-campfire.webp) | `confession`, `camp-excerpt` | 연결 | 플레이 후 필요 시 |
| BG07 | 초기 본부 천막 내부 | `squad/assets/vd04/base.webp` | `exec-bea40daf-2d69-4b8c-8332-1e8a2a9be186.png` | [story-town-hq.webp](../../assets/town/story-town-hq.webp) | `동료 이야기 재열람` | 연결 | 플레이 후 필요 시 |
| BG07 | 기존 공용 마을 야경 | `squad/assets/vd04/base.webp` | `exec-66a27eec-a5fd-4027-b16c-749183e6f52c.png` | [story-town-lit.webp](../../assets/town/story-town-lit.webp) | 일부 구 장면의 기존 참조 유지 | 제한 유지 | P05 점등과 P06 확정 야경은 위 동일 시점 판으로 분리 |
| BG07 | 초기 마을 야경 | `squad/assets/vd04/base.webp` | `exec-d671e871-c6af-4d00-b803-1a63183724de.png` | [story-town-night.webp](../../assets/town/story-town-night.webp) | `narrative-scene:br_p05_volcano_entry` | 연결 | P02 첫 방어는 위 정착 마을 야경으로 분리 |
| BG07 | 초기 마을 광장 | `squad/assets/vd04/base.webp` | `exec-6a61b29b-38d4-4bbc-957a-e22d9cc2ecd4.png` | [story-town-plaza.webp](../../assets/town/story-town-plaza.webp) | `dawn1_1`, `br_p02_chief`, `narrative-scene:br_p03_city_entry`, `bond-excerpt` | 연결 | 플레이 후 필요 시 |

기존 `story-camp.webp`는 프롤로그에 재사용한다. 지휘관 첫 발화와 잡음의 의도적 암전은 유지한다. 공연장·퍼레이드 예비본은 실제 해당 장소의 원고가 생길 때 연결한다. C2와 미승인 원고는 제외했다.

검증 범위는 파일·캐시·장면 매핑 및 9:16 중앙 크롭 이미지 확인이다. 관련 Node 시험을 실행했다. 로컬 브라우저 실험실은 접속 정책으로 확인하지 못했으며 모바일 실기기 검수는 남아 있다.
