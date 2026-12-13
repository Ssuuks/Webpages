# AP1-C04 이슬 대표 디자인 — v08 최종 채택

- 이슬(sprite), 16세 소녀, 숲의 채집꾼·사냥꾼 겸 추모비 관리. [cast 정본](../../../work/base-remaster/cast/sprite.md).
- 2026-12-13 사용자 “오키 이슬 끝” — v06 리마스터 채택. v01~05는 검토 이력.
- 2026-12-13 AP1-C04: V07 포즈 변경 미채택(사용자 ‘원본이 훨씬나아’). V06 기반 색감 보정 V08 사용자 ‘마무리’로 최종 채택. 기존 V06은 백업, V07은 비교 이력 보존.
- [대표 전신](sprite-fullbody-v08.webp) · [기존 기본 초상 재사용](../sprite-base-v02.webp) · [제작 manifest](manifest.json).
- 핵심 상징색 포레스트 그린, 보조색 적갈색·카키·흙색. 붉은 땋은 머리, 녹색 후드 작업복, 카키 야외 반바지, 밧줄·주전자·배낭·등산화. 밝은 호기심과 활동적인 자세, 숲에서 능숙하고 마을 생활에는 낯선 탐험가의 갭은 향후 표정·장면에서 표현. V08은 포레스트 그린 및 적갈색 대비만 다듬고 기존 구도·비율·소품 유지, 연령에 적합한 비성적 표현 유지.
- 소형 도트: 붉은 땋은 머리·녹색 상의·밧줄과 주전자 우선. 버섯 소품은 보조 식별 요소.
- C1-P04 실제 발견 이전 외형 공개 금지. 가족 및 추모비 관련 후속 서사 공개 조건 유지.
- 기존 assetKey `portrait.sprite.default.neutral` REQUESTED 유지. 기존 초상과 얼굴·헤어·상의·소품 정합, 재사용. 제품 크기/crop/anchor/alpha는 후속 검증. 신규 assetKey/asset/binding 및 런타임 변경 없음.

## 제작용 투명 마스터 (Clean) — 2026-12-14

- **후속 제작 기본 입력:** [sprite-fullbody-v08-transparent.png](sprite-fullbody-v08-transparent.png) — 사용자 채택, [manifest](manifest.json)의 `defaultGenerationReference: true` 항목.
- **디자인 정본(Master):** [sprite-fullbody-v08.webp](sprite-fullbody-v08.webp) 불변 보존. Clean은 대표 외형의 제작용 투명 파생이며 미세 형상 차이가 있을 수 있다. 새 초상·표정·모션·스프라이트·CG 제작은 Clean에서 시작하고 세부 외형/특수 상태 정합이 필요하면 기존 승인 원화와 cast를 참조한다. 이슬의 연령 적합·비성적 표현을 유지한다.
- 기존 초상, 제품 납품 상태, 공개 조건 및 runtime binding은 변경하지 않는다. 제품용 crop/anchor/압축/실표시는 별도 검증한다.

- **애니메이션 후처리:** [공통 아트 제작 지침](../../../work/base-remaster/ART-PIPELINE.md#애니메이션-제작용-후처리--2026-12-14-사용자-결정) 및 [animated-webp-cleaner Skill](../../../../.agents/skills/animated-webp-cleaner/SKILL.md) 적용. 승인 Clean 기반 모션의 원본 크기·프레임·시간 유지; 제품 규격·납품 승격은 U02 이후 별도.
