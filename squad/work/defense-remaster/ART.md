# DR7 준비 — 아트 및 에셋 인수
상태: 기존 6종+기관총탑·박격포 및 자동 배치 방향 승인, 외형 세부 시안/생산 HOLD. 이미지 생성·채택·캐시 수정 0. 픽셀 직접 검수는 다음 단계 HOLD(기존 A58 manifest의 visualReviewed는 이전 세션 결과). 사용자 승인 후 새 에셋은 실제 결손만 제작.
## 재사용 근거 (main aed903eb24b774c0aea08044e9757cc27a00c097)
- art-src/town/defenses.webp(588494B), facilities.webp(616640B), decor.webp(459638B), assets/town/atlas.webp(691230B, 716800 상한, 여유 25570B), town-cast.webp; A58 manifest 92개 atlas 슬롯, 기존 파일 검수 기록, 신규 0장 HOLD. A59 기존 고품질 보존. art-concepts/town/README 및 fort-status-marks-v01.webp/briefing/barracks/corroded/repaired 화면 후보. townworld LOOKS, townprops 코드 도트, townscene 4단계 위치. art-src/town/NEEDS 문서의 fort.webp/marks 주문은 기존 통합 4단계 개념; 개별 3단계 방어 시설과 중복 발주 금지.
- 기존 scene-tent/wood/stone/steel, 성문/담/망루/모래주머니, 보급창, 반창고/덩굴/판자/상태 아이콘, 기존 전투 탄환/섬광/폭발/회복 FX 재사용 우선. 현재 실사용 원화 보존; 오버레이 위치에 실제 소유물 추가, 원화의 유사 장식 오인 방지.
## 후보 매핑
| ID | 1→2→3 외형 | 움직임/파손 | 후보 재사용 |
|---|---|---|---|
| barricade | 모래주머니→목재+철판→철근 방벽 | 충돌 먼지·균열·붕괴 | defenses / sandbag / 코드 담 |
| tower | 목조 망대→보강→철제 관측대 | 총구/스캔, 침식 덩굴 | towerW/S/X 코드 도트, defenses |
| lamp | 탐조등 1→2→강화형 | 빛 쓸기·소등 | searchlight 코드 도트 |
| magazine | 상자→창고→장갑 보급고 | 탄약 상자/빛, 문 닫힘 | facilities/상자/배럴 |
| infirmary | 천막→진료소→장갑 의료소 | 초록 회복 기호/부상 표식 | 기존 tent·의무병 및 상태 표식 |
| bell | 목조 종→석재 종→철제 종탑 | 종 흔들림/파동 | tower·마을 소품; 종 자체 결손 확인 |
| mg_tower | 삼각대→방탄판→강철 총좌 | 포신·총구/파손 | 기존 병과 총·코드 도트 합성, 필요시 1종 마스터 |
| mortar | 받침→보강→강철 진지 | 발사/포물선/연기 | 폭발 FX 및 중화기 참조, 필요시 1종 마스터 |
단계 시각 차이는 색만 교체하지 않고 구조/재질/부속 변화. 마을 3/4 내려다보기, 전투 후면/위 시점 간 동일 색·실루엣·표식. 좌상단 광원, 어두운 외곽, 바랜 외벽·따뜻한 내부. 크기/앵커/총구/바닥선/가림/투명 셀 계약; 실제 표시 크기에서 검수. 손상 덧그림 공용, 공격/지원 FX는 코드 우선.
## 제작 순서
승인 후 D8 최종 화면 및 A58 실사용 재확인 → 바리케이드 3단계와 MG 1단계 대표 마스터/마을-전투 짝 → 기능과 가독성 검증 → 기존 6종 결손 및 MG 단계, 박격포 단계로 확장. 두 신규 시설 모두 승인 범위이나 현 리마스터 완료 및 별도 실제 생산 승인 전 주문하지 않는다. 30→80 개선이면 종료; 상용 수준 미세 보정 반복 금지. 후보 art-concepts 별도 폴더, 채택 art-src, 실사용 산출물만 cache. AGENTS/ART_REVIEW/PRODUCTION_RULES 및 단독 대상 참조 원칙. 700KiB 한도 초과 시 중복 제거/별도 로딩 계약 제안, 임의 완화 금지.
