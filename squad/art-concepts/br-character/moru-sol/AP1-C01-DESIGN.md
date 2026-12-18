# AP1-C01 모루 — V07 제품 대표 외형

- 상태: ADOPTED. 사용자 최신 결정에 따라 V07 Clean과 동계열 표정·모션·컷인으로 통일. V06 대표 시안은 이력으로 보존.
- 원화 특징: 붉은 앞치마·머리띠·권투 글러브, 탄탄한 어깨와 자신감 있는 웃음. 누님형 격투가와 접객의 갭.
- 과거 V06 전신/초상: `moru-fullbody-sol-v06.webp`, `moru-portrait-sol-v06.webp`. 동일 원본 상반신 크롭; 기존 인연 CG 자동 교체 금지.
- 공개: C1-P01 L5 발견 이전 외형 선공개 금지. 마지막 경기 비밀은 캠프3만. 지휘관 비식별.
- 도트: 붉은 앞치마·머리띠·권투 글러브, 탄탄한 어깨와 자신감 있는 웃음. 누님형 격투가와 접객의 갭. 큰 색 덩어리와 외곽선 우선. 실제 기술 규격은 AR-I-U02 후.
- 기존 디자인/CG manifest 이력 보존. 제품 READY/assetKey/binding/전투·서사 변경 없음.
- 총괄 인수: V06으로 대표 디자인 기준 갱신, V04 및 나머지 시안은 이력/백업. AP1-C02 보리·뭉치로 이어서 진행 가능.

## 제작용 투명 마스터 (Clean) — 2026-12-14

- **이전 제작 입력 (이력):** [moru-fullbody-sol-v06-transparent.png](moru-fullbody-sol-v06-transparent.png) — 2026-12-14 채택, 2026-12-15 V07로 교체.
- **디자인 정본(Master):** [moru-fullbody-sol-v06.webp](moru-fullbody-sol-v06.webp) 불변 보존. Clean은 대표 외형의 제작용 투명 파생이며 미세 형상 차이가 있을 수 있다. 새 초상·표정·모션·스프라이트·CG 제작은 아래 최신 Clean에서 시작하고 세부 외형/특수 상태 정합이 필요하면 기존 승인 원화와 cast를 참조한다.
- 공개·합류 조건과 기존 인연 CG는 변경하지 않는다.

- **애니메이션 후처리:** [공통 아트 제작 지침](../../../work/base-remaster/ART-PIPELINE.md#애니메이션-제작용-후처리--2026-12-14-사용자-결정) 및 [animated-webp-cleaner Skill](../../../../.agents/skills/animated-webp-cleaner/SKILL.md) 적용. 승인 Clean 기반 모션의 원본 크기·프레임·시간 유지; 제품 규격·납품 승격은 U02 이후 별도.

## 제작용 투명 마스터 V07 — 2026-12-15

- **후속 제작 기본 입력:** [moru-fullbody-sol-v07-transparent.png](moru-fullbody-sol-v07-transparent.png) — 사용자 채택. manifest의 유일한 `defaultGenerationReference: true`.
- V06 대비 과도하게 남성형으로 재생성되는 문제를 완화: 성숙한 여성적 눈매·턱선, 탄탄한 운동선수 체형, 어깨·팔·허벅지 근육은 직전 보정 시안보다 소폭 강화. 기존 머리띠·앞치마·글러브·구릿빛 피부와 호탕한 표정 유지. 보디빌더형 과장 금지.
- 배경 포함 V06 디자인 원본·V06 Clean·기존 초상은 이력으로 보존. V07 Clean은 중립 VN·정지 합류 화면 및 전투 컷인 파생의 정본이다. VN 네 가지 표정은 `vn-pose-manifest.json`의 V07 계열, 전투 스킬 아이콘은 같은 계열의 serious, 첫 만남 모션은 기존 v10 유지.
- 1024×1536 RGBA, alpha endpoint 정규화, 회색 배경 합성 검사. 머리 상단 여백 1px. Galaxy 실기기는 미검수.
