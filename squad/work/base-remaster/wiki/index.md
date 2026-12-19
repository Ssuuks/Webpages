# 숫자부대 · 설정과 제품 데이터 연결 지도

이 폴더는 **조회용**이다. 기존 원고·승인 매니페스트·전투 카탈로그를 대체하지 않는다. Obsidian에서 저장소 루트를 보관함으로 열고 이 문서부터 시작한다. GitHub에서도 일반 Markdown 링크로 탐색할 수 있다. Obsidian 내장 Bases만 쓰며, Dataview·별도 DB·유료 Sync가 필요 없다.

- **영웅 11인:** [Obsidian 필터 표](heroes.base) · [GitHub 표](heroes-index.md). C01 제품 서사 등장, 전열/후열, 전용 무기·공구 원화, SD 승인과 HD3 미등록을 각각 볼 수 있다.
- **보스 교차 탐색 시범:** [우락이: 설정 → C01 장면 → 아트 → 전투](urak.md). C02 상세 초안은 여기서 확정 사실로 옮기지 않는다.

## 데이터는 한 곳에서만 고친다

| 질문 | 지금 읽을 원본 | 조회표의 의미 |
| --- | --- | --- |
| 인물이 어떤 장면에 나오는가? | [공개 연결 대장](../narrative-intake.json)과 [제품 장면 카탈로그](../../../assets/catalog/narrative-product.js) | C1 지역이 명시된 제품 장면의 화자·배우만 센다. 조건부 장면 포함. 최초 등장, 합류·소유·현재 해금 상태와는 별개다. 근거 없음은 미등장 확정이 아니다. |
| 전열인가, 후열인가? | [전투 카탈로그](../../../assets/catalog/battle-allies.js) | 대장 기본 전투 배치. 지원 슬롯, 미편성, 스테이지에서 얻는 시점과는 별개다. |
| 전용 무기·공구 그림이 있는가? | [개별 장비 외형 목록](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md) | 별도 개별 장비 참조가 등록됐는지다. 글러브·몽키스패너 포함. 미등록은 무장·공격이 없다는 뜻이 아니다. |
| SD가 승인됐고 HD3에도 연결됐는가? | [SD 승인 입력 manifest](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/manifest.json), [HD3 제품 등록 코드](../../../assets/pix/bg3-source.js) | SD는 도트 제작 입력 승인, HD3는 제품 등록 여부다. 미등록은 아트 미제작이나 영웅 출시 확정이 아니다. |

## 갱신 규칙

1. GitHub PR에서 변경 권한이 있는 소유 원본을 먼저 고친다. 후보·미확정은 승인물과 별개로 기록한다. 특히 [시나리오](../../../lore/SCENARIO.md)의 C02 R05는 집필 초안이며 제품 장면 소스가 아니다.
2. 영웅 속성 원본이나 ID가 바뀌면 같은 PR에서 저장소 루트 기준 <code>node squad/tools/build-obsidian-wiki.mjs</code>로 영웅 노트와 GitHub 표를 재생성한다. YAML 값과 결과 표를 직접 수정하거나 다른 원본을 만들지 않는다.
3. <code>node squad/tools/build-obsidian-wiki.mjs --check</code>로 파생본 일치를 확인한다. 새 항목은 고유 ID, 원본 경로, 상태 근거를 명시한다. 해석이 다르면 둘을 합치지 말고 각 원본과 증거를 연결한다. C02 초안 및 인간형 공개 제한은 유지한다.

## 확대할 범위

이 첫 묶음은 영웅 11인과 보스 한 사례다. 다음 조회도 기존 원본을 기준으로 하나씩 붙이며, 세부 수정 및 승인은 원본 담당 PR에 남긴다.

| 다음 조회 | 연결할 기존 원본 | 기본 검색·검수 |
| --- | --- | --- |
| 적·보스 | [적 작업판](../FOE-BOARD.md), [전투 적 카탈로그](../../../assets/catalog/battle-foes.js), [보스 원고](../bosses/) | 전투 ID·형태·지역, 설정과 실제 등장 구분. |
| 스테이지·장면·선택 이벤트 | [시나리오](../../../lore/SCENARIO.md), [공개 연결 대장](../narrative-intake.json), [제품 카탈로그](../../../assets/catalog/narrative-product.js) | 장면 ID·지역·조건·화자; 원고만 있음·제품에 있음·조건부를 구분. |
| 이미지·도트·배경·VFX | [ART-DELIVERY](../../../art-concepts/ART-DELIVERY.json), [아트 운영](../ART-PIPELINE.md), [HD3 네이티브 등록](../../../assets/pix/bg3-native-roster.js) | 제작 입력 승인·납품 승인·제품 등록을 별도 조건으로 조회. |
| 전투 데이터와 육성·해금 | [전투 카탈로그](../../../assets/catalog/), [성장·해금 정책](../BR4-CONTENT-PROGRESSION.md) | 스킬·상태·장비·수치·해금 원본으로 이동. 설계 후보와 실행 데이터 구분. |

범용 관계는 ‘등장 장면’, ‘아트 참조’, ‘전투 정의’, ‘해금 조건’, ‘판단 근거’를 기본으로 한다. 링크가 닿지 않는 ID, 잘못된 분류·승인 승격, 재생성 불일치는 검수 실패로 취급한다. 전역 그래프보다 항목 주변 링크와 조회표를 먼저 쓴다.
