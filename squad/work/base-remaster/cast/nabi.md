# BR3 나비 — 숫자부대 돌격

> **2026-12-17 사용자 승인 — 전투 기본 공격 리워크(설계 정본, 제품 구현 전):** 기본 공격은 장거리 저격총. 단일 강적 우선 고위력 타격 및 기존 저격병 강화·연속 저격 유지. 별도의 마법 총탄 설정을 강제하지 않는다. [CD-HR2 전투 스펙](../../combat-design/CD-HR2-HERO-REWORK.md)이 아래 과거 기본 공격 기술 및 전투 아트 요구와 충돌할 경우 우선한다. 인물의 과거·인연·대사·해금은 변경하지 않는다.

**#223 D02 행적 (작가 전용, 공개 가드 유지):** 현재 27/당시 24세. 사고 당시 군 복무 중이며 놀이공원 사고의 직접 구조·무전·명령과 무관하다. 이후 정상 부대 근무. 대침식 때 책임자가 잘못 판단해 떠난 뒤 외곽 초소에서 자발적 대기. 정확한 고립 기간 HOLD. 기존 실행 가드 ID는 이행 검증용으로 보존하되 군 사고 정보 및 녹음 공개는 폐기. [공통 연표](../TIMELINE.md) 참조. 인연 구조/ID/보상 불변.
기준 main: b8f2979415d55275c5857a63a3349da54b413f6b (#159 머지). #149·150·152·153·154·155·156·157·158 승인본 포함. 사용자 방향 승인 2026-12-09: 합류는 과거 설명보다 능청스러운 첫인상, 인연은 침묵→지정석→먼저 찾아옴→고립 경험→그냥 옆에 있고 싶음. 제품 v2.100.1 및 기존 정본/타 원고 불변. 이 문서는 BR4 채택 후보, 구현 완료가 아님.

**P02 최신 사용자 승인:** 나비는 떠날 수 있었으나 외곽 초소에서 스스로 교대와 돌아올 대원들을 기다렸다. 방울은 같은 부대의 별도 통신 시설 근무. 부대 책임자는 둘을 근무지에 남겨 두고 떠났고 이후 빙수로 침식(작가 지식, C2 공개). C1에서 설인의 정체는 알지 못한다. C2-P02 교대·생환·장기 요양 및 필수 회수는 [메인 원고](../../../lore/SCENARIO.md) 소유. 떠난 세부 이유·구체 편제·기간 HOLD. L10 저격 실력→사람을 기다리기보다 찾아 나서기로 결정. 문 파괴/감금 설정 금지. 인연·캠프 공개 가드 보존. C2-P02 L25 승리 뒤 사람 얼굴을 보고 나비가 처음 “서리 대장님”으로 부른다. 교대 인계와 면회에서는 “대장님”으로 부른다. 인연 4·5와 모닥불 3은 기존 교대 공개 조건을 따른다.

## A. 매력 연구와 최종 방향

공식 설정과 관측 근거 및 작가 해석을 분리한다. 이전 연구의 정량 인기 순위는 재확인되지 않은 수치를 인용하지 않는다. 본편에서의 반응·반복 장치·페어는 문서 끝 [본편 캐릭터성·코미디 운용](#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향) 절을 따른다.

| 사례 | 확인 근거 | 채택 / 비채택 |
|---|---|---|
| 리코리스 리코일 이노우에 타키나 | [공식 소개](https://lycorisrecoil.com/story/intro.html), [공식 캐릭터](https://lycorisrecoil.com/character/?chara=takina), [2024 여름 비주얼 기사](https://www.crunchyroll.com/news/latest/2024/8/18/lycoris-recoil-anime-summer-visual): 냉정한 실력자와 동료의 일상 대비, 두 인물 중심 공식 홍보는 관계 표현의 관측 근거이지 인기 순위는 아님 | 무표정과 실력, 특정 동료 앞의 드문 변화. 효율 집착·작품 장면/대사 복제는 제외 |
| 명일방주 텍사스 | [공식 애니 인물](https://www.arknights-anime.jp/character/Texas), [게임 파일 전사 팬 위키](https://arknights.wiki.gg/wiki/Texas/File), [팬 위키 trivia](https://arknights.wiki.gg/wiki/Texas/Trivia): 과묵한 운송원, 전투 대비; 팬 위키의 1주년 승급 통계는 간접 자료이고 성능/보유 영향 포함 | 말보다 행동, 능력 대비. 마피아 과거/무기/외형/식품 모방 제외 |
| 장송의 프리렌 | [공식 인물](https://frieren-anime.jp/character/chara_group1/1-1/), [오리콘 인물 소개](https://www.oricon-group.com/news/7310/), [공개 캐릭터 아트 보도](https://www.crunchyroll.com/ko/news/latest/2025/10/29/frieren-beyond-journeys-end-season-2-anime-character-art): 늦잠·일상 허점과 전문성의 대비, 수면 포즈 공식 홍보 사례 | 평범한 휴식/짧은 무표정 개그와 중요한 순간의 집중. 장수/마법/원작 사건 제외 |

인기 원인의 인과를 입증할 자료는 아님. 팬 위키/공식 홍보와 실제 캐릭터 특징을 구분하고, 독자적 대사를 통해 실험한다. 최종 방향은 탈력계 쿠데레: 할 말만 하고 자기 마음대로 행동하며, 귀찮아도 자기가 원하면 직접 움직인다. 자랑은 무표정하고 태연하게. 실력 칭찬에는 모자를 눌러 쓰되 더 보여 주고 싶어 하는 갭. 특별한 사람에게는 먼저 자리를 만들고 찾아간다. 우정/신뢰, 연애 연출 아님. 평상시 졸린 반달눈, 집중할 때 눈을 크게 뜨는 희귀한 변화(신규 표정 후보). 나비의 과거는 눈보라 기지 경계 저격수, 반년 전 대침식 후 책임자가 떠났음에도 외곽 초소에 남아 자발적으로 교대를 기다린 일이다. 방울은 같은 부대의 별도 통신시설에서 방송을 계속했다. 놀이공원 사고와 직접 연결하지 않는다. 영입은 교훈 대신 선택으로 보여 준다.

| 인물 | 구분 |
|---|---|
| 뭉치 | 책임감/자기희생/용기 vs 나비는 휴식과 스스로 선택 |
| 모루 | 힘과 승부를 함께 즐김 vs 나비는 태연한 실력과 말 없는 동행; 승부 이벤트 반복 안 함 |
| 보리 | 의학적 탐구와 공유 vs 나비는 관찰/사격 숙련; 연구 캐릭터화 금지 |
| 방울 | 이야기와 응답의 즐거움 vs 나비는 침묵도 편안함; 자발적 질문은 희귀 |
| 나비 | 침묵을 좋아하지만 혼자는 싫다. 인연 종착점은 옆에 있으려 스스로 움직임. 메인에서 지킬 것을 스스로 선택함 |

사용자 수정 반영: 처음 제안했던 리본·간식 중심 인연과 인연5 작전 경로 선택은 폐기. 승인 대사 그대로 유지. 낮잠 소재는 일상 여러 후보 중 선별, 같은 방문 중 중복 금지. 침묵 반복은 인연1 한 장면의 개그 리듬이며 인연 단계 보상은 기존 것을 표현하는 것뿐. 인연5는 선명한 행동과 대사로 마무리, 추상적 교훈/명령 복종 고백 없음.

## B. 실제 플레이 계약과 서사 연결

| 소스 | 실제 계약 | 서사/연출 |
|---|---|---|
| assets/roster.js HEROES.nabi; core.js snipeTarget/snipe 및 heroV | 나비 눈 1.8초, 8~13% D0 직접 저격; 저격수 있으면 직접 패시브 대신 저격수 위력 +15~30% (짝 배수 적용; Lv3 짝 1.5배이면 Lv5 +45%). 표적은 생존 전방 범위 dz2~36, hp×가중치(spit4/brute2/runner1.5/기본1; 방어 시설 mark 조건 추가 배수), 동점 ID. 적 우선, 조건부 revised endless 소품 및 보스. 대상 없음/잠복/보스 한도 예외. | 훈련장에서 먼 표적, 중요한 순간 짧은 지시. 모든 적/명중/킬 보장 금지. |
| roster.js HEROES.nabi, core.js 능력 tick 및 hitBossBonus | 벌처럼 쏜다 CD15 dur3, 기본 8회 사격 시도, 25~35% D0; 간격 3/발수, 저격수 유무와 무관. Lv1~5의 수치 선형, heroEff Lv5 이후 완만 성장; CD Lv5 11.4초, 5성 0.85배, 3성 시작 반충전; active 중 충전 정지. 지원 연장/대상/타이밍에 따라 실제 발수·효과 달라짐. revised endless BUILD.nabiShots 8/9/10/12/14 (해당 성장 경로). 보스 나비 대장 cap은 Lv1~5 10~18% D0의 dps 기반 별도 bonus, 다른 SP/evo 포함·저장 1.5배; 실제 core의 min(5,lv) 기준, 한도 절삭. | 컷인 기존 '…셋, 둘, 하나.' 눈을 뜨는 표정 후보. 실제 발사·피해·처치와 시전 구분. |
| roster.js PETS.nabi, core.js petSnipe, mates.js supLv | 먼 저격 2초마다 p15~60%, D0×0.8. 성 1~5의 지원레벨 2/4/6/8/10에 따라 확률 20/30/40/50/60%. 나비 대장과 같은 ID 동시 지원 불가. revised endless 공명 및 초과 확률 피해 처리 별도. | 먼 거물 관찰. 실제 참여 시에만 지원 대사. |
| main.js heroForRun/petsForRun, raidview.js, core RAID.heroLv | 1회차 L<3 대장 제한, 캠페인 실제 덱/레벨/성. 직접 방어는 별도 고정 Lv3 대장 계약, 일반 출격 덱/지원/성/공명 그대로라고 단정 금지. 자동/위임 결과에서 나비가 직접 싸웠다고 주장 금지. | 기존 결과/카드만, 방어 스킬·경제 변경 없음. |
| townworld.js stationsFor/pick/syncAgents | lodgeBench, sit1/sit2/aim 실제 조건; aim/sit1/sit2 목재 tier부터, lodgeBench 별도. 선호 lodgeBench2/sit1 4/aim3/sit2 2. free 선호가 절대 독점은 아님. 앉기 z는 나비의 연출; 매 행동 수면 아님. 방문/파견/경보 조건 확인 필요. 지붕 이동 station 없음. | 열린 광장 대체; 따라가기/지정석/두 사람 함께 앉기/표정/차/간식 등 BR5/8 후보. 실제 이동과 물리/시설·재화 생성 없음. |
| roster.js MATES/matesEarned, store.totalStars, mates.joinByProgress | 전체 누적 별30, 정상 3별씩 L10~1별씩 L30, 재도전/동시 합류/기존 저장 가능. 지급 Lv1/1성 한 번, 거부/지연 없음. | 기지/지역/특정 동료 고정 금지. 합류 자체로 발견 겸용. |
| chronicle.js dueScenes/recallDue/tapeNoisy, storyview.startScene | seen 시작 시 기록, 완독 아님. tape2/deulkkak은 기존 제품 ID이며 녹음 수집·해독 서사는 폐기. | bond4/5 및 camp3은 dawn2_2 빙수 생환·교대 이후로 변경; 순서·점수·보상 보존; BR-C에서 검증. 기존 s/q/seen 유지, 이미 공개된 저장 강제 재생 없음. |
| bond.js lineOpen/syncBond/plazaInfo/campWho/answerCamp/pairLine | p 0/10/30/60/100, s 공개, q 질문, t 탭. 3/5점 기존 답 big. plaza 하루 한 번, 캠프 기존 5회 주기. PAIR 양쪽 덱 및 s>=3 첫 매치; WIN s>=4, SHOUT s>=5. | 침묵은 추가 점수 메커니즘 아님. 기존 단계 해금 연출의 만족감. 확장/compact 중 하나, 읽기 선택, 재생 무보상. |
 
## C. 공개 시점 및 공동 장면 교차 검수

1회차: 지켜보는 실력자, 잔재/사람 구별은 기존 정보 공개 뒤. C2-P02 dawn2_2의 '나도 거기 있었어'는 기지의 교대와 생환에 관련된 반응으로만 사용한다. 놀이공원 사고에 있었다는 의미로 연출하지 않는다. C2-P02 기지의 교대 및 생환 이후 과거 대기·기지 점호를 회상하며 개인 인연4/5·모닥불3은 사용자 승인에 따라 dawn2_2 빙수 생환·교대 이후. C2-P05 lastline 이후 지휘관 정체만(실명 금지). C2-P05 dawn2_5에서 전체 인과, P06에서 촌장 공개 자인. 2회차 결말은 총괄 소유, 출구의 마지막 한 사람까지 스스로 경계한다는 기존 lore 보존. FIRE_LINES 기존 그대로, 별도 선택 인연 열람 전제 없음. 3회차 순찰. 지휘관의 말풍선 '……'은 침묵이지 새 발화가 아니다.

| 기존 owner ID | 검수 및 BR4 선별 |
|---|---|
| br_penguin_pair_nabi_01 | 조용한 광장 가장자리; 모루 식사 자리와 유사. 둘 중 한 장면 우선 선별, 원고 변경 안 함 |
| br_penguin_pair_nabi_02 | 나비가 먼저 방울에게 오늘 일을 물음: 드문 자발성으로 우선. 인연3/일상19와 동시 출력 피함 |
| br_penguin_pair_nabi_03 | 좌표 요청/응답: 기존 PAIR_LINES[2] 후보. 실제 덱/양쪽 s>=3 조건 및 실제 표적 가드, 대상 미확인 시 사전 협력 대사만 |
| br_fox_pair_nabi_01 | 조용한 식사 자리; 나비가 다음날도 원함. 방울01과 유사 구조, 모루의 관계 의미 유지 |
| br_fox_pair_nabi_02 | 멀리 표적과 가까운 적 역할 인정. aim 시설 실제 개방 및 훈련 대상에 한정, 실제 전투 결과 과장 금지 |
| br_nabi_pair_sprite_01 | 신규 owner 나비. 이슬의 숲 관찰 지식과 나비의 관심. 이슬 작가·총괄 교차 검수 필요; 승인 아님 |

공동 5개 원고는 위 표에서 교차 검수로 인수하고 중복 집필하지 않는다. 독자 owner 이슬 교류 1개만 신작. 방울/모루 원고를 수정하지 않는다. 

## D. 장면 원고
아래 YAML은 문서 계약이며 runtime JSON이 아니다. 조건에 쓰인 present/quiet/공동 이동/seen 이후 공개 완료 등은 실제 상태 확인 또는 BR4/5 요청이며 현행 API로 주장하지 않는다. 

### join_nabi

```yaml
sceneID: "join_nabi"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P02_2026-12-10_user_direction_approved","anchor":"C1-P02 L10 post","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"I","sceneCraftReview":"C1-P02_context_action_consequence_user_direction"}
owner: "nabi"
status: "proposed"
runtimeMapping: "SCENES.join_nabi 기존 ID 교정"
event: "after_C1_P02_L10_victory"
condition: "C1-P02 L10 승리 AND joined(nabi); 지급/표시 독립"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "C1-P02 L10 승리; 별30 폐기, 기존 보유 권리 보존"
location: "눈보라 기지 경계탑, 승리 결과 뒤"
cast: ["narr","nabi","mungchi"]
purpose: "스스로 동료를 선택; 능청스러운 첫인상"
conflictActionDecision: ["경계탑 저격 행동은 SCENARIO L10 출격 전 컷","승리 뒤 스스로 내려와 합류 요청","나른한 태도와 실력 대비"]
lines: [{"who":"narr","text":"커다란 저격총을 멘 사람이 내려왔다."},{"who":"nabi","text":"너희가 그 시끄러운 부대야? 멀리서도 다 들리더라."},{"who":"mungchi","text":"방금 그거 네가 맞힌 거야? 여기서 저기까지?"},{"who":"nabi","text":"응. 잘 보이던데."},{"who":"mungchi","text":"우와! 진짜 잘 쏜다!"},{"who":"narr","text":"저격수가 모자를 조금 눌러썼다."},{"who":"nabi","text":"…더 멀리 있는 것도 맞힐 수 있어."},{"who":"mungchi","text":"여기 너 혼자 있어? 다른 사람들은?"},{"who":"nabi","text":"아직 안 왔어. 교대할 사람도 없고."},{"who":"mungchi","text":"그럼 계속 여기서 기다린 거야?"},{"who":"nabi","text":"…그렇지."},{"who":"mungchi","text":"우리랑 가자!"},{"who":"mungchi","text":"계속 기다리는 것보다 사람들을 찾아보는 게 낫잖아!"},{"who":"narr","text":"저격수가 텅 빈 초소를 돌아봤다."},{"who":"nabi","text":"…그것도 좋겠네. 혼자는 이제 지겨워."},{"who":"nabi","text":"난 나비. 저격은 잘해. 나머진 기대하지 마."},{"who":"narr","text":"나비가 총을 고쳐 메고 안쪽 건물을 가리켰다."},{"who":"nabi","text":"통신 시설은 저쪽이야. 가 보자."}]
cue: "졸린 반달눈, 경계탑과 총신의 앞선 연출 연결; 선택 컷 미열람이어도 독립 완결"
estimatedReadingSeconds: 40
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "P02 L10 고정 진행 지급, 기존 보유자 중복 지급 금지; 스킵/회상은 소유 변경 없음. 방울 소유/편성/읽기 비필수."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
originalLine: "…너희가 그 시끄러운 부대? 기지가 너무 조용해서. 대답하는 사람이 있는 데로 왔어. / 혼자면 먹혀."
```

### br_nabi_settle

```yaml
sceneID: "br_nabi_settle"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P02_2026-12-10_detail_review","anchor":"C1-P02 L10 이후 안전 귀환","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"T","firstOfferCandidate":"P02 L10 안전 귀환","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "신규 정착 큐 후보; 현재 없음"
event: "first_town_return_after_join"
condition: "joined(nabi) AND seen(join_nabi) AND town_open AND present(nabi) AND quiet"
requiredJoins: ["nabi"]
requiredSeen: ["join_nabi"]
cycleLStars: "P02 L10 지급 이후 안전 귀환; 실제 소유/현장 가드 유지"
location: "광장/실제 열린 벤치"
cast: ["nabi","cmd","narr"]
purpose: "휴식 장소를 먼저 고름"
conflictActionDecision: ["숙소 소개","먼저 앉음","스스로 정착"]
lines: [{"who":"narr","text":"나비가 광장을 둘러보고 볕이 드는 자리에 앉는다."},{"who":"nabi","text":"여기서 쉴래."},{"who":"narr","text":"지휘관이 숙소 쪽을 가리킨다."},{"who":"nabi","text":"짐? 총 하나야."},{"who":"narr","text":"나비가 총을 안전하게 내려놓는다."},{"who":"nabi","text":"나중에 갈게. 지금 볕 좋잖아."}]
cue: "앉기; 무기 내려놓기는 UX 후보"
estimatedReadingSeconds: 10
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "벤치/숙소 잠금이면 열린 광장 중립 컷. 안전하게 총을 내려놓는 별도 소품 연출이 없으면 생략; 기존 소유 그대로."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_bond_01

```yaml
sceneID: "br_nabi_bond_01"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "nabi"
status: "proposed"
runtimeMapping: "BOND_LINES.nabi[0] 기존 위치; p=0 / s=1; 확장 또는 compact 한 종류만"
event: "bond_stage_1"
condition: "joined(nabi) AND 기존 단계 p>=0 및 syncBond 순서"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 이전 장면 열람 불필요"
location: "광장/열린 휴식 자리"
cast: ["nabi","cmd","narr","sfx"]
purpose: "말이 잘 통하는 사이"
conflictActionDecision: ["함께 앉음","아무 말 없음","나비 혼자 만족"]
lines: [{"who":"narr","text":"나비가 벤치에 앉아 있었다. 옆에 앉았다."},{"who":"nabi","text":"……"},{"who":"cmd","text":"……"},{"who":"nabi","text":"……"},{"who":"cmd","text":"……"},{"who":"narr","text":"잠시 후, 나비가 만족스러운 표정을 지었다."},{"who":"nabi","text":"너랑은 말이 잘 통하네."},{"who":"sfx","text":"나비와의 인연 상승!"}]
cue: "그릴 순간: “너랑은 말이 잘 통하네.” / 화면: 벤치에 나란히. 나비 옆얼굴과 앞을 보는 시선, 둘 사이 빈 말풍선 같은 고요 / 표정: 거의 안 보이는 만족 / 주의: 말하는 입 모양 금지. 아무 일도 없는 그림이어야 한다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 9
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "엔딩 후에도 현재형 가능. cmd의 말풍선은 발화가 아닌 침묵 표시; 신규 인연점수 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
originalLine: "…너 조용하네. 좋아. 옆에 누워도 돼?"
compactFallback: "너랑은 말이 잘 통하네. …옆에 좀 더 있어."
```

### br_nabi_bond_02

```yaml
sceneID: "br_nabi_bond_02"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "nabi"
status: "proposed"
runtimeMapping: "BOND_LINES.nabi[1] 기존 위치; p=10 / s=2; 확장 또는 compact 한 종류만"
event: "bond_stage_2"
condition: "joined(nabi) AND 기존 단계 p>=10 및 syncBond 순서"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 이전 장면 열람 불필요"
location: "광장/열린 휴식 자리"
cast: ["nabi","cmd","narr"]
purpose: "지정석"
conflictActionDecision: ["자리를 옮김","나비가 자기 옆을 지정","함께 앉음"]
lines: [{"who":"narr","text":"빈 벤치에 앉았다. 나비가 다가왔다."},{"who":"nabi","text":"거기 아니야."},{"who":"narr","text":"나비가 자기가 앉아 있던 벤치의 빈자리를 가리켰다."},{"who":"nabi","text":"네 자리 저기."},{"who":"narr","text":"옆자리로 옮겨 앉자 나비도 앉았다."},{"who":"nabi","text":"응. 거기."}]
cue: "그릴 순간: “네 자리 저기.” / 화면: 앉은 채 손가락 하나로 자기 옆자리를 가리키는 나비 / 표정: 당연하다는 졸린 눈 / 주의: 화내는 표정 금지. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 10
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "벤치 하나만 있으면 열린 광장 다른 위치를 가리키는 컷; 이전 장면 열람 불필요."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
originalLine: "사격장 같이 가. …아니, 나 자는 동안 표적만 봐 줘."
compactFallback: "거기 아니야. 네 자리 저기."
```

### br_nabi_bond_03

```yaml
sceneID: "br_nabi_bond_03"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "nabi"
status: "proposed"
runtimeMapping: "BOND_LINES.nabi[2] 기존 위치; p=30 / s=3; 확장 또는 compact 한 종류만"
event: "bond_stage_3"
condition: "joined(nabi) AND 기존 단계 p>=30 및 syncBond 순서"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 이전 장면 열람 불필요"
location: "광장/열린 휴식 자리"
cast: ["nabi","cmd","narr"]
purpose: "오늘은 왜 안 와"
conflictActionDecision: ["지휘관이 다른 일을 함","나비가 직접 찾아옴","기다리는 쪽을 선택"]
lines: [{"who":"narr","text":"광장에서 일을 보고 있었다. 나비가 다가와 가만히 섰다."},{"who":"nabi","text":"……"},{"who":"narr","text":"고개를 갸웃했다."},{"who":"nabi","text":"오늘은 왜 안 와?"},{"who":"nabi","text":"기다렸잖아."},{"who":"narr","text":"나비가 옆에 앉아 일이 끝날 때까지 기다렸다."}]
cue: "그릴 순간: “기다렸잖아.” / 화면: 일하는 내 책상 옆에 가만히 선 나비를 올려다본 시점 / 표정: 무표정한데 어딘가 서운한 눈 / 주의: 매달리거나 조르는 몸짓 금지. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 10
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "특정 활동/이전 에피소드 미열람 무관. 지휘관 실제 출격 중인 상태에서는 큐 보류."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
originalLine: "트럭 지붕이 제일 높아. …네가 밑에 있으니까 잘 잤어."
compactFallback: "오늘은 왜 안 와? 기다렸잖아."
```

### br_nabi_bond_04

```yaml
sceneID: "br_nabi_bond_04"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "nabi"
status: "approved"
runtimeMapping: "BOND_LINES.nabi[3] 기존 위치; p=60 / s=4; 확장 또는 compact 한 종류만"
event: "bond_stage_4"
condition: "joined(nabi) AND 기존 단계 p>=60 및 syncBond 순서 AND seen(dawn2_2) AND 빙수 생환·교대 메인 완료"
requiredJoins: ["nabi"]
requiredSeen: ["dawn2_2"]
cycleLStars: "C2-P05 공개 이후/순찰; 기존 s 유지"
location: "광장/열린 휴식 자리"
cast: ["nabi","cmd","narr"]
purpose: "대답 없는 점호"
conflictActionDecision: ["과거 대기 회상","혼자였던 구체 경험을 말함","지휘관이 반응"]
lines: [{"who":"narr","text":"기지 이야기를 꺼낸 나비가 손가락을 하나씩 접었다."},{"who":"nabi","text":"다들 돌아올 줄 알았어."},{"who":"nabi","text":"기지에 혼자 남았을 땐 매일 점호했어."},{"who":"nabi","text":"아무도 대답 안 하는데."},{"who":"narr","text":"나비가 손가락을 펴고 나를 봤다."},{"who":"nabi","text":"지휘관."},{"who":"narr","text":"나비를 바라봤다."},{"who":"nabi","text":"응. 됐어."}]
cue: "그릴 순간: “지휘관.” … “응. 됐어.” / 화면: 접었던 손가락을 편 채 이쪽을 보는 나비. 정면 가까운 거리 / 표정: 대답을 들은 사람의 옅은 웃음 / 주의: 기지와 눈보라 회상 금지. 지금의 볕만. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 14
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "빙수 생환 및 교대 공개 완료 이후만. 2회차 엔딩 후에는 '그때 기지에서 매일 점호했어. 지금은 부르면 돌아봐 주네.' 회상 대체; 정체/사고 전모 언급 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
originalLine: "…그 녹음, 내 목소리 맞아. 대기한다고 했어. 이번엔 안 해."
compactFallback: "다들 돌아올 줄 알았어. 기지에 혼자 남아서 매일 점호했어. 아무도 대답 안 했어."
```

### br_nabi_bond_05

```yaml
sceneID: "br_nabi_bond_05"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "nabi"
status: "approved"
runtimeMapping: "BOND_LINES.nabi[4] 기존 위치; p=100 / s=5; 확장 또는 compact 한 종류만"
event: "bond_stage_5"
condition: "joined(nabi) AND 기존 단계 p>=100 및 syncBond 순서 AND seen(dawn2_2) AND 빙수 생환·교대 메인 완료"
requiredJoins: ["nabi"]
requiredSeen: ["dawn2_2"]
cycleLStars: "C2-P05 공개 이후/순찰; 기존 s 유지"
location: "밤의 마을 감시탑 위"
cast: ["nabi","cmd","narr"]
purpose: "귀찮은 걸 싫어하는 나비가 옆에 있으려고 스스로 움직인다. 교대할 사람이 없던 초소와 달리 이제는 맡기고 눈을 감는다"
conflictActionDecision: ["귀찮은 걸 싫어하는 나비가 감시탑까지 따라 올라옴","그냥 옆에 있고 싶다고 말함","교대할 사람이 생겨 처음으로 마음 놓고 눈을 감음"]
lines: [{"who":"narr","text":"밤 당번을 서러 감시탑에 올랐다. 계단이 길었다."},{"who":"narr","text":"뒤에서 발소리가 따라 올라왔다. 나비였다."},{"who":"nabi","text":"……"},{"who":"cmd","text":"……"},{"who":"narr","text":"무슨 일이냐는 듯 쳐다봤다."},{"who":"nabi","text":"아무 일도 없어."},{"who":"nabi","text":"그냥 네 옆에 있고 싶어서."},{"who":"narr","text":"나비가 어둠 속을 한 번 훑어보고는 난간에 등을 기댔다."},{"who":"nabi","text":"초소에선 제대로 자 본 적 없어."},{"who":"nabi","text":"교대할 사람이 없었거든."},{"who":"narr","text":"나비가 나를 봤다."},{"who":"nabi","text":"지금은 너 있잖아."},{"who":"narr","text":"나비가 눈을 감았다. 내 소매가 잡혀 있었다."},{"who":"nabi","text":"……십 분만."},{"who":"narr","text":"해가 떴다."}]
cue: "그릴 순간: “……십 분만.” / 화면: 밤 감시탑 위. 난간에 등을 기대고 눈을 감은 나비, 옆에 세워 둔 저격총. 손이 내 소매 끝을 쥐고 있다. 뒤로 멀리 마을 불빛 / 표정: 처음 보는 편안한 얼굴, 옅은 웃음 / 주의: 지휘관은 소매까지만. 끌어안는 구도 금지. 벤치 그림으로 바꾸지 않는다. 총은 안전하게 세워 둔다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 15
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "이동 애니메이션/침묵 UI 미지원 시 한 컷+compact. 엔딩2 이후도 현재 우정으로 성립. 지휘관의 새 발화 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
originalLine: "약속. 다음엔 명령 말고 너를 따를게. …틀리면 말해 줘."
compactFallback: "아무 일도 없어. 그냥 네 옆에 있고 싶어서."
```

### br_nabi_camp_01

```yaml
sceneID: "br_nabi_camp_01"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "CAMP_LINES.nabi[0] 기존 q/답/big 유지"
event: "camp_question"
condition: "joined(nabi) AND 기존 campWho/campInfo/q 순서"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "모닥불"
cast: ["nabi","cmd"]
purpose: "기존 그대로; 짧은 답과 은근한 호감"
conflictActionDecision: ["기존 질문","기존 답 선택","나비 반응"]
lines: [{"who":"nabi","text":"…지휘관. 낮잠은 몇 분이 좋아?"}]
cue: "불빛; 기존 선택 UI"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "선택지/3·5점/주기 그대로. 엔딩 후 q3은 과거 회상으로 성립; 새 질문 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
choices: [{"answer":"십 분","response":"…짧아. 근데 너랑이면 그 정도도 좋아."},{"answer":"한 시간","response":"…알아주네. 너 좀 괜찮다."}]
big: 1
```

### br_nabi_camp_02

```yaml
sceneID: "br_nabi_camp_02"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "CAMP_LINES.nabi[1] 기존 q/답/big 유지"
event: "camp_question"
condition: "joined(nabi) AND 기존 campWho/campInfo/q 순서"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "모닥불"
cast: ["nabi","cmd"]
purpose: "다 있어 단정 제거; 결과와 무관"
conflictActionDecision: ["기존 질문","기존 답 선택","나비 반응"]
lines: [{"who":"nabi","text":"…별 보면 무슨 생각 해?"}]
cue: "불빛; 기존 선택 UI"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "선택지/3·5점/주기 그대로. 엔딩 후 q3은 과거 회상으로 성립; 새 질문 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
choices: [{"answer":"다 무사한지","response":"…나도. 돌아오는 발소리 들으면 좀 안심돼."},{"answer":"아무 생각 안 해","response":"…그게 제일 어려운 건데. 부럽다."}]
big: 0
```

### br_nabi_camp_03

```yaml
sceneID: "br_nabi_camp_03"
placement: {"state":"approved","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "nabi"
status: "approved"
runtimeMapping: "CAMP_LINES.nabi[2] 기존 q/답/big 유지"
event: "camp_question"
condition: "joined(nabi) AND 기존 campWho/campInfo/q 순서 AND seen(dawn2_2) AND 빙수 생환·교대 메인 완료"
requiredJoins: ["nabi"]
requiredSeen: ["dawn2_2"]
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "모닥불"
cast: ["nabi","cmd"]
purpose: "dawn2_2 이후, 스스로 판단을 말함"
conflictActionDecision: ["기존 질문","기존 답 선택","나비 반응"]
lines: [{"who":"nabi","text":"지휘관, 틀린 명령인 걸 알면서 따라 본 적 있어?"}]
cue: "불빛; 기존 선택 UI"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "선택지/3·5점/주기 그대로. 엔딩 후 q3은 과거 회상으로 성립; 새 질문 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
choices: [{"answer":"있어. 다음엔 안 따라","response":"…그래. 다음엔 내 생각도 말할게."},{"answer":"없어","response":"부럽네. 나도 그때 말할 걸 그랬어."}]
big: 0
```

### br_nabi_daily_01

```yaml
sceneID: "br_nabi_daily_01"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P02","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES.nabi[0] 보존"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 열린 광장/휴식 중"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "볕 좋은 자리"
conflictActionDecision: ["열린 광장/휴식 중","기존 보존","한 줄 반응"]
lines: [{"who":"nabi","text":"…여기 볕 좋아. 십 분만."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_02

```yaml
sceneID: "br_nabi_daily_02"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P02","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 휴식 중; 실제 수면 아님"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "안 자"
conflictActionDecision: ["휴식 중; 실제 수면 아님","능청스러운 부인","한 줄 반응"]
lines: [{"who":"nabi","text":"안 자. 눈 쉬는 중이야."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_03

```yaml
sceneID: "br_nabi_daily_03"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 휴식 중; 별도 날"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "이번에는 자"
conflictActionDecision: ["휴식 중; 별도 날","위와 동일 방문에 중복 금지","한 줄 반응"]
lines: [{"who":"nabi","text":"이번엔 자는 거 맞아."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_04

```yaml
sceneID: "br_nabi_daily_04"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P02","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 비긴급 방문만"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "급한 일"
conflictActionDecision: ["비긴급 방문만","우선순위 농담","한 줄 반응"]
lines: [{"who":"nabi","text":"중요한 일이야? 밥보다?"}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_05

```yaml
sceneID: "br_nabi_daily_05"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 자기 몫 간식 소품 컷; 미지원 시 HOLD"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "간식"
conflictActionDecision: ["자기 몫 간식 소품 컷; 미지원 시 HOLD","사소한 욕심","한 줄 반응"]
lines: [{"who":"nabi","text":"하나 먹었어. 맛있어서 두 개 더."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_06

```yaml
sceneID: "br_nabi_daily_06"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"nabi","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 훈련 후 칭찬 제스처 후보; 미지원 시 '나 꽤 잘 쏘지?'"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "칭찬"
conflictActionDecision: ["훈련 후 칭찬 제스처 후보; 미지원 시 '나 꽤 잘 쏘지?'","무심한 자신감","한 줄 반응"]
lines: [{"who":"nabi","text":"알아. 더 칭찬해도 돼."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_07

```yaml
sceneID: "br_nabi_daily_07"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P02","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND aim 실제 개방"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "aim 실제 열린 훈련장"
cast: ["nabi"]
purpose: "과녁"
conflictActionDecision: ["aim 실제 개방","자기 실력 기준","한 줄 반응"]
lines: [{"who":"nabi","text":"과녁 좀 더 멀리 놔. 재미없어."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_08

```yaml
sceneID: "br_nabi_daily_08"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND aim, 사격 전 짧은 지문; 새 물리 없음"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "aim 실제 열린 훈련장"
cast: ["nabi"]
purpose: "바람"
conflictActionDecision: ["aim, 사격 전 짧은 지문; 새 물리 없음","전문적 관찰","한 줄 반응"]
lines: [{"who":"nabi","text":"바람 바뀌었네. 잠깐."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_09

```yaml
sceneID: "br_nabi_daily_09"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P02","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 마을; 장비 손질 소품 후보"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "장비"
conflictActionDecision: ["마을; 장비 손질 소품 후보","직업 태도","한 줄 반응"]
lines: [{"who":"nabi","text":"총 닦는 건 안 귀찮아. 안 맞으면 더 귀찮거든."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_10

```yaml
sceneID: "br_nabi_daily_10"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"nabi","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "nabi"
status: "approved"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 일반 광장; 새 아이템 없음"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "분홍"
conflictActionDecision: ["일반 광장; 새 아이템 없음","기존 리본의 취향","한 줄 반응"]
lines: [{"who":"narr","text":"나비의 머리핀에 눈길이 갔다."},{"who":"nabi","text":"분홍색이 좋아."},{"who":"nabi","text":"의외야?"}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_11

```yaml
sceneID: "br_nabi_daily_11"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND cmd 함께 표시 가능; s>=2"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "자리"
conflictActionDecision: ["cmd 함께 표시 가능; s>=2","나비가 먼저 초대","한 줄 반응"]
lines: [{"who":"nabi","text":"여기 비었어. 앉을래?"}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_12

```yaml
sceneID: "br_nabi_daily_12"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 비긴급 휴식"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "배고픔"
conflictActionDecision: ["비긴급 휴식","자발적 행동","한 줄 반응"]
lines: [{"who":"nabi","text":"배고파. 일어나긴 싫고. …일어나야겠네."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_13

```yaml
sceneID: "br_nabi_daily_13"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 비긴급 광장"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "침묵"
conflictActionDecision: ["비긴급 광장","휴식을 즐김","한 줄 반응"]
lines: [{"who":"nabi","text":"쉿. 지금 아무것도 안 하는 중이야."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_14

```yaml
sceneID: "br_nabi_daily_14"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P03 L11~19"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 열린 광장 이동 후보"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "그림자"
conflictActionDecision: ["열린 광장 이동 후보","낮잠을 위한 부지런함","한 줄 반응"]
lines: [{"who":"nabi","text":"그늘이 움직였어. 내 자리도 옮겨야지."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_15

```yaml
sceneID: "br_nabi_daily_15"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L16~19","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES.nabi[2] 보존"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND joined(penguin) AND present(penguin)"
requiredJoins: ["nabi","penguin"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "방울"
conflictActionDecision: ["joined(penguin) AND present(penguin)","기존 보존","한 줄 반응"]
lines: [{"who":"nabi","text":"방울이 언니라고 불러. …싫진 않아."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄","penguin"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_16

```yaml
sceneID: "br_nabi_daily_16"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L16~19","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES.nabi[3] 보존"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND joined(fox) AND present(fox); 식사 지문/후속 확인 가능"
requiredJoins: ["nabi","fox"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "모루"
conflictActionDecision: ["joined(fox) AND present(fox); 식사 지문/후속 확인 가능","기존 보존","한 줄 반응"]
lines: [{"who":"nabi","text":"…밥 먹다 잔 거 아냐. 다 먹고 잔 거야."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄","fox"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_17

```yaml
sceneID: "br_nabi_daily_17"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S5","anchor":"C2-P04","starCandidate":5,"starOwner":"nabi","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "nabi"
status: "approved"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 식사 제공 컷 후보; 소품 미지원 HOLD"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "밥 선택"
conflictActionDecision: ["식사 제공 컷 후보; 소품 미지원 HOLD","작은 취향","한 줄 반응"]
lines: [{"who":"narr","text":"빵을 반으로 갈랐다. 나비가 손을 내밀었다."},{"who":"nabi","text":"바삭한 쪽 줘."},{"who":"nabi","text":"그게 더 맛있어."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_18

```yaml
sceneID: "br_nabi_daily_18"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 광장; 실제 먼 배경 또는 훈련 목표"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "멀리"
conflictActionDecision: ["광장; 실제 먼 배경 또는 훈련 목표","시야 자신감","한 줄 반응"]
lines: [{"who":"nabi","text":"저기 보이는 거? 나한텐 안 멀어."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_19

```yaml
sceneID: "br_nabi_daily_19"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R3","anchor":"after_settle_and_existing_guard","publicBondCandidate":3,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND s>=3, cmd 앞; 방울 pair02와 같은 날 제외"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "자발적 관심"
conflictActionDecision: ["s>=3, cmd 앞; 방울 pair02와 같은 날 제외","나비가 먼저 관심","한 줄 반응"]
lines: [{"who":"nabi","text":"오늘 뭐 재밌는 일 있었어?"}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_daily_20

```yaml
sceneID: "br_nabi_daily_20"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S5","anchor":"C2-P04","starCandidate":5,"starOwner":"nabi","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "nabi"
status: "approved"
runtimeMapping: "PLAZA_LINES 추가 후보 (기존 탭/선택/보상 유지)"
event: "plaza_visit"
condition: "joined(nabi) AND present(nabi) AND 기존 plaza guard AND quiet AND 광장 중립"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "열린 광장/실제 station"
cast: ["nabi"]
purpose: "졸린 눈"
conflictActionDecision: ["광장 중립","외형과 성격","한 줄 반응"]
lines: [{"who":"narr","text":"나비의 눈이 거의 감겨 있었다."},{"who":"nabi","text":"눈 뜨고 있어."},{"who":"nabi","text":"이게 뜬 거야."}]
cue: "기본 표정/필요 시 소품은 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "현장·시설 조건 평가 기능 미지원 시 중립 줄만 선별; 소품 및 실제 상대 미확인 문장은 HOLD. 하루 중복 보상 없음."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_pair_sprite_01

```yaml
sceneID: "br_nabi_pair_sprite_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"nabi","requiresActualCombatOwnership":true,"notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","Quality pass: independent multi-line optional scene reserved for growth. Only nabi must meet proposed star/ownership; other resident keeps original NPC/ownership/presence guard; not mandatory story."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "신규 생활 교류 후보; PAIR_LINES 전투 덱과 별개"
event: "town_pair"
condition: "joined(nabi) AND joined(sprite) AND present_both AND town_open AND quiet"
requiredJoins: ["nabi","sprite"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "실제 열린 광장/차 소품 후보"
cast: ["nabi","sprite","narr"]
purpose: "나비가 자신의 관찰을 이슬의 지식으로 보완"
conflictActionDecision: ["멀리 흔들리는 가지를 발견","이슬이 바람을 알려 줌","나비가 설명을 더 듣기로 선택"]
lines: [{"who":"narr","text":"나비가 멀리 흔들리는 나무를 바라본다."},{"who":"nabi","text":"저기 가지가 계속 움직여."},{"who":"sprite","text":"바람이야. 저쪽은 바람이 자주 돌아."},{"who":"nabi","text":"그래?"},{"who":"narr","text":"나비가 이슬이 가리키는 방향을 바라본다."},{"who":"nabi","text":"다음엔 먼저 알려 줘."},{"who":"sprite","text":"그래. 같이 보자."},{"who":"narr","text":"나비가 이슬 옆에 앉는다."}]
cue: "안전한 관찰 자세; 차는 실제 에셋이 준비된 경우에만"
estimatedReadingSeconds: 12
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "나무 시야/공동 현장 미확인 시 HOLD. 새로운 기지 경험·이슬 과거 없음. 이슬 작가 검수 전 채택 금지."
crossReview: ["총괄","sprite"]
canonRefs: ["RELATIONSHIPS.md nabi–sprite","CANON.md","townworld.js"]
```

### br_nabi_progress_first_residual

```yaml
sceneID: "br_nabi_progress_first_residual"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"first_residual_actual","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"H"}
owner: "nabi"
status: "proposed"
runtimeMapping: "기억이 남은 존재임을 실제 확인한 승인 장면 뒤; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND 잔재를 실제 확인한 장면"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "1회차 해당 메인 사실 공개 뒤"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"저건 사람이 아니야. 기억이야."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기억의 흔적으로 확인된 대상에만; 다른 존재의 생사·정체를 단정하지 않음; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c1_snow

```yaml
sceneID: "br_nabi_progress_c1_snow"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P02_2026-12-10_detail_review","anchor":"C1-P02 L20 dawn1_2 이후","phaseFloorCandidate":"C1-P02","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"R","firstOfferCandidate":"P02 L20 이후","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","sceneCraftReview":"C1-P02_context_action_consequence_user_direction"}
owner: "nabi"
status: "proposed"
runtimeMapping: "1회차 2장 종료 뒤; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND seen(dawn1_2) AND 실제 현장 가능·비경보 AND 최신 사건 맥락"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "1회차 L20 이후; 늦은 합류 회상"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "고립된 기지와 사람이 있는 마을의 대비; 새로운 과거 사건 공개 없음"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"narr","text":"나비가 광장의 볕 드는 자리에서 졸다가 잠시 눈을 뜬다. 멀리 주민들의 웃음소리가 들린다."},{"who":"nabi","text":"…여긴 잠깐 눈 감아도 괜찮네."},{"who":"narr","text":"나비가 다시 눈을 감고 편안하게 쉰다."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 13
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "이미 지역이 소개된 뒤; 기지 이름 설명은 메인에 맡김; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c1_end

```yaml
sceneID: "br_nabi_progress_c1_end"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending1","phaseFloorCandidate":"C1-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"H"}
owner: "nabi"
status: "proposed"
runtimeMapping: "1회차 엔딩 뒤; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND ending1 seen"
requiredJoins: ["nabi"]
requiredSeen: ["ending1"]
cycleLStars: "1회차 종료 이후"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"저 너머에도 사람이 있어."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 엔딩 의미 보존; 기존 메인 대사 중복 출력 금지; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c2_20

```yaml
sceneID: "br_nabi_progress_c2_20"
placement: {"state":"draft","kind":"progress","role":"MAIN_INSERT_CANDIDATE","review":"selected_body_or_excerpt_review","anchor":"dawn2_2","phaseFloorCandidate":"C2-P02","flowCandidate":"M"}
owner: "nabi"
status: "proposed"
runtimeMapping: "dawn2_2 기존 장면; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND seen(dawn2_2) / 해당 장면 안"
requiredJoins: ["nabi"]
requiredSeen: ["dawn2_2"]
cycleLStars: "2회차 L20 이후"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"…알아. 나도 거기 있었어."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "이 문장만; 미공개 기지 과거 추가 금지; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c2_30

```yaml
sceneID: "br_nabi_progress_c2_30"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"deulkkak","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"I"}
owner: "nabi"
status: "proposed"
runtimeMapping: "deulkkak 공개 이후; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND seen(deulkkak) AND reveal 완료 후 큐"
requiredJoins: ["nabi"]
requiredSeen: ["deulkkak"]
cycleLStars: "2회차 L30 이후"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"그때는 기다리는 게 맞다고 생각했어."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "자신의 기다림까지만; 미확정 지시·원인 추정 금지; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c2_30_choice

```yaml
sceneID: "br_nabi_progress_c2_30_choice"
placement: {"state":"draft","kind":"progress","role":"MAIN_INSERT_CANDIDATE","review":"selected_body_or_excerpt_review","anchor":"deulkkak","phaseFloorCandidate":"C2-P05","flowCandidate":"I"}
owner: "nabi"
status: "proposed"
runtimeMapping: "deulkkak 공개 이후 별도 반응; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND seen(deulkkak) AND reveal 완료 후 큐"
requiredJoins: ["nabi"]
requiredSeen: ["deulkkak"]
cycleLStars: "2회차 L30 이후"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"다시 기다리기만 하지는 않을 거야."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "인연4/캠프3과 같은 큐에 중복 배치 금지; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c2_40

```yaml
sceneID: "br_nabi_progress_c2_40"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"lastline","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "nabi"
status: "proposed"
runtimeMapping: "lastline 이후; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND seen(lastline) AND reveal 완료 후 큐"
requiredJoins: ["nabi"]
requiredSeen: ["lastline"]
cycleLStars: "2회차 L40 이후"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"너도 거기 있었구나. …알겠어."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "정체는 총괄 공개 뒤; 실명/새 기억 금지; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c2_50

```yaml
sceneID: "br_nabi_progress_c2_50"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"dawn2_5","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"I"}
owner: "nabi"
status: "proposed"
runtimeMapping: "dawn2_5 이후; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND seen(dawn2_5) AND reveal 완료 후 큐"
requiredJoins: ["nabi"]
requiredSeen: ["dawn2_5"]
cycleLStars: "2회차 L50 이후"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"그날 못 간 곳이야. 이번엔 갈 거야."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "원인/책임을 앞서 단정하지 않음; 현재 출격 강제 없음; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_c2_end

```yaml
sceneID: "br_nabi_progress_c2_end"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"I"}
owner: "nabi"
status: "proposed"
runtimeMapping: "2회차 엔딩 기존 경계 의미; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND ending2 공개 컷 이후"
requiredJoins: ["nabi"]
requiredSeen: ["ending2"]
cycleLStars: "2회차 엔딩; 당시 회상만"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"나 여기 있을게. 마지막 사람 나갈 때까지."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "총괄 소유 엔딩: 별도 guard 컷/대사 후보만; 새 엔딩 없음; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_progress_patrol

```yaml
sceneID: "br_nabi_progress_patrol"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"patrol_after_ending2","phaseFloorCandidate":"POST","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "nabi"
status: "proposed"
runtimeMapping: "순찰 진입 뒤; 선택 반응 후보, 메인 원문 보존"
event: "progress_reaction"
condition: "joined(nabi) AND endedCycles>=2 AND 실제 순찰"
requiredJoins: ["nabi"]
requiredSeen: ["ending2"]
cycleLStars: "3회차 이상"
location: "기존 장면/귀환/광장"
cast: ["nabi"]
purpose: "진행 상태에 맞는 나비의 선택"
conflictActionDecision: ["실제 사건 확인","짧은 반응","다음 행동"]
lines: [{"who":"nabi","text":"오늘은 내가 먼저 볼게. 다녀오자."}]
cue: "기본 표정; 중요한 때 눈 뜨기 후보"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "평상시 경계; 엔딩을 되돌리지 않음; 기존 이벤트에 포함되면 별도 팝업 금지. 늦은 해금 시 회상 또는 생략."
crossReview: ["총괄","엔진"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_call

```yaml
sceneID: "br_nabi_combat_call"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "nabi"
status: "proposed"
runtimeMapping: "MATE_LINES.nabi.call"
event: "combat_or_growth"
condition: "joined(nabi) AND 최초 신호 획득 (영입 아님)"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["최초 신호 획득 (영입 아님)","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"…무전 받았어. 깨우지 말랬는데. 간다."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 보존; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_star5

```yaml
sceneID: "br_nabi_combat_star5"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing star5 line separate from candidate optional star reserve; do not double-notify."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "MATE_LINES.nabi.star5"
event: "combat_or_growth"
condition: "joined(nabi) AND 실제 5성 도달"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["실제 5성 도달","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"…이제 안 깨워도 돼. 먼저 일어나 있을게."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 보존; 스포일러 없음; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_sortie_lead

```yaml
sceneID: "br_nabi_combat_sortie_lead"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "nabi"
status: "proposed"
runtimeMapping: "편성/출격 카드 후보"
event: "combat_or_growth"
condition: "joined(nabi) AND 실제 나비 lead"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["실제 나비 lead","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"높은 데 하나만. 나머진 알아서."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 lore 보존; 높이 요구는 말투이지 새 전투 위치; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_sortie_support

```yaml
sceneID: "br_nabi_combat_sortie_support"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "nabi"
status: "proposed"
runtimeMapping: "지원 카드 후보"
event: "combat_or_growth"
condition: "joined(nabi) AND 실제 나비 support 편성"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["실제 나비 support 편성","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"…저기. 큰 거."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 lore 보존; 대상 확정 전 공격 결과 단정 금지; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_sniper

```yaml
sceneID: "br_nabi_combat_sniper"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "nabi"
status: "proposed"
runtimeMapping: "짝 특수병 카드 후보"
event: "combat_or_growth"
condition: "joined(nabi) AND 실제 나비 lead AND 실제 저격수 편성"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["실제 나비 lead AND 실제 저격수 편성","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"내 자리 뺏지 마. …농담이야."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 lore 보존; 실제 짝 조건; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_skill

```yaml
sceneID: "br_nabi_combat_skill"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "nabi"
status: "proposed"
runtimeMapping: "스킬 컷인/카드 기존 후보"
event: "combat_or_growth"
condition: "joined(nabi) AND 나비 active 발동 실제 확인"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["나비 active 발동 실제 확인","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"…셋, 둘, 하나."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 보존; 사격 성공/명중 횟수 보장 금지; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_win

```yaml
sceneID: "br_nabi_combat_win"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "nabi"
status: "proposed"
runtimeMapping: "WIN_LINES.nabi 교정"
event: "combat_or_growth"
condition: "joined(nabi) AND 실제 승리 AND 기존 s>=4 AND 실제 나비 참여"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["실제 승리 AND 기존 s>=4 AND 실제 나비 참여","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"끝. 이제 내 시간이야."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 '다 맞혔어' 삭제; 무손실/명중 보장 없음; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_combat_shout

```yaml
sceneID: "br_nabi_combat_shout"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "nabi"
status: "proposed"
runtimeMapping: "SHOUT_LINES.nabi 후보"
event: "combat_or_growth"
condition: "joined(nabi) AND 기존 s>=5 AND 실제 나비 참여"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "전체 회차; 현재 소유/조건 기준"
location: "기존 동료 카드/결과/컷인"
cast: ["nabi"]
purpose: "실제 역할 및 성장에 맞는 짧은 대사"
conflictActionDecision: ["기존 s>=5 AND 실제 나비 참여","한 줄 반응","기존 보상 유지"]
lines: [{"who":"nabi","text":"…셋, 둘, 하나. 네 신호에."}]
cue: "기존 초상/아이콘/컷인; 전투 캔버스 신규 글 없음"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 보존; 신호 협력이지 명령 무조건 복종 아님; 자동·위임 방어에 실제 참여 단정 금지. 현행 표시 경로 없는 것은 BR4 요청."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```

### br_nabi_fire

```yaml
sceneID: "br_nabi_fire"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing ending selection preserved."]}
owner: "nabi"
status: "proposed"
runtimeMapping: "FIRE_LINES.nabi 기존 그대로"
event: "fire_epilogue"
condition: "joined(nabi) AND 기존 FIRE_LINES 선정"
requiredJoins: ["nabi"]
requiredSeen: []
cycleLStars: "기존 엔딩 FIRE_LINES 로직"
location: "기존 엔딩 후일담 지붕 컷"
cast: ["nabi","cmd","narr"]
purpose: "함께 불꽃을 보고 잠들지 않는 나비"
conflictActionDecision: ["실제 불꽃","지휘관을 부름","이번에는 깨어 있음"]
lines: [{"who":"narr","text":"밤. 진짜 불꽃놀이. 나비가 지붕 위에서 지휘관을 부른다."},{"who":"nabi","text":"…여기가 제일 잘 보여."},{"who":"narr","text":"이번엔 잠들지 않는다."}]
cue: "기존 지붕 후일담; 실제 마을 이동 station으로 추가하지 않음"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "선정 로직/엔딩/인연 열람 전제 변경 금지; 지붕 컷 미지원 시 기존 원문. 인연5를 안 봐도 성립."
crossReview: ["총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md"]
```


## E. 자체 검수 및 통합 인계

- **자연스러움/사건성:** 합류·인연1~5는 사용자 수정 반영. 인연1 침묵 반복, 2 자리 지정, 3 자발적 접근, 4 구체적 점호 경험, 5 두 번 따라가는 행동; 서로 다른 변화. 인연1/5만 침묵 기호 사용. 인연5는 작전 경로나 명령 논리로 회귀하지 않음. 인연4 원문 추상 표현 대신 경험을 말하고 지휘관의 시선에 반응. 인연4는 다른 인물과 동일한 과거 고백 구조가 아니라 혼자 불렀던 경험과 현재 응답의 대비. 5는 과거를 극복한다는 교훈을 말하지 않음.
- **원문 보존:** join ID, BOND 배열/점수/q/답/big, MATE call/star5, skill, 짝, SHOUT, FIRE_LINES, dawn2_2 핵심 대사. 기존 PLAZA 지붕에서 '다 있어'는 실제 부재/파견 상태 단정 및 미구현 지붕 station 때문에 폐기 후보. WIN '다 맞혔어'는 실제 명중 검증 없으므로 교정. CAMP2 '다 있어' 교정, CAMP3 답 인덱스 유지. BOND5 '명령 말고 너를 따를게'는 무조건적 복종을 연상시키고 인연 결말과 어긋나 교체. 인연4/5/camp3 need 보강은 별도 승인 및 엔진 검토 필요.
- **공개/선행:** br_nabi_bond_04/05, camp_03은 dawn2_2 빙수 생환·교대 이후; 05 자체는 과거 스포일러 없으나 기존 단계 계약을 유지. progress_c2_20/30/40/50는 각 메인 사실을 앞서지 않음. seen 시작과 완독 차이, 공개 큐 및 late unlock 회상 처리 BR4 HOLD. 기존 s 유지하고 p 누적, 기존 답 보상/다음 단계 소비 변화 없음. ending2 대사는 총괄 검토 후보만, 기존 엔딩 수정 없음.
- **구현 HOLD:** 인연1의 침묵 말풍선·기존 단계 알림 1회 대체, 인연2 공동 벤치, 3·5 방문/따라가기, 나비 표정, 소품, 실제 현장/파견/경보 guard. 구현이 없으면 compact만 선택. 실제 사용자가 여러 번 침묵하거나 따라다니면 추가 인연점을 얻는 새 시스템은 만들지 않는다. 고정 장소/나비 동시 출격/전투 캔버스 신규 글/재화·스킬 변경 없음.
- **선별:** daily_02/03은 같은 날 연속 표시 금지; daily_05/17 소품 컷 미지원 시 HOLD; daily_19는 방울 pair02와 의미 중복 가능하므로 우선순위 낮음. progress_c2_30/choice와 bond4/camp3는 같은 공개 직후 중복 표시 금지. 메인 scene 중 대사가 이미 있으면 별도 후보 표시 생략. 모루/방울 조용한 자리 교류 선별은 총괄에게 요청. 이슬 교차 승인 미확보.
- **테스트 요청:** 누적 별30 다양한 레벨/동시 합류/늦은 복구, 390×844 확장/compact/스킵/리플레이, 복수 단계 같은 정산, 경보·모달·리로드·오프라인, p/s/q/t/저장/보상 불변, 기존 공개 ID의 대체 앵커 이행, 2/40 정체, 2/50 인과, 엔딩 이후 첫 열람과 순찰. 명중/보스/지원/방어는 기존 제품 계약 검증만. 이번 PR은 문서 검수로 제품 실행 테스트 하지 않음.
- **납품:** 50개 신규/매핑 YAML 블록, 공동 5개 교차 검수 표. 수량 때문에 추가 사건을 만들지 않음. 기존 문서와 코드/버전 미수정. 외부 인기 순위는 최신 재확인 근거 부족으로 정량 단정 제외. 사용자가 승인한 대표 인연/합류의 구현 여부는 BR4/5/8/10에서 별도 승인.

## BG3 도트 제작용 장비 외형 참조

[나비 장비 SD 원화](../../../art-concepts/bg3-sd-roster-v2/weapons/03-nabi.png) · [공통 장비 참조표](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md). 나무 몸체와 긴 윤곽. 인물은 지정 검수판 두 장만 참조. 서사 원문·기존 공개 조건·[CD-HR2](../../combat-design/CD-HR2-HERO-REWORK.md) 전투 규칙을 변경하지 않는다.

## BG3 도트 제작용 캐릭터 SD 원화

[나비 SD 제작 입력·승인 범위](../../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#nabi) · [승인 투명 원화](../../../art-concepts/br-character/nabi/nabi-fullbody-v23-transparent.png) · [기본형](../../../art-concepts/bg3-sd-roster-v2/heroes/nabi/basic-v05-headfit.png) · [전용 장비](../../../art-concepts/bg3-sd-roster-v2/weapons/03-nabi.png) · [전투형](../../../art-concepts/bg3-sd-roster-v2/heroes/nabi/combat-v05-headfit.png). SD 원화 참조이며 설정·제품 연결은 그대로 유지한다.

## BG3 전투 도트 제작 참조

[나비의 기본 정면·공격 정면·후면 8프레임](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md#영웅-nabi). **이 세트가 최신 SD 정본이자 도트화 단일 입력**이다. 기존 SD 항목은 과거 이력 또는 다른 용도 참고이며 이 도트화에 대입하지 않는다. 나무 몸체 저격총. 회녹색 머리, 후면 기준 나비핀과 낮은 조준 실루엣 유지. 전투 판정·서사·해금·제품 적용 상태는 변경하지 않는다.

## 본편 캐릭터성·코미디 운용 (2026-12-20 사용자 방향)

공통 규칙은 [WRITING-GUIDE](../WRITING-GUIDE.md#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향). 핵심 한두 가지만 남기고, 나머지 아이디어·장면 후보는 [보관 플롯](../COMEDY-PLOT-BACKLOG.md)에 둔다. 아래 대사는 방향 예시이며 확정 원고가 아니다. 기존 승인 대사·인연·해금·공개 가드는 바꾸지 않는다.

**핵심:** 무표정한 저격수. 어려운 일보다 칭찬에 약하다. 칭찬은 진짜이고, 놀리는 대상은 실력이 아니라 숨기려는 표정이다.

- 칭찬 사다리: ① “…별거 아냐.” 하고 모자를 눌러쓰지만 광대가 올라가 있다(join_nabi에 첫 씨앗이 있음) → ② 플레이어가 **방금 본** 기여를 구체적으로 칭찬하면 말보다 동작이 먼저 나온다(“…진짜?”) → ③ “역시 나비가 있어서 해낼 수 있었어.” / 모자 / “못 들었어? 다시 말해 줄까?” / “…들었어.” 이제 부정하지 않는다. 장면 수는 고정하지 않는다.
- 지휘관 칭찬은 디렉터가 승인한 본편 장면에서만 쓴다(WRITING-GUIDE 예외 규정). 칭찬을 미끼로 이상한 일을 시키거나 전투 결과를 과장하지 않는다.
- **보조 버릇:** 방울 속보에는 건조하게 정정한다(“……네 옆에서 봤어.”, C1-P02 귀환 반영). 칭찬받고 아무도 안 시켰는데 더 먼 빈 캔을 한 번 더 맞히는 변주. 나비는 “셋, 둘, 하나”로 거꾸로 세고 지휘관은 사람을 늘려 센다. 둘의 셈이 맞물리는 장면은 C02 후반 후보다(기존 5단계 “네 신호에.”).
