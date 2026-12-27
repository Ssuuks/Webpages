# BR3 영차(newt) — 일할 땐 반장, 쉴 땐 영차

> **2026-12-17 사용자 승인 — 전투 기본 공격 리워크(설계 정본, 제품 구현 전):** 기본 공격은 보유 공구인 몽키스패너를 느리고 묵직하게 내리치는 근거리 범위 타격과 강한 넉백. 투사체 없음. 2026-12-18 사용자 정정: 기존 빠루 표기는 부정확한 명칭이며 일상 소품과 전투용 장비 모두 몽키스패너를 사용한다. 기존 현장 공구 관련 일상 소품/대사는 유지한다. 모루와 달리 단발 강타. 특수병 보호·화력 강화 유지. [CD-HR2 전투 스펙](../../combat-design/CD-HR2-HERO-REWORK.md)이 아래 과거 기본 공격 기술 및 전투 아트 요구와 충돌할 경우 우선한다. 인물의 과거·인연·대사·해금은 변경하지 않는다.

**#223 D02 행적 (작가 전용, 공개 가드 유지):** 현재 39/당시 36세. 점검 연기 도장·비번 뒤 발전소 정상 근무 및 안전 점검. 대침식 뒤 설비·인원 보호. 사고 전체 C2-P05 공개(기존 tape5 ID 이행 검증), 쉬지 못한 과거 기존 가드. [공통 연표](../TIMELINE.md) 참조. 인연 구조/ID/보상 불변.

기준 main `0e733c352508e9095ddf5c0ef994d5dfedf21c34`. #164·167·168 머지 확인, #165 영차 후속 연구 `5f7502e56fd18530eabfb6ca3907bf1713df6865` 별도 열린 백로그. 사용자 39세 변경 및 털털한 아줌마→현장 장인/포용력→인연 후반의 드문 쑥스러움, 직접 밈을 인연3·5에 집중, 망치 개그와 사건 중심 코미디, 인연4의 눈물과 인연5의 포옹을 반영한 사용자 승인 방향으로 재설계. 문서 한 파일만; 제품 구현 승인 아님.

## A. 인물·연기·관계

- 현재 39세 성인 여성(기존 lore 52세, BR2 후속 43세를 최신 사용자 결정으로 대체; 사고 당시 36세). 협곡 발전소 작업반장, 방어형. BR4 C1-P05 내부 L5 발견·승리 지급(레거시 L43은 제품 이행 비교용). 주황색 곱슬머리, 비스듬한 안전모, 팔 수건, 커다란 스패너와 구수한 반말(허허, ~일세, ~하게, 영차), 노동요, 아재 개그, 촌장에게만 존댓말 유지. 본편에서의 반응·반복 장치·페어는 문서 끝 [본편 캐릭터성·코미디 운용](#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향) 절을 따른다.
- **C1-P05 사용자 승인 (2026-12-11):** 대침식 이후 발전소 외곽의 안전한 설비와 남은 공급 경로를 지켜 주변 거주지에 조금이나마 전력을 보내 왔다. 혼자 힘으로는 침식된 내부 설비에 접근하기 어려워 정상 공급을 회복하지 못했다. 구조를 기다리는 사람이 아니라 이미 일하고 있는 반장. 부대와 L5에 협력·전투 합류하여 내부의 가동 악몽을 해결하고 마을에도 기술을 보탠다. 정확한 공급량·지역 수·배전 기술·3년 내 상세 동선은 미확정. 사고 당시 개인 책임의 공개 가드와 기존 인연은 불변.
- 처음에는 정말 털털하고 유쾌한 동네 아줌마 같다. 밥은 먹었는지 묻고, 제 농담에 제일 크게 웃으며, 일을 마친 동료에게 잔을 건넨다. 안전에는 단호하되 사소한 실패는 너그럽게 받아 준다. 누구든 잘하던 것을 보여 주면 칭찬한다. 기술을 가르치고, 남의 힘을 어떻게 아낄지 안다. 공구 자랑이 길고 아재 개그를 수첩에 모아 다니는 인간적 허점. 흔들리는 술상을 웃으며 함께 고치고 아낀다. 수첩·술상·꽃은 장면 소품, 신규 제작/수집/재화 없음. 주점 운영 설정 없음.
- 애주가의 즐거움은 퇴근, 성취, 동료와의 대화. 음주 강요/취중 작업/취중 전투/위험 미화 금지. 지휘관의 성별·나이 미확정, 음주 잔은 차 또는 중립 음료. 평소에도 술 없는 상황에서 독립적으로 매력적이어야 한다.
- 관계의 핵심은 포용력과 상호적인 친밀감. 초반에 나이·외모 자조나 수줍음을 암시하지 않는다. 인연3에서 자신에게 온 꽃에 당황해 농담으로 물러서다가 마음을 열고, 사용자가 승인한 직접 밈 “아줌마를 놀리면 안 돼.”를 사용한다. 평소 말투가 그 순간만 사라진다. 인연4는 점검을 마친 지휘관에게 현장을 맡기고 처음 눈물을 보이는 장면이며 사고 책임을 가볍게 만들지 않는다. 인연5는 휴일의 영차를 찾아온 지휘관에게 능청스럽게 농담하다가 마음을 확인하고 포옹하는 최대 인연 보상; 직접 밈 표현을 이 장면에 집중한다. 인연3·5 이외 밈 호칭 반복 금지. 그 외 고인연 대사는 드문 편애·여유·쑥스러움 후보. 밈을 모르는 플레이어도 사건 자체를 이해하게 쓴다. 원본 밈의 포용과 자제/호감의 충돌은 사용자가 제공한 해석을 채택하되 실제 커뮤니티 유행의 원인이나 인구통계로 입증되었다고 주장하지 않음. 직접 연애 확정·성적 농담·비밀 관계·상대 나이 단정 금지; 기존 CANON의 우정/신뢰 범위 안에서 여운을 남긴다.
- 과거 사실(편집자용): 3년 전 점검 연기 서류에 도장을 찍었고 사고 당시 비번. 직접 목격하지 않았다. 이후 쉬는 날을 쓰지 못했다. dawn1_5 이후 인연4/캠프3 개인 고백, tape5 이전 사고 전체 인과 금지. 사고 이후 초기 침식/반년 전 길 전체 대확산, 현재 길 회복·마을 재건. 새로운 희생자·가족·사고 원인·면역 없음. dawn2_5 원문 “아니. 도장 찍은 건 나야. 다음 점검은 안 미뤄.”(실제 원문에는 선행 말줄임표) 및 두 엔딩 그대로.
- 차별성: 뭉치의 자기희생 대신 함께 일하고 즐겁게 마치는 기술, 모루의 힘/승부 대신 공구·현장 경험, 보리의 치료/연구 대신 작업과 전력 정비, 방울의 사교 대신 동료 작업의 성취, 나비의 무심함 대신 호탕함과 포용, 쪽지의 계획·회의 대신 실행, 이슬의 자연 탐험/가족 대신 현장 취미와 상호적인 어른의 친밀함. 짤랑은 별도 상인·능숙한 성숙미 방향, 영차는 무방비한 털털함과 드문 당황. 기존 일곱 원고 변경 없음.

### 연구 근거 (공식 설정 / 독자 설문 / 해석 구분)
| 사례 | 확인 출처 및 구분 | 채택 요소 / 배제 |
|---|---|---|
| 토바 미나미 | [유루캠프 SEASON2 공식](https://yurucamp.jp/second/character/character_7.php), [게임 공식](https://game.mages.co.jp/yurucamp/) — 캠핑 지식, 지도와 애주가 설정 | 업무·휴식 대비, 친근함; 취중 판단/기존 대사 복제 금지 |
| 하이터 | [프리렌 공식](https://frieren-anime.jp/character/chara5.html) — 뛰어난 회복 마법과 술을 좋아하는 성격 | 믿을 만한 전문가와 능청스러움의 공존; 의료 역할은 보리 소유 |
| 호시구마 | [명일방주 애니 공식](https://2nd.arknights-anime.jp/character/Hoshiguma) — 용맹함과 냉정함, 상관의 신뢰 | 듬직한 방어형 여성, 동료 신뢰; 외형·직업·대사 복제 금지 |
| 미사토 / 토바 | [애니메! 애니메! 2021 독자 설문](https://s.animeanime.jp/article/2021/08/24/63402_2.html) 미사토 14위/토바 8위, [2022](https://animeanime.jp/article/2022/08/24/71615.html) 7위/10위, [2025 맥주 이미지 설문](https://cho-animedia.jp/article/2025/08/02/53336_2.html) 2위/5위 | 속성별 독자 투표이지 전체 인기나 선호 인과 입증 아님. 일상에서 맛있게 쉬는 모습과 전문성의 대비를 창작 가설로 사용 |
| 츠나데 / 프랑키 | 선행 비교에서 논의한 참조 유형(성숙한 카리스마/기술 자부심); 이번 검증에서 별도 공식 자료·인기 수치 미확인 | 타입 수준 참고만; 직접 인용·순위 주장 없음 |

## B. 실제 능력과 계약

| 항목 | 실제 소스와 해석 |
|---|---|
| 합류 | roster.js 154~161/958~962, mates.js 175~178. maxL>43, Lv1/1성; 기존 join_newt when.join. 발견 카드는 제안, 실제 소유와 분리 |
| 노동요 | core.js 3802~3943/5967~5973: soft(게이트·톱날 제외)에서 slam 또는 실제 병력손실≥max(3,ceil(before×.15)) 시 특수병 hit 이탈을 결정론적 누산(초기 .5)으로 방지. 전멸 경로 제외. song Lv1/3/5=.5/.6/.7, 확률 난수 아님. escort 3996~3999 호위 필요 병력×(1-song/2)로 .75/.70/.65. 호위 부족 이탈 자체 무조건 방지 아님. |
| 영차! | core.js 5964/6500~6540, roster 154~161. 4초 벽/보스 손실×.5(특수 원인·장부 기존대로), 공격 특수병 화력×1.6/1.75/1.9(Lv1/3/5). 특수병 없으면 공격 증가 없음. 의무병 일반 치료 증가 아님. 기본 충전 16×(1-.06×(heroEff(lv)-1)) =16/14.08/12.16초, 5성 ×.85, 3성 시작 .5; Lv5 이후 유효레벨 감쇠와 공명 기존 heroV 적용. |
| 지원 | roster 272~275, 301~307, core 4664~4667/5355~5364/5905. 기운 내 p=.1~.5, 일반 캠페인 지속 ×(1+3p)=1.3~2.5, 처치 충전 +30%p 확률; 레거시 무한 지속 연장 없음/+30%p, 개편 원정 +20%p/4초 휴지기(공명/평균 기존 분기 별도). 실제 지원 편성·성급/레벨 경로 그대로. |
| 고정 방어 | newRaid 3504~3535 및 initRaidFront 3589~3616: 대장 Lv3 고정·지원 미전달, 이동 벽/게이트 없음, 공격 특수병 0이면 보스 경감 위주. 특수병 편성에 따른 실제 기여/현행 승률은 미측정. 시설 자체 강화/치료/영구 병과 부상 방지 효과 없음. |
| 성능 이력 | STORY.md 151~152 과거 캠페인 실측 뭉치 대비 -11.5/-8.8%p는 이전 사용자 승인 약세. 현재 방어전 실측과 혼동 금지. [#165 영차 백로그](https://github.com/Ssuuks/Webpages/commit/5f7502e56fd18530eabfb6ca3907bf1713df6865) A 유지+기여 표시, B 공격 특수병 재사용 대기 일부 단축, C 좁은 고정 전면 보완. 전부 총괄 승인/실측 HOLD. 실제 제품 코드·수치 변경 없음. |
| 마을 | townworld.js STATIONS 239~241, HERO_ROLES 302: anvil(hammer)·logs(work) 기본, bench1(work) from:2(단계 2 이상). 실제 station 가용성/현장 가능·비경보 조건; 광장/초상 대체, 열리지 않은 화덕/시설 사용 금지. 기존 대장간·온천 등 해금 변경 없음. |

**전투 캐릭터성 연결:** 노동요는 현장 경험으로 특수병과 호위를 지켜 주는 반장의 지휘, 영차!는 위험한 고비에서 함께 버티는 힘, 기운 내는 다른 대장이 능력을 더 오래 발휘하도록 북돋는 지원이다. 장비 정비·시설 지원은 #165의 후속 후보이지 현재 효과가 아니다. 공격형 특수병이 없을 때 화력 증가를 암시하지 않고, 시설 수리·병력 회복·재사용 대기 단축을 실제 발동 대사로 약속하지 않는다. 술/밈은 마을에서만, 전투에서는 전문가의 태도와 노동요를 유지한다.

기존 bond.js p=[0,10,30,60,100], s 공개, q 질문 순서, t 광장 탭 날짜 보존. 인연4 need:dawn1_5, 모닥불3 동일, 인연5는 앞 단계 공개 순서를 통과하지만 별도의 신규 need를 만들지 않는다. 지휘관 신규 발화 없음. 대사 속 질문은 상대의 행동에 대한 반응이며 별도 입력/점수 없음. 캠프 두 답과 big 및 3/5점 그대로. 신규 고인연·실제 행동·복수 station 조건은 manifest/엔진/UX 승인 전 HOLD. 경보, 파견 등 실제 부재 시 생활 컷 생략/대체. SCENES seen은 시작 표시이지 완독·획득 확인 아님. 스킵/다시보기·늦은 해금·저장/결정론·보상/정산 불변. 원문/compact/확장 중 실제 표시 하나만 채택.

## C. 발견·합류·정착 및 인연

### br_newt_discover — 갱도에서 들리는 노동요

```yaml
sceneID: "br_newt_discover"
placement: {"state":"reference_only","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P05_2026-12-11_user_direction","anchor":"C1-P05 L5 join_newt reference","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","독립 발견 컷 생략; 첫 만남/공급 동기는 join_newt 한 장면. 기존 ID·기열람 권리 보존."],"flowCandidate":"I"}
owner: "newt"
status: "proposed"
runtimeMapping: "독립 발견 표시 비활성 후보; 기존 ID의 열람·다시보기 권리 보존, BR-C 이행"
event: "discover"
condition: "별도 자동/선택 재생 없음; C1-P05 L5 join_newt로 첫 만남 통합; 기존 ID·원문 및 저장권리 보존"
requiredJoins: []
requiredSeen: []
cycleLStars: "C1-P05 내부 L5 참조; 기존 L43은 제품 이행 비교용"
location: "협곡 갱도 입구(서사 컷)"
cast: ["narr","newt"]
purpose: "갱도에서 들리는 노동요"
conflictActionDecision: ["노동요로 발견","현장 안전 안내","지휘관이 길을 계속 감"]
lines: [{"who":"narr","text":"협곡 갱도 입구에서 금속 긁는 소리와 노랫소리가 들린다."},{"who":"newt","text":"하나 둘, 영차!"},{"who":"narr","text":"주황 곱슬머리의 작업반장이 통로 가장자리로 공구 상자를 옮긴다."},{"who":"newt","text":"어이, 지나가는 양반! 발밑 조심하게. 저쪽이 길일세!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 15
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "원문은 보존 참고용. 신규 독립 재생 없이 join_newt의 첫 만남으로 통합; 지급·열람 지연 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### join_newt — 새 반장 양반

```yaml
sceneID: "join_newt"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P05_2026-12-11_user_direction","anchor":"C1-P05 L5 victory","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","L5 발견 및 실제 전투 지급 방향 승인. 상세 검수 대상. 신규 독립 discover 재생 없음. 필수 정보는 기존 소유에도 중립 메인으로 전달."],"flowCandidate":"M"}
owner: "newt"
status: "proposed"
runtimeMapping: "SCENES.join_newt 기존 ID/when 유지; 기존 획득과 분리"
event: "join_newt"
condition: "joined(newt) AND 기존 dueScenes after when.join(newt) AND NOT seen(join_newt)"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "C1-P05 내부 L5 승리(기존 소유/복구 보존, 레거시 maxL>43 이행 검증)"
location: "발전소 외곽 안전 작업장 또는 늦은 표시 회상"
cast: ["narr","newt","mungchi","penguin"]
purpose: "남아 있던 전력의 주인과 공동 작업 시작"
conflictActionDecision: ["영차가 외곽 전력을 유지 중","주민에게 불이 들어온 것을 확인","부대와 내부 설비 복구 협력"]
lines: [{"who":"narr","text":"낡은 작업장 창에 작은 전등이 켜졌다."},{"who":"narr","text":"주황 곱슬머리의 작업반장이 벽 너머 불빛을 살폈다."},{"who":"newt","text":"하나, 둘…… 됐군! 저쪽 집도 불이 들어왔네."},{"who":"mungchi","text":"어? 여기서 전기를 보내고 있었어요?"},{"who":"newt","text":"허허! 누군가는 해야지 않겠나."},{"who":"newt","text":"멀쩡한 데만 골라 살려 놓았네."},{"who":"penguin","text":"그럼 우리 마을 무전탑도 살릴 수 있어요?"},{"who":"newt","text":"마을까지 제대로 보내려면 안쪽 설비를 되찾아야 하네."},{"who":"newt","text":"저 안은 혼자 들어갔다간 공구 상자만 남겠어."},{"who":"mungchi","text":"그럼 같이 갑시다! 저희가 길을 열게요."},{"who":"newt","text":"오호! 그럼 일손이 왔구먼. 난 영차일세."},{"who":"newt","text":"어깨 좀 빌려 주게."},{"who":"narr","text":"영차가 공구 상자 손잡이를 가리켰다. 반대쪽을 잡았다."},{"who":"newt","text":"하나, 둘, 영차! …허리야. 허허!"},{"who":"newt","text":"자네들, 밥은 먹었나? 일도 다 먹고살자고 하는 짓인데!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 45
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "L5 승리 실제 전투 지급과 화면 표시 분리; 이미 소유/미열람/스킵이면 SCENARIO의 중립 필수 정보로 협력 동기 전달, 별도 발견 재생·보상 중복 없음. 늦은 표시 회상. 필수 대화의 방울/뭉치 현장 부재는 서사 동행 또는 지문 대체."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "협곡 갱도 입구. 어디선가 노랫소리가 들린다. / 허허, 종소리 듣고 왔나! 어깨 좀 빌려 주게. 영차! …허리야."
compactFallback: "허허! 누군가는 전기를 보내야지 않겠나. 안쪽 설비를 되찾아야 자네 마을까지 제대로 보낼 수 있네. 어깨 좀 빌려 주게. 하나, 둘, 영차! …허리야."
```

### br_newt_settle — 일하는 자리, 노는 자리

```yaml
sceneID: "br_newt_settle"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P05_2026-12-11_user_direction","anchor":"C1-P05 after L5 safe return","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"T"}
owner: "newt"
status: "proposed"
runtimeMapping: "L5 지급 이후 첫 안전 귀환 선택 정착 컷; 신규 표시 큐 HOLD"
event: "settle"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND seen(join_newt)"
requiredJoins: ["newt"]
requiredSeen: ["join_newt"]
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상; anvil 이용 가능 시 보조"
cast: ["narr","newt"]
purpose: "일하는 자리, 노는 자리"
conflictActionDecision: ["마을에 자리 마련","통행로 배려","동료와 식사하러 감"]
lines: [{"who":"narr","text":"마을에 온 영차가 공구를 늘어놓다가 빈 자리를 살핀다."},{"who":"newt","text":"공구 놓을 자리는 여기면 되겠군. 자네, 지나가는 길은 비워 두게."},{"who":"narr","text":"영차가 공구를 벽 쪽으로 가지런히 정리한다."},{"who":"newt","text":"허허! 됐다. 자, 이제 밥 먹을 자리는 어딘가?"},{"who":"newt","text":"새 동네에 왔으면 같이 밥부터 먹어야지!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 20
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_bond_01 — 드디어 알아주는 사람이!

```yaml
sceneID: "br_newt_bond_01"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "newt"
status: "proposed"
runtimeMapping: "BOND_LINES.newt[0] 기존 위치/need 유지; 확장·compact·원문 중 한 형태"
event: "bond_01"
condition: "joined(newt) AND 기존 syncBond 순서 p>=0; 열람 자체는 후속 공개 전제 아님"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "안전한 광장/휴식 자리 또는 초상·지문"
cast: ["narr","newt"]
purpose: "드디어 알아주는 사람이!"
conflictActionDecision: ["망치 개그에 지휘관이 웃음","아재 개그 수첩을 꺼냄","지휘관이 슬그머니 일어나자 영차가 붙잡는 농담"]
lines: [{"who":"narr","text":"저녁 식사 자리. 영차가 술잔을 내려놓고 진지해졌다."},{"who":"newt","text":"자네, 망치가 화나면 어떻게 되는지 아나?"},{"who":"newt","text":"망치겠지! 허허허허!"},{"who":"narr","text":"주변이 조용했다. 결국 웃음이 터졌다."},{"who":"newt","text":"거 봐! 웃기잖아! 여태 아무도 안 웃어 주더라고!"},{"who":"narr","text":"영차가 작은 수첩을 꺼냈다. 아재 개그가 빼곡했다."},{"who":"newt","text":"자네 잘 만났네. 아직 쉰 개쯤 남았거든!"},{"who":"narr","text":"슬그머니 자리에서 일어났다."},{"who":"newt","text":"어허! 이제 첫 장인데 어디 가나!"}]
cue: "그릴 순간: “자네 잘 만났네. 아직 쉰 개쯤 남았거든!” / 화면: 저녁 식탁에서 빼곡한 수첩을 펼쳐 든 영차. 뒤쪽 사람들은 슬쩍 고개를 돌린다 / 표정: 드디어 만났다는 벅찬 웃음 / 주의: 취한 모습 금지. 술잔은 작게. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 32
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "성인 영차의 퇴근 후 식사. 지휘관 음주·새 발화 없음. 수첩은 지문 소품, 아이템/수집/신규 시스템 없음. 늦은 해금도 독립 성립. 망치 개그는 일상 대사와 반복 가능한 대표 농담."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "허허, 새 반장님인가! 인사 노래 한 소절 받게나. 영차~"
compactFallback: "망치가 화나면 어떻게 되는지 아나? 망치겠지! 허허허! 거 봐, 웃기잖아! 자네 잘 만났네. 수첩에 아직 쉰 개쯤 남았거든!"
bondStage: 1
```

### br_newt_bond_02 — 반장 전용 술상

```yaml
sceneID: "br_newt_bond_02"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "newt"
status: "proposed"
runtimeMapping: "BOND_LINES.newt[1] 기존 위치/need 유지; 확장·compact·원문 중 한 형태"
event: "bond_02"
condition: "joined(newt) AND 기존 syncBond 순서 p>=10; 열람 자체는 후속 공개 전제 아님"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "안전한 광장/휴식 자리 또는 초상·지문"
cast: ["narr","newt"]
purpose: "반장 전용 술상"
conflictActionDecision: ["지휘관이 만든 술상의 다리가 흔들림","영차가 웃고 선물을 붙잡아 직접 수리를 가르침","함께 고친 술상을 자기 것으로 아낌"]
lines: [{"who":"narr","text":"영차에게 작은 나무 술상을 건넸다. 다리가 흔들렸다."},{"who":"newt","text":"오호! 자네가 직접 만든 건가?"},{"who":"narr","text":"영차가 빈 잔을 올려놓자 잔이 기우뚱했다."},{"who":"newt","text":"허허허! 술 한 방울 안 마셨는데, 벌써 세상이 기우는구먼!"},{"who":"narr","text":"술상을 도로 가져가려 하자 영차가 재빨리 붙잡았다."},{"who":"newt","text":"어딜 가져가나! 이미 내 건데!"},{"who":"narr","text":"영차가 다리 맞추는 법을 가르쳐 줬다. 같이 고쳤다."},{"who":"newt","text":"처음 만든 게 이 정도면 잘한 걸세."},{"who":"newt","text":"내 첫 의자는 앉자마자 부서졌어!"},{"who":"narr","text":"영차가 술상 아래에 ‘영차 전용’이라고 큼지막하게 적었다."},{"who":"newt","text":"앞으로 여기서만 마셔야겠군!"}]
cue: "그릴 순간: “어딜 가져가나! 이미 내 건데!” / 화면: 다리가 기운 작은 술상을 끌어안고 안 놓는 영차. 맞은편에 술상을 잡은 내 손 / 표정: 장난과 진심이 섞인 고집 / 주의: 다리 길이가 다른 것이 한눈에 보여야 한다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 37
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "빈 잔으로 확인하고 술을 마시기 전에 안전하게 수리를 끝낸다. 술상은 장면 소품, 신규 가구 설치·제작 기능·경제·재화 없음. 지휘관 음주/신규 발화 없음. 선행 인연 열람 없이도 성립; 늦은 해금 현재형."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "대장간 화덕 불 지피는 거 같이 하세! 장작은 내가, 박수는 자네가!"
compactFallback: "술 한 방울 안 마셨는데 벌써 세상이 기우는구먼! 허허허! 어딜 가져가나, 이미 내 건데! 다리 길이 맞추는 법은 내가 가르쳐 주겠네."
bondStage: 2
```

### br_newt_bond_03 — 아줌마를 놀리면 안 돼

```yaml
sceneID: "br_newt_bond_03"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "newt"
status: "proposed"
runtimeMapping: "BOND_LINES.newt[2] 기존 위치/need 유지; 확장·compact·원문 중 한 형태"
event: "bond_03"
condition: "joined(newt) AND 기존 syncBond 순서 p>=30; 열람 자체는 후속 공개 전제 아님"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "안전한 광장/휴식 자리 또는 초상·지문"
cast: ["narr","newt"]
purpose: "아줌마를 놀리면 안 돼"
conflictActionDecision: ["일상 속 예상 못 한 선물","농담으로 받아치다가 진심을 확인","평소 말투가 한 번 무너지고 선물을 소중히 보관"]
lines: [{"who":"narr","text":"마을 잔치가 끝났다. 그릇을 모으는 영차에게 꽃을 내밀었다."},{"who":"newt","text":"허허, 이런 건 예쁜 처자들한테나 주는 걸세."},{"who":"narr","text":"꽃을 다시 내밀었다."},{"who":"newt","text":"……정말 나 주는 건가?"},{"who":"narr","text":"영차가 꽃을 받아 들고 시선을 피했다."},{"who":"newt","text":"아줌마를 놀리면 안 돼."},{"who":"narr","text":"다음 날 영차의 작업대에 작은 꽃병이 놓여 있었다."}]
cue: "그릴 순간: “……정말 나 주는 건가?” / 화면: 잔치 끝난 밤, 빈 그릇을 안은 영차 앞에 꽃 한 송이를 내민 내 손 / 표정: 시선을 피한 붉은 얼굴, 말이 막힌 입 / 주의: 놀리는 분위기 금지. 다음 날 꽃병은 그리지 않고 글로 남긴다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 24
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "사용자 승인 직접 밈 첫 장면(인연5는 별도 최대 인연 보상). 확장과 compact는 택일, 둘 다 출력 금지. 지휘관 연령/성별/연애 확정 없음. 잔치·꽃·꽃병은 연출 소품, 보상/장식 설치 아님. 늦은 해금 시 오늘의 작은 모임을 마친 장면; 전 단계 미열람도 완결. 얼굴이 붉어지는 희귀 표정 후보."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "트럭 위에선 노래가 잘 퍼지지. 자네가 박자를 맞추니 다들 잠이 잘 오더구먼."
compactFallback: "허허, 이런 건 예쁜 처자들한테나 주는 걸세. ……정말 나 주는 건가? 아줌마를 놀리면 안 돼."
bondStage: 3
```

### br_newt_bond_04 — 오늘은 쉬어도 되겠군

```yaml
sceneID: "br_newt_bond_04"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "newt"
status: "proposed"
runtimeMapping: "BOND_LINES.newt[3] 기존 위치/need 유지; 확장·compact·원문 중 한 형태"
event: "bond_04"
condition: "joined(newt) AND 기존 syncBond 순서 p>=60 AND seen(c02p04_evidence); 열람 자체는 후속 공개 전제 아님"
requiredJoins: ["newt"]
requiredSeen: ["dawn1_5"]
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "안전한 광장/휴식 자리 또는 초상·지문"
cast: ["narr","newt"]
purpose: "오늘은 쉬어도 되겠군"
conflictActionDecision: ["점검이 끝났는데 다시 현장으로 가려 함","지휘관이 공구함 위에 앉아 막음","쉬는 게 무서웠다고 말하고 지휘관의 확인을 믿고 쉼"]
lines: [{"who":"narr","text":"작업을 마친 영차가 공구함을 또 챙겼다."},{"who":"narr","text":"점검을 마친 서류를 보여 줬다."},{"who":"newt","text":"허허, 끝난 건 아는데 말일세. 한 번만 더 보고 오겠네."},{"who":"narr","text":"공구함 위에 앉았다."},{"who":"newt","text":"거참, 고집도 세구먼. 잠깐이면 된다니까!"},{"who":"narr","text":"비키지 않았다. 영차가 공구함을 한참 바라봤다."},{"who":"newt","text":"점검 미루는 도장은 내가 찍었는데, 그날 난 비번이었지."},{"who":"newt","text":"그 뒤로 쉬는 게 무서웠어."},{"who":"newt","text":"내가 없는 동안 또 무슨 일이 생길까 봐."},{"who":"narr","text":"서류를 다시 내밀고 영차의 손을 잡았다."},{"who":"newt","text":"……그래. 오늘은 자네가 확인해 줬지."},{"who":"narr","text":"영차가 웃으려다 눈물을 흘렸다. 수건으로 눈가를 닦았다."},{"who":"newt","text":"허허…… 이거 참, 웃어야 하는데."},{"who":"narr","text":"영차는 한참 동안 내 손을 놓지 않았다."},{"who":"newt","text":"고맙네. 오늘은 마음 놓고 쉬어도 되겠군."}]
cue: "그릴 순간: “허허…… 이거 참, 웃어야 하는데.” / 화면: 공구함을 사이에 두고 내 손을 두 손으로 잡은 영차. 옆에 점검을 마친 서류 / 표정: 웃으려다 흐르는 눈물 / 주의: 웃긴 그림이 아니다. 공구함에 앉은 장면은 그리지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 49
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "need:dawn1_5 보존. tape5 이전 전체 인과/본사·쪽지·촌장 책임 연결 금지. 사고 직접 목격 없음. 점검은 실제 작업 완료 후 서사적 확인이며 신규 안전·근무 시스템이나 책임 면제 없음. dawn2_5/ending2 뒤 늦게 해금되면 처음 지휘관에게 현장을 맡겼던 때의 회상으로 동일 대사(현재 재발 아님); 이전 인연 미열람도 완결. 눈물·손잡기는 지문 우선. 실제 사후 점검/시설 상태 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "점검 연기 서류에 도장 찍은 게 날세. 그날 비번이었고. …그 뒤로 쉬는 날을 못 쓰겠더군."
compactFallback: "점검 연기 서류에 도장 찍은 게 날세. 그날은 비번이었고. 그 뒤로 쉬는 게 무서웠어. ……오늘은 자네가 확인해 줬지. (수건으로 눈가를 닦는다.) 고맙네. 오늘은 마음 놓고 쉬어도 되겠군."
bondStage: 4
```

### br_newt_bond_05 — 이런 아줌마가 뭐가 좋다고

```yaml
sceneID: "br_newt_bond_05"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "newt"
status: "approved"
runtimeMapping: "BOND_LINES.newt[4] 기존 위치/need 유지; 확장·compact·원문 중 한 형태"
event: "bond_05"
condition: "joined(newt) AND 기존 syncBond 순서 p>=100 AND 앞 단계의 기존 공개 조건 충족; 열람 자체는 후속 공개 전제 아님"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "안전한 광장"
cast: ["narr","newt"]
purpose: "젊은 사람들에게 가라고 떠밀어도 돌아오는 지휘관 앞에서 농담이 진심으로 무너진다. 인연3의 꽃을 회수한다"
conflictActionDecision: ["3편에서 받은 꽃을 말려 달고 나옴","젊은 사람들과 놀라며 떠밀지만 지휘관이 돌아옴","떠밀어도 가지 않자 진심으로 되물음"]
lines: [{"who":"narr","text":"쉬는 날. 영차가 평소보다 말끔한 차림으로 나왔다."},{"who":"narr","text":"옷깃에 마른 꽃 한 송이가 꽂혀 있었다. 내가 준 꽃이었다."},{"who":"newt","text":"어떤가! 이래 봬도 꾸미면 제법이라네! 허허허!"},{"who":"narr","text":"엄지를 치켜세우자 영차가 신이 나서 한 바퀴 돌았다."},{"who":"newt","text":"허허! 사람 보는 눈이 아주 좋구먼!"},{"who":"newt","text":"자, 젊은 사람은 젊은 사람들이랑 놀아야지!"},{"who":"narr","text":"영차가 광장 쪽으로 내 등을 떠밀었다. 몇 걸음 갔다가 돌아왔다."},{"who":"newt","text":"응? 오늘도 나랑 놀겠다고?"},{"who":"newt","text":"이런 아줌마가 뭐가 좋다고."},{"who":"narr","text":"또 떠밀었다. 이번엔 꿈쩍도 안 했다."},{"who":"newt","text":"……나라도 괜찮겠어?"},{"who":"narr","text":"영차의 얼굴이 붉어졌다."},{"who":"newt","text":"아유, 내가 미쳤지, 진짜."},{"who":"narr","text":"영차가 나를 끌어당겨 꼭 안아 줬다."},{"who":"newt","text":"나중에 후회한다고 딴소리하기 없기다?"}]
cue: "그릴 순간: “……나라도 괜찮겠어?” / 화면: 말끔한 차림의 영차가 떠밀던 두 손을 내 어깨에 얹은 채 멈췄다. 옷깃에 마른 꽃 한 송이. 뒤로 멀리 동료들이 모인 광장 / 표정: 농담이 무너진 붉은 얼굴 / 주의: 안전모와 작업복 없이 단정한 외출복. 나란히 앉은 그림으로 바꾸지 않는다. 꽃은 3편에서 건넨 것과 같은 종류. 포옹은 글로 남긴다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 43
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "사용자 승인 직접 밈 집중 장면. 인연3과 5에만 직접 밈을 쓰고 일상/전투에서는 반복하지 않는다. 확장/compact/원문 택일. 지휘관의 나이·성별·연애 확정이나 별도 선택/보상/방문 기능 없음. 떠미는 행동과 포옹은 비성적 친밀감의 연출 후보; 지문 우선, 신규 동작 구현 HOLD. 꽃은 지문이 스스로 설명하므로 인연3을 잊어도 성립한다."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "약속하지. 다음 점검은 안 미뤄. 자네 쉬는 날도 내가 챙겨 줌세!"
compactFallback: "자, 젊은 사람은 젊은 사람들이랑 놀아야지! 응? 오늘도 나랑 놀겠다고? 이런 아줌마가 뭐가 좋다고. ……나라도 괜찮겠어? 나중에 후회한다고 딴소리하기 없기다?"
bondStage: 5
```

## D. 모닥불 — 기존 질문과 두 답 보존

### br_newt_camp_01 — 노동요 한 소절

```yaml
sceneID: "br_newt_camp_01"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "newt"
status: "preserve"
runtimeMapping: "CAMP_LINES.newt[0] 기존 q/답/인덱스/3·5점 유지"
event: "camp_01"
condition: "joined(newt) AND 기존 campInfo due AND q=0"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 모닥불 UI"
cast: ["newt"]
purpose: "노동요 한 소절"
conflictActionDecision: ["기존 질문","기존 두 답 중 하나","기존 반응과 점수"]
lines: [{"who":"newt","text":"자네, 노동요 한 소절 아나? 모르면 내가 메기지!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "질문/답/순서/big 원문 유지. 반복 소비 없음. 기존 q가 지나갔으면 강제 재생 없음. 모닥불3은 dawn1_5 이전 잠금."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "자네, 노동요 한 소절 아나? 모르면 내가 메기지!"
answers: [["같이 부르자","그렇지! 영차~ 하면 영차! …허허, 목청 좋구먼!"],["듣기만 할게","허허, 듣는 사람도 있어야 노래가 살지. 크게 박수나 쳐 주게!"]]
big: 0
campIndex: 0
```

### br_newt_camp_02 — 반장의 퀴즈

```yaml
sceneID: "br_newt_camp_02"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "newt"
status: "preserve"
runtimeMapping: "CAMP_LINES.newt[1] 기존 q/답/인덱스/3·5점 유지"
event: "camp_02"
condition: "joined(newt) AND 기존 campInfo due AND q=1"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 모닥불 UI"
cast: ["newt"]
purpose: "반장의 퀴즈"
conflictActionDecision: ["기존 질문","기존 두 답 중 하나","기존 반응과 점수"]
lines: [{"who":"newt","text":"허허, 퀴즈일세. 발전소에서 제일 힘센 사람은?"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "질문/답/순서/big 원문 유지. 반복 소비 없음. 기존 q가 지나갔으면 강제 재생 없음. 모닥불3은 dawn1_5 이전 잠금."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "허허, 퀴즈일세. 발전소에서 제일 힘센 사람은?"
answers: [["영차 반장님","허허허! 정답일세! 상으로 아재 개그 하나 더 해 주지."],["전기?","…자네, 나보다 개그가 세구먼. 허허, 졌네!"]]
big: 1
campIndex: 1
```

### br_newt_camp_03 — 같이 들어 줘

```yaml
sceneID: "br_newt_camp_03"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "newt"
status: "preserve"
runtimeMapping: "CAMP_LINES.newt[2] 기존 q/답/인덱스/3·5점 유지"
event: "camp_03"
condition: "joined(newt) AND 기존 campInfo due AND q=2 AND seen(dawn1_5)"
requiredJoins: ["newt"]
requiredSeen: ["dawn1_5"]
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 모닥불 UI"
cast: ["newt"]
purpose: "같이 들어 줘"
conflictActionDecision: ["기존 질문","기존 두 답 중 하나","기존 반응과 점수"]
lines: [{"who":"newt","text":"지휘관, 혼자 짊어진 거 있지?"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "질문/답/순서/big 원문 유지. 반복 소비 없음. 기존 q가 지나갔으면 강제 재생 없음. 모닥불3은 dawn1_5 이전 잠금."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "지휘관, 혼자 짊어진 거 있지?"
answers: [["있어. 같이 들어 줘","그렇지! 그 말 기다렸다. 영차!"],["없어","허허, 거짓말은 발전소 앞에서 안 통해."]]
big: 0
campIndex: 2
```

## E. 일상·희귀 대사

### br_newt_daily_01 — 노동요

```yaml
sceneID: "br_newt_daily_01"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P05"}
owner: "newt"
status: "preserve"
runtimeMapping: "PLAZA_LINES.newt[0] 원문"
event: "daily_01"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "노동요"
conflictActionDecision: ["상황: 노동요","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"광장에서 노동요 연습 중일세! 따라 부르면 짐이 가벼워지지. 영차~"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_02 — 망치 개그

```yaml
sceneID: "br_newt_daily_02"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P05"}
owner: "newt"
status: "proposed"
runtimeMapping: "PLAZA_LINES.newt[1] 교정 후보; 기존 배열 위치"
event: "daily_02"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "망치 개그"
conflictActionDecision: ["상황: 망치 개그","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"망치가 화나면 어떻게 되는지 아나? 망치겠지! 허허허허! …이상하군. 발전소에선 잘 먹혔는데."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "허허, 오늘의 아재 개그: 발전소가 왜 쉬냐고? 전기가 나가서! …웃어 주게."
```

### br_newt_daily_03 — 촌장님 꽃

```yaml
sceneID: "br_newt_daily_03"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "preserve"
runtimeMapping: "PLAZA_LINES.newt[2] 원문"
event: "daily_03"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "촌장님 꽃"
conflictActionDecision: ["상황: 촌장님 꽃","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"촌장님께 꽃을 드렸는데 낮잠 베개로 쓰시더라. 허허, 그것도 좋다."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_04 — 화덕 불은 약하게

```yaml
sceneID: "br_newt_daily_04"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "preserve"
runtimeMapping: "PLAZA_LINES.newt[3] 기존 need 보존"
event: "daily_04"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND seen(dawn1_5)"
requiredJoins: ["newt"]
requiredSeen: ["dawn1_5"]
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "화덕 불은 약하게"
conflictActionDecision: ["상황: 화덕 불은 약하게","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"화덕 불은 약하게 두게. 쉬엄쉬엄 타야 오래 타지."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "2026-12-25 사용자 승인: 게임에 소개된 적 없는 불씨를 빼고 화덕 불 이야기로 바꿈. 화르륵이 살아 있는 것처럼 읽히지 않게 한다."
crossReview: ["총괄","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_05 — 제자리

```yaml
sceneID: "br_newt_daily_05"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P05"}
owner: "newt"
status: "preserve"
runtimeMapping: "townworld HERO_ROLES.newt 기존 lines[0]"
event: "daily_05"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "anvil 또는 열린 bench1/logs"
cast: ["newt"]
purpose: "제자리"
conflictActionDecision: ["상황: 제자리","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"공구는 쓰고 나면 제자리에!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_06 — 손볼 곳

```yaml
sceneID: "br_newt_daily_06"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P05"}
owner: "newt"
status: "proposed"
runtimeMapping: "townworld HERO_ROLES.newt 기존 lines[1] 교정 후보"
event: "daily_06"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "anvil 또는 열린 bench1/logs"
cast: ["newt"]
purpose: "손볼 곳"
conflictActionDecision: ["상황: 손볼 곳","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"오늘은 이쪽부터 손볼 걸세!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "오늘은 이쪽부터 손볼게요."
```

### br_newt_daily_07 — 공구 얼굴

```yaml
sceneID: "br_newt_daily_07"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_07"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "공구 얼굴"
conflictActionDecision: ["상황: 공구 얼굴","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"공구 빌려 가는 건 좋은데 돌려주게. 내가 사람 얼굴은 잊어도 공구 얼굴은 안 잊네!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 8
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_08 — 긴 자랑

```yaml
sceneID: "br_newt_daily_08"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_08"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "긴 자랑"
conflictActionDecision: ["상황: 긴 자랑","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"이 스패너 말인가? 허허, 자네가 보는 눈이 있구먼! 이 녀석으로 말할 것 같으면 말일세……"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 8
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_09 — 안전핀

```yaml
sceneID: "br_newt_daily_09"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P05"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_09"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "열린 실제 작업 자리 또는 지문"
cast: ["newt"]
purpose: "안전핀"
conflictActionDecision: ["상황: 안전핀","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"멈춰. 안전핀부터 확인하게. 일이 늦는 건 괜찮아. 사람이 다치는 건 안 괜찮네."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "안전핀 확인 대상이 있는 가상 소품 작업 직전만. 실제 장비·고장·피해 단정 없음; 맥락 없으면 미표시."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_10 — 손을 씻고

```yaml
sceneID: "br_newt_daily_10"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_10"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND 작업 종료 연출 가능"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "손을 씻고"
conflictActionDecision: ["상황: 손을 씻고","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"자! 공구 내려놓고 손 씻게! 이제부터 일 얘기 하는 사람이 설거지일세!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_11 — 술보다 안주

```yaml
sceneID: "br_newt_daily_11"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"newt","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "newt"
status: "approved"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_11"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND 휴식 식사 자리"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "술보다 안주"
conflictActionDecision: ["상황: 술보다 안주","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"narr","text":"영차가 안주 접시를 내 앞으로 밀었다."},{"who":"newt","text":"허허, 오늘 안주가 기가 막히구먼!"},{"who":"newt","text":"술 안 마시는 양반도 이건 꼭 먹어 보게."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "음주는 영차 개인 선택. 지휘관과 동료에게 강요 없음; 재료/보상/실제 식사 수치 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_12 — 반장과 반찬

```yaml
sceneID: "br_newt_daily_12"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_12"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 또는 열린 bench1"
cast: ["newt"]
purpose: "반장과 반찬"
conflictActionDecision: ["상황: 반장과 반찬","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"일할 때는 반장, 밥 먹을 때는 반찬! 허허허! …왜 안 웃나?"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_13 — 노래가 길다

```yaml
sceneID: "br_newt_daily_13"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_13"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "노래가 길다"
conflictActionDecision: ["상황: 노래가 길다","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"노동요는 일 끝났다고 끊는 게 아니야. 끝 소절은 마저 불러야지! 허허!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_14 — 밥부터

```yaml
sceneID: "br_newt_daily_14"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P05"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_14"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "밥부터"
conflictActionDecision: ["상황: 밥부터","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"밥은 먹었나? 빈속으로 일하면 손에 힘도 안 들어간다네. 배부터 채우고 오게!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_15 — 반장도 실수

```yaml
sceneID: "br_newt_daily_15"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_15"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "반장도 실수"
conflictActionDecision: ["상황: 반장도 실수","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"어이쿠, 또 연필을 귀에 꽂아 놓고 찾았구먼. 허허! 자네도 못 본 걸로 해 주게."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_16 — 좋은 손

```yaml
sceneID: "br_newt_daily_16"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_16"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND 해당 생활 연출에서 지휘관이 수리 도움"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "좋은 손"
conflictActionDecision: ["상황: 좋은 손","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"오, 그거 잘 고쳤네! 누가 했나 했더니 자네였어? 허허, 솜씨 늘었구먼!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 수리 도움 장면 없으면 사용 금지. 제품 성장 수치나 실제 작업 능력 확정 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_17 — 못 이기는 척

```yaml
sceneID: "br_newt_daily_17"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R3","anchor":"after_settle_and_existing_guard","publicBondCandidate":3,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_17"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND 공개 bond.s>=3 AND 안전한 소품 수리 요청"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "못 이기는 척"
conflictActionDecision: ["상황: 못 이기는 척","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"오늘은 일 끝났네! ……거참, 작은 것 하나만 봐 주겠네. 자네한테는 내가 너무 물러."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "긴급/위험 작업/이미 음주한 상태 제외. 업무 지연/경제 보상 없음. 고인연 별도 가드 미지원이면 보류."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_18 — 기다렸네

```yaml
sceneID: "br_newt_daily_18"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R4","anchor":"after_settle_and_existing_guard","publicBondCandidate":4,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_18"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND 공개 bond.s>=4 AND 실제 챙김 행동 뒤"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "기다렸네"
conflictActionDecision: ["상황: 기다렸네","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"어이, 오늘은 왜 이렇게 늦었나? 기다린 건 아니고! ……허허, 기다렸네."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "특정 선물 열람 전제 없음. 지휘관 발화 추가 없음. 고인연 가드 HOLD."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_19 — 한 잔의 여유

```yaml
sceneID: "br_newt_daily_19"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_19"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND 작업 없는 휴식 자리"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "한 잔의 여유"
conflictActionDecision: ["상황: 한 잔의 여유","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"어이, 반장 양반! 여기 앉게. 내 잔은 내가 채울 테니 자네는 차나 따라 주게."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "소품·동작 미지원 시 기존 초상+지문. 현장 부재/경보/조건 불충족 시 생략; 엔딩 이후에도 성립하는 현재형. 신규 수치·재화·저장 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_daily_20 — 그냥 자네

```yaml
sceneID: "br_newt_daily_20"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R3","anchor":"after_settle_and_existing_guard","publicBondCandidate":3,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 후보; BR4/5/7 구현 HOLD"
event: "daily_20"
condition: "joined(newt) AND 현장 가능 AND NOT alarm AND 안전 장소 AND 공개 bond.s>=3 AND 실제 휴식 자리"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "그냥 자네"
conflictActionDecision: ["상황: 그냥 자네","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"오늘은 반장 노릇 그만하게. 여기선 자네가 뭘 잘하든 못하든 상관없으니."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "의무·작전 회피 권유 아님. 비경보 휴식 한정; 고인연 가드 미지원 시 보류."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

## F. 영차 소유 공동 장면

### br_newt_pair_fox_01 — 힘과 기술

```yaml
sceneID: "br_newt_pair_fox_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After initial introductions; not a new forced prerequisite unless actual dependency verified.","2026-12-21 사용자 승인: 본편 승격(SCENARIO C1-P05 EP3). 원문 비교용으로 보존하며 별도 선택 장면으로 재생하지 않는다."]}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 교류; newt owner, fox 교차 검수"
event: "pair_fox_01"
condition: "joined(newt) AND joined(fox) AND 둘 다 현장 가능 AND NOT alarm AND 안전 장소 AND 공동 작업 자리 가능"
requiredJoins: ["newt","fox"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "안전한 실제 작업 자리 또는 광장"
cast: ["narr","newt","fox"]
purpose: "힘과 기술"
conflictActionDecision: ["모루는 힘으로 접근","영차는 공구로 해결","모루가 힘을 다른 곳에 쓰며 서로 전문성을 인정"]
lines: [{"who":"narr","text":"모루가 단단히 조여진 부품을 풀려 한다. 영차가 더 긴 손잡이의 공구를 내민다."},{"who":"newt","text":"모루 양반, 힘 좀 아껴 두게. 지렛대라는 훌륭한 발명품이 있잖나."},{"who":"fox","text":"……힘으로도 할 수 있는데요."},{"who":"newt","text":"그 힘은 나중에 이거 나를 때 쓰게!"},{"who":"narr","text":"부품이 풀리자 모루가 무거운 공구 상자를 가볍게 들어 올린다."},{"who":"fox","text":"그건 얼마든지요."},{"who":"newt","text":"허허, 역시 적재적소일세!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 25
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "새 작업 기능·재료 없음. 무리한 힘겨루기/부상 없음. 한쪽 부재·경보·장소 미지원 시 생략."
crossReview: ["fox 작가","총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_pair_fox_02 — 반장의 심판

```yaml
sceneID: "br_newt_pair_fox_02"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"newt","requiresActualCombatOwnership":true,"notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 생활 교류; newt owner"
event: "pair_fox_02"
condition: "joined(newt) AND joined(fox) AND 둘 다 현장 가능 AND NOT alarm AND 안전 장소 AND 안전한 휴식 장소"
requiredJoins: ["newt","fox"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["narr","fox","newt"]
purpose: "반장의 심판"
conflictActionDecision: ["모루의 놀이 제안","영차의 안전 우선","승부보다 함께 노는 재미"]
lines: [{"who":"narr","text":"휴식 시간, 모루가 영차에게 팔씨름을 청한다."},{"who":"fox","text":"반장님, 한 판 하실래요?"},{"who":"newt","text":"좋지! 대신 탁자는 튼튼한 걸 쓰게. 망가지면 내 일이 늘어나잖나."},{"who":"narr","text":"모루가 웃으며 튼튼한 자리로 옮긴다. 영차는 시합을 시작하자마자 손이 밀린다."},{"who":"newt","text":"허허허! 인정! 나머지 힘은 내일 일할 때 빌려 주게."},{"who":"fox","text":"좋아요. 다시 하시고 싶으면 말씀하시고요."},{"who":"newt","text":"아니, 오늘은 심판이나 하겠네!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 27
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "안전한 가벼운 놀이 연출; 실제 힘 능력치·부상·대련 시스템/보상 없음. 공동 배치 미지원 시 보류."
crossReview: ["fox 작가","총괄","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

## G. 진행 반응

### br_newt_progress_first_raid — 방어전 편성

```yaml
sceneID: "br_newt_progress_first_raid"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"raid_form_after_ownership","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_first_raid"
condition: "joined(newt) AND seen(raid_form) AND 실제 수비대 결성 이후; 출격 준비 맥락"
requiredJoins: ["newt"]
requiredSeen: ["raid_form"]
cycleLStars: "실제 수비대 결성 이후; 출격 준비 맥락"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "방어전 편성"
conflictActionDecision: ["상황: 방어전 편성","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"수비대 양반들, 자기 장비부터 확인하게! 남의 것까지 봐 줄 수 있으면 더 좋고!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_lava_43 — 협곡 길

```yaml
sceneID: "br_newt_progress_lava_43"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C1-P05 L6~19 after join","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"I"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_lava_43"
condition: "joined(newt) AND seen(join_newt) AND 영차 합류 후 협곡 출격 준비; C1-P05 내부 L6~19(레거시 ID 유지)"
requiredJoins: ["newt"]
requiredSeen: ["join_newt"]
cycleLStars: "영차 합류 후 협곡 출격 준비; C1-P05 내부 L6~19(레거시 ID 유지)"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "협곡 길"
conflictActionDecision: ["상황: 협곡 길","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"허허, 협곡 길은 내가 좀 아네. 발밑 조심하게. 돌아갈 길도 남겨 놓고!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_lava_50 — 발전소 정지

```yaml
sceneID: "br_newt_progress_lava_50"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"dawn1_5","phaseFloorCandidate":"C1-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_lava_50"
condition: "joined(newt) AND seen(dawn1_5) AND C1-P05 내부 L20 뒤(레거시 ID 유지); 엔딩 이후 신규 열람은 회상"
requiredJoins: ["newt"]
requiredSeen: ["dawn1_5"]
cycleLStars: "C1-P05 내부 L20 뒤(레거시 ID 유지); 엔딩 이후 신규 열람은 회상"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "발전소 정지"
conflictActionDecision: ["상황: 발전소 정지","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"기계 소리가 안 들리는구먼. 오늘은 공구 내려놓고 잠깐 앉아 있세."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_forge — 화덕 앞

```yaml
sceneID: "br_newt_progress_forge"
placement: {"state":"hold","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"dawn1_5_forge_open","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","불씨는 화르륵의 생환이 아님. 실제 화덕 개방 및 상대 설정 총괄 검수 전 표시 HOLD."],"flowCandidate":"T"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_forge"
condition: "joined(newt) AND seen(dawn1_5) AND 실제 열린 화덕과 불씨 표시 가능; 총괄 검수"
requiredJoins: ["newt"]
requiredSeen: ["dawn1_5"]
cycleLStars: "실제 열린 화덕과 불씨 표시 가능; 총괄 검수"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "화덕 앞"
conflictActionDecision: ["상황: 화덕 앞","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"불씨 양반, 불은 세다고 다 좋은 게 아닐세. 오래 쓸 수 있게 천천히 가세."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄(메인/불씨)","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_park — 공원 길

```yaml
sceneID: "br_newt_progress_park"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"join_puppy_market_open","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_park"
condition: "joined(newt) AND seen(join_puppy) AND 짤랑 소유 및 실제 시장 자리 열림; 거래 기능 신설 없음"
requiredJoins: ["newt","puppy"]
requiredSeen: ["join_puppy"]
cycleLStars: "짤랑 소유 및 실제 시장 자리 열림; 거래 기능 신설 없음"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "공원 길"
conflictActionDecision: ["상황: 공원 길","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"허허, 장터가 있으면 공구 구경부터 해야지. 같이 한 바퀴 돌겠나?"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_ending1 — 첫 귀환

```yaml
sceneID: "br_newt_progress_ending1"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending1","phaseFloorCandidate":"C1-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_ending1"
condition: "joined(newt) AND seen(ending1) AND 1회차 엔딩 직후 반응; 이후 회상"
requiredJoins: ["newt"]
requiredSeen: ["ending1"]
cycleLStars: "1회차 엔딩 직후 반응; 이후 회상"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "첫 귀환"
conflictActionDecision: ["상황: 첫 귀환","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"수고했네! 길을 되찾았으니 이제 손볼 데도 하나씩 손보세. 오늘은 푹 자고!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_cycle2 — 다시 가는 협곡

```yaml
sceneID: "br_newt_progress_cycle2"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C2-P04_entry","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"I"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_cycle2"
condition: "joined(newt) AND seen(ending1) AND C2-P04 실제 협곡 출격 전(판수 미확정); 엔딩 후 현재형 금지"
requiredJoins: ["newt"]
requiredSeen: ["ending1"]
cycleLStars: "C2-P04 실제 협곡 출격 전(판수 미확정); 엔딩 후 현재형 금지"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "다시 가는 협곡"
conflictActionDecision: ["상황: 다시 가는 협곡","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"같은 길이라고 방심하면 안 되네. 전에 넘어갔던 자리도 이번엔 다시 살펴보게."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_tape5 — 발전소 기록

```yaml
sceneID: "br_newt_progress_tape5"
placement: {"state":"draft","kind":"progress","role":"MAIN_INSERT_CANDIDATE","review":"selected_body_or_excerpt_review","anchor":"C2-P05 사고 인과 공개 AND dawn2_5","flowCandidate":"R"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_tape5"
condition: "joined(newt) AND C2-P04 발전소 기록 확보 및 C2-P05 도시에서 사고 인과 실제 공개 AND seen(dawn2_5); 책임 선언 원문 별도"
requiredJoins: ["newt"]
requiredSeen: ["dawn2_5"]
cycleLStars: "C2-P04 발전소 기록 확보 및 C2-P05 도시에서 사고 인과 실제 공개 및 dawn2_5 이후 총괄 검수; 책임 선언 원문 별도"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "발전소 기록"
conflictActionDecision: ["상황: 발전소 기록","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"일지에 남았군. 점검을 미루지 않는 것, 그건 앞으로도 내 몫일세."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄(메인/불씨)","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_ending2 — 폐장 뒤

```yaml
sceneID: "br_newt_progress_ending2"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_ending2"
condition: "joined(newt) AND seen(ending2) AND 2회차 폐장 이후 현재형; 실제 사건 추가 없음"
requiredJoins: ["newt"]
requiredSeen: ["ending2"]
cycleLStars: "2회차 폐장 이후 현재형; 실제 사건 추가 없음"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "폐장 뒤"
conflictActionDecision: ["상황: 폐장 뒤","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"이제 마을에 손볼 데가 많겠구먼. 허허! 내일 할 일을 내일로 남겨 둬도 되는 날이라 좋네."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 8
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_progress_patrol — 순찰 전

```yaml
sceneID: "br_newt_progress_patrol"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"patrol_after_ending2","phaseFloorCandidate":"POST","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 기존 SCENES/진실 공개 순서 유지"
event: "progress_patrol"
condition: "joined(newt) AND seen(ending2) AND 3회차 이상 실제 순찰 출격 전"
requiredJoins: ["newt"]
requiredSeen: ["ending2"]
cycleLStars: "3회차 이상 실제 순찰 출격 전"
location: "광장 안전 지상 또는 기존 초상·지문"
cast: ["newt"]
purpose: "순찰 전"
conflictActionDecision: ["상황: 순찰 전","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"오늘도 장비 확인하고 출발하세. 익숙한 길일수록 발밑을 잘 보게!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "해당 조건 이후만; 진행 이미 끝났으면 당시 상황 회상 또는 생략. 기존 메인 대사·엔딩·정산 변경 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

## H. 실제 참여·결과 대사

### br_newt_combat_call — 호출

```yaml
sceneID: "br_newt_combat_call"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "preserve"
runtimeMapping: "MATE_LINES.newt.call"
event: "combat_call"
condition: "joined(newt) AND 실제 기존 호출 신호 이벤트"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "호출"
conflictActionDecision: ["상황: 호출","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"부르면 가야지! 영차!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_star5 — 첫 5성

```yaml
sceneID: "br_newt_combat_star5"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing star5 line separate from candidate optional star reserve; do not double-notify."]}
owner: "newt"
status: "preserve"
runtimeMapping: "MATE_LINES.newt.star5"
event: "combat_star5"
condition: "joined(newt) AND 실제 기존 최초 5성 이벤트"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "첫 5성"
conflictActionDecision: ["상황: 첫 5성","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"허허, 박자가 딱 맞는구먼! 이 노래는 끝까지 같이 부르세!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_sortie — 출격

```yaml
sceneID: "br_newt_combat_sortie"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 출격 전 카드/컷인 후보"
event: "combat_sortie"
condition: "joined(newt) AND 실제 영차 대장 참여 출격 직전"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "출격"
conflictActionDecision: ["상황: 출격","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"자, 하나 둘! 장비 챙기고 나가세. 영차!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_skill — 영차!

```yaml
sceneID: "br_newt_combat_skill"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "proposed"
runtimeMapping: "heroCast id=newt 후보"
event: "combat_skill"
condition: "joined(newt) AND 실제 영차 대장 skill 발동; 공격형 특수병 존재"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "영차!"
conflictActionDecision: ["상황: 영차!","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"특수병 양반들, 버티게! 하나, 둘, 영차!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_skill_no_special — 빈 편성

```yaml
sceneID: "br_newt_combat_skill_no_special"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "proposed"
runtimeMapping: "heroCast id=newt 대체 후보"
event: "combat_skill_no_special"
condition: "joined(newt) AND 실제 영차 대장 skill 발동; 공격형 특수병 없음"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "빈 편성"
conflictActionDecision: ["상황: 빈 편성","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"자, 이번 고비만 넘기세! 영차!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_song — 노동요

```yaml
sceneID: "br_newt_combat_song"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "proposed"
runtimeMapping: "song 이벤트 후보"
event: "combat_song"
condition: "joined(newt) AND 실제 songKeep 성공 event song"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "노동요"
conflictActionDecision: ["상황: 노동요","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"그렇지! 한 번 더 버텨 보게!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_win — 승리

```yaml
sceneID: "br_newt_combat_win"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "preserve"
runtimeMapping: "WIN_LINES.newt"
event: "combat_win"
condition: "joined(newt) AND 실제 기존 승리 결과 AND 공개 s>=4 AND 기존 선택 조건"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "승리"
conflictActionDecision: ["상황: 승리","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"허허, 오늘 일은 끝! 다들 쉬는 날일세!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_loss — 패배

```yaml
sceneID: "br_newt_combat_loss"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "proposed"
runtimeMapping: "신규 패배 귀환 후보"
event: "combat_loss"
condition: "joined(newt) AND 실제 패배 AND 영차 참여 AND 마을 안전 귀환 맥락"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "안전 귀환 결과/마을"
cast: ["newt"]
purpose: "패배"
conflictActionDecision: ["상황: 패배","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"허허, 오늘 안 된 건 내일 다시 해 보면 되지. 여기선 밥부터 먹고 가게."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_newt_combat_shout — 인연5 외침

```yaml
sceneID: "br_newt_combat_shout"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "newt"
status: "preserve"
runtimeMapping: "SHOUT_LINES.newt"
event: "combat_shout"
condition: "joined(newt) AND 공개 s>=5 AND 기존 대장 외침 표시 조건"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 호출·카드·컷인·결과 UI"
cast: ["newt"]
purpose: "인연5 외침"
conflictActionDecision: ["상황: 인연5 외침","대사와 행동으로 반응","해당 장면 안에서 마무리"]
lines: [{"who":"newt","text":"자, 다 같이— 쉬는 날까지 영차!"}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "실제 발동/참여/결과 조건 준수. 캔버스 신규 글 없음. 신규 이벤트는 기존 표시 계약 협의 전 HOLD. 무손실/특수병 생성/시설 수리·피해 복구를 단정하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
```

## I. 엔딩 불꽃

### br_newt_fire — 오늘은 쉬는 날일세

```yaml
sceneID: "br_newt_fire"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing ending selection preserved."]}
owner: "newt"
status: "preserve"
runtimeMapping: "FIRE_LINES.newt 기존 원문/선정 로직 보존"
event: "fire"
condition: "joined(newt) AND 기존 FIRE_LINES 선정/엔딩 표시 조건"
requiredJoins: ["newt"]
requiredSeen: []
cycleLStars: "전체 회차; 실제 소유·기존 공개 조건 유지"
location: "기존 엔딩 불꽃 장면"
cast: ["narr","newt"]
purpose: "오늘은 쉬는 날일세"
conflictActionDecision: ["기존 불꽃","노동요를 멈춤","곁에서 함께 쉼"]
lines: [{"who":"narr","text":"밤. 진짜 불꽃놀이. 영차가 노래를 멈추고 지휘관 옆에 앉는다."},{"who":"newt","text":"허허, 오늘은 쉬는 날일세."}]
cue: "기존 초상·지문 우선; 표정/동작/소품은 구현 HOLD"
estimatedReadingSeconds: 8
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급·인연·정산 중복 없음"
variants: "기존 FIRE_LINES 한 줄 그대로. 개인 인연 열람/신규 소품을 엔딩 전제 조건으로 추가하지 않는다. 메인 두 엔딩 불변."
crossReview: ["총괄"]
canonRefs: ["CANON.md","TIMELINE.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "밤. 진짜 불꽃놀이. 영차가 노래를 멈추고 지휘관 옆에 앉는다. 「허허, 오늘은 쉬는 날일세.」"
```

## J. 교차 검수 및 구현 인계

- 쪽지 소유 `br_cat_pair_newt_01` 시간표와 공구: 실제 공구 이동 시간 누락을 영차가 지적하고 쪽지가 준비해 놓음. 말투·현장 전문성·상호 존중 자연스러움 PASS(영차 작가 관점); 둘 다 실제 현장 가능/안전 station/비경보 조건 보존.
- 쪽지 소유 `br_cat_pair_newt_02` 14시 영차: 기존 PAIR_LINES 순서/덱 양쪽 공개 s>=3/첫 매치 유지; 농담의 부조리 PASS(영차 작가 관점), 실제 강제 참석·일정 기능 아님. 두 원고 수정/중복 작성 없음. tape5 이전 공동 책임 인과 없음.
- 모루 소유 승인본의 35세 누님·힘/승부/느긋한 해요체 확인. 영차 소유 두 교류는 모루 작가 교차 검수 요청, 승인 미확보. 타 동료 신규 교류 불필요. 화르륵/불씨·촌장·메인은 총괄 검수, 신규 메인 대사 쓰지 않음.
- BR4 공통 정본: CANON/TIMELINE/context/newt 및 CHARACTERS 기존 52/43세 표기를 39세(사고 당시 36세)로 정합 요청; 이 파일 외 변경 금지. 사용자 승인 일곱 원고 보존. 3년 전 사고/1년 전 공원 폐쇄/반년 전 대침식 구분 유지. 기존 dawn2_5 및 FIRE_LINES/두 엔딩 원문 보존.
- 아트 후보: 기존 39세에 맞는 건강한 성인 인상, 안전모/주황 곱슬/수건/스패너 실루엣 보존. 기본 호탕한 큰 웃음, 작업 시 단호한 눈, 인연1 개그 수첩, 인연2 술상 수리 성공의 웃음, 인연3 꽃을 받고 시선을 피하는 희귀 표정, 인연4 팔 수건으로 눈물을 닦는 표정, 인연5 안전모 없는 휴일 차림과 홍조·포옹 지문 후보. 노출/젊은 외모 강제/나이 희화화 없음. 공구 상자·수첩·작은 술상·꽃병·잔/차·점검표는 우선 기존 소품 또는 지문으로 대체; 주점/신규 건물 없음. anvil/logs/bench1 외 새 시설 신설 금지. 제품 에셋 제작은 별도 BR8 승인 범위.
- 기존 원문 보존: 모닥불 3(답/순서/big), 호출, 5성, WIN/SHOUT, FIRE_LINES, 노동요/촌장 꽃/불씨 광장 대사, 합류의 첫인상, 인연4 고백. 교정 후보: join_newt 확장, BOND_LINES 1~5, PLAZA_LINES[1] 망치 개그, townworld newt 작업 말투 해요체→구수한 반말. 신규 후보: 발견·정착·고인연 생활·진행·공동 생활·스킬/귀환. 폐기 후보: 아줌마 반복 호칭, 연애/비밀 관계, 외모 자조, 취중 작업, 사고 추가 비극, 실제 결과를 단정하는 대사. 기존 좋은 대사는 대체 형태가 정해지기 전 삭제하지 않음.
- BR5/7/10: sceneID와 기존 배열 매핑, 새 guard/표시·queue/replay·skip/늦은 해금, 이전 저장 s/q/seen, 중복 지급 0, 경보 우선, 390×844 확인. 기존 런타임에 없는 생활 행동·개별 희귀 대사 선택·정착 큐·소품·표정은 구현 HOLD. 테스트 시 원문/compact/확장 동시 출력 금지. 새 조건은 기존 저장/인연/경제/결정론 계약을 보존할 때만 도입.
- 원고 자체 검수: 53개 블록; 고유 ID 및 인연 5/캠프 3/공동 소유 2 확인. 각 사건에 구체 소품/행동/반응을 두고 추상적 교훈·연령 반복 제거. 직접 밈은 인연3·5 두 장면에 집중(각각 대체 형태 택일), 인연4 눈물/손잡기 및 인연5 포옹은 초상+지문 우선, 고인연 생활 후보 기존 조건 보존. 직접 밈은 원고의 해당 두 장면에서만 재생. 사고 도장 개인 고백은 인연4 잠금, 기록 반응은 tape5+dawn2_5 잠금. 외부 계정 멘션 없음. 실제 제품/브라우저/통계 시험 미실행; 문서 변경만. 독립 총괄/상대 작가 검수는 미완료, 제품 구현 HOLD.

## BG3 도트 제작용 장비 외형 참조

[영차 장비 SD 원화](../../../art-concepts/bg3-sd-roster-v2/weapons/07-yeongcha.png) · [공통 장비 참조표](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md). 승인 투명 원화의 몽키스패너. CD-HR2 기본 공격에도 같은 공구를 사용한다. 서사 원문·기존 공개 조건·[CD-HR2](../../combat-design/CD-HR2-HERO-REWORK.md) 전투 규칙을 변경하지 않는다.

## BG3 도트 제작용 캐릭터 SD 원화

[영차 SD 제작 입력·승인 범위](../../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#newt) · [승인 투명 원화](../../../art-concepts/br-character/newt/newt-fullbody-v08-transparent.png) · [기본형](../../../art-concepts/bg3-sd-roster-v2/heroes/newt/basic-v05.png) · [전용 장비](../../../art-concepts/bg3-sd-roster-v2/weapons/07-yeongcha.png) · [전투형](../../../art-concepts/bg3-sd-roster-v2/heroes/newt/combat-v05-canon.png). SD 원화 참조이며 설정·제품 연결은 그대로 유지한다.

## BG3 전투 도트 제작 참조

[영차의 기본 정면·공격 정면·후면 8프레임](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md#영웅-newt). **이 세트가 최신 SD 정본이자 도트화 단일 입력**이다. 기존 SD 항목은 과거 이력 또는 다른 용도 참고이며 이 도트화에 대입하지 않는다. 세 번째 컷 들기 → 네·다섯 번째 컷 전방 휘두르기 → 회수. 빠루·발사체 없음. 전투 판정·서사·해금·제품 적용 상태는 변경하지 않는다.

## 본편 캐릭터성·코미디 운용 (2026-12-20 사용자 방향)

공통 규칙은 [WRITING-GUIDE](../WRITING-GUIDE.md#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향). 핵심 한두 가지만 남기고, 나머지 아이디어·장면 후보는 [보관 플롯](../COMEDY-PLOT-BACKLOG.md)에 둔다. 아래 대사는 방향 예시이며 확정 원고가 아니다. 기존 승인 대사·인연·해금·공개 가드는 바꾸지 않는다.

**핵심:** 호탕하고 술 좋아하고 “라떼는 말일세…”를 외치는 아저씨 같은 작업반장. 일에선 믿음직하고 안전엔 단호하다. 안쪽에는 인연을 기대하는 여성스러운 면이 있고, 그건 인연에서만 드러난다.

- 본편에서는 술(“한잔하세.” / “여기서 또 술타령이네.”), 라떼 무용담, 작업 능력, 안전 앞의 “가만있게!”(C1-P05 EP4 기존)를 쓴다.
- “아줌마를 놀리면 안 돼.”와 쑥스러워하는 면은 인연 전용이다. 본편에서 쓰지 않는다.
- A절의 ‘초반 나이 자조 금지’ 가운데 ‘라떼는’식 자랑만 이 방향이 대체한다(2026-12-20 사용자 방향). 외모 자조는 계속 금지다. 음주 강요·취중 작업 미화 금지와 지휘관 잔은 차나 중립 음료라는 A절 가드는 유지한다.
- **보조 버릇:** 덜컹거리는 술상·식탁 앞에서 ‘오늘만큼은 이런 걸로 피곤하고 싶지 않았는데’ 하면서도 결국 고치는 건 영차다(ending1 반영). “나는 술이 달아.” 무거운 걸 들 때 “영차!” 하면 부대가 따라 외친다. 막내 이슬에게 견습공 숙제를 내는 장난(C1-P05 EP7 반영). C02에서 무용담을 늘어놓으면 짤랑이 값을 매긴다(“침식으로 길이 다 바뀌었잖아요. 그런 소리는 진짜 한 푼도 가치가 없네요.” / “허허, 그래도 술값은 쳐 주게!”, C2-P04 출발 반영).
