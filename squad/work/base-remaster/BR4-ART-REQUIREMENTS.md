# BR4 아트 요구사항 인계 계약

[서사 단일 진입점](BR4-NARRATIVE-INDEX.md) · [생성 색인](BR4-ART-REQUIREMENTS.json) · [아트 운영](ART-PIPELINE.md) · [실제 작업판](../../art-concepts/br-character/ART-DIRECTOR-BOARD.md).

서사는 시각 경험/장면/공개 제약을 소유한다. 아트 총괄은 기존 파일 대조, 필수 P0/P1 또는 선택 P2 판정, 재사용/수정/신규/대체, 실제 assetID, 담당/검수/채택을 실제 manifest 및 작업판에 기록한다. 제품 적용은 BR-C 별도. 요구행은 이미지 수가 아니며 모든 cue/인연에 신규 그림을 강제하지 않는다. 신규 메인 CG 제작은 전체 시나리오 승인 뒤.

## 기록
SCENARIO의 관련 원문 바로 다음 줄에 HTML 주석 ART_REQ를 기록한다(표의 행은 동일 줄 끝, 여러 태그 가능). 원문을 독립 복제하지 않는다.

```md
종료 CG: 인물과 행동, 배경, 공개 제한을 원문에서 정의한다.
<!-- ART_REQ {"id":"ART-C1-P03-END","world":"C1-P03","track":"A2","kind":"CG","state":"baseline","reuse":"기존 우선","focus":"종료 CG"} -->
```

- 안정 요구 ID는 런타임 sceneID가 아니다. world=C1/C2-P01~06, track=A1/A2/A3, kind=CG/portrait/npc_visual/event_visual/ending_visual/environment/environment_prop/environment_variant/prop/facility/boss_fx/combat_asset 등. focus는 같은 원문에서 대상 구분만.
- state: baseline=현 원고의 시각 의도(필수 제작 확정 아님), review=선별 검토, hold=미결/공개/상세 승인 대기. priority/production은 미배정으로 생성하며 실제 판정은 아트 manifest. 요구와 에셋은 다대다 연결 가능.
- cast 장면은 기존 cue/placement/condition/requiredSeen/owner 자동 추출. 개인 인연 bond_visual, 그 외 cg_review 또는 performance_cue. A1/A2는 초기 라우팅 후보, 총괄이 재배분. reference_only/hold를 승인으로 승격하지 않는다.
- 대표 외형·공통 표정·보스/NPC·배경·시설·총기/특수병/게이트/효과도 월드의 실제 시각 요구를 기록하고 태그한다. 원고에 없는 항목을 추론으로 승인하지 않는다. 시작/종료 각 1컷 기본, 신규 CG 강제 아님.
- 등장인물/표정·행동/복장·소품/배경/구도/공개/대체 연출을 필요한 만큼 원문에 기록. 공개는 SCENARIO와 인물 원본 우선. 태그 삭제/ID 변경 시 퇴역 이유와 영향받는 실제 에셋을 PR에 기록. 원고 변경 시 기존 채택 아트 재검수.

## 생성 및 검증
```sh
node squad/work/base-remaster/build-art-requirements.mjs
node squad/work/base-remaster/build-art-requirements.mjs --check
```
생성 파일 직접 수정 금지. 원고/cast 수정 PR에서 재생성 및 --check; 기존 콘텐츠 색인도 기존 계약대로. 출처 blob/줄, 중복 ID, 태그 형식, 12월드 개요 및 cast cue 검증. 색인 충돌은 원본 병합 후 재생성. 기계 검증은 의미/공개/필수성 완결 증명이 아니다.

## 종료 인계
S-DONE 전에 12월드 각각 메인 시작/종료·사건·보스·배경/소품/전투·시설·인물 요구의 누락 및 공개를 사람 검토. 상세 미집필·hold 해소 또는 명시적 이연 승인. partial_requirements는 등록 여부이며 완결률 아님. 초기 등록은 C1-P01~04 주요 요구 및 후반 상세 미결 일부, 전체 cast cue. P05 #232 및 후속 원고는 해당 PR에서 추가. 비동료/보스 외형·공통 전투 원형·A3 재고는 아직 전수 확정 아님. S-DONE 인계에 필수/선택·재사용 후보·결손·영향 ID 포함. A-DONE은 실제 승인 파일 또는 승인 대체 및 검수 증거로 판단.
