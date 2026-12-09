# BR2 집필 및 통합 계약

기준: main a7e35a1c195c5692a44bfc2aac5ef4777121a51c, #148 머지 후 #144 통합 트리. BR2 문서 PR 승인 전에는 후보, 승인 후 BR3 집필 기준. 기존 lore와 제품 계약은 변경하지 않는다. 원문에 없는 내용은 집필 방향(제안)이며 새로운 세계관 사실이 아니다.

## 경로·역할
공통 CANON/TIMELINE/RELATIONSHIPS/WRITING-GUIDE 및 context/<id>.md는 총괄 소유. BR3는 승인된 동일 SHA로 출발하여 각자 chat/engine-br3-<id> 브랜치, cast/<id>.md 한 파일만 편집. 다른 작가 파일/공통/lore/story.js/제품/버전 수정 금지. PR 네 절(변경 사항/검증/요청/직접 확인), 외부 계정 멘션 금지, 사용자 머지. BR4 총괄/엔진이 공통 충돌을 정리하고 메인 정본 diff+script manifest를 한 번 편집. BR5/7 계약을 엔진/UX에 넘기고 BR10 적용, BR11 독립 검증. 제품 게이트는 BASE-REMASTER 그대로. BR2 문서 승인 전 BR3 본 집필 금지.

## 분량과 장면
발견/구조·합류/마을 정착 2~3장면 합계, 각 3~8줄 후보. 기존 전투 전후에만 배치하고 첫 L1 즉시 시작, 보상/정산/편성 결과 불변. 발견→실제 출격→자발적 합류→획득 카드→재회. 자발적 합류는 캐릭터가 결정하는 서사이며 플레이어 거부로 소유 취소하지 않는다. 발견을 놓친 경우 기존 결과 뒤 장면 안에서 짧게 회상; 나비는 찾아오는 구조. 일상은 한 줄, 행동과 소품 중심. 인연1~5(각 1~2줄), 모닥불 1~3개(기존 3개 q 순서/답 둘 보존, 추가는 제안), 일상 15~25줄 후보, 교류 3~5개(소유+검수), 진행 조건 8~12줄, 호출·5성·출격·귀환 5~10줄 후보. 일괄 채택/수량 채우기 금지. 엔딩 불꽃 기존 FIRE_LINES와 비교해 필요시 한 줄 개선안; 특별 올별3은 계획/실제 지원 구별. 타인의 속마음/새 과거 금지. 납품 시 기존 보존/교정/추가/폐기 후보 분류. 

## 형식
문서용 안정 ID: 기존 join_<id>, prologue, confession 등 그대로. 신규 br_<id>_<event> (예 br_fox_discover, br_fox_settle, br_fox_daily_01, br_fox_pair_bori_01); 공유 쌍 owner ID만 사용. 기존 표의 줄은 br_<id>_bond_01 / camp_01 등 문서 매핑 ID이며 새 runtime SCENES가 아님. 날짜·버전·레벨 변동을 ID에 넣지 않는다. 한번 승인된 ID 재사용/삭제는 총괄 검토. 각 scene 블록에 아래 항목을 모두 쓴다.
```yaml
sceneID: br_fox_settle
owner: fox
status: proposed
runtimeMapping: 신규 정착 큐 요청 (현행 없음)
event: first_town_return_after_join
condition: joined(fox) AND join_fox seen AND town_open
requiredJoins: [fox]
requiredSeen: [join_fox]
cycleLStars: 기존 소유 조건; 특정 현재 레벨 강제 없음
location: 실제 열린 숙소 또는 광장 대체
cast: [fox, cmd]
purpose: 식사로 안착
conflictActionDecision: [상황, 행동, 자발적 선택]
lines: [{who: fox, text: "<대사>"}]
cue: 그릇 놓기 (UX 후보)
estimatedReadingSeconds: 5
skipReplay: skip 허용; 다시보기 읽기 전용
variants: 상대 부재/시설 잠금시 독립 문장
crossReview: [총괄]
canonRefs: [CHARACTERS.md §5.2, SCENARIO.md §3]
```
대사는 화자 ID+텍스트, 지문 narr, 효과 sfx. 기존 SCENES 런타임은 {id,grp,title,when,lines:[{who,text}]} 및 tape/fire/band 예외. 위 YAML은 집필 스키마이며 런타임 JSON 아님. 조건·cue·기능 미구현은 요청으로 명시. 화면 글 sys 해요체, 전투 캔버스 글 금지; 컷인/결과/카드만. 보상 UI를 서사 텍스트로 속이지 않는다. 390×844에서 짧게 넘기기, 대사 속도 사용자 탭. 진실 공개 장면은 억지로 축약하거나 분리하지 않는다.

## 현행 계약 근거
| 경로/심볼 | 불변 및 작성 유의 |
|---|---|
| roster.js MATES/matesEarned(952~969), store.js totalStars/sceneReached(489/551), mates.js joinByProgress(175) | maxL>L 또는 별 합계>=30; 소유 Lv1/1성. 지급과 연출 분리; 대장 변경 setLead 명시 선택. |
| chronicle.js dueScenes/linesOf/recallDue/tapeNoisy(24~75), storyview.js startScene/skip/play/openPast(113~204), main.js afterStory/정산(3603,4197) | after: join/clear/guard, card: cycle/L, ending: cycle. seen 시작시 저장, replay 읽기 전용. firstSortie L1 즉시. 기존 seen과 획득 확인 구별. |
| story.js MATE_LINES/SCENES/BOND_LINES/PLAZA_LINES/CAMP_LINES/PAIR_LINES/WIN_LINES/SHOUT_LINES/FIRE_LINES | 기존 키 유지, 후속 기능과 텍스트 교정 분리. 인연 need=기존 seen ID, mate=한 상대 소유. 복수 조건은 새 스키마 요청, 없는 기능 가정 금지. |
| bond.js BOND/lineOpen/syncBond(14~77), plazaInfo/campWho/campInfo/answerCamp/pairLine(98~168) | 점수 [0,10,30,60,100], s는 공개 단계, 잠긴 단계 뒤도 보류하되 p는 쌓임. 광장 maxL>2, 소유4명부터 방문2인; 하루 한 번 보상. 모닥불 maxL>10 또는 1회차 완료, 출격5회 주기, q 인덱스 순서, 답 둘 big 인덱스 및 기존 3/5점 보존; q 재배열 금지. 짝은 덱 양쪽 s>=3, 첫 매치. WIN은 s>=4, SHOUT s>=5. |
| main.js MATE_LINES.call/결과 외침(3372,3664~3668), mates.js 호출/stepUp | 호출은 신호/손발 맞춤이지 최초 영입 아님; 기존 최초 신호/5성 이벤트 보존. 별과 성 구분, 새 경제 효과 금지. |
| STORY §§2~4/10, SYSTEMS §3, BASE-REMASTER §§2~3 | 2회차 엔딩은 성장의 끝 아님. 시설/지원/연구소/파견/호출은 실제 해금 조건 준수. |

## 편집 및 검수
1. BR3 작가별 파일에 출처 행/함수, 원문 사실/해석/신규 제안 구분; 각 scene에 gate/소유/ID. 타 인물은 RELATIONSHIPS owner/reviewer 표 적용. 작가의 교차 승인 미확보면 '검수 요청' 표시(승인 위조 금지).
2. BR4 총괄: 전체 ID/화자/기존 매핑 및 공동 장면 중복 검사. 이름 가리고 대사 읽어 9인 식별성 검수; 여섯 경량 서사 과잉 비극 금지. 공개표 모든 금기/명사/단서 검토. main 장면과 반복 설명 제거. 조건부 행동/시설/참여 불가능 경로 대체. 기존 좋은 대사와 엔딩 보존. 
3. BR4→엔진 구현 manifest: 각 ID/trigger/guard/기존 배열 인덱스/seen+ack 의미/스킵 및 replay/우선순위/UX cue 표. 실제 새 조건이 필요하면 API 요청, 기존 id 삭제/이름 바꿈/캠프 q 이동/인연 s 리셋 금지. tape2→deulkkak gate 보강, penguin 초기 무전탑·나비 언급, WIN 결과 과장 등 CANON의 확인 사항을 해결/보류와 근거로 기록.
4. BR5/10/11 테스트: 9인 실제 합류, 별30 비고정/다중 합류, 새 게임 L1, 늦은 정착, 인연점수 선행, 녹음 잡음/해독, 조건 잠김/해금, 1·2회차/엔딩/순찰, 기존 세이브 seen/q/s, 스킵/재생/중간 종료/재로드/오프라인/정산 경쟁, 실제 획득 한번/성장 불변. 제품 PASS는 해당 정확한 SHA의 실행 증거만. 문서 단계는 소스·ID 대조 및 diff 검토만; 제품 테스트 미실행 명시. P0/P1 진실 공개 위반/진행/저장 오류 HOLD, P2 문체·선택 장면 개선 backlog.
