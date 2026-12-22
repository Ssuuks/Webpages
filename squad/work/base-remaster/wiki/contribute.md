# 숫자부대 · 위키 갱신과 검증

[조회 시작점](index.md). 질문에 맞는 분류의 안내 노트(`guide/`) → 객체별 노트 또는 해당 소유 원본 순서로 읽는다. 한 안내 노트에서 모든 링크를 수집하거나 본문을 복제하지 않는다. 안내 노트와 생성 색인은 승인·데이터 원본을 대체하지 않는다.

## 데이터는 한 곳에서만 고친다

| 질문 | 지금 읽을 원본 | 조회표의 의미 |
| --- | --- | --- |
| 인물이 어떤 장면에 나오는가? | [공개 연결 대장](../narrative-intake.json)과 [제품 장면 카탈로그](../../../assets/catalog/narrative-product.js) | C1 지역이 명시된 제품 장면의 화자·배우만 센다. 조건부 장면 포함. 최초 등장, 합류·소유·현재 해금 상태와는 별개다. 근거 없음은 미등장 확정이 아니다. |
| V3에서 대장은 무엇으로 성장하나? | [현행 성장 코드](../../../assets/battle/growth.js) · [영웅의 정의와 역할](engine.md#v3-영웅의-정의와-역할) | 생성된 개별 노트·조회표·Bases의 유형은 대장 기본 공격 성장 기준이다. 전열/후열, 영구 강화, 지원, 합류나 서사 역할과 별개다. |
| 전열인가, 후열인가? | [전투 카탈로그](../../../assets/catalog/battle-allies.js) | 대장 기본 전투 배치. 지원 슬롯, 미편성, 스테이지에서 얻는 시점과는 별개다. |
| 전용 무기·공구 그림이 있는가? | [개별 장비 외형 목록](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md) | 별도 개별 장비 참조가 등록됐는지다. 글러브·몽키스패너 포함. 미등록은 무장·공격이 없다는 뜻이 아니다. |
| SD가 승인됐고 HD3에도 연결됐는가? | [SD 승인 입력 manifest](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/manifest.json), [HD3 제품 등록 코드](../../../assets/pix/bg3-source.js) | SD는 도트 제작 입력 승인, HD3는 제품 등록 여부다. 미등록은 아트 미제작이나 영웅 출시 확정이 아니다. |

## 훈련소 설명 관리

[훈련소 편성표](heroes-index.md#훈련소-편성)에서 영웅별 목록과 상세 설명을 확인한다. 게임과 위키는 [공통 설명 모듈](../../../assets/training-guide.js)을 사용한다. [전투 카탈로그](../../../assets/catalog/battle-allies.js)가 전투 행동·효과·충전 시간, [성장 규칙](../../../assets/battle/growth.js)이 성장 유형·주기·상한, [동료 목록](../../../assets/roster.js)이 표시 명칭·지원 성급 환산을 관리한다. 화면에는 실제 대장 레벨과 지원 성급을 적용하고 위키 예시는 대장 Lv.1과 지원 ★1로 고정한다.

영웅 추가나 스킬 변경 시 원본과 공통 설명을 먼저 고친다. 아래 절차로 위키를 재생성하고 목록 두 줄·상세 수치·게임 반영을 함께 확인한다. 화면별로 문구를 복사하거나 생성된 영웅 문서를 직접 고치지 않는다.

## 갱신 규칙

1. GitHub PR에서 변경 권한이 있는 소유 원본을 먼저 고친다. 후보·미확정은 승인물과 별개로 기록한다. C02의 승인 원고는 제품/검수 공용 빌드의 입력이다. [C02 생성·실행](objects/systems/vn-engine.md)에서 원고·생성 데이터·발동 조건을 구분한다.
2. 영웅 속성·ID 또는 C01 서사 장면·화자·배우가 달라지면([공개 연결 대장](../narrative-intake.json)과 [제품 카탈로그](../../../assets/catalog/narrative-product.js) 포함) 같은 PR에서 저장소 루트 기준 <code>node squad/tools/build-obsidian-wiki.mjs</code>로 영웅 노트와 GitHub 표를 재생성한다. YAML 값과 결과 표를 직접 수정하거나 다른 원본을 만들지 않는다.
3. <code>node squad/tools/build-obsidian-wiki.mjs --check</code>와 <code>node squad/tools/build-obsidian-combat-wiki.mjs --check</code>로 조회 자료를 검증한다. 적·보스 원본 변경 시 두 번째 명령의 --check를 빼고 재생성한다. 새 항목은 고유 ID, 원본 경로, 상태 근거를 명시한다. 해석이 다르면 둘을 합치지 말고 각 원본과 증거를 연결한다. 공개 제한은 유지한다. C02 현재 제품 장면/별도 후보를 구분한다.

새 문서를 추가하거나 이름을 바꿀 땐 문서 경로를 Git에 먼저 스테이징한 뒤 <code>node squad/tools/build-obsidian-directory.mjs</code>로 전체 분류를 갱신한다. 같은 명령에 --check를 붙여 트리 누락·중복을 검사한다. 분류 기준이 애매해도 원본을 옮기거나 상태를 정하지 않는다.

[위키 단위 검사](../../../tests/ar-obsidian-wiki/unit.mjs)는 생성물 외에도 위키 상대 경로, C01 보스 배치표와 서사 ID 목록의 현재 일치 여부를 확인한다. 수동 표·장면 목록이 실패하면 관련 원본을 읽어 표를 갱신한다. 이 검사는 외부 URL·본문 정합·실제 플레이를 판정하지 않는다.

특수병 원화·실사용 연결은 [ART-DELIVERY의 `specialArt`](../../../art-concepts/ART-DELIVERY.json)에서만 바꾼다. <code>python squad/tools/build-cage-heads.py</code>가 머리 PNG·런타임 등록부·[이 위키의 표](art.md)를 함께 갱신한다. <code>--check</code>로 원본/파생 해시와 생성물의 일치를 확인한다.

첫 화면 아트와 정식 부대마크는 ART-DELIVERY의 `brandArt`에서만 고친다. 새 이미지나 이동한 이미지는 Git에 먼저 스테이징한 뒤 <code>node squad/tools/build-product-image-wiki.mjs</code>로 화면용 CSS와 전체 파일 색인을 함께 갱신한다. <code>--check</code>는 등록된 이미지의 해시·제품 내보내기 목록·LLM Wiki 색인을 대조한다. 디자인 채택만으로 런타임에 넣지 않는다.

합류 정지컷·모션을 바꿀 때는 ART-DELIVERY의 `characterJoinArt`에서 동료 ID를 고치고 <code>node squad/tools/build-join-art.mjs</code>로 합류 레지스트리를 생성한 뒤, 이미지 위키 생성명령을 실행한다. 아직 공개되지 않은 원본을 이 절차로 자동 승격하지 않는다.

## 서사 변경 시 사건과 인물도 함께 갱신한다

[서사 정합 · 사건과 인물 상태](narrative-continuity.md)에서 해당 사건 ID와 캐릭터를 확인한다. 같은 PR에서 **발화·행적 / 사건 전후 인지·관계·직책 / 등장·실제 소유·열람·합류 확인 / 공개하지 않을 정보**를 갱신하고, 그 상태를 전제하는 후속 본편·인연·일상도 대조한다. 원고와 제품이 다르면 원본을 임의로 통일하지 말고 편차와 결정 조건을 기록한다. 배치와 발동은 intake·카탈로그와 실제 호출 코드, 배경과 세계관은 소유 원고가 원천이다.

## 이미지 변경 순서

1. [아트 조회판](art.md)과 [전체 파일 TSV](image-inventory.tsv)에서 `product.*` ID와 `runtime_source`를 찾는다. `current:`는 현행 제품 매핑일 뿐 새 아트 승인이 아니다. 기존 납품 승인·캐릭터 합류·병과 연결은 해당 원천 기록을 재사용한다.
2. 같은 슬롯의 이미지 교체는 ID를 유지한다. 같은 파일을 다른 화면에서 써도 새 복사본을 만들지 않는다. 원화·시안·검수본은 제품 노출이 승인되지 않았다면 조회용으로만 남긴다.
3. 파일 추가·교체 또는 이동 시 해당 파일을 Git에 스테이징하고, 파일 경로를 움직였다면 오프라인·배포 목록과 필요 시 기존 생성기를 함께 갱신한다. `node squad/tools/build-product-image-wiki.mjs` 후 `--check`를 실행한다. 제품 파일에 ID가 빠지거나, ID가 미등록 파일을 읽으면 실패한다.
4. UI로 연결할 때 JS는 `productImage(id)`, CSS는 생성된 `--product-…`를 쓴다. VN 표정처럼 별도의 기존 승인 원천에서 이미 생성되는 바인딩은 그 소유 생성기를 유지한다. 표준 PWA 아이콘처럼 브라우저가 JS 없이 직접 읽는 경로는 파일 배포 바인딩과 함께 검증한다.

## 확대할 범위

이 묶음은 영웅 11인·적/보스 전투 등록과 개발·엔진 길잡이를 다룬다. 보스 개별 원고부터 제품까지 이어 보는 사례는 우락이부터다. 다음 조회도 기존 원본을 기준으로 하나씩 붙이며, 세부 수정 및 승인은 원본 담당 PR에 남긴다.

| 다음 조회 | 연결할 기존 원본 | 기본 검색·검수 |
| --- | --- | --- |
| 적·보스의 개별 원고와 지역 연결 | [적 작업판](../FOE-BOARD.md), [전투 적 카탈로그](../../../assets/catalog/battle-foes.js), [보스 원고](../bosses/) | 전투 ID·형태·지역, 설정과 실제 등장 구분. |
| 스테이지·장면·선택 이벤트 | [시나리오](../../../lore/SCENARIO.md), [공개 연결 대장](../narrative-intake.json), [제품 카탈로그](../../../assets/catalog/narrative-product.js) | 장면 ID·지역·조건·화자; 원고만 있음·제품에 있음·조건부를 구분. |
| 이미지·도트·배경·VFX | [ART-DELIVERY](../../../art-concepts/ART-DELIVERY.json), [아트 운영](../ART-PIPELINE.md), [HD3 네이티브 등록](../../../assets/pix/bg3-native-roster.js) | 제작 입력 승인·납품 승인·제품 등록을 별도 조건으로 조회. |
| 전투 데이터와 육성·해금 | [전투 카탈로그](../../../assets/catalog/), [성장·해금 정책](../BR4-CONTENT-PROGRESSION.md) | 스킬·상태·장비·수치·해금 원본으로 이동. 설계 후보와 실행 데이터 구분. |

범용 관계는 ‘등장 장면’, ‘아트 참조’, ‘전투 정의’, ‘해금 조건’, ‘판단 근거’를 기본으로 한다. 링크가 닿지 않는 ID, 잘못된 분류·승인 승격, 재생성 불일치는 검수 실패로 취급한다. 전역 그래프보다 항목 주변 링크와 조회표를 먼저 쓴다.

## 제품 객체 갱신

- `node squad/tools/build-obsidian-objects.mjs`는 실제 카탈로그에서 무기·탄종·특수병·챕터·P·지역·시설·마을 객체를 다시 만든다. `--check`는 원본과 바이트 비교한다.
- [시스템 객체](objects/systems/index.md)는 소유 코드와 실제 구현 상태를 연결한다. 범위를 바꾸면 해당 시스템 페이지와 관련 객체의 링크를 함께 확인한다.
- 신규 객체는 안정 ID, 별칭, 원본 경로, 관련 객체 및 인덱스 링크를 둔다. 서사 원고/실제 수치는 소유 파일 하나만 변경한다. 후보 PR은 제품 확정 용어로 적지 않는다.
- `node --test squad/tests/ar-obsidian-wiki/unit.mjs`로 생성 드리프트, UID 중복, 링크, 기존 이미지·문서 인덱스를 검사한다.

- `node squad/tools/build-obsidian-narrative-links.mjs`는 기존 본편/인연/일상 조회표의 카탈로그 줄, 원고 줄, 조건, 프레임·표시 키·집계를 갱신한다. 기존 장면 행을 보존하며 새 장면의 연결 행이 빠지면 실패한다. `--check`로 재생성 필요 여부를 확인한다.
