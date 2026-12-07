# 후속 구현 인수 — 승인 전 HOLD
기준선 aed903eb24b774c0aea08044e9757cc27a00c097, #120 merged. #117/#118 open 시점 자료. DR0/DR1 준비 초안은 정식 완료 아님. 현 X-E4/X-T4/X-T5 및 D8 기본 활성·승률/시간/경제 독립 검증 완료 확인 후 최신 main 재감사. 10-E1~4 영향과 ART A58 실제 적용 먼저 비교. DR-D1~5 상위 방향 승인 완료. 실제 구현 착수 승인 및 선행 게이트 충족 전 작업판을 대기로 바꾸거나 게임 코드 변경 금지.
## 승인 이후 실행 단위 (아직 지시 실행 금지)
DR3 엔진: ECONOMY의 공통 저장/시드 비교로 비용/해금/부품 및 기존 투자 승인 수치 산출. 로그/표본/목표 먼저 고정.
DR4 엔진: DOM 없는 시설 정의/스냅숏. 후보 계약: getDefenseLayout(data) -> [{id, level, active, slot, townAnchorKey, battleAnchorKey, state}], start snapshot immutable; raid-only state facilities [{id,level,x,z,hp,maxHp,cd,uses,active}], facility events {id,type,targetId,x,z,amount}; canonical 정렬 id/slot, 동일 tick 업데이트/목표 tie break by stable foe id. 좌표 및 timestep은 실제 D8 계약에 맞춘다. 전투 중 save 불필요(기존 방어 이어하기 없음), 영구 소유는 별도. 신규 hash는 raid fixed + 승인된 DR에서만; 캠페인/원정/fix/legacy 불변. UX는 read-only, 구매는 기존 엔진 함수 확장.
DR5 기존 직접 효과 전환: barricade 1종 수직 슬라이스 먼저, old wall counter/공병 중복 제거 검증 → 지원/정찰/나머지. scar/gift/기존 단계/설계도/기존 F 및 자동의 double-count 차단.
DR6 신규 MG 대표 → mortar 확장(둘 다 필수 범위); 전용 hardpoint 및 기존 설계도/진행 조건 재사용, 기존 nested normalization 안전, 구매 원자적, 가격/슬롯/중복 보상 검증.
DR7/8/9 UX: ART/UX와 DR4 승인 계약에 맞춰 마을·건설·브리핑·전투·결과/복구 연결. 마을/판 동일 ID/단계. 캐시/앵커/상태/조작·모바일 확인. 엔진 PR 다음 UX PR, 기존 파일 주인 규칙.
DR10 별도 테스트: 신규 시설 0/1/3, 파손/재시도/침식/복구/조준/지원/자동·위임/무료 선물 초과 슬롯/옛 저장·다중 탭·다시 불러오기. 결정론, 지급 멱등, 해시 유지, DR3 경제·승률/시간 독립 검증. 같은 head 실측과 390×844 실제 플레이, 관련 regression 먼저, 전체 통합 suite 최종 및 배포 전. 미실행 HOLD, 무관 이연 DEFERRED. 수치/목표 변경은 사용자 승인.
## 다음 세션
최신 main과 이 폴더, DEFENSE-REMASTER.md를 읽고 DR-D1~5 승인 방향을 유지하고 DECISIONS의 상세 미결 사항만 사용자와 확정한다. 지금은 연구/기획 준비만, 현 리마스터와 D8 검증이 완료될 때까지 실제 생산/코드 적용 금지. 승인·게이트 충족 시 PLAN 작업판에 독립 ID를 등록한다. 기획 준비 PR의 머지 자체는 구현 허가가 아니다.

DR4/5/10 공통 필수: 판 내 파손 상태는 해당 전투에만 적용하고 다음 방어 스냅숏에서 기본 복구; 소유/단계·기존 침식/부상 상태는 별도 계약. 판 내 파손을 영구 저장/별도 비용으로 이중 적용 금지. 신규 공격시설이 기존 슬롯을 점유하지 않는지, 기존 도면 보유 수/순서·보상 유지, 기관총탑·박격포 각각의 독립 기여 및 수비대 조작 가치 검증.
