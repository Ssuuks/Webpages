# BR4 보리(bori) 독립 시나리오 원고 — 사용자 승인 리디자인

> **2026-12-17 사용자 승인 — 전투 기본 공격 리워크(설계 정본, 제품 구현 전):** 기본 공격은 기관단총의 빠른 저위력 연사. 주사침 공격은 폐기하되 의료 소품, 간호사·연구자 설정 및 실제 손실 명부 회복/보호 역할 유지. 치료 능력과 공격 무기를 억지로 동일시하지 않는다. [CD-HR2 전투 스펙](../../combat-design/CD-HR2-HERO-REWORK.md)이 아래 과거 기본 공격 기술 및 전투 아트 요구와 충돌할 경우 우선한다. 인물의 과거·인연·대사·해금은 변경하지 않는다.

**#223 D02 행적 (작가 전용, 공개 가드 유지):** 현재 25/당시 22세 간호대학생. 사고 이후 수개월~1년 사이 실습 중 초기 환자 관찰(정확한 달 HOLD), 이후 자격 취득·간호사. 대침식 뒤 치료. 환자 신원·생사·우락이 연계 HOLD. [공통 연표](../TIMELINE.md) 참조. 인연 구조/ID/보상 불변.

- 2026-12-10 C1-P01 사용자 승인: 15레벨(5×3), 프롤로그 L1 전, 뭉치 L1/모루 L5/보리 L10 발견, L15 우락이 격파 뒤 마을·영구 성장·정착. 첫 방어 P02 이후. 기존 레벨 표기는 제품/이력이며 이 배치가 우선. 모든 마을 기반 장면은 공통 town_open(P01 정착 완료) 이후; 인연 5개 원문/조건/순번/보상 불변. 신규 플레이 기준, 기존 권리 회수 금지.

- 2026-12-10 사용자 결정: 25세, 사고 당시 22세 간호대학생/보건소 실습, 현재 간호사. 손 그림자·손 근육 관찰 소재 폐기. 인연 1~5 재집필. 기존 BR3 #155 56개 ID와 제품 키트 보존.
- 최신 CANON / BR4-CONTENT-PROGRESSION 및 SCENARIO 우선. 1회차 인간 정체·미러월드 확증 금지. C2-P01 최초 인간 회복. 신규 세계관·엔진·전투·수치 변경 없음.
- 원본 외형 직접 확인: assets/town/portraits.webp, art-src/town/cast.webp 및 roster.js. 실제 제품 코드는 현행 계약으로만 기록. 공통 정본/manifest/타 캐릭터 파일은 총괄 소유.

## A. 인물과 연기

25세 성인 여성, 고개 보건소 간호사, 방어형. 사고 당시 22세 간호대학생으로 보건소 실습; 이후 자격 취득과 근무, 현재 25세. 사고 이후 수개월~1년 사이 첫 환자들의 원인 불명 수면 증상을 실습 중 관찰했다. 당시 의료진도 이유를 알지 못했고 보리는 독자 진단·귀가 지시를 하지 않았다. 첫 환자의 구체 신원·생사 및 우락이와의 연결은 여기서 확정하지 않는다. 본편에서의 반응·반복 장치·페어는 문서 끝 [본편 캐릭터성·코미디 운용](#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향) 절을 따른다.

상냥하고 귀여운데 인체·의학·특이 증상·변이에만 유난히 몰입하는 의학 오타쿠. 몬스터도 신기하고 귀여운 대상으로 본다. 자기 취향을 부끄러워하지 않고 상대도 즐길 거라 기대한다. 실제 환자 앞에서는 진지하고 유능하며 안위 우선. 으뜸의 지적 우월감·난해한 논증, 이슬의 자연물·탐험, 모루의 힘·승부와 구분한다. 연구 성과나 죄책감 극복을 인연의 종착점으로 강제하지 않는다. 해요체, 어머!, 헤헤, 지휘관님. 화나면 짧고 단호한 지시. 커피를 끊었다며 몰래 마시는 버릇 보존.

기존 하트 간호모, 분홍 트윈테일, 흰 리본, 반창고, 하트 가방, 분홍·흰 간호복, 갈색 벨트·부츠와 성인 체형 보존. 현대 병원복으로 교체하지 않는다. 손 그림자·손 근육 관찰·손 자체 클로즈업을 대표 소재에서 폐기. 청진기 등 핵심 소품은 표정/거리/행동 위주로 연출한다.

인연은 취향 공유→과거 이해→선물→무자각 설렘→형태와 무관한 애정. 보리 인연4~5에 한해 사용자 승인 범위의 은근한 친밀감. 직접 고백, 공식 연애/지휘관 감정 확정, 노골적 성적 농담·노출 금지. 지휘관 신규 직접 대사·외형 확정 금지. 검진은 건전한 진료로도 자연스럽게 읽혀야 한다.

## B. 실제 플레이와 성장 계약

| 능력 | 최신 소스 계약 | 서사 연결 |
|---|---|---|
| 응급처치 | roster HEROES.bori num.share Lv1~5 8/10.5/13/15.5/18%; core lose 3916~3923, specialsUpdate 6506~6518 지연 풀 | 상태 판별/처치 숙련 |
| 응급 간호 | 개편 원정에서만 shareB 25/28.75/32.5/36.25/40%; B=s.endless&&s.endless.bld. MED_CAUSE 밖 손실은 보리 단독 shareB(의무병 배수 없음) | 다양한 손실에 대응하는 숙련 |
| 괜찮아 주사 | heal 40/43.75/47.5/51.25/55%; q.recent×heal×synergy, 95% 상한, 반올림; recent=0 및 pool 차감. recent는 specialsUpdate에서 매 tick 1−DT/4로 감소. 기본 CD20/2.5초; act>0 동안 게이트·톱날 제외 손실 ×0.5(분수 누적). | 즉각적인 판단과 추가 손실 억제; 시전과 실제 회복 구분 |
| 레벨 상한 이후 | heroEff(lv)=5+4(1−0.8^(lv−5)); Lv7 유효6.44, share21.6%, shareB45.4%, heal60.4%; Lv9 유효7.3616. heroUpdate 충전 시간 CD×(1−.06×(heroEff−1)) 및 5성 quick. 기본 20/15.2초(Lv1/5, 별 효과·기타 충전 제외). | 연구와 숙련; 성장 자체에 새 연구 보상 추가 금지 |
| 의무병 | 일반 풀 기본 60/70/80%, 짝 배수 1/1.25/1.5; 상한 max(.9,의무병 자체 share), 보리+의무병 합산. Lv5 보리+Lv2 의무병 지연 90%, 즉시 68.75% 예시(동일 손실 두 번 합산 금지). synergyOf 고레벨 연장 최대3; 개편 MED_CAUSE(foe/brute/bomb/summon/spit/boss)에 의무병 감소/회복, 개편 풀 회복 속도 ×(1+.5×의무병 Lv) 및 기존 전설. | 연구 공유와 합동 처치. 새 병과/시너지 없음 |
| 예외 | gate는 recent/지연/kit 제외. saw는 회복 가능하나 act 손실 감소 제외. stomp 기본 풀 제외, recent와 kit 경로 자체는 별도. 전멸 시 보리 회복 처리 전에 반환; 원정 의무병 Lv10/불굴 등 별도 계약을 보리 부활로 표현 금지. 기본 풀은 분수도 누적, 실제 gain 상한. | 무적·전원 생환·죽은 사람 부활 보장 금지 |
| 발동 | heroUpdate charge≥1, act≤0 및 input.skill. heroWants/Auto: 최근 손실≥max(4,.12×현재 병력) 또는 boss.clash. castHero heroCast는 heal>0보다 먼저 발생; 보리 원인의 실제 병력 증가 확인 없이 성공 대사 금지. 캠페인 영차 지원 cheer에 의한 지속 연장 등 기존 효과 별도. | 차분한 시전 vs 성공 시 기쁨 |
| 응급 키트 | PETS.bori p4~20% (지원 유효Lv1~10 선형); mates.supLv=2×성, 1~5성 약 5.78/9.33/12.89/16.44/20%. 게이트 아닌 비전멸 손실 병사별 확률; 평균/대량 기대값 경로, 지연 pool. 원정 공명 확률 배수와 상한1; 대장 공명 heroV 별도. | 후방 의료 지원. 지원은 판에 직접 그리지 않음 |
| 일반 출격/원정 | main petsForRun/newGame/newEndless; 실제 편성/성급/레벨. setLead는 지원에서 제거; 동일 보리 대장+지원 금지. | 실제 역할별 대사 |
| 고정 방어전 | raidview.start → core.newRaid, lead id만 전달, RAID.heroLv=3 (13%/47.5% 기본), 지원 없음; 의무조 실제 참가. DR 시설 있을 때 기존 medic 옵션 0, 별도 시설 처리; core pool 상한 및 시설 손실 기록. 자동·위임은 보리 출격 가정 금지. 시설 세부 회복은 BR4 엔진 별도 확인, 새 효과 없음. | 동일 전문가, 실제 참여 때만 |
| 성장 의미 | Lv 향상=기존 응급 기술·충전 숙련, 성=키트 확률/기존 성 특성, 의무병=협력; 공명 원정만. | 연구를 도와 성장시킨다는 서사, 신규 연구소·연구 재화·보상 없음 |

마을: townworld MATES.bori weights medic3/well2/talk3 2/house2. medic idle 5~9초, tier 제한/need 없음, townscene housing anchor; well work 3~5초, talk3 talk 5~10초 둘 다 내부 tier>=1; house enter 5~12초 lodge anchor, 특별 선택 경로(기존 잠금 검사 생략). weights는 확률/시간 비중 단정 금지. stationsFor/pick/send/sceneStation으로 이동, visitor와 agent 중복 방지(syncAgents). townview의 mates 목록은 heroLvOf>0 기준이므로 파견 등 실제 현장성 신규 연출 가드 별도 확인; 기존 표시 자체는 본 PR 변경 금지. medic은 의료 시설을 치료하는 시스템이 아니고 house는 실내 맵 아님. 새 관찰 노트·그림·표정/종이/컵은 소품 후보, 없으면 지문/compact.

### 공통 표시 및 공개 계약

P01 L10 발견/NPC 동행 및 의무병→L15 이후 정착·의료 서비스→누적 실제 별50 및 정착으로 전투 소유→편성 분리. 필수 메인·서비스 및 일반 생활은 전투 소유·별·인연과 독립; 실제 현장·정착 가드. 개인 인연·모닥불은 실제 전투 소유 이후 유지(보리의 잠정 편집 결정, 총괄 확인). 신규 조건명 discovered/settled/actuallyRead는 기획 의사 표기, 실제 API 아님.

인연 p=[0,10,30,60,100], s/q/t, 보상/저장 유지. 첫 환자 내용은 인연2로 이동; C1-P01 완료(dawn1_1) 공개 가드를 2부터 적용하는 편집 제안. 기존 4/5 가드 유지, 3은 순서 일관성을 위해 같은 가드 후보. 이미 s가 높은 구 저장에서도 민감한 인연2 노출은 실제 공개 전 차단, s/p 회수 금지. 점수 축적과 선택적 실제 열람은 별도. 모닥불 질문/선택지/5·3점/big 그대로. 일반 광장 대사는 현행 인연별 변화 없음; 향후 공통 시스템으로만 연동. 짝 s≥3, WIN s≥4, SHOUT s≥5 및 실제 참여 유지. 원문/확장/compact 중 활성화된 한 형태만 표시. 기존 원문은 비교 이력이며 폐기된 내용 재노출 금지. 회상·다시보기 읽기 전용; 메인 진행에 개인 이벤트 열람·편성 강제 금지.

C1-P06 승리 파티로 완전히 종료. 강해진 밤 방송 잔향/재방문/통로/미러월드/인간 최초 확증은 C2-P01. C2-P01 우락이 회복은 모루·보리와 총괄 월드 작가 소유. C1 dawn1_1 기존 인간/사망 대사 폐기 요청; C1 빙수 인간 정체 반응도 교체. C2-P02에서는 빙수 생존 확인·이송과 기존 보건소 장기 요양에 관여한다. 구체 장면·필수 공개는 [메인 원고](../../../lore/SCENARIO.md) 소유. 즉시 완치·신규 치료 시스템·요양 기간 및 진단 확정 없음. lastline 이전 지휘관 정체 및 이름 금지, tape/deulkkak/사고 인과/촌장 공개 순서 유지. 인연5는 평범한 가정법 농담이며 비정상 맥박이나 정체 인식 금지. 치료탄은 C2-P06 으뜸 공동 연구, 별도 연구/포획/검진 시스템 없음.

## C. 장면 원고 (56개)

### br_bori_discover — 발견 — 고개 보건소

```yaml
sceneID: "br_bori_discover"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 L10 post","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"M","sceneCraftReview":"C1-P01_context_action_memory_user_approved"}
owner: "bori"
status: "proposed"
runtimeMapping: "L10 결과 뒤 발견 컷; 전투 소유 독립"
event: "after_C1_P01_L10_victory"
condition: "C1-P01 L10 승리 AND NOT discovered(bori); NPC 동행/의무병 진행은 장면 읽기와 독립"
requiredJoins: []
requiredSeen: []
cycleLStars: "C1-P01 L10 승리 뒤; 별 불필요"
location: "고개 보건소 앞"
cast: ["narr","bori","mungchi"]
purpose: "의료인과 엉뚱한 취향의 첫인상"
conflictActionDecision: ["부대 상태 확인","몬스터에 대한 엉뚱한 관심","환자를 책임지고 함께 떠날 선택"]
lines: [{"who":"narr","text":"보건소 앞에서 구급 가방을 든 사람이 다친 주민에게 다가왔다."},{"who":"bori","text":"어머, 다치신 분 계세요? 잠깐만요. 그 팔 좀 보여 주세요."},{"who":"narr","text":"그 사람이 다친 주민의 팔에 붕대를 감았다."},{"who":"bori","text":"네, 됐어요! 당분간은 무거운 거 들지 마세요."},{"who":"narr","text":"저쪽에서 몬스터 한 마리가 멀어졌다."},{"who":"bori","text":"어머! 저 아이 좀 보세요!"},{"who":"mungchi","text":"어디? 좀비?"},{"who":"bori","text":"다리가 저렇게 짧은데 얼마나 열심히 뛰는지 봐요."},{"who":"bori","text":"너무 귀엽지 않아요?"},{"who":"narr","text":"뭉치가 멀어지는 녀석과 그 사람을 번갈아 봤다."},{"who":"mungchi","text":"……저게?"},{"who":"bori","text":"네!"},{"who":"narr","text":"그 사람이 보건소 쪽으로 돌아섰다."},{"who":"bori","text":"아, 전 여기 간호사 보리예요."},{"who":"bori","text":"안에 계신 환자분들도 같이 데려가 주실 수 있어요?"},{"who":"narr","text":"고개를 끄덕였다."},{"who":"bori","text":"감사해요! 가는 동안은 제가 돌볼게요!"}]
cue: "구급 가방, 전문적 표정에서 반색, 다시 환자를 먼저 챙기는 행동. 실제 전투에 없는 구조 인원 추가 금지; NPC 동행과 전투 영웅 지급 분리"
estimatedReadingSeconds: 38
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "스킵/구형 저장에서 발견 상태와 장면 열람 독립. 의료 인력 동행과 의무병 획득/판 내 성장; 마을 의료 서비스는 L15 정착 후. 인간 정체나 회복 가능성 확증 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js SCENES.join_bori","WORLD R7/R8","BASE-REMASTER §2"]
```

### join_bori — 전투 합류 — 현장에 가고 싶어요

```yaml
sceneID: "join_bori"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P02_2026-12-10_user_direction_approved","anchor":"P01 정착 완료 AND 누적 별50","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","정착 후 전투 소유 분리 승인; 실제 별 수 HOLD.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"T"}
owner: "bori"
status: "proposed"
runtimeMapping: "SCENES.join_bori ID 보존; BR4 실제 소유 후 after 큐 후보"
event: "after_existing_join"
condition: "discovered(bori) AND settled(bori) AND town_open AND 누적 실제 별50 이상 AND joined(bori) AND NOT seen(join_bori); 지급과 표시 독립"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "P01 정착 이후 누적 별50 이상; 재도전 최고별만, 기존 권리 보존"
location: "마을 보건소"
cast: ["bori","cmd"]
purpose: "자발적 전투 합류"
conflictActionDecision: ["현장 의료의 필요","개인적 호기심","출격 자원"]
lines: [{"who":"bori","text":"지휘관님, 이제 저도 부대에 들어가고 싶어요."},{"who":"bori","text":"다음 출격에 데려가 주세요!"},{"who":"bori","text":"환자가 생기면 현장에서 바로 처치하는 게 좋으니까요."},{"who":"bori","text":"그리고 출격할 때마다 신기한 아이들을 만나신다면서요?"},{"who":"bori","text":"저도 보고 싶어요!"},{"who":"narr","text":"보리가 구급 가방을 단단히 멨다."},{"who":"bori","text":"걱정 마세요. 간호는 제가 전문가니까요."}]
cue: "기존 획득 카드/편성 명시 선택; 새 보상 없음"
estimatedReadingSeconds: 20
skipReplay: "기존 seen 시작 시 기록, skip/지난 이야기 유지; 지급은 joinByProgress; 카드 ack 별도"
variants: "기존 L8 지급은 제품 이력. 발견/정착/실제 누적 별50/소유/ack/seen 독립; 구 저장 권리 보존 및 재지급 금지. 기존 잘못된 첫 대사 재사용 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js 156~159","roster.js MATES","mates.js joinByProgress","chronicle.js dueScenes"]
originalLine: "고개 보건소. 잠든 사람들 사이에서 누군가 고개를 든다. / 쏘지 마요! …아니, 쏴요. 외피만 깨요. 이 사람들 아직 자는 거예요."
```

### br_bori_settle — 정착 — 보건소를 열었어요

```yaml
sceneID: "br_bori_settle"
placement: {"state":"approved","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 town_open","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"I","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "정착 큐 후보; 의료 서비스와 전투 소유 분리"
event: "first_safe_town_after_P01_completion"
condition: "discovered(bori) AND settled(bori) AND town_open AND P01 정착 완료 AND 실제 현장 가능·비경보; 선택 표시"
requiredJoins: []
requiredSeen: []
cycleLStars: "C1-P01 L15 승리 및 마을 개방 이후; 별 불필요"
location: "임시 보건소 또는 광장"
cast: ["bori","cmd"]
purpose: "생활 역할과 취향"
conflictActionDecision: ["진료 자리 마련","귀여운 그림 장식","초대"]
lines: [{"who":"bori","text":"지휘관님! 이제 여기서 진료할 거예요."},{"who":"bori","text":"다치면 언제든 오세요. 안 다쳐도 놀러 오시고요!"},{"who":"narr","text":"보건소 벽에 몬스터 그림이 여러 장 붙어 있다."},{"who":"bori","text":"아, 저 그림들이요? 환자분들이 무서워하시길래 제일 귀여운 것들만 남겼어요."},{"who":"narr","text":"지휘관이 그림들을 다시 바라본다."},{"who":"bori","text":"예쁘죠?"}]
cue: "기존 보건소 배경 또는 광장 지문"
estimatedReadingSeconds: 20
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "정착 자체를 선택 컷인 열람이나 전투 보유로 잠그지 않는다. 신규 시설/진료 시스템 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["BASE-REMASTER §2","townworld.js MATES.bori"]
```

### br_bori_bond_01 — 귀여움 순위

```yaml
sceneID: "br_bori_bond_01"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "bori"
status: "proposed"
runtimeMapping: "BOND_LINES.bori[0]; 기존 s=1 및 p≥0; 확장 표시 BR4/5 후보"
event: "bond_stage_1"
condition: "joined(bori) AND settled(bori) AND 실제 현장 가능·비경보 AND s≥1; 선택 열람"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "마을 광장"
cast: ["bori","cmd"]
purpose: "취향 공유"
conflictActionDecision: ["취향 공유","지휘관의 비언어적 반응","보리의 자연스러운 반응"]
lines: [{"who":"narr","text":"탁자 한가득 몬스터 그림이 펼쳐져 있었다."},{"who":"bori","text":"어머, 지휘관님! 마침 잘 오셨어요."},{"who":"bori","text":"둘 중에 어느 쪽이 더 귀여워요?"},{"who":"narr","text":"눈이 큰 쪽 대신, 다리가 여섯 달린 쪽을 가리켰다."},{"who":"bori","text":"역시! 저도 얘가 더 귀엽다고 생각했어요."},{"who":"bori","text":"특히 이 다리요."},{"who":"bori","text":"관절이 반대로 꺾이는 게 너무 귀엽지 않아요?"},{"who":"narr","text":"보리가 가방을 뒤적였다."},{"who":"bori","text":"그럼 얘랑 얘 중에서는요?"},{"who":"bori","text":"잠깐만요. 아직 서른 장 정도 더 있어요!"}]
cue: "그릴 순간: “잠깐만요. 아직 서른 장 정도 더 있어요!” / 화면: 탁자 가득 깔린 몬스터 그림 너머로 가방에서 그림 뭉치를 꺼내는 보리 / 표정: 눈이 반짝이는 신난 얼굴 / 주의: 앞에 놓인 그림은 다리 여섯 달린 녀석. 콩이의 실제 모습과 같게 그리지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 33
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "확장/compact 중 하나만; 기존 원문은 이력으로만 보존. 이전 인연 완독 불필요. 선택 열람·스킵·읽기 전용 다시보기; 새 보상 없음. 그림의 실제 적 모델과 맞지 않으면 소품 작화 후보로 제한."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.bori 453~459","bond.js BOND/lineOpen/syncBond","WRITING-GUIDE 인연 확장형"]
compactFallback: [{"who":"bori","text":"지휘관님도 얘가 더 귀엽죠? 역시! 잠깐만요, 아직 서른 장 정도 더 있어요!"}]
originalLine: "지휘관님, 맥박 좀 볼게요. …빠르네요. 처음엔 다 그래요."
lateUnlock: "폐장 후 옛 출격 그림을 보는 일상으로 동일 대사."
```

### br_bori_bond_02 — 이름이 있었어요

```yaml
sceneID: "br_bori_bond_02"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "bori"
status: "proposed"
runtimeMapping: "BOND_LINES.bori[1]; 기존 s=2 및 p≥10; 확장 표시 BR4/5 후보"
event: "bond_stage_2"
condition: "joined(bori) AND settled(bori) AND 실제 현장 가능·비경보 AND s≥2 AND seen(dawn1_1); 선택 열람"
requiredJoins: ["bori"]
requiredSeen: ["dawn1_1"]
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "보건소 창가"
cast: ["bori","cmd"]
purpose: "과거와 탐구 계기"
conflictActionDecision: ["병명 칸이 빈 옛 기록과 메모를 발견함","이름을 아는 환자들이라 이유를 알고 싶었다고 말함","지휘관의 기록도 쓰고 있던 것을 들킴"]
lines: [{"who":"narr","text":"보리가 오래된 환자 기록을 정리하고 있었다."},{"who":"narr","text":"한 장을 집어 들었다. 병명 칸이 비어 있었다."},{"who":"narr","text":"그 아래 작은 글씨. ‘곶감 두 개. 또 챙겨 주심.’"},{"who":"bori","text":"어머, 그건 제가 실습생 때 쓴 거예요."},{"who":"bori","text":"아무리 자도 피곤하다고 오신 분들이었어요."},{"who":"bori","text":"아무도 이유를 몰라서, 그냥 집으로 보내 드렸고요."},{"who":"narr","text":"보리의 시선이 낡은 기록 한 장에 멈췄다."},{"who":"bori","text":"다들 이름이 있었고, 제가 잘 아는 분들이었어요."},{"who":"bori","text":"무슨 일인지 알고 싶어서 공부하기 시작했어요."},{"who":"bori","text":"지금은…… 너무 좋아하게 된 것 같지만요."},{"who":"narr","text":"보리가 기록을 서랍에 넣었다. 맨 앞 장이 보였다."},{"who":"narr","text":"‘지휘관님. 괜찮다고 하시면 안 괜찮은 것.’"},{"who":"narr","text":"‘물 두 잔 드시면 졸린 것. 하품이 귀여우심.’"},{"who":"bori","text":"그, 그건 의료 기록이에요!"}]
cue: "그릴 순간: “다들 이름이 있었고, 제가 잘 아는 분들이었어요.” / 화면: 기존 그림 유지(창가의 보리와 기록) / 표정: 그리워하는 잔잔한 웃음 / 주의: 기록 속 글자와 환자 얼굴은 읽히지 않게. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 45
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "확장/compact 중 하나만; 기존 원문은 이력으로만 보존. 이전 인연 완독 불필요. 선택 열람·스킵·읽기 전용 다시보기; 새 보상 없음. 실습 당시 의료진 판단, 보리 독자 진단/귀가 지시 아님. 첫 환자와 우락이 연결/인간 정체 확증 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.bori 453~459","bond.js BOND/lineOpen/syncBond","WRITING-GUIDE 인연 확장형"]
compactFallback: [{"who":"bori","text":"실습 때 이상한 증상으로 오신 분들이 있었어요. 그때부터 공부했죠. 지금은 너무 좋아하게 된 것 같지만요."}]
originalLine: "보건소 약장 이름표 붙이는 거 도와줄래요? 지휘관님 글씨 반듯하네요."
lateUnlock: "폐장 후에도 실습생 시절 회상으로 독립 완결."
need: "dawn1_1"
```

### br_bori_bond_03 — 생일선물

```yaml
sceneID: "br_bori_bond_03"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "bori"
status: "proposed"
runtimeMapping: "BOND_LINES.bori[2]; 기존 s=3 및 p≥30; 확장 표시 BR4/5 후보"
event: "bond_stage_3"
condition: "joined(bori) AND settled(bori) AND 실제 현장 가능·비경보 AND s≥3 AND seen(dawn1_1); 선택 열람"
requiredJoins: ["bori"]
requiredSeen: ["dawn1_1"]
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "보건소"
cast: ["bori","cmd"]
purpose: "특별한 선물과 애착"
conflictActionDecision: ["특별한 선물과 애착","지휘관의 비언어적 반응","보리의 자연스러운 반응"]
lines: [{"who":"narr","text":"조사용으로 가져온 탈피 껍질을 건넸다."},{"who":"bori","text":"어머! 지휘관님, 오늘 제 생일인 거 어떻게 아셨어요?!"},{"who":"narr","text":"보리가 껍질을 두 손으로 받쳐 들었다."},{"who":"bori","text":"세상에…… 이렇게 온전한 건 처음 봐요!"},{"who":"bori","text":"여기 보세요. 발가락 모양까지 그대로 남아 있어요!"},{"who":"narr","text":"조사용이라고 말하려다 입을 다물었다."},{"who":"bori","text":"정말 감사합니다. 평생 소중하게 간직할게요!"},{"who":"narr","text":"보리가 껍질을 꼭 끌어안았다."}]
cue: "그릴 순간: “평생 소중하게 간직할게요!” / 화면: 커다란 탈피 껍질을 두 팔로 꼭 끌어안은 보리 / 표정: 세상에서 제일 행복한 얼굴 / 주의: 껍질은 마른 허물. 피나 사체, 보석처럼 보이지 않게. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 30
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "확장/compact 중 하나만; 기존 원문은 이력으로만 보존. 이전 인연 완독 불필요. 선택 열람·스킵·읽기 전용 다시보기; 새 보상 없음. 생일이라는 장면 내 설정만, 실제 달력/아이템 지급/조사 해명 불필요."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.bori 453~459","bond.js BOND/lineOpen/syncBond","WRITING-GUIDE 인연 확장형"]
compactFallback: [{"who":"bori","text":"어머! 지휘관님, 오늘 제 생일인 거 어떻게 아셨어요?! 이렇게 온전한 허물은 처음 봐요! 정말 감사해요!"}]
originalLine: "트럭 짐칸에서 붕대 감을 때 지휘관님이 잡아 주니까 손이 안 떨려요."
lateUnlock: "폐장 후에는 보관해 둔 옛 조사 자료를 가져온 생일 일상으로 동일 장면. 새 침식 발생 단정 금지."
need: "dawn1_1"
```

### br_bori_bond_04 — 정기 건강검진

```yaml
sceneID: "br_bori_bond_04"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "bori"
status: "proposed"
runtimeMapping: "BOND_LINES.bori[3]; 기존 s=4 및 p≥60; 확장 표시 BR4/5 후보"
event: "bond_stage_4"
condition: "joined(bori) AND settled(bori) AND 실제 현장 가능·비경보 AND s≥4 AND seen(dawn1_1); 선택 열람"
requiredJoins: ["bori"]
requiredSeen: ["dawn1_1"]
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "보건소"
cast: ["bori","cmd"]
purpose: "의학적 익숙함과 무자각 설렘"
conflictActionDecision: ["의학적 익숙함과 무자각 설렘","지휘관의 비언어적 반응","보리의 자연스러운 반응"]
lines: [{"who":"narr","text":"보리가 청진기를 꺼냈다."},{"who":"bori","text":"자, 힘 빼세요. 숨 크게 들이마시고요."},{"who":"bori","text":"좋아요. 아주 건강한 소리네요."},{"who":"bori","text":"심장이 하루에 십만 번 가까이 뛴다는 거 아세요?"},{"who":"bori","text":"쉬지도 않고요. 생각해 보면 정말 신기하지 않아요?"},{"who":"narr","text":"청진기를 가리켰다."},{"who":"bori","text":"어머, 제 것도 들어 보고 싶으세요? 좋아요!"},{"who":"narr","text":"청진기를 받아 들었다. 보리가 몸을 가까이했다."},{"who":"bori","text":"어때요? 잘 들려요?"},{"who":"narr","text":"맥박이 빠르다고 손짓했다."},{"who":"bori","text":"……조금 빠르다고요?"},{"who":"narr","text":"보리의 볼이 살짝 붉어졌다."},{"who":"bori","text":"제가 너무 신나서 그런가 봐요. 헤헤."}]
cue: "그릴 순간: “……조금 빠르다고요?” / 화면: 내가 청진기를 귀에 꽂은 시점. 바로 앞까지 다가온 보리 / 표정: 옅은 홍조, 본인도 몰랐다는 놀람 / 주의: 청진기 닿는 곳을 확대하지 않는다. 간호복은 평소대로. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 36
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "확장/compact 중 하나만; 기존 원문은 이력으로만 보존. 이전 인연 완독 불필요. 선택 열람·스킵·읽기 전용 다시보기; 새 보상 없음. 정상 지휘관 검진과 보리의 일시적 설렘만. 지휘관의 비정상 맥박/정체 추론 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.bori 453~459","bond.js BOND/lineOpen/syncBond","WRITING-GUIDE 인연 확장형"]
compactFallback: [{"who":"bori","text":"어머, 제 심장 소리도 들어 보실래요? ……조금 빠르다고요? 제가 너무 신나서 그런가 봐요. 헤헤."}]
originalLine: "첫 환자들, 집에 보낸 거 저예요. 그래서 이제 아무도 혼자 안 보내요. …지휘관님도요."
lateUnlock: "폐장 후 일상 검진으로 동일 대사."
need: "dawn1_1"
```

### br_bori_bond_05 — 오히려 좋아요

```yaml
sceneID: "br_bori_bond_05"
placement: {"state":"reference_only","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
owner: "bori"
status: "proposed"
runtimeMapping: "BOND_LINES.bori[4]; 기존 s=5 및 p≥100; 확장 표시 BR4/5 후보"
event: "bond_stage_5"
condition: "joined(bori) AND settled(bori) AND 실제 현장 가능·비경보 AND s≥5 AND seen(dawn1_1); 선택 열람"
requiredJoins: ["bori"]
requiredSeen: ["dawn1_1"]
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "마을 벤치"
cast: ["bori","cmd"]
purpose: "형태와 무관한 애정"
conflictActionDecision: ["형태와 무관한 애정","지휘관의 비언어적 반응","보리의 자연스러운 반응"]
lines: [{"who":"narr","text":"보리와 나란히 앉아 몬스터 그림을 펼쳐 봤다."},{"who":"bori","text":"그러고 보니 지휘관님."},{"who":"bori","text":"만약에 지휘관님도 좀비가 되시면 어떨까요?"},{"who":"narr","text":"보리가 잠깐 말을 멈췄다."},{"who":"bori","text":"저는 괜찮아요."},{"who":"bori","text":"어떤 모습이 되셔도 지휘관님은 지휘관님인걸요."},{"who":"narr","text":"보리와 눈이 마주쳤다."},{"who":"bori","text":"눈이 하나 더 생겨도 좋고, 팔이 네 개가 돼도……."},{"who":"narr","text":"보리의 눈이 점점 반짝였다."},{"who":"bori","text":"……어? 오히려 좋은데요?"},{"who":"narr","text":"보리가 활짝 웃었다."},{"who":"bori","text":"아, 그래도 지금 모습도 정말 좋아해요!"}]
cue: "그릴 순간: “……어? 오히려 좋은데요?” / 화면: 기존 그림 유지(벤치의 보리와 그림책) / 표정: 위로하다 진심으로 반한 얼굴 / 주의: 변한 지휘관의 모습을 그림에 넣지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 31
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "확장/compact 중 하나만; 기존 원문은 이력으로만 보존. 이전 인연 완독 불필요. 선택 열람·스킵·읽기 전용 다시보기; 새 보상 없음. 가정법 농담만. 직접 고백·관계 확정·지휘관 감정 확정 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js BOND_LINES.bori 453~459","bond.js BOND/lineOpen/syncBond","WRITING-GUIDE 인연 확장형"]
compactFallback: [{"who":"bori","text":"어떤 모습이 되셔도 지휘관님은 지휘관님인걸요. ……어? 오히려 좋은데요?"}]
originalLine: "약속해요. 지휘관님 이름도 제가 적을게요. 구한 사람 쪽에요."
lateUnlock: "폐장 후 옛 출격 그림을 보는 일상으로 동일 대사."
need: "dawn1_1"
```

### br_bori_camp_01 — 모닥불 1

```yaml
sceneID: "br_bori_camp_01"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "bori"
status: "proposed"
runtimeMapping: "CAMP_LINES.bori[0]; q 순서·답 둘·big=0 보존"
event: "existing_camp_question"
condition: "joined(bori) AND 기존 campInfo.due 및 q=0"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 모닥불 UI"
cast: ["bori","cmd"]
purpose: "수면 관심; 실제 답 존중"
conflictActionDecision: ["기존 질문","기존 답 선택","보리의 반응"]
lines: [{"who":"bori","text":"지휘관님, 잠은 몇 시간 자요? 솔직하게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "기존 답변/닫기 계약; 재생에서 점수나 q 변경 없음"
variants: "기존 campOpen/maxL>10 또는 1회차 종료, 5회 출격, 5/3점·q 업데이트 유지; 엔딩 뒤도 현재형 약속/과거 회상. 새 지휘관 발화 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js CAMP_LINES.bori 640~643","bond.js campInfo/answerCamp"]
answers: [{"choice":"다섯 시간쯤","response":"어머, 그건 적어요. 오늘은 좀 더 자요."},{"choice":"여덟 시간!","response":"좋네요! 계속 그렇게 자요."}]
big: 0
originalLine: {"q":"지휘관님, 잠은 몇 시간 자요? 솔직하게요.","a":[["다섯 시간쯤","…적어요. 오늘은 제가 불 끌게요. 일찍 자요."],["여덟 시간!","거짓말. 눈 밑이 다 말해요. 그래도 노력은 인정할게요."]],"big":0}
```

### br_bori_camp_02 — 모닥불 2

```yaml
sceneID: "br_bori_camp_02"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "bori"
status: "proposed"
runtimeMapping: "CAMP_LINES.bori[1]; q 순서·답 둘·big=0 보존"
event: "existing_camp_question"
condition: "joined(bori) AND 기존 campInfo.due 및 q=1"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 모닥불 UI"
cast: ["bori","cmd"]
purpose: "보리도 자신의 상태를 숨기지 않겠다는 약속"
conflictActionDecision: ["기존 질문","기존 답 선택","보리의 반응"]
lines: [{"who":"bori","text":"아프면 아프다고 말할 거죠?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "기존 답변/닫기 계약; 재생에서 점수나 q 변경 없음"
variants: "기존 campOpen/maxL>10 또는 1회차 종료, 5회 출격, 5/3점·q 업데이트 유지; 엔딩 뒤도 현재형 약속/과거 회상. 새 지휘관 발화 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js CAMP_LINES.bori 640~643","bond.js campInfo/answerCamp"]
answers: [{"choice":"응, 너한테 제일 먼저","response":"헤헤, 약속했어요. 저도 먼저 말씀드릴게요."},{"choice":"참을 수 있어","response":"참는 거 말고요! 아프면 꼭 말해 주세요."}]
big: 0
originalLine: {"q":"아프면 아프다고 말할 거죠?","a":[["응, 너한테 제일 먼저","…약속했어요. 저도 지휘관님한테 제일 먼저 말할게요."],["참을 수 있어","참는 거 말고요. 그거 제일 나쁜 처방이에요."]],"big":0}
```

### br_bori_camp_03 — 모닥불 3

```yaml
sceneID: "br_bori_camp_03"
placement: {"state":"draft","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
owner: "bori"
status: "proposed"
runtimeMapping: "CAMP_LINES.bori[2]; q 순서·답 둘·big=0 보존"
event: "existing_camp_question"
condition: "joined(bori) AND 기존 campInfo.due 및 q=2 AND seen(dawn1_1)"
requiredJoins: ["bori"]
requiredSeen: ["dawn1_1"]
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 모닥불 UI"
cast: ["bori","cmd"]
purpose: "첫 환자 경험 이후 타인의 후회에 공감; 보리 독자 진료 책임 확정 없음"
conflictActionDecision: ["기존 질문","기존 답 선택","보리의 반응"]
lines: [{"who":"bori","text":"지휘관님, 누굴 혼자 보냈다가 후회한 적 있어요?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "기존 답변/닫기 계약; 재생에서 점수나 q 변경 없음"
variants: "기존 campOpen/maxL>10 또는 1회차 종료, 5회 출격, 5/3점·q 업데이트 유지; 엔딩 뒤도 현재형 약속/과거 회상. 새 지휘관 발화 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js CAMP_LINES.bori 640~643","bond.js campInfo/answerCamp"]
answers: [{"choice":"있어. 그래서 이번엔 같이 가","response":"…네. 같이 가요."},{"choice":"없어","response":"다행이에요. 그건 오래 남아요."}]
big: 0
originalLine: {"q":"지휘관님, 누굴 혼자 보냈다가 후회한 적 있어요?","a":[["있어. 그래서 이번엔 같이 가","…네. 같이 가요."],["없어","다행이에요. 그건 오래 남아요."]],"big":0,"need":"dawn1_1"}
need: "dawn1_1"
```

### br_bori_daily_01 — 몬스터 취향

```yaml
sceneID: "br_bori_daily_01"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "PLAZA_LINES.bori[0]"
event: "plaza_line_or_optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "몬스터 취향"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"저번에 본 아이는 입이 세 개였어요! 하품할 때는 어떻게 하는 걸까요?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
originalLine: "명부에 오늘 이름 셋 더 적었어요. 다 깨어 있는 사람이에요."
```

### br_bori_daily_02 — 커피

```yaml
sceneID: "br_bori_daily_02"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "PLAZA_LINES.bori[1]"
event: "plaza_line_or_optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "커피"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"커피 끊었어요. 이건 보리차예요. …색이 진하다고요? 기분 탓이에요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
originalLine: "커피 끊었어요. 이건 보리차예요. …색이 진하다고요? 기분 탓이에요."
```

### br_bori_daily_03 — 물

```yaml
sceneID: "br_bori_daily_03"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "bori"
status: "proposed"
runtimeMapping: "PLAZA_LINES.bori[2]"
event: "plaza_line_or_optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "물"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"지휘관님, 물 드실래요? 저도 지금 마시려고요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
originalLine: "지휘관님, 물 마셨어요? 안 마셨죠. 여기요."
```

### br_bori_daily_04 — 모루와 식사

```yaml
sceneID: "br_bori_daily_04"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P03 L5~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","notes":["Prior firstOfferCandidate: P02 L6~9; P03 recommendation only if unread. Eligibility unchanged."]}
owner: "bori"
status: "proposed"
runtimeMapping: "PLAZA_LINES.bori[3]"
event: "plaza_line_or_optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND 모루 정착·현장 가능"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "모루와 식사"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"모루 씨가 오늘도 밥을 너무 많이 주셨어요. 맛있어서 다 먹었지만요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["모루 작가 (요청)","총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
originalLine: "모루 씨, 밥을 산처럼 주지 마요. …저도 한 그릇만 더요."
mate: "fox"
```

### br_bori_daily_05 — 직업

```yaml
sceneID: "br_bori_daily_05"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "townworld.MATES.bori.lines[0]"
event: "town_agent_line"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "직업"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"다치면 혼나요! …그래도 다치면 바로 와요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
originalLine: "다친 사람 없죠? 있으면 바로 와요"
```

### br_bori_daily_06 — 위생

```yaml
sceneID: "br_bori_daily_06"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "townworld.MATES.bori.lines[1]"
event: "town_agent_line"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "위생"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"물은 끓여 마셔요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
originalLine: "물은 끓여 마셔요!"
```

### br_bori_daily_07 — 작은 만족

```yaml
sceneID: "br_bori_daily_07"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L6~9","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "townworld.MATES.bori.lines[2]"
event: "town_agent_line"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "작은 만족"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"반창고 붙일 때 주름 안 잡히면 기분 좋아요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
originalLine: "오늘은 반창고가 남았어요"
```

### br_bori_daily_08 — 관찰

```yaml
sceneID: "br_bori_daily_08"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P02 L11~14","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "관찰"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"전에 본 좀비는 뼈가 없는 것처럼 움직였어요. 어떻게 서 있는 걸까요?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_09 — 그림

```yaml
sceneID: "br_bori_daily_09"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"p04_scene_craft_user_direction","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"bori","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated.","P04 story anchor/craft; original runtime guard retained until migration."]}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "그림"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"좀비 그림은 정말 잘 그리게 됐어요. 왜 아무도 초상화를 부탁하지 않으실까요?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_10 — 휴식

```yaml
sceneID: "br_bori_daily_10"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","firstOfferCandidate":"P03 L11~19"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "휴식"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"오늘은 아무것도 안 하고 쉴 거예요. 의학책 읽는 건 쉬는 거죠?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_11 — 몰입

```yaml
sceneID: "br_bori_daily_11"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "몰입"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"어머, 벌써 저녁이에요? 점심은 먹었던가……?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_12 — 의료 전문성

```yaml
sceneID: "br_bori_daily_12"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C1-P01","firstOfferCandidate":"P02 L1~4","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "의료 전문성"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"참지 말고 어디가 아픈지 말씀해 주세요. 천천히 들을게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_13 — 귀여운 취향

```yaml
sceneID: "br_bori_daily_13"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S4","anchor":"C2-P01","starCandidate":4,"starOwner":"bori","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "bori"
status: "approved"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "귀여운 취향"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"narr","text":"보리가 그림 속 몬스터를 가리켰다."},{"who":"bori","text":"이 아이는 화나면 몸이 동그래져요."},{"who":"bori","text":"너무 귀엽지 않아요?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_14 — 칭찬

```yaml
sceneID: "br_bori_daily_14"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "칭찬"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"저 칭찬 좋아해요. 잘한 건 잘했다고 말해 주세요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_15 — 산책

```yaml
sceneID: "br_bori_daily_15"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "산책"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"오늘 바람 좋네요. 지휘관님, 한 바퀴 걸어요?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_16 — 개인적 즐거움

```yaml
sceneID: "br_bori_daily_16"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"S5","anchor":"C2-P04","starCandidate":5,"starOwner":"bori","requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; never replaces source guard; star availability/cadence not calibrated."]}
owner: "bori"
status: "approved"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "개인적 즐거움"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"narr","text":"보리가 모처럼 수첩 없이 밥을 먹고 있었다."},{"who":"bori","text":"가끔은 아무 생각 없이 맛있는 거 먹는 게 제일 좋아요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_daily_17 — 발견

```yaml
sceneID: "br_bori_daily_17"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 ambient 후보"
event: "optional_ambient"
condition: "settled(bori) AND 실제 현장 가능·비경보"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "발견"
conflictActionDecision: ["해당 일상 상황","보리의 한 줄 반응","생활/연구 개성 표현"]
lines: [{"who":"bori","text":"지휘관님! 오늘 정말 신기한 걸 봤어요. 시간 나시면 이야기해 드릴게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "소품/상대/상황 부재 시 생략. 실제 적 외형 단정이 곤란하면 옛 그림에 대한 말로 처리. 기존 하루 보상 불변; 공통 대화 후보. 반복 노출 피함."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js PLAZA_LINES.bori 518~523","townworld.js MATES.bori 296","bond.js plazaInfo/tapPlaza"]
```

### br_bori_pair_puppy_01 — 판매 불가

```yaml
sceneID: "br_bori_pair_puppy_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"AR","anchor":"after_both_eligible_and_existing_guard","actualReadRequired":["br_bori_bond_03"],"notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 생활형 교류 후보; 기존 PAIR_LINES 배열 변경 없음"
event: "optional_town_pair"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND 짤랑 정착·현장 가능 AND actuallyRead(br_bori_bond_03) AND 안전 station 예약"
requiredJoins: []
requiredSeen: ["br_bori_bond_03"]
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["puppy","bori"]
purpose: "소중한 선물과 장사꾼의 엉뚱한 해석"
conflictActionDecision: ["가격 질문","판매 거절","짤랑의 가치 오해"]
lines: [{"who":"narr","text":"짤랑이 보리의 탈피 껍질을 발견한다."},{"who":"puppy","text":"어머, 이건 얼마짜리 물건이에요?"},{"who":"bori","text":"그건 안 팔아요. 제가 제일 좋아하는 거거든요!"},{"who":"puppy","text":"가격도 안 들어 보시고요?"},{"who":"bori","text":"그럼요!"},{"who":"puppy","text":"……그 정도로 귀한 물건이라니."},{"who":"narr","text":"짤랑이 갑자기 진지한 표정으로 껍질을 살핀다."}]
cue: "허물과 서로 다른 표정; 손 접점 연출 불필요"
estimatedReadingSeconds: 18
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "인연3 미열람/부재/경보 시 생략. 실제 판매·소유권 변경·신규 아이템 없음. 기존 PAIR_LINES 별도 보존."
crossReview: ["짤랑 작가 (요청)","총괄 (요청)"]
canonRefs: ["RELATIONSHIPS.md 짤랑–보리","CANON.md","townworld station"]
```

### br_bori_progress_01 — 우락이 이후

```yaml
sceneID: "br_bori_progress_01"
placement: {"state":"approved","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P01_2026-12-10_user_approved","anchor":"C1-P01 town_open / dawn1_1","phaseFloorCandidate":"C1-P01","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P01 승인 배치; 제품 구현 및 정확한 런타임 조건은 후속."],"flowCandidate":"I","firstOfferCandidate":"P01 town_open / P02 진입","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","sceneCraftReview":"C1-P02_context_action_consequence_user_direction"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "town_open AND settled(bori) AND 실제 현장 가능·비경보 AND seen(dawn1_1) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["dawn1_1"]
cycleLStars: "C1-P01 L15 정착 후 실제 공개 기준"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "우락이 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"narr","text":"보리가 보건소에서 우락이의 그림 옆에 금관 그림을 그려 넣는다."},{"who":"bori","text":"금관이 깨지자 그렇게 사라지다니…… 처음 보는 일이에요."},{"who":"narr","text":"보리가 그림 아래에 작은 물음표를 적는다."},{"who":"bori","text":"그림으로라도 남겨 둘게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 10
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 사건 전·경보·현장 불가 시 생략. 직접 미목격 시 보고를 듣고 기록한다는 지문으로 처리. C1 인간 정체/미러 확증 금지. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.dawn1_1"]
```

### br_bori_progress_02 — 빙수 이후

```yaml
sceneID: "br_bori_progress_02"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"C1-P02_2026-12-10_detail_review","anchor":"C1-P02 L20 dawn1_2 이후","phaseFloorCandidate":"C1-P02","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","C1-P02 20판 사용자 방향 인수; 실제 UI/빈도/구현 별도. 기존 대사/인연/소유 권리 보존."],"flowCandidate":"R","firstOfferCandidate":"P02 L20 이후","offerPolicy":"Optional first-offer priority only; preserve original eligibility, actual ownership, context and safety. Unread durable scenes carry forward; stale reactions use recap or omit. No forced playback or new rewards.","offerReview":"C1-P02_rebalance_candidate","sceneCraftReview":"C1-P02_context_action_consequence_user_direction"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(dawn1_2) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["dawn1_2"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "빙수 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"narr","text":"보리가 보건소에 따뜻한 물을 준비한다."},{"who":"bori","text":"추운 데 다녀오신 분들, 따뜻한 데서 좀 쉬세요."},{"who":"bori","text":"어디 불편하시면 바로 오시고요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 8
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.dawn1_2"]
```

### br_bori_progress_03 — 와장창 이후

```yaml
sceneID: "br_bori_progress_03"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"C1-P03 L20 dawn1_3 이후","phaseFloorCandidate":"C1-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R","firstOfferCandidate":"P03 L20 이후"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(dawn1_3) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["dawn1_3"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "와장창 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"narr","text":"보리가 도시에서 온 주민들의 상태를 확인한다."},{"who":"bori","text":"집이 생겼다고 바로 다 나은 건 아니에요. 오래 긴장하고 지내셨으니까요."},{"who":"bori","text":"이제는 편하게 쉬셔도 돼요. 불편한 곳 있으면 말씀하시고요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.dawn1_3"]
```

### br_bori_progress_04 — 뽀글이 이후

```yaml
sceneID: "br_bori_progress_04"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"p04_scene_craft_user_direction","anchor":"c02p03_memorial","phaseFloorCandidate":"C2-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions.","P04 story anchor/craft; original runtime guard retained until migration."],"flowCandidate":"R"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(c02p03_memorial) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["c02p03_memorial"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "뽀글이 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"집은 그대로인데 기억이…… 이상하죠. 기록은 남겨 둘게요. 다시 찾을 수 있게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","SCENARIO.md C2-P03"]
```

### br_bori_progress_05 — 승리 파티

```yaml
sceneID: "br_bori_progress_05"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending1","phaseFloorCandidate":"C1-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(ending1) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["ending1"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "승리 파티"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"이제 다들 좀 쉬어도 되겠네요! 오늘은 다치지 말고 신나게 노세요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.ending1"]
```

### br_bori_progress_06 — 2회차 무전 이후

```yaml
sceneID: "br_bori_progress_06"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"prologue2","phaseFloorCandidate":"C2-P01","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"I"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(prologue2) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["prologue2"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "2회차 무전 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"지휘관님, 저도 갈게요. 처음 가는 곳이면 구급 가방은 챙겨야죠."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.prologue2"]
```

### br_bori_progress_07 — 두 번째 우락이 이후

```yaml
sceneID: "br_bori_progress_07"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"dawn2_1","phaseFloorCandidate":"C2-P01","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"I"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(dawn2_1) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["dawn2_1"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "두 번째 우락이 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"……정말 돌아오셨어요. 이제부터가 중요해요. 제가 계속 상태를 살필게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.dawn2_1"]
```

### br_bori_progress_08 — 사실 확인 이후

```yaml
sceneID: "br_bori_progress_08"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"deulkkak","phaseFloorCandidate":"C2-P03","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(deulkkak) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["deulkkak"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "사실 확인 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"그 목소리 때문에 아직도 기다리는 분들이 있어요. 무슨 일이 있었는지 끝까지 알아야겠어요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 7
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.deulkkak"]
```

### br_bori_progress_09 — 마지막 줄 이후

```yaml
sceneID: "br_bori_progress_09"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"lastline","phaseFloorCandidate":"C2-P04","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(lastline) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["lastline"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "마지막 줄 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"지휘관님이 세던 숫자에 그런 뜻이 있었군요. …이제 지휘관님 이름도 다른 분들과 같이 기억할게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 8
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.lastline"]
```

### br_bori_progress_10 — 사고 인과 공개 이후

```yaml
sceneID: "br_bori_progress_10"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"dawn2_5","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(dawn2_5) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["dawn2_5"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "사고 인과 공개 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"점검을 미루는 결정이 그렇게 많은 사람에게 닿았군요. 아는 걸 외면하는 건 안 돼요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 7
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.dawn2_5"]
```

### br_bori_progress_11 — 촌장 공개 자백 이후

```yaml
sceneID: "br_bori_progress_11"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"chief56","phaseFloorCandidate":"C2-P06","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(chief56) AND 최신 공개 사건 우선 AND NOT seen(ending2)"
requiredJoins: []
requiredSeen: ["chief56"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "촌장 공개 자백 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"촌장님이 직접 말씀하셨죠. 그 말을 없던 일로 하지는 않을 거예요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.chief56"]
```

### br_bori_progress_12 — 폐장 이후

```yaml
sceneID: "br_bori_progress_12"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"anchor_review_only","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 진행 반응 후보; 해당 기존 메인 ID 유지, 내용은 BR4 월드 작가 정합"
event: "town_progress_line"
condition: "settled(bori) AND 실제 현장 가능·비경보 AND seen(ending2) AND 최신 공개 사건 우선"
requiredJoins: []
requiredSeen: ["ending2"]
cycleLStars: "최신 BR4 해당 사건 실제 공개 이후; 레벨만으로 우회 금지"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "폐장 이후"
conflictActionDecision: ["해당 기존 사건의 결과","보리의 판단과 감정","다음 행동/태도"]
lines: [{"who":"bori","text":"이제 명부에 새로 들어오는 분들에게 여기서 어떻게 지내고 싶은지부터 물어볼래요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "최신 반응 우선. 해당 사건 전·경보·현장 불가 시 생략. C1 인간 정체/미러 확증 금지; C2-P01 우락이 회복 및 C2-P04 지휘관 정체 실제 공개 후에만 해당 반응. 엔딩 후 이전 반응 재발생 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["TIMELINE.md","SCENARIO.md","story.js SCENES.ending2"]
```

### br_bori_call — 기존 최초 신호

```yaml
sceneID: "br_bori_call"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "MATE_LINES.bori.call"
event: "existing_or_candidate_call"
condition: "joined(bori) AND 최초 호출/신호, 기존 이벤트 조건"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "기존 최초 신호에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"부르면 가요. 구급 가방은 늘 싸 뒀어요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "부르면 가요. 구급 가방은 늘 싸 뒀어요."
```

### br_bori_star5 — 기존 5성 도달

```yaml
sceneID: "br_bori_star5"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing star5 line separate from candidate optional star reserve; do not double-notify."]}
owner: "bori"
status: "proposed"
runtimeMapping: "MATE_LINES.bori.star5"
event: "existing_or_candidate_star5"
condition: "joined(bori) AND 기존 최초 5성 이벤트; 과거 게이트와 독립"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "기존 5성 도달에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"헤헤, 이제 저한테 맡기시면 안심이죠?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "이제 말 안 해도 알아요. 다치기 전에 부를게요."
```

### br_bori_lead — 대장 출격

```yaml
sceneID: "br_bori_lead"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 출격 카드 후보"
event: "existing_or_candidate_lead"
condition: "joined(bori) AND 실제 출격 대장 bori; 무손실 약속 없음"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "대장 출격에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"다친 분들은 제 뒤로 오세요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
```

### br_bori_medic — 의무병 연계

```yaml
sceneID: "br_bori_medic"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 조건부 카드/결과 후보"
event: "existing_or_candidate_medic"
condition: "joined(bori) AND 실제 대장 bori 및 살아 있는 의무병 참가 확인; 시작 시 미참가면 표시 금지"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "의무병 연계에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"의무병 선생님들, 오늘도 잘 부탁해요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
```

### br_bori_sup — 지원 출격

```yaml
sceneID: "br_bori_sup"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "PETS.bori.line / 지원 카드 후보"
event: "existing_or_candidate_sup"
condition: "joined(bori) AND 실제 지원 bori; 고정 방어 지원 덱 없음"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "지원 출격에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"움직이지 마요, 붙여 줄게요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "움직이지 마요, 붙여 줄게요."
```

### br_bori_cast — 기본 스킬

```yaml
sceneID: "br_bori_cast"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "HEROES.bori skill 컷인 후보 / lore"
event: "existing_or_candidate_cast"
condition: "joined(bori) AND 실제 heroCast bori; 회복 성공 단정 없음"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "기본 스킬에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"괜찮아요, 따끔해요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "괜찮아요, 따끔해요!"
```

### br_bori_shout — 인연5 외침

```yaml
sceneID: "br_bori_shout"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "SHOUT_LINES.bori"
event: "existing_or_candidate_shout"
condition: "joined(bori) AND 실제 대장 bori 스킬 및 s≥5; 기존 컷인/외침 계약"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "인연5 외침에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"걱정 마세요! 제가 여기 있잖아요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "아무도 혼자 안 보내요! 따끔해요!"
```

### br_bori_heal — 회복 성공

```yaml
sceneID: "br_bori_heal"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 실제 효과 연동 후보; 현재 별도 문구 없음"
event: "existing_or_candidate_heal"
condition: "joined(bori) AND 실제 bori 원인 회복 및 병력 증가 검증 가능할 때만; 공용 heal 이벤트만으로 귀속 금지"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "회복 성공에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"좋아요! 천천히 일어나세요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
```

### br_bori_win — 일반 승리

```yaml
sceneID: "br_bori_win"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "WIN_LINES.bori"
event: "existing_or_candidate_win"
condition: "joined(bori) AND 실제 대장 bori 승리 및 s≥4"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "일반 승리에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"수고하셨어요! 자, 돌아가서 상태부터 볼까요?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "다친 사람 없어요. 명부에 적을 이름은 다 구한 쪽이에요."
```

### br_bori_three — 별3 승리

```yaml
sceneID: "br_bori_three"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "CHARACTERS.md 별3 / 결과 후보"
event: "existing_or_candidate_three"
condition: "joined(bori) AND 실제 일반 출격 별3 및 대장 bori; 기존 결과 외침 우선, 중복 출력 금지"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "별3 승리에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"별 세 개예요! 오늘은 저도 자랑 좀 해도 되죠?"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "빠진 이름이 없어요. …이런 날도 있네요."
```

### br_bori_lose — 패배

```yaml
sceneID: "br_bori_lose"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "CHARACTERS.md 패배 / 결과 후보"
event: "existing_or_candidate_lose"
condition: "joined(bori) AND 실제 결과 및 참가 확인; 전원 생환/치료 보장 금지"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "패배에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"괜찮아요. 지금은 정비부터 해요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
originalLine: "트럭에 다 있어요. 물 마시고 다시 가요. 지휘관님도요."
```

### br_bori_return — 귀환

```yaml
sceneID: "br_bori_return"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 결과 후/마을 후보"
event: "existing_or_candidate_return"
condition: "joined(bori) AND 실제 출격 종료 및 bori 참가/현장 확인"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "귀환에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"어머, 오늘도 신기한 아이가 많았어요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
```

### br_bori_level — 육성

```yaml
sceneID: "br_bori_level"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "신규 레벨업 UI 후보"
event: "existing_or_candidate_level"
condition: "joined(bori) AND 실제 대장 레벨 증가 후만; 새 효과 또는 성공 보장 아님"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 숙소 카드/결과/컷인; 전투 캔버스 신규 글 금지"
cast: ["bori"]
purpose: "육성에서 전투 정체성 표현"
conflictActionDecision: ["실제 발생한 해당 이벤트","보리의 반응","전문성/성취감 표현"]
lines: [{"who":"bori","text":"새로운 걸 배우는 건 언제나 즐거워요!"}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "조건 검증 불가 시 생략. 5성/호출은 기존 보상과 독립; 엔딩 전후 모두 가능한 중립 대사. 신규 텍스트 trigger는 BR4/5 검토 대상. 직접 방어는 실제 bori 대장일 때만; 자동/위임 발화 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["CANON.md","story.js MATE_LINES/WIN_LINES/SHOUT_LINES","roster.js HEROES/PETS","core.js lose/castHero/specialsUpdate","main.js"]
```

### br_bori_raid_lost — 방어전 패배 화자 가드

```yaml
sceneID: "br_bori_raid_lost"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "bori"
status: "proposed"
runtimeMapping: "RAID_LINES.lost; 기존 패배 결과의 보리 화자 가드 BR4 요청"
event: "raid_lost_result"
condition: "실제 방어 패배 AND settled(bori) AND 보리 현장 가능; 전투 소유/편성 불필요"
requiredJoins: []
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "안전한 마을 광장 또는 열린 기존 station"
cast: ["bori"]
purpose: "홀린 주민에게 이름 불러 주기; 조기 미합류 충돌 방지"
conflictActionDecision: ["실제 패배 이후 침식/홀린 주민 상황","이름을 불러 달라고 안내","다음 대응 준비"]
lines: [{"who":"bori","text":"홀린 분들 이름을 불러 주세요. 대답할 때까지요."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 표시/스킵; 재생 읽기 전용, 보상·소유·인연·저장 변경 없음"
variants: "보리 미합류/부재 시 기존 주민 또는 sys의 중립 안내 후보: '홀린 주민의 이름을 불러 주세요.' 실제 주민 상태 조건 확인, 없으면 생략. 직접/자동/위임 실제 출격 단정 없음."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js RAID_LINES.lost 417","SCENARIO 방어 결과","TIMELINE L4 보리 미합류"]
originalLine: "잠든 사람 이름 불러 줘요. 크게."
```

### br_bori_fire — 불꽃 — 명부를 덮는다

```yaml
sceneID: "br_bori_fire"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing ending selection preserved."]}
owner: "bori"
status: "proposed"
runtimeMapping: "FIRE_LINES.bori 그대로 보존; ending2 기존 선택 로직"
event: "existing_ending_fire"
condition: "기존 ending2 후일담 선택에서 bori 선정 (인연 3 이상 최고; 기존 tie/fallback 유지)"
requiredJoins: ["bori"]
requiredSeen: []
cycleLStars: "BR4 발견/정착 또는 별 전투 소유 조건; 정확한 별 수 HOLD"
location: "기존 엔딩 불꽃"
cast: ["cmd"]
purpose: "판단의 책임을 잊지 않되 기록할 일이 없는 밤을 맞음"
conflictActionDecision: ["기존 배웅이 끝남","보리가 명부를 덮음","지휘관 옆에서 불꽃을 봄"]
lines: [{"who":"narr","text":"밤. 진짜 불꽃놀이. 보리가 명부를 덮고 지휘관 옆에 앉는다. 오늘 밤은 아무도 적지 않아도 된다."}]
cue: "기존 초상/지문 우선; 새 동작·소품은 UX 후보"
estimatedReadingSeconds: 7
skipReplay: "기존 엔딩 및 replay 계약 그대로; 다른 인물 선정/없음 fallback 불변"
variants: "인연4/5 열람 전제 없음. ending2 이후 늦게 인연 상승해도 배웅/불꽃을 신규 재발생시키지 않음. 실명/새 대사/순서 변경 금지."
crossReview: ["총괄 (요청)"]
canonRefs: ["story.js FIRE_LINES.bori 603","CANON ending2","TIMELINE","chronicle.js"]
originalLine: "밤. 진짜 불꽃놀이. 보리가 명부를 덮고 지휘관 옆에 앉는다. 오늘 밤은 아무도 적지 않아도 된다."
```

## D. 후반 대화 및 교차 검수 인계

### 건강검진 — 공통 인연 연동 대화 후보 (독립 scene ID 추가 없음)
| 조건 | 대사 |
|---|---|
| C1 중반 이후 실제 진행·정착 | 지휘관님도 나중에 제대로 건강검진 한번 받아 보세요. 제가 해 드릴게요! |
| C2 진행 후반·정착 | 요즘 지휘관님이 너무 바쁘셔서 건강검진 한번 하기도 어렵네요. |
| 인연4 실제 열람 이후 | 지휘관님, 오늘 검진하는 날인 거 잊지 않으셨죠? 헤헤. |
| 인연5 및 인연4 실제 열람 이후 | 지휘관님 검진은 이제 저도 익숙해요. 어디가 약한지도 다 알거든요. |
| 인연5 및 인연4 실제 열람 이후 | 저도 건강검진 받으라고요? 그럼 이번에도 지휘관님이 해 주시는 거예요? |

후반 대사는 후보 풀의 대체 대사이며 일반 광장에 무조건 추가하지 않는다. 실제 열람 전 검진 경험 가정 금지. 단계별 강제 교체/검진 시스템·신규 점수 없음.

### 타인 소유 교류 후보 (총괄/상대 작가 검토, 신규 ID/실제 장면 미등록)

모루 식사 기존 장면을 살리고 손 근육 관찰은 폐기:
- 모루: 보리 선생님, 오늘은 밥 두 공기예요.
- 보리: 모루 씨는 하루에 얼마나 드시는 거예요?
- 모루: 왜요? 많이 먹으면 안 돼요?
- 보리: 아뇨! 그렇게 먹고도 근육으로 가는 게 너무 신기해서요.
- 모루: ……밥 먹어요, 그냥.
기존 br_fox_pair_bori_01/02 소유권 및 의료 휴식 장면 유지. 새 식사 후보는 중복 채택하지 않는다.

이슬 교류 후보: 실제 두 NPC 정착·현장 가능, 안전한 소품만.
- 이슬: 보리! 이상하게 생긴 거 찾았어!
- 보리: 어머! 어디서 찾았어요?!
- 이슬: 역시 보리한테 가져오길 잘했어!
- 보리: 다음에는 저도 데려가 주세요!
기존 약초/명부 공동 장면과 분리 또는 선택 채택.

으뜸 교류 후보: C1 엔딩 정착 이후, 양쪽 NPC 현장 가능.
- 보리: 으뜸 씨! 이 아이 관절 구조 좀 보세요. 너무 귀엽지 않아요?
- 으뜸: 생체역학적으로 대단히 비효율적인 구조군.
- 보리: 그쵸? 그런데도 잘 움직인다니까요!
- 으뜸: ……흥미롭네. 자료 좀 줘 봐.
정확한 말투·공동 연구 장면은 으뜸 작가/총괄 검수. 치료탄 공동 개발은 신규 C02에서 제외한다. [소멸탄 대체 결정](../wiki/engine.md#소멸탄치료탄-전투-카탈로그와-해금-상태)과 보리의 구조·의료는 별개다. P04에서 이슬이 뽀글이를 구할 수 있었는지 묻더라도 구제 가능성을 단정하거나 소멸탄으로 답하지 않는다.

## E. 아트 인계

인연마다 독립 CG 한 장 목표. 04 검진(근거리 POV, 은근한 홍조) → 03 생일선물(허물을 안고 기뻐함) → 01 귀여움 순위(탁자와 그림) → 05 노을 벤치 → 02 기록과 창가 순 권장. 모든 CG에 손 클로즈업을 강요하지 말고 핵심 행동과 얼굴·표정·거리감 중심. 손 그림자/손 근육 관찰은 신규 제작하지 않는다. 기본 제품 원화의 색·체형·복장 유지; 25세 성인 인상. 기존 제작물은 삭제하지 않고 재사용 판단은 아트 총괄 소유. 이전 BR3 인연2/3/4/5 이미지와 동일 ID를 무조건 연결하지 말고 장면 제목·내용·manifest를 교체 검증한다.

## F. 변경 범위 및 검수

- 기존 56개 ID 유지, 발견/정착/전투 소유 분리, 인연5편과 compact 재집필, 모닥불 3개 질문/선택지/보상 보존, 일상 17개 검토, 공동 장면 1개 재집필, 진행 반응 12개 정합, 전투/성장/불꽃 15개 검토. 기존 좋은 호출·지원·기본 스킬·3성·불꽃 문구 유지.
- 기존 원문 필드는 이력이다. 폐기한 첫 대사, 손 그림자, 손 관찰, 인간 정체/사망을 앞당기는 구 BR3 내용을 실제 노출하지 않는다.
- 총괄 요청: CANON, CHARACTERS, WRITING-GUIDE, BR4 scene manifest 및 context의 31세/첫 환자/인연 방향/정착과 소유 조건/국소 친밀감 예외/아트 보드 갱신. 해당 파일들은 이 독립 작가 PR에서 직접 수정하지 않는다. 기존 38 메인 ID의 C1 인간 정체 노출과 C1 엔딩 무전 분리는 월드 총괄 담당.
- 실제 개인 인연 소유 조건 및 인연2~3 dawn1_1 가드의 구 저장 이행, 공통 인연 연동 대화/실제 열람 조건 구현은 HOLD. 35별 후보 미확정. 기존 제품 기술·수치·해시·저장·정산 불변.
- 이 PR은 문서 납품이며 제품 적용·브라우저·전투 회귀 PASS가 아니다. 실제 에셋 생성 없음. 독립 검토 및 필수 CI 후 사용자 머지.

## BG3 도트 제작용 장비 외형 참조

[보리 장비 SD 원화](../../../art-concepts/bg3-sd-roster-v2/weapons/02-bori.png) · [공통 장비 참조표](../../../art-concepts/bg3-sd-roster-v2/weapons/README.md). 산호색과 상아색 몸체, 앞쪽 아래 사각 탄창이 보이는 v2. 서사 원문·기존 공개 조건·[CD-HR2](../../combat-design/CD-HR2-HERO-REWORK.md) 전투 규칙을 변경하지 않는다.

## BG3 도트 제작용 캐릭터 SD 원화

[보리 참조 위치와 승인 범위](../../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#bori) · [기본형](../../../art-concepts/bg3-sd-roster-v2/heroes/bori/basic-v01.png) · [전용 무기 전투형 v2](../../../art-concepts/bg3-sd-roster-v2/heroes/bori/combat-v02.png). 무기 단독본은 위의 기존 v2를 재사용한다. 기존 Master/Clean, 서사 및 제품 연결은 그대로 유지한다.

## BG3 전투 도트 제작 참조

[보리의 기본 정면·공격 정면·후면 8프레임](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md#영웅-bori). **이 세트가 최신 SD 정본이자 도트화 단일 입력**이다. 기존 SD 항목은 과거 이력 또는 다른 용도 참고이며 이 도트화에 대입하지 않는다. 산호색·상아색 기관단총을 양손으로 잡고 정후면에서 화면 위를 향함. 전투 판정·서사·해금·제품 적용 상태는 변경하지 않는다.

## 본편 캐릭터성·코미디 운용 (2026-12-20 사용자 방향)

공통 규칙은 [WRITING-GUIDE](../WRITING-GUIDE.md#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향). 핵심 한두 가지만 남기고, 나머지 아이디어·장면 후보는 [보관 플롯](../COMEDY-PLOT-BACKLOG.md)에 둔다. 아래 대사는 방향 예시이며 확정 원고가 아니다. 기존 승인 대사·인연·해금·공개 가드는 바꾸지 않는다.

**핵심:** 다들 물러서는 괴물에게도 먼저 다가가 살펴보지만, 다친 사람이 있으면 관찰을 멈추고 사람부터 본다. 긴급한 상황에선 지시가 짧고, 당장 해결할 수 없는 슬픔 앞에선 답을 지어내지 않고 상대가 말할 때까지 기다린다. 괴물을 귀여워하는 건 생활 속 개성이고, 목숨이 걸리면 누굴 먼저 돌볼지 망설이지 않는 게 보리의 또 다른 얼굴이다.

- **해 줄 수 없는 답, 해 줄 수 있는 일.** C02 P03에서 이슬이 뽀글이를 구할 수 있었는지 묻는다. 보리는 ‘방법이 없었다’고 대신 결론 내리지 않는다. 살피던 손을 멈추고 앉아서, 이슬이 먼저 가자고 할 때까지 곁을 지킨다. 이 장면은 치료탄이나 신규 치료 해금의 예고가 아니다.

- **콩이 (2026-12-26 사용자 승인).** 2장에서 길에서 따라온 강아지를 키운다. 침식으로 다리가 여섯 개다. 보리는 끝까지 그냥 강아지라고 하고, 물려도 반가워서 그런 거라고 한다. 콩이는 원래 모습으로 돌아오지 않고 그대로 마을에서 잘 지낸다. 괴물을 귀여워하는 보리의 말이 처음으로 맞은 경우다. 장면은 SCENARIO의 C2-P03·P04·P06 숨 고르기에 둔다.
- 콩이 승인 외형 정본: [전신 원화](../../../art-concepts/br-character/kongi/kongi-fullbody-v01.webp) · [manifest](../../../art-concepts/br-character/kongi/canon-manifest.json). 여섯 다리, 붉은 목도리, 버섯·이끼 돌기를 가진 데포르메 괴물. 보리의 강아지라는 호칭과 대사는 그대로 둔다.
- 새 적의 첫 체험이나 전투 뒤 안전한 자리에서 쓴다. 나중에 사람으로 돌아오는 보스에게는 감탄하지 않고, 생환 장면(C2-P01 우락이, C2-P02 빙수)에서는 처치만 한다.
- **보조 버릇:** 일반 적에게 귀여운 별명을 붙인다. 이슬이 붙인 이름(“동글이, 꼬불이, 뾰족이”)과 짝이 된다. 감탄과 전환을 한 줄에 담을 수 있다(“어머, 저렇게 멀리 뿜어요? …아, 맞으면 안 돼요! 피해요!”). C1-P02 EP0 보건소 벽의 ‘제일 귀여운 몬스터 그림’이 본편 첫 씨앗이다.
