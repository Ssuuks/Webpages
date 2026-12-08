# DR0/DR1 — 기준선 감사 및 근거 기반 비교 (2026-12-08)

**2026-12-08 20:06 KST 최신 사용자 결정(이전 게이트에 우선):** DR0~DR10을 12/11 출시 범위에 포함한다. DR0~2 기획 즉시 착수. #138 및 #118 최신 main 정합·필수 CI·독립 검증·머지, D8 직접 방어 기본 활성 및 실제 필수 기능 검증 후 DR 제품 코드/에셋 구현 착수. 전체 X-E4/X-T4/X-T5는 DR10과 최종 통합 head에서 한 번에 수행한다. 중간 PR의 관련 필수 기술·경제/난이도 검증 및 기존 합격 기준은 유지한다. DR-D1~5 재논의 금지, 상세 미승인 수치/저장 계약은 별도 승인 전 제품 적용 금지. [실행계획](RELEASE-PLAN-20261211.md) · [DR2 확정안 후보 및 역할 지시](EXECUTION.md).

이하 최초 감사의 역사 기록: 기획 준비 초안. 구현 승인 아님. 기준 main aed903eb24b774c0aea08044e9757cc27a00c097, PR #120 merged. #117/#118 open, D8 기본 활성 및 통계 검증 HOLD. 기반 게이트 이후 변경 경로만 재감사. 문서/코드 직접 확인; 실제 게임 실행, 시드 실측, 이미지 픽셀 재검수, 참고 게임 직접 플레이/영상 분석은 미실행.

## 1. 코드 감사 (main 기준, 향후 변경과 구분)
| 경로/함수 | 실제 계약 | 문제/판단 |
|---|---|---|
| assets/defense.js L17–48, 74–82, 130–179, 314–386: DEF/FACS/facLv/facOn/facSlots/buildFac/raidOpts/bellBack | 6종, 각 0~3단계, 구매 1/2/3B 및 부품 0/10/20, 2~3단계 동일 설계도 보유, scar면 비활성. 시설 칸 2/3/4/6, 비상 중 건설 금지 | 건설과 전투 객체 분리. 비상에 준비 구매 불가. 기존 슬롯과 무료 감시탑 선물 충돌 가능(선물은 슬롯 체크 안 함). |
| barricade | F=단계당 .05, first loss 흡수, 공병이 먼저 막고 침식 우선 대상 | 벽 내구도와 공병 지원으로 전환 검토 |
| tower | F=.05/Lv, 정찰/자동 해금, L30 이후 선물 | 정찰/해금 보존, 직접 저격 후보 |
| lamp | F=.05/Lv, rush 추가 .05/Lv, 적·벽·상자 HP -3.5%/Lv | 범위 내 약화로 전환 |
| magazine | 시작 화력 ceil(lv/2), 탄약 구매 2개/20% 할인 | 자동 보급, 할인 보존 여부 측정 |
| infirmary | 시작 의무병(중복 제외), 출격 1회 회복 단축 | 전투 중 회복, 출격 회복 보존 |
| bell | 자동 실패 잠든 주민 방지, bellBack=floor(lost*.1*lv) 결과 문구 | 실제 전투 증원 후보. raidview L511~512: 영구 병력/판 상태를 바꾸지 않는 표시임. |
| guard.js L14–32, 137–165, 228–302 | 결성 10명, cap 주민/10, 10명 .5B, 장비 다음 단계 t*.3B(6부터 부품 3*(t-5)); 병과 1B+5, 승급 부품 5/10/20/40, 조 슬롯 2/3/4/6, 레벨 상한 등급*2 | 병력/장비/병과 투자 유지. 저격·중화기·공병·의무·정찰과 새 시설의 중복/시너지 비교 |
| guard.js BLUEPRINTS/winRaid | 12개 고유 설계도, 행렬별 직접 승리 지급, 보유 시 미보유 설계도 30% 확률, 소비 X | 신규 설계도 무작정 추가하면 기존 순서/승급 보유 수 교란. 지나친 행렬 회수 수단 필요 |
| defense.js autoCalc/autoDefend/hireDefend/applyLoss/syncDefense/repair | P*(1+F)/T+S, 자동 비용 1.5B, 위임 2.5~3B 확정승, 직접 2B/8부품, 자동 1.4B/3(승리), 위임 1B/0. 실패 시 잠든 주민, R<.9 침식/부상, 자동 비상 종료, 직접 실패 무료 재시도 비상 지속. 복구 1B+5 또는 fix 승리, scar 하나+sleep 전체 | 현 D4 및 10-E1~4 이후 기준 변경 예정. 손실 누적/무료 복구/재시도 및 순보상 필수 재검증. 지나간 행렬 deterministic passRoll 무보상. |
| main.js finish/raidview.js start/finish, core.js newRaid/buildRaid/step/stateHash | raid 별도 모드, 기존 전진형, rwall은 손실 흡수 카운터, fix 별도. resultShown 가드, 별/캠페인 기록 제외, 방어전 이어하기 없음 | D8에서 고정 전선 도입. 현재 main에는 실제 시설 공격/HP 객체 없음. #117 후보 fixedFront, z/vz=0, 시간 스폰. #118 ?fixedRaid=1 및 고정 카메라/보유 바리케이드·조명등 표시. PR 보고 탐색 107/108 승리, 34.5~44.6s; 70~85% 목표 미달(과다 승리), 통과 아님. |
| store.js L48–54, 289–347 | guard, raid, fort.fac/scar/sleep/fixed/gift. FORT_IDS 허용 목록으로 nested fac 정규화; 모르는 ID가 삭제될 수 있음. save.js 저장 I/O | 신규 ID/구버전 탭 round-trip, 기존 0~3단계/설계도/무료 선물/침식 보존. 마이그레이션 멱등. |
| townview.js L226~230, townworld.js LOOKS L114~125/drawFortMarks, townscene.js, fortview.js | 마을 단계별 합성 망루/모래주머니/탐조등, fort 상태 scar/fixed/sleep 집계만 전달, 시트에서는 소유/단계별 구매 가능 | 개별 보유/강화에 따라 보이지 않는 문제. 기존 원화에 그려진 장식과 실제 보유 시설을 명확히 분리. |
| mates.js buyPack, send.js, main.js settleEndless/finish, STORY 5 | 부품 꾸러미(코인→부품, 하루 한도), 호출, 파견, 원정/이정표/2회차 첫 대왕, 방어·정예 지급 경로; 코인 B는 최근 양수 캠페인 정산 5개 평균(최소10) | B와 부품 경쟁이 이미 큼. 전체 공급·소비/실제 지급 분기 및 D4 이후 흐름 실측은 DR3 HOLD. |
아트 목록/용도는 ART.md. 자료: AGENTS, PLAN(0,1,3.4,3.5,4,6), STORY(1,5,6,7), DESIGN(4,6,8), ENGINE(1,5,6,7), 10-E6, art-src/town/NEEDS, art-concepts/town/README, ART_REVIEW, A58/A59 작업/manifest. 문서보다 코드가 현재 구현 판정 기준; 차이는 승인 없이 수정하지 않음.

## 2. 사례 연구 (웹 자료 접근 2026-12-08)
사실과 우리 게임 제안을 분리. 공식 스토어·개발자 글 우선; 위키는 세부 규칙 보조. 아래 버전은 인용한 자료의 시점이며 최신 빌드 단정 아님.
| 게임 | 확인된 메커니즘/근거 | 적용 제안 | 제외/이유 |
|---|---|---|---|
| Thronefall | 낮에 경제·방어 건설, 밤에 직접 싸움; 탑 3단계 특화 선택(공식 커뮤니티 위키) | 건설 지점과 시설 역할, 이동 캐릭터와 자동 시설의 협력 | 매 판 초기화/매일 건설 반복은 영구 마을 루프와 충돌 |
| Kingdom Two Crowns | 모바일 포함; 주민 모집, 성벽·탑·농장, 병력 및 공성무기. 2.0은 성 가까운 탑에 궁수가 고착되는 문제를 줄이고 후퇴 궁수가 빈 탑을 이용 | 마을의 외형 성장, 병력·시설 시각적 연결, 물리적 방어선 | 광범위 확장, 노동자/경제 배치, 쇠퇴·왕관 상실의 페널티 |
| The Last Spell | 2021 개발 글: 매 밤 제한 횟수 투석기, 낮에 무료 보충, 수동/자동 발리스타 구분. 2023 개발자 패치: 영웅 중심, 시설 보조. 2026-02-05 1.3에서 발리스타 재설계 | 포탑과 병력 서로 다른 역할; 재장전/자동 조준, 보조 전력, 같은 탑 반복 방지 | 턴제 AP/자원 타일/수동 다중 조작 |
| They Are Billions | 공식: 감염 위협, 주민·자원·전력·벽·문·탑, 감염 확산 | 방어선 파손, 군집을 저지하고 화력 집중하는 가시적 구조 | 연쇄 감염, 영구 붕괴, RTS 자원·전력망 |
| Kingdom Rush (모바일) | 공식 press kit: 시설 특화·강화, 지원군·영웅·병력 | 손가락 탭으로 간단한 강화와 역할 식별, 자동 시설과 직접 조작 구분 | 판 중 반복 구매/경로 미로 |
### 원문
- Thronefall 공식 Steam https://store.steampowered.com/app/2239150/ ; 공식 커뮤니티 위키 https://throne-fall.github.io/game-content/buildings/ 및 https://throne-fall.github.io/game-content/buildings/tower.html
- Raw Fury Google Play https://play.google.com/store/apps/details/?hl=en&id=com.rawfury.kingdom2crowns ; 2.0 공지 https://store.steampowered.com/news/posts/?appids=701160&enddate=1728468726&feed=steam_community_announcements
- Ishtar 개발 블로그 https://lastspell.com/new-features-2/ ; 2023-04-14 패치 https://store.steampowered.com/news/posts/?appids=1105670&enddate=1681997389&feed=steam_community_announcements ; 1.3 공지 https://steamcommunity.com/app/1105670/eventcomments/766309862211715973/ ; 날짜/변경 전문 보조 https://steamdb.info/patchnotes/21770180/
- Numantian https://www.theyarebillions.com/TheyAreBillions/
- Ironhide https://www.kingdomrush.com/kingdom-rush-presskit
### 종합
가장 유사한 직접 플레이 구조 Thronefall, 성장 외형 Kingdom, 역할 분담 TLS. 영구 마을과 짧은 방어는 우리 게임 고유 제약. 슬롯 자동 배치+영구 시설이 가장 낮은 구현 비용; 자유 타일 배치는 비추천. 실패 완충은 기존 STORY 원칙을 우선. 위 사례가 우리 게임에서 같은 효과를 낸다는 것은 가설이며 모바일 플레이 및 경제 시뮬레이션 검증 필요.

## 후속 사용자 결정 연결
2026-12-08 DR-D1~5 승인 내용은 DECISIONS.md를 정본으로 한다. 이 문서의 과거 연구 후보·기준선은 역사 기록으로 유지하며 새 구현 상태로 해석하지 않는다.

## 3. 2026-12-08 심층 리서치 보고서 인수
심층 리서치 공개 웹 조사 보고서를 제공받아 PR #121 문서에 통합. 아래 외부 출처와 관찰은 해당 보고서 근거이며 이번 반영 세션에서 외부 영상을 직접 재생하거나 출처 전부 재검증한 것은 아님.
| 사례 | 추가 근거 | 채택 / 제외 |
|---|---|---|
| Thronefall | 개발자 인터뷰에서 사전 정의 건물/슬롯으로 레벨 설계와 복잡도 제어 | 지정 자동 배치, 투자 순서 선택 / 전투별 재건설·자유 배치 제외 |
| Kingdom Two Crowns | 공식 micro strategy, 2.0 망루/궁수 배치 조정; 제3자 Nookrium 후원 영상 챕터 5:10 건설, 9:38 첫 공격, 11:30 확장 | 영구 실물 성장과 전선 / 영토·생산·주민 직업 제외. 챕터는 흐름 근거만, 실제 AI 수치 검증 아님 |
| The Last Spell | 개발자 2023 영웅 중심/자동 방어 과성능 경고, 2021 발리스타·투석기 자료 | 수비대 주력과 독립 보조 행동 / 시설 스팸 최적해 제외 |
| They Are Billions | 개발자 인터뷰/PC Gamer 연쇄 방어선 붕괴 | 접촉/돌파/파손 시각 인과 / 영구 파괴·연쇄 실패 제외 |
| Kingdom Rush/Genesis | 2026 devlog #21/#28 개별 타워 레벨링을 글로벌 성장으로 환원 | 역할 실루엣·단순 Lv1~3 / 개별 복잡한 스킬트리·전투 중 업그레이드 제외 |
추가 출처(심층 리서치 보고서 제공 URL):
- [Thronefall 개발자 인터뷰](https://www.gamedeveloper.com/design/mastering-minimalism-and-layering-complexity-with-strategy-game-thronefall)
- [Kingdom Two Crowns 공식](https://kingdomthegame.com/kingdom-two-crowns/), [2.0 공지](https://store.steampowered.com/news/posts/?appids=701160&enddate=1733234968&feed=steam_community_announcements), [Nookrium 챕터 영상](https://www.youtube.com/watch?v=XSSqFNJqSpE)
- [The Last Spell 개발자 패치](https://store.steampowered.com/news/posts/?appids=1105670&enddate=1681997389&feed=steam_community_announcements), [개발 블로그](https://lastspell.com/new-features-2/)
- [They Are Billions 인터뷰](https://store.steampowered.com/news/posts/?appids=644930&enddate=1516621022)
- [Ironhide Genesis Devlog #21](https://www.ironhidegames.com/News/Details/502), [#28](https://www.ironhidegames.com/News/Details/522)
- [Apple 터치 가이드](https://developer.apple.com/design/tips/), [휴대용 게임 UI](https://developer.apple.com/videos/play/meet-with-apple/243/), [접근성](https://developer.apple.com/design/human-interface-guidelines/accessibility), [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
### 기준선 재확인 (GitHub 연결 세션)
main HEAD 0cb7c4c14388771f82369d9be7de48bc733ddff0, #120 merged, #117 Draft head 5d98bfe4a600f6f7a385c082c0609e5290180dff, #118 Draft head 3902955fe0d34b933faf060764bb02d3cb229567, #121 Draft head de478a7a029cff453837616ab11cde13b1eea193(이 통합 전). 최신 AGENTS/PLAN/CHAT-FIRST에서 DR0 보류, X-E4/X-T4/X-T5 선행 및 기준 보존 확인. #117 PR 본문의 36×3 탐색 107/108, 34.5~44.6s 및 V8 5/5(정식 Node CI 대체 아님) 기록 확인. 해당 결과는 탐색 당시 증거이고 최신 head 독립 PASS 아님. 목표 70~85%, 30~45초 그대로; 연구 보고서의 목표 미승계 문구는 기존 목표 완화로 해석 금지. 심층 리서치에서 main SHA를 확인 못했던 한계를 본 메타데이터 조회로 보완했으나 현재 코드 전체 재감사/실제 플레이·경제 시뮬레이션·아트 픽셀/최신 용량 실측은 하지 않음. 최초 aed903e 감사의 행 번호/수치는 역사 기준, DR0에서 최종 D8 및 선행 코드 재감사.
