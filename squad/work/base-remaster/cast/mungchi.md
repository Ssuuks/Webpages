# BR3 뭉치(mungchi) 독립 집필 원고

- 승인 기준: #149 머지 main 5a096769dca822b13d028a0299d726b119eb6a3c (2026-12-09 KST). 작업 시작 시 main HEAD와 동일.
- 문서 후보 / BR4 통합 편집 및 교차 검수 전. 제품 코드, 정본, 저장, 성·별·인연·보상, 버전 불변.
- 출처: 승인본 AGENTS.md, BASE-REMASTER.md §§2~3, CANON/TIMELINE/RELATIONSHIPS/WRITING-GUIDE, context/mungchi.md; CHARACTERS §3.1, SCENARIO §§0~3 및 두 엔딩, WORLD R7/R9/R10, STORY §§3~4/6/10. 실제 story.js, roster.js MATES/matesEarned, mates.js joinByProgress, bond.js, chronicle.js를 대조.
- 모든 신규 대사·지문·소품은 현재 생활 연출 제안이며 새 과거/인물/사고 사실이 아니다. 아래 조건식과 ID는 문서 manifest 후보이지 현재 실행되는 코드가 아니다.

## A. 인물의 목소리 및 공개 잠금

29세 성인 여성, 운영, 퍼레이드 진행 요원→경비대 대장. 귤빛 단발·장교 모자·노랑 스카프·확성기. 목소리는 부대 최강, 용기는 연습 중. 겁날수록 목소리가 커지지만 도망가지는 않는다. 문장을 짧게 끊고 안내 방송처럼 앞말을 던진 뒤 작은 실수를 인정한다. 모든 줄에 느낌표나 '지휘관!'을 붙이지 않는다. 대사는 상황과 행동의 인과가 성립하고 실제 사람이 말할 법한 문장이어야 한다. 감정을 설명하기 위해 뜻 모호한 비유나 억지 말장난을 사용하지 않는다. 첫 독해로 행동의 이유와 상대에게 원하는 바가 전달되는지 확인한다. 농담은 자신에게 향하고 구조 대상/상실을 희화화하지 않는다. 평상시 행동은 줄 정리, 소품 확인, 작은 음량 시험, 사람을 기다리는 일; 보리의 치료·방울의 통신·짤랑의 거래를 대신하지 않는다.

편집자 전용 사실(플레이어 표시 금지): 하루의 부탁으로 사람들을 이끌어 살렸지만 하루를 두고 왔다. 구한 인원수는 모른다. confession 이전에는 평범한 옛 직업만, 하루 이름·약속·탈출/구체 사고·생사 언급 금지. confession 이후에도 사고 인과는 tape5, 지휘관 정체는 lastline, 촌장 공개 자인은 chief56, 마지막 배웅/아침은 ending2까지 잠근다. 41명과 하루를 합산하지 않고 지휘관 실명/새 대사/하루의 새 얼굴과 대사를 만들지 않는다. 친밀도는 우정·신뢰. 인연4/5와 캠프3은 기존 need:confession 유지; 선행 점수만으로 열지 않는다.

감정 곡선: L1 이미 지휘관을 깨운 사람 → L2 구조받은 사람 곁에 스스로 선다 → 일상 점검의 허세와 배려 → 방울에게 응답을 기다리는 법을 익힘 → L56 처음 이름을 말함 → 빈 탈을 인정하기 어렵지만 다음 길에 나섬 → 마지막 퍼레이드와 배웅 → 확성기를 내려놓고 일상을 이어 감. 발견은 프롤로그 재연 금지; 선택으로 소유 취소 없음. 전투 중 새로운 대화 없음.

## B. 기존 메인 장면 보존 계약 (총괄 소유, 편집 없음)

| 실제 ID | 보존 범위 |
|---|---|
| prologue | L1 승리 뒤 회상; 기존 첫 출격 즉시 시작과 '일어나!' 및 숫자부대 명명 유지 |
| raid_form | 실제 첫 수비대 생성, 기존 순서와 대사 유지 |
| join_puppy | 옛 동료 재회; 짤랑 담당, confession 전 하루 언급 금지 |
| confession | 1회차 L56 결과 뒤 기존 6줄 전체, 모닥불/무릎 확성기, 약속과 두고 온 일을 처음 공개 |
| ending1 | 빈 탈, 기존 뭉치 대사 및 원정대 결성; 원정/호출/지원 해금은 실제 계약 |
| prologue2 / lastline / chief56 / parade | 기존 축제/정체 공개/책임 자인/최종 차, 뭉치 기존 발화 보존 |
| tape6 / ending2 | 기존 하루 세 줄만 허용(녹음 포함), 41명 배웅 후 둘만의 퍼레이드·출구·폐장·불꽃 순서 유지 |

## C. 장면 원고 (YAML 집필 스키마)

각 블록은 독립 매핑. status=preserve는 원문 유지, correction은 교정 후보, proposed는 신규/확장 후보. 읽기 시간은 예상치이며 자동 진행 아님. 조건의 실제 API/복수 guard·신규 큐는 BR4/5 검토 사항. 연출 소품이 없으면 배치나 소비를 새로 요구하지 않으며 안전한 대체 또는 생략. 신규 장면은 사용자의 탭으로 진행한다.

### br_mungchi_discover

```yaml
sceneID: "br_mungchi_discover"
owner: "mungchi"
status: "proposed"
runtimeMapping: "BR4 검토 후 매핑; 현재 미구현"
event: "first_town_return_after_prologue_before_join"
condition: "seen(prologue) AND maxL=2 AND NOT joined(mungchi) AND 실제 첫 마을 복귀; 다음 출격 지연 금지"
requiredJoins: []
requiredSeen: ["prologue"]
cycleLStars: "1회차 L1 승리 뒤, L2 클리어 전; 별 무관"
location: "피난 캠프 입구"
cast: ["mungchi","cmd"]
purpose: "이미 만난 진행 요원을 동료 후보로 발견; 구조의 이유를 짧게 체험"
conflictActionDecision: ["돌아오는 사람을 맞이할 준비가 서툴다","확성기 줄을 펴고 대기선을 만든다","혼자 돌아온 사람을 곁에 두고 일행을 찾아 준다"]
lines: [{"who":"narr","text":"뭉치가 모래 위에 짧은 줄을 긋는다. 확성기 줄이 발에 엉킨다."},{"who":"mungchi","text":"자, 돌아오면 이쪽으로! 줄 맞춰서 천천히!"},{"who":"mungchi","text":"혼자 돌아온 사람은 내 옆에 서. 일행이 오면 같이 찾아보자."},{"who":"mungchi","text":"지휘관! 다음에도 네가 세고 내가 부를까?"},{"who":"narr","text":"뭉치가 확성기를 고쳐 멘다."}]
cue: "줄을 풀고 입구 쪽을 가리킨다; 과장된 미소 뒤 잠깐 주춤"
estimatedReadingSeconds: 13
skipReplay: "선택 컷, L2 카드 진입 즉시 허용; 읽기 전용 재생"
variants: "L1 결과 후 prologue가 먼저; 최초 실행/전투 중 금지. L2 이미 클리어/구형 저장/발견 누락이면 생략하고 join_mungchi 자체 완결. 미보유 뭉치의 서사 NPC만, 편성 UI나 획득 표시 아님"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js SCENES.prologue 127~137","chronicle.js firstSortie/recallDue","context/mungchi.md","BASE-REMASTER.md §2"]
```

### join_mungchi

```yaml
sceneID: "join_mungchi"
owner: "mungchi"
status: "proposed"
runtimeMapping: "기존 SCENES join_mungchi when.join; ID 및 기존 핵심 대사 보존, 결과 뒤 확장 후보"
event: "after_progress_join"
condition: "기존 when.join='mungchi' (sceneReached), 실제 소유; 신규 합류 결과 뒤; prologue 기존 순서 유지"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "실제 maxL>2, 정상 최초 1회차 L2 클리어; 복구/지연도 현재 소유 기준"
location: "피난 캠프, 실제 결과 뒤"
cast: ["mungchi","cmd","folk"]
purpose: "구조된 사람을 숫자가 아니라 함께할 사람으로 받아들이고 뭉치가 앞장을 선택"
conflictActionDecision: ["돌아온 사람 한 명이 줄 끝에서 망설인다","지휘관이 그 사람 몫까지 수를 센다","뭉치가 스스로 부대원 곁에 서기로 한다"]
lines: [{"who":"narr","text":"돌아온 사람 하나가 줄 끝에서 발을 멈춘다. 뭉치가 확성기를 든다."},{"who":"mungchi","text":"자, 이쪽으로! 어… 줄에 서기 싫으면 옆에 서도 돼!"},{"who":"narr","text":"지휘관이 줄 밖의 사람 쪽으로 손을 펴고, 숫자를 하나 더 센다."},{"who":"mungchi","text":"…아, 저 사람도 우리 부대구나."},{"who":"mungchi","text":"나도 같이 갈래! 무섭긴 한데, 길 잃은 사람들이 내 목소리를 듣고 찾아올 수 있잖아."},{"who":"mungchi","text":"봤지? 숫자는 거짓말 안 해. 이제 내가 앞장선다!"}]
cue: "확성기 내렸다 다시 들기; 줄 밖 사람의 손짓, 지휘관 고개 끄덕임"
estimatedReadingSeconds: 17
skipReplay: "기존 scene seen은 시작/스킵 포함; 지급과 별도. 지난 이야기 읽기 전용; 카드 확인은 별도 큐 요청"
variants: "발견 미시청에도 독립 성립. 장면 지연/복구로 특정 L2 구조 인원 단정 불가하면 첫 지문을 '캠프에 모인 사람 가운데 하나가 줄 끝에 선다.'로. 실제 병력 증감/추가 구조/지원 개방 의미 없음. 기존 보유자 강제 신규 카드 금지"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 139~141","roster.js MATES/matesEarned","mates.js joinByProgress","CHARACTERS.md §3.1","SCENARIO.md §2~3"]
```

### br_mungchi_settle

```yaml
sceneID: "br_mungchi_settle"
owner: "mungchi"
status: "proposed"
runtimeMapping: "신규 첫 정착 큐; 기존 town return/획득 확인을 분리하여 연결 요청"
event: "first_town_return_after_join"
condition: "joined(mungchi) AND seen(join_mungchi) AND town_open AND 신규 정착 큐 eligible AND 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["join_mungchi"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "열린 동료 숙소 앞 또는 캠프 광장"
cast: ["mungchi","cmd"]
purpose: "확성기와 점검으로 마을의 역할을 확보"
conflictActionDecision: ["정리할 자리가 아직 없다","점검 표시를 세우고 동료의 빈 자리를 남긴다","돌아올 때마다 맞이하겠다고 한다"]
lines: [{"who":"narr","text":"뭉치가 확성기를 바닥에 놓았다가 다시 집는다."},{"who":"mungchi","text":"여기 내 자리 맞지? 자, 점검은 아침에! 저녁에도!"},{"who":"mungchi","text":"…아니, 잠 잘 때는 안 할게."},{"who":"narr","text":"확성기 옆에 빈 자리 하나를 남겨 둔다."},{"who":"mungchi","text":"지휘관, 돌아올 때 여기로 와. 내가 제일 먼저 알아볼게!"}]
cue: "확성기 세워 두기, 손바닥으로 옆 자리 털기"
estimatedReadingSeconds: 13
skipReplay: "선택 컷; 획득 카드 확인/닫기와 분리, 지급 없음; 읽기 전용 회상만"
variants: "숙소 잠김/동선 차단이면 광장 안전 지점. 같은 정산 여러 합류는 기존 SCENES 순서 및 큐 우선순위; 과거 보유자는 신규 획득으로 취급하지 않음. 경보/부재 시 보류 또는 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["BASE-REMASTER.md §2","STORY.md §6 건물표","context/mungchi.md"]
```

### br_mungchi_bond_01

```yaml
sceneID: "br_mungchi_bond_01"
owner: "mungchi"
status: "preserve"
runtimeMapping: "BOND_LINES.mungchi[0] 그대로; 문서 매핑 ID"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=1 AND p>=0"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 인연 알림/숙소 화면; 지문 속 장소는 회상/제안"
cast: ["mungchi"]
purpose: "처음 함께 셈"
conflictActionDecision: ["신뢰의 거리","기존 대사로 손발 맞춤","강제 고백 없음"]
lines: [{"who":"mungchi","text":"지휘관! 인원 점검 같이 하자! …아, 둘이면 금방 끝나네. 하하."}]
cue: "손가락 둘 펴기"
estimatedReadingSeconds: 5
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 기존 공개 완료 저장은 새 알림 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond","context/mungchi.md"]
```

### br_mungchi_bond_02

```yaml
sceneID: "br_mungchi_bond_02"
owner: "mungchi"
status: "preserve"
runtimeMapping: "BOND_LINES.mungchi[1] 그대로; 문서 매핑 ID"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=2 AND p>=10"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 인연 알림/숙소 화면; 지문 속 장소는 회상/제안"
cast: ["mungchi"]
purpose: "역할 나누기"
conflictActionDecision: ["신뢰의 거리","기존 대사로 손발 맞춤","강제 고백 없음"]
lines: [{"who":"mungchi","text":"광장에서 확성기 연습 할 건데 같이 할래? 너는 숫자만 세. 내가 크게 외칠게!"}]
cue: "확성기 건네려다 되가져오기"
estimatedReadingSeconds: 5
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 기존 공개 완료 저장은 새 알림 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond","context/mungchi.md"]
```

### br_mungchi_bond_03

```yaml
sceneID: "br_mungchi_bond_03"
owner: "mungchi"
status: "preserve"
runtimeMapping: "BOND_LINES.mungchi[2] 그대로; 문서 매핑 ID"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=3 AND p>=30"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 인연 알림/숙소 화면; 지문 속 장소는 회상/제안"
cast: ["mungchi"]
purpose: "등을 맡김"
conflictActionDecision: ["신뢰의 거리","기존 대사로 손발 맞춤","강제 고백 없음"]
lines: [{"who":"mungchi","text":"트럭 위에서 보니까 길이 짧아 보여. 지휘관이 세어 주면 더 짧아."}]
cue: "트럭을 바라보다 어깨 힘 풀기"
estimatedReadingSeconds: 5
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 기존 공개 완료 저장은 새 알림 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond","context/mungchi.md"]
```

### br_mungchi_bond_04

```yaml
sceneID: "br_mungchi_bond_04"
owner: "mungchi"
status: "preserve"
runtimeMapping: "BOND_LINES.mungchi[3] 그대로; 문서 매핑 ID"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=4 AND p>=60 AND seen(confession)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 인연 알림/숙소 화면; 지문 속 장소는 회상/제안"
cast: ["mungchi"]
purpose: "고백 이후 이름을 말할 용기"
conflictActionDecision: ["신뢰의 거리","기존 대사로 손발 맞춤","강제 고백 없음"]
lines: [{"who":"mungchi","text":"하루 얘기, 처음 한 게 너라서 다행이야. 이제 그 이름 부르는 거 조금 덜 무서워."}]
cue: "확성기 끄고 낮은 목소리"
estimatedReadingSeconds: 5
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 기존 공개 완료 저장은 새 알림 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond","context/mungchi.md"]
```

### br_mungchi_bond_05

```yaml
sceneID: "br_mungchi_bond_05"
owner: "mungchi"
status: "preserve"
runtimeMapping: "BOND_LINES.mungchi[4] 그대로; 문서 매핑 ID"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=5 AND p>=100 AND seen(confession)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 인연 알림/숙소 화면; 지문 속 장소는 회상/제안"
cast: ["mungchi"]
purpose: "함께 끝내겠다는 약속"
conflictActionDecision: ["신뢰의 거리","기존 대사로 손발 맞춤","강제 고백 없음"]
lines: [{"who":"mungchi","text":"약속할게. 이번엔 안 도망가. 끝까지 같이 세. 마지막 한 명까지!"}]
cue: "옆에 나란히 서기"
estimatedReadingSeconds: 5
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 기존 공개 완료 저장은 새 알림 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond","context/mungchi.md"]
```

### br_mungchi_camp_01

```yaml
sceneID: "br_mungchi_camp_01"
owner: "mungchi"
status: "preserve"
runtimeMapping: "CAMP_LINES.mungchi[0] q/a/big=0 그대로; 문서 매핑 ID"
event: "camp_due"
condition: "joined(mungchi) AND campInfo.due AND campInfo.id=mungchi AND q=0"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>10 또는 1회차 완료; 출격 5회 주기 및 기존 q"
location: "모닥불"
cast: ["mungchi","cmd"]
purpose: "셈을 함께 하는 즐거움"
conflictActionDecision: ["뭉치의 질문","지휘관 기존 답 둘 중 선택","각 답에 기존 반응"]
lines: [{"who":"mungchi","text":"지휘관, 숫자 세는 거 좋아해? 난 사람 세는 게 제일 좋아."}]
cue: "별을 손가락으로 가리킴"
estimatedReadingSeconds: 12
skipReplay: "답 선택 전 닫아도 기존 due 유지; 선택 후 기존 answerCamp 한 번만, 다시보기 무보상"
variants: "q 순서/두 답/점수 유지. 기존 q 소진 시 추가 질문 없음; 고백 전 q=2 잠김"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 633~639","bond.js campOpen/campWho/campInfo/answerCamp"]
choices: [{"index":0,"answer":{"who":"cmd","text":"나도 좋아"},"reply":{"who":"mungchi","text":"역시! 그럼 오늘 밤엔 별도 같이 세자. 하나, 둘…"},"points":5},{"index":1,"answer":{"who":"cmd","text":"좀 지겨워"},"reply":{"who":"mungchi","text":"하하, 그럼 내가 셀게. 너는 마지막 숫자만 말해 줘."},"points":3}]
big: 0
```

### br_mungchi_camp_02

```yaml
sceneID: "br_mungchi_camp_02"
owner: "mungchi"
status: "preserve"
runtimeMapping: "CAMP_LINES.mungchi[1] q/a/big=0 그대로; 문서 매핑 ID"
event: "camp_due"
condition: "joined(mungchi) AND campInfo.due AND campInfo.id=mungchi AND q=1"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>10 또는 1회차 완료; 출격 5회 주기 및 기존 q"
location: "모닥불"
cast: ["mungchi","cmd"]
purpose: "허세 속 겁을 가볍게 드러냄"
conflictActionDecision: ["뭉치의 질문","지휘관 기존 답 둘 중 선택","각 답에 기존 반응"]
lines: [{"who":"mungchi","text":"확성기 없으면 내 목소리 작아 보여?"}]
cue: "확성기 스위치를 끔"
estimatedReadingSeconds: 12
skipReplay: "답 선택 전 닫아도 기존 due 유지; 선택 후 기존 answerCamp 한 번만, 다시보기 무보상"
variants: "q 순서/두 답/점수 유지. 기존 q 소진 시 추가 질문 없음; 고백 전 q=2 잠김"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 633~639","bond.js campOpen/campWho/campInfo/answerCamp"]
choices: [{"index":0,"answer":{"who":"cmd","text":"네 목소리는 원래 커"},"reply":{"who":"mungchi","text":"하하! 그치? 근데 사실 확성기는 용기 담는 통이야."},"points":5},{"index":1,"answer":{"who":"cmd","text":"조금 작아"},"reply":{"who":"mungchi","text":"…역시. 그럼 오늘부터 발성 연습한다! 아아아—"},"points":3}]
big: 0
```

### br_mungchi_camp_03

```yaml
sceneID: "br_mungchi_camp_03"
owner: "mungchi"
status: "preserve"
runtimeMapping: "CAMP_LINES.mungchi[2] q/a/big=0 그대로; 문서 매핑 ID"
event: "camp_due"
condition: "joined(mungchi) AND campInfo.due AND campInfo.id=mungchi AND q=2 AND seen(confession)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "maxL>10 또는 1회차 완료; 출격 5회 주기 및 기존 q"
location: "모닥불"
cast: ["mungchi","cmd"]
purpose: "고백 뒤 끝을 인정하는 두 태도"
conflictActionDecision: ["뭉치의 질문","지휘관 기존 답 둘 중 선택","각 답에 기존 반응"]
lines: [{"who":"mungchi","text":"지휘관, 끝나는 게 무서웠던 적 있어?"}]
cue: "확성기를 무릎에서 내려놓음"
estimatedReadingSeconds: 12
skipReplay: "답 선택 전 닫아도 기존 due 유지; 선택 후 기존 answerCamp 한 번만, 다시보기 무보상"
variants: "q 순서/두 답/점수 유지. 기존 q 소진 시 추가 질문 없음; 고백 전 q=2 잠김"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 633~639","bond.js campOpen/campWho/campInfo/answerCamp"]
choices: [{"index":0,"answer":{"who":"cmd","text":"끝내야 나갈 수 있어"},"reply":{"who":"mungchi","text":"…알아. 아는데, 그게 제일 어려워."},"points":5},{"index":1,"answer":{"who":"cmd","text":"안 끝나면 좋겠어"},"reply":{"who":"mungchi","text":"하하, 나도. 근데 그러면 아무도 집에 못 가."},"points":3}]
big: 0
```

### br_mungchi_daily_01

```yaml
sceneID: "br_mungchi_daily_01"
owner: "mungchi"
status: "preserve"
runtimeMapping: "PLAZA_LINES.mungchi[0] 보존; 광장 한 줄 0"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"광장 한가운데서 인원 점검 중! 하나, 둘… 비둘기도 세도 돼?"}]
cue: "비둘기 쪽 손가락"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_02

```yaml
sceneID: "br_mungchi_daily_02"
owner: "mungchi"
status: "preserve"
runtimeMapping: "PLAZA_LINES.mungchi[1] 보존; 광장 한 줄 1"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"확성기 건전지 갈았어! 이제 마을 끝까지 들려! …너무 들리나?"}]
cue: "스위치 토글"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_03

```yaml
sceneID: "br_mungchi_daily_03"
owner: "mungchi"
status: "preserve"
runtimeMapping: "PLAZA_LINES.mungchi[2] 보존; 광장 한 줄 2"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"오늘은 퍼레이드 노래 안 불러. …조금만 부를까."}]
cue: "작게 흥얼거림"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_04

```yaml
sceneID: "br_mungchi_daily_04"
owner: "mungchi"
status: "preserve"
runtimeMapping: "PLAZA_LINES.mungchi[3] 보존; 광장 한 줄 3"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi AND joined(puppy)"
requiredJoins: ["mungchi","puppy"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"짤랑이 또 내 옛날 사진 팔고 있어! 지휘관, 사지 마! …몇 장 남았대?"}]
cue: "모자 챙 가리기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "짤랑 미보유면 풀에서 제외. 타인의 실제 거래를 새로 실행하지 않음"
crossReview: ["총괄 (요청)","짤랑 (기존 상대 언급 검수 요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_05

```yaml
sceneID: "br_mungchi_daily_05"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"인원 점검! 어, 빨랫줄에 걸린 옷을 사람으로 셌네!"}]
cue: "빨랫줄 쪽을 보다가 손 내림"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_06

```yaml
sceneID: "br_mungchi_daily_06"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"확성기 끈 다시 묶었어. 뛰다가 떨어뜨리면 큰일이잖아!"}]
cue: "끈 매듭 확인"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_07

```yaml
sceneID: "br_mungchi_daily_07"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"자, 오른쪽을 보시면~ 앗, 내 오른쪽 말고 너희 오른쪽!"}]
cue: "맞은편 사람 기준으로 손을 바꿔 가리킴"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_08

```yaml
sceneID: "br_mungchi_daily_08"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"오늘은 소리 없이 집합 연습! …앗, 방금 내가 소리 질렀네."}]
cue: "손짓 후 입 가리기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_09

```yaml
sceneID: "br_mungchi_daily_09"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"모자 똑바로 썼어? 대장 같지? …바람에 날아가면 잡아 줘!"}]
cue: "모자 챙 누르기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_10

```yaml
sceneID: "br_mungchi_daily_10"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"바닥에 선 그었어. 줄 설 때 발끝만 맞추면 돼!"}]
cue: "바닥 선 손짓"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_11

```yaml
sceneID: "br_mungchi_daily_11"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"저녁 점검은 한 번만! …한 번 더 하면 안 돼?"}]
cue: "손가락 하나 펴고 망설임"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_12

```yaml
sceneID: "br_mungchi_daily_12"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"확성기 닦고 있어. 입 대는 데는 깨끗해야지!"}]
cue: "마른 천으로 닦기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_13

```yaml
sceneID: "br_mungchi_daily_13"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"물 좀 마실게. 아침부터 떠들었더니 목이 말라!"}]
cue: "물컵 들기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_14

```yaml
sceneID: "br_mungchi_daily_14"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"자, 오늘의 공연은 여기까지! 박수는 작게!"}]
cue: "두 손을 살짝 맞댐"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_15

```yaml
sceneID: "br_mungchi_daily_15"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"깃발이 펄럭이면 괜히 신나. 내가 먼저 흔들게!"}]
cue: "작은 깃발 손짓"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_16

```yaml
sceneID: "br_mungchi_daily_16"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"내 옆에 앉을 자리도 만들어 놨어. 지휘관, 쉬었다 가!"}]
cue: "옆 자리를 가리킴"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_17

```yaml
sceneID: "br_mungchi_daily_17"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"쉿, 쉬는 사람 있잖아. 오늘은 확성기 없이 점검할 거야!"}]
cue: "확성기를 끄고 조용히 걸음"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_18

```yaml
sceneID: "br_mungchi_daily_18"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"대장도 쉬는 시간은 있어야지! 나도 잠깐 앉을래."}]
cue: "물컵 옆에 앉기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_19

```yaml
sceneID: "br_mungchi_daily_19"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"오늘은 이름 먼저, 숫자는 그다음! 둘 다 잊으면 안 되지."}]
cue: "명부를 보는 흉내"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_daily_20

```yaml
sceneID: "br_mungchi_daily_20"
owner: "mungchi"
status: "proposed"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"지휘관! 여기 빈자리. 먼저 앉아. 오늘은 내가 서 있을게."}]
cue: "옆 자리 털어 주기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza","context/mungchi.md"]
```

### br_mungchi_pair_penguin_01

```yaml
sceneID: "br_mungchi_pair_penguin_01"
owner: "mungchi"
status: "proposed"
runtimeMapping: "신규 생활 pair station 후보; PAIR_LINES 기존 5쌍에 자동 삽입하지 않음"
event: "town_pair_signal_test"
condition: "joined(mungchi) AND joined(penguin) AND 둘 다 현장 가능 AND 안전한 공동 station 예약 가능 AND NOT alarm"
requiredJoins: ["mungchi","penguin"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 가장자리; 휴대 무전기, 무전탑 불필요"
cast: ["mungchi","penguin"]
purpose: "외치는 데 익숙한 뭉치가 상대의 응답을 듣는다"
conflictActionDecision: ["두 신호가 겹쳐 말이 묻힘","뭉치가 확성기를 끈다","방울의 응답이 끝날 때까지 기다림"]
lines: [{"who":"mungchi","text":"방울! 신호 시험! 하나, 둘, 하나, 둘!"},{"who":"penguin","text":"수신… 뭉치님, 제 말도 들려요? 오버!"},{"who":"mungchi","text":"앗, 잠깐. 내가 너무 컸다!"},{"who":"penguin","text":"수신 양호! 이제 잘 들려요. 오버!"},{"who":"mungchi","text":"좋아. 네가 끝나면 내가 부를게!"}]
cue: "확성기 스위치 내리기, 방울 무전기 버튼, 차례로 고개 끄덕임"
estimatedReadingSeconds: 12
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "방울 미보유/파견/경보/미도착 시 생략; 혼자서는 중립 독백 '오늘은 듣는 연습부터!'만 후보. 무전탑 없어도 휴대 무전기로 성립. 신규 pair와 독백은 보상 없음"
crossReview: ["방울 (상대 대사·행동 검수 요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md 뭉치–방울","CHARACTERS.md §3.1/방울","WRITING-GUIDE.md"]
```

### br_mungchi_pair_penguin_02

```yaml
sceneID: "br_mungchi_pair_penguin_02"
owner: "mungchi"
status: "proposed"
runtimeMapping: "신규 생활 pair station 후보, 후반 변형; 기존 PAIR_LINES 순서 불변"
event: "town_pair_reply_practice"
condition: "joined(mungchi) AND joined(penguin) AND seen(ending1) AND 둘 다 현장 가능 AND NOT alarm AND 공동 station 예약 가능"
requiredJoins: ["mungchi","penguin"]
requiredSeen: ["ending1"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "실제 열린 무전탑 앞; 잠김/동선 차단이면 광장"
cast: ["mungchi","penguin"]
purpose: "점검을 통제가 아닌 응답으로 바꿈"
conflictActionDecision: ["뭉치가 먼저 대답까지 대신하려 함","방울이 한 박자 기다리자고 제안","뭉치가 기다렸다 실제 응답에만 표시"]
lines: [{"who":"mungchi","text":"자, 점검! 방울, 수신 양호! …앗, 내가 네 대답까지 했네."},{"who":"penguin","text":"한 번만 기다려 주세요. 수신 양호! 오버!"},{"who":"narr","text":"뭉치가 빈 칸에 동그라미를 그린다."},{"who":"mungchi","text":"좋아! 이제 네 목소리 들었으니까 체크!"}]
cue: "종이 빈 칸, 무전기 들기, 응답 뒤 체크 표시"
estimatedReadingSeconds: 12
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "무전탑 잠김이면 휴대 무전기/광장; 상대 부재/경보 시 생략. 실제 호출·파견·명부·저장 상태를 조작하지 않음. 나비 합류 불필요"
crossReview: ["방울 (상대 대사·행동 검수 요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md 뭉치–방울","STORY.md §6 건물표","story.js ending1"]
```

### br_mungchi_progress_01

```yaml
sceneID: "br_mungchi_progress_01"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(raid_form) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["raid_form"]
cycleLStars: "첫 결성 이후 경보 해제된 안전한 마을; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "수비대의 차분한 점검"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"경보가 울린다고 다 뛰면 엉켜! 나부터 천천히, 하나씩!"}]
cue: "손바닥으로 진정"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "경보 중 강제 발화 금지; 기존 RAID_LINES 우선; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.raid_form","CANON.md"]
```

### br_mungchi_progress_02

```yaml
sceneID: "br_mungchi_progress_02"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(dawn1_1) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["dawn1_1"]
cycleLStars: "1회차 1장 새벽 이후; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "구조와 휴식"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"오늘은 노래 한 소절만! …아니, 듣고 싶은 사람만 들어."}]
cue: "손을 흔들다 내림"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "새벽 장면의 보리 과거/상실 수치 언급 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_1","CANON.md"]
```

### br_mungchi_progress_03

```yaml
sceneID: "br_mungchi_progress_03"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(dawn1_2) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["dawn1_2"]
cycleLStars: "1회차 2장 새벽 이후; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "응답의 중요성"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"대답이 늦으면 한 번 더 부르자. 내 목소리부터 줄이고!"}]
cue: "확성기 음량 낮춤"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "나비·방울의 동시 소유 전제 없음; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_2","CANON.md"]
```

### br_mungchi_progress_04

```yaml
sceneID: "br_mungchi_progress_04"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(dawn1_3) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["dawn1_3"]
cycleLStars: "1회차 3장 새벽 이후; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "확인되지 않은 정보를 단정하지 않기"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"명부에 확인 안 된 사람이 있으면 다시 찾아보자. 대충 적으면 안 돼!"}]
cue: "명부를 가리킴"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "쪽지의 과거/책임 대사 없음; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_3","CANON.md"]
```

### br_mungchi_progress_05

```yaml
sceneID: "br_mungchi_progress_05"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(dawn1_4) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["dawn1_4"]
cycleLStars: "1회차 4장 새벽 이후; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "이름과 응답으로 서로 확인"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"이름 부르면 손 들어 줘! 누가 대답 안 했는지 확인해야 하니까."}]
cue: "손을 들며 시범"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "추모비 마지막 줄/신원 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_4","CANON.md"]
```

### br_mungchi_progress_06

```yaml
sceneID: "br_mungchi_progress_06"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(dawn1_5) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["dawn1_5"]
cycleLStars: "1회차 5장 새벽 이후; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "허세와 조심"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"불빛 예쁘다고 너무 가까이 가지 마! …나도 여기서 볼래."}]
cue: "불빛에서 한 걸음 물러남"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "사고 인과/점검 연기 확정 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_5","CANON.md"]
```

### br_mungchi_progress_07

```yaml
sceneID: "br_mungchi_progress_07"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(confession) AND 마을에서 뭉치 현장 가능 AND NOT seen(ending1)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "1회차 L56 고백 이후, ending1 전; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "고백 뒤 두려움을 인정하고 동료에게 도움 요청"
conflictActionDecision: ["고백 이후 곰곰이를 마주할 두려움","지휘관에게 직접 도움 요청","생사나 결말 단정 없이 함께 가기로 한다"]
lines: [{"who":"mungchi","text":"하루 얘기 들어 줘서 고마워. 곰곰이를 만나러 갈 땐 내 옆에 있어 줘."}]
cue: "확성기를 내려놓고 지휘관을 바라봄"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "생사·부활·사고 전모 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.confession","CANON.md"]
```

### br_mungchi_progress_08

```yaml
sceneID: "br_mungchi_progress_08"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(ending1) AND 마을에서 뭉치 현장 가능 AND NOT seen(ending2)"
requiredJoins: ["mungchi"]
requiredSeen: ["ending1"]
cycleLStars: "1회차 엔딩 이후, ending2 전; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "빈 탈을 버리지 못하는 마음과 2회차 광장 배치 연결"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"이 탈, 광장에 걸어 둘래. …아직 버릴 수는 없겠어."}]
cue: "광장 쪽을 바라봄"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "prologue2의 광장 빈 탈 배치와 연결; 아직 작별하지 못한 감정 유지; 새 물건 상태 변경 금지"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.ending1","CANON.md"]
```

### br_mungchi_progress_09

```yaml
sceneID: "br_mungchi_progress_09"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(lastline) AND 마을에서 뭉치 현장 가능 AND NOT seen(ending2)"
requiredJoins: ["mungchi"]
requiredSeen: ["lastline"]
cycleLStars: "2회차 L40 정체 공개 이후, ending2 전; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "지휘관의 셈을 존중"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"지휘관, 네가 사람들 셀 때 난 곁에 있을게. 혼자 두지 않을 거야."}]
cue: "지휘관 옆에 섬"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "본명/촌장 공개 책임 선행 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.lastline","CANON.md"]
```

### br_mungchi_progress_10

```yaml
sceneID: "br_mungchi_progress_10"
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(ending2) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["ending2"]
cycleLStars: "2회차 엔딩 이후 또는 순찰·원정; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "끝을 일상으로 받아들임"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"자, 오늘 공연 끝! 내일은 내일 순서로! …이제 확성기 좀 쉬자."}]
cue: "확성기를 내려놓음"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "불꽃 및 폐장 장면 이후만; 새 메인 강제 재생 없음; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.ending2","CANON.md"]
```

### br_mungchi_call

```yaml
sceneID: "br_mungchi_call"
owner: "mungchi"
status: "preserve"
runtimeMapping: "기존 MATE_LINES.mungchi.call"
event: "call"
condition: "joined(mungchi) AND 기존 최초 신호 이벤트 실제 발생; 호출 해금/원정 경로 실제 API"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "호출·신호"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"불렀어? 당연히 가지! 확성기 챙겼어!"}]
cue: "확성기 챙김"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_star5

```yaml
sceneID: "br_mungchi_star5"
owner: "mungchi"
status: "preserve"
runtimeMapping: "기존 MATE_LINES.mungchi.star5"
event: "star5"
condition: "joined(mungchi) AND 기존 stepUp 5성 최초 이벤트"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "5성 손발"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"우리 이제 눈빛만 봐도 알지? …나 지금 무슨 생각 해? 배고파!"}]
cue: "배를 만짐"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_sortie

```yaml
sceneID: "br_mungchi_sortie"
owner: "mungchi"
status: "proposed"
runtimeMapping: "CHARACTERS.md §3.1 편성 견본; 출격 직전 카드 후보"
event: "sortie"
condition: "joined(mungchi) AND 실제 덱 대장=mungchi; 편성 확정, 전투 시작 전 선택 표시"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "출격"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"앞장은 내 자리지. 무섭냐고? 무섭지! 그러니까 크게 간다!"}]
cue: "모자 고쳐 쓰기"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_skill

```yaml
sceneID: "br_mungchi_skill"
owner: "mungchi"
status: "proposed"
runtimeMapping: "CHARACTERS.md §3.1 돌격 나팔 견본; 기존 아이콘 연출 밖에서만 후보"
event: "skill"
condition: "joined(mungchi) AND 실제 대장=mungchi; 기술 소개 또는 판 밖 컷인, 전투 캔버스 글 금지"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "돌격 나팔의 허세"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"전원 돌격! …나 말고 너희 먼저!"}]
cue: "확성기 아이콘"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "기존 기술 외침 표시 방식 유지, 신규 전투 글/인터럽트 금지"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_win

```yaml
sceneID: "br_mungchi_win"
owner: "mungchi"
status: "correction"
runtimeMapping: "WIN_LINES.mungchi 교정; 기존 s>=4 및 대장 승리"
event: "win"
condition: "joined(mungchi) AND 실제 뭉치 대장 승리 AND 공개 인연 s>=4 AND seen(confession)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "결과 중립화"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"이겼다! 지휘관, 남은 인원부터 확인하자. 흩어진 사람도 찾아야지!"}]
cue: "인원 확인을 위해 주변을 살핌"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "현행 winLine은 승리만, 무손실 아님. 기존 문구 '다 셌어! 한 명도 안 빠졌어. …이번엔 진짜로.'는 일반 승리에 폐기 후보. 별3 후보도 무손실 주장 금지. 동시 결과 후보는 1개만 선택"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_loss

```yaml
sceneID: "br_mungchi_loss"
owner: "mungchi"
status: "proposed"
runtimeMapping: "CHARACTERS.md §3.1 패배 견본; 캠페인/원정 결과 후보"
event: "loss"
condition: "joined(mungchi) AND 실제 뭉치 대장 패배, 결과 화면"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "패배/구조 의지"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"트럭 불 켜! 흩어진 애들 다 데리고 와. 다— 데리고 와!"}]
cue: "확성기 들고 트럭 가리킴"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_return

```yaml
sceneID: "br_mungchi_return"
owner: "mungchi"
status: "proposed"
runtimeMapping: "신규 마을 귀환 한 줄; 결과/마을 우선순위 요청"
event: "return"
condition: "joined(mungchi) AND 뭉치 실제 출격 참여 AND 해당 출격 정산 후 마을 귀환"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "휴식"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"자, 돌아왔어! 줄 풀고 물부터 마셔. 점검은 내가 할게!"}]
cue: "물컵 가리키기"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_three_stars

```yaml
sceneID: "br_mungchi_three_stars"
owner: "mungchi"
status: "correction"
runtimeMapping: "CHARACTERS.md 별 셋 견본 교정 후보; 결과 조건 신규 확인"
event: "three_stars"
condition: "joined(mungchi) AND 실제 캠페인 이번 정산 승리 AND 별3 AND 대장=mungchi; 올별 누적/무손실 아님"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "별3 성취"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"별 셋이다! 지휘관, 오늘은 우리 부대 자랑 좀 해도 되지?"}]
cue: "별 결과 표시 쪽 손짓"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_shout

```yaml
sceneID: "br_mungchi_shout"
owner: "mungchi"
status: "preserve"
runtimeMapping: "SHOUT_LINES.mungchi 기존 외침, 글은 판 밖/기존 표시 계약"
event: "shout"
condition: "joined(mungchi) AND 실제 대장=mungchi AND 공개 인연 s>=5 AND seen(confession) AND 기존 스킬 외침"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 호출/성장/편성/결과/마을 화면; 전투 캔버스 신규 글 없음"
cast: ["mungchi"]
purpose: "인연5 외침"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"다 같이 돌격! 이번엔 나도 맨 앞!"}]
cue: "기존 아이콘/컷인; 전투 글 추가 없음"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "기존 기술 외침 표시 방식 유지, 신규 전투 글/인터럽트 금지"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_raid

```yaml
sceneID: "br_mungchi_raid"
owner: "mungchi"
status: "preserve"
runtimeMapping: "RAID_LINES.sheet 보존; 총괄 소유 첫 행렬 별개"
event: "raid"
condition: "joined(mungchi) AND 실제 방어 시트 기존 호출 위치; 뭉치 소유 및 기존 표시 계약"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "기존 방어 시트"
cast: ["mungchi"]
purpose: "방어 의지(결과 보장 아님)"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"마을 문 앞이다! 한 명도 못 데려가!"}]
cue: "문 쪽 확성기"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CHARACTERS.md §3.1/§5","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_fire

```yaml
sceneID: "br_mungchi_fire"
owner: "mungchi"
status: "preserve"
runtimeMapping: "FIRE_LINES.mungchi 기존 문장 그대로; ending2 fire 대체 지문"
event: "ending2_fire"
condition: "joined(mungchi) AND 2회차 ending2의 fire 지문에 도달 AND 기존 fireLine이 mungchi 선택 (최고 공개 인연 s>=3)"
requiredJoins: ["mungchi"]
requiredSeen: ["ending2"]
cycleLStars: "2회차 L60 엔딩 내부 후반; 이전 폐장/배웅 순서 완료"
location: "마을 불꽃놀이"
cast: ["mungchi","cmd"]
purpose: "확성기를 내려놓고 끝까지 함께 셈"
conflictActionDecision: ["끝이 두렵던 사람","소리 대신 나란히 앉아 셈","끝까지 본다"]
lines: [{"who":"narr","text":"밤. 진짜 불꽃놀이. 뭉치가 확성기를 내려놓고 지휘관 옆에 앉는다. 둘이 불꽃을 하나씩 센다. 이번에는 끝까지."}]
cue: "확성기 바닥, 나란히 앉은 실루엣; 기존 불꽃"
estimatedReadingSeconds: 7
skipReplay: "기존 ending2 스킵/지난 이야기 읽기 전용; 후일담 분기 아님"
variants: "다른 인연 최고 동료면 기존 FIRE_LINES 해당 동료; 없으면 기존 전체 부대 지문. ending2 seen만으로 실제 엔딩 후반 fire 순서를 생략하지 않음"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 306~322, 600~602","chronicle.js linesOf/fireLine","CANON.md"]
```

## D. 교차 집필 인계 (3개 공동 장면 참여 기준)

- 자체 소유 2개: br_mungchi_pair_penguin_01/02. 방울 담당에게 위 상대 발화, '오버!' 말투와 휴대 무전기/무전탑 조건을 교차 검수 요청. 아직 승인되지 않았다.
- 짤랑 소유 1개: 기존 PAIR_LINES[0] (ids=[mungchi,puppy]), 양쪽 덱 및 공개 인연 s>=3, 배열 첫 매치 유지. 짤랑 담당이 전체 대사를 보존/편집한다. 뭉치의 기존 응답은 '이번엔 공짜로 흔들 거야! …찍지 마!' 그대로 권장. 여기서는 새 공동 장면 ID나 전체 대사를 납품하지 않는다. 짤랑 담당의 사진/표 후보가 추가되면 동일하게 검수 요청: confession 전 하루 금지, ending1 전 마지막 표 책임 금지, 거래는 연출뿐. daily_04 기존 mate:puppy 유지. 사진 관련 신규 공동 장면은 짤랑만 집필.
- 총괄 검수: 지휘관은 무언 행동, 기존 모닥불 답 둘 외 신규 발화 없음. 하루/촌장/메인 사건은 직접 수정하지 않음. join의 구조 대상은 이름 없는 캠프 인물 연출; 수·보상·선택은 변화 없음.

## E. 집필 분류 및 통합 요청

| 분류 | 채택 기준 |
|---|---|
| 보존 | prologue, raid_form, confession 및 두 엔딩 전체; 기존 bond 5 / camp 3 / plaza 4 / call / star5 / shout / raid sheet / FIRE_LINES. 기존 PAIR_LINES[0] 상대 소유 |
| 교정 | WIN_LINES 일반 승리의 무손실 단정 폐기 후보. 별3 견본도 무손실 단정 제거; 실제 이번 결과 별3일 때만. 일반 WIN과 별3 후보는 중복 노출 금지 |
| 확장/신규 | discover, join 확장, settle; daily 신규 16, 방울 pair 2, progress 10, 편성·기술 소개·패배·귀환 후보. 선택 채택, 자동 추가 금지 |
| 제외 | 고백 전 하루 이름/구체 사고, 새 하루 목소리·얼굴, 새 과거/구조 인원 수, 인연 리셋, 별과 성 혼동, 수비대 실제 병력/시설/소비 변화, 전투 중 글 |

BR4 manifest 요청: 기존 ID/SCENES 배열 및 q/s 보존; 최초 발견은 선택적 표시, 합류는 실제 지급 결과 이후, 획득 확인과 seen 분리, 신규 정착은 첫 마을 복귀 시 안전한 큐. progress는 seen과 후속 장면 상태로 최신 공개 우선, 미구현 복수 guard는 BR4/5 요청; 현재 lineOpen은 단일 need/mate만 지원. 기존 plaza 위치/방문자 선택과 하루 1회 점수 불변. pair 2개는 현재 station 지원 및 예약/해제 계약을 UX/엔진과 검증 전 runtime에 넣지 않음. 호출은 신호, 성5는 star, 인연5는 s이며 서로 대체 불가. 390×844 사용자 탭, 장면 건너뛰기, 텍스트 큐 경합은 BR4/5/10. 원정·순찰에서는 메인 사건 신규 반복 없음.

## F. 검수 매트릭스

- L1 시작 무대사 → 승리 후 prologue → 선택 discovery(미시청 허용) → L2 실제 지급/기존 join → 별도 획득 확인 → 마을 정착. L2 패배/재도전/오래된 보유/재접속/스킵/재생에서 소유·보상·인연 변화 없음.
- maxL=2 미소유 discovery만 서사 NPC 가능; L2 이후 joined 기반. 다른 동료나 시설 조기 가정 없음. 방울 L14 전 pair 불가, ending1 전 무전탑 언급/행동 불가, 나비 별30 순서와 독립.
- confession 전 bond4/5와 camp3 잠김; p 선행 허용. confession seen은 시작/스킵 포함, 완독 가정 금지. after queue 순서 유지. ending1 전 빈 탈 단정 없음, lastline 전 정체 없음, tape5 전 사고 전체 인과 없음, chief56 전 공개 책임 없음, ending2 전 폐장 완료/아침 없음.
- WIN s>=4, SHOUT s>=5, 실제 대장/승리/별3/참여 조건 구별. 일반 승리 대사에서 무손실 보장 없음. 기존 fire 선택 및 fallback 유지, 두 엔딩의 메인 줄 수정 없음.
- 문서 단계 자체 점검: 기존 배열/게이트/소유·출처 대조, 각 ID 고유, 단일 파일. 상대 작가와 총괄 교차 검수 미확보. 제품 실행/브라우저/CI 테스트 미실행; 제품 PASS 주장하지 않음. BR 출시 게이트/DR 선행 유지.
