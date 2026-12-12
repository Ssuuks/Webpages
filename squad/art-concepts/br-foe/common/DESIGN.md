# AP3-C — 공통 적 대표 디자인

2026-12-12 사용자 채택. 기준 main `763e2f997976fb5ca116808cbb6bd2d5aa4d89a0` (#311). 디자인만 동결(30→80); 제품 납품/적용 아님.

## 결정

- 거대화된 경우를 제외하면 인간형의 외형이 기본. 정상 인체에 국한하지 않고 눈·입·사지 수/위치, 역관절, 비대칭, 국소 팽창과 환경 물질 융합 등 변이 폭을 넓게 허용한다. 인간형 외형은 실제 인간 출신, 생사, 회복 가능성의 증거가 아니다. 침식은 질병의 일률적 단계가 아니다.
- 보스의 회화적 반무광 채색, 낡은 재질, 저채도 및 국소 보라색을 계승한다. 일반 적은 단순하고 구별 가능한 실루엣을 우선하며 완전 비인간형은 거대 괴물 중심으로 제한한다. 마스코트/인형형의 일상적 반복을 피하여 곰곰이의 이질성과 반전을 보존한다. 신규 공개 사실 추가 없음.
- **맵별 공통 적은 기존 도트 팔레트 변주 수준만 적용한다.** A36~40을 재사용 후보로 보존하고 공통 적 월드별 신규 전신/시트/복장 재설계를 하지 않는다. 지역적 개성은 실제 필요한 신규 지역 적(월드별 1~2종 후보) 중심으로 표현한다. 기존 요구/기능 삭제나 신규 ID/수량 확정이 아니다. 공통 적 누적 재사용, 외형과 기능 일대일 고정 금지.
- 보리 인연 1/2의 참고 원고(br_bori_bond_01/02; reference_only)에는 큰 눈·다리 여섯·역관절과 초기 환자의 이름/기억이 언급된다. 외형 범위의 참고이며 원고 상태·환자 정체·전투 ID를 확정하지 않는다.

## 채택 이미지 및 기존 연결

| 유형 | 대표 원화 | 기존 demandId / assetKey | 기존 재고 |
|---|---|---|---|
| 기본형 | [grunt-concept-v01.png](grunt-concept-v01.png) — 사람에 가장 가까운 이족 형태, 낡은 생활복, 자주색 머리, 국소 침식색 | demand.battle.foe.grunt.default / battle.foe.grunt.default | A27 |
| 질주형 | [runner-concept-v01.png](runner-concept-v01.png) — 붉은 머리, 마른 몸, 길어진 사지와 비정상적 관절, 낮게 숙인 추격 자세 | demand.battle.foe.runner.default / battle.foe.runner.default | A28 |
| 거구형 | [brute-concept-v01.png](brute-concept-v01.png) — 과대 상체와 팔, 비대칭 어깨·잔해 융합, 인간의 옷과 얼굴 흔적 | demand.battle.foe.brute.default / battle.foe.brute.default | A30 |
| 독침형 | [spit-concept-v01.png](spit-concept-v01.png) — 인간형, 팽창한 목, 커진 입과 눈, 길어진 손; 양서류형 폐기 | demand.battle.foe.spit.default / battle.foe.spit.default | A29 |

기본형 A27의 기존 2x 채택 외형은 유지한다. 신규 기본형 원화는 화풍/로어 참고이며 기존 제품 그래픽을 교체하거나 세부 복장까지 강제하지 않는다. 질주/거구/독침 기존 도트 역시 유지하며 새 대표 원화와 실제 제품 표현의 대응은 후속 담당이 검토한다. 모든 원화는 독립 전신 PNG 4장; 별도 지역 원화 없음. 색상/세부 소재/자세는 제품 표시 규격 확정 시 단순화 가능.

## 근거와 검수

- [AGENTS](../../../../AGENTS.md), [ART-PIPELINE §0·7](../../../work/base-remaster/ART-PIPELINE.md), [침식](../../../work/base-remaster/world-rules/erosion.md), [보리](../../../work/base-remaster/cast/bori.md), [ART-DELIVERY](../../ART-DELIVERY.json), [기존 재고 이관](../../ART-LEGACY-MIGRATION.json).
- 기존 A27~30 4장, A36~40 20장 직접 시각 확인. BV 우락이/빙수/뽀글이/와장창/화르륵/곰곰이 대표 원화 6장 확인. 신규 이미지 4장 직접 확인. 원본 Drive 보존/재다운로드 및 Git blob 원본 SHA 일치 검증. 이미지 변환 없이 원본 PNG 등록(용량 약 6.8MB). 상세 해시는 [manifest](manifest.json).
- 총괄에게 위 4 demandId/assetKey와 본 문서·manifest의 refs/notes 연결 요청. 기존 grunt HOLD 및 나머지 REQUESTED 유지; A36~40은 재사용 후보, 지역별 특수 요구와 동일시하지 않는다. 오염/분열/독침 통합·P06 등장표는 별도 승인 사항. 공용 ART-DELIVERY/LEGACY, 제품 코드·버전·스탯·시트·애니메이션 변경 없음. 실제 모바일 가독성/기술 표시 검증은 납품 때 수행한다.
