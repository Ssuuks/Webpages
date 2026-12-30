# BR3 모루(fox) 독립 시나리오 원고

> **2026-12-17 사용자 승인 — 전투 기본 공격 리워크(설계 정본, 제품 구현 전):** 기본 공격은 맨손 권투. 투사체 없는 근거리 직접 타격으로 중기관총처럼 빠른 연속 피격 리듬을 표현한다. 권투 선수의 초인적 신체 능력이며 총기나 날아가는 주먹을 새로 주지 않는다. 기존 치명타·필살기 유지. [CD-HR2 전투 스펙](../../combat-design/CD-HR2-HERO-REWORK.md)이 아래 과거 기본 공격 기술 및 전투 아트 요구와 충돌할 경우 우선한다. 인물의 과거·인연·대사·해금은 변경하지 않는다.

**#223 D02 행적 (작가 전용, 공개 가드 유지):** 현재 35/당시 32세. 휴게소 운영, 방문 실종자 가족에게 식사 대접. 대침식 뒤 휴게소에서 피난민 보호. 독립 수색단원/신규 비극 아님. [공통 연표](../TIMELINE.md) 참조. 인연 구조/ID/보상 불변.

- 2026-12-10 C1-P01 사용자 승인: 15레벨(5×3), 프롤로그 L1 전, 뭉치 L1/모루 L5/보리 L10 발견, L15 우락이 격파 뒤 마을·영구 성장·정착. 첫 방어 P02 이후. 기존 레벨 표기는 제품/이력이며 이 배치가 우선. 모든 마을 기반 장면은 공통 town_open(P01 정착 완료) 이후; 인연 5개 원문/조건/순번/보상 불변. 신규 플레이 기준, 기존 권리 회수 금지.

- 기준 main: 36f1856256ac870f1f2333cd7e195fbd8edd12ca (#149·#150·#152 머지 확인, 제품 v2.100.1).
- 사용자 2026-12-09 방향 승인(#153) 및 2026-12-10 리워크 승인 반영. 기존 52개 ID 유지; 인연3~5 및 관련 문장만 개정. 제품 코드, 정본, 저장, 보상·성·별·인연·경제·전투·버전 변경 없음.
- 출처: AGENTS, BASE-REMASTER, CANON/TIMELINE/RELATIONSHIPS/WRITING-GUIDE, context/fox, 승인 cast/mungchi; CHARACTERS §5.2/§8, SCENARIO §3, WORLD R2/R10, STORY; story.js, roster.js, core.js, mates.js, store.js, bond.js, chronicle.js, storyview.js, main.js, townworld.js.
- 아래 신규 생활 사건/소품/대사/guard는 집필 후보이고 현재 구현된 기능이 아니다. 핵심 세계관, 타인의 과거·속마음 및 메인 사건은 총괄 소유. 휴게소 단골 셔틀 기사. C2-P01 L15 승리 뒤 사람 얼굴을 보고 “달구 아저씨”로 알아본다. 보건소나 국밥집에서는 “기사님”도 자연스럽다. 기존 인연2에서는 인형 취향만 드러난다.

## A. 인물·연기·전투 정체성

35세 성인 여성, 공격형, 전직 권투 선수·고개 휴게소 주인. 짧은 모래빛 머리, 이마 붕대, 빨간 글러브, 소매 걷은 앞치마의 기존 외형 보존. 3년 전 사고 이후 실종자 가족들이 휴게소를 찾아올 때마다 무료로 국밥을 대접해 왔다. 3년 내내 같은 가족의 체류나 매일 무료 배식을 뜻하지 않는다. 마지막 경기에서는 스스로 수건을 던졌으며 그 이유는 두려움이었다(리워크 후 캠프3에서만 공개). 새 부상·가족 비극·선수 전적 추가 금지. 지휘관의 신규 발화, 직접 고백, 공식 연애 확정 및 성적 농담 금지. 사용자 승인에 따라 인연4의 접객 장난과 인연5의 공주님 안기에서 가벼운 설렘과 행동 반응을 허용. 본편에서의 반응·반복 장치·페어는 문서 끝 [본편 캐릭터성·코미디 운용](#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향) 절을 따른다.

**강한 자신을 좋아하고 그 힘을 동료에게 쓰는 누님.** 평소 무뚝뚝하고 느긋한 해요체, 긴급/전투 때 짧은 반말과 단호한 지시. 얼굴보다 턱과 어깨를 살피는 습관. 의외로 승부욕과 장난기가 있고, 작은 곰 인형을 좋아한다(사용자 승인 방향의 신규 생활 취향; 인형은 단일 연출 소품, 재화·시설 아님). 취향을 부끄러워하거나 근육을 개그 대상으로 삼지 않는다. 귀여운 프릴과 리본이 달린 메이드복도 스스로 즐겨 입는다(인연4의 연출; 영구 의상 시스템 아님). 기존 제품 원화의 체형을 유지하고 근육을 과장하지 않는다. 강적 앞에서 입꼬리가 올라가고, 좋은 기술을 보면 동료에게 감탄한다. 말로 위로하기보다 옆에 앉고, 지휘관에게도 장난을 걸고, 보리의 전문성 앞에서는 순순히 따른다. 나비의 원거리 재주를 인정한다. 영차와의 힘겨루기/휴식은 영차 소유라 여기서 별도 장면 작성하지 않는다.

관계: 압도적인 힘을 즐기는 동료 → 귀여운 취향을 당당히 공유 → 대련 내기를 함께 즐기는 친구 → 새로운 유니폼을 보여 주며 장난스러운 친근함 → 내기 회수와 뜻밖의 공주님 안기로 가까워진 관계. 과거 실패는 모닥불에서만 짧게 언급하고 인연을 치유·교정 구조로 만들지 않는다. 뭉치의 죄책감/자기희생 구조를 반복하지 않는다. 핵심 인물보다 가벼운 그늘 유지. 전투에서 호쾌하지만 전투광·무모한 돌진·피해 무시는 아니다.

참고 방향(사용자 검토 완료): 니카이도의 생활력과 우정, 노이의 강함과 친근함, 미르코의 전투 자신감, 마키의 갭 모에, 발사의 성숙한 판단력. 기존 IP 대사/외형/관계/장면 복제 없이 독자 캐릭터로 집필.

| 실제 능력 (roster.js 118~126, 252~256 / core.js) | 서사 및 UX 연기 후보 |
|---|---|
| 원투: 앞 8m 총알 피해 ×1.3~1.5(Lv1~5 기본) | 거리와 빈틈을 읽는 전직 선수. 주먹 자체의 추가 타격이라고 설명하지 않음. |
| 카운터: 기본 CD15초·3초, 접촉 좀비 3.5m 간격 밀침·1.2초 정지, 범위 내 보스 0.8초 비틀 | 가드 자세→접촉 받아치기→짧은 묵직한 충격. 독침/방어선 breach 등 예외(core 4422); 무적·전역 보호·실제 전원 생환 주장 금지. 보스 비틀은 시전 시 실제 범위 확인. |
| 지원 크리티컬: 지원 Lv1~10 기준 2~10% 확률 총알 2배, 보스 포함 | 동료에게 빈틈을 짚는 기술. 나비와 상호 전문성 인정; 신규 전용 시너지/수치 없음. |
| 기존 station train1/yard/lodgeBench (townworld.js 298) | 훈련·장난·휴식. 실제 사용 가능 station과 소유/현장/경보 가드; 신규 훈련 경제 없음. |

제품 안 새 전투 글 금지. 출격/보스 카드·결과·기존 스킬 컷인/표정 후보만. 카운터 시전과 실제 접촉 효과를 구별하고 보스 격노·승리 여부를 임의 생성하지 않는다. 기존 5성/호출/인연의 독립 조건 때문에 수건 고백을 조기에 드러내는 star5/승리 문구를 교정한다.

## B. 계약 및 편집 기준

- BR4 L5 휴게소 발견→같은 전투 승리 뒤 join_fox/Lv1·1성 지급→L15 정착. 기존 L3 지급은 제품 이력. 획득 확인·정착 열람은 소유와 독립. 첫 L1 전 프롤로그.
- 인연 [0,10,30,60,100], BOND_LINES.fox 기존 5개에는 need/mate 없음; 마지막 경기 공개는 캠프3만 유지. 인연3 소원 내기는 인연5에서 회수하되 별도 소원 상태·보상·열람 조건 추가 없음. join seen을 새 단계 게이트로 추가하지 않는다(기존 알림이 먼저 나오는 상황은 compact로 안전 처리). 1~2 확장/compact/원문 중 단일 표시, 개정 3~5는 확장/compact 중 단일 표시(구 originalLine은 이력 전용); s는 공개 단계, p 점수, q 모닥불 인덱스, t 광장 날짜. 새 보상·스킵/읽기 의무 없음.
- 모닥불 기존 q 순서/질문/답 선택 텍스트/ big=0 및 점수 5/3 유지. maxL>10 또는 1회차 완료, 5회 출격 주기. 광장은 P01 정착 완료 이후, 기존 방문·탭 1일 1회 보상. 기존 PAIR_LINES 첫 매치·양쪽 덱 및 s>=3; 신규 생활 교류는 별도 후보.
- 모든 신규 다인 생활 장면은 상대 소유 및 실제 현장 가능(파견 등 부재 시 생략), 안전 station, 비경보. 기존 결과 대사는 기존 실제 참여 조건. 보리/나비 교차 검수는 아직 미승인. 영차 owner에 교차 요청만.
- ending2 이후 신규 공개 시 회상형 또는 현재 상태 대체 사용; 과거 재생은 당시 장면으로 읽기 전용. 두 엔딩/41명 배웅/불꽃 선택 로직 보존. 실명·하루·사고 진실 선공개 없음.
- 지문은 신규 소품 존재를 확정하는 런타임 사실이 아니라 연출 후보. 아래 YAML 각 블록은 집필 manifest용, 제품 JSON 아님. estimatedReadingSeconds는 예상치이며 자동 진행 시간 아님.

## C. 장면 원고 (52개)

### br_fox_discover

```yaml
sceneID: "br_fox_discover"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 L5 pre","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"M","sceneCraftReview":"C1-P01_context_action_memory_user_approved"}
owner: "fox"
status: "proposed"
runtimeMapping: "L5 최초 카드 전 발견 컷; 구현 후속"
event: "before_C1_P01_L5_sortie"
condition: "C1-P01 L5 최초 카드 진입; 아직 미발견; 기존 전투 즉시 진행 가능"
requiredJoins: []
requiredSeen: []
cycleLStars: "C1-P01 L5 클리어 전"
location: "모래 고개 무너진 휴게소 문 밖"
cast: ["fox","cmd"]
purpose: "닫힌 문 너머에서도 침착하게 상황을 살피는 모루 발견"
conflictActionDecision: ["문 밖 잔해로 출입 차단","밖의 위험을 먼저 확인하도록 요청","안의 주민을 챙기며 기다림"]
lines: [{"who":"narr","text":"잔해가 휴게소 문을 막고 있었다."},{"who":"narr","text":"닫힌 문이 안쪽에서 쾅, 울렸다."},{"who":"narr","text":"“거기 사람 있어요? 문 앞에 뭐가 걸린 것 같은데.”"},{"who":"narr","text":"“밖에 위험한 게 있으면 먼저 처리해요.”"},{"who":"narr","text":"“안에 있는 사람들은 제가 챙길게요.”"},{"who":"narr","text":"발소리가 문 안쪽으로 멀어졌다."}]
cue: "닫힌 문·목소리; L5 전투로 바로 전환"
estimatedReadingSeconds: 13
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "발견 누락/복구/이미 보유 시 생략; join_fox 자체 완결. 별도 전투·구조 목표·시간 제한·보상 없음. 카드 전 컷인 미구현이면 합류 장면만."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js SCENES.join_fox 152~155","BASE-REMASTER.md §2","chronicle.js dueScenes"]
```

### join_fox

```yaml
sceneID: "join_fox"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 L5 post","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"I","sceneCraftReview":"C1-P01_context_action_memory_user_approved"}
owner: "fox"
status: "proposed"
runtimeMapping: "기존 SCENES.join_fox when.join fox 유지; 기존 결과 뒤 큐"
event: "after_C1_P01_L5_victory"
condition: "P01 L5 승리 AND joined(fox) AND NOT seen(join_fox); 발견 열람 비필수"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "C1-P01 L5 승리 뒤; 별 무관"
location: "무너진 휴게소"
cast: ["fox","cmd"]
purpose: "주민 보호와 자발적 동행"
conflictActionDecision: ["문이 열리고 좀비가 접근","권투 원투로 물리친 뒤 주민의 안전을 챙김","부대 목적 확인 뒤 자발적 동행"]
lines: [{"who":"narr","text":"문이 열리자 좀비가 밖으로 나온 사람에게 달려들었다."},{"who":"narr","text":"퍽, 퍽! 원투 한 번에 좀비가 나가떨어졌다."},{"who":"narr","text":"그 사람이 글러브를 벗어 다친 주민을 받쳤다."},{"who":"fox","text":"다들 괜찮아요? 이제 나와도 돼요!"},{"who":"narr","text":"문 안에서 사람들이 하나둘 나왔다."},{"who":"fox","text":"고마워요. 전 모루예요. 여기서 식당을 했어요."},{"who":"fox","text":"사고 뒤엔 가족을 찾는 분들이 쉬어 갔고요."},{"who":"fox","text":"아까처럼 달려드는 녀석이 있으면 제가 막았고요."},{"who":"fox","text":"주먹 쓰는 건 자신 있거든요."},{"who":"narr","text":"모루가 이쪽을 돌아봤다."},{"who":"fox","text":"다른 사람들도 구하러 다니는 거예요?"},{"who":"narr","text":"고개를 끄덕였다."},{"who":"fox","text":"그럼 저도 갈게요."},{"who":"fox","text":"싸우는 것도, 사람 챙기는 것도 익숙하거든요."},{"who":"mungchi","text":"좋아! 같이 가자, 모루."}]
cue: "정산 뒤 짧은 기존 초상/지문으로 원투와 주민 보호 대비. 연출용 좀비이며 추가 전투/처치/보상 없음. 획득 카드는 별도 실제 소유 Lv1/1성·공격/원투/카운터/크리티컬"
estimatedReadingSeconds: 32
skipReplay: "기존 scene seen 시작 시 기록/스킵/지난 이야기 유지; 지급은 joinByProgress, 카드 확인 별도; 대장 교체 명시 선택만"
variants: "발견을 건너뛰어도 첫 두 줄로 상황 완결. 늦은 재생은 당시 회상. 구형 보유자는 신규 지급/강제 카드 없음. 모루 및 주민 동행, 마을 정착은 L15 이후."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 152~155","roster.js MATES/matesEarned","mates.js joinByProgress","chronicle.js dueScenes","main.js 3603"]
originalLine: "무너진 휴게소. 솥에서 국밥 냄새가 난다. / …문 열어 줘서 고마워요. 배고프죠? 일단 먹고 얘기해요."
```

### br_fox_settle

```yaml
sceneID: "br_fox_settle"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 town_open","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"T","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 정착 큐 요청; 현재 없음"
event: "first_safe_town_after_P01_completion"
condition: "joined(fox) AND town_open AND P01 정착 완료 AND 실제 현장 가능·비경보; 선택 표시"
requiredJoins: ["fox"]
requiredSeen: ["join_fox"]
cycleLStars: "C1-P01 L15 승리 및 마을 개방 이후; 별 무관"
location: "국밥집 또는 열린 숙소 벤치 곁"
cast: ["fox","cmd"]
purpose: "의자 하나 더 — 자신의 생활 자리도 갖는 사람"
conflictActionDecision: ["흔들리는 의자","고쳐서 지휘관에게 앉아 보게 함","자신의 자리도 마련하기로 함"]
lines: [{"who":"narr","text":"모루가 흔들리는 의자 다리 밑에 나무 조각을 끼운다."},{"who":"fox","text":"여기 앉아 봐요. 이제 안 흔들릴 거예요."},{"who":"narr","text":"지휘관이 앉는다. 모루가 의자 다리를 한 번 더 확인한다."},{"who":"fox","text":"됐네. 하나 더 만들어야겠어요."},{"who":"fox","text":"나도 앉아야 하잖아요."}]
cue: "의자 확인; 신규 건물·꾸미기 지급 없음"
estimatedReadingSeconds: 13
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "숙소 잠김이면 캠프 안전 지점; 의자 연출 불가 시 생략. 기존 보유/늦은 해금은 강제 정착 재생 금지. 인연1이 먼저 표시되어도 각각 독립."
crossReview: ["총괄 (요청)"]
canonRefs: ["WRITING-GUIDE.md"]
```

### br_fox_bond_01 — 두 손 써도 돼요

```yaml
sceneID: "br_fox_bond_01"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "fox"
status: "proposed"
runtimeMapping: "BOND_LINES.fox[0]; 기존 단계·need/mate 없음 유지; 확장 선택 열람은 BR4/5 요청"
event: "bond_stage_news"
condition: "joined(fox) AND syncBond next=1 AND p>=0; 확장 현장 컷은 안전·현장 가능시에만"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "캠프의 안전한 휴식/연습 자리"
cast: ["fox","cmd"]
purpose: "근력·장난기·지휘관과 대등한 놀이"
conflictActionDecision: ["팔씨름 제안","두 손도 허용","승부보다 함께 노는 재미"]
lines: [{"who":"narr","text":"모루가 탁자에 팔꿈치를 올리더니 빈자리를 가리켰다."},{"who":"fox","text":"팔씨름 할래요? 두 손 써도 돼요."},{"who":"narr","text":"두 손으로 모루의 손을 잡고 힘을 줬다. 팔이 꿈쩍도 안 했다."},{"who":"fox","text":"잠깐, 벌써 시작한 거예요?"},{"who":"narr","text":"손을 놓고 모루를 쳐다봤다. 모루가 웃음을 터뜨렸다."},{"who":"fox","text":"하하! 알았어요. 다음 판은 힘 좀 빼 줄게요."}]
cue: "그릴 순간: “잠깐, 벌써 시작한 거예요?” / 화면: 탁자 위 맞잡은 손이 화면 아래, 그 너머 모루. 내 두 손은 힘이 잔뜩, 모루의 한 손은 편안하다 / 표정: 어리둥절하다 웃음이 터지기 직전 / 주의: 지휘관은 손까지만 보인다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 16
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "기존 p/s/q/t·보상·알림 FIFO 불변. 기존 알림은 지연하지 않고 compact 가능; 확장/compact/원문 하나만. 앞 장면 열람 불필요. 소품/현장 불가면 compact. ending2 이후 신규 공개: 팔씨름은 언제든 환영이에요. 두 손 써도 돼요. …지난번 결과랑은 상관없어요. (과거 재생은 당시 장면). "
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.fox 467~473","bond.js BOND/lineOpen/syncBond","TIMELINE.md fox","WRITING-GUIDE.md 인연 확장형"]
title: "두 손 써도 돼요"
compactFallback: [{"who":"fox","text":"팔씨름 할래요? 두 손 써도 돼요. …벌써 시작한 거예요? 하하!"}]
originalLine: "지휘관, 밥은 먹었어요? …안 먹은 얼굴이네. 앉아요."
```

### br_fox_bond_02 — 내 거예요

```yaml
sceneID: "br_fox_bond_02"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "fox"
status: "proposed"
runtimeMapping: "BOND_LINES.fox[1]; 기존 단계·need/mate 없음 유지; 확장 선택 열람은 BR4/5 요청"
event: "bond_stage_news"
condition: "joined(fox) AND syncBond next=2 AND p>=10; 확장 현장 컷은 안전·현장 가능시에만"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "광장 또는 열린 숙소 휴식 자리"
cast: ["fox","cmd"]
purpose: "귀여운 취향을 숨기지 않는 갭 모에"
conflictActionDecision: ["곰 인형을 빨래하다 지휘관에게 들킴","귀여워서 좋아한다고 당당히 말함","제일 작은 인형을 맡기고 함께 손질함"]
lines: [{"who":"narr","text":"모루가 대야 앞에 곰 인형 셋을 앉혀 놓았다."},{"who":"fox","text":"…왜요?"},{"who":"narr","text":"곰 인형을 가리켰다."},{"who":"fox","text":"내 거예요. 귀엽잖아요."},{"who":"narr","text":"젖은 인형 하나를 집어 비틀어 짜려 했다."},{"who":"fox","text":"잠깐!"},{"who":"narr","text":"모루가 내 손목을 잡았다. 꿈쩍도 안 했다."},{"who":"fox","text":"짜면 목 돌아가요. 톡톡 두드려야죠."},{"who":"narr","text":"좀비를 때려눕히던 주먹이 인형을 톡톡 두드렸다."},{"who":"fox","text":"자, 지휘관도 하나 맡아요. 걔는 낯가려요."},{"who":"narr","text":"제일 작은 인형을 한참 두드렸다. 귀가 삐뚤어졌다."},{"who":"fox","text":"……."},{"who":"fox","text":"이건 반칙인데요. 더 귀여워졌잖아요."}]
cue: "그릴 순간: “자, 지휘관도 하나 맡아요.” / 화면: 대야 앞에 쪼그려 앉은 모루가 젖은 아기 곰 인형을 두 손으로 건넨다. 뒤에 나란히 앉은 인형 둘 / 표정: 진지하게 다정한 눈, 숨기지 않는 웃음 / 주의: 부끄러워하는 표정 금지. 큰 손과 작은 인형의 크기 차이를 살린다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 16
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "기존 p/s/q/t·보상·알림 FIFO 불변. 기존 알림은 지연하지 않고 compact 가능; 확장/compact/원문 하나만. 앞 장면 열람 불필요. 소품/현장 불가면 compact. ending2 이후 신규 공개: 이 인형 내 거예요. 귀가 삐뚤어진 게 오히려 귀엽죠? (과거 재생은 당시 장면). "
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.fox 467~473","bond.js BOND/lineOpen/syncBond","TIMELINE.md fox","WRITING-GUIDE.md 인연 확장형"]
title: "내 거예요"
compactFallback: [{"who":"fox","text":"이 인형 내 거예요. 귀가 좀 삐뚤어졌는데, 이것도 귀엽죠?"}]
originalLine: "휴게소 솥 다시 걸었어요. 같이 국 끓여요. 간은 지휘관이 봐요."
```

### br_fox_bond_03 — 한 대라도 맞히면

```yaml
sceneID: "br_fox_bond_03"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "fox"
status: "proposed"
runtimeMapping: "BOND_LINES.fox[2]; 기존 단계·need/mate 없음 유지; 확장 선택 열람은 BR4/5 요청"
event: "bond_stage_news"
condition: "joined(fox) AND syncBond next=3 AND p>=30; 확장 현장 컷은 안전·현장 가능시에만"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "캠프의 안전한 훈련 자리"
cast: ["fox","cmd"]
purpose: "운동선수의 건강미와 육체적 자신감, 실력과 여유; 인연5 내기 복선"
conflictActionDecision: ["복싱복에 놀란 지휘관에게 당당히 반응","모루가 소원 내기를 제안","지휘관은 한 대도 맞히지 못함","모루가 다음 도전을 권함"]
lines: [{"who":"narr","text":"훈련장에 들어서니 모루가 어깨와 배가 드러나는 복싱복을 입고 있었다."},{"who":"fox","text":"왔어요? 오늘은 제대로 가르쳐 줄게요."},{"who":"narr","text":"무심코 모루 쪽에 시선이 멈췄다."},{"who":"fox","text":"왜요? 선수 때는 맨날 이렇게 입었는데."},{"who":"fox","text":"…아, 근육 구경하는 거예요?"},{"who":"fox","text":"하하! 실컷 봐요. 열심히 만든 몸이니까."},{"who":"narr","text":"모루가 글러브를 맞부딪치고 자세를 잡았다."},{"who":"fox","text":"자, 한 대라도 맞히면 소원 하나 들어줄게요."},{"who":"narr","text":"몇 번이고 주먹을 뻗었다. 한 대도 닿지 않았다."},{"who":"fox","text":"어딜 보고 때리는 거예요? 내 어깨를 봐야죠."},{"who":"narr","text":"한참 지나니 숨이 턱에 찼다. 모루는 아직 멀쩡했다."},{"who":"fox","text":"벌써 지쳤어요? 하하!"},{"who":"fox","text":"그래도 아까 그건 꽤 좋았어요."},{"who":"fox","text":"소원 내기는 언제든 유효하니까 또 와요."}]
cue: "그릴 순간: “자, 한 대라도 맞히면 소원 하나 들어줄게요.” / 화면: 가드를 올리고 정면을 보는 모루. 복싱복, 드러난 어깨와 복부 / 표정: 여유 있는 도발의 웃음 / 주의: 운동선수의 건강한 몸으로. 노출을 강조하는 구도 금지. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 38
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "기존 p/s/q/t·보상·알림 FIFO 불변. 확장/compact 중 하나. 현장 불가 시 compact. ending2 이후 현재 장면 또는 당시 회상. 이전 인연 미열람 가능. 소원은 서사적 약속만; 실제 대련·보상·아이템 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.fox 467~473","bond.js BOND/lineOpen/syncBond","TIMELINE.md fox","WRITING-GUIDE.md 인연 확장형"]
title: "한 대라도 맞히면"
compactFallback: [{"who":"fox","text":"아, 근육 구경하는 거예요? 하하! 실컷 봐요. 열심히 만든 몸이니까."},{"who":"fox","text":"한 대라도 맞히면 소원 하나 들어줄게요. …오늘은 한 대도 못 맞혔네요. 소원 내기는 언제든 유효하니까 또 와요."}]
originalLine: "트럭에서 보니까 지휘관 어깨가 굳었어요. 주먹 쥘 때 숨 쉬어요."
```

### br_fox_bond_04 — 새로운 유니폼

```yaml
sceneID: "br_fox_bond_04"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "fox"
status: "proposed"
runtimeMapping: "BOND_LINES.fox[3]; 기존 단계·need/mate 없음 유지; 확장 선택 열람은 BR4/5 요청"
event: "bond_stage_news"
condition: "joined(fox) AND syncBond next=4 AND p>=60; 확장 현장 컷은 안전·현장 가능시에만"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "마을 국밥집의 안전한 영업 자리"
cast: ["fox","cmd"]
purpose: "강한 체형과 귀여운 메이드복의 대비; 자신의 취향과 생활력, 장난기"
conflictActionDecision: ["평소 앞치마 대신 메이드복을 입음","놀란 지휘관에게 장난스럽게 인사하고 당당히 어떠냐고 물음","단골에게만 곱빼기를 줌"]
lines: [{"who":"narr","text":"국밥집 문을 여니 모루가 메이드복 차림이었다."},{"who":"fox","text":"어서 오세요, 주인님."},{"who":"narr","text":"문 앞에 멈춰 섰다. 모루가 웃음을 터뜨렸다."},{"who":"fox","text":"하하하! 표정이 왜 그래요?"},{"who":"fox","text":"맨날 같은 앞치마만 입었잖아요."},{"who":"fox","text":"이런 옷도 한번 입어 보고 싶었거든요."},{"who":"narr","text":"모루가 그 차림으로 국솥을 번쩍 들어 옮겼다."},{"who":"fox","text":"그래서, 어때요? 잘 어울려요?"},{"who":"narr","text":"고개를 끄덕였다."},{"who":"fox","text":"그래요? 그럼 앞으로 종종 입어야겠네."},{"who":"fox","text":"지휘관은 단골이니까 특별히 곱빼기!"},{"who":"narr","text":"고기가 한 국자, 또 한 국자 올라왔다."},{"who":"narr","text":"옆자리 손님이 자기 그릇을 가만히 내려다봤다."},{"who":"fox","text":"손님은 정가요."}]
cue: "그릴 순간: “그래서, 어때요? 잘 어울려요?” / 화면: 메이드복의 모루가 한 손에 국솥을 가볍게 들고 다른 손으로 치맛자락을 펼친다 / 표정: 당당하고 장난스러운 웃음 / 주의: 부끄러워하는 얼굴 금지. 힘센 팔과 프릴의 대비가 핵심. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 30
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "기존 p/s/q/t·보상·알림 FIFO 불변. 확장/compact 중 하나. 현장 불가 시 compact. ending2 이후 현재 장면 또는 당시 회상. 국밥집 정착 및 현장 가능 여부는 확장 표시 가드로만 적용; 인연 해금 추가 금지. 매출·음식 보상·의상 시스템 추가 없음. 사고 이후 방문한 실종자 가족에 대한 무료 식사와 환대 유지; 손님 증가 기대는 농담, 유료화 확정 금지. 주인님 호칭은 이 장면 접객 장난 한정."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.fox 467~473","bond.js BOND/lineOpen/syncBond","TIMELINE.md fox","WRITING-GUIDE.md 인연 확장형"]
title: "새로운 유니폼"
compactFallback: [{"who":"fox","text":"어서 오세요, 주인님. 하하! 이런 옷도 한번 입어 보고 싶었어요. 잘 어울려요? 지휘관은 단골이니까 곱빼기로 줄게요."}]
originalLine: "마지막 경기, 수건은 내가 던졌어요. 질 것 같아서가 아니라 무서워서. …처음 말해요."
```

### br_fox_bond_05 — 소원 하나

```yaml
sceneID: "br_fox_bond_05"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "fox"
status: "proposed"
runtimeMapping: "BOND_LINES.fox[4]; 기존 단계·need/mate 없음 유지; 확장 선택 열람은 BR4/5 요청"
event: "bond_stage_news"
condition: "joined(fox) AND syncBond next=5 AND p>=100; 확장 현장 컷은 안전·현장 가능시에만"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "캠프의 안전한 훈련 자리에서 숙소로 가는 길"
cast: ["fox","cmd"]
purpose: "인연3 내기 회수; 첫 타격 성공과 뜻밖의 공주님 안기, 누님의 여유와 특별한 친밀감"
conflictActionDecision: ["가벼운 대련에서 지휘관이 처음으로 모루를 맞힘","체력을 다 써 숙소까지 옮겨 달라는 소원을 몸짓으로 전달","모루가 공주님 안기로 데려다주고 당황하다 편안해지는 지휘관의 반응을 보고 웃음"]
lines: [{"who":"narr","text":"한참 빈틈을 노리던 끝에 글러브가 모루의 옆구리에 살짝 닿았다."},{"who":"fox","text":"…어? 하하하! 맞았네! 이야, 진짜 많이 늘었어요."},{"who":"fox","text":"한 대 맞히면 소원 하나 들어주는 게 오늘 내기였어요. 자, 뭐든 말해 봐요."},{"who":"narr","text":"숨을 고르다 그 자리에 주저앉았다. 일어나는 대신 숙소 쪽을 가리켰다."},{"who":"fox","text":"숙소까지 데려다 달라고요? 그 귀한 소원을 거기에 쓴다고?"},{"who":"fox","text":"하하! 알았어요. 자, 갑니다."},{"who":"narr","text":"모루의 팔이 등과 무릎 아래를 받쳤다. 두 발이 단숨에 바닥에서 떨어졌다."},{"who":"fox","text":"왜요? 불편해요?"},{"who":"narr","text":"잠깐 망설이다 고개를 저었다. 힘을 빼고 모루 어깨에 기댔다."},{"who":"fox","text":"…하하. 의외로 마음에 드나 보네."},{"who":"fox","text":"다음부터는 이런 걸로 소원 낭비하지 마요. 그냥 부탁하면 되니까."},{"who":"narr","text":"모루가 웃으며 숙소 쪽으로 걸음을 옮겼다."}]
cue: "그릴 순간: “다음부터는 이런 걸로 소원 낭비하지 마요.” / 화면: 기존 그림 유지(공주님 안기) / 표정: 웃음을 참는 다정한 얼굴 / 주의: 지휘관 얼굴은 보이지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 39
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "기존 p/s/q/t·보상·알림 FIFO 불변. 확장/compact 중 하나. 현장 불가 시 compact. ending2 이후 현재 장면 또는 당시 회상. 인연3 미열람/구 저장에도 내기를 장면 안에서 다시 말해 독립 이해 가능. 별도 seen 조건·소원 상태·지급 없음. 피로는 일시적인 운동 피로, 부상·의식 소실 없음. 불편 여부를 묻고 지휘관이 고개를 저은 뒤 이동. 구체적 취향·연애 감정·성적 의도 확정 금지. 소원은 이동 부탁이지 공주님 안기를 미리 요구한 것이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.fox 467~473","bond.js BOND/lineOpen/syncBond","TIMELINE.md fox","WRITING-GUIDE.md 인연 확장형"]
title: "소원 하나"
compactFallback: [{"who":"narr","text":"대련에서 처음 한 대 맞힌 지휘관은 지쳐 숙소를 가리킨다. 모루가 한 대 맞히면 들어주기로 한 소원이라며 지휘관을 공주님 안기로 들어 올린다. 지휘관은 놀랐다가 편안히 기댄다."},{"who":"fox","text":"불편해요? …하하, 마음에 드나 보네. 다음부터는 그냥 부탁해요."}]
originalLine: "끝까지 코너에 서 줄게요. 지휘관이 수건 찾으면 내가 숨길 거예요."
```

### br_fox_camp_01

```yaml
sceneID: "br_fox_camp_01"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "fox"
status: "preserve"
runtimeMapping: "CAMP_LINES.fox[0], q=0, big=0; 기존 답 두 개/순서/점수 유지"
event: "camp_answer"
condition: "joined(fox) AND campInfo.due AND id=fox AND q=0; campOpen 및 출격5회 주기"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 모닥불 화면"
cast: ["fox","cmd"]
purpose: "식사 취향 기억"
conflictActionDecision: ["기존 질문","기존 두 선택지 중 하나","각 답에 맞는 응답"]
lines: [{"who":"fox","text":"지휘관, 국밥에 깍두기 국물 넣어요, 안 넣어요?"}]
cue: "기존 선택 UI 그대로"
estimatedReadingSeconds: 8
skipReplay: "현행 answerCamp 한 번만 q 증가·기존 3/5점; 추가 지급/강제 답변 없음; 재생하면 읽기 전용"
variants: "ending2 이후도 회상으로 성립; 인연4 미열람 가능. 모닥불 질문 재배열 금지. 기존 질문·답 선택 문구 보존."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js CAMP_LINES.fox 650~654","bond.js campOpen/campWho/campInfo/answerCamp"]
choices: [{"choice":"넣어","reply":"…알았어요. 다음부터 지휘관 그릇엔 미리 넣어 둘게요.","big":true,"gain":5},{"choice":"안 넣어","reply":"깔끔하네. 그럼 깍두기는 따로 많이.","big":false,"gain":3}]
originalLine: ["…알았어요. 다음부터 지휘관 그릇엔 미리 넣어 둘게요.","깔끔하네. 그럼 깍두기는 따로 많이."]
```

### br_fox_camp_02

```yaml
sceneID: "br_fox_camp_02"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "fox"
status: "correction"
runtimeMapping: "CAMP_LINES.fox[1], q=1, big=0; 기존 답 두 개/순서/점수 유지"
event: "camp_answer"
condition: "joined(fox) AND campInfo.due AND id=fox AND q=1; campOpen 및 출격5회 주기"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 모닥불 화면"
cast: ["fox","cmd"]
purpose: "선택을 존중하는 지도"
conflictActionDecision: ["기존 질문","기존 두 선택지 중 하나","각 답에 맞는 응답"]
lines: [{"who":"fox","text":"주먹 쥐는 법 알려 줄까요? 엄지는 밖으로."}]
cue: "기존 선택 UI 그대로"
estimatedReadingSeconds: 8
skipReplay: "현행 answerCamp 한 번만 q 증가·기존 3/5점; 추가 지급/강제 답변 없음; 재생하면 읽기 전용"
variants: "ending2 이후도 회상으로 성립; 인연4 미열람 가능. 모닥불 질문 재배열 금지. 기존 질문·답 선택 문구 보존."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js CAMP_LINES.fox 650~654","bond.js campOpen/campWho/campInfo/answerCamp"]
choices: [{"choice":"가르쳐 줘","reply":"좋아요. 힘은 빼고, 엄지만 밖으로. …그렇지. 잘하네요.","big":true,"gain":5},{"choice":"난 괜찮아","reply":"그래요. 나중에 배우고 싶어지면 말해요.","big":false,"gain":3}]
originalLine: ["좋아요. 세게 쥐는 게 아니라 단단하게. …그렇지.","그래요. 지휘관 주먹은 내가 대신 쥘게요."]
```

### br_fox_camp_03

```yaml
sceneID: "br_fox_camp_03"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "fox"
status: "correction"
runtimeMapping: "CAMP_LINES.fox[2], q=2, big=0; 기존 답 두 개/순서/점수 유지"
event: "camp_answer"
condition: "joined(fox) AND campInfo.due AND id=fox AND q=2; campOpen 및 출격5회 주기"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 모닥불 화면"
cast: ["fox","cmd"]
purpose: "마지막 경기 그늘의 유일한 공개 경로(리워크 이후)"
conflictActionDecision: ["기존 질문","기존 두 선택지 중 하나","각 답에 맞는 응답"]
lines: [{"who":"fox","text":"지휘관, 수건 던지고 싶었던 적 있어요?"}]
cue: "기존 선택 UI 그대로"
estimatedReadingSeconds: 8
skipReplay: "현행 answerCamp 한 번만 q 증가·기존 3/5점; 추가 지급/강제 답변 없음; 재생하면 읽기 전용"
variants: "ending2 이후도 회상으로 성립; 인연4와 독립. 모닥불 질문 재배열 금지. 기존 질문·답 선택 문구 보존."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js CAMP_LINES.fox 650~654","bond.js campOpen/campWho/campInfo/answerCamp"]
choices: [{"choice":"있어. 안 던졌어","reply":"…그랬군요. 나는 마지막 경기에서 내가 먼저 수건을 던졌어요. 무서웠거든요.","big":true,"gain":5},{"choice":"없어","reply":"부럽네. 나는 마지막 경기에서 내가 수건을 던졌어요. 질 것 같아서가 아니라 무서워서.","big":false,"gain":3}]
originalLine: ["…나도 이번엔 안 던질게.","부럽네. 그럼 옆에서 보고 배울게요."]
```

### br_fox_daily_01

```yaml
sceneID: "br_fox_daily_01"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "preserve"
runtimeMapping: "PLAZA_LINES.fox[0]"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"고개 너머에서 온 사람들, 다 배고픈 얼굴이었어요. 국 두 솥 끓였어요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
originalLine: "고개 너머에서 온 사람들, 다 배고픈 얼굴이었어요. 국 두 솥 끓였어요."
```

### br_fox_daily_02

```yaml
sceneID: "br_fox_daily_02"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P03 L5~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","notes":["Prior firstOfferCandidate: P02 L6~9; P03 recommendation only if unread. Eligibility unchanged."]}
owner: "fox"
status: "preserve"
runtimeMapping: "PLAZA_LINES.fox[1]"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보 AND 실제 벤치 있음"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"광장 벤치 고쳤어요. 앉아 봐요. …안 부서지죠?"}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
originalLine: "광장 벤치 고쳤어요. 앉아 봐요. …안 부서지죠?"
```

### br_fox_daily_03

```yaml
sceneID: "br_fox_daily_03"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "correction"
runtimeMapping: "PLAZA_LINES.fox[2]"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보 AND joined(nabi)"
requiredJoins: ["fox","nabi"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"나비 씨랑 있으면 조용해서 좋아요. 굳이 무슨 말을 안 해도 되고."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
originalLine: "나비 씨가 또 밥 먹다 잠들었어요. 깨우지 마요, 다 먹은 거 같으니까."
```

### br_fox_daily_04

```yaml
sceneID: "br_fox_daily_04"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "fox"
status: "correction"
runtimeMapping: "PLAZA_LINES.fox[3]"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보 AND joined(bori)"
requiredJoins: ["fox","bori"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"보리 선생님한테는 못 이겨요. 안 된다면 진짜 안 되는 거니까."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
originalLine: "보리 선생님이 살찐대요. 그래서 반찬을 늘렸어요. 밥은 그대로."
```

### br_fox_daily_05

```yaml
sceneID: "br_fox_daily_05"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "preserve"
runtimeMapping: "townworld.js fox.lines[0]"
event: "ambient_station"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보 AND train1 사용 가능"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"훈련할 거면 준비운동부터 해요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
originalLine: "준비운동부터 해요."
```

### br_fox_daily_06

```yaml
sceneID: "br_fox_daily_06"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "preserve"
runtimeMapping: "townworld.js fox.lines[1]"
event: "ambient_station"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"훈련 끝나면 따뜻한 거 먹고 가요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
originalLine: "끝나면 따뜻한 거 먹고 가요."
```

### br_fox_daily_07

```yaml
sceneID: "br_fox_daily_07"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보 AND 실제 짐 소품·상대"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"짐이 무거우면 저한테 줘요. 그 정도는 제가 들죠."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_08

```yaml
sceneID: "br_fox_daily_08"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"지휘관, 내기할래요? 이번엔 힘 쓰는 거 말고."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_09

```yaml
sceneID: "br_fox_daily_09"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"저쪽 그늘 좋아요. 자리 있으면 같이 앉아요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_10

```yaml
sceneID: "br_fox_daily_10"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 개인 취향/갭 모에"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"작은 곰 인형 봤어요? 내가 어디다 뒀더라."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_11

```yaml
sceneID: "br_fox_daily_11"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P03 L10~14"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 개인 취향/갭 모에"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"바느질은 어렵네요. 실이 자꾸 손가락에 엉켜요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_12

```yaml
sceneID: "br_fox_daily_12"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "실제 칭찬 없이도 모루가 자기 취향과 자신감을 드러내는 생활 대사"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"힘 좋다는 말도 좋지만, 예쁘다는 말도 싫진 않아요. 하하."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 칭찬을 받았다는 전제 없이 읽을 수 있음. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_13

```yaml
sceneID: "br_fox_daily_13"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R3","anchor":"after_settle_and_existing_guard","publicBondCandidate":3,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "실제 내기 결과를 단정하지 않고 다시 도전하는 성격을 드러내는 생활 대사"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"내기에서 지면 뭐 어때요. 다음에 한 판 더 하면 되죠."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 내기 판정이나 보상 없음. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_14

```yaml
sceneID: "br_fox_daily_14"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"밥 먹고 바로 뛰지 마요. 그건 나도 싫어요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_15

```yaml
sceneID: "br_fox_daily_15"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"p04_scene_craft_user_direction","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"fox","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated.","P04 story anchor/craft; original runtime guard retained until migration."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보 AND 실제 의자 있음"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"아, 이 의자 좋네. 팔걸이까지 딱 내 어깨에 맞아요. 뭉치 씨, 이건 제가 찜했어요!"}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_16

```yaml
sceneID: "br_fox_daily_16"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"재밌는 일 있으면 나도 끼워 줘요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_17

```yaml
sceneID: "br_fox_daily_17"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"fox","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "fox"
status: "approved"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"narr","text":"모루가 앞치마 끈과 씨름하고 있었다."},{"who":"fox","text":"팔은 튼튼한데 매듭은 영 안 되네요."},{"who":"fox","text":"이거 좀 봐 줄래요?"}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_daily_18

```yaml
sceneID: "br_fox_daily_18"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R3","anchor":"after_settle_and_existing_guard","publicBondCandidate":3,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 광장/생활 pool 후보; 자동 추가 미승인"
event: "plaza_or_optional_ambient"
condition: "joined(fox) AND 실제 방문/현장 가능·비경보 AND 실제 지휘관 웃음 연출"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "짧은 생활 반응 — 성격·일상/친근함"
conflictActionDecision: ["해당 일상 상황","모루의 한 줄 반응","추가 시스템 없음"]
lines: [{"who":"fox","text":"지휘관은 웃을 때가 낫네요. 어깨도 덜 올라가고."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "일상 한 줄; 기존 광장 tap 1일 1회/점수 보존. 해당 맥락·소품이 없으면 표시하지 않음; 인형은 연출 소품. ambient 독립 보상 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.fox 530~535","townworld.js fox 298","bond.js plazaInfo/tapPlaza"]
```

### br_fox_pair_bori_01

```yaml
sceneID: "br_fox_pair_bori_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"B","anchor":"both_eligible_present","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","One form only: compact result OR optional expanded life scene."],"firstOfferCandidate":"P02 L6~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "proposed"
runtimeMapping: "기존 PAIR_LINES[1] 교정 후보; compactFallback 두 줄만 기존 결과 UI, 확장 마을 큐는 별도 요청"
event: "pair_line_or_optional_town_pair"
condition: "joined(fox) AND joined(bori); 결과형은 기존 덱 양쪽 s>=3 및 첫 매치; 생활형은 둘 다 안전 현장·비경보·station 예약"
requiredJoins: ["fox","bori"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","bori"]
purpose: "서로 돌보는 관계; 일방적 배식 탈피"
conflictActionDecision: ["보리의 식사가 식음","모루가 식사를 권함","보리가 모루도 함께 먹도록 권함"]
lines: [{"who":"narr","text":"모루가 식은 그릇을 보리 앞에 놓는다."},{"who":"fox","text":"선생님 밥 식었어요. 다른 사람들 챙기기 전에 좀 먹어요."},{"who":"bori","text":"모루 씨는 드셨어요?"},{"who":"fox","text":"이따 먹으려고요."},{"who":"bori","text":"그럼 같이 먹어요. 모루 씨도 제가 돌봐야 할 사람이에요."},{"who":"fox","text":"…그릇 하나 더 가져올게요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 15
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "상대/시설/소품 부재·경보·파견 중 보류 또는 중립 대체; 연출용 소품만"
crossReview: ["보리 작가 (요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md fox/bori","story.js PAIR_LINES[1] 684","bond.js pairLine"]
compactFallback: [{"who":"fox","text":"보리 선생님, 오늘은 같이 밥 먹어요."},{"who":"bori","text":"좋아요. 모루 씨 것도 꼭 챙겨 오세요."}]
originalLine: ["보리 선생님, 오늘은 밥 두 공기예요. 의사 말 안 들을 거예요.","…반 공기만 더요. 그 이상은 처방 거부예요."]
```

### br_fox_pair_bori_02

```yaml
sceneID: "br_fox_pair_bori_02"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"fox","requiresActualCombatOwnership":true,"notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","Quality pass: independent multi-line optional scene reserved for growth. Only fox must meet proposed star/ownership; other resident keeps original NPC/ownership/presence guard; not mandatory story."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 문서 후보; 현행 자동 표시 없음"
event: "optional_town_scene"
condition: "joined(fox) AND joined(bori) AND 둘 다 현장 가능·비경보·안전 station"
requiredJoins: ["fox","bori"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","bori"]
purpose: "강자도 전문가 앞에서는 순순히 따르는 갭"
conflictActionDecision: ["보리가 훈련 뒤 손을 살핌","휴식 권고","모루가 장난스레 항변하다 수용"]
lines: [{"who":"narr","text":"훈련을 마친 모루가 글러브를 벗자 보리가 손을 살핀다."},{"who":"bori","text":"오늘은 여기까지 하세요. 손 좀 쉬게 해요."},{"who":"fox","text":"이 정도는 멀쩡한데요."},{"who":"bori","text":"모루 씨."},{"who":"narr","text":"모루가 글러브를 내려놓는다."},{"who":"fox","text":"…네."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 12
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 생활 후보; 실제 부상·진료·피로 수치 없음. 보리의 전문적 권고만. 보리 부재 시 생략."
crossReview: ["보리 작가 (요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md fox/bori"]
```

### br_fox_pair_nabi_01

```yaml
sceneID: "br_fox_pair_nabi_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After initial introductions; not a new forced prerequisite unless actual dependency verified."],"firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 문서 후보; 현행 자동 표시 없음"
event: "optional_town_scene"
condition: "joined(fox) AND joined(nabi) AND 둘 다 현장 가능·비경보·안전 station"
requiredJoins: ["fox","nabi"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","nabi"]
purpose: "서로 편한 식사 자리와 과묵한 우정"
conflictActionDecision: ["나비가 북적이는 자리를 피함","모루가 조용한 자리를 제안","나비가 다음 식사도 함께하자고 함"]
lines: [{"who":"narr","text":"나비가 식사 자리에 서 있다가 사람이 적은 쪽을 바라본다."},{"who":"fox","text":"여기 시끄러워요?"},{"who":"nabi","text":"…조금."},{"who":"fox","text":"그럼 저쪽에서 먹어요. 나도 조용한 게 좋아요."},{"who":"narr","text":"두 사람이 그릇을 들고 자리를 옮긴다."},{"who":"nabi","text":"…내일도 여기서 먹을래."},{"who":"fox","text":"그래요. 자리 잡아 놓을게요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 15
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "나비 별30 소유만 확인; 합류 순서·기지 과거·무전 진실 단정 금지. 안전한 공동 식사, 혼자 방치하지 않음. 신규 PAIR_LINES 자동 삽입 금지."
crossReview: ["나비 작가 (요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md fox/nabi","story.js PLAZA_LINES.nabi/fox","TIMELINE.md 나비 비선형"]
```

### br_fox_pair_nabi_02

```yaml
sceneID: "br_fox_pair_nabi_02"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"fox","requiresActualCombatOwnership":true,"notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 문서 후보; 현행 자동 표시 없음"
event: "optional_town_scene"
condition: "joined(fox) AND joined(nabi) AND 둘 다 현장 가능·비경보 AND 실제 열린 aim/안전 훈련 station"
requiredJoins: ["fox","nabi"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","nabi"]
purpose: "근거리 관찰과 원거리 저격의 상호 인정"
conflictActionDecision: ["나비가 먼 과녁을 맞힘","모루가 감탄","서로 맡을 거리를 인정"]
lines: [{"who":"narr","text":"나비가 먼 과녁을 맞힌다. 모루가 과녁과 나비를 번갈아 본다."},{"who":"fox","text":"그렇게 먼 게 보여요?"},{"who":"nabi","text":"…보여."},{"who":"fox","text":"대단하네. 나는 가까이 와야 자신 있는데."},{"who":"nabi","text":"…그럼 가까운 건 네가 맡아."},{"who":"fox","text":"좋아. 그렇게 하죠."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 13
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "과녁 미개방이면 생략. 덱 조합·추가 공격 효과·강제 출격 없음. 실제 근접/저격 역할 인정만."
crossReview: ["나비 작가 (요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md fox/nabi","roster.js HEROES.fox/nabi","townworld.js aim"]
```

### br_fox_progress_01

```yaml
sceneID: "br_fox_progress_01"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P02_2026-12-10_detail_review","anchor":"C1-P02 L5 첫 결성 이후 안전 귀환","phaseFloorCandidate":"C1-P02","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"T","firstOfferCandidate":"P02 L6~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","sceneCraftReview":"C1-P02_context_action_consequence_user_direction"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "town_open AND joined(fox) AND seen(raid_form) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["raid_form"]
cycleLStars: "C1-P02 L5 이후 실제 수비대 결성 및 안전 복귀"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "첫 수비대의 구체 결과에 반응"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"narr","text":"모루가 국밥집 입구에 놓인 빈 의자를 안쪽으로 옮긴다."},{"who":"fox","text":"다음에 북소리 나면 여기로 와요. 혼자 밖에 나가지 말고."},{"who":"fox","text":"필요한 거 있으면 같이 챙겨요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 9
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "실제 안전한 국밥집/현장 가능 시. 시설/소품 불가 시 기존 한 줄 반응으로 대체. 실제 방어 승리·목격/생존 수 단정 금지; 다음 큰 사건 이후 회상/생략."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.raid_form","CANON.md"]
```

### br_fox_progress_02

```yaml
sceneID: "br_fox_progress_02"
placement: {"state":"approved","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 town_open / dawn1_1","phaseFloorCandidate":"C1-P01","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"R","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "town_open AND joined(fox) AND seen(dawn1_1) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["dawn1_1"]
cycleLStars: "C1-P01 L15 정착 뒤; 실제 사건 공개 기준"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "우락이 무너짐의 구체 결과에 반응"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"narr","text":"모루가 국밥을 먹고 있는 주민들을 바라본다."},{"who":"fox","text":"저분, 예전에는 늘 가족이 돌아오면 같이 먹겠다고 하셨거든요."},{"who":"fox","text":"오늘은 다른 분들이랑 같이 드시네요."},{"who":"narr","text":"모루가 미소를 짓는다."},{"who":"fox","text":"다행이에요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 14
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "해당 사건 직후 후보; 다음 큰 사건/ending2 이후에는 현재형 반복 금지, 생략 또는 과거 재생. 인물의 현장 목격·정확한 생존 수·추가 진실 단정 금지. BR4 최신 사건 선택 계약 필요."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_1","CANON.md"]
```

### br_fox_progress_03

```yaml
sceneID: "br_fox_progress_03"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P02_2026-12-10_detail_review","anchor":"C1-P02 L20 dawn1_2 이후","phaseFloorCandidate":"C1-P02","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"H","firstOfferCandidate":"P02 L20 이후","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","sceneCraftReview":"C1-P02_context_action_consequence_user_direction"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "joined(fox) AND seen(dawn1_2) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["dawn1_2"]
cycleLStars: "실제 기존 SCENES seen; 레벨 숫자만으로 우회 금지"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "기지 귀환자를 돌보는 현재 행동; 빙수의 생사·정체 확증 없음"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"narr","text":"모루가 국밥을 그릇에 담아 돌아온 사람들에게 내놓는다."},{"who":"fox","text":"오늘은 돌아온 사람들부터 챙겨요."},{"who":"fox","text":"추운 데서 고생했잖아요. 식기 전에 먹어요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 9
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "해당 사건 직후 후보; 다음 큰 사건/ending2 이후에는 현재형 반복 금지, 생략 또는 과거 재생. 인물의 현장 목격·정확한 생존 수·추가 진실 단정 금지. BR4 최신 사건 선택 계약 필요."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_2","CANON.md"]
```

### br_fox_progress_04

```yaml
sceneID: "br_fox_progress_04"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C1-P03 L20 dawn1_3 이후","phaseFloorCandidate":"C1-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"H","firstOfferCandidate":"P03 L20 이후"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "joined(fox) AND seen(dawn1_3) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["dawn1_3"]
cycleLStars: "실제 기존 SCENES seen; 레벨 숫자만으로 우회 금지"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "경위서와 송신탑의 구체 결과에 반응"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"narr","text":"모루가 경위서의 사상자 없음이라는 문장을 바라본다."},{"who":"fox","text":"고개에서는 가족이 돌아오길 기다리는 분들이 그렇게 많았는데…."},{"who":"fox","text":"…정말 아무 일도 없었을까요?"}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "해당 사건 직후 후보; 다음 큰 사건/ending2 이후에는 현재형 반복 금지, 생략 또는 과거 재생. 인물의 현장 목격·정확한 생존 수·추가 진실 단정 금지. BR4 최신 사건 선택 계약 필요."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_3","CANON.md"]
```

### br_fox_progress_05

```yaml
sceneID: "br_fox_progress_05"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"p04_scene_craft_user_direction","anchor":"c02p03_memorial","phaseFloorCandidate":"C2-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","P04 story anchor/craft; original runtime guard retained until migration."],"flowCandidate":"R"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "joined(fox) AND seen(c02p03_memorial) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["c02p03_memorial"]
cycleLStars: "실제 기존 SCENES seen; 레벨 숫자만으로 우회 금지"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "이름과 추모비의 구체 결과에 반응"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"fox","text":"비석 닦을 천이요? 가게에 깨끗한 거 많아요. 다음에 갈 때 챙겨 줄게요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "해당 사건 직후 후보; 다음 큰 사건/ending2 이후에는 현재형 반복 금지, 생략 또는 과거 재생. 인물의 현장 목격·정확한 생존 수·추가 진실 단정 금지. BR4 최신 사건 선택 계약 필요."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md C2-P03","CANON.md"]
```

### br_fox_progress_06

```yaml
sceneID: "br_fox_progress_06"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending1","phaseFloorCandidate":"C1-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"H"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "joined(fox) AND seen(ending1) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["ending1"]
cycleLStars: "실제 기존 SCENES seen; 레벨 숫자만으로 우회 금지"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "빈 탈·밤이 남음의 구체 결과에 반응"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"fox","text":"길은 열렸는데 하늘은 아직 밤이네요. 다음에 갈 때도 나 불러요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "해당 사건 직후 후보; 다음 큰 사건/ending2 이후에는 현재형 반복 금지, 생략 또는 과거 재생. 인물의 현장 목격·정확한 생존 수·추가 진실 단정 금지. BR4 최신 사건 선택 계약 필요."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.ending1","CANON.md"]
```

### br_fox_progress_07

```yaml
sceneID: "br_fox_progress_07"
placement: {"state":"draft","kind":"progress","role":"MAIN_INSERT_CANDIDATE","review":"selected_body_or_excerpt_review","anchor":"dawn2_1","phaseFloorCandidate":"C2-P01","flowCandidate":"R"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "joined(fox) AND seen(dawn2_1) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["dawn2_1"]
cycleLStars: "실제 기존 SCENES seen; 레벨 숫자만으로 우회 금지"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "기다리는 줄 풀림의 구체 결과에 반응"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"fox","text":"기다리던 사람이 안 돌아오면 어디로 가야 할지 모르겠죠. 고개에서 그런 얼굴을 많이 봤어요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "해당 사건 직후 후보; 다음 큰 사건/ending2 이후에는 현재형 반복 금지, 생략 또는 과거 재생. 인물의 현장 목격·정확한 생존 수·추가 진실 단정 금지. BR4 최신 사건 선택 계약 필요."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn2_1","CANON.md"]
```

### br_fox_progress_08

```yaml
sceneID: "br_fox_progress_08"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 진행별 광장/생활 반응; need 기존 seen ID 제안, 메인 SCENES 수정 없음"
event: "progress_reaction"
condition: "joined(fox) AND seen(ending2) AND 실제 현장 가능·비경보; 최신 사건 반응으로만"
requiredJoins: ["fox"]
requiredSeen: ["ending2"]
cycleLStars: "실제 기존 SCENES seen; 레벨 숫자만으로 우회 금지"
location: "안전한 캠프 광장 또는 열린 기존 station"
cast: ["fox","cmd"]
purpose: "폐장 완료의 구체 결과에 반응"
conflictActionDecision: ["기존 사건 발생","모루의 경험에 비춰 반응","현재의 생활/동행 선택"]
lines: [{"who":"fox","text":"이제 기다리라는 방송은 안 나오겠네요. 오늘은 여기서 천천히 먹어요."}]
cue: "표정 및 지문; 실제 자원/능력치 변경 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "폐장 이후만; 기존 엔딩 불꽃과 동시 중복 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.ending2","CANON.md"]
```

### br_fox_call

```yaml
sceneID: "br_fox_call"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "preserve"
runtimeMapping: "MATE_LINES.fox.call"
event: "call"
condition: "joined(fox) AND 기존 최초 신호 획득"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — call"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"불렀어요? 도시락 싸 갈게."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
originalLine: "불렀어요? 도시락 싸 갈게."
```

### br_fox_star5

```yaml
sceneID: "br_fox_star5"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing star5 line separate from candidate optional star reserve; do not double-notify."]}
owner: "fox"
status: "correction"
runtimeMapping: "MATE_LINES.fox.star5"
event: "star5"
condition: "joined(fox) AND 기존 5성 도달 1회"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — star5"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"이제 손발이 좀 맞네요. 다음에도 같이 가요."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
originalLine: "손발 다 맞았네. 수건은 안 던져요. 같이 끝까지."
```

### br_fox_sortie

```yaml
sceneID: "br_fox_sortie"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 출격 카드/컷인 후보"
event: "sortie"
condition: "joined(fox) AND 실제 모루 대장 편성 출격 전"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — sortie"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"좋아요. 앞은 내가 맡죠."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
```

### br_fox_hero_base

```yaml
sceneID: "br_fox_hero_base"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "preserve"
runtimeMapping: "HEROES.fox.line"
event: "hero_base"
condition: "joined(fox) AND 현행 결과 외침/대장 기본 문구"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — hero_base"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"맞는 건 자신 있어요. 빈틈은 더 잘 보고."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
originalLine: "맞는 건 자신 있어요. 빈틈은 더 잘 보고."
```

### br_fox_shout

```yaml
sceneID: "br_fox_shout"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "correction"
runtimeMapping: "SHOUT_LINES.fox"
event: "shout"
condition: "joined(fox) AND 실제 대장 참여 및 s>=5, 기존 결과 외침"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — shout"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"들어와 봐. …거기까지."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
originalLine: "들어와 봐. 코너엔 내가 있어."
```

### br_fox_support

```yaml
sceneID: "br_fox_support"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "preserve"
runtimeMapping: "PETS.fox.line"
event: "support"
condition: "joined(fox) AND 실제 지원 역할 문구; 표시 계약 확인"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — support"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"빈틈 보인다. 거기!"}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
originalLine: "빈틈 보인다. 거기!"
```

### br_fox_win

```yaml
sceneID: "br_fox_win"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "correction"
runtimeMapping: "WIN_LINES.fox"
event: "win"
condition: "joined(fox) AND 실제 모루 대장 승리 및 s>=4"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — win"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"좋았어. 이제 돌아가죠."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
originalLine: "끝까지 섰어요. 수건은 오늘도 내 주머니에."
```

### br_fox_lose

```yaml
sceneID: "br_fox_lose"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 패배 결과 후보"
event: "lose"
condition: "joined(fox) AND 실제 모루 대장 패배"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — lose"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"오늘은 여기까지. 다시 준비해요."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
```

### br_fox_return

```yaml
sceneID: "br_fox_return"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 귀환/휴식 반응"
event: "return"
condition: "joined(fox) AND 실제 모루 참여 출격 종료·마을 복귀·현장 가능"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — return"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"수고했어요. 일단 좀 앉아요."}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
```

### br_fox_boss

```yaml
sceneID: "br_fox_boss"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "fox"
status: "proposed"
runtimeMapping: "신규 보스 카드/결과 컷인 후보"
event: "boss"
condition: "joined(fox) AND 실제 보스전 + 모루 대장 참여 + 해당 기존 카드/결과 확인"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "기존 호출/성/출격 카드/결과/마을 UI 해당 경로"
cast: ["fox","cmd"]
purpose: "전투 전문성과 자신감 — boss"
conflictActionDecision: ["실제 이벤트","해당 역할의 짧은 반응","전투 규칙·결과 불변"]
lines: [{"who":"fox","text":"오. 저건 좀 치겠는데?"}]
cue: "기존 컷인/결과/아이콘 활용; 판 중 새 글 없음"
estimatedReadingSeconds: 5
skipReplay: "선택 열람·스킵 허용; 재생 읽기 전용, 인연·보상·저장 변경 없음"
variants: "신규 표시 경로는 BR4/5 요청; 실제 참여·결과 확인 불가하면 생략. 카운터 미발동/전원 귀환/완벽 방어를 단정하지 않음. 호출은 신규 영입이 아님."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS.fox","main.js 3372,3663~3669","bond.js winLine/shoutOf"]
```

### br_fox_fire

```yaml
sceneID: "br_fox_fire"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing ending selection preserved."]}
owner: "fox"
status: "correction"
runtimeMapping: "FIRE_LINES.fox 한 줄 교정 후보; chronicle.fireLine 선택 로직 및 ending2 원문 구조 유지"
event: "ending2_fire"
condition: "기존 ending2 불꽃 후일담에서 fireLine이 fox 선택; 추가 인연 열람 전제 없음"
requiredJoins: ["fox"]
requiredSeen: []
cycleLStars: "기존 maxL>3; 별·회차 무관"
location: "마을의 진짜 불꽃놀이"
cast: ["fox","cmd"]
purpose: "국 두 그릇과 함께 있는 일상의 회수; 수건 공개 경로와 독립"
conflictActionDecision: ["불꽃놀이","모루가 두 그릇을 들고 옆에 앉음","천천히 함께 즐김"]
lines: [{"who":"narr","text":"밤. 진짜 불꽃놀이. 모루가 국 두 그릇을 들고 와 지휘관 옆에 앉는다. 「오늘은 천천히 먹어요.」 모루가 하늘을 올려다본다."}]
cue: "기존 불꽃과 국 두 그릇; 신규 결말/분기 없음"
estimatedReadingSeconds: 8
skipReplay: "기존 ending2/지난 이야기 처리 그대로; 새 보상 없음"
variants: "기존 문장 보존도 가능; 편집 권장은 수건을 생략한 이 후보. 개인 인연/캠프 미열람이어도 자연스러움. 다른 인물 선택 시 기존 로직 그대로."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js FIRE_LINES.fox 605","chronicle.js fireLine/linesOf","CANON.md ending2"]
originalLine: "밤. 진짜 불꽃놀이. 모루가 국 두 그릇을 들고 와 지휘관 옆에 앉는다. 수건은 주머니에 그대로 있다."
```

## D. 교차 검수와 구현 인계

- 보리 작가: br_fox_pair_bori_01/02의 전문성, 말투 및 상호 돌봄 검수. 기존 PLAZA_LINES.bori의 모루 언급은 보리 소유이므로 직접 수정하지 않음.
- 나비 작가: br_fox_pair_nabi_01/02의 과묵함, 실제 별30 소유·합류 비고정, 안전한 과녁/식사 자리 검수. 기존 PLAZA_LINES.nabi의 식사 농담은 나비 소유.
- 영차 작가: 공동 작업/휴식 장면은 영차 소유. 서로 무리한 힘겨루기 뒤 쉬는 가벼운 장면은 후보로 제안하되 새 공동 과거나 실제 부상 금지. 원고 제출 후 모루 대사 교차 검수.
- BR4/5: 3개 합류 흐름/5개 인연/4개 생활 pair의 선택 큐, 실제 station/소품/상대 부재/late-unlock, 복수 가드·알림 소비·seen/ack 분리. 기존 MATE_LINES/PAIR_LINES/PLAZA_LINES의 배열 위치와 q/s 보존. 확장형 중 하나만 노출. 기존 HEROES/PETS 수치나 설명, 제품 버전 변경 요청 없음. 신규 카운터 표정/충격 연출은 기존 이벤트 활용 가능한지 UX가 검증; 보스 카드와 스킬 발동 시점 혼동 금지.
- 폐기 후보: 원문 인연5 '수건 숨길 거예요'(상대 의사 무시), 기존 star5/승리 수건 언급(개인 공개 경로 우회 가능), 반복적 과식/낮잠 농담. 원문은 비교 필드에 보존. 기존 합류 대표 대사·원투/지원 기본 문구·호출·국밥 모닥불·벤치 대사는 유지 권장. 최종 채택은 BR4 및 사용자 검토.
- 점검: 각 인연은 팔씨름→곰 인형→소원 내기 실패→새 유니폼→내기 성공 및 공주님 안기의 다른 사건; 인연5는 앞 장면 열람 없이 이해 가능. 모루 자신의 새 비극 없음. 지휘관 새 발화 0. 캠프3 외 수건 고백 없음(원문 비교 필드 제외). 일상 신규 소품·상황이 없으면 생략. 메인 반응은 실제 seen 기반. 확장형, 신규 장면/복수 guard는 미구현으로 HOLD(제품 구현 단계); 문서 원고 검토와 구분. 제품 테스트/모바일·CI 실행 없음(문서 전용); 교차 작가 승인·BR4 최종 통합 검수 미완료.


## E. 2026-12-10 리워크 및 아트 인계

- 인연1·2 그대로 보존. #189 기존 후보는 외형 및 실제 장면 일치 여부로 재사용 판단. 인연3 기존 훈련 컷은 개정 복싱복·체형·표정과 소원 내기에 모두 부합하면 재사용 가능. 불일치 시 백업 후 신규 독립 CG 1장. 인연4/5 구 CG는 백업; 새 장면 기준 독립 일러스트 각 1장 목표.
- 인연3: 기존 제품의 얼굴·체형·식별색 그대로, 복싱용 스포츠 브라와 트렁크(복부·어깨가 자연스럽게 드러나는 운동복), 글러브를 끼고 자신 있게 웃으며 가드를 올린 장면. 건강미와 실력에서 비롯된 여유가 중심; 근육 과장·불필요한 노출 금지. 인연5 훈련복도 동일 디자인을 우선 검토하되 장면 가독성 우선.
- 인연4: 제품 원화 체형·얼굴·식별색 보존, 흑백 클래식 메이드복(프릴·리본), 국밥집에서 치맛자락을 펼치며 자신 있게 웃는 모습. 과한 근육·체형 변경 금지. 의상 시스템 추가 없음.
- 인연5: 훈련복/기존 외형, 뜻밖에 공주님 안기를 하는 모루의 자연스러운 힘과 여유. 지휘관은 기존 성인 여성 외형, 당황한 뒤 편안히 기댄 모습. 단일 컷에서 모루 표정·안기 동작 우선, 필요하면 지휘관 일부만 노출. 노골적 표현·강제적 접촉·성적 취향 명시 없음. CG 미확보 시 기존 후보 자동 채택 금지.
- 총괄 정합 요청: CANON/context/WRITING-GUIDE/CHARACTERS 및 BR4 manifest의 종전 인연4 고백·인연5 휴식 서술 교체, 경기 공개는 캠프3로 한정, 인연3~5 구 원문은 이력 전용. 친밀감 연출은 모루 개별 승인 범위이며 타인에게 자동 확대하지 않는다. BR4 L3 발견/합류 L6 후보 및 C2 우락이 단골 회복·국밥/외상 농담은 월드 총괄 소유; 기존 런타임 계약 표기 유지. 아트 총괄은 #189 manifest와 작업판 정합. 52개 ID·점수·보상·저장·전투·제품 코드 불변; 실제 통합과 시각 검수 HOLD.

## BG3 도트 제작용 장비 외형 참조

[모루 장비 SD 원화](../../../art-concepts/bg3-sd-roster-v2/weapons/05-moru.png) · [공통 장비 참조표](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md). 붉은 글러브 외형. 이 그림으로 권투 판정이나 장비 규칙을 변경하지 않는다. 서사 원문·기존 공개 조건·[CD-HR2](../../combat-design/CD-HR2-HERO-REWORK.md) 전투 규칙을 변경하지 않는다.

## BG3 도트 제작용 캐릭터 SD 원화

[모루 SD 제작 입력·승인 범위](../../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#fox) · [승인 투명 원화](../../../art-concepts/br-character/moru-sol/moru-fullbody-sol-v07-transparent.png) · [기본형](../../../art-concepts/bg3-sd-roster-v2/heroes/fox/basic-v06.png) · [전용 장비](../../../art-concepts/bg3-sd-roster-v2/weapons/05-moru.png) · [전투형](../../../art-concepts/bg3-sd-roster-v2/heroes/fox/combat-v06.png). SD 원화 참조이며 설정·제품 연결은 그대로 유지한다.

## BG3 전투 도트 제작 참조

[모루의 기본 정면·공격 정면·후면 8프레임](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md#영웅-fox). **이 세트가 최신 SD 정본이자 도트화 단일 입력**이다. 기존 SD 항목은 과거 이력 또는 다른 용도 참고이며 이 도트화에 대입하지 않는다. 붉은 글러브 가드와 양팔 전방 타격. 총기·투사체 없음. 전투 판정·서사·해금·제품 적용 상태는 변경하지 않는다.

## 본편 캐릭터성·코미디 운용 (2026-12-20 사용자 방향)

공통 규칙은 [WRITING-GUIDE](../WRITING-GUIDE.md#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향). 핵심 한두 가지만 남기고, 나머지 아이디어·장면 후보는 [보관 플롯](../COMEDY-PLOT-BACKLOG.md)에 둔다. 아래 대사는 방향 예시이며 확정 원고가 아니다. 기존 승인 대사·인연·해금·공개 가드는 바꾸지 않는다.

**핵심:** 좀비를 주먹으로 때려잡는 호쾌한 누님. 일상에선 곰인형·리본을 당당히 좋아한다.

- 본편의 재미는 짧고 시원한 행동 → 결과다(C1-P01 L5 원투, C1-P04 EP5 “아주 잘게 다져 버리게요.”). 권투 말은 한 단어로 끝내고 바로 행동한다.
- 쪽지가 회의를 열면 “밥부터 먹어요.”로 끊는 속도 차이는 기존 원고(C1-P03 EP3, ending1)로 충분하다.
- **보조 버릇:** 강적의 턱·어깨를 보는 한마디(“턱이 약해요.” “정면이 막히면 옆을 치면 돼요.”). 마음은 국밥 양으로 표시한다. 칭찬은 곱빼기, 장난은 정가·추가 요금이고(C1-P04 → C1-P05 기존), C02 안전한 자리에서 처음으로 뭉치에게 “…오늘은 서비스.” 새 리본을 보면 “이건 반칙인데요.” 하고 바로 안아 든다. 막내 이슬이 놀림당하면 대체로 이슬 편이다.
