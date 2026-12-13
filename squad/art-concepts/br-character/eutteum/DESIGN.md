# AP1-A01 으뜸 대표 디자인 — v07 채택

- 인물: 으뜸(eutteum), 22세 성인 여성, 천재 공학자. 원고: [cast/eutteum.md](../../../work/base-remaster/cast/eutteum.md).
- 사용자 채택: 2026-12-13, “오키 완료 v07”. 이전 v01~06은 검토 이력이며 대표 외형으로 사용하지 않는다.
- 대표 전신: [eutteum-fullbody-v07.webp](eutteum-fullbody-v07.webp). 기본 대화 초상: [eutteum-portrait-v07.webp](eutteum-portrait-v07.webp), 동일 원화 상반신 크롭. [manifest](manifest.json).
- 디자인: 높은 보라색 포니테일, 황금색 눈, 작은 송곳니가 보이는 자신만만하고 짓궂은 미소, 날렵하고 젊은 성인 실루엣. 검정·짙은 보라색 비대칭 실험복은 허리선이 살아 있는 긴 핏, 얇은 금색 트림, 반바지는 밑단 중앙에서만 일부 보이고 워커를 착용한다. 연구 수첩, 소형 계측 도구, 가죽 파우치로 직업 표현. 보라색은 개인색으로 침식 발광·균열과 구별한다.
- 작은 도트 필수 특징: 머리 위에 크게 묶인 보라색 포니테일, 금빛 눈(해상도 허용 시), 어두운 비대칭 상의의 금색 가장자리와 짧은 하의의 명암 대비, 장난스러운 송곳니 미소(초상 우선). 소품은 읽기 쉬운 수첩/계측기 중 하나로 단순화 가능.
- 공개 제한: C1-P06 승리 파티 귀환 이후 후일담에서 최초 공개; NPC 정착과 전투 소유 구분. 특수 탄종 및 연구 공개 순서 보존, 지휘관 식별 외형 표현 금지. C2 엔딩 이후 전투 소유 계약은 서사/엔진 담당. 원화 소품은 가상 비기능성 시각 표현이며 실제 개발/무기 설계 또는 전투 능력 승인 아님.
- 기술 납품: 대표 디자인 채택만 완료. 기존 assetKey `portrait.eutteum.default.neutral` REQUESTED 유지. 실제 크기·crop·anchor·alpha 및 제품 표시 계약은 후속 CD-E08/AR-I-U02 이후 확인. 원화의 반투명 배경 처리와 실제 모바일 가독성은 후속 기술 검수. 신규 assetKey/asset/binding/전투 기능·버전 변경 없음.

## AP1-C05 — 최종 확정 (2026-12-13)

- 사용자 승인: v07 대표 전신 및 기존 기본 초상 유지. 오만한 천재의 자신만만한 송곳니 미소와 강한 첫인상 보존.
- [v08 비교 전신](eutteum-fullbody-v08.webp): 비교 검토 이력; v07 특유의 오만한 천재 표정과 송곳니 미소가 더 명확하여 기존안 유지. 제품용/대표 참조 아님.
- 1회 비교 및 사용자 결정 완료. 기존 공개 가드, 기술 납품 REQUESTED, 제품 binding 불변. AP1-C05 종료.

## 제작용 투명 마스터 (Clean) — 2026-12-14

- **후속 제작 기본 입력:** [eutteum-fullbody-v07-transparent.png](eutteum-fullbody-v07-transparent.png) — 사용자 채택, [manifest](manifest.json)의 `defaultGenerationReference: true` 항목.
- **디자인 정본(Master):** [eutteum-fullbody-v07.webp](eutteum-fullbody-v07.webp) 불변 보존. Clean은 대표 외형의 제작용 투명 파생이며 미세 형상 차이가 있을 수 있다. 새 초상·표정·모션·스프라이트·CG 제작은 Clean에서 시작하고 세부 외형/특수 상태 정합이 필요하면 기존 승인 원화와 cast를 참조한다.
- 기존 초상, 제품 납품 상태, 공개 조건 및 runtime binding은 변경하지 않는다. 제품용 crop/anchor/압축/실표시는 별도 검증한다.

- **애니메이션 후처리:** [공통 아트 제작 지침](../../../work/base-remaster/ART-PIPELINE.md#애니메이션-제작용-후처리--2026-12-14-사용자-결정) 및 [animated-webp-cleaner Skill](../../../../.agents/skills/animated-webp-cleaner/SKILL.md) 적용. 승인 Clean 기반 모션의 원본 크기·프레임·시간 유지; 제품 규격·납품 승격은 U02 이후 별도.
