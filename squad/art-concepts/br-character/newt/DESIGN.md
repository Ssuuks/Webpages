# AP1-C04 영차 대표 디자인 — v08 최종 채택

- 영차(newt), 39세 성인 여성, 협곡 발전소 작업반장. [cast 정본](../../../work/base-remaster/cast/newt.md).
- 2026-12-13 사용자 “그래 이정도에서 마무리” — v03 채택. v01~02는 검토 이력.
- 2026-12-13 AP1-C04 사용자 “그냥 내가 첨부한걸로 올리고 끝내”: 첨부 원본 `1000098668.png`을 무편집·무손실 WebP로 변환해 V07 이전 채택. RGBA 픽셀 및 알파 동일. V03 이전 채택, V04~06 비교안 이력 보존.
- 2026-12-13 사용자 최종 대표 전환: V08은 햇볕에 그을린 피부·부분 검댕, 성숙하고 건강한 체형과 기존 작업복·호탕한 웃음을 유지. 생성 PNG 무손실 WebP 변환, RGBA 픽셀 동일. V07 보존.
- [대표 전신](newt-fullbody-v08.webp) · [기존 초상 이력](newt-portrait-v03.webp) · [제작 manifest](manifest.json).
- 핵심 상징색 세이프티 옐로, 보조색 주황·차콜·흙갈색. 짧은 주황색이 섞인 곱슬머리, 비스듬한 노란 안전모와 고글, 노란 작업 재킷, 검은 민소매, 팔 수건, 대형 몽키스패너, 공구 벨트, 무릎 보강 작업 바지와 안전화. 듬직한 체형과 호탕한 웃음, 양쪽 호박색 눈동자가 확실히 보이는 표정. 숙련된 현장 장인의 자신감·포용력, 드문 수줍음은 후속 표정/CG에 표현.
- 소형 도트: 노란 안전모/재킷·곱슬머리·큰 몽키스패너·듬직한 체형 우선. 모루의 권투 선수 체형 및 뭉치의 주황색과 구별.
- C1-P05 실제 발견 이전 외형 공개 금지. 기존 합류 및 뒤늦은 사고 관련 서사 공개 조건 유지.
- 기존 `portrait.newt.default.neutral` REQUESTED 유지. 기존 초상 V02 및 V03 전신 크롭은 이력/참조로 보존. V08의 열린 눈과 복장 차이를 반영한 최신 기본 초상 크롭 및 제품 crop/anchor/alpha·표시 적합성은 U02에서 검수. 원본 수정 및 기존 CG 자동 교체 없음. 신규 assetKey/asset/binding 및 런타임 변경 없음.

## 제작용 투명 마스터 (Clean) — 2026-12-14

- **후속 제작 기본 입력:** [newt-fullbody-v08-transparent.png](newt-fullbody-v08-transparent.png) — 사용자 채택, [manifest](manifest.json)의 `defaultGenerationReference: true` 항목.
- **디자인 정본(Master):** [newt-fullbody-v08.webp](newt-fullbody-v08.webp) 불변 보존. Clean은 대표 외형의 제작용 투명 파생이며 미세 형상 차이가 있을 수 있다. 새 초상·표정·모션·스프라이트·CG 제작은 Clean에서 시작하고 세부 외형/특수 상태 정합이 필요하면 기존 승인 원화와 cast를 참조한다.
- 기존 초상, 제품 납품 상태, 공개 조건 및 runtime binding은 변경하지 않는다. 제품용 crop/anchor/압축/실표시는 별도 검증한다.

- **애니메이션 후처리:** [공통 아트 제작 지침](../../../work/base-remaster/ART-PIPELINE.md#애니메이션-제작용-후처리--2026-12-14-사용자-결정) 및 [animated-webp-cleaner Skill](../../../../.agents/skills/animated-webp-cleaner/SKILL.md) 적용. 승인 Clean 기반 모션의 원본 크기·프레임·시간 유지; 제품 규격·납품 승격은 U02 이후 별도.

- **2026-12-18 사용자 정정:** 일상 및 전투 기본 공격 장비는 동일한 몽키스패너다. 이전 빠루 표기는 폐기한다. [SD 단독 보정안](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/bg3-sd-roster-v2/revision-v5/hero-yeongcha-front-v5.png) · [장비 SD 원화](../../bg3-sd-roster-v2/weapons/07-yeongcha.png). 기존 공격 방식·수치는 유지한다.
