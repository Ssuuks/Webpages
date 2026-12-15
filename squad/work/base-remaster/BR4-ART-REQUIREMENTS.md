# BR4 아트 요구사항 수동 등록·개발 납품 운영

> **공통 부대 문장:** [디자인 정본](../../art-concepts/common-emblem/README.md) 적용. 문장이 필요한 신규/수정 아트는 정식·약식 용도 및 원본 참조 규칙을 따른다. 기존 채택/제품 상태는 변경하지 않는다.

[서사 단일 진입점](BR4-NARRATIVE-INDEX.md) · [#242 납품 계약](ART-HANDOFF-CONTRACT.md) · [#242 스키마](ART-HANDOFF-SCHEMA.json) · [공용 authoring manifest](../../art-concepts/ART-DELIVERY.json).

이 문서는 #242의 4단계 공급 계약을 사용한다. 별도의 schema/자동 요구 추출/생성 요구 색인을 만들지 않는다. 이 PR은 #242 선행 머지 이후 유효하다. 기존 cast cue와 SCENARIO는 원문이며 자동으로 제작 수요가 되지 않는다.

## 1. 단계별 소유권

| 단계 | 담당 | 원본/변경 |
|---|---|---|
| Demand | 서사 전담·총괄(장면), 게임 설계(기능) | 공용 ART-DELIVERY.json의 demands. 필요한 시각 슬롯만 직접 작성/수정. |
| Production | 아트 전담 | 기존 A1/A2/A3/전투 제작 manifest에 후보·파일·제작·검수 기록. |
| Delivery | 아트 총괄 | 공용 ART-DELIVERY.json의 assets 및 bindings, demands.status. 제작 후보 중 채택/대체를 연결. |
| Runtime | 개발 compiler | 승인 binding만 자동 변환. 개발 모델은 필요한 metadata 행만 조회, 이미지 원본 직접 열람 금지. |

공용 manifest는 하나지만 필드별 소유권을 지킨다. 서사 PR은 기존 assets/bindings와 타 owner 요구를 보존한다. 아트는 임의로 요구 의미/공개 조건을 변경하지 않는다. 필요 변경은 서사/설계와 협의. 같은 파일 충돌 시 demandId/assetId/assetKey 단위로 병합하며 다른 담당의 변경을 덮지 않는다. 사용자만 머지.

## 2. 요구사항 등록 (서사 작업 시)

- 필요한 CG, 대화 초상/표정·복장, 전신, 배경·소품·보스·전투/시설/아이콘·VFX를 선별. 공용 이미지 재사용 가능하면 동일 assetKey를 참조하고 refs를 추가; 단순 대사/지문/모든 606 cue를 기계적으로 요구 등록하지 않는다.
- #242 schema의 demandId, assetKey, scope(V0~3), priority(P0~2), required, kind, subjectId, refs, owner, status, notes 사용. notes에는 원하는 이미지 내용(인물/표정/행동/복장/구도/소품/배경), 쓰임, 공개 금기, 목표 비율/규격이 확정된 경우 그 값, 기존 이미지/대체 후보를 명시한다. 정확한 픽셀/프레임을 모르면 미정이라고 쓰고 가짜 숫자를 넣지 않는다. refs에는 실제 원고 경로/sceneID/월드/기능을 기록한다.
- REQUESTED는 시각 슬롯 검토·조달 요청이지 신규 이미지 승인/채택이 아니다. HOLD는 원고/공개/필수성 등 미결. required는 필요한 표현의 해결 여부이며 독립 CG 제작 의무가 아니다. 기존 자산/승인 대체 가능. 필수성·우선순위 초안은 총괄과 검토. 승인된 스토리/해금 자체를 바꾸지 않는다.
- 월드/캐릭터 상세 작성·수정 PR에서 관련 demand를 직접 추가·수정하고, 변경/퇴역 ID와 영향받는 기존 binding을 기록한다. 기존 채택의 원고 정합이 바뀌면 HOLD 및 아트 재검수 요청. 신규 메인 CG는 전체 시나리오 승인 후 제작하는 기존 정책 유지; 승인된 슬라이스에 기존 에셋/승인 대체 공급 가능.

## 3. 확보 후 개발 납품

아트 총괄은 원본/후보 등록만으로 READY를 표시하지 않는다. #242 계약과 schema 그대로 실제 assetId, sourceRef, file(path/mime/bytes/width/height/sha256/gitBlobSha), semantic(무엇인지·인물/표정/복장/자세/방향/상태 등), render(fit/cropRect/anchor/focalPoint/textSafeArea/worldSize/layer/alpha/filter 등 해당 유형), animation(frames rect/anchor/duration 및 clips 순서/loop/pose), review(실물 검수·최신 출처·사용자 채택 증거)를 채운다. 한 assetId는 여러 논리 슬롯에 재사용 가능. bindings에서 demandId+assetKey와 채택 assetId 또는 승인 fallback 및 visibilityRef를 연결한 뒤 READY(또는 승인된 생략)로 변경한다. 의미/프레임/규격/공개/검수 누락은 HOLD. 아트의 표시 영역과 엔진 충돌·공격 타이밍은 구분한다. 실제 제품 적용 증거는 개발 담당 별도 기록.

## 4. 초기 등록 및 종료

초기 manifest는 C1-P01~04 시작/종료 CG, 11인 기본 초상, 주요 환경·소품·전투 시각 슬롯, 선별 인연 CG 후보, 후반 미결 슬롯으로 구성한다. 모든 등록은 초기 검토용이며 신규 제작/사용자 채택을 확정하지 않는다. 인연 후보의 우선순위·필수성은 일괄 확정하지 않고 HOLD로 두어 총괄이 최신 cue 및 기존 55장면 재고와 함께 재검수한다. #232 P05 미머지 상세는 등록하지 않았다. C1-P05~06/C2 및 보스·NPC·공통 기능·전체 표정/전투 원형 등은 담당자가 집필·설계와 함께 보완한다. 자동 추출 폐기, 기존 제작 manifest/이미지/원고 변경 없음.

S-DONE 전에 각 월드 및 캐릭터별 필요한 시각 표현의 누락·공개·필수/선택을 검토하고 미결 인계. A-DONE은 #242의 실제 파일 또는 승인 대체·검수·채택 기준. 초기 demands 숫자는 제작 수량이나 완결률이 아니다. 개발은 승인된 해당 슬라이스의 납품 정보만 소비한다. schema 및 교차 검증 도구는 별도 구현/실행 필요.

## 2026-12-15 VN 표정 5종 사용자 결정
[AP-VN-EXPR 공통 규격](VN-EXPRESSION-STANDARD.md)을 표정 제작·납품·서사 매핑의 정본으로 적용한다. normal/happy/sad/serious/signature(개성 미소; 인물별 명시 트리거). 11인 55 슬롯, normal 기존 채택 Clean 재사용, 신규 최대 44종; 얼굴만 수정. 모호하면 normal, 기존 대사·공개 가드 유지. 이전 수량 추정·추가 표정 의무를 대체한다. 파일·검수·binding 없는 항목은 완료가 아니다.
