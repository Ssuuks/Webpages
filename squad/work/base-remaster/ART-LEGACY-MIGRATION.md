# 기존 아트 데이터 이관 — BR4/BR-C

기준 main `bf6066eb336309d48741e37386410db613526a69`. #242/#243의 Demand→Production→Delivery→Runtime 계약을 따른다. 이관 대상은 기존 아트·표시 메타데이터이며 플레이어 저장/기존 런타임 호환 이행이 아니다.

## 결과와 소유권

[ART-LEGACY-MIGRATION.json](../../art-concepts/ART-LEGACY-MIGRATION.json)은 **일회성 이관 대기열**이다. 정본을 추가하거나 신규 demand를 자동 생성하지 않는다. 기존 제작 manifest와 원본 파일을 그대로 두고 검증 기준 SHA, 안정적인 rendition assetId(path + blob prefix), 실제 파일 위치/기록된 치수·해시/의미/프레임/기존 적용 이력 및 결손을 묶었다. 새 게임에서 사용할 최종 파일/슬롯은 [ART-DELIVERY.json](../../art-concepts/ART-DELIVERY.json)의 승인 assets/bindings만 소유한다. 아트 총괄이 선택한 행을 #242 schema 형식으로 보완·등록하고, 큐의 원본은 비교 증거로 남긴다. 후보 대기열을 매 집필 PR에서 갱신하지 않는다.

- 이미지 파일 446 (A1 93, remaster 328, art-src/town 9, assets/town 16). 경로·Git blob·바이트 일치 446/446. 기록된 SHA-256 306, 치수 256. 실제 파일 bytes/hash/header 재검증 29(기존 마을/초상/CG 16 + B02 13), 나머지는 이전 manifest 증거 및 Git tree 비교이며 실제 픽셀 재검수 아님.
- A1 인연 55개 원본/후보/재사용 연결. 최신 원고 blob과 차이 55/55; 외형·장면·공개 재검수 필요, 자동 폐기/재생성 아님. moru(art)↔fox(actor) 명시.
- v13 37개 그룹, 리마스터 배치 manifest 71개(버전별 포함), 배치 파일 record 159개(9개 GIF는 참고용 프리뷰). B02 normal/rage 시트 12장/132 frame rect, 명시된 grid/cell/mapping과 치수가 일치하는 추가 배치 record 61건에 rect 파생(중복 시트/버전 포함, 독립 채택 수 아님).
- 마을 아틀라스 92개 슬롯의 crop rect/기존 표시 크기, 구 초상 9인 192×192 crop 및 마을 72×96, 구 CG 6종과 게이트 crop. 기존 세계 단위를 신규 worldSize로 임의 변환하지 않음. 코드 내장 전투/표시 소스 19개 경로와 blob을 기록; 실제 raster export는 미실행.
- 기존 수동 demand 88개 중 24개에 직접 또는 기존 ID 기반 후보 연결. 후보 연결은 승인 binding이 아니다. 나머지 64개는 수동 대조/신규 필요성 판단. 실제 Delivery assets/bindings 0, 원고/요구사항/제작 원본 및 제품 코드 변경 없음.

## 우선 승격 절차

1. V0부터 필요한 demandId/assetKey 조회. A1 기본 초상/전투·마을 자산의 기존 재사용 후보를 우선 확인한다. 생산 후보와 실제 기존 사용본을 구분한다.
2. 필요한 rendition의 실제 파일과 sourceRef, 내용(semantic), 크기/해시, crop/anchor/fit/layer/worldSize, frame rect/clip/재생시간을 확인한다. 표시 좌표와 피해/충돌은 분리. 미확정은 HOLD, 임의 값 금지.
3. 최신 원고와 외형·공개 검수, 실제 화면/크롭 증거 및 사용자 채택 근거 확보 후 #242 schema에 맞춰 assets/bindings를 등록하고 demand를 READY로 변경. 승인 대체는 별도. 기존 코드의 적용/시트 파일 존재는 새 제품 채택이 아니다.
4. 이후 신규 요구사항은 서사/설계 담당이 demands에 직접 등록; 아트 총괄이 실제 납품 metadata를 지속 업데이트한다. 신규 registry는 승인 delivery만 자동 컴파일.

## 메타데이터 조회와 검증

```sh
node squad/work/base-remaster/inspect-design-data.mjs legacy-art-links --match assetKey=portrait.mungchi.default.neutral
node squad/work/base-remaster/inspect-design-data.mjs legacy-art-files --match assetId=<assetId>
node squad/work/base-remaster/inspect-design-data.mjs delivery-bindings --match assetKey=<assetKey>
node squad/work/base-remaster/audit-legacy-art-migration.mjs
node squad/work/base-remaster/audit-legacy-art-migration.mjs --fill
```

audit은 pin된 원본 Git 객체로 bytes/Git blob/SHA-256/PNG·WebP·JPEG 헤더 치수를 계산한다. --fill은 기술 메타데이터만 큐에 기록하고 승인/바인딩/요구사항/실제 이미지 변경 없음. sourceCommit이 로컬 Git에 없으면 해당 commit fetch가 필요하다. 헤더 검사는 실제 디코드/alpha/시각 검수를 대신하지 않는다. 현재 이 CLI 전체 실행·CI는 미수행이며 위 29개는 GitHub 연결 도구에서 파일 bytes를 직접 계산한 별도 증거다.
