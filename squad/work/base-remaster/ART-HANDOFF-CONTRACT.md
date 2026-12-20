# BR-C — 아트 → 개발 납품 Manifest 계약 (제안, 2026-12-11)

기준 main b25896f0d316d5d6124b6dedb7988c81e626f4d9. [ART-PIPELINE](ART-PIPELINE.md)의 제작/채택 책임과 [BR-C ENGINE CONTRACT](BR-C-ENGINE-CONTRACT.md), [설계 입력 DIP-09](BR-C-DESIGN-INPUTS.md)의 개발 모델 이미지 직접 열람 금지 정책을 연결한다. 본 문서 및 [납품 스키마](ART-HANDOFF-SCHEMA.json)는 아트 총괄과 개발 총괄의 승인 대상이다. 실제 채택/제작 완료/제품 적용을 선언하지 않는다.

## 1. 단일 원본과 공급 구조

기존 제작 manifest를 폐기하거나 후보 그림을 재등록하지 않는다. 다음은 논리적 데이터 구분이며 파일을 4벌 수동 작성하는 것이 아니다.

| 데이터 | 소유자/원본 | 개발 사용 |
|---|---|---|
| Demand: 장면/기능별 시각 요구 | 서사·게임 설계 원본의 sceneID/actorId/stage/feature + 아트 총괄의 납품 요구 행 | 필수/선택, 적용 슬라이스, 필요한 표현·대체 계약 |
| Production: 후보 파일/제작·검수 | A1/A2/A3/전투 아트별 기존 manifest | 총괄의 재고·선별. 개발 모델은 필요한 metadata만 조회 |
| Delivery: 채택된 파일 및 논리 슬롯 바인딩 | 아트 총괄 단일 소유, 아래 schema | 채택/승인 근거, 실제 파일, 표시·프레임, scene/actor/role 연결, fallback |
| Runtime registry: 생성 결과 | 개발 compiler(자동 생성) | 논리 assetKey → 배포 URI/해시/표시·프레임 정보 및 승인 visibilityRef. 후보/원본/Drive/검수 노트 미포함 |

권장 delivery 위치: `squad/art-concepts/ART-DELIVERY.json` (총괄만 작성; 이번 PR에서는 실제 빈 승인 manifest를 만들지 않음). 아트 전담은 하위 제작 manifest 및 슬롯별 제안을 제출; 총괄이 승인/채택을 인수하여 delivery를 갱신한다. 납품 행은 기존 후보 manifest의 경로·record 식별자/commit을 참조한다. 치수·해시는 도구 검증으로 가져오고 서로 다른 수치를 수동 복제하지 않는다. 서사 변경의 공개 조건은 원본에서 수정, delivery에는 승인된 조건의 참조만 둔다.

## 2. 실제 현행 재고와 GAP (metadata only)

| 원본 | 확인된 내용 | 추가 요구 |
|---|---|---|
| art-concepts/br-character/manifest.json (v2) | 93 이미지, 11인, 55 bondScenes. Git tree 경로/blob/바이트 93/93 일치, dimensions/sha256 기록 93/93. assetId 0/93; 승인 채택 0, 적용 0. scene sourceCastBlobSha 55/55가 현행 cast와 다름 | stable assetId, actorId/표정/복장/pose/크롭/anchor, 실제 최신 장면 검수 및 채택, 대체 연결 |
| art-concepts/remaster/MANIFEST.json | v13 원본 아카이브 8개/추출 파일 목록 192개 | 실제 실행에 채택할 자산과 파일/시트 연결. 아카이브 재고=제품 납품 아님 |
| art-concepts/remaster/v13/manifest.json | 37개 배열 record, source/grid/frames/expected_order/alpha/bounds/scale 등 | 표준 frame rect/anchor/animation 이름과 의미, 최종 채택 및 제품 소스 locator |
| art-concepts/remaster/batches/B02/manifest.json | 보스 원본 poseOrder 12, cell108×108, grid, 파일별 SHA; implemented-awaiting-independent-verification | normal/rage 등 variant, 실제 적용본 연결, 독립 검수 증거 |
| assets/townart.js | ATLAS 2048×1215, rect+world size 데이터 | 기존 atlas·crop을 추출하여 assetKey/좌표계/anchor·레이어 규격 연결 |
| assets/settlementart.js | 9인 초상 slot, townCastTile 72×96, 구 SCENE_ART 6개 | 11인/현재 장면 계약; 구 scene 매핑 자동 채택 금지 |
| assets/pix/* | 기존 전투의 시트·픽셀/RLE 및 raster 모듈 | 그림 데이터 직접 열람 없이 검증 도구가 export/hash 및 rect/pose/anchor 추출, 실제 runtime 적용본만 등록 |
| A2/A3 | 지정 신규 br-event-cg/br-background/br-town 경로의 통합 delivery 미발견(현재 tree 기준) | 승인 장면 및 환경 요구 기반 작업판/납품 행 연결; 기존 story/town/regions 후보 재사용 감사 |

A1 인연 커버리지: 추천9, 대안5, 초상+지문 재사용안14, 미제작27. 55장면 모두 별도 CG 의무 아님. moru(아트) ↔ fox(현행 cast/actor) 매핑은 명시적으로 선언하고 파일명으로 추론 금지. 원고 SHA 변경은 재검토 사유이며 시각 오류나 재생성 필요를 입증하지 않는다. 실물 픽셀/해시 재계산, 승인 여부 신규 판정 없음.

## 3. 납품 manifest의 공통 필드

| 필드 | 필수 내용/이유 |
|---|---|
| schemaVersion, sourceCommit | 스키마 및 검수 기준 SHA |
| assetId | 실제 변환/납품 rendition의 고유 ID. 파일을 교체하면 새 version/ID, 논리 슬롯 ID와 분리 |
| assetKey | 안정적인 사용 슬롯. 예 portrait.fox.default.neutral / battle.foe.basic.walk / scene.<sceneID>.cg.main. 코드에서 파일명 직접 참조 금지 |
| category, owner | portrait / cg / background / sprite / atlas / icon / vfx / ui / font / audio; A1/A2/A3/combat 등 책임 |
| sourceRef | 기존 manifest path, recordId, commit. 후보·원본 출처 추적 |
| file | 실제 repo path, mime, bytes, sha256, gitBlobSha, 이미지 width/height |
| semantic | actorId/subjectId, variant, expression, outfit, pose, facing, level, region 등 해당 유형만 필수; 미정은 null 또는 생략 |
| render | fit, cropRect, anchor, worldSize, layer, alpha, filter 등 적용 형태에 따라 필요한 값. 좌표·단위 명시 |
| animation | rect/anchor/durationMs 및 clip sequence, loop/once, 방향·pose 및 frame order; frame grid만 있어서는 부족 |
| review | artReview 상태·evidence ref, adoption 상태·승인 근거, reviewedSourceRef; 후보/채택/제품 적용 분리 |
| demandId, scope, priority | 필요한 논리 슬롯, V0~V3, P0/P1/P2, sceneId/actorId/feature 참조 |
| binding | demandId → 채택 assetId 또는 승인 fallback, visibilityRef; 1개 슬롯의 최종 선택 한 개 |
| fallback | 승인된 neutral/배경+지문/실루엣/placeholder/생략. 공개 가드를 동일하게 적용, 미승인 그림으로 자동 대체 금지 |

좌표: image rect는 원본 좌상단 기준 정수 px [x,y,w,h], anchor는 해당 rect 내 정규화 [0..1] (0,0 좌상단, 0.5,1 발 위치), worldSize는 신규 renderer에서 합의한 명시 단위(월드 m 또는 UI CSS px). crop/fit은 화면 비율 별 검수. pixel art nearest, 일러스트 linear 기본 후보. frame rect 및 clip duration은 metadata로 넘기며 실제 발사/피격/충돌/공격 timing은 전투 엔진 규칙이 소유한다. 아트의 anchor와 시각 범위는 충돌 hitbox를 자동 결정하지 않는다.

## 4. 유형별 반드시 받을 것

| 유형 | 필수 표시 metadata | 예시 및 주의 |
|---|---|---|
| 대화 초상 | actorId, expression, outfit, cropRect, anchor, fit, alpha | 표정 미존재 시 승인 neutral, 지휘관 비식별 |
| 전신/컷인 | actorId, pose, outfit, cropRect/anchor, alpha, fit, safe crop | 스킬 컷인/합류/도감 별 슬롯, 공개 전 캐릭터/키트 힌트 차단 |
| CG | sceneId, shot/slot, aspect ratio(치수 파생), fit, focalPoint, textSafeArea(해당 시) | 원고 장면 하나에 여러 shot 가능, 독립 CG 없는 장면은 승인 대체 |
| 배경 | regionId/sceneId/phase, fit, focalPoint, textSafeArea, tiling/parallax 필요한 경우 | 6지역 및 C2 변형, 공용 실내/마을 |
| 전투 sprite | subjectId, pose/variant/facing, frame rect, anchor, worldSize, clip duration, loop, filter | 일반/고급 적, 보스 normal/rage, 영웅·특수병·장애물·총기 |
| 시설/마을 sprite/atlas | facilityId/propId, tier/level/state, frame rect, anchor, worldSize, layer, 방향·동선 접점 | 8시설×Lv1~3, active/broken 표현, 4외형 단계 후보 |
| 아이콘/UI/VFX | subjectId/role, rect, anchor, alpha/filter, size, animation(필요 시) | 총기3·탄종8·특수병4·방어 병과5·시설8 및 서비스/상태, 유물 등 |
| 폰트/음향(별도 전담) | source path 또는 생성 코드 symbol/commit, 사용 cue, format/metrics/loop 등 | 기존 audio.js/music.js 생성음은 code reuse 계약; 무리하게 PNG manifest로 통합하지 않음 |

음향/폰트의 생성 코드/라이선스 등 별도 계약은 개발/오디오 전담이 유지하며 외부 파일만 공통 registry로 연결 가능. 시각 슬롯과 오디오 cue의 이름만 명확히 합의한다.

## 5. 슬라이스별 우선 납품 (수량/제작 할당 아님)

| 슬라이스 | P0/P1 필요한 assetKey 묶음 | 승인/대체 |
|---|---|---|
| V0 P01 L1/L2 | 프롤로그 배경/CG 또는 승인 대체, 뭉치 대화 초상/표정 및 합류·전투 모습/스킬 cue, 병력/총알/게이트 +−× 및 적/보스·경고·도로/배경, 결과/HUD/버튼 | 기존 승인 제품 자산에서 재사용 우선; 현재 프롤로그·L1/L2 원고에 맞는 binding 확인. 마을 전체/나머지 10인 불필요 |
| V1 P01 마을 | 모루/보리의 등장/합류/의료 및 초상·전투 소유에 맞춘 sprite, P01 후속 적·기믹·상자, 마을 기본 외형/우물·국밥집·보건소·NPC/서비스 UI | 정확한 승인 L5/L10/L15 및 별50 조건, 장면별 대체 |
| V2 방어 | P02 경보/수비대/촌장·방어선, 시설/병과/장비 sprite·아이콘, 방어 VFX, 나비/방울 및 눈보라 기지, 승인 해금 범위 | 전체 8시설을 V2에 선해금하지 않음; 이후 레벨/파손 표시 contract 확보 |
| V3 본편 | 승인 12월드, 11인, 보스/CG/지역·환경·생활/인연, 전 성장/연구/시설/무한모드·엔딩 | 실제 story/feature 승인과 연동; 미승인 DLC/반전·후반 캐릭터 선공개 금지 |

원고 전체 완료를 기다리지 않아도 해당 슬라이스의 승인된 asset 또는 승인 대체로 구현 가능(최신 BR-C 게이트). A-DONE 및 전체 출시에는 전체 필수 슬롯 해소, 실제 모바일/화면 검증 필요. 제작 수량을 고정 KPI로 삼지 않는다.

## 6. 예시: 채워야 할 행 (설명용, 실채택 아님)

```json
{
  "demandId": "v0.portrait.mungchi.neutral",
  "assetKey": "portrait.mungchi.default.neutral",
  "scope": "V0",
  "priority": "P0",
  "required": true,
  "kind": "portrait",
  "subjectId": "mungchi",
  "refs": ["actor:mungchi", "scene:join_mungchi"],
  "owner": "A1",
  "status": "HOLD"
}
```

위는 논리적인 납품 요구 예시다. 실제 파일/해시/채택 근거를 아트 총괄이 제공하기 전 binding은 HOLD. 같은 assetId가 여러 논리 슬롯에 승인 재사용될 수 있다. `ART-HANDOFF-SCHEMA.json`은 authoring delivery의 기본 형태, JSON schema로 표현하지 못하는 교차 검증은 §7에서 수행한다. 개발 모델은 해당 슬롯/asset 행만 읽는다.

## 7. 검증과 인수 기준

1. tool-only 파일 존재, bytes/Git blob/sha256 및 실제 dimension/alpha/rect 범위 검증; 개발 모델은 결과 JSON만 읽음. 아트 담당은 실제 시각/외형/장면/프레임/모바일 crop 검수 evidence.
2. unique assetId/demandId/assetKey(binding), 참조 일치, 승인 상태/evidence, sourceCommit 및 reviewedSourceRef 확인. source 변경은 owner 재검토. 후보나 구 제품 적용 상태를 새 제품 채택으로 자동 승격하지 않음.
3. animation sequence는 등록 frame만, duration>0, anchor/fit/worldSize 단위 검증. 필수 variant/pose/facing은 요구 원본 기준 coverage. 필요한 경우 승인 fallback과 대체 가드 검증.
4. 현재 승인 원고의 visibilityRef만 참조; 조건 없음은 명시 public 승인. 후보, HOLD, 미승인 장면/파일은 runtime 제외. fallback 순환/스포일러 우회 금지. 파일 배포 자체를 비밀보장으로 주장하지 않음.
5. 선택 슬롯 누락은 승인된 생략/대체, 필수 슬롯 미해소는 해당 슬라이스 release HOLD. fixture 전용 파일은 release 제외. catalog digest/생성 check, 동일 assetId/URI 재현. 생성 registry에는 실제 표시 정보/배포 경로만 넣고 원본 Drive/후보/제작 기록 제외.
6. 기존 제품의 actual applied와 신규 제품 applied는 별개. 신규 적용은 엔진 총괄이 exact build + 화면/테스트 evidence로 기록(아트 채택/제작 manifest 상태 자동 변경 금지).

현재 수행한 것은 실제 Git tree와 metadata 대조, schema/납품 계약 제안뿐. compiler/audit 도구 추가·실행, 신규 이미지 제작·채택·픽셀 검수 및 제품 변경 없음. 스키마와 delivery 경로·필수 슬롯 범위는 두 총괄의 승인 후 확정.

## 8. 아트 총괄 인계 프롬프트

> 최신 main의 ART-PIPELINE, 본 계약 및 schema, 기존 A1/A2/A3/전투 manifest, 승인 원고/성장 정책을 확인한다. 현재 후보·원본은 유지하고 V0 우선으로 실제 필요한 논리 슬롯을 등록한다. 기존 제품 그래픽을 먼저 감사하여 재사용/변환/신규/승인 대체/HOLD로 분류한다. 실제 파일의 치수·해시·프레임/anchor·표정/복장/공개 조건/sceneID 및 채택 증거를 delivery에 연결한다. moru↔fox 등 ID는 명시. 채택 미결은 HOLD로 기록하고 사용자 결정이 필요한 항목만 제시한다. 신규 제작 전 승인 원고와 필요 컷을 확인. 개발 모델에는 manifest와 검증 요약만 공급하며 이미지 원본/갤러리/대량 픽셀 데이터를 넘기지 않는다. 다른 트랙 원본과 제품 코드를 수정하지 않고 독립 PR 제출. V0 필수 슬롯의 채택 또는 승인 대체부터 완료한 뒤 V1~3로 확장한다.


### 현재 제품 이미지 파일의 공용 ID

`ART-DELIVERY.runtimeImages`는 기존 제품 파일에 붙인 고정 ID다. `delivery:`, `brand:`, `join:`, `special:`은 이미 소유자가 있는 파일 기록을 가리킨다. `current:`는 현행 배포 파일의 경로만 고정하며 READY/APPROVED 근거가 아니다. 하나의 제품 파일을 여러 곳에서 쓸 때 파일 ID·경로를 복제하지 말고 기존 ID를 참조한다. 생성 JS·CSS·Wiki 색인은 편집하지 않는다. 등록·대조·생성은 [위키 갱신 절차](wiki/contribute.md#이미지-변경-순서)를 따른다.
