# BR4 쪽지(cat) — 독립 시나리오 원고 (사용자 승인 리워크)

> **2026-12-17 사용자 승인 — 전투 기본 공격 리워크(설계 정본, 제품 구현 전):** 기본 공격은 몸집에 비해 큰 석궁의 관통 화살. 느리고 묵직한 볼트가 일직선의 여러 적을 타격한다. 참모라는 직업을 마법에 억지 연결하지 않는다. 종이비행기는 공격에서 폐기하지만 소풍·인연·취미 원문은 그대로 보존. 기존 게이트/시설/전술 지원 유지. [CD-HR2 전투 스펙](../../combat-design/CD-HR2-HERO-REWORK.md)이 아래 과거 기본 공격 기술 및 전투 아트 요구와 충돌할 경우 우선한다. 인물의 과거·인연·대사·해금은 변경하지 않는다.

**#223 D02 행적 (작가 전용, 공개 가드 유지):** 현재 32/당시 29세. 당시 기획팀 대리, 상부 지시에 허위 경위서 타이핑, 실종 정황은 알았으나 사고 전체·결재권 없음. 이후 2년 반 본사 근무, 폐쇄 행정 업무 후보. 대침식 뒤 본사 피난민 배급·명부·대피. 업무/회의를 좋아하는 성격 및 공동 기획자 인연 유지; 죄책감 과잉 금지. [공통 연표](../TIMELINE.md) 참조. 인연 구조/ID/보상 불변.

**P03 승인 생애주기:** 반년 전 대확산 이후 본사 피난민들과 공동생활하며 배급/명부/대피 계획 관리. L5 구조·NPC 정착, L6~9 수송 계획, L10 전투 소유, L15 행정부 결성. 기존 인연·캠프 전투 소유 유지. 전역 L23은 레거시. 실제 조건 구현 HOLD.

기준 main `16c2888f3e127d54855474d12fb6a5109745b715` (#163 출시 종결 포함, #161·#162 머지 확인). 서사 조사 기준 `fcd80044`. 사용자 2026-12-09 승인: 완벽주의 전술 참모, 놀이도 일처럼 열심히 하는 진지한 코미디, 회의체 자체를 기획하는 부조리, 살짝 허당, 인연4 배경 자체 설명. 함정 해체 및 시설 강화는 별도 엔진 변경 요청으로 분리. BR3 당시 한 파일 원고; 구현 HOLD.

- 2026-12-10 사용자 승인 리워크: 인연1 유지, 2 업무·칭찬 수첩, 3 과거와 회의의 즐거움, 4 소풍·종이비행기 병합, 5 공동 기획자·축제·수첩 회수 및 개인적 친밀감. 55개 기존 ID와 점수·단계 유지. 미채택 속성은 별도 [미래 캐릭터 연구](../BR-FUTURE-CHARACTER-NOTES.md) 참조. 현행 제품/공통 정본/전투·저장·경제·버전 불변.
- 공개 안전: 허위 경위서 고백이 인연3으로 이동하므로 dawn1_3 가드를 문서 후보에 명시 추가. 기존 인연4/5 및 camp3 가드는 유지. 실제 syncBond/기존 저장에서 3단계 보류·4/5 순서·이미 열람한 슬롯의 회수는 총괄/엔진 통합 검토 HOLD(강제 재열람/점수 재지급 금지).

## A. 캐릭터·연기
32세 성인 여성, 본사 기획팀 대리, 운영, L23. 단정한 회색 단발/동그란 안경/귀의 연필/메모가 붙은 서류철. 해요체·하십시오체, 지휘관에게 깍듯하되 의견을 숨기지 않는다. 핵심은 **무엇이든 제대로 해내고 싶어 하는 사람**. 계획이 맞으면 활짝 기뻐하고, 놀 때도 진지하며, 자기 계획이 너무 당연한 한 가지를 빠뜨리면 멋쩍어한다. 회의주의는 냉소가 아니라 회의(會議)를 즐기는 부조리: 쪽지가 자원한 주민들과 마을 행정부(주민들이 자칭하는 운영 모임)를 꾸린다. 회의를 좋아하는 구성원이 여럿 모여 회의체를 기획하는 회의까지 열지만, 실전에서는 준비한 역할·물자·동선이 정확히 맞도록 유능하게 조율하고 제때 결정한다. 정식 신규 조직 시스템/건물/직책 슬롯/인원수/경제 효과는 추가하지 않는 생활 설정 후보. 행정부를 모르는 플레이어도 전투 대사 자체에서 의미를 이해하도록 한다. 업무 외 취향은 종이비행기·색종이·소풍·작은 행사. 허당은 저위험 놀이에 한정, 인명/전투 전문성 훼손 금지. 지나친 직장 용어 반복 금지. 독립적인 판단과 우정: 지휘관의 승인 대상에서 공동 기획자로, 마지막에는 함께할 용건이 없어도 만나고 싶은 사람으로 관계 변화. 회의 자체를 원래 좋아하며, 지금은 상부 지시로 의견을 눌렀던 과거와 달리 서로 반대 의견을 내고 함께 결정하는 즐거움이 더해졌다. 업무 관찰 수첩은 칭찬을 기록하는 개인적 즐거움으로 이어지고 인연5에서 함께한 시간의 기록으로 회수한다. 과거는 허위 경위서 한 줄뿐, 새로운 비극 금지. 본편에서의 반응·반복 장치·페어는 문서 끝 [본편 캐릭터성·코미디 운용](#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향) 절을 따른다.

### 연구 근거 (2026-12-09 확인)
| 참고 | 확인 사실/팬덤 근거 | 채택 / 배제 |
|---|---|---|
| 유우카(블루 아카이브) | [공식 라이선스 상품사 발표](https://prtimes.jp/main/html/rd/p/000000987.000042572.html) 회계 담당; [게임8](https://game8.jp/blue-archive/643737) 체육대회 승부욕; [팬 창작 게시물](https://www.reddit.com/r/BlueArchive/comments/1ezcixy) 노아와 놀림·반응 | 능숙함과 사적 승부욕/정색; 학생/연애/소비 통제 배제 |
| 리자 호크아이 | [영화 공식 캐릭터](https://wwws.warnerbros.co.jp/hagarenmovie/character/); [네토라보 2024 50대 남성 투표](https://nlab.itmedia.co.jp/research/articles/3058666/) 1위, 해당 표본에 한함 | 상관에게도 이의를 제기하는 강단; 전쟁 죄책감 확대/저격/연애 배제 |
| 고바야시 | [방송사 소개](https://www.asahi.co.jp/anime/maidragon/index.html) 성인 직장인과 비일상 생활; [출판사 작품 소개](https://www.futabasha.co.jp/maidragon/introduction/) 메이드 취향 및 관계 | 직업 외 즐거움, 현실적 반응; 음주/메이드 집착 복제 금지 |
| 크로마티 고교 사천왕 | [망가피디아 작품 소개](https://mangapedia.com/%E9%AD%81%21%21%EF%BC%81%E3%82%AF%E3%83%AD%E3%83%9E%E3%83%86%E3%82%A3%E9%AB%98%E6%A0%A1-dol33ewo3) 오인 사천왕의 진지한 회의; [honto 독자 리뷰](https://honto.jp/ebook/pd-review_0629947645_192.html) 회의 개그 회상 | 사소한 목적과 과도한 진지함의 대비, 회의체 기획; 기존 에피소드·대사·외형 복제 금지 |
팬 해석은 개별 사례, 투표는 특정 표본, 캐릭터 인기의 인과 입증 아님. 공식 설정과 2차 기사·팬 창작을 구분. 이전 제안의 기타 레퍼런스는 이번 원고의 근거로 채택하지 않음.

### 기존 캐릭터 차별성
뭉치의 자기희생 대신 조율과 공동 성취, 모루의 신체적 강함/인형 대신 계획·놀이의 과도한 성실함, 보리의 가설·발견 대신 실행과 결과, 방울의 사교성 대신 환경 조성, 나비의 무심함 대신 능동적 준비와 진지함. 영차는 현장 숙련, 쪽지는 운용 계획. 이슬의 차/휴식은 이슬 소유. 뭉치식 트라우마 극복 또는 인연 전 단계 휴식 설교 금지.

## B. 실제 능력 및 변경 요청 분리
- roster.js HEROES.cat paper [0.2,0.35] Lv1~5, heroEff 이후 점감: Lv3 27.5%, Lv7 40.4%, Lv9 43.856%. core kitLoss는 cause gate이면 감소(음수 add 포함, 보스/길의 함정/좀비 피해 일반 감소 아님). cutK 분수 누적 반영. 원정 공명 heroV의 cut 상한 0.9. 
- 일정 당기기 기본 cd16/dur0.5, pullGate는 미통과 row 중 q.z+1 초과 가장 가까운 줄의 add 칸만 cap까지(음수 칸 포함, cap이 양수면 뒤집음), mul/div/unit 제외. kitWants 자동은 보스 제외, 거리 6~32m, add의 cap-v>=3. 3성 첫 충전 50%, 5성 cd 배율 0.85 등 기존 공통 계약 유지. 수동 허용과 자동 조건 구분; 결과 이벤트 paper가 실제 증가를 항상 뜻하지 않음.
- PETS.cat wide p6~30% 내부 Lv1~10 선형, 동료 성은 Lv2s 환산: 1~5성 8.7/14.0/19.3/24.7/30%. 실제 일제 사격별 확률 판정, 추가 탄환 양옆, 기존 중앙 밀도 유지, 폭 1.5배; 평균 모드는 기대값 피해 보정, 항상 화력 1.5배 아님. 원정 공명 별도 적용.
- 캠페인/원정에는 대장/지원 개별 편성; 원정만 공명. newRaid는 덱 대장 Lv3 고정, 지원을 전달하지 않음. initRaidFront에서 rows=[]; 고정 방어전 쪽지 게이트 효과 없음. legacy diagnostic/복구는 별도 경로, 고정 방어와 혼동 금지.
- townworld MATES.cat board:4/board2:3/steps:1, read/read/speech, 3~6/3~6/5~9초. 세 station 자체 from/need 없음; stationsFor는 tier/locked 확인, pick 점유·직전 자리 제외 및 가중치 적용, 방문 이벤트 중 일반 NPC 제외. 신규 연출은 안전 위치, 기존 초상/지문 우선. 사무실·회의장 신규 시설 전제 금지.
- joined L23 maxL>23; joinByProgress Lv1/1성. BOND.need [0,10,30,60,100], 공개 s/점수 별개, need dawn1_3 유지. CAMP q/두 답/big/점수/주기 불변. WIN s>=4는 무손실 아님. 실제 게임/CI는 이번 문서 작업에서 실행하지 않음.

### 사용자 요청 — 참모 능력 강화 (별도 엔진 설계 HOLD, 현행 아님)
현행 고정 방어에서 고유 능력 공백 확인. 기본 제안: 일반·원정 일정 당기기에 해체 가능한 전방 함정 1~2개 제거 후보(우선순위·대상 타입·거리·재현성·난수·이벤트는 엔진 정의). 이슬은 이미 발생한 손실/길의 위험 대응, 쪽지는 사전 제거. 기존 보상 상자·벽·보스·필수 학습 장애물 제거 금지; 겹침/중복 처리 검증. 고정 방어전 대장 cat 전용으로 시설 운용 효율 상시 +15%, 액티브 4초 +30%, 기본 cd16 검토 후보. 현재 숫자는 미승인/미측정; 중첩·시설별 효과·파손된 시설 제외·상한·0시설 때의 처리·자동 발동·UI·기존 legacy/복구 영향 명세 필요. 지원 wide 유지, 지원 슬롯 없는 방어전에서 발동 주장 금지. 영구 강화/가격·재화 할인/자동·위임 확률 변경은 현 제안 제외. DR 기준 수비대 70~85%, 30~45초 및 성장 승률 허용의 기존 결정 유지; 기존 기준 및 cat 편성/비편성 비교, no-cat 해시·저장·경제 무변경 검증. 능력 승인·구현·테스트는 총괄/엔진 별도 PR. 본 원고는 미구현 효과를 단정하지 않음.

## C. 장면 원고
기존 표시 계약 유지. 모든 신규 컷/소품/장면별 조건은 구현 후보; 미지원 시 기존 원문 또는 compactFallback. 지휘관은 새 대사 없음. 인연은 우정·신뢰. sceneID는 제안 ID이며 기존 저장 ID를 새로 매핑하지 않음.

### br_cat_discover — 발견 — 방문 목적이 어떻게 되십니까?

```yaml
sceneID: "br_cat_discover"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"plan_anchor_review","anchor":"C1-P03 L5 발견·승리 뒤 NPC 이주","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"I"}
owner: "cat"
status: "proposed"
runtimeMapping: "L5 출격 전 발견 및 승리 후 이주; 구현 HOLD, 지급 읽기 독립"
event: "discover"
condition: "cycle=1 AND P03 L5 발견/승리 앵커 AND 미정착(cat); 기존 보유 유지"
requiredJoins: []
requiredSeen: []
cycleLStars: "C1-P03 L5; NPC 정착은 전투 소유와 독립"
location: "본사 피난처와 대피 통로"
cast: ["narr","cat","mungchi"]
purpose: "발견 — 방문 목적이 어떻게 되십니까?"
conflictActionDecision: ["피난민 공동생활·대피 계획","원복으로 막힌 통로","화력으로 길 확보, 사람 먼저 이주"]
lines: [{"who":"narr","text":"벽이 무너졌다. 그 너머로 길이 보였다."},{"who":"cat","text":"……되네요?"},{"who":"narr","text":"쪽지가 재빨리 주민들에게 손짓했다."},{"who":"cat","text":"1조부터 이동하세요!"},{"who":"cat","text":"거동이 불편한 분들은 2조에서 도와주시고요!"},{"who":"narr","text":"주민들이 차례대로 움직였다."},{"who":"mungchi","text":"우와! 연습이라도 한 것처럼 움직이네?"},{"who":"cat","text":"대피 훈련을 열두 번 했거든요."},{"who":"cat","text":"실제로 나가는 건 이번이 처음이지만요!"},{"who":"narr","text":"쪽지와 나란히 서서 트럭에 오르는 사람을 셌다."},{"who":"cat","text":"아직 창고에 남은 물자가 많습니다."},{"who":"cat","text":"전부 가져가려면 몇 번은 더 와야겠어요."},{"who":"mungchi","text":"그럼 또 오면 되지! 일단 사람부터 태우자!"},{"who":"cat","text":"아, 잠깐만요. 이렇게 퇴근하면 내일은…."},{"who":"narr","text":"쪽지가 텅 빈 본사를 돌아봤다."},{"who":"cat","text":"……아, 회사가 없구나. 와."},{"who":"narr","text":"쪽지가 지도와 물자 목록을 챙겨 트럭에 올랐다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 55
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "발견 전/승리 후 두 구간 연출 가능. 스킵해도 구조·NPC 정착. 기존 소유 유지; 강제 재열람 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### c1p03_cat_before — 본사 앞 대피 계획

```yaml
sceneID: "c1p03_cat_before"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"plan_anchor_review","anchor":"C1-P03 L5 발견·승리 뒤 NPC 이주","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"I"}
owner: "cat"
status: "proposed"
runtimeMapping: "L5 출격 전 발견 및 승리 후 이주; 구현 HOLD, 지급 읽기 독립"
event: "discover"
condition: "cycle=1 AND P03 L5 발견/승리 앵커 AND 미정착(cat); 기존 보유 유지"
requiredJoins: []
requiredSeen: []
cycleLStars: "C1-P03 L5; NPC 정착은 전투 소유와 독립"
location: "본사 피난처와 대피 통로"
cast: ["narr","cat","mungchi"]
purpose: "발견 — 방문 목적이 어떻게 되십니까?"
conflictActionDecision: ["피난민 공동생활·대피 계획","원복으로 막힌 통로","화력으로 길 확보, 사람 먼저 이주"]
lines: [{"who":"narr","text":"본사 건물 안에 피난민들이 모여 있었다."},{"who":"narr","text":"벽에는 당직표와 식량 배급표가 붙어 있었다."},{"who":"cat","text":"안녕하십니까! 여기 피난민분들을 맡고 있는 쪽지입니다."},{"who":"cat","text":"방문 목적이 어떻게 되십니까?"},{"who":"mungchi","text":"사람도 구하고, 집 지을 물건도 찾으러 왔어!"},{"who":"cat","text":"잘됐습니다! 현재 상황을 설명드리겠습니다."},{"who":"narr","text":"쪽지가 두꺼운 서류철을 꺼냈다."},{"who":"mungchi","text":"……그거 다 읽어야 돼?"},{"who":"cat","text":"몇 번이나 통로를 만들었는데 밤이 지나면 벽이 다시 생깁니다."},{"who":"cat","text":"이쪽이 가장 짧은 경로인데…."},{"who":"mungchi","text":"그럼 부수고 가면 되잖아!"},{"who":"cat","text":"그게 그렇게 간단한 문제가…."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 55
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "발견 전/승리 후 두 구간 연출 가능. 스킵해도 구조·NPC 정착. 기존 소유 유지; 강제 재열람 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### join_cat — 합류 — 제가 하고 싶은 일

```yaml
sceneID: "join_cat"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"plan_anchor_review","anchor":"C1-P03 L10 출격 준비·승리 뒤 전투 지급","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"M"}
owner: "cat"
status: "proposed"
runtimeMapping: "SCENES.join_cat ID 유지; L10 승리 뒤 지급/큐. 전투 전 지문 분리 후보"
event: "join_cat"
condition: "C1-P03 L10 승리 정산으로 전투 소유; 기존 보유 유지; 읽기 독립"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "C1-P03 L10; 별 조건 없음"
location: "마을 트럭 앞 및 도시 수송 완료"
cast: ["narr","cat","mungchi"]
purpose: "합류 — 제가 하고 싶은 일"
conflictActionDecision: ["원복으로 지도 수정","현장 동행 결심","물자 회수 완료·자발적 전투 합류"]
lines: [{"who":"narr","text":"트럭에 자재가 가득 실렸다."},{"who":"mungchi","text":"어? 오늘은 창고를 세 군데나 돌았는데 벌써 끝났어?"},{"who":"cat","text":"돌아오는 길에 들르도록 순서를 바꿨거든요."},{"who":"cat","text":"빈 트럭으로 다니는 구간도 줄였고요!"},{"who":"narr","text":"쪽지가 물자 목록의 마지막 칸에 표시했다."},{"who":"mungchi","text":"너 진짜 잘한다! 앞으로도 같이 가자!"},{"who":"cat","text":"좋습니다!"},{"who":"cat","text":"그러면 내일부터는 정식 작전 계획서를 작성하겠습니다!"},{"who":"mungchi","text":"……한 장으로 부탁해."},{"who":"cat","text":"네?"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 42
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "전투 전 안내/승리 후 합류 분리 후보. 기존 소유 유지. L5 대표 대사 중복 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "안녕하세요. 오늘이 며칠인지… 마감이… 아, 회사가 없구나. 와."
compactFallback: "제가 직접 가서 길을 안내하겠습니다! 순서를 바꿔 물자 회수를 마쳤어요. 앞으로도 같이 가겠습니다!"
```

### br_cat_settle — 정착 — 회의는 짧게

```yaml
sceneID: "br_cat_settle"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"plan_anchor_review","anchor":"C1-P03 L5 귀환 뒤","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"T","firstOfferCandidate":"P03 L5~9"}
owner: "cat"
status: "proposed"
runtimeMapping: "NPC 정착 뒤 생활 큐 후보, 전투 소유 독립"
event: "settle"
condition: "settled(cat) AND 현장 가능 AND NOT alarm"
requiredJoins: []
requiredSeen: []
cycleLStars: "P03 L5 귀환 이후; 전투 소유 불필요"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["narr","cat"]
purpose: "정착 — 회의는 짧게"
conflictActionDecision: ["생활 불편 관찰","즉시 개선","회의를 할 기회가 사라져 아쉬움"]
lines: [{"who":"narr","text":"쪽지가 마을 게시판 앞에서 주민들이 서로 다른 시간에 식사를 찾는 모습을 본다."},{"who":"cat","text":"식사 시간을 한눈에 볼 수 있게 해 둘게요."},{"who":"narr","text":"시간과 장소를 나누어 적은 종이를 붙인다."},{"who":"cat","text":"자, 이제 식사 시간 때문에 불편했던 분들을 모아 의견을…."},{"who":"narr","text":"지휘관이 게시물을 가리킨다. 주민들이 그것을 보고 식당으로 향한다."},{"who":"cat","text":"…아, 해결됐군요."},{"who":"narr","text":"쪽지가 아쉬운 표정으로 종이를 접는다."},{"who":"cat","text":"첫 회의 안건 하나가 줄었습니다."}]
cue: "일 잘하는 모습 먼저; 마지막 작은 아쉬움. 게시물은 지문용."
estimatedReadingSeconds: 22
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "시설·동료·현장 조건 불충족 시 생략 또는 기존 중립 원문. 늦은 해금 시 현재형 또는 명시적 회상. 신규 저장/점수 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_bond_01 — 완벽한 배식

```yaml
sceneID: "br_cat_bond_01"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "cat"
status: "proposed"
runtimeMapping: "BOND_LINES.cat[0] 기존 위치; p=0/s=1; 확장 또는 compact 하나만"
event: "bond_01"
condition: "joined(cat) AND 기존 syncBond 순서 p>=0"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["narr","cat"]
purpose: "완벽한 배식"
conflictActionDecision: ["정확한 배분","본인 몫 누락","지휘관의 배려를 받아 함께 먹음"]
lines: [{"who":"narr","text":"쪽지가 간식을 나눠 줬다. 마지막 접시를 건네줬다."},{"who":"cat","text":"정확합니다! 하나도 남지 않았어요!"},{"who":"narr","text":"쪽지 앞의 빈 접시를 가리켰다."},{"who":"cat","text":"……저를 인원수에 넣지 않았군요."},{"who":"narr","text":"내 간식을 반으로 나눴다."},{"who":"cat","text":"감사합니다. 다음엔 제 몫도 넣을게요. 같이 먹어요."}]
cue: "그릴 순간: “……저를 인원수에 넣지 않았군요.” / 화면: 배식표를 든 쪽지 앞에 빈 접시 하나. 내 손이 반으로 나눈 간식을 내민다 / 표정: 완벽한 계산에서 자기를 빼먹은 걸 안 멍한 얼굴 / 주의: 주민은 뒤쪽에 작게. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 17
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "이전 인연 사건 열람 불필요. 늦은 해금·폐장 뒤에도 회상 또는 현재형 광장 장면. 보상/일정/행사 시스템/서명 UI 신규 없음. 소품 미구현이면 지문과 compact 사용."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "안녕하십니까. 오늘부터 지휘관님 일정 관리를 맡겠습니다. …제가 하고 싶어서요."
compactFallback: "계획대로 됐어요! …제 몫을 빼먹었군요. 같이 먹어도 될까요?"
```

### br_cat_bond_02 — 업무 참고 자료

```yaml
sceneID: "br_cat_bond_02"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "cat"
status: "proposed"
runtimeMapping: "BOND_LINES.cat[1] 기존 위치; p=10/s=2; 확장 또는 compact 하나만"
event: "bond_02"
condition: "joined(cat) AND 기존 syncBond 순서 p>=10"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 게시판 근처의 안전한 자리"
cast: ["narr","cat"]
purpose: "업무 참고 자료"
conflictActionDecision: ["지휘관의 판단과 반응 기록","업무 참고 자료 속 칭찬 기록 발견","좋아하는 말을 모으는 소소한 즐거움"]
lines: [{"who":"narr","text":"쪽지가 수첩을 펼쳐 보여 줬다."},{"who":"cat","text":"지휘관님의 판단 기준을 알아 두면 도움이 되거든요."},{"who":"cat","text":"보고서나 작전 계획을 만들 때요."},{"who":"cat","text":"지난번에 보고서를 열 장 드렸더니, 마지막 장부터 보시더라고요."},{"who":"cat","text":"그래서 결론을 첫 장으로 옮겼더니, 이번에는 첫 장만 보시고요."},{"who":"cat","text":"…다음부터는 한 장으로 준비하겠습니다!"},{"who":"narr","text":"수첩 뒤쪽을 넘기다가 멈췄다. 글씨가 훨씬 컸다."},{"who":"cat","text":"아, 그건 칭찬 기록입니다."},{"who":"cat","text":"어제는 일정표를 보고 양손으로 엄지를 들어 주셨어요."},{"who":"cat","text":"평소에는 한 손인데요!"},{"who":"narr","text":"쪽지가 그 기록 옆에 작은 별을 하나 더 그렸다."},{"who":"cat","text":"이쪽은 요약할 생각 없습니다. 헤헤."}]
cue: "그릴 순간: “이쪽은 요약할 생각 없습니다. 헤헤.” / 화면: 큼직한 별이 그려진 수첩을 펼쳐 보이는 쪽지 / 표정: 들켜도 자랑스러운 웃음 / 주의: 글씨를 읽어야 이해되는 그림 금지. 별과 큰 글씨 덩어리로 보이게. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 31
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "업무/칭찬은 해당 장면의 지문 및 몸짓으로 표현하며 지휘관의 새 대사·고정된 판단 성향·새 기록 시스템을 만들지 않는다. 이전 인연 열람 불필요. 늦은 해금/폐장 뒤에는 현재형 또는 명시적 회상. 확장/compact 중 하나만 표시."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "본부 서류함 정리, 같이 하시겠습니까? 「버릴 것」 칸이 비어 있어서 좋네요."
compactFallback: "지휘관님의 판단을 기록하고 있습니다. 아, 뒤쪽은 칭찬 기록이에요. 이건 크게 써야죠!"
```

### br_cat_bond_03 — 회의가 즐거운 이유

```yaml
sceneID: "br_cat_bond_03"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "cat"
status: "proposed"
runtimeMapping: "BOND_LINES.cat[2] 기존 위치; p=30/s=3; 확장 또는 compact 하나만"
event: "bond_03"
condition: "joined(cat) AND 기존 syncBond 순서 p>=30 AND seen(c02p04_evidence)"
requiredJoins: ["cat"]
requiredSeen: ["dawn1_3"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장, 마을 행정부 운영 모임 이후"
cast: ["narr","cat"]
purpose: "회의가 즐거운 이유"
conflictActionDecision: ["자기가 짠 계획에 자기가 반대표를 듦","본사에서 침묵했던 것을 후회함","여기서는 서로 틀렸다고 말할 수 있어 기뻐함"]
lines: [{"who":"narr","text":"마을 회의. 쪽지가 짠 새 배식 계획이 안건이었다."},{"who":"cat","text":"반대하시는 분 계십니까?"},{"who":"narr","text":"조용했다. 쪽지가 한참 서 있다가 손을 들었다."},{"who":"cat","text":"반대 한 명. …접니다."},{"who":"mungchi","text":"네가 짠 거잖아!"},{"who":"narr","text":"그제야 여기저기서 손이 올라왔다."},{"who":"narr","text":"회의 뒤, 쪽지가 수정 표시로 빼곡한 계획서를 안고 왔다."},{"who":"cat","text":"정말 재미있었습니다! 제 계획은 거의 다 바뀌었지만요."},{"who":"cat","text":"본사에선 다들 조용해서, 저도 조용히 있었어요."},{"who":"cat","text":"한마디라도 했어야 했는데요."},{"who":"narr","text":"쪽지가 아까 들었던 손을 내려다봤다."},{"who":"cat","text":"여기선 다들 틀렸다고 해 주잖아요. 저도 그럴 수 있고요."},{"who":"narr","text":"양손으로 엄지를 들어 보였다."},{"who":"cat","text":"양손! 잠깐만요, 기록하겠습니다!"},{"who":"cat","text":"지휘관님! 우리 앞으로도 매일 회의합시다!"},{"who":"narr","text":"고개를 저었다."},{"who":"cat","text":"반대 한 명. …그것도 기록하겠습니다."}]
cue: "그릴 순간: “반대 한 명. …접니다.” / 화면: 회의 탁자 앞에서 혼자 손을 든 쪽지. 앞에는 자기가 쓴 계획서 / 표정: 긴장한 눈과 꼭 다문 입, 그래도 곧게 든 팔 / 주의: 다른 사람은 실루엣이나 뒷모습. 고백 장면처럼 어둡게 그리지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 43
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "침묵에 대한 후회만 남긴다. 작성자 확인은 C02-P03 본편에 유보한다. 기존 사고 사실 외 추가 인과·사상자 수·상부 인물 특정 금지. 실제 사본 획득 전제 없음. 이전 인연 열람 불필요. 기존 p=30의 공개 가드 추가는 BR4 통합 승인 후보이며 기존 점수/단계/저장 변경 없음. 늦은 해금/폐장 뒤에는 현재형 또는 명시적 회상. 확장/compact 중 하나만 표시."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "트럭 위에서는 메모를 못 합니다. 흔들려서요. 그래서 그냥 지휘관님 옆에서 쉽니다."
compactFallback: "사고 때 ‘사상자 없음’을 제가 쳤습니다. 여기선 서로 틀렸다고 말할 수 있어서 좋아요. 우리 매일 회의합시다!"
```

### br_cat_bond_04 — 계획에 없던 소풍

```yaml
sceneID: "br_cat_bond_04"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "cat"
status: "proposed"
runtimeMapping: "BOND_LINES.cat[3] 기존 위치; p=60/s=4; 확장 또는 compact 하나만"
event: "bond_04"
condition: "joined(cat) AND 기존 syncBond 순서 p>=60 AND isSeen(dawn1_3)"
requiredJoins: ["cat"]
requiredSeen: ["dawn1_3"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "마을 내부의 안전한 꽃밭·공터 후보"
cast: ["narr","cat"]
purpose: "계획에 없던 소풍"
conflictActionDecision: ["개인 소풍에도 여덟 장 계획서","바람에 날린 계획서 덕분에 꽃밭 발견","계획서로 종이비행기를 만들어 승부욕과 즐거움 공유"]
lines: [{"who":"narr","text":"모처럼의 휴일, 사복 차림의 쪽지가 찾아왔다."},{"who":"narr","text":"손에는 여전히 두꺼운 종이 뭉치가 들려 있었다."},{"who":"cat","text":"오늘은 업무 이야기는 하지 않겠습니다! 소풍 계획서예요."},{"who":"cat","text":"얼마 안 됩니다. 여덟 장이에요."},{"who":"narr","text":"소풍 도중 바람에 계획서 한 장이 날아갔다."},{"who":"cat","text":"안 돼요! 오후 일정이 전부 적혀 있는데!"},{"who":"narr","text":"둘이 종이를 쫓다가 꽃이 핀 공터에 닿았다."},{"who":"cat","text":"이런 데가 있었나요? ……그냥 여기서 놀까요?"},{"who":"narr","text":"쪽지가 주워 든 계획서를 종이비행기로 접었다."},{"who":"cat","text":"제가 만든 계획인데 제가 바꿔도 되잖아요."},{"who":"cat","text":"자, 누가 더 멀리 날리나 해 봅시다!"},{"who":"narr","text":"내가 날린 비행기가 더 멀리 갔다."},{"who":"cat","text":"잠깐만요. 한 번 더요!"},{"who":"narr","text":"날개를 고쳐 접은 쪽지의 비행기가 조금 더 멀리 날아갔다."},{"who":"cat","text":"이겼다!"},{"who":"narr","text":"쪽지가 양 주먹을 쥐고 활짝 웃었다. 한참을 더 날렸다."},{"who":"cat","text":"오후 일정은 이걸로 충분하겠네요. 헤헤."}]
cue: "그릴 순간: “이겼다!” / 화면: 꽃밭에서 종이비행기를 날린 직후 두 주먹을 쥔 쪽지. 보라색 포인트 사복 / 표정: 어린아이 같은 승리의 웃음 / 주의: 안경과 단발은 그대로. 비행기 종이에 읽히는 글자 금지. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 40
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "인연3의 감정적 후속이나 실제 열람 강제하지 않음. 기존 bond4 dawn1_3 가드 유지. 실제 신규 지형·소풍 시스템·재화·아이템 없음. 사용한 종이는 회수하는 생활 연출. 늦은 해금/폐장 뒤에는 현재형 또는 명시적 회상. 확장/compact 중 하나만 표시."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "경위서의 「사상자 없음」, 제가 쳤습니다. 지금은 그 칸을 고쳐 쓰고 싶습니다."
compactFallback: "오후 일정은 변경입니다! 이 계획서로 종이비행기 접어요. 누가 더 멀리 날리나 해 봅시다!"
```

### br_cat_bond_05 — 공동 기획자

```yaml
sceneID: "br_cat_bond_05"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "cat"
status: "proposed"
runtimeMapping: "BOND_LINES.cat[4] 기존 위치; p=100/s=5; 확장 또는 compact 하나만"
event: "bond_05"
condition: "joined(cat) AND 기존 syncBond 순서 p>=100 AND isSeen(dawn1_3)"
requiredJoins: ["cat"]
requiredSeen: ["dawn1_3"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "마을 광장, 작은 주민 축하 행사 전후"
cast: ["narr","cat"]
purpose: "공동 기획자"
conflictActionDecision: ["결재권자가 아닌 공동 기획자로 초대","축제가 끝나고 박수를 함께 받음","두꺼워진 수첩으로 가까워진 것을 확인","회의가 없어도 만나러 가도 되는지 물음"]
lines: [{"who":"narr","text":"쪽지가 작은 축제 계획서를 내밀었다. 열두 장이었다."},{"who":"cat","text":"결재란은 없습니다. 공동 기획자란에 표시해 주세요."},{"who":"narr","text":"작은 표시를 남겼다."},{"who":"narr","text":"며칠 뒤, 축제가 끝나고 박수가 쏟아졌다."},{"who":"cat","text":"왜 저만 박수를 받아요? 같이 했는데!"},{"who":"narr","text":"쪽지가 내 손을 잡고 앞으로 나가 함께 인사했다."},{"who":"narr","text":"둘만 남자 쪽지가 두툼해진 수첩을 꺼냈다."},{"who":"cat","text":"예전엔 지휘관님 손짓 하나도 여기 적었는데요."},{"who":"cat","text":"이제는 눈만 봐도 웬만한 건 알겠어요."},{"who":"narr","text":"불룩한 수첩 뒤쪽을 가리켰다."},{"who":"cat","text":"아, 칭찬 기록은 계속 채우고 있습니다!"},{"who":"cat","text":"내일부터는 준비 회의도 없겠네요. ……아쉽습니다."},{"who":"cat","text":"지휘관님. 내일은 회의가 없어도 만나러 가도 됩니까?"},{"who":"narr","text":"고개를 끄덕였다."},{"who":"cat","text":"만장일치로 통과됐습니다!"},{"who":"cat","text":"…그런데 만나서 뭘 하죠? 자료를 준비하겠습니다."}]
cue: "그릴 순간: “내일은 회의가 없어도 만나러 가도 됩니까?” / 화면: 축제 등불 아래 불룩해진 수첩을 품에 안은 쪽지 / 표정: 용기를 낸 진지함, 곧 웃을 듯한 입 / 주의: 박수 장면은 그리지 않는다. 둘만 남은 조용한 밤. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 51
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "인연2 미열람/기존 저장에서도 수첩의 용도와 변화가 대사만으로 이해됨. 이전 인연 열람 강제 없음. 행사 성공은 본 개인 장면 내부의 소규모 서사 결과, 제품 진행/보상/축제 기능이 아님. 지휘관은 작은 표시·몸짓만. 기존 dawn1_3 가드 유지; 관계는 우정·신뢰, 연애 확정 금지. 늦은 해금/폐장 뒤에는 현재형 또는 명시적 회상. 확장/compact 중 하나만 표시."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "약속드리겠습니다. 다음 보고서는 사실대로 쓰겠습니다. 서명은 같이 해 주십시오."
compactFallback: "칭찬 기록이 더 두꺼워졌어요. …지휘관님, 내일은 회의가 없어도 만나러 가도 됩니까?"
```

### br_cat_camp_01 — 쉬기

```yaml
sceneID: "br_cat_camp_01"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "cat"
status: "proposed"
runtimeMapping: "CAMP_LINES.cat[0] q=0; 기존 두 답과 big=0, campWho/answerCamp 유지"
event: "camp_01"
condition: "joined(cat) AND 기존 campInfo.due AND q=0"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 모닥불"
cast: ["cat"]
purpose: "쉬기"
conflictActionDecision: ["장면의 실제 조건 확인","쉬기에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"지휘관님, 할 일 목록에 「쉬기」를 적어도 될까요?"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 질문·선택지·q·big·보상/주기 고정. 응답 교정만 후보. 회상 조건은 기존 need 유지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "맨 위요? …알겠습니다. 손이 떨리지만 적겠습니다. / 역시 그렇죠. …아니, 오늘은 제가 먼저 적어 보겠습니다."
choices: [["맨 위에 적어","맨 위요? …좋습니다. 첫 번째로 쉬겠습니다."],["다 끝내고 적어","그러면 또 못 쉴 것 같네요. 오늘은 먼저 적겠습니다."]]
big: 0
```

### br_cat_camp_02 — 회의 없는 하루

```yaml
sceneID: "br_cat_camp_02"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "cat"
status: "proposed"
runtimeMapping: "CAMP_LINES.cat[1] q=1; 기존 두 답과 big=0, campWho/answerCamp 유지"
event: "camp_02"
condition: "joined(cat) AND 기존 campInfo.due AND q=1"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 모닥불"
cast: ["cat"]
purpose: "회의 없는 하루"
conflictActionDecision: ["장면의 실제 조건 확인","회의 없는 하루에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"회의 없는 하루, 상상해 보신 적 있습니까?"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 질문·선택지·q·big·보상/주기 고정. 응답 교정만 후보. 회상 조건은 기존 need 유지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "…오늘이요? 메모해 두겠습니다. 「회의 없음 — 첫날」. / 그렇죠. 그럼 오늘 회의 안건은 「간식」으로 하겠습니다."
choices: [["오늘이 그날이야","…그럼 오늘은 회의 대신 같이 산책해요."],["회의도 필요해","그렇죠. 그럼 오늘 회의 안건은 「간식」으로 하겠습니다."]]
big: 0
```

### br_cat_camp_03 — 시키는 대로 한 일

```yaml
sceneID: "br_cat_camp_03"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "cat"
status: "proposed"
runtimeMapping: "CAMP_LINES.cat[2] q=2; 기존 두 답과 big=0, campWho/answerCamp 유지"
event: "camp_03"
condition: "joined(cat) AND 기존 campInfo.due AND q=2 AND isSeen(dawn1_3)"
requiredJoins: ["cat"]
requiredSeen: ["dawn1_3"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 모닥불"
cast: ["cat"]
purpose: "시키는 대로 한 일"
conflictActionDecision: ["장면의 실제 조건 확인","시키는 대로 한 일에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"지휘관님, 시키는 대로 한 일도 제 탓인가요?"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 질문·선택지·q·big·보상/주기 고정. 응답 교정만 후보. 회상 조건은 기존 need 유지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "…네. 이번엔 제 손으로 고칠게요. / 그 말, 메모해 둘게요. 자주 꺼내 보게."
choices: [["같이 고쳐 쓰자","…같이요? 그날도 누군가와 먼저 이야기를 나눴더라면 좋았을 텐데요."],["네 탓 아냐","말씀은 고맙습니다. 그래도 그날 제가 왜 침묵했는지는 자꾸 떠오릅니다."]]
big: 0
```

### br_cat_daily_01 — 게시판

```yaml
sceneID: "br_cat_daily_01"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P03","firstOfferCandidate":"P03 L10~14"}
owner: "cat"
status: "proposed"
runtimeMapping: "광장 기존 PLAZA_LINES.cat[0] 교정"
event: "daily_01"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "게시판"
conflictActionDecision: ["장면의 실제 조건 확인","게시판에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"글씨가 삐뚤어서 다시 붙였습니다. …예, 원래대로가 아니라 더 보기 좋게요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "광장 게시판 글씨가 삐뚤어서 다시 붙였습니다. …예, 원래대로가 아니라 더 낫게요."
```

### br_cat_daily_02 — 빈 일정

```yaml
sceneID: "br_cat_daily_02"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P03","firstOfferCandidate":"P03 L15~19"}
owner: "cat"
status: "proposed"
runtimeMapping: "PLAZA_LINES.cat[1] 교정"
event: "daily_02"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board2"
cast: ["cat"]
purpose: "빈 일정"
conflictActionDecision: ["장면의 실제 조건 확인","빈 일정에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"오늘 할 일: 없음. 아주 어렵게 작성한 계획입니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "오늘 할 일: 없음. 처음 써 봅니다. 손이 떨리네요."
```

### br_cat_daily_03 — 점심

```yaml
sceneID: "br_cat_daily_03"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "cat"
status: "proposed"
runtimeMapping: "PLAZA_LINES.cat[2] 교정"
event: "daily_03"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능 AND joined(fox)"
requiredJoins: ["cat","fox"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "점심"
conflictActionDecision: ["장면의 실제 조건 확인","점심에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"모루 님이 점심을 또 주셨습니다. 배부르다고 했더니 내일 먹으라고 하시네요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "모루 님이 점심을 세 번 주셨습니다. 거절하는 법을 메모해야겠습니다."
```

### br_cat_daily_04 — 온천

```yaml
sceneID: "br_cat_daily_04"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"L","anchor":"later_context"}
owner: "cat"
status: "proposed"
runtimeMapping: "PLAZA_LINES.cat[3] 원문 보존"
event: "daily_04"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능 AND isSeen(dawn1_5) AND 실제 온천 개방/방문 맥락 확인"
requiredJoins: ["cat"]
requiredSeen: ["dawn1_5"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장"
cast: ["cat"]
purpose: "온천"
conflictActionDecision: ["장면의 실제 조건 확인","온천에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"온천에서 30분이나 아무것도 안 했어요. 기록입니다. 메모해 둘게요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "온천에서 30분이나 아무것도 안 했어요. 기록입니다. 메모해 둘게요."
```

### br_cat_daily_05 — 명부

```yaml
sceneID: "br_cat_daily_05"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P03","firstOfferCandidate":"P03 L10~14"}
owner: "cat"
status: "proposed"
runtimeMapping: "townworld.MATES.cat.lines 교정"
event: "daily_05"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "명부"
conflictActionDecision: ["장면의 실제 조건 확인","명부에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"이름이 빠졌으면 꼭 말씀해 주세요. 한 분씩 확인할게요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "이름이 빠졌으면 꼭 말해 줘요."
```

### br_cat_daily_06 — 구조

```yaml
sceneID: "br_cat_daily_06"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P03","firstOfferCandidate":"P03 L10~14"}
owner: "cat"
status: "proposed"
runtimeMapping: "townworld.MATES.cat.lines 보존"
event: "daily_06"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "구조"
conflictActionDecision: ["장면의 실제 조건 확인","구조에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"구조 기록을 정리하고 있어요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "구조 기록을 정리하고 있어요."
```

### br_cat_daily_07 — 안경

```yaml
sceneID: "br_cat_daily_07"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P03","firstOfferCandidate":"P03 L10~14"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_07"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board2"
cast: ["cat"]
purpose: "안경"
conflictActionDecision: ["장면의 실제 조건 확인","안경에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"안경 못 보셨습니까? …아, 쓰고 있네요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_08 — 연필

```yaml
sceneID: "br_cat_daily_08"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_08"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board2"
cast: ["cat"]
purpose: "연필"
conflictActionDecision: ["장면의 실제 조건 확인","연필에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"이 연필은 너무 짧아졌어요. 그래도 손에 익어서 버리기 싫네요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_09 — 간식

```yaml
sceneID: "br_cat_daily_09"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_09"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "간식"
conflictActionDecision: ["장면의 실제 조건 확인","간식에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"저는 감자도 좋고 고구마도 좋습니다. 문제는 둘 중 어느 걸 먼저 먹느냐입니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_10 — 소풍

```yaml
sceneID: "br_cat_daily_10"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"cat","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "cat"
status: "approved"
runtimeMapping: "신규 생활 후보"
event: "daily_10"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "소풍"
conflictActionDecision: ["장면의 실제 조건 확인","소풍에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"narr","text":"쪽지 옆에 돗자리와 도시락이 쌓여 있었다."},{"who":"cat","text":"소풍 준비는 다 끝났어요."},{"who":"cat","text":"…참가자를 모집하는 걸 깜빡했군요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_11 — 종이비행기

```yaml
sceneID: "br_cat_daily_11"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"cat","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "cat"
status: "approved"
runtimeMapping: "신규 생활 후보"
event: "daily_11"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board2"
cast: ["cat"]
purpose: "종이비행기"
conflictActionDecision: ["장면의 실제 조건 확인","종이비행기에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"narr","text":"쪽지가 종이를 한 장씩 팔랑여 보고 있었다."},{"who":"cat","text":"이건 결재 서류가 아닙니다."},{"who":"cat","text":"잘 날아가는 종이를 골라 놓은 거예요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_12 — 햇볕

```yaml
sceneID: "br_cat_daily_12"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_12"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "햇볕"
conflictActionDecision: ["장면의 실제 조건 확인","햇볕에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"여긴 오후에 햇볕이 잘 들어요. 저도 이 시간이 좋습니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_13 — 박수

```yaml
sceneID: "br_cat_daily_13"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S5","anchor":"C2-P04","starCandidate":5,"starOwner":"cat","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "cat"
status: "approved"
runtimeMapping: "신규 생활 후보"
event: "daily_13"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "steps"
cast: ["cat"]
purpose: "박수"
conflictActionDecision: ["장면의 실제 조건 확인","박수에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"narr","text":"광장 저쪽에서 박수 소리가 들려왔다."},{"who":"cat","text":"박수 소리가 마음에 들어요."},{"who":"cat","text":"모두 기다리던 일이 잘 끝났다는 소리잖아요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_14 — 일정표

```yaml
sceneID: "br_cat_daily_14"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"cat","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_14"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board2"
cast: ["cat"]
purpose: "일정표"
conflictActionDecision: ["장면의 실제 조건 확인","일정표에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"비 오는 날에는 비 오는 날에 맞춰 놀면 되죠. 신발만 잘 말리면 됩니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_15 — 정리

```yaml
sceneID: "br_cat_daily_15"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_15"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "steps"
cast: ["cat"]
purpose: "정리"
conflictActionDecision: ["장면의 실제 조건 확인","정리에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"한 번에 옮기지 마세요. 두 사람이 나눠 들면 두 번 갈 필요도 없잖아요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_16 — 칭찬

```yaml
sceneID: "br_cat_daily_16"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_16"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board"
cast: ["cat"]
purpose: "칭찬"
conflictActionDecision: ["장면의 실제 조건 확인","칭찬에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"제 계획이 좋았다고요? …한 번 더 말씀해 주시겠습니까?"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_17 — 회의체

```yaml
sceneID: "br_cat_daily_17"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"C1-P03 L15 행정부 결성 이후","firstOfferCandidate":"P03 L15 이후"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_17"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "steps"
cast: ["cat"]
purpose: "회의체"
conflictActionDecision: ["장면의 실제 조건 확인","회의체에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"마을 행정부에 회의를 좋아하는 분이 이렇게 많을 줄은 몰랐어요. 다들 안건을 직접 가져오십니다!"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_18 — 장식

```yaml
sceneID: "br_cat_daily_18"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"cat","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 생활 후보"
event: "daily_18"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 실제 station 이용 가능"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board2"
cast: ["cat"]
purpose: "장식"
conflictActionDecision: ["장면의 실제 조건 확인","장식에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"색종이는 보라색이 좋습니다. 이유요? 그냥 예쁘잖아요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "온천 등 실제 조건을 확정할 수 없으면 중립 일상으로 교체. 동일 세션에서 같은 주제 연속 노출 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_daily_19 — 회의를 만드는 회의

```yaml
sceneID: "br_cat_daily_19"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S5","anchor":"C2-P04","starCandidate":5,"starOwner":"cat","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 짧은 생활 컷; 방울 기존 두 소유 장면과 별개"
event: "daily_19"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND 지휘관과 안전한 생활 컷"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "board 또는 steps"
cast: ["narr","cat"]
purpose: "회의를 만드는 회의"
conflictActionDecision: ["회의 완료","결정된 실무 안건 없음","회의체 구성 자체가 목적이었다는 반전"]
lines: [{"who":"narr","text":"쪽지가 회의에 온 주민들을 배웅하고 만족스러운 얼굴로 종이를 정리했다."},{"who":"cat","text":"오늘 회의는 성공적이었습니다."},{"who":"narr","text":"비어 있는 안건 칸을 가리켰다."},{"who":"cat","text":"아, 오늘은 행정부에서 앞으로 무슨 회의를 열지 정하는 회의였거든요."},{"who":"cat","text":"첫 정기 회의는 다음 주로 잡았습니다. 다들 만장일치였어요."}]
cue: "본인은 전혀 농담하지 않음. 실제 일정 시스템 없음."
estimatedReadingSeconds: 13
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "시설·동료·현장 조건 불충족 시 생략 또는 기존 중립 원문. 늦은 해금 시 현재형 또는 명시적 회상. 신규 저장/점수 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_pair_newt_01 — 시간표와 공구

```yaml
sceneID: "br_cat_pair_newt_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"S3","anchor":"C1-P05 after newt join and existing guard","starCandidate":3,"starOwner":"cat","requiresActualCombatOwnership":true,"notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","Quality pass: independent multi-line optional scene reserved for growth. Only cat must meet proposed star/ownership; other resident keeps original NPC/ownership/presence guard; not mandatory story.","P04 최초 후보는 실제 영차 합류 전이므로 P05로 정합; 성급/현장/원문 가드 그대로. 총괄 교차 검수."]}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 교류; cat owner"
event: "pair_newt_01"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND joined(newt) AND 둘 다 현장 가능 AND 공동 안전 station"
requiredJoins: ["cat","newt"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 안전 지상; 열린 실제 작업 장소는 보조"
cast: ["cat","newt","narr"]
purpose: "시간표와 공구"
conflictActionDecision: ["시간 견적","현장 이동 시간 발견","서로 전문성 인정"]
lines: [{"who":"cat","text":"이 작업은 한 시간이면 끝나겠습니까?"},{"who":"newt","text":"그 정도면 되겠지. 공구를 가져오는 시간은 빼고 말일세."},{"who":"narr","text":"쪽지가 작업 순서를 다시 살펴본다."},{"who":"cat","text":"아. 그럼 공구를 미리 갖다 놓을게요."},{"who":"newt","text":"허허, 일할 줄 아는 양반이구먼!"},{"who":"cat","text":"그 말씀, 듣기 좋네요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 14
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "시설·동료·현장 조건 불충족 시 생략 또는 기존 중립 원문. 늦은 해금 시 현재형 또는 명시적 회상. 신규 저장/점수 없음."
crossReview: ["총괄","newt 작가","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_pair_newt_02 — 14시 영차

```yaml
sceneID: "br_cat_pair_newt_02"
placement: {"state":"draft","kind":"pair","role":"EXISTING_RESULT_HOOK","review":"cross_review_inherited_placement_first_pass","band":"RESULT","anchor":"after_both_eligible_and_existing_guard","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "cat"
status: "proposed"
runtimeMapping: "PAIR_LINES 기존 cat/newt 쌍 배열 위치 보존"
event: "pair_newt_02"
condition: "joined(cat) AND joined(newt) AND 실제 덱 양쪽 공개 s>=3 AND 기존 첫 매칭"
requiredJoins: ["cat","newt"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 전투 후 결과 교류"
cast: ["newt","cat"]
purpose: "14시 영차"
conflictActionDecision: ["장면의 실제 조건 확인","14시 영차에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"newt","text":"쪽지 양반, 오늘 일정표에 노래 한 소절 넣어 두게!"},{"who":"cat","text":"…「14시 영차」로 적어 두겠습니다. 참석 필수입니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "원문 보존 후보. 실제 강제 참석 없음. 영차 작가 후속 검수 필요."
crossReview: ["newt 작가","총괄"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "쪽지 양반, 오늘 일정표에 노래 한 소절 넣어 두게! / …「14시 영차」로 적어 두겠습니다. 참석 필수입니다."
```

### br_cat_progress_01 — 와장창의 새벽

```yaml
sceneID: "br_cat_progress_01"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C1-P03 L20 dawn1_3 이후","phaseFloorCandidate":"C1-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R","firstOfferCandidate":"P03 L20 이후"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_01"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(dawn1_3)"
requiredJoins: ["cat"]
requiredSeen: ["dawn1_3"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "와장창의 새벽"
conflictActionDecision: ["장면의 실제 조건 확인","와장창의 새벽에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"narr","text":"쪽지가 마을 배치도를 펼친다. 주민들의 의견으로 수정 표시가 가득하다."},{"who":"cat","text":"처음 계획했던 것과 많이 달라졌네요."},{"who":"narr","text":"쪽지가 광장의 집들과 주민들을 바라본다."},{"who":"cat","text":"그래도 지금 모습이 훨씬 좋습니다."},{"who":"narr","text":"쪽지가 배치도의 날짜를 고쳐 적는다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_02 — 이름이 남은 숲

```yaml
sceneID: "br_cat_progress_02"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"p04_scene_craft_user_direction","anchor":"c02p03_memorial","phaseFloorCandidate":"C2-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","P04 story anchor/craft; original runtime guard retained until migration."],"flowCandidate":"I"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_02"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(c02p03_memorial)"
requiredJoins: ["cat"]
requiredSeen: ["c02p03_memorial"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "이름이 남은 숲"
conflictActionDecision: ["장면의 실제 조건 확인","이름이 남은 숲에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"명부에 빈칸이 생겼습니다. …빈칸이라고 해서 아무도 없는 건 아니니까요. 발견 장소부터 남기겠습니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_03 — 멈춘 발전소

```yaml
sceneID: "br_cat_progress_03"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"dawn1_5","phaseFloorCandidate":"C1-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_03"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(dawn1_5)"
requiredJoins: ["cat"]
requiredSeen: ["dawn1_5"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "멈춘 발전소"
conflictActionDecision: ["장면의 실제 조건 확인","멈춘 발전소에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"발전소가 멈췄네요. 이제 끝난 일을 억지로 다시 시작할 필요는 없겠어요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_04 — 빈 탈 이후

```yaml
sceneID: "br_cat_progress_04"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending1","phaseFloorCandidate":"C1-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"H"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_04"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(ending1)"
requiredJoins: ["cat"]
requiredSeen: ["ending1"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "빈 탈 이후"
conflictActionDecision: ["장면의 실제 조건 확인","빈 탈 이후에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"끝났다고 하기엔 아직 모르는 게 너무 많습니다. 확인할 일부터 하나씩 정리하죠."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_05 — 사고 단서

```yaml
sceneID: "br_cat_progress_05"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C2-P01 해당 단서 확인","phaseFloorCandidate":"C2-P01","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_05"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND C2-P01 해당 단서 실제 공개 완료"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "사고 단서"
conflictActionDecision: ["장면의 실제 조건 확인","사고 단서에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"아직 모르는 게 많네요. 확인된 것만 적어 두겠습니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_06 — 송신탑의 딸깍

```yaml
sceneID: "br_cat_progress_06"
placement: {"state":"draft","kind":"progress","role":"MAIN_INSERT_CANDIDATE","review":"selected_body_or_excerpt_review","anchor":"deulkkak","phaseFloorCandidate":"C2-P05","flowCandidate":"I"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_06"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(deulkkak)"
requiredJoins: ["cat"]
requiredSeen: ["deulkkak"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "송신탑의 딸깍"
conflictActionDecision: ["장면의 실제 조건 확인","송신탑의 딸깍에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"계속 기다리라는 방송이 왜 이어졌는지 이제 조금 알겠어요. 기다리는 사람이 있다는 이유만으로 계속 기다리게 할 순 없죠."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 8
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_07 — 마지막 줄

```yaml
sceneID: "br_cat_progress_07"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"deulkkak","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_07"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(deulkkak)"
requiredJoins: ["cat"]
requiredSeen: ["deulkkak"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "별도 실종 기록에서 지휘관 확인"
conflictActionDecision: ["장면의 실제 조건 확인","별도 실종 기록 확인에 대한 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"실종 기록에 있던 안전요원이 지휘관님이었다니요. 이제야 찾았네요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_08 — 발전소 기록

```yaml
sceneID: "br_cat_progress_08"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C2-P05 사고 인과 공개","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_08"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND C2-P05 사고 인과 실제 공개 완료"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "발전소 기록"
conflictActionDecision: ["장면의 실제 조건 확인","발전소 기록에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"발전소 점검이 축제 뒤로 미뤄졌다는 기록이 나왔습니다. 이제 확인된 사실부터 남기죠."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 6
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_09 — 촌장의 이야기

```yaml
sceneID: "br_cat_progress_09"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"chief56","phaseFloorCandidate":"C2-P06","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_09"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(chief56)"
requiredJoins: ["cat"]
requiredSeen: ["chief56"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "촌장의 이야기"
conflictActionDecision: ["장면의 실제 조건 확인","촌장의 이야기에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"촌장님이 직접 그날 밤 이야기를 해 주셨네요. 이제는 누구도 같은 이유로 기다리게 하지 않겠습니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_progress_10 — 폐장 이후

```yaml
sceneID: "br_cat_progress_10"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 메인 SCENES 변경 없음"
event: "progress_10"
condition: "joined(cat) AND 현장 가능 AND NOT alarm AND isSeen(ending2)"
requiredJoins: ["cat"]
requiredSeen: ["ending2"]
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "광장 board/board2 또는 실제 안전한 지상 자리"
cast: ["cat"]
purpose: "폐장 이후"
conflictActionDecision: ["장면의 실제 조건 확인","폐장 이후에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"이제 폐장입니다. 내일은 주민들이 원하는 일을 먼저 물어봐야겠어요. 저도 하고 싶은 일이 많거든요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "해당 메인 장면을 실제 본 경우만. 늦은 해금은 회상형 또는 최신 진행 반응만 선별; 개인 인연 고백을 선행 전제하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_combat_call — 호출 확인

```yaml
sceneID: "br_cat_combat_call"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "MATE_LINES.cat.call"
event: "combat_call"
condition: "joined(cat) AND 실제 최초 호출/신호 대사 조건"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "호출 확인"
conflictActionDecision: ["장면의 실제 조건 확인","호출 확인에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"호출 확인했습니다. 일정 비워 두겠습니다. …제 일정 원래 비었죠."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 5
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "호출 확인했습니다. 일정 비워 두겠습니다. …제 일정 원래 비었죠."
```

### br_cat_combat_star5 — 5성

```yaml
sceneID: "br_cat_combat_star5"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing star5 line separate from candidate optional star reserve; do not double-notify."]}
owner: "cat"
status: "proposed"
runtimeMapping: "MATE_LINES.cat.star5"
event: "combat_star5"
condition: "joined(cat) AND 실제 stepUp의 star5"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "5성"
conflictActionDecision: ["장면의 실제 조건 확인","5성에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"손발이 맞는다는 게 이런 거군요. 메모해 두겠습니다. 굵게."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "손발이 맞는다는 게 이런 거군요. 메모해 두겠습니다. 굵게."
```

### br_cat_combat_lead — 대장 출격

```yaml
sceneID: "br_cat_combat_lead"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 대장 출격 후보"
event: "combat_lead"
condition: "joined(cat) AND 실제 일반/원정 대장 cat"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "대장 출격"
conflictActionDecision: ["장면의 실제 조건 확인","대장 출격에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"마을 행정부와 출격 계획을 검토했습니다. 준비는 끝났습니다!"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_combat_paper — 손실 감소

```yaml
sceneID: "br_cat_combat_paper"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 결과형 후보; kitLoss cause gate"
event: "combat_paper"
condition: "joined(cat) AND 실제 게이트 손실 감소 확인 가능할 때만"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "손실 감소"
conflictActionDecision: ["장면의 실제 조건 확인","손실 감소에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"역시 행정부에서 미리 검토한 위험 구간이 도움이 됐군요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_combat_skill — 일정 당기기

```yaml
sceneID: "br_cat_combat_skill"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "HEROES.cat.line / skill; 기존 컷인·아이콘 유지"
event: "combat_skill"
condition: "joined(cat) AND 실제 paper 이벤트 AND 덧셈 칸 증가 확인; 일반/원정"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "일정 당기기"
conflictActionDecision: ["장면의 실제 조건 확인","일정 당기기에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"사전 준비 회의에서 검토한 대로입니다. 다음 구간, 준비 완료!"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "결재 났습니다. 바로 진행하겠습니다."
```

### br_cat_combat_sup — 지원 출격

```yaml
sceneID: "br_cat_combat_sup"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "PETS.cat.line"
event: "combat_sup"
condition: "joined(cat) AND 실제 지원 편성 또는 wide proc"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "지원 출격"
conflictActionDecision: ["장면의 실제 조건 확인","지원 출격에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"양옆 커버, 들어갑니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "양옆 커버, 들어갑니다."
```

### br_cat_combat_win — 승리

```yaml
sceneID: "br_cat_combat_win"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "WIN_LINES.cat"
event: "combat_win"
condition: "joined(cat) AND 기존 승리 AND 공개 인연 s>=4 등 원래 조건"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "승리"
conflictActionDecision: ["장면의 실제 조건 확인","승리에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"우리의 사전 준비 회의가 정확했군요! 실제 결과도 빠짐없이 기록하겠습니다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "보고서: 사상자 없음. …이번엔 사실입니다."
```

### br_cat_combat_lose — 패배

```yaml
sceneID: "br_cat_combat_lose"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 결과 후보"
event: "combat_lose"
condition: "joined(cat) AND 실제 패배 AND cat 대장/지원 참여"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "패배"
conflictActionDecision: ["장면의 실제 조건 확인","패배에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"행정부와 다시 검토하겠습니다. 어디서 계획이 어긋났는지부터요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_combat_level — 대장 성장

```yaml
sceneID: "br_cat_combat_level"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 육성 후보"
event: "combat_level"
condition: "joined(cat) AND 실제 대장 레벨 상승"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "대장 성장"
conflictActionDecision: ["장면의 실제 조건 확인","대장 성장에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"다음 작전은 행정부 회의에서 좀 더 복잡한 계획도 다뤄 봐야겠어요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_combat_shout — 인연5 외침

```yaml
sceneID: "br_cat_combat_shout"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "SHOUT_LINES.cat"
event: "combat_shout"
condition: "joined(cat) AND 기존 공개 인연 s>=5 및 실제 출력 경로"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "인연5 외침"
conflictActionDecision: ["장면의 실제 조건 확인","인연5 외침에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"행정부 여러분이 준비한 작전입니다! 그대로 진행하시죠!"}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "결재 났습니다. 서명은 같이 하셨습니다!"
```

### br_cat_combat_raid — 직접 방어전

```yaml
sceneID: "br_cat_combat_raid"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 일반 방어전 대사 후보"
event: "combat_raid"
condition: "joined(cat) AND 실제 fixedFront AND 대장 cat"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "직접 방어전"
conflictActionDecision: ["장면의 실제 조건 확인","직접 방어전에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"행정부의 방어 준비 회의는 끝났습니다! 각 시설 상태 확인, 맡은 곳에 집중하세요."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 4
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_combat_return — 귀환

```yaml
sceneID: "br_cat_combat_return"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "cat"
status: "proposed"
runtimeMapping: "신규 귀환 후보"
event: "combat_return"
condition: "joined(cat) AND 실제 정산 완료 AND 참여 cat"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 카드/결과/동료 숙소; 판 중 신규 텍스트 금지"
cast: ["cat"]
purpose: "귀환"
conflictActionDecision: ["장면의 실제 조건 확인","귀환에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"cat","text":"돌아왔네요. 행정부 여러분께 결과를 전하고 밥부터 먹읍시다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 3
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "기존 출력 경로만 사용하거나 구현 HOLD. 효과 미확인·대상 부재 시 생략. 고정 방어전에서 게이트/지원 효과를 주장하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
```

### br_cat_fire — 불꽃

```yaml
sceneID: "br_cat_fire"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing ending selection preserved."]}
owner: "cat"
status: "proposed"
runtimeMapping: "FIRE_LINES.cat 원문 보존"
event: "fire"
condition: "기존 ending2 FIRE_LINES 선출 조건; 인연3+ 최고 동료 등 기존 로직"
requiredJoins: ["cat"]
requiredSeen: []
cycleLStars: "전체 회차; 기존 소유/진행 조건 유지"
location: "기존 엔딩 불꽃 장면"
cast: ["narr"]
purpose: "불꽃"
conflictActionDecision: ["장면의 실제 조건 확인","불꽃에 해당하는 행동과 반응","새 정보/보상/규칙 없이 마무리"]
lines: [{"who":"narr","text":"밤. 진짜 불꽃놀이. 쪽지가 메모장을 덮는다. 「오늘 할 일: 불꽃 보기.」 지휘관 옆에서 끝까지 본다."}]
cue: "기존 초상·지문 우선; 표정/소품/공동 동작은 구현 HOLD"
estimatedReadingSeconds: 7
skipReplay: "스킵 허용; 다시보기 읽기 전용; 지급/인연/정산 중복 없음"
variants: "두 엔딩·선출 조건 보존. 인연5 열람 필수로 만들지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","assets/story.js"]
originalLine: "밤. 진짜 불꽃놀이. 쪽지가 메모장을 덮는다. 「오늘 할 일: 불꽃 보기.」 지휘관 옆에서 끝까지 본다."
```

### br_cat_sortie — L45 출격 전 — 제가 직접 가겠습니다

```yaml
sceneID: "br_cat_sortie"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"plan_anchor_review","anchor":"C1-P03 L10 출격 전","notes":["Existing join_cat preparation beats separated from victory; ownership stays at L10 victory."],"flowCandidate":"M"}
owner: "cat"
status: "proposed"
runtimeMapping: "L45 card; no ownership or reward"
event: "sortie"
condition: "C1-P03 L10 출격 전; 전투 소유 독립"
requiredJoins: []
requiredSeen: []
cycleLStars: "C1-P03 L10 출격 전"
location: "마을 트럭 앞"
cast: ["narr","cat","mungchi"]
purpose: "L45 수송 작전 출격 준비"
lines: [{"who":"narr","text":"출격 준비를 하는데 쪽지가 두꺼운 서류철을 안고 왔다."},{"who":"cat","text":"오늘은 저도 함께 가겠습니다!"},{"who":"mungchi","text":"어? 오늘은 마을에 안 있어도 돼?"},{"who":"cat","text":"어제도 지도를 세 번이나 수정했거든요."},{"who":"cat","text":"제가 직접 가서 길을 안내하는 게 빠르겠습니다."},{"who":"cat","text":"오늘 가져올 물자와 이동 경로도 정리해 뒀습니다."},{"who":"cat","text":"가면서 설명드릴게요."},{"who":"mungchi","text":"몇 장인데?"},{"who":"cat","text":"열두 장밖에 안 됩니다!"},{"who":"mungchi","text":"……출발할 때까지 다 읽을 수 있을까?"}]
cue: "기존 join_cat 출격 전 연출 유지"
estimatedReadingSeconds: 21
skipReplay: "스킵 허용; 읽기 독립; 소유·보상 없음"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["SCENARIO.md","assets/story.js"]
```

## D. 교차 검수 및 선별
- 방울 소유 br_penguin_pair_cat_01: 공개 점심 항목 오해, 쪽지의 깍듯한 설명과 항목 보완이 자연스럽다. PASS(쪽지 관점); 사적 엿보기 원문은 채택 제외.
- 방울 소유 br_penguin_pair_cat_02: 날짜·핵심 정보를 먼저 전달하는 공지 개선, 쪽지가 방울의 전달 능력을 인정하는 장면. PASS(쪽지 관점), 둘 다 합류·현장·공동 station 조건. 원고 수정/중복 없음.
- 영차 cat 소유 교류 2개(신규 1, 원문 1); 영차 작가 검수 HOLD. tape5 전 사고 인과 금지. 이슬 소유 차/메모 교류는 기존 PAIR_LINES의 차와 메모 의미 보존; 이슬 작가 검수 HOLD, 중복 원고 없음.
- 와장창·안전모·운영 무전·chief56/두 엔딩은 총괄 소유. deulkkak 전 운영 무전 정체, deulkkak 전 지휘관 정체, tape5 전 점검 지연 전체 인과 금지. 인연4/5·camp3 need dawn1_3 유지, 고백을 이동한 인연3에도 동일 공개 가드 추가 후보. 인연3 자체 설명으로 선행 사건 세부 기억 불필요; 알고 있던 인원의 수/점검 지연 구체 정보 추가 금지.
- 원문 보존: join_cat 핵심 반응, 호출, 5성, 영차 기존 pair, FIRE_LINES, 기존 온천(개방 확인), 캠프 질문/답/순서/big. 교정: WIN 무손실 단정, BOND 각 단계, 공개 게시판/일상, CAMP 응답. 신규: 발견/정착, 인연 확장, 코미디 생활/진행/결과 후보. 폐기: 업무 능력 자체를 실패 개그로 만드는 안, 모든 인연을 휴식으로 만드는 안, 사적 메모 엿보기.
- 회의를 만드는 회의: 회의체 구성 자체가 실제 목적이므로 단순히 결론 없는 회의를 반복하는 인물은 아님. 놀이에서만 과잉 기획을 코미디로 쓰고 실제 위기에서 절차가 구조를 방해하는 모습 금지. 마을 행정부는 여러 주민이 자발적으로 운영을 돕는 생활상/대사 설정이며, 행정부 회의의 사전 준비가 성공했음을 전투 카드·실제 결과에서 강조. 정식 건물/고정 인원/새 직책/스탯 효과 없음. 정착 장면 미열람에도 행정부 언급 자체가 운영 모임임을 이해할 수 있어야 함. 실제 피해 감소/게이트 개선/시설 강화는 각각의 실제 결과 조건 확인 또는 중립 문구로 대체. 후속 개편 작업판 X-E7(제안) 참조.
- BR4 통합: 확장/compact 중 하나, 같은 종이비행기/배식/소풍/회의 개그 연속 노출 방지. 인연2/5 수첩의 회수, 인연3/5 회의의 의미 변화, 4의 소풍·비행기 병합을 우선. 인연1과 일상/전투/FIRE_LINES 등 다른 블록 유지. 개인 소품/표정/공동 컷은 BR5/7/10 UX·엔진 HOLD; 실물 재화/신규 시설/일정 기능 아님. 기존 인연·점수·정산·보상·세계관·버전 유지.
## E. 자체 문서 검수
기계 검사: sceneID 고유, owner cat, 공개 가드 필수 블록, 지휘관 새 발화 없음, 두 답과 big 유지, 인연 fallback/originalLine 보유, 외부 계정 멘션 없음. 수동 편집 검수: 각 인연의 사건/행동/관계 변화, 개그와 실전 분리, 배경 설명, 타 캐릭터 소유권과 현행 능력 불일치 방지. 독립 통합 검수 및 실제 UI/전투는 미실행(HOLD); 이 문서는 제품 구현/출시 승인 아님.

## BG3 도트 제작용 장비 외형 참조

[쪽지 장비 SD 원화](../../../art-concepts/bg3-sd-roster-v2/weapons/06-jjokji.png) · [공통 장비 참조표](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md). 장식 없는 나무 석궁. 서사 원문·기존 공개 조건·[CD-HR2](../../combat-design/CD-HR2-HERO-REWORK.md) 전투 규칙을 변경하지 않는다.

## BG3 도트 제작용 캐릭터 SD 원화

[쪽지 SD 제작 입력·승인 범위](../../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#cat) · [승인 투명 원화](../../../art-concepts/br-character/cat/cat-fullbody-v14-transparent.png) · [기본형](../../../art-concepts/bg3-sd-roster-v2/heroes/cat/basic-v05-facefit.png) · [전용 장비](../../../art-concepts/bg3-sd-roster-v2/heroes/cat/gear-crossbow-v05.png) · [전투형](../../../art-concepts/bg3-sd-roster-v2/heroes/cat/combat-v05-facefit.png). SD 원화 참조이며 설정·제품 연결은 그대로 유지한다.

## BG3 전투 도트 제작 참조

[쪽지의 기본 정면·공격 정면·후면 8프레임](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md#영웅-cat). **이 세트가 최신 SD 정본이자 도트화 단일 입력**이다. 기존 SD 항목은 과거 이력 또는 다른 용도 참고이며 이 도트화에 대입하지 않는다. 활대가 양어깨 바깥으로 보이게 올린다. 발사 이펙트나 화살은 원본에 굽지 않는다. 석궁을 든 [정면 도트](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/cat/front-action.png)의 머리·얼굴이 도트 외형 정본이다. SD 및 투명 원화 정본은 그대로다. 전투 판정·서사·해금·제품 적용 상태는 변경하지 않는다.

## 본편 캐릭터성·코미디 운용 (2026-12-20 사용자 방향)

공통 규칙은 [WRITING-GUIDE](../WRITING-GUIDE.md#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향). 핵심 한두 가지만 남기고, 나머지 아이디어·장면 후보는 [보관 플롯](../COMEDY-PLOT-BACKLOG.md)에 둔다. 아래 대사는 방향 예시이며 확정 원고가 아니다. 기존 승인 대사·인연·해금·공개 가드는 바꾸지 않는다.

**핵심:** 본인은 진지한데 무엇이든 회의를 열려고 해서 웃긴 기획팀 출신.

- C01은 기존 세 장면(C1-P03 EP3 ‘회의를 검토하는 회의’, EP4 “남는 시간에 회의를…”, ending1)으로 충분하다. C02에서는 같은 버릇이 처음으로 도움이 된다(“잠깐만요. 들어간다는 데만 합의됐잖아요.” → 실제 쟁점 하나). 한 줄로 열고 쟁점은 하나만, 위기 중에 길게 끌지 않는다.
- **보조 버릇:** 동료의 헛소리까지 회의록에 적는다(“방금 발언도 기록하겠습니다.”). C01에서는 적는 행동만 보이고, C2-P05에서 ‘사상자 없음’을 인정한 뒤 ‘이번에는 빠짐없이 적는다’로 회수한다. P05 공개를 앞당기지 않는다.

> 본편 공개 위치: 위 발행 인연 3의 편집 메모에 남은 옛 P03 표기와 달리, 쪽지의 작성자 고백은 [C02 P05 무너진 도시](../../../lore/SCENARIO.md#c2-p05-무너진-도시--사상자-없음)다. 발행 인연의 대사와 가드는 바뀌지 않는다.

## 방어 화면 대사 (2026-12-22 사용자 요청)

옛 안내 이름(꼬마 도깨비·안전모)을 대신한다. 실행 위치는 `story.js`의 `RAID_LINES`. 합류 전에는 주민이 대신 말한다.

- **방어 시설:** “시설 배치 건으로 회의를… 아, 지휘관님만 오셨네요. 바로 정하시죠!”
- **침식 흔적:** “덩굴부터 걷고 판자를 대죠. 복구 회의는… 걷으면서 하겠습니다!”
- **복구 완료:** “복구 끝났습니다! 고친 자리도 빠짐없이 적어 두겠습니다.”
