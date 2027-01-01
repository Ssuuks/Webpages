# BR4 뭉치(mungchi) 독립 집필 원고 — 사용자 승인 리워크

> **2026-12-17 사용자 승인 — 전투 기본 공격 리워크(설계 정본, 제품 구현 전):** 기본 공격은 권총 단발. 일반 병사와 다른 색상의 탄환/피격 표현을 사용한다. 기존 확성기는 지휘·돌격 나팔 필살기·일상 상징으로 유지하며 기본 음파 공격만 폐기한다. [CD-HR2 전투 스펙](../../combat-design/CD-HR2-HERO-REWORK.md)이 아래 과거 기본 공격 기술 및 전투 아트 요구와 충돌할 경우 우선한다. 인물의 과거·인연·대사·해금은 변경하지 않는다.

**#223 D02 행적 (작가 전용, 공개 가드 유지):** 현재 29/당시 26세. 사고 뒤 공원 퍼레이드 진행 업무를 계속하며 하루·실종자 수색, 폐쇄 뒤 반년 수색, 대침식 이후 생존자 구조. 확성기 계속 사용. 공연과 구조 경험으로 리더십 형성. 하루 생사 확신 없음. 대침식 이후 하루의 이름·둘만의 약속과 당시 사건의 구체 기억은 흐려졌지만 찾고 싶다는 감정과 공연 습관은 남았다. P01 표지판/P04 추모비를 거쳐 P05 복구된 공원 조명에서 곰곰이라는 이름이 무의식적으로 떠오른다. 이유를 모르면서도 찾아가야 한다고 느껴 지휘관과 자발적으로 귀환한다. P06 L1의 무의식적 안내 습관과 본인의 당황, L5 짤랑과 옛 동료의 친근함, L10 공연 호흡의 단편, L11 곰곰이의 몸짓과 자동 반응, L15 직전 함께하던 사람의 감각을 거쳐 승리 뒤 이름·관계·약속·사고 기억이 연결된다. L15 고백은 누구를 찾았는지 깨닫는 순간이며 L20까지 생사·탈의 실제 상태는 알지 못한다. 고백 전까지 의도적으로 하루를 숨긴 것이 아니며 전면 기억 상실/완전 회복·진명 공개 아님; 실제 장면은 SCENARIO 소유. 진명 상실로 지휘관 즉시 인식 못함. confession 및 인연4/5 가드 유지. 폐쇄 후 생계·거처 HOLD. [공통 연표](../TIMELINE.md) 참조. 인연 구조/ID/보상 불변.

- 2026-12-10 C1-P01 사용자 승인: 15레벨(5×3), 프롤로그 L1 전, 뭉치 L1/모루 L5/보리 L10 발견, L15 우락이 격파 뒤 마을·영구 성장·정착. 첫 방어 P02 이후. 기존 레벨 표기는 제품/이력이며 이 배치가 우선. 모든 마을 기반 장면은 공통 town_open(P01 정착 완료) 이후; 인연 5개 원문/조건/순번/보상 불변. 신규 플레이 기준, 기존 권리 회수 금지.

- 2026-12-10 최종 편집 승인: #201 방향 유지, 인연1~5 대사/흐름 정돈. 확성기 관련 기존 대사 및 '진짜 하네?' 유지. 방울 공동 이벤트2·합류·일상 일부·패배·보리 진행 반응·분류 메타데이터 정합 보완. 
- 2026-12-10 사용자 승인: 인연1~5 재집필, 야간 순찰은 수상한 소리에 먼저 접근한 뒤 놀람, 인연4는 지휘관을 기다리는 힘겨움으로 정돈. 기존 54개 ID·점수·공개·메인·제품 계약 유지.
- 기존 BR3 승인 기준: #149 머지 main 5a096769dca822b13d028a0299d726b119eb6a3c (2026-12-09 KST). 작업 시작 시 main HEAD와 동일.
- 문서 후보 / BR4 통합 편집 및 교차 검수 전. 제품 코드, 정본, 저장, 성·별·인연·보상, 버전 불변.
- 출처: 승인본 AGENTS.md, BASE-REMASTER.md §§2~3, CANON/TIMELINE/RELATIONSHIPS/WRITING-GUIDE, 현재 cast/mungchi.md; CHARACTERS §3.1, SCENARIO §§0~3 및 두 엔딩, WORLD R7/R9/R10, STORY §§3~4/6/10. 실제 story.js, roster.js MATES/matesEarned, mates.js joinByProgress, bond.js, chronicle.js를 대조.
- 모든 신규 대사·지문·소품은 현재 생활 연출 제안이며 새 과거/인물/사고 사실이 아니다. 아래 조건식과 ID는 문서 manifest 후보이지 현재 실행되는 코드가 아니다.

## A. 인물의 목소리 및 공개 잠금

29세 성인 여성, 운영, 퍼레이드 진행 요원→경비대 대장. 귤빛 단발·장교 모자·노랑 스카프·확성기. 목소리는 부대 최강, 용기는 연습 중. 겁날수록 목소리가 커지지만 도망가지는 않는다. 문장을 짧게 끊고 안내 방송처럼 앞말을 던진 뒤 작은 실수를 인정한다. 모든 줄에 느낌표나 '지휘관!'을 붙이지 않는다. 대사는 상황과 행동의 인과가 성립하고 실제 사람이 말할 법한 문장이어야 한다. 감정을 설명하기 위해 뜻 모호한 비유나 억지 말장난을 사용하지 않는다. 첫 독해로 행동의 이유와 상대에게 원하는 바가 전달되는지 확인한다. 농담은 자신에게 향하고 구조 대상/상실을 희화화하지 않는다. 평상시에는 쇼맨십·자기애·장난기·귀여운 허세·식탐·털털함을 드러내며 부대원에게 사랑받는다. 퍼레이드는 즐겁고 행복했던 직업이다. 평상시 행동은 줄 정리, 소품 확인, 작은 음량 시험, 사람을 기다리는 일; 보리의 치료·방울의 통신·짤랑의 거래를 대신하지 않는다. 본편에서의 반응·반복 장치·페어는 문서 끝 [본편 캐릭터성·코미디 운용](#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향) 절을 따른다.

편집자 전용 사실(플레이어 표시 금지): 가족처럼 서로 가장 믿었던 하루의 부탁으로 사람들을 이끌어 살렸지만 하루를 두고 왔다. 구한 인원수는 모른다. confession 이전에는 평범한 옛 직업만, 하루 이름·약속·탈출/구체 사고·생사 언급 금지. confession 이후에도 사고 인과는 tape5, 지휘관 정체는 lastline, 촌장 공개 자인은 chief56, 마지막 배웅/아침은 ending2까지 잠근다. 41명과 하루를 합산하지 않고 지휘관 실명/새 대사/하루의 새 얼굴과 대사를 만들지 않는다. 친밀도는 우정·신뢰. 인연4/5와 캠프3은 기존 need:confession 유지; 선행 점수만으로 열지 않는다.

감정 곡선: L1 출격 전 지휘관을 깨운 사람 → L1 승리 뒤 구조받은 사람 곁에 스스로 선다 → 밝은 일상과 과도한 책임감의 대비 → 먼저 지치면 안 된다는 강박과 마지막까지 남겠다는 각오 → C1-P06 L15 죄책감의 이유 공개 및 동행 요청 → L20 동료 안전을 위해 곰곰이를 멈춤·빈 탈·기다림과 자발적 귀환 → C2 마지막 퍼레이드와 배웅 → 확성기를 내려놓고 일상을 이어 감.

사용자 추가 연기 방향: 평소에는 겁이 많고 장난스러우나 위험 앞에서는 웃음기가 사라지고 짧고 단호한 지시로 전환한다. 자신이 앞장서고 마지막까지 남겠다는 책임감이 강박으로 변해, 피로와 휴식을 무시하려는 모습을 보인다. 이는 영웅적 능력이나 트라우마 치료법이 아니라 죄책감이 남긴 결함이다. 상처나 자해를 직접 연출하지 않고 숨 가쁨·떨리는 손·표정 변화·쉬지 못하는 행동으로 표현한다. 인연1~3은 밝은 매력과 겁쟁이 대장의 행동, 인연4는 하루를 두고 온 죄책감과 자신도 무사히 돌아와야 하는 동료라는 깨달음 및 서로의 약속, 인연5는 함께 이룬 마을과 동료에 대한 신뢰로 둘 다 역할을 내려놓고 쉬는 보상이다. 둘 다 원래 군인이 아니며 놀이공원에서 사람을 안내하고 보호했던 공통점은 편집자 전용 관계 축이다. 지휘관 정체는 lastline 전 직접 노출하지 않는다. 지휘관은 일방적 구원자나 대리 책임자가 아니다. 이 인연은 선택 서사이며 메인 고백과 엔딩에 새 필수 사건을 추가하지 않는다. ending2 뒤 늦은 인연 개방은 회상형 대안으로 완결 감정을 되돌리지 않는다.  발견은 프롤로그 재연 금지; 선택으로 소유 취소 없음. 전투 중 새로운 대화 없음.

## B. 기존 메인 장면 보존 계약 (총괄 소유, 편집 없음)

| 실제 ID | 보존 범위 |
|---|---|
| prologue | L1 첫 출격 전; '일어나!' 및 숫자부대 명명 유지, 촌장 미등장 |
| raid_form | 실제 첫 수비대 생성, 기존 순서와 대사 유지 |
| br_puppy_discover / join_puppy | C1-P06 L5 NPC 재회는 발견 원본, C2 전투 합류는 join 원본; 짤랑 담당, confession 전 하루 언급 금지 |
| confession | C1-P06 L15 승리 뒤 기존 6행 및 어린 시절 관계 한 줄, 모닥불/무릎 확성기; 약속과 두고 온 일을 처음 공개 |
| ending1 | L20 빈 탈·귀환·광장 축하; 호출·지원1·완전 위임, 원정/무한모드 및 C2 기능 선개방 없음 |
| prologue2 / lastline / chief56 / parade | 기존 축제/정체 공개/책임 자인/최종 차, 뭉치 기존 발화 보존 |
| tape6 / ending2 | 기존 하루 세 줄만 허용, 41명 배웅 후 둘만의 퍼레이드·출구·폐장·불꽃 순서 유지 |

## C. 장면 원고 (YAML 집필 스키마)

사용자 추가 승인 방향: 인연 1~5는 각각 작은 사건을 가진 선택형 에피소드로 확장한다. 공통 WRITING-GUIDE의 현행 1~2줄 규격과 차이가 있어 BR4 승인 전 확장형은 BR4 사용자 승인 원고이며 실제 UI 적용은 BR-C/UX 검토 전 후보로만 취급한다. `compactFallback`은 기존 1~2줄 UI에 적용할 교정 대안, `originalLine`은 원문 비교용이다. 세 형태를 동시에 노출하지 않는다. 기존 인연 점수·단계·need·알림 소비는 불변이며, 장면을 읽지 않아도 성장에 영향 없다. 다른 캐릭터에 동일 분량 강제하지 않는다.

각 블록은 독립 매핑. status=preserve는 원문 유지, correction은 교정 후보, proposed는 신규/확장 후보. 읽기 시간은 예상치이며 자동 진행 아님. 조건의 실제 API/복수 guard·신규 큐는 BR4/5 검토 사항. 연출 소품이 없으면 배치나 소비를 새로 요구하지 않으며 안전한 대체 또는 생략. 신규 장면은 사용자의 탭으로 진행한다.

### br_mungchi_discover

```yaml
sceneID: "br_mungchi_discover"
placement: {"state":"reference_only","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 EP1 reference","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","L1 이후 독립 발견 컷을 제거하되 ID·원문 보존."],"flowCandidate":"I"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "BR4 검토 후 매핑; 현재 미구현"
event: "reference_only_no_separate_replay"
condition: "별도 자동/선택 표시 없음; 기존 ID 및 원문 보존"
requiredJoins: []
requiredSeen: ["prologue"]
cycleLStars: "P01 EP1 참고 원고"
location: "고갯길 집결지(참고)"
cast: ["mungchi","cmd"]
purpose: "이미 만난 진행 요원을 동료 후보로 발견; 구조의 이유를 짧게 체험"
conflictActionDecision: ["돌아오는 사람을 맞이할 준비가 서툴다","확성기 줄을 펴고 대기선을 만든다","혼자 돌아온 사람을 곁에 두고 일행을 찾아 준다"]
lines: [{"who":"narr","text":"뭉치가 모래 위에 짧은 줄을 긋는다. 확성기 줄이 발에 엉킨다."},{"who":"mungchi","text":"자, 돌아오면 이쪽으로! 줄 맞춰서 천천히!"},{"who":"mungchi","text":"혼자 돌아온 사람은 내 옆에 서. 일행이 오면 같이 찾아보자."},{"who":"mungchi","text":"지휘관! 다음에도 네가 세고 내가 부를까?"},{"who":"narr","text":"뭉치가 확성기를 고쳐 멘다."}]
cue: "줄을 풀고 입구 쪽을 가리킨다; 과장된 미소 뒤 잠깐 주춤"
estimatedReadingSeconds: 13
skipReplay: "독립 신규 재생 없음; 구 저장의 기존 읽기 기록 보존"
variants: "프롤로그와 join_mungchi로 첫 만남 및 합류 완결; 원문은 참고용."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js SCENES.prologue 127~137","chronicle.js firstSortie/recallDue","BASE-REMASTER.md §2"]
```

### join_mungchi

```yaml
sceneID: "join_mungchi"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 L1 post","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"M"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "기존 SCENES join_mungchi when.join; ID 및 기존 핵심 대사 보존, 결과 뒤 확장 후보"
event: "after_C1_P01_L1_victory"
condition: "P01 L1 승리 AND 실제 소유; 프로그레스 지급과 표시 분리"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "C1-P01 L1 승리 뒤; 별 무관, 기존 소유 복구 유지"
location: "고갯길 집결지, 실제 결과 뒤"
cast: ["mungchi","cmd","folk"]
purpose: "구조된 사람을 함께 맞이하며 사람을 부르는 뭉치와 세는 지휘관의 호흡을 확인하고 합류"
conflictActionDecision: ["귀환한 사람이 줄 끝에서 머뭇거림","뭉치가 먼저 사람을 부르고 지휘관이 그 사람까지 셈","각자 잘하는 일을 함께하고 뭉치가 앞장서기로 선택"]
lines: [{"who":"narr","text":"뭉치가 출발하려기에 손을 들었다."},{"who":"narr","text":"저 멀리 한 사람이 뛰어왔다."},{"who":"mungchi","text":"어? 한 명 더 있었어?"},{"who":"mungchi","text":"거기! 이리 와! 여기 자리 있어!"},{"who":"narr","text":"마지막 한 명이 줄에 섰다. 다시 숫자를 셌다."},{"who":"mungchi","text":"오, 너 이런 거 잘한다?"},{"who":"mungchi","text":"좋아! 앞으로 너는 숫자를 세고, 내가 사람들을 부를게."},{"who":"mungchi","text":"아무도 빠뜨리지 말고 가자!"},{"who":"mungchi","text":"봤지? 숫자는 거짓말 안 해. 이제 내가 앞장선다!"}]
cue: "먼저 다가가는 뭉치와 숫자를 세는 지휘관의 자연스러운 협업; 확성기를 들어 앞장섬"
estimatedReadingSeconds: 25
skipReplay: "기존 scene seen은 시작/스킵 포함; 지급과 별도. 지난 이야기 읽기 전용; 카드 확인은 별도 큐 요청"
variants: "발견 미시청에도 독립 성립. 늦은 재생은 회상. 실제 병력 증감/추가 구조/지원 개방 의미 없음. 기존 보유자 강제 신규 카드 금지"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 139~141","roster.js MATES/matesEarned","mates.js joinByProgress","CANON.md","SCENARIO.md (현재 사건 앵커)"]
```

### br_mungchi_settle

```yaml
sceneID: "br_mungchi_settle"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 town_open","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"T","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "신규 첫 정착 큐; 기존 town return/획득 확인을 분리하여 연결 요청"
event: "first_safe_town_after_P01_completion"
condition: "joined(mungchi) AND town_open AND P01 정착 완료 AND 실제 현장 가능·비경보; 선택 표시"
requiredJoins: ["mungchi"]
requiredSeen: ["join_mungchi"]
cycleLStars: "C1-P01 L15 승리 및 마을 개방 이후; 별 무관"
location: "열린 동료 숙소 앞 또는 캠프 광장"
cast: ["mungchi","cmd"]
purpose: "마을의 역할 확보와 과도한 책임감의 가벼운 전조"
conflictActionDecision: ["정리할 자리가 아직 없다","점검 표시를 세우고 동료의 빈 자리를 남긴다","돌아올 때마다 맞이하겠다고 한다"]
lines: [{"who":"narr","text":"뭉치가 확성기를 바닥에 놓았다가 다시 집는다."},{"who":"mungchi","text":"여기 내 자리 맞지? 그럼 돌아오는 사람들은 내가 맞이할게!"},{"who":"mungchi","text":"아침이든 밤이든 내가 있을게. …아, 잠은 언제 자지?"},{"who":"narr","text":"뭉치가 웃으며 확성기를 고쳐 멘다."},{"who":"mungchi","text":"지휘관, 돌아오면 나한테 꼭 얼굴 보여 줘!"}]
cue: "밝게 웃다 출입구를 바라봄"
estimatedReadingSeconds: 13
skipReplay: "선택 컷; 획득 카드 확인/닫기와 분리, 지급 없음; 읽기 전용 회상만"
variants: "숙소 잠김/동선 차단이면 광장 안전 지점. 같은 정산 여러 합류는 기존 SCENES 순서 및 큐 우선순위; 과거 보유자는 신규 획득으로 취급하지 않음. 경보/부재 시 보류 또는 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["BASE-REMASTER.md §2","STORY.md §6 건물표"]
```

### br_mungchi_bond_01

```yaml
sceneID: "br_mungchi_bond_01"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "BOND_LINES.mungchi[0] 기존 단계/need 유지; compact 대체 후보, 확장 장면은 BR4 승인 및 새 표시 계약 필요"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=1 AND p>=0"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 벤치 또는 실제 열린 캠프 휴식 자리"
cast: ["mungchi","cmd"]
purpose: "빵을 나누는 친근함과 참지 못하는 식탐"
conflictActionDecision: ["빵을 반 나눔","큰 쪽에서 떼어 먹다가 양쪽이 작아짐","지휘관에게 먼저 고르라고 함"]
lines: [{"who":"narr","text":"광장 벤치에 앉아 빵을 꺼낸 뭉치와 눈이 마주쳤다."},{"who":"mungchi","text":"지휘관! 마침 잘 왔다. 이거 반 나눠 줄게."},{"who":"narr","text":"뭉치가 빵을 두 조각으로 나눴다."},{"who":"mungchi","text":"어라? 이쪽이 좀 더 크네."},{"who":"narr","text":"뭉치가 큰 쪽에서 한 입 떼어 먹었다."},{"who":"mungchi","text":"음…… 이번엔 이쪽이 더 큰데?"},{"who":"narr","text":"이번엔 반대쪽에서 한 입. 뭉치가 작아진 두 조각을 내려다봤다."},{"who":"mungchi","text":"……아하하! 미안, 미안!"},{"who":"mungchi","text":"자, 얼른 골라! 더 먹기 전에!"}]
cue: "그릴 순간: “자, 얼른 골라! 더 먹기 전에!” / 화면: 벤치에 앉은 뭉치를 마주 본 시점. 양손에 작아진 빵 두 조각을 내민다 / 표정: 들킨 듯 활짝 웃는 얼굴, 입가 빵 부스러기 / 주의: 빵이 크게 남아 보이면 안 된다. 둘 다 작아진 것이 웃음이다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 25
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 이미 공개된 저장에 강제 재알림 없음. 확장형은 기존 인연 알림을 대체하는 선택 열람 후보; compactFallback과 중복 노출 금지. 소품/자리가 없으면 compact만, 보상·실제 행동·이동 변경 없음. 전 단계 실제 열람 불필요. 방울 인연5와 동일한 생활 일화로 정합; 방울 실제 열람·합류를 이 장면의 조건으로 추가하지 않음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond"]
originalLine: "지휘관! 인원 점검 같이 하자! …아, 둘이면 금방 끝나네. 하하."
compactFallback: [{"who":"narr","text":"뭉치가 빵을 반으로 나누고 큰 쪽에서 조금씩 떼어 먹자 둘 다 작아졌다."},{"who":"mungchi","text":"……아하하! 미안, 미안! 자, 얼른 골라! 더 먹기 전에!"}]
title: "공평하게 반씩!"
```

### br_mungchi_bond_02

```yaml
sceneID: "br_mungchi_bond_02"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "BOND_LINES.mungchi[1] 기존 단계/need 유지; compact 대체 후보, 확장 장면은 BR4 승인 및 새 표시 계약 필요"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=2 AND p>=10"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 캠프의 안전한 자리"
cast: ["mungchi","cmd","folk"]
purpose: "옛 사진을 보고 따라 하는 쇼맨십, 부대원들의 환호, 지휘관만의 특별한 사진. 공연의 구체 기억은 P06까지 드러내지 않는다."
conflictActionDecision: ["부대원들이 빌린 옛 사진을 보고 포즈를 요청","뭉치가 사진을 다시 보고 자세를 흉내 내며 함께 웃음","지휘관 사진에만 사인"]
lines: [{"who":"narr","text":"낡은 사진 한 장이 눈앞에 불쑥 들어왔다."},{"who":"narr","text":"반짝이는 푸른 옷. 사진 속 뭉치는 무대 위에서 브이를 하며 웃고 있었다."},{"who":"mungchi","text":"이게 언제였는진 모르겠어. 근데 나, 이렇게 화려했어?"},{"who":"mungchi","text":"사진만 보면 나, 꽤 인기 있었겠는데?"},{"who":"narr","text":"부대원 하나가 사진 속 포즈를 보여 달라고 했다."},{"who":"mungchi","text":"잠깐. 사진 좀 다시 보자!"},{"who":"narr","text":"사진을 흘끗 보더니 한 손으로 브이를 하고, 다른 손바닥을 활짝 폈다."},{"who":"mungchi","text":"자, 여러분! 오늘도 신나게 놀다 가세요!"},{"who":"narr","text":"박수가 터졌다. 뭉치가 신이 나서 브이를 더 높이 들었다."},{"who":"mungchi","text":"아하하! 사진이랑 비슷했어?"},{"who":"narr","text":"사진을 다시 내밀었다."},{"who":"mungchi","text":"어? 지휘관도 웃었네?"},{"who":"mungchi","text":"잠깐만. 네 건 특별히 사인도 해 줄게."},{"who":"narr","text":"뭉치가 사진을 뒤집었다. 뒷면에 사인이 큼직하게 남았다."},{"who":"mungchi","text":"잘 간직해! 나중에 내가 더 유명해지면 귀해지는 거야!"}]
cue: "그릴 순간: “네 건 특별히 사인도 해 줄게.” / 화면: 기존 그림 두 장 유지(옛 사진, 브이 포즈) / 표정: 신이 나서 브이를 높이 든 얼굴 / 주의: 사진 속에 하루나 사고 흔적을 넣지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 42
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 이미 공개된 저장에 강제 재알림 없음. 확장형은 기존 인연 알림을 대체하는 선택 열람 후보; compactFallback과 중복 노출 금지. 소품/자리가 없으면 compact만, 보상·실제 행동·이동 변경 없음. 전 단계 실제 열람 불필요. 짤랑 거래·판매·실제 아이템 지급 없음. 사진 속 하루 및 사고 단서 금지. 엔딩 전후 모두 성립."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond"]
originalLine: "광장에서 확성기 연습 할 건데 같이 할래? 너는 숫자만 세. 내가 크게 외칠게!"
compactFallback: [{"who":"narr","text":"뭉치가 사진을 보고 자세를 따라 한 뒤 지휘관의 사진에만 사인한다."},{"who":"mungchi","text":"네 건 특별히 사인도 해 줄게. 잘 간직해! 나중에 내가 더 유명해지면 귀해지는 거야!"}]
title: "대장님의 친필 사인"
```

### br_mungchi_bond_03

```yaml
sceneID: "br_mungchi_bond_03"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "BOND_LINES.mungchi[2] 기존 단계/need 유지; compact 대체 후보, 확장 장면은 BR4 승인 및 새 표시 계약 필요"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=3 AND p>=30"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "캠프/마을 안쪽의 안전한 순찰 동선"
cast: ["mungchi","cmd"]
purpose: "위험할지도 모르는 소리에 먼저 나서는 대장, 뒤늦게 드러나는 겁과 갭 모에"
conflictActionDecision: ["순찰 중 어두운 곳에서 수상한 소리를 들음","뭉치가 위험 여부를 확인하려고 먼저 접근","갑자기 굴러오는 양동이에 놀라 매달리고 안심한 뒤 다시 앞장섬"]
lines: [{"who":"narr","text":"같이 야간 순찰을 돌다가 뭉치가 걸음을 멈췄다."},{"who":"narr","text":"어두운 골목에서 뭔가 긁히는 소리가 났다."},{"who":"mungchi","text":"쉿. 잠깐만."},{"who":"narr","text":"뭉치의 표정이 굳었다."},{"who":"mungchi","text":"저쪽에 뭐가 있는 것 같아. 내가 먼저 볼게."},{"who":"narr","text":"뭉치가 손전등을 들고 다가갔다. 빈 양동이가 발치로 요란하게 굴러왔다."},{"who":"mungchi","text":"꺄아아악!"},{"who":"narr","text":"뭉치가 내 팔에 매달렸다."},{"who":"narr","text":"손전등 불빛 너머로 양동이가 데굴데굴 굴렀다."},{"who":"mungchi","text":"……뭐야. 양동이였어?"},{"who":"narr","text":"뭉치가 길게 숨을 내쉬었다."},{"who":"mungchi","text":"아으…… 진짜 무서웠다."},{"who":"narr","text":"웃음이 터졌다. 뭉치가 그제야 내 팔을 내려다봤다."},{"who":"mungchi","text":"아, 웃지 마! 깜짝 놀랐단 말이야!"},{"who":"narr","text":"뭉치가 팔을 놓고 모자를 고쳐 쓰더니 앞장섰다."},{"who":"mungchi","text":"자! 순찰 계속한다!"},{"who":"narr","text":"몇 걸음 가더니 슬쩍 돌아봤다."},{"who":"mungchi","text":"……좀 가까이 붙어서 와."}]
cue: "그릴 순간: “아으…… 진짜 무서웠다.” / 화면: 팔에 매달린 뭉치를 가까이서 내려다보는 시점. 손전등 빛 끝에 굴러간 양동이 / 표정: 놀람이 풀린 안도와 머쓱함, 비뚤어진 모자 / 주의: 진짜 위험처럼 어둡게 그리지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 46
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 이미 공개된 저장에 강제 재알림 없음. 확장형은 기존 인연 알림을 대체하는 선택 열람 후보; compactFallback과 중복 노출 금지. 소품/자리가 없으면 compact만, 보상·실제 행동·이동 변경 없음. 전 단계 실제 열람 불필요. 안전 구역 내 생활 연출. 실제 위험/전투 트리거 아님; ending2 이후도 가벼운 순찰 코미디로 성립."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond"]
originalLine: "트럭 위에서 보니까 길이 짧아 보여. 지휘관이 세어 주면 더 짧아."
compactFallback: [{"who":"narr","text":"수상한 소리를 듣고 먼저 확인하러 간 뭉치가 굴러온 양동이에 놀라 지휘관에게 매달린다."},{"who":"mungchi","text":"……뭐야. 양동이였어? 아으…… 진짜 무서웠다. 아, 웃지 마! 자, 좀 가까이 붙어서 와."}]
title: "대장님의 야간 순찰"
```

### br_mungchi_bond_04

```yaml
sceneID: "br_mungchi_bond_04"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "BOND_LINES.mungchi[3] 기존 단계/need 유지; compact 대체 후보, 확장 장면은 BR4 승인 및 새 표시 계약 필요"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=4 AND p>=60 AND seen(confession)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "캠프/마을 입구의 조용한 벤치"
cast: ["mungchi","cmd"]
purpose: "귀환을 기다리는 걱정에서 서로의 닮은 책임감을 알아보고 무사 귀환을 약속"
conflictActionDecision: ["귀환하는 지휘관을 걱정하며 기다림","걱정 섞인 잔소리 끝에 자신도 같은 행동을 해왔음을 스스로 깨달음","하루 이후의 불안과 지휘관을 기다리는 마음을 털어놓고 먼저 손을 잡으며 상호 귀환 약속"]
lines: [{"who":"narr","text":"늦은 저녁, 먼저 돌아온 부대원들이 하나둘 숙소로 향했다."},{"who":"narr","text":"입구를 서성이던 뭉치가 나를 보자마자 뛰어왔다."},{"who":"mungchi","text":"지휘관!"},{"who":"mungchi","text":"야, 왜 이렇게 늦었어! 어디 다친 데는 없어?"},{"who":"narr","text":"고개를 저었다."},{"who":"mungchi","text":"다들 먼저 보내고 너는 맨날 마지막에 오고! 그러다가 무슨 일이라도 생기면……."},{"who":"narr","text":"뭉치가 말을 멈췄다."},{"who":"mungchi","text":"……하하. 내가 할 말은 아니네."},{"who":"narr","text":"뭉치가 벤치에 앉았다. 그 옆에 앉았다."},{"who":"mungchi","text":"하루를 두고 온 뒤로는 좀 그렇더라."},{"who":"mungchi","text":"쉬고 있으면 자꾸 그날 생각이 나. 내가 조금만 더 버텼으면 어땠을까 싶고."},{"who":"narr","text":"뭉치가 모자를 벗어 무릎에 올려뒀다."},{"who":"mungchi","text":"그래서 차라리 내가 나가 있는 게 마음은 편했어."},{"who":"narr","text":"한동안 둘 다 말이 없었다."},{"who":"mungchi","text":"……근데 오늘 네가 안 오니까, 별생각이 다 들더라."},{"who":"mungchi","text":"나…… 너까지 기다리는 건 너무 힘들어."},{"who":"narr","text":"뭉치가 내 손을 잡았다."},{"who":"mungchi","text":"그러니까 꼭 돌아와. 알았지?"},{"who":"narr","text":"뭉치의 손을 마주 잡고 고개를 끄덕였다."},{"who":"mungchi","text":"……응. 나도."},{"who":"mungchi","text":"나도 꼭 돌아올게."}]
cue: "그릴 순간: “그러니까 꼭 돌아와. 알았지?” / 화면: 밤 벤치에 나란히 앉아 뭉치가 먼저 내 손을 잡는다. 모자는 무릎 위 / 표정: 평소와 다른 여린 진지함, 눈가에 옅은 물기 / 주의: 개그 표정 금지. 하루의 모습이나 회상 그림 금지. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 57
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 이미 공개된 저장에 강제 재알림 없음. 확장형은 기존 인연 알림을 대체하는 선택 열람 후보; compactFallback과 중복 노출 금지. 소품/자리가 없으면 compact만, 보상·실제 행동·이동 변경 없음. 전 단계 실제 열람 불필요. confession 이후. 실제 전투 결과나 병력 전원 무손실을 주장하지 않는 선택 생활 장면; 특정 정산에 강제 연결하지 않음. tape5/lastline/chief56/ending2 선공개 금지. ending2 이후 최초 공개는 과거 회상형 compact만: '그때는 하루를 두고 온 뒤로 쉬는 것도 힘들었어. 네가 늦게 돌아오면 더 힘들었고. 서로 무사히 돌아오자고 약속했지.' 새 과로/트라우마 재발 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond"]
originalLine: "하루 얘기, 처음 한 게 너라서 다행이야. 이제 그 이름 부르는 거 조금 덜 무서워."
compactFallback: [{"who":"narr","text":"귀환이 늦은 지휘관에게 화를 내던 뭉치는 자신도 늘 마지막에 돌아온다는 사실을 깨닫는다."},{"who":"mungchi","text":"하루를 두고 온 뒤로 차라리 내가 나가 있는 게 마음은 편했어. 나…… 너까지 기다리는 건 너무 힘들어. 그러니까 꼭 돌아와. 나도 꼭 돌아올게."}]
title: "너도 돌아와야지"
```

### br_mungchi_bond_05

```yaml
sceneID: "br_mungchi_bond_05"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "BOND_LINES.mungchi[4] 기존 단계/need 유지; compact 대체 후보, 확장 장면은 BR4 승인 및 새 표시 계약 필요"
event: "bond_stage_news"
condition: "joined(mungchi) AND syncBond next=5 AND p>=100 AND seen(confession)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "열린 동료 숙소 또는 안전한 캠프 휴식 자리(숙소 CG 후보)"
cast: ["mungchi","cmd"]
purpose: "함께 이룬 마을과 성장한 동료들을 믿고 둘 다 편하게 쉴 수 있는 관계"
conflictActionDecision: ["쉬는 날 숙소를 찾음","함께 키운 마을과 부대원을 보며 잘해 냈다고 말함","대장도 지휘관도 하지 않기로 하고 숨다가 배고픔으로 마무리"]
lines: [{"who":"narr","text":"모처럼 쉬는 날. 뭉치의 숙소를 찾았다."},{"who":"narr","text":"뭉치가 티셔츠에 반바지 차림으로 늘어져 있었다."},{"who":"mungchi","text":"어, 지휘관 왔어?"},{"who":"narr","text":"낯선 차림에 눈길이 갔다."},{"who":"mungchi","text":"아하하! 왜? 나도 이런 옷 입는다고!"},{"who":"mungchi","text":"애들이 나보고 쉬래. 자기들이 알아서 한다고."},{"who":"narr","text":"창밖으로 부대원들이 인사를 나누며 지나갔다."},{"who":"mungchi","text":"참, 언제 이렇게 컸는지."},{"who":"mungchi","text":"처음엔 다들 어디서 재우나 그 걱정부터 했잖아."},{"who":"mungchi","text":"하하! 우리 꽤 잘해 냈지?"},{"who":"mungchi","text":"너랑 같이하길 잘했다. 정말로."},{"who":"narr","text":"뭉치가 옆자리를 톡톡 두드렸다."},{"who":"mungchi","text":"자, 이리 와. 너도 좀 쉬어."},{"who":"mungchi","text":"오늘은 나도 대장 안 할 거니까, 너도 지휘관 하지 마!"},{"who":"narr","text":"옆에 앉았다. 밖에서 “대장님, 쉬고 계시죠?” 했다."},{"who":"mungchi","text":"어! 내가 숫자부대 돌격대장 뭉……!"},{"who":"narr","text":"뭉치가 제 입을 막고 이불을 뒤집어썼다."},{"who":"mungchi","text":"……나 잔다고 해."},{"who":"narr","text":"둘이 숨을 죽였다. 꼬르륵 소리가 났다."},{"who":"mungchi","text":"……근데 뭐 먹을 거 안 가져왔어?"}]
cue: "그릴 순간: “자, 이리 와. 너도 좀 쉬어.” / 화면: 침대에 기대어 옆자리를 두드리는 뭉치. 창밖에 지나가는 부대원들 / 표정: 힘을 다 뺀 환한 웃음 / 주의: 제복과 확성기는 뒤쪽에 걸어 둔다. 이불 장면을 야릇하게 그리지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 59
skipReplay: "기존 인연 알림 소비만; p/s 재설정·재지급 없음; 재생은 읽기 전용"
variants: "앞 단계 잠기면 s 보류, p 계속 쌓임. 이미 공개된 저장에 강제 재알림 없음. 확장형은 기존 인연 알림을 대체하는 선택 열람 후보; compactFallback과 중복 노출 금지. 소품/자리가 없으면 compact만, 보상·실제 행동·이동 변경 없음. 전 단계 실제 열람 불필요. confession 이후. ending1/2 완료 가정 금지. 실제 비번/위임/시설 업그레이드/시간 소비 시스템 없음; 부대원이 알아서 한다는 대사는 생활 연출이며 자동 방어 계약과 무관. 숙소 미개방 시 안전 휴식 자리 compact. 영차 인연5의 꾸밈·홍조·포옹과 구별. 인연4의 트라우마 재설명 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 445~452","bond.js BOND/lineOpen/syncBond"]
originalLine: "약속할게. 이번엔 안 도망가. 끝까지 같이 세. 마지막 한 명까지!"
compactFallback: [{"who":"narr","text":"휴일, 사복 차림의 뭉치가 성장한 부대원들을 믿고 편하게 쉬다가 지휘관을 반긴다."},{"who":"mungchi","text":"그땐 사람들 데려와도 어디서 재워야 하나부터 걱정했잖아. 하하! 우리 꽤 잘해 냈지? 너랑 같이하길 잘했다. 자, 오늘은 둘 다 비번! ……뭐 먹을 거 안 가져왔어?"}]
title: "오늘은 둘 다 비번"
```

### br_mungchi_camp_01

```yaml
sceneID: "br_mungchi_camp_01"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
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
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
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
lines: [{"who":"mungchi","text":"이 확성기 끄면 내 목소리 작게 들려?"}]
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
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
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
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "mungchi"
status: "correction"
runtimeMapping: "PLAZA_LINES.mungchi[0] 문구 교정; 광장 한 줄 0"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"자, 왼쪽을 보시면 마을 최고의 인기인 뭉치 대장님이 계십니다!"}]
cue: "비둘기 쪽 손가락"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_02

```yaml
sceneID: "br_mungchi_daily_02"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
lines: [{"who":"mungchi","text":"이거 봐, 확성기 건전지 갈았어! 이제 마을 끝에서도 다 들려! …너무 잘 들리나?"}]
cue: "스위치 토글"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_03

```yaml
sceneID: "br_mungchi_daily_03"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "mungchi"
status: "correction"
runtimeMapping: "PLAZA_LINES.mungchi[2] 문구 교정; 광장 한 줄 2"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"오늘 나 좀 멋있지 않아? …아, 평소에도 그렇긴 하지!"}]
cue: "작게 흥얼거림"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_04

```yaml
sceneID: "br_mungchi_daily_04"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"L","anchor":"later_context"}
owner: "mungchi"
status: "correction"
runtimeMapping: "PLAZA_LINES.mungchi[3] 문구 교정; 광장 한 줄 3"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi AND joined(puppy)"
requiredJoins: ["mungchi","puppy"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "생활 속 점검·허세·배려"
conflictActionDecision: ["평범한 생활 소품","짧은 몸짓/말","다른 사람을 맞이할 준비"]
lines: [{"who":"mungchi","text":"짤랑이 내 퍼레이드 진행 흉내를 내더라? 하하! 제법인데?"}]
cue: "모자 챙 가리기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "짤랑 미보유면 풀에서 제외. 타인의 실제 거래를 새로 실행하지 않음"
crossReview: ["총괄 (요청)","짤랑 (기존 상대 언급 검수 요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_05

```yaml
sceneID: "br_mungchi_daily_05"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
purpose: "식사"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"아까 먹은 건 간식이고, 지금 먹는 건 점심이지. 왜?"}]
cue: "배를 쓰다듬음"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_06

```yaml
sceneID: "br_mungchi_daily_06"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P03 L10~14"}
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
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_07

```yaml
sceneID: "br_mungchi_daily_07"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
purpose: "옛 직업"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"예전엔 손님이 한 명만 있어도 엄청 크게 인사했어. 하하! 지금도 그렇긴 하네."}]
cue: "볼을 문지름"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_08

```yaml
sceneID: "br_mungchi_daily_08"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L6~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
purpose: "날씨"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"오늘 애들이 나 몰래 내 흉내를 내더라? 내가 언제 그렇게 소리를 질렀다고!"}]
cue: "모자 챙을 잡음"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_09

```yaml
sceneID: "br_mungchi_daily_09"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
lines: [{"who":"mungchi","text":"지휘관! 차렷! …아하하! 진짜 하네?"}]
cue: "모자 챙 누르기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_10

```yaml
sceneID: "br_mungchi_daily_10"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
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
purpose: "마을 정리"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"아까 광장에서 넘어질 뻔했는데 아무도 못 봤겠지? …너 봤어?"}]
cue: "길 가장자리 가리킴"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_11

```yaml
sceneID: "br_mungchi_daily_11"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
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
purpose: "휴식"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"귀신? 에이, 그런 게 어딨어! …오늘 같이 순찰 갈래?"}]
cue: "하품"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_12

```yaml
sceneID: "br_mungchi_daily_12"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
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
purpose: "복장"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"모자 벗으니까 나 못 알아보는 사람도 있더라. 얼굴도 좀 기억해 달라고!"}]
cue: "스카프 정리"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_13

```yaml
sceneID: "br_mungchi_daily_13"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"p04_scene_craft_user_direction","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"mungchi","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated.","P04 story anchor/craft; original runtime guard retained until migration."]}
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
purpose: "식사"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"아, 배부르다. 잠깐만 누워야지. …대장 휴식 훈련이라고 해 둘까?"}]
cue: "식사 권하는 손짓"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_14

```yaml
sceneID: "br_mungchi_daily_14"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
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
purpose: "공연"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"오늘 지나가는 사람한테 인사했더니 웃어 주더라. 별거 아닌데 기분 좋네."}]
cue: "웃으며 손 흔듦"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_15

```yaml
sceneID: "br_mungchi_daily_15"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"mungchi","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "mungchi"
status: "approved"
runtimeMapping: "PLAZA_LINES 확장 후보; station 조건형 연출은 BR5/UX 별도 요청"
event: "plaza_visit_line"
condition: "joined(mungchi) AND plazaOpen AND 오늘 방문자=mungchi"
requiredJoins: ["mungchi"]
requiredSeen: []
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "여가"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"narr","text":"광장에서 퍼레이드 음악이 흘러나왔다."},{"who":"mungchi","text":"퍼레이드 음악만 들으면 나도 모르게 몸이 움직인다니까."},{"who":"mungchi","text":"한번 보여 줘?"}]
cue: "박수 두 번"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_16

```yaml
sceneID: "br_mungchi_daily_16"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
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
purpose: "동행"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"지휘관, 뭐 맛있는 거 먹으러 가자. 오늘은 내가 쏜다!"}]
cue: "손짓; 실제 이동 강제 없음"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_17

```yaml
sceneID: "br_mungchi_daily_17"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L6~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_18

```yaml
sceneID: "br_mungchi_daily_18"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R3","anchor":"after_settle_and_existing_guard","publicBondCandidate":3,"requiresActualCombatOwnership":true,"notes":["Check prior wake-up context; no invented actual-read link.","Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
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
purpose: "수면"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"지휘관, 내가 깨워 줬던 거 기억나? 내일 아침엔 네가 좀 깨워 줘!"}]
cue: "기지개"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_19

```yaml
sceneID: "br_mungchi_daily_19"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P03 L5~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","notes":["Prior firstOfferCandidate: P02 L11~14; P03 recommendation only if unread. Eligibility unchanged."]}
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
purpose: "주민"
conflictActionDecision: ["일상의 작은 상황","자연스러운 반응","가벼운 대화 또는 배려"]
lines: [{"who":"mungchi","text":"새로 온 사람한테 쉴 곳 알려 줬어. 처음 오면 헤맬 수 있잖아."}]
cue: "캠프 방향 안내"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_daily_20

```yaml
sceneID: "br_mungchi_daily_20"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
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
lines: [{"who":"mungchi","text":"지휘관! 자리 맡아 놨어. 여기 앉아!"}]
cue: "옆 자리 털어 주기"
estimatedReadingSeconds: 4
skipReplay: "현행 tapPlaza 하루 1회; 대사 확장으로 점수·방문자 수 변경 금지"
variants: "소품/위치는 연출 후보; 해당 소품 미배치 시 중립 손짓 또는 해당 후보 제외. 현행 spot 무관 텍스트는 총괄이 선택. 경보/부재로 실제 행동 불가 시 생략"
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES 511~517","bond.js plazaInfo/tapPlaza"]
```

### br_mungchi_pair_penguin_01

```yaml
sceneID: "br_mungchi_pair_penguin_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After initial introductions; not a new forced prerequisite unless actual dependency verified.","2026-12-21 사용자 승인: 본편 승격(SCENARIO C1-P02 EP3). 원문 비교용으로 보존하며 별도 선택 장면으로 재생하지 않는다."],"firstOfferCandidate":"P02 L16~19","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
purpose: "방울의 정확한 통신과 뭉치의 퍼레이드식 방송 습관에서 코미디"
conflictActionDecision: ["휴대 무전기로 시험","뭉치가 너무 크게 외침","방울의 반응에 직업병이라며 웃음"]
lines: [{"who":"narr","text":"휴대 무전기로 연락을 시험하는 뭉치와 방울."},{"who":"penguin","text":"뭉치님! 평소 말하시는 것처럼 편하게 말씀해 주세요!"},{"who":"mungchi","text":"숫자부대에 알린다아아아!"},{"who":"penguin","text":"으앗! 뭉치님! 귀 아파요!"},{"who":"mungchi","text":"어? 이것도 크게 해야 잘 들리는 거 아니야?"},{"who":"penguin","text":"마이크가 있잖아요!"},{"who":"mungchi","text":"아하하! 직업병이야, 직업병!"}]
cue: "무전기를 든 뭉치의 과장된 방송 포즈와 방울의 놀란 표정; 실제 음량/기능 변경 없음"
estimatedReadingSeconds: 22
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "방울 미보유/파견/경보/미도착 시 생략; 혼자서는 중립 독백 '오늘은 듣는 연습부터!'만 후보. 무전탑 없어도 휴대 무전기로 성립. 신규 pair와 독백은 보상 없음"
crossReview: ["방울 (상대 대사·행동 검수 요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md 뭉치–방울","CANON.md","WRITING-GUIDE.md"]
```

### br_mungchi_pair_penguin_02

```yaml
sceneID: "br_mungchi_pair_penguin_02"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"L","anchor":"later_context","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "mungchi"
status: "proposed"
runtimeMapping: "신규 생활 pair station 후보, 후반 변형; 기존 PAIR_LINES 순서 불변"
event: "town_pair_reply_practice"
condition: "joined(mungchi) AND joined(penguin) AND seen(ending1) AND 둘 다 현장 가능 AND NOT alarm AND 공동 station 예약 가능"
requiredJoins: ["mungchi","penguin"]
requiredSeen: ["ending1"]
cycleLStars: "maxL>2; 이후 회차 제한 없음; 별 무관"
location: "실제 열린 무전탑 또는 광장의 안전한 방송 준비 자리"
cast: ["mungchi","penguin"]
purpose: "방울의 소식 전달과 뭉치의 진행 솜씨, 두 사람의 즐거운 호흡"
conflictActionDecision: ["함께 마을 안내 방송 준비","뭉치가 능숙하게 진행","방울이 식탐 섞인 농담에 반응"]
lines: [{"who":"narr","text":"방울과 뭉치가 마을 안내 방송을 준비한다."},{"who":"penguin","text":"오늘 방송은 뭉치님께서 해 주시는 거예요!"},{"who":"mungchi","text":"오! 그럼 오랜만에 실력 발휘 좀 해 볼까?"},{"who":"narr","text":"뭉치가 목을 가다듬는다."},{"who":"mungchi","text":"자, 주민 여러분! 오늘 저녁 메뉴는 따뜻한 국밥입니다!"},{"who":"penguin","text":"와아! 좋은 소식이에요!"},{"who":"mungchi","text":"늦게 오시면 대장님이 다 먹어 버릴 수도 있으니 서둘러 주세요!"},{"who":"penguin","text":"뭉치님! 마지막 부분은 빼 주세요!"},{"who":"mungchi","text":"아하하!"}]
cue: "방송용 마이크 또는 확성기를 든 뭉치의 퍼레이드 진행 자세, 방울의 신난 표정과 웃음. 실제 방송 기능/음량/식량 지급 없음."
estimatedReadingSeconds: 27
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "기존 pair 조건/ending1 가드 보존. 국밥집과 방송 장비 실제 개방 시 해당 연출; 국밥집 미개방 시 '오늘 저녁 메뉴는 따뜻한 국입니다!'로 대체하되 실제 식사 연출 가능한 경우만. 방송 장비 미개방 시 광장 안전 자리의 확성기 안내 연습 또는 생략. 실제 방송/시설 성능/식량·보상·파견·호출 변화 없음. 방울 부재/경보 시 생략. 첫 공동 장면 미열람에도 독립 성립."
crossReview: ["방울 (상대 대사·행동 검수 요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md 뭉치–방울","STORY.md §6 건물표","story.js ending1"]
```

### br_mungchi_progress_01

```yaml
sceneID: "br_mungchi_progress_01"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P02_2026-12-10_detail_review","anchor":"C1-P02 L5 첫 결성 이후 안전 귀환","phaseFloorCandidate":"C1-P02","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"R","firstOfferCandidate":"P02 L6~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","sceneCraftReview":"C1-P02_context_action_consequence_user_direction"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "town_open AND joined(mungchi) AND seen(raid_form) AND 실제 현장 가능·비경보"
requiredJoins: ["mungchi"]
requiredSeen: ["raid_form"]
cycleLStars: "C1-P02 L5 이후 실제 수비대 결성 및 경보 해제 후"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "수비대 결성 직접 반응"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"narr","text":"뭉치가 출격하는 부대 옆에서 수비대원들에게 손을 흔든다."},{"who":"mungchi","text":"마을 부탁한다! 우리 금방 올게!"},{"who":"narr","text":"뭉치가 지휘관 쪽으로 돌아선다."},{"who":"mungchi","text":"출격해도 여기에 남아 지켜 줄 사람이 있네. 조금 마음이 놓여!"}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 10
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "경보 중 강제 발화 금지; 실제 수비대·출격 준비 현장 필요, 미표현 시 기존 마지막 반응만. 기존 RAID_LINES 우선; 최신 공개 게이트 우선으로 과거 감정 반복 방지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.raid_form","CANON.md"]
```

### br_mungchi_progress_02

```yaml
sceneID: "br_mungchi_progress_02"
placement: {"state":"approved","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 town_open / dawn1_1","phaseFloorCandidate":"C1-P01","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"R","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "town_open AND joined(mungchi) AND seen(dawn1_1) AND settled(bori) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["dawn1_1"]
cycleLStars: "P01 L15 정착 후; 보리 전투 소유 불필요"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "보건소의 환자와 구조 이후 필요한 돌봄에 대한 관심"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"보건소에 있는 사람들, 다시 한번 확인하자. 더 필요한 게 있을지도 모르니까."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "보리 최신 첫 환자/귀가 설정에 맞춰 구 귀가 결정 대사 폐기. 첫 환자 구체 신원·생사·인간 정체·보리의 개인 인연 열람 내용 언급 없음; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_1","CANON.md"]
```

### br_mungchi_progress_03

```yaml
sceneID: "br_mungchi_progress_03"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P02_2026-12-10_detail_review","anchor":"C1-P02 L20 dawn1_2 이후","phaseFloorCandidate":"C1-P02","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"R","firstOfferCandidate":"P02 L20 이후","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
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
purpose: "빙수에게 가짜 교대가 통하지 않은 뒤 직접 반응"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"빙수한테 교대 왔다고 했는데 안 속더라. 나 연기 잘하는데!"}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "나비·방울의 동시 소유 전제 없음; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_2","CANON.md"]
```

### br_mungchi_progress_04

```yaml
sceneID: "br_mungchi_progress_04"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C1-P03 L20 dawn1_3 이후","phaseFloorCandidate":"C1-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R","firstOfferCandidate":"P03 L20 이후"}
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
purpose: "경위서 단서 이후 직접 반응"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"그 경위서, 사실대로 쓴 건지 확인해야겠어. 기록이 틀리면 사람을 찾기도 어려워지니까."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "쪽지의 과거/책임 대사 없음; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_3","CANON.md"]
```

### br_mungchi_progress_05

```yaml
sceneID: "br_mungchi_progress_05"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"p04_scene_craft_user_direction","anchor":"c02p03_memorial","phaseFloorCandidate":"C2-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","P04 story anchor/craft; original runtime guard retained until migration."],"flowCandidate":"R"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(c02p03_memorial) AND 마을에서 뭉치 현장 가능"
requiredJoins: ["mungchi"]
requiredSeen: ["c02p03_memorial"]
cycleLStars: "1회차 4장 새벽 이후; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "추모비 이후 직접 반응"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"경위서에는 아무도 없었다는데, 비석에는 그렇게 많은 이름이 있더라. …이상하잖아."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "별도 실종 기록/지휘관 신원 선공개 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md C2-P03","CANON.md"]
```

### br_mungchi_progress_06

```yaml
sceneID: "br_mungchi_progress_06"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"dawn1_5","phaseFloorCandidate":"C1-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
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
purpose: "발전소 일지 이후 직접 반응"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"발전소 일지에 적힌 시간, 20시 41분이었지? 그때 무슨 일이 있었는지 더 알아봐야겠어."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "사고 인과/점검 연기 확정 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.dawn1_5","CANON.md"]
```

### br_mungchi_progress_07

```yaml
sceneID: "br_mungchi_progress_07"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"p06_direction_approved","anchor":"confession","phaseFloorCandidate":"C1-P06","flowCandidate":"R"}
owner: "mungchi"
status: "proposed"
runtimeMapping: "진행별 선택 마을 한 줄 후보; 기존 main SCENES 수정 없음. seen/상호 배제 우선순위 BR4 요청"
event: "town_progress_line"
condition: "joined(mungchi) AND seen(confession) AND 마을에서 뭉치 현장 가능 AND NOT seen(ending1)"
requiredJoins: ["mungchi"]
requiredSeen: ["confession"]
cycleLStars: "C1-P06 L15 고백 이후 L16~19, ending1 전; 실제 seen 기준, 레벨만으로 대체 금지"
location: "광장 또는 실제 열린 캠프의 안전한 자리"
cast: ["mungchi"]
purpose: "고백 이후 두려움에도 곰곰이를 마주하기로 결심"
conflictActionDecision: ["고백 이후 곰곰이를 마주할 두려움","지휘관에게 직접 도움 요청","생사나 결말 단정 없이 함께 가기로 한다"]
lines: [{"who":"mungchi","text":"곰곰이를 만나러 가는 건 솔직히 무서워. 그래도 이번엔 피하지 않을 거야. 지휘관, 같이 가 줘."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "생사·부활·사고 전모 금지; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.confession","CANON.md"]
```

### br_mungchi_progress_08

```yaml
sceneID: "br_mungchi_progress_08"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending1","phaseFloorCandidate":"C1-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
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
purpose: "빈 탈 이후 직접 반응"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"탈을 보니까 마음이 복잡해. 아직은 버릴 수 없겠어."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "빈 탈에 대한 감정만; 실제 탈 소유/광장 배치는 기존 prologue2에 위임. lastline/ending2 최신 공개 반응 우선."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.ending1","CANON.md"]
```

### br_mungchi_progress_09

```yaml
sceneID: "br_mungchi_progress_09"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"lastline","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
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
purpose: "지휘관의 정체를 알고 자기와 같은 과도한 책임감을 돌아봄"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"지휘관, 너도 그날 거기 있었구나. 앞으로는 우리 둘 다 무사히 돌아오자."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "lastline 이후만; 지휘관 실명/촌장 공개 책임 선행 금지; 최신 공개 게이트 우선."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.lastline","CANON.md"]
```

### br_mungchi_progress_10

```yaml
sceneID: "br_mungchi_progress_10"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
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
purpose: "마지막 퍼레이드 이후 책임을 다하고 비로소 휴식을 받아들임"
conflictActionDecision: ["진행 결과 여운","일상 행동으로 반응","다음 장면 사실 선행 금지"]
lines: [{"who":"mungchi","text":"오늘은 끝까지 함께했네. 고마워, 지휘관. …이제 좀 쉬어도 되겠다."}]
cue: "장면 내용을 생각하며 지휘관에게 말함"
estimatedReadingSeconds: 5
skipReplay: "선택적 표시/닫기; 별도 재생은 읽기 전용, 보상·소유·인연 변경 없음"
variants: "불꽃 및 폐장 장면 이후만; 새 메인 강제 재생 없음; 최신 공개 게이트 우선으로 과거 감정 반복 방지, 일반 일상 대체"
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","story.js SCENES.ending2","CANON.md"]
```

### br_mungchi_call

```yaml
sceneID: "br_mungchi_call"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_star5

```yaml
sceneID: "br_mungchi_star5"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing star5 line separate from candidate optional star reserve; do not double-notify."]}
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
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_sortie

```yaml
sceneID: "br_mungchi_sortie"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
purpose: "위기 직전 웃음을 거두는 대장의 각오"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"자, 오늘도 대장님만 믿고 따라와!"}]
cue: "웃음기 없이 앞을 바라봄; 기존 편성/판 밖에서만"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_skill

```yaml
sceneID: "br_mungchi_skill"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
purpose: "위험 앞에서 먼저 나서는 대장의 짧고 단호한 지시"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"전원, 나를 따라와!"}]
cue: "확성기 아이콘"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "기존 기술 외침 표시 방식 유지, 신규 전투 글/인터럽트 금지"
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_win

```yaml
sceneID: "br_mungchi_win"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
purpose: "무손실 단정 없는 승리"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"하하! 봤어? 이게 숫자부대지!"}]
cue: "주변을 살핌"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "현행 winLine은 승리만, 무손실 아님. 기존 문구 '다 셌어! 한 명도 안 빠졌어. …이번엔 진짜로.'는 일반 승리에 폐기 후보. 별3 후보도 무손실 주장 금지. 동시 결과 후보는 1개만 선택"
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_loss

```yaml
sceneID: "br_mungchi_loss"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
purpose: "패배 뒤 남은 사람을 안전하게 이끄는 비장함"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"트럭 불 켜! 흩어진 애들 다 데리고 와. 다— 데리고 와!"}]
cue: "후퇴 방향 안내; 실제 전투/병력 변화 없음"
estimatedReadingSeconds: 5
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_return

```yaml
sceneID: "br_mungchi_return"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
purpose: "귀환 후 휴식"
conflictActionDecision: ["실제 이벤트","해당 사건에만 반응","보상·수치·결과 변화 없음"]
lines: [{"who":"mungchi","text":"돌아왔네! 좋아! 밥 먹으러 가자!"}]
cue: "물컵 가리키기"
estimatedReadingSeconds: 4
skipReplay: "기존 이벤트 소비/닫기; 신규 재생 지급 없음"
variants: "조건 불충족 시 생략. 다른 대장/미참여/지원 잠금에 대사 강제 없음"
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_three_stars

```yaml
sceneID: "br_mungchi_three_stars"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_shout

```yaml
sceneID: "br_mungchi_shout"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_raid

```yaml
sceneID: "br_mungchi_raid"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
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
canonRefs: ["CANON.md","story.js MATE_LINES/RAID_LINES/WIN_LINES/SHOUT_LINES","bond.js winLine/shoutOf","STORY.md §4"]
```

### br_mungchi_fire

```yaml
sceneID: "br_mungchi_fire"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing ending selection preserved."]}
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
- 짤랑 소유 1개: 기존 PAIR_LINES[0] (ids=[mungchi,puppy]), 양쪽 덱 및 공개 인연 s>=3, 배열 첫 매치 유지. 짤랑 담당이 전체 대사를 보존/편집한다. 뭉치의 기존 응답은 '이번엔 공짜로 흔들 거야! …찍지 마!' 그대로 권장. 여기서는 새 공동 장면 ID나 전체 대사를 납품하지 않는다. 짤랑 담당의 사진/표 후보가 추가되면 동일하게 검수 요청: confession 전 하루 금지, ending1 전 마지막 표 책임 금지, 거래는 연출뿐. daily_04 기존 mate:puppy 유지. 짤랑의 거래 관련 공동 장면은 짤랑 소유로 유지. 뭉치 인연2는 독립 생활 장면이며 판매/거래 없음.
- 총괄 검수: 지휘관은 무언 행동, 기존 모닥불 답 둘 외 신규 발화 없음. 하루/촌장/메인 사건은 직접 수정하지 않음. join의 구조 대상은 이름 없는 캠프 인물 연출; 수·보상·선택은 변화 없음.

## E. 집필 분류 및 통합 요청

| 분류 | 채택 기준 |
|---|---|
| 보존 | prologue, raid_form, confession 및 두 엔딩 전체; 기존 bond 5의 점수·공개·단계 계약(원문은 originalLine에 보관) / camp 3 / plaza 02 / call / star5 / shout / raid sheet / FIRE_LINES. 기존 PAIR_LINES[0] 상대 소유 |
| 교정 | plaza 01/03/04 문구(기존 ID/조건 유지) 및 WIN_LINES 일반 승리의 무손실 단정 폐기 후보. 별3 견본도 무손실 단정 제거; 실제 이번 결과 별3일 때만. 일반 WIN과 별3 후보는 중복 노출 금지 |
| 확장/신규 | discover, join 확장, settle; bond 5의 소형 에피소드 및 compact 대안; daily 신규 16, 방울 pair 2, progress 10, 편성·기술 소개·패배·귀환 후보. 선택 채택, 자동 추가 금지 |
| 제외 | 고백 전 하루 이름/구체 사고, 새 하루 목소리·얼굴, 새 과거/구조 인원 수, 인연 리셋, 별과 성 혼동, 수비대 실제 병력/시설/소비 변화, 전투 중 글 |

BR4 manifest 요청: 인연 확장형 5개는 공통 가이드 분량 예외 후보로 총괄 검토; 미승인 또는 기존 UI만 사용 시 compactFallback만 채택(폐기 originalLine은 비교 이력).  기존 ID/SCENES 배열 및 q/s 보존; 최초 발견은 선택적 표시, 합류는 실제 지급 결과 이후, 획득 확인과 seen 분리, 신규 정착은 첫 마을 복귀 시 안전한 큐. progress는 seen과 후속 장면 상태로 최신 공개 우선, 미구현 복수 guard는 BR4/5 요청; 현재 lineOpen은 단일 need/mate만 지원. 기존 plaza 위치/방문자 선택과 하루 1회 점수 불변. pair 2개는 현재 station 지원 및 예약/해제 계약을 UX/엔진과 검증 전 runtime에 넣지 않음. 호출은 신호, 성5는 star, 인연5는 s이며 서로 대체 불가. 390×844 사용자 탭, 장면 건너뛰기, 텍스트 큐 경합은 BR4/5/10. 원정·순찰에서는 메인 사건 신규 반복 없음.

## F. 검수 매트릭스

- L1 시작 무대사 → 승리 후 prologue → 선택 discovery(미시청 허용) → L2 실제 지급/기존 join → 별도 획득 확인 → 마을 정착. L2 패배/재도전/오래된 보유/재접속/스킵/재생에서 소유·보상·인연 변화 없음.
- maxL=2 미소유 discovery만 서사 NPC 가능; L2 이후 joined 기반. 다른 동료나 시설 조기 가정 없음. 방울 L14 전 pair 불가, ending1 전 무전탑 언급/행동 불가, 나비 별30 순서와 독립.
- confession 전 bond4/5와 camp3 잠김; p 선행 허용. confession seen은 시작/스킵 포함, 완독 가정 금지. after queue 순서 유지. ending1 전 빈 탈 단정 없음, lastline 전 정체 없음, tape5 전 사고 전체 인과 없음, chief56 전 공개 책임 없음, ending2 전 폐장 완료/아침 없음.
- WIN s>=4, SHOUT s>=5, 실제 대장/승리/별3/참여 조건 구별. 일반 승리 대사에서 무손실 보장 없음. 기존 fire 선택 및 fallback 유지, 두 엔딩의 메인 줄 수정 없음.
- 문서 단계 자체 점검: 기존 배열/게이트/소유·출처 대조, 각 ID 고유, 단일 파일. 상대 작가와 총괄 교차 검수 미확보. 제품 실행/브라우저/CI 테스트 미실행; 제품 PASS 주장하지 않음. BR 출시 게이트/DR 선행 유지.

## G. BR4 리워크 인계

- 인연 1~5 CG는 한 장으로 핵심 행동과 표정이 읽히도록 위 cue 기준으로 제작. #185 기존 manifest는 원고 구버전 기준 CANDIDATE_HOLD이며 main 미등록 확인. 기존 대표 원화/아침/지휘 CG 재사용 후보, 인연1·4 재검토, 인연2·3·5 신규 제작 권장; 구 CG 보존. 이미지 자체 시각 재검수 및 채택은 아트 총괄 담당.
- 서사 총괄: context/mungchi, CANON/WRITING-GUIDE, BR4 manifest의 옛 인연 방향과 짤랑 사진 소재 교차 검수 요청. 방울 인연5 빵 일화와 일치; 영차 인연5의 꾸밈·포옹과 구별. 모루 교류 후보(신규 ID 없음): 뭉치 '모루! 밥 한 공기만 더!' / 모루 '벌써 세 공기째인데요?' / 뭉치 '대장은 원래 잘 먹어야 돼!' / 모루 '오늘 운동은 하셨고요?' / 뭉치 '……밥 먹고 할 거야.' / 모루 '아침에도 그렇게 말씀하시던데.' / 뭉치 '지휘관! 너도 한 공기 더 먹을래?' 실제 양쪽 소유/정착 및 현장 가능 시에만 총괄 검토.
- 기존 점수/공개/스킵/정산/보상/저장/전투 계약 불변. 신규 지휘관 발화 없음. 본 PR은 문서 납품이며 제품 적용·실행 검증 아님.

## H. #201 후속 편집 인계

- 사용자 재검토 승인 반영: 인연 1~5의 확장/compact/CG 지시 정돈. 2는 부대원 요청과 즐거운 호응, 3은 안도 후 머쓱함, 4는 자신도 같은 행동을 했음을 스스로 알아차리고 먼저 손을 잡음, 5는 초기 숙소 걱정과 성장한 마을을 대비. 인연4 엔딩 이후 회상 가드는 유지. 인연5는 엔딩 완료나 지휘관 대리 책임을 전제하지 않음.
- 일상 07/08/10/15/18/20 교정, 02/06 확성기 및 09 '진짜 하네?' 원문 유지. daily_01/03/04는 현행 제품 문구와 다르므로 correction으로 분류. 발견·정착·모닥불·기존 직접 방어/3성/5성/불꽃 보존. 합류 핵심 원문 '봤지? 숫자는 거짓말 안 해. 이제 내가 앞장선다!' 유지. 방울 pair2는 방송 연습 후보; 실제 시설/현장 조건은 총괄 검수. 보리 progress02는 개인 과거를 가정하지 않는 현장 대사로 교체.
- 서사·아트 총괄은 최신 cast 기준 반영. 기존 #185 이미지 자동 채택/폐기 금지; 인연3·4 표정과 행동이 최신 원고와 맞는지 재검수. 신규 에셋 제작·제품 적용·CI 검증은 본 문서 PR 범위 밖.

## BG3 도트 제작용 장비 외형 참조

[뭉치 장비 SD 원화](../../../art-concepts/bg3-sd-roster-v2/weapons/01-mungchi.png) · [공통 장비 참조표](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md). 남색·금색 권총. 확성기는 캐릭터 원화의 별도 소품. 서사 원문·기존 공개 조건·[CD-HR2](../../combat-design/CD-HR2-HERO-REWORK.md) 전투 규칙을 변경하지 않는다.

## BG3 도트 제작용 캐릭터 SD 원화

[뭉치 SD 제작 입력·승인 범위](../../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#mungchi) · [승인 투명 원화](../../../art-concepts/br-character/mungchi/mungchi-hero-v07-transparent.png) · [기본형](../../../art-concepts/bg3-sd-roster-v2/heroes/mungchi/basic-v05.png) · [전용 장비](../../../art-concepts/bg3-sd-roster-v2/heroes/mungchi/gear-v05.png) · [전투형](../../../art-concepts/bg3-sd-roster-v2/heroes/mungchi/combat-v05.png). SD 원화 참조이며 설정·제품 연결은 그대로 유지한다.

## BG3 전투 도트 제작 참조

[뭉치의 기본 정면·공격 정면·후면 8프레임](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md#영웅-mungchi). **이 세트가 최신 SD 정본이자 도트화 단일 입력**이다. 기존 SD 항목은 과거 이력 또는 다른 용도 참고이며 이 도트화에 대입하지 않는다. 남색·금색 권총 / 왼손 빨간 확성기 전투 판정·서사·해금·제품 적용 상태는 변경하지 않는다.

## 본편 캐릭터성·코미디 운용 (2026-12-20 사용자 방향)

공통 규칙은 [WRITING-GUIDE](../WRITING-GUIDE.md#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향). 핵심 한두 가지만 남기고, 나머지 아이디어·장면 후보는 [보관 플롯](../COMEDY-PLOT-BACKLOG.md)에 둔다. 아래 대사는 방향 예시이며 확정 원고가 아니다. 기존 승인 대사·인연·해금·공개 가드는 바꾸지 않는다.

**핵심:** “내가 숫자부대 돌격대장 뭉치야아아!” 먼저 나서서 이름을 외치고 장담하는 허세 대장. 겁날수록 목소리가 커지지만, 정말 위험해지면 확성기를 내리고 짧고 단호해진다.

- 허세는 안전한 순간에, 단호함은 위기에. 이 대비가 있어야 허세가 밉지 않다. 받는 쪽은 한 명이면 충분하다.
- 이미 있는 씨앗을 이어받는다: join_mungchi “이제 내가 앞장선다!”, C1-P02 EP1 “수비대! 수비대 앞으로 나와!” → “아, 우리 수비대 없지?”, C1-P06 EP1 “나 저거 눈 감고도… 어, 나 저걸 타 봤나?”
- **지각 (2026-12-26 사용자 승인).** 원래 약속에 자주 늦었고, 퍼레이드마다 하루가 찾으러 다녔다. 본인은 칼같다고 우긴다. L78의 이 농담을 엔딩의 “늦었잖아, 뭉치.”가 받는다. 웃음은 L78에서 끝내고 엔딩에서는 다시 설명하지 않는다.
- C02에서 허세가 돌아오는 순간은 ‘아직 우리 부대’라는 신호다. confession, 빈 탈, ending2와 그 직후의 여운에는 넣지 않는다.
- **보조 버릇:** 장담은 큰 숫자로 하고, 지휘관이 정확한 숫자 하나로 받는다. 숫자 츠코미는 허세와 한 묶음이다(“방금 백 명은 지나갔다!” / 지휘관 “…일곱.” / “…일곱도 많지!”, AP-BOSS-P01-L05 반영). 이슬은 액면 그대로 받아 주고(“백 명 다 오면 내가 세어 줄까?”), 짤랑의 돈 자랑에는 한술 더 뜬다(“분명 불법적인 일을 하고 있을 거야.”). 모루 가격 개그의 단골 손님이다.

## 방어 화면 대사 (2026-12-22 사용자 요청)

옛 안내 이름(꼬마 도깨비·안전모)을 대신한다. 실행 위치는 `story.js`의 `RAID_LINES`.

- **수비대 막사:** “우리 수비대, 백 명 몫은 한다! …그래도 집엔 꼭 들어가!”
- **모집 알림:** “또 늘었다! 이러다 금방 천 명 되겠는데?”
