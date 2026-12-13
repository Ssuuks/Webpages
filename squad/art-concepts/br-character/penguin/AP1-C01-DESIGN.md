# AP1-C01 방울 — V07 대표 외형

- 상태: ADOPTED. 2026-12-13 사용자 ‘응 이걸 최종으로’ — 얼굴 채색 보정판 V07 최종 채택.
- 원화 특징: 네이비 방한 파카·하늘색 모자와 헤드셋·휴대 무전기, 밝은 웃음. 겐키계 통신 전문가.
- 전신/초상: `penguin-fullbody-v07.webp`, `penguin-portrait-v07.webp`. 동일 원본 상반신 크롭; 기존 인연 CG 자동 교체 금지.
- 공개: C1-P02 L15 발견 이전 선공개 금지. 사흘 무응답·빙수 정체의 기존 공개 가드 유지. 지휘관 비식별.
- 도트: 네이비 방한 파카·하늘색 모자와 헤드셋·휴대 무전기, 밝은 웃음. 겐키계 통신 전문가. 큰 색 덩어리와 외곽선 우선. 실제 기술 규격은 AR-I-U02 후.
- 기존 디자인/CG manifest 이력 보존. 제품 READY/assetKey/binding/전투·서사 변경 없음.
- 총괄 인수: V07 확정 인수; V06은 과거 참고/백업. 얼굴의 불규칙한 얼룩만 제거하고 기존 복장·장비·인상 유지. AP1-C02 보리·뭉치로 이어서 진행 가능.

## 제작용 투명 마스터 (Clean) — 2026-12-14

- **후속 제작 기본 입력:** [penguin-fullbody-v07-transparent.png](penguin-fullbody-v07-transparent.png) — 사용자 채택, [manifest](manifest.json)의 `defaultGenerationReference: true` 항목.
- **디자인 정본(Master):** [penguin-fullbody-v07.webp](penguin-fullbody-v07.webp) 불변 보존. Clean은 대표 외형의 제작용 투명 파생이며 미세 형상 차이가 있을 수 있다. 새 초상·표정·모션·스프라이트·CG 제작은 Clean에서 시작하고 세부 외형/특수 상태 정합이 필요하면 기존 승인 원화와 cast를 참조한다.
- 기존 초상, 제품 납품 상태, 공개 조건 및 runtime binding은 변경하지 않는다. 제품용 crop/anchor/압축/실표시는 별도 검증한다.

- **애니메이션 후처리:** [공통 아트 제작 지침](../../../work/base-remaster/ART-PIPELINE.md#애니메이션-제작용-후처리--2026-12-14-사용자-결정) 및 [animated-webp-cleaner Skill](../../../../.agents/skills/animated-webp-cleaner/SKILL.md) 적용. 승인 Clean 기반 모션의 원본 크기·프레임·시간 유지; 제품 규격·납품 승격은 U02 이후 별도.
