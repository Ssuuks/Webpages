# BR-N2 딸깍(click) — 여기 여기 붙어라!

> **2026-12-17 사용자 승인 — 전투 기본 공격 리워크(설계 정본, 제품 구현 전):** 기본 공격은 음공(音功): 무협 음공처럼 소리 자체에 힘을 실어 넓은 범위 피해와 넉백을 가한다. DJ/음향 장비는 표현 매개체 후보이며 가수·보컬 경력은 추가하지 않는다. 기존 ‘음파 금지’는 기본 공격에 한해 이번 사용자 결정으로 대체. BPM/비트/음표/음악 전용 성장 키트는 여전히 미채택. 병력 비례 화력·의용군 소집·무한모드 잔류 지원 및 히든 공개 가드 유지. [CD-HR2 전투 스펙](../../combat-design/CD-HR2-HERO-REWORK.md)이 아래 과거 기본 공격 기술 및 전투 아트 요구와 충돌할 경우 우선한다. 인물의 과거·인연·대사·해금은 변경하지 않는다.

## 2026-12-11 BR-N4I 사용자 승인 — 등장·행적·공개

현재 24세, 사고 당시 21세. 사고 당시 대기 안내 방송을 했으나 결과와 전체 인과는 알지 못했다. 사고 후 공원을 떠나 생활하다 대침식을 겪었다. 직업·거처·생존 경로 세부 HOLD. 숫자부대가 길을 열고 C2-P01의 미러 세계와 우락이의 회복을 경험한 뒤, 현실 놀이공원에서 자신의 목소리를 반복해서 듣고 그 근원을 찾아온 딸깍과 마주친다. 숫자부대에 구조를 요청하거나 찾아온 것이 아니다. C1 인물 등장 없음, 송신탑 장기 고립·중계 차단·사고 녹음 해독 폐기. 최초 발견과 C2-P05 운영 책임 단서 공개는 별개. 처음에는 자기 목소리라는 사실과 옛 방송 업무만 말하며, 실제 운명과 전체 인과를 미리 알지 않는다. 이후 자발적으로 동행·정착하고 2부의 분위기 메이커와 진실 발견의 동행자 역할. 최종 귀가 방송 및 올3성 전투 소유, 인연·모닥불 소유 조건 유지. [공통 연표](../TIMELINE.md) 참조.

2026-12-10 KST 사용자 방향 승인 인수. 기준 main `21add531adfb7befc899b4e22e2e0976b672c04b`, #184 머지 확인(140ba449). 독립 검토 원고. **2026-12-10 사용자 캐릭터·능력 구조 및 최종 인연 방향 승인, 대사 최종 정돈 완료. 세부 수치/공통 정본 구현은 별도 승인.** 제품 코드·공통 정본·기존 cast·PLAN·공용 manifest 불변. 인연1~5의 갸루피스·추구미·원영적 긍정·생얼·데이트와 설렘은 최종 채택 방향. 나이는 BR-N4I 사용자 승인으로 현재 24세 확정. 세부 복장/표시 구현은 후보이다.

## A. 최종 캐릭터 결론 및 연기

- 콜사인 딸깍(click), 성인 여성. 24세(사고 당시 21세). 놀이공원 방송실 음향 기사 겸 DJ. 음향 장비·마이크·음향 편집·주민 방송, 광장 축제/공연 담당. 가수/보컬 캐릭터가 아니다. 노래 실력, 춤 실력, 가수 경력은 설정하지 않는다. 본편에서의 반응·반복 장치·페어는 문서 끝 [본편 캐릭터성·코미디 운용](#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향) 절을 따른다.
- **가볍고 정이 많은 극외향형 갸루. 사람들과 함께 있는 것이 제일 즐겁다.** 화려한 자기애·유행과 꾸미기에 대한 관심·소비의 충동·소소한 허영·참견과 낙천성이 웃음의 원천. 상대를 무시해서가 아니라 자기도 모르게 자기 기준으로 이야기를 받아들인다. 호의를 강요하지 않고 명확한 거절은 받아들인다. 타인의 고통을 개그로 소비하거나 무조건 낙관하라고 요구하지 않는다.
- 사람의 감정에 쉽게 공감하며 맛있는 음식과 예쁜 물건, 재미있는 장소를 나누고 싶어 한다. 사고 전에도 그런 사람이었다. 밝음은 트라우마의 가면이 아니며 철이 들어야 완성되는 인물이 아니다. 직업 실무는 기본 설정으로 두되 '평소 바보/위기에는 천재 프로' 반전의 반복 금지. 슬퍼하거나 놀라거나 따뜻하게 말을 건넬 때도 딸깍이다.
- 말투: 한국어 중심, 친한 사람에겐 반말(촌장과 처음 만나는 주민은 상황에 따른 해요체), 지휘관 호칭 '지휘관 씨', 친해지면 '우리 지휘관'. 어미를 늘이는 하이톤, 짧은 반문, 과장된 리액션, 엉뚱한 맥락 전환. '야호~!'는 인사에만 가끔 쓰고, 일본어 추임새는 꼭 필요한 맥락에만. 최종 원고에서는 억지 한본어를 제거하고 '야호~', '에~', '아~' 등 자연스러운 짧은 반응과 현대 생활 어휘(추구미·시밀러룩·럭키)를 필요한 장면에만 사용한다. 한국어 문장마다 슬랭 삽입, '~쨩/미나상/오네가이'의 기계적 사용, '야호 안녕' 이중 인사, 무의미한 외국어 억양/받침 흉내 금지. 가벼운 존댓말, 진짜 감탄, 당당한 자기애만으로도 식별되어야 한다. 실존 연예인의 말·음성·외형을 복제하지 않는다.
- 대표 대사: “에~? 세상 망했다고 안 놀 거야? 우리 아직 살아 있잖아!” (안전한 일상 맥락 한정; 재난 현장이나 추모의 말을 끊는 데 쓰지 않는다.) “나 오늘 좀 예쁘지 않아? 아, 어제도 예뻤구나.” “에? 돈 없어? 아까까진 있었는데?” “다음 마을까지만 같이 가면 안 돼?”
- 갸루피스, 큰 헤드폰, 밝은 화장, 장신구·사진·브런치·축제 진행. DJ 장비로 음반을 고르고 틀지만 직접 노래하거나 노래 실력 개그에 의존하지 않는다. '신도시 맘'은 생활감과 사교성의 연기 참고일 뿐 결혼/출산/배우자/자녀 설정 아님. 실제 사치품 공급·부동산·휴대전화 서비스가 존재한다는 세계관 변경 금지. 폐허에서 회수/수리한 소품, 천과 간식 등 현존 자원 활용.
- 외형: 기존 문서의 짧은 은회색 단발·큰 헤드폰·스위치가 달린 작업 조끼 보존. 웜톤 피부(옅은 태닝 후보), 호박빛 눈/아이라인, 실버·검정·골드와 마젠타 포인트, 큰 귀걸이, 네일, 허리선이 드러나는 성인 스트리트웨어/카고 하의 후보. 건강한 성인 실루엣과 자신감 있는 포즈, 노골적 성적 장면 없음. 방울의 통신 장비/하늘색 겨울옷, 쪽지의 회색 단발/안경/사무복과 구분. 헤어/색/복장 최종 아트 승인 별도.
- 관계 목표: 모든 주민에게 열려 있는 사교성 → 지휘관도 자연스럽게 자신의 생활에 포함 → 별도의 관객 없이 둘이서 시간을 보내고 싶어 함. 인연1~4는 일상·우정·신뢰; 인연5에는 사용자 승인 범위의 데이트와 가벼운 연애적 설렘을 적극 표현한다. 지휘관의 연애 감정, 공식 연인 관계, 직접적인 사랑 고백/성적 농담은 확정하지 않는다. 지휘관 신규 발화·외형·실명 없음.

### 승인 과정에서 수합한 매력 사례 및 선택 근거

| 참고 | 채택 | 배제 |
|---|---|---|
| 사용자가 지정한 NIKKE 루피 | 화려함과 자기애, 적극적 친밀감, 쇼핑/생활 소재 | 의상·말·상업 방송/개별 설정 복제 |
| 사용자가 제공한 리센느 미나미 갸루 콘셉트 / 거제 야호 사례 | 지역/생활 맥락과 과장된 인사의 부조화, 상대가 걱정하는데 예상 밖으로 받아치는 리듬, 간결하고 기억되는 어미·제스처 | 억지 한본어, 실존 인물 성대모사, 밈 문구의 반복·복제, 확인되지 않은 조회수/인기 인과 |
| 사용자 비유 '신도시 맘' | 브런치, 생활 수다, 동네 자랑, 과시와 인정의 공존 | 부모/배우자 설정, 특정 집단 비하 |
| 기존 승인 cast 10인 | 으뜸의 논증과 다른 사고방식, 방울의 소식과 다른 공동 놀이, 영차의 돌봄과 다른 동년배 친구 감각 | 누구나 위기에 갑자기 유능해지는 반복, 공식 연인 관계 강제, 타 인물의 기존 대사 교체 |

| 갸루계 오타쿠물(그 비스크 돌은 사랑을 한다, 오타쿠에게 상냥한 갸루는 없다!? 등) | 상대의 취향에 관심을 보이는 친화력, 함께 보내는 일상과 편안해지는 거리 | 원작 장면·외형 복제, 억지 관계 단계, 파라파라를 대표 행동으로 강제 |
| 사용자 승인 원영적 마인드/요즘 젊은 여성 생활 | 추구미·시밀러룩·갸루피스·생얼 부끄러움, 상황을 낙관적으로 전환하되 머리 망한 현실도 인정 | 유행어 남발, 실존 인물 외형·음성 복제, 강제 긍정 |

사례 근거는 이번 세션에서 이미 검토한 사용자 제공 설명 및 링크, 정본/실제 코드와 승인 원고이다. 추가 외부 매력 조사 반복 없음; 조회수/인기 수치 독립 검증하지 않았고 원고 근거로 사용하지 않는다. 사용자 제공 참고: [거제신문](https://www.geojenews.co.kr/news/articleView.html?idxno=97086), [여성센스 영상](https://www.facebook.com/iwomansense/videos/1890890271430232/). 링크는 참고 출처이며 본 원고에서 외부 영상 직접 재생 검증을 주장하지 않는다.

## B. 정본 보존과 시설·해금·전투 설계

- 사고 당시 대기 방송을 맡았고 사고 후 공원을 떠났다. C1 송신탑 불빛은 밤 방송 복선일 뿐이다. C2-P01 종료 뒤 현실 놀이공원에서 자발적으로 목소리를 찾아온 딸깍 발견, C2-P05 운영 책임의 단서 별도 공개. 마지막 방송·촌장 자인·41명과 하루의 배웅을 유지. 실제 공개 매체는 월드 상세에서 결정한다.
- C2-P01 종료 뒤 NPC 발견 및 이후 마을 정착 → 전투 소유 독립 → 편성/강화. **C1 실제 모든 캠페인 레벨 3성 AND C2 실제 모든 캠페인 레벨 3성**일 때 히든 전투 동료 지급. C2 분량 미정. C3 순찰 불필요. 이전 저장 소급·재접속·마지막 별/엔딩 동일 정산 및 다중 획득은 멱등 처리. 엔딩 먼저 보게 할 추가 조건은 요구하지 않음; 최종 레벨 정산 시 보상과 장면 표시 분리, 엔딩 큐 먼저 표시할 수 있음. 기존 보유 권리·별·강화 상한 불변. NPC 등장 이전은 키트/실루엣/보상 항목/도감 빈칸·신호/랜덤·알림으로 히든 정체 노출 금지. NPC 정착 후에도 최초 획득 전까지 전투 가능성 숨김. 기존 allStars(d)의 한 회차 기준은 다른 기능에서 그대로 유지; 신규 조건 별도. mates.addSig/callOnce/givePick 등 선소유 우회 방지, 획득 이후 기존 성장 경로 합류 검토. 호출 확률/기존 권리 변경 별도 검증.
- 마을: 기존 STORY.md 무전탑 방울·딸깍 공동 담당, 방울은 외부 통신/신호·호출·파견, 딸깍은 주민 방송/음향/녹음. C2-P01 마을 NPC 정착 뒤에는 마을 방어 중 대피와 확인된 안전 복귀를 주민에게 알리는 방송도 맡는다. 방울의 외부 무전·수비대 현장 연락과 별개이며 전투 소유·편성 및 선택 생활 컷 열람과 무관하다. 방어 사건의 대사는 SCENARIO에서만 관리한다. 광장 DJ·사회·신청곡(가사/실존곡 필요 없음). 쪽지는 의뢰·공지 원고, 딸깍은 읽어 준다. 광장 의뢰 게시판 통합 방향은 총괄 정합 후보, 강제 신규 시설/경제 없음. 으뜸에게 기존 연구소 갈래·무기/탄종 연구 역할 이관, lab.js 노트/두 갈래/원정 효과 보존, 기존 해금 시점/정산/신호 보상 유지 우선. 영차는 장비 설치·안전, 보리는 환자/치료, 딸깍을 물리학자/전자전 전문가/종합 연구자로 확장하지 않음.
- 개인 인연: **2026-12-26 사용자 결정으로 BR-N3의 ‘전투 소유 이후 개방’을 대체한다.** 마을 정착 장면(`br_click_settle`)을 본 뒤에는 전투 합류 전에도 인연1~5·일상 대화·모닥불 특별 대화를 연다. 합류 전 인연 점수는 대화(+2)와 특별 대화(+4/+8)로만 오르고, 덱·호출·출격 점수·성장은 전투 합류 뒤에 열린다. 점수 문턱은 다른 동료와 같은 0/40/120/240/400, p/s/q/t 의미, 선택 열람·스킵/재생 읽기 전용 보존. NPC/전투 구분이 히든 노출을 일으키지 않도록 UI 검토. 폐기된 미소유 인연 후보는 archive/pre-refactor/cast/click.md에 보존.

### 승인된 능력 구조 (수치·구현 HOLD)

| 영역 | 명칭 후보 | 표시 문구 | 설계 계약 |
|---|---|---|---|
| 대장 패시브 | 다 같이 놀자! | 함께하는 병사가 많을수록 화력이 강해져요. | 현재 병력 / 전투 기준 규모의 증가함수; 상한 필수. 소규모 평범, 대규모 최상위권. 단일 보스/근거리/치료/게이트 특화 동료를 모두 대체하지 않음. 병력 자체를 늘리는 패시브 금지. 기준·상한 및 실제 피해 적용 경로 별도 검증. |
| 대장 액티브 | 여기 여기 붙어라! | 방송으로 새로운 의용군을 불러 모아요. 전투가 진행될수록 소집 인원이 늘어나요. | 무한모드 구간 적정 병력 T(k)에 비례(3~5%는 초기 시험 예시), 현재 병력 정비례/절대 고정 금지. 동일 구간 내 현재 병력으로 산정하지 않아 복리 소집 방지. 기존 손실량/회복 풀과 독립, 보리의 대량 손실 복구보다 제한적. 일반/방어전은 해당 전투의 고정 기준/진행에 맞는 후보, 기준 미정. 전투 HUD 버튼에 현재 실제 소집량 +N 표시, 상세 도움말에 기준과 배율, 미지원 시 실제 계산과 일치하는 설명. |
| 지원 | 조금만 더 같이 가자 | 해방된 마을에 정착하는 병사 중 일부가 다음 모험에도 함께해요. | 무한모드 개편판 보스 정비의 초과 병력 잔류율만 소폭 증가. 현행 10% → 최대 15% 초기 시험 예시. 정착 코인과 잔류 중복 이득, 적정 병력 상한 및 위협 계산 변경 여부 검증. 다른 사격/게이트/회복 보너스 없음. 비무한모드 별도 약한 지원을 승인 전 추가하지 않는다; 모드별 효과 없음/미정 명시. |

실제 core.js segBk(k), segSupply(k), trimT(k), trimB(s), trimThreat(s), gain(s,k,...), newRaid; ENDGAME.md §93 정비 확인. B(k)=segBk(k), T(k)=4B(k) 현행. 보스 격파 후 의용군 합류 → n>T이면 T+0.1(n−T) 잔류, 나머지는 정착 → 카드 → 다음 구간. 정착 코인은 기존 log2(n/T) 기반, 딸깍 지원으로 병사까지 추가 유지하는 경제 이득은 별도 비교. n≤T는 지원 무효. 예: T=10000, 정비 후 n=20000, 기존 11000 → 후보 11500; +500명, +4.55%. 지원 없는 판의 결과/해시 유지. 소집 예: T=10000에서 3~5%면 300~500, 실제 버튼에 +N 표시. 상한/CD/강화 성장·게이지/특수병·보호/정비 전후 산정·일반/방어전 기준은 미확정. 실제 소집은 새 의용군 gain 경로 후보, 손실 회복·치료탄·회복 트리거/보급 카드 발동을 재귀 호출하지 않음. 소집·정착은 판 내 수치이며 마을 주민 수/사망자·이름의 수, 코인·인구 영구 성장에 직접 연결하지 않음. 위험한 상황에서 민간인을 강제로 모으는 설정 없음. 기존 보리/짤랑(보급 상자)·뭉치(게이트)·나비(보스)·으뜸(탄종 후보)의 차별성 보존. 동료 지원 슬롯 하나의 가치와 동일 시드 여러 빌드/도달 구간·정착 코인·후반 과성장·자동/수동·오프라인·세이브/결정론 검증. 성능 상위권 허용하되 일반 전투 전체 상위호환 금지.

## C. 장면 계약

아래 안정 ID는 신규 문서 매핑이며 기존 story.js ID를 교체하지 않는다. D=NPC발견(br_click_discover의 실제 발견; deulkkak은 C2-P05 운영 책임 단서 공개 별도 앵커), S=정착/실제 현장/비경보, O=전투 소유, R=해당 모드·실제 결과 및 참여, E=2회차 엔딩 완료. 발견 장면의 의무 정보는 기존 메인 큐에 유지; 선택 생활/인연/합류 표시가 필수 서사·보상·진행을 막지 않는다. 지휘관은 말하지 않으며 POV/손짓도 비식별. 대사 상대는 실제 소유/현장 가드(으뜸은 NPC 정착 확인). 타 원고에 없는 상대 신규 대사는 교차 검수 후보이며 수정하지 않는다. 이름 없는 주민은 지문으로만 표현한다. 야호는 몇 번의 대표 인사에 한정. 게임 실제 소품/위치/시간대 미지원 시 초상과 지문/compact 대체. 브런치·사진·패션·방송 소품은 생활 연출이지 신규 시스템/아이템/카메라 기능의 요구가 아니다. 회수·수리한 작은 카메라는 총괄 승인 후보, 실제 사진과 지휘관 반사상은 보여주지 않음. 소품 미승인 시 기념 포즈와 CG로 대체. 인연5 설렘은 사용자 승인된 국소 예외로 총괄 공통 정본 정합 전까지 다른 캐릭터에 자동 확장하지 않음.

## D. 발견·정착·전투 합류 및 인연

### br_click_glimpse — 스피커 앞의 여자

```yaml
sceneID: "br_click_glimpse"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"BR-N4I_user_direction","anchor":"C2-P01 종료 후 현실 놀이공원","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"M"}
owner: "click"
status: "proposed"
runtimeMapping: "C2 L19 승리 뒤. 말없이 지나치는 첫 모습(2026-12-28 분산). 이미 만난 저장에는 나오지 않는다."
event: "glimpse"
condition: "C2-P01 우락이 인간 회복 및 현실 귀환 뒤 놀이공원에서 실제 만남; 별·인연·선택 열람 조건 없음"
requiredJoins: []
requiredSeen: []
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "현실 놀이공원"
cast: ["narr"]
purpose: "말을 걸기 전에 먼저 보인다"
conflictActionDecision: ["방송이 나오는 스피커 앞에 누군가 먼저 와 있다"]
lines: [{"who":"narr","text":"며칠 뒤, 다시 공원에 갔다. 스피커에서 그 방송이 또 흘러나왔다. 헤드폰을 목에 건 여자가 스피커를 올려다보고 있었다."}]
cue: "A2 현실 놀이공원 스피커 앞, 먼저 와서 살피던 딸깍의 놀람과 호기심; 기존 초상/배경 우선"
estimatedReadingSeconds: 9
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 발견 및 동행은 메인 독립; C1 등장 금지. 방송의 반복과 자기 목소리만 확인. 피해자 운명·촌장 지시·사고 전체 인과·전투 소유 공개 금지. P03 deulkkak에서 운영 책임 단서 확인."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md","story.js deulkkak"]
compactFallback: "헤드폰을 목에 건 여자가 스피커를 올려다보고 있었다."
```

### br_click_discover — 사람이다

```yaml
sceneID: "br_click_discover"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"BR-N4I_user_direction","anchor":"C2-P01 종료 후 현실 놀이공원","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"M"}
owner: "click"
status: "proposed"
runtimeMapping: "C2 L33 승리 뒤. L19에 먼저 보인 뒤 처음 말을 나눈다(2026-12-28 분산). 전투 소유와 독립."
event: "discover"
condition: "C2-P01 우락이 인간 회복 및 현실 귀환 뒤 놀이공원에서 실제 만남; 별·인연·선택 열람 조건 없음"
requiredJoins: []
requiredSeen: []
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "현실 놀이공원"
cast: ["narr","click"]
purpose: "자신의 목소리를 따라 스스로 찾아온 사람"
conflictActionDecision: ["이상한 방송의 근원을 살피던 부대와 마주침","딸깍이 자기 목소리를 따라왔음을 밝힘","서로 인사하고 함께 알아보기로 함"]
lines: [{"who":"click","text":"어? 사람이다!"},{"who":"click","text":"혹시 그 방송 들었어요? 내 목소리가 자꾸 들려서 와 봤어."},{"who":"click","text":"나 예전에 여기서 방송했거든. 근데 왜 아직도 나오는 거지?"},{"who":"click","text":"아, 맞다! 딸깍이라고 해요."},{"who":"click","text":"여기 뭐 알아보러 온 거예요? 나도 같이 봐도 돼요?"}]
cue: "A2 현실 놀이공원 스피커 앞, 먼저 와서 살피던 딸깍의 놀람과 호기심; 기존 초상/배경 우선"
estimatedReadingSeconds: 27
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 발견 및 동행은 메인 독립; C1 등장 금지. 방송의 반복과 자기 목소리만 확인. 피해자 운명·촌장 지시·사고 전체 인과·전투 소유 공개 금지. P03 deulkkak에서 운영 책임 단서 확인."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md","story.js deulkkak"]
originalLine: "…그 방송, 제 목소리예요. 기다리라고 한 거. / 잡음 걷어 낼게요. …들을 준비 됐어요? 저는 안 됐어요."
compactFallback: "어? 사람이다! 내 목소리가 자꾸 들려서 와 봤어. 나 예전에 여기서 방송했거든. 딸깍이라고 해요!"
```

### br_click_settle — 우리 동네 좋다

```yaml
sceneID: "br_click_settle"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"plan_anchor_review","anchor":"C2-P01 종료 뒤 발견 및 마을 동행, P02 출격 전 NPC 정착","notes":["마을 동행 사실은 SCENARIO 메인 연결. 이 생활 컷의 미열람과 전투 소유는 정착의 전제 아님."],"flowCandidate":"T"}
owner: "click"
status: "proposed"
runtimeMapping: "신규 NPC 정착 큐; 전투 보상 아님"
event: "settle"
condition: "D AND 실제 첫 마을 정착 S"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "마을 광장"
cast: ["narr","click"]
purpose: "우리 동네 좋다"
conflictActionDecision: ["상황 또는 실제 사건 확인","우리 동네 좋다","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"광장으로 나온 딸깍이 주민들에게 손을 흔들었다. 한 주민이 천을 널고 다른 주민이 빈 의자를 닦았다."},{"who":"click","text":"여기 완전 살기 좋다! 저기 뭐 만드는 데야? 밥은 어디서 먹어?"},{"who":"narr","text":"지휘관이 식당 쪽을 가리킨다."},{"who":"click","text":"아, 가자 가자! 나 여기 친구부터 사귀어야겠어."},{"who":"narr","text":"잠시 뒤 딸깍은 모르는 주민 옆에 앉아 빵을 반으로 나눴다."},{"who":"click","text":"이거 맛있지 않아요? 내일도 여기서 봐요!"}]
cue: "A1 첫 생활 컷/밝은 미소; 기존 광장 배경"
estimatedReadingSeconds: 25
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건 미충족 시 미표시; 소품 미지원 시 초상/지문 대체."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "여기 완전 살기 좋다! 밥은 어디서 먹어? 가자, 나 아는 사람부터 만들어야겠어."
```

### br_click_join — 나도 갈래!

```yaml
sceneID: "br_click_join"
placement: {"state":"draft","kind":"lifecycle","role":"MAIN_LIFECYCLE_CANDIDATE","review":"plan_anchor_review","anchor":"C2-END/all-stars","notes":["Discovery and settlement separate from combat ownership. Existing optional/mandatory and skip semantics retained; no forced replay."],"flowCandidate":"T"}
owner: "click"
status: "proposed"
runtimeMapping: "신규 히든 획득 카드/합류 표시; 지급과 분리"
event: "join"
condition: "D AND O; C1 실제 모든 레벨 3성 AND C2 실제 모든 레벨 3성 지급 완료; 표시 큐"
requiredJoins: ["click"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "광장 출격 준비 장소"
cast: ["narr","click"]
purpose: "나도 갈래!"
conflictActionDecision: ["상황 또는 실제 사건 확인","나도 갈래!","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"출격 준비를 하는 부대에 딸깍이 작은 휴대용 확성기를 들고 다가온다. 이미 장비를 챙겼다."},{"who":"click","text":"맨날 나 빼고 다니는 거 너무한 거 아냐?"},{"who":"narr","text":"지휘관이 장비를 바라보자 딸깍이 웃으며 스위치를 보여 준다."},{"who":"click","text":"나도 갈래. 이거 챙겼어!"},{"who":"click","text":"사람 모으는 거 내가 진짜 좋아하잖아."},{"who":"narr","text":"딸깍이 부대원들 쪽으로 가서 손을 크게 흔든다."},{"who":"click","text":"여기 여기~! 출발하기 전에 다 모여 봐!"}]
cue: "A1 전투 원화 최초 공개/확성기 스위치·갸루피스; 공식 획득 UI 별도"
estimatedReadingSeconds: 24
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "엔딩 및 마지막 별 정산 동시 발생 시 메인 큐 후 표시; 소급 저장도 1회 지급. 미소유·미발견 카드·실루엣·키트 미노출."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "맨날 나 빼고 다니는 거 너무한 거 아냐? 나도 갈래! 이거 챙겼어!"
```

### br_click_bond_01 — 우리 좀 귀엽지 않아?

```yaml
sceneID: "br_click_bond_01"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
effectiveCondition: "정착 장면(br_click_settle)을 본 뒤 인연 1단계"
owner: "click"
status: "approved"
runtimeMapping: "BOND_LINES.click[0]; 합류 전 인연은 BOND_MEET.click"
event: "bond"
condition: "정착 장면(br_click_settle)을 본 뒤 인연 1단계; 전투 합류 전에도 대화로 쌓는다"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장 벤치"
cast: ["narr","click"]
purpose: "우리 좀 귀엽지 않아?"
conflictActionDecision: ["머리핀을 건네며 먼저 다가감","갸루피스를 틀리는 지휘관을 찍음","망한 사진을 제일 좋아하며 간직함"]
lines: [{"who":"narr","text":"딸깍이 벤치에서 머리핀을 번갈아 꽂아 보고 있었다."},{"who":"click","text":"야호~! 잠깐만, 이리 와 봐."},{"who":"narr","text":"딸깍이 머리핀 하나를 건네고 작은 카메라를 들었다."},{"who":"click","text":"지휘관 씨, 갸루피스 알아? 손등이 앞으로!"},{"who":"narr","text":"따라 했다."},{"who":"click","text":"아냐아냐, 그건 그냥 브이!"},{"who":"narr","text":"손을 뒤집어 봤다."},{"who":"click","text":"그건 ‘멈춰’잖아! 교통정리해?"},{"who":"narr","text":"찰칵. 하필 그때 셔터가 눌렸다."},{"who":"click","text":"아, 여기 진짜 감동인데? 이 손!"},{"who":"narr","text":"다시 찍자고 이번엔 제대로 된 손을 내밀었다."},{"who":"click","text":"아니야, 이게 좋아. 우리 좀 귀엽지 않아?"},{"who":"click","text":"이거 내가 갖고 있을래!"}]
cue: "그릴 순간: “아, 여기 진짜 감동인데? 이 손!” / 화면: 작은 카메라를 들고 배를 잡고 웃는 딸깍. 화면 앞쪽에 어정쩡하게 뒤집힌 내 손 / 표정: 눈물 날 만큼 웃는 얼굴 / 주의: 사진 속 지휘관은 손만. 딸깍 옷깃이 아니라 손에 머리핀. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 29
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "앞 인연 미열람/스킵/엔딩 후 늦은 해금도 독립 성립. NPC 단계에서 전투 소유/키트 언급 없음. 지휘관 비식별. 카메라는 폐허에서 회수·수리한 기념 촬영 소품 후보. 촬영/저장/사진 보상 기능 요구 없음. 실제 사진·거울에 지휘관 외형/얼굴/실명 노출 금지; 플레이어 POV, 딸깍 단독 컷·사진 뒷면/프레임/셔터 지문 대체. 카메라 설정 미승인 시 사진 대신 같은 포즈를 잡는 지문·CG로 완결."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "지휘관 씨, 갸루피스 알아? 아니아니, 손등이 앞으로 오게! 아~ 뭐야, 우리 좀 귀엽지 않아?"
```

### br_click_bond_02 — 추구미가 너무 많아

```yaml
sceneID: "br_click_bond_02"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
effectiveCondition: "정착 장면(br_click_settle)을 본 뒤 인연 2단계"
owner: "click"
status: "approved"
runtimeMapping: "BOND_LINES.click[1]; 합류 전 인연은 BOND_MEET.click"
event: "bond"
condition: "정착 장면(br_click_settle)을 본 뒤 인연 2단계; 전투 합류 전에도 대화로 쌓는다"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장 테이블/실제 열린 휴게 공간"
cast: ["narr","click"]
purpose: "추구미가 너무 많아"
conflictActionDecision: ["취향이 너무 많아 지휘관에게 골라 달라고 함","둘만의 리본을 온 광장에 나눠 줘 버림","1호와 2호는 둘만 있다고 보여 줌"]
lines: [{"who":"narr","text":"딸깍이 낡은 패션 잡지를 펼쳤다. 절반이 접혀 있었다."},{"who":"click","text":"에~ 나 추구미가 너무 많은데?"},{"who":"narr","text":"노란 리본을 가리켰다."},{"who":"click","text":"오, 이거 좋아? 그럼 우리 시밀러룩 할 수 있겠다!"},{"who":"click","text":"나 이런 거 상상하는 것만으로도 재밌어. 둘만 하자!"},{"who":"narr","text":"다음 날, 노란 리본을 달고 광장에 나갔다."},{"who":"narr","text":"모루도, 방울도, 촌장님도 노란 리본을 달고 있었다."},{"who":"click","text":"아~ 그게, 예쁘다길래 하나 주고, 또 주고…."},{"who":"narr","text":"딸깍이 내 리본 끝을 뒤집었다. ‘1호’라고 적혀 있었다."},{"who":"click","text":"짜잔. 2호는 나야. 이건 우리만 있어!"},{"who":"click","text":"다음에도 네가 골라 줘!"}]
cue: "그릴 순간: “짜잔. 2호는 나야.” / 화면: 자기 리본 끝을 뒤집어 보이는 딸깍. 뒤쪽 광장 사람들도 모두 노란 리본 / 표정: 비밀을 나눈 의기양양한 웃음 / 주의: ‘1호’ ‘2호’ 글자는 그림에 넣지 않고 작은 자수 표시로만. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 33
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "앞 인연 미열람/스킵/엔딩 후 늦은 해금도 독립 성립. NPC 단계에서 전투 소유/키트 언급 없음. 지휘관 비식별. 실제 의상 변경/수집/보상 없음. 잡지는 가상 삽화 또는 천 조각으로 대체. 지휘관의 고정 외형/성별/취향 설정 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "에~ 나 추구미가 너무 많아. 어? 이거 같이 하면 시밀러룩 되겠다! 다음에 또 골라 줘!"
```

### br_click_bond_03 — 오히려 좋아

```yaml
sceneID: "br_click_bond_03"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
effectiveCondition: "정착 장면(br_click_settle)을 본 뒤 인연 3단계"
owner: "click"
status: "approved"
runtimeMapping: "BOND_LINES.click[2]; 합류 전 인연은 BOND_MEET.click"
event: "bond"
condition: "정착 장면(br_click_settle)을 본 뒤 인연 3단계; 전투 합류 전에도 대화로 쌓는다"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장 인근 안전한 처마 아래"
cast: ["narr","click"]
purpose: "오히려 좋아"
conflictActionDecision: ["소풍을 나오자마자 비를 만남","카메라가 안 젖었다며 운이 좋다고 함","망한 머리까지 찍어 추억으로 남김"]
lines: [{"who":"narr","text":"딸깍과 소풍을 나왔다. 천을 펴자마자 굵은 비가 떨어졌다."},{"who":"click","text":"아~ 비 온다! 나 오늘 머리 진짜 잘됐는데!"},{"who":"narr","text":"딸깍이 바구니를 끌어안고 처마 밑으로 뛰었다. 따라 뛰었다."},{"who":"click","text":"아, 잠깐만. 근데 밖에 있었으면 더웠을 거 아냐?"},{"who":"narr","text":"선선한 바람이 불었다. 딸깍이 바구니에서 카메라부터 꺼냈다."},{"who":"click","text":"여기 시원하고, 비 오는 것도 예쁘고, 카메라도 안 젖었어."},{"who":"click","text":"우리 완전 럭키잖아~!"},{"who":"narr","text":"딸깍이 젖은 앞머리를 손끝으로 정리해 보더니 웃었다."},{"who":"click","text":"아, 머리는 망했다."},{"who":"click","text":"이건 오늘치 서사 적립한 거야."},{"who":"click","text":"근데 이건 찍어야 돼. 오늘 너무 웃겨!"}]
cue: "그릴 순간: “아, 머리는 망했다.” / 화면: 처마 밑, 젖은 앞머리를 손끝으로 집어 든 딸깍. 바깥은 굵은 비, 다른 손에 작은 카메라 / 표정: 포기하고 터진 웃음 / 주의: 물에 젖은 옷을 강조하지 않는다. 머리만 망했다. 빵이나 간식은 그리지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 36
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "앞 인연 미열람/스킵/엔딩 후 늦은 해금도 독립 성립. NPC 단계에서 전투 소유/키트 언급 없음. 지휘관 비식별. 카메라는 폐허에서 회수·수리한 기념 촬영 소품 후보. 촬영/저장/사진 보상 기능 요구 없음. 실제 사진·거울에 지휘관 외형/얼굴/실명 노출 금지; 플레이어 POV, 딸깍 단독 컷·사진 뒷면/프레임/셔터 지문 대체. 카메라 설정 미승인 시 사진 대신 같은 포즈를 잡는 지문·CG로 완결. 날씨는 선택 장면 지문/CG 내부의 사건일 뿐 실제 판 날씨·마을 시간 상태를 변경하지 않음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "여기 시원하고, 비 오는 것도 예쁘고, 카메라도 안 젖었어. 우리 완전 럭키잖아~! …아, 머리는 망했다."
```

### br_click_bond_04 — 너니까 괜찮아

```yaml
sceneID: "br_click_bond_04"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
effectiveCondition: "정착 장면(br_click_settle)을 본 뒤 인연 4단계"
owner: "click"
status: "approved"
runtimeMapping: "BOND_LINES.click[3]; 합류 전 인연은 BOND_MEET.click"
event: "bond"
condition: "정착 장면(br_click_settle)을 본 뒤 인연 4단계; 전투 합류 전에도 대화로 쌓는다"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "열린 숙소의 공용 공간"
cast: ["narr","click"]
purpose: "너니까 괜찮아"
conflictActionDecision: ["맨얼굴을 들켜 얼굴을 가림","돌아서 준 지휘관을 스스로 다시 부름","카메라를 엎고 너만 보라고 함"]
lines: [{"who":"narr","text":"쉬는 날. 딸깍이 헐렁한 생활복 차림으로 바닥에 늘어져 있었다."},{"who":"narr","text":"나를 보더니 두 손으로 얼굴을 가렸다."},{"who":"click","text":"아악! 잠깐만!"},{"who":"click","text":"나 오늘 눈썹도 안 그렸어!"},{"who":"narr","text":"손가락 사이로 나를 살피다가 고개를 돌렸다."},{"who":"click","text":"아~ 진짜 보지 마아…."},{"who":"narr","text":"눈을 감고 돌아섰다. 한참 조용했다."},{"who":"narr","text":"딸깍이 등을 톡톡 두드렸다. 돌아보니 손을 내리고 있었다."},{"who":"click","text":"…뭐 어때. 너잖아."},{"who":"click","text":"나 오늘 아무것도 하기 싫어. 같이 뒹굴자."},{"who":"narr","text":"딸깍이 탁자 위 카메라를 엎어 놓았다."},{"who":"click","text":"대신 오늘은 사진 금지! 이건 너만 봐."}]
cue: "그릴 순간: “대신 오늘은 사진 금지! 이건 너만 봐.” / 화면: 생활복 차림의 딸깍이 탁자 위 카메라를 손바닥으로 엎어 누르고 있다. 다른 손은 막 얼굴에서 내려온 참 / 표정: 화장기 없는 맨얼굴의 멋쩍은 웃음 / 주의: 못생기거나 어려 보이게 그리지 않는다. 속눈썹과 진한 화장만 없다. 간식과 비워 둔 옆자리는 그리지 않는다. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 32
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "앞 인연 미열람/스킵/엔딩 후 늦은 해금도 독립 성립. NPC 단계에서 전투 소유/키트 언급 없음. 지휘관 비식별. 생활복 딸깍의 선택 노출은 인연4 실제 열람 확인 및 총괄/UX 가드 승인 후에만. 소품/시설 불가 시 광장 가장자리로 대체. 생얼은 웃음거리/외모 평가가 아니라 신뢰의 표현."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "나 오늘 눈썹도 안 그렸어! 아~ 보지 마아…. …뭐 어때. 너잖아. 대신 오늘은 사진 금지! 이건 너만 봐."
```

### br_click_bond_05 — 오늘은 데이트

```yaml
sceneID: "br_click_bond_05"
placement: {"state":"approved","kind":"bond","role":"PRESERVE_UNCHANGED","review":"excluded"}
effectiveCondition: "정착 장면(br_click_settle)을 본 뒤 인연 5단계"
owner: "click"
status: "approved"
runtimeMapping: "BOND_LINES.click[4]; 합류 전 인연은 BOND_MEET.click"
event: "bond"
condition: "정착 장면(br_click_settle)을 본 뒤 인연 5단계; 전투 합류 전에도 대화로 쌓는다"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "안전한 광장·마을 산책길, 마지막은 노을 드는 길"
cast: ["narr","click"]
purpose: "오늘은 데이트"
conflictActionDecision: ["다른 약속을 미루고 둘만의 시간을 고름","1편의 사진을 간직해 온 걸 들킴","포즈를 잡지 못한 채 찍힌 사진을 지휘관에게 맡김"]
lines: [{"who":"narr","text":"딸깍이 한껏 꾸미고 광장 입구에서 손을 흔들었다. 노란 리본도 달았다."},{"who":"click","text":"야호~! 왔어? 오늘 우리 데이트하는 날이잖아!"},{"who":"narr","text":"지나가던 주민이 같이 놀자고 다가왔다."},{"who":"click","text":"아~ 미안! 오늘은 내가 먼저 약속 잡았어. 내일 같이 놀자!"},{"who":"narr","text":"딸깍이 손을 내밀었다. 손을 잡고 마을을 한 바퀴 돌았다."},{"who":"click","text":"아~ 오늘 진짜 재밌다. 벌써 해 지네?"},{"who":"narr","text":"노을이 내렸다. 딸깍이 카메라 가방을 열었다."},{"who":"narr","text":"안쪽에 사진이 붙어 있었다. 그날 찍은, 뒤집힌 내 손이었다."},{"who":"click","text":"앗, 보지 마! 그건… 그냥 귀여워서 붙인 거야!"},{"who":"click","text":"자, 찍자! 좀 더 가까이 와 봐. 더더~!"},{"who":"narr","text":"갸루피스를 하려던 손이 내려갔다. 딸깍이 나를 돌아봤다."},{"who":"narr","text":"잠깐 말이 없었다."},{"who":"click","text":"…아, 뭐야."},{"who":"click","text":"나 왜 떨리지?"},{"who":"narr","text":"찰칵. 하필 그때 셔터가 눌렸다."},{"who":"click","text":"……다시 찍을까?"},{"who":"narr","text":"고개를 저었다."},{"who":"click","text":"그럼 이건 네가 갖고 있어! 나 못 보겠어!"},{"who":"narr","text":"딸깍이 사진을 내 손에 쥐여 주고 얼굴을 가렸다."},{"who":"click","text":"…잃어버리면 안 돼!"}]
cue: "그릴 순간: “나 왜 떨리지?” / 화면: 노을 진 마을길에 나란히 선 채, 포즈를 잡으려던 손이 내려가고 이쪽을 돌아본 딸깍. 노란 리본, 열린 카메라 가방 안쪽에 붙은 작은 사진 / 표정: 웃음이 멎은 순간의 붉은 얼굴 / 주의: 갸루피스 금지. 다섯 장 중 유일하게 포즈 없는 그림. 벤치에 앉히지 않는다. 가방 속 사진은 1편의 뒤집힌 손으로만. 과한 접촉 금지. 공통 규격과 참조 그림은 art-concepts/bond-cg/README.md."
estimatedReadingSeconds: 52
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "앞 인연 미열람/스킵/엔딩 후 늦은 해금도 독립 성립. NPC 단계에서 전투 소유/키트 언급 없음. 지휘관 비식별. 카메라는 폐허에서 회수·수리한 기념 촬영 소품 후보. 촬영/저장/사진 보상 기능 요구 없음. 실제 사진·거울에 지휘관 외형/얼굴/실명 노출 금지; 플레이어 POV, 딸깍 단독 컷·사진 뒷면/프레임/셔터 지문 대체. 카메라 설정 미승인 시 사진 대신 같은 포즈를 잡는 지문·CG로 완결. 인연1에서 찍은 사진을 회수한다. 사진에는 뒤집힌 손만 보인다. 딸깍의 설렘만 표현, 지휘관의 연애 감정/고백/연인 관계 단정 없음. 2026-12-10 사용자 승인한 가벼운 연애적 분위기 예외; 공통 정본 정합 총괄."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "오늘 우리 데이트하는 날이잖아! …좀 더 가까이 와 봐. 더더~! …아, 뭐야. 나 왜 떨리지? 이건 네가 갖고 있어!"
```

## E. 모닥불·마을 일상 및 공동 생활

### br_click_camp_01 — 다 같이 먹을까?

```yaml
sceneID: "br_click_camp_01"
placement: {"state":"approved","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
effectiveCondition: "D AND S AND O; 기존 모닥불 자격/순번 AND campInfo.due AND 대상 click AND q=0"
owner: "click"
status: "approved"
runtimeMapping: "CAMP_LINES.click[0] 신규 q 후보"
event: "camp"
condition: "정착 장면(br_click_settle)을 본 뒤 기존 모닥불 순번; 전투 합류 전에도 가능 AND campInfo.due AND 대상 click AND q=0"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "모닥불"
cast: ["click"]
purpose: "다 같이 먹을까?"
conflictActionDecision: ["상황 또는 실제 사건 확인","다 같이 먹을까?","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"혼자 맛있는 거 먹을 때 누구 생각나?"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "기존 모닥불의 두 선택/3·5점 규칙 재사용 후보. 지휘관 선택은 UI 선택지이며 실제 발화 추가 아님. 순번 q 보존."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "혼자 맛있는 거 먹을 때 누구 생각나?"
answers: [["친구들","그치? 다음에 다 같이 먹자. 이번엔 나도 꼭 한 입 먹어야지!"],["아무도","에~ 그래? 그럼 다음엔 나 생각해 줘. 같이 먹게!"]]
big: 0
```

### br_click_camp_02 — 마을 자랑

```yaml
sceneID: "br_click_camp_02"
placement: {"state":"approved","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
effectiveCondition: "D AND S AND O; 기존 모닥불 자격/순번 AND campInfo.due AND 대상 click AND q=1"
owner: "click"
status: "approved"
runtimeMapping: "CAMP_LINES.click[1] 신규 q 후보"
event: "camp"
condition: "정착 장면(br_click_settle)을 본 뒤 기존 모닥불 순번; 전투 합류 전에도 가능 AND campInfo.due AND 대상 click AND q=1"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "모닥불"
cast: ["click"]
purpose: "마을 자랑"
conflictActionDecision: ["상황 또는 실제 사건 확인","마을 자랑","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"이 동네에서 제일 좋은 게 뭐 같아?"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "기존 모닥불의 두 선택/3·5점 규칙 재사용 후보. 지휘관 선택은 UI 선택지이며 실제 발화 추가 아님. 순번 q 보존."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "이 동네에서 제일 좋은 게 뭐 같아?"
answers: [["사람들","그치~! 여기선 나가면 꼭 아는 얼굴이 있잖아."],["조용한 밤","아~ 그건 좀 인정. 오늘은 음악 작게 틀까?"]]
big: 0
```

### br_click_camp_03 — 오늘의 선곡

```yaml
sceneID: "br_click_camp_03"
placement: {"state":"approved","kind":"camp","role":"PRESERVE_CAMP_CONTRACT","review":"branch_review_pending","notes":["Existing cadence, q, reward, choice and guard unchanged; optional discovery surface only, not a new unlock."]}
effectiveCondition: "D AND S AND O; 기존 모닥불 자격/순번 AND campInfo.due AND 대상 click AND q=2"
owner: "click"
status: "approved"
runtimeMapping: "CAMP_LINES.click[2] 신규 q 후보"
event: "camp"
condition: "정착 장면(br_click_settle)을 본 뒤 기존 모닥불 순번; 전투 합류 전에도 가능 AND campInfo.due AND 대상 click AND q=2"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "모닥불"
cast: ["click"]
purpose: "오늘의 선곡"
conflictActionDecision: ["상황 또는 실제 사건 확인","오늘의 선곡","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"우리 오늘 무슨 분위기로 놀까?"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "기존 모닥불의 두 선택/3·5점 규칙 재사용 후보. 지휘관 선택은 UI 선택지이며 실제 발화 추가 아님. 순번 q 보존."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "우리 오늘 무슨 분위기로 놀까?"
answers: [["신나게","좋아! 의자부터 치우자. 다칠라."],["조용하게","그럼 여기서 간식 먹자. 나 오늘은 그냥 옆에 있을래."]]
big: 0
```

### br_click_daily_morning — 아침 방송

```yaml
sceneID: "br_click_daily_morning"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C2-P01 종료 뒤 발견·정착 이후"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 날씨 언급 실제 조건 또는 삭제"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["narr","click"]
purpose: "아침 방송"
conflictActionDecision: ["상황 또는 실제 사건 확인","아침 방송","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"아침부터 마을 스피커가 켜졌다."},{"who":"click","text":"우리 마을 야호~! 오늘 날씨 좋으면 빨래도 널어요."},{"who":"click","text":"이따 광장에서 봐요!"},{"who":"narr","text":"광장에 나가니 딸깍이 벌써 와서 손을 흔들었다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 7
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 날씨 언급 실제 조건 또는 삭제"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "우리 마을 야호~! 오늘 날씨 좋으면 빨래도 널어요. 이따 광장에서 봐요!"
```

### br_click_daily_food — 빵 한 조각

```yaml
sceneID: "br_click_daily_food"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C2-P01 종료 뒤 발견·정착 이후"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 소품·식당 미지원 시 광장 간식"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "식당 앞"
cast: ["narr","click"]
purpose: "빵 한 조각"
conflictActionDecision: ["상황 또는 실제 사건 확인","빵 한 조각","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 빵을 두 조각으로 나눴다."},{"who":"click","text":"이거 진짜 맛있어! 지휘관 씨, 먹어 봐."},{"who":"click","text":"아, 나 먹던 건 말고 이쪽!"},{"who":"narr","text":"이미 한 입 베어 문 뒤였다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 7
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 소품·식당 미지원 시 광장 간식"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "이거 진짜 맛있어! 지휘관 씨, 먹어 봐. 아, 나 먹던 건 말고 이쪽!"
```

### br_click_daily_fashion — 오늘의 비주얼

```yaml
sceneID: "br_click_daily_fashion"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C2-P01 종료 뒤 발견·정착 이후"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 평상시 비경보"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click"]
purpose: "오늘의 비주얼"
conflictActionDecision: ["상황 또는 실제 사건 확인","오늘의 비주얼","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 반짝이는 금속판에 얼굴을 비춰 봤다."},{"who":"click","text":"어머, 오늘 나 좀 예쁘지 않아?"},{"who":"click","text":"아, 어제도 예뻤구나."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 평상시 비경보"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "어머, 오늘 나 좀 예쁘지 않아? 아, 어제도 예뻤구나."
```

### br_click_daily_shop — 색깔별로

```yaml
sceneID: "br_click_daily_shop"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 상점 실제 개방"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "상점"
cast: ["narr","click"]
purpose: "색깔별로"
conflictActionDecision: ["상황 또는 실제 사건 확인","색깔별로","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 천 조각을 색깔별로 펼쳤다."},{"who":"click","text":"에? 이거 색깔별로 있어?"},{"who":"click","text":"하나만 사면 다른 색 계속 생각나는데."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 상점 실제 개방"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "에? 이거 색깔별로 있어? 하나만 사면 다른 색 계속 생각나는데."
```

### br_click_daily_money — 아까는 있었는데

```yaml
sceneID: "br_click_daily_money"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C2-P01 종료 뒤 발견·정착 이후"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 개인 생활 농담; 플레이어 재화 실제 차감 없음"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "상점 앞"
cast: ["narr","click"]
purpose: "아까는 있었는데"
conflictActionDecision: ["상황 또는 실제 사건 확인","아까는 있었는데","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 빈 주머니를 뒤적였다."},{"who":"click","text":"에? 나 돈 없어? 아까까진 있었는데?"},{"who":"narr","text":"품에 색깔별 천이 한 아름이었다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 4
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 개인 생활 농담; 플레이어 재화 실제 차감 없음"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "에? 나 돈 없어? 아까까진 있었는데?"
```

### br_click_daily_town — 우리 동네

```yaml
sceneID: "br_click_daily_town"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 해당 시설 실제 존재 때만; 대체 '이 동네 좋다~'"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click"]
purpose: "우리 동네"
conflictActionDecision: ["상황 또는 실제 사건 확인","우리 동네","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 마을을 둘러보다 벤치를 가리켰다."},{"who":"click","text":"여기 벤치까지 생겼어?"},{"who":"click","text":"어머, 우리 동네 갈수록 예뻐지는데?"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 해당 시설 실제 존재 때만; 대체 '이 동네 좋다~'"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "여기 벤치까지 생겼어? 어머, 우리 동네 갈수록 예뻐지는데?"
```

### br_click_daily_plaza — 자리 있어요

```yaml
sceneID: "br_click_daily_plaza"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C2-P01 종료 뒤 발견·정착 이후"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 군중 없으면 의자만 가리킴"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click"]
purpose: "자리 있어요"
conflictActionDecision: ["상황 또는 실제 사건 확인","자리 있어요","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 빈 의자를 내밀며 처음 보는 주민을 불렀다."},{"who":"click","text":"여기 자리 있어요! 아, 처음 뵙죠?"},{"who":"click","text":"그럼 지금부터 친구 해요!"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 군중 없으면 의자만 가리킴"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "여기 자리 있어요! 아, 처음 뵙죠? 그럼 지금부터 친구 해요!"
```

### br_click_daily_radio — 신청곡 통

```yaml
sceneID: "br_click_daily_radio"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 가상 음반/곡 제목 없음, 실제 방송 서비스 조건"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["narr","click"]
purpose: "신청곡 통"
conflictActionDecision: ["상황 또는 실제 사건 확인","신청곡 통","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 신청곡 통에서 종이를 꺼내 읽었다."},{"who":"click","text":"어~ 이 곡 아는데!"},{"who":"click","text":"저녁에 틀어 드릴게요. 놀러 오세요!"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 가상 음반/곡 제목 없음, 실제 방송 서비스 조건"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "어~ 이 곡 아는데! 저녁에 틀어 드릴게요. 놀러 오세요!"
```

### br_click_daily_record — 잡음 제거

```yaml
sceneID: "br_click_daily_record"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"B","anchor":"C2-P01 종료 뒤 발견·정착 이후"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 주민 방송 음향 점검; 사고 단서 수집·해독 없음"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["narr","click"]
purpose: "잡음 제거"
conflictActionDecision: ["상황 또는 실제 사건 확인","잡음 제거","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 헤드폰을 쓰고 방송 소리를 점검했다."},{"who":"click","text":"잠깐만. 여기 소리 겹쳤어. 다시 들어 볼게."},{"who":"narr","text":"스피커에서 내 하품 소리가 나왔다."},{"who":"click","text":"아~ 이건 안 지울래."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 소품 미지원 시 독립 대사 또는 미표시. 주민 방송 점검이며 사고 단서·신규 공개 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "잠깐만. 여기 소리 겹쳤어. 다시 들어 볼게."
```

### br_click_daily_notice — 공지 읽기

```yaml
sceneID: "br_click_daily_notice"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 쪽지 실제 현장 불필요; 공지 내용은 기존 실제 상태"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["narr","click"]
purpose: "공지 읽기"
conflictActionDecision: ["상황 또는 실제 사건 확인","공지 읽기","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 쪽지의 공지 원고를 펼쳤다."},{"who":"click","text":"주민 여러분~ 오늘 공지 있어요!"},{"who":"click","text":"아, 이건 꼭 끝까지 들어 주세요."},{"who":"narr","text":"원고는 여덟 장이었다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 7
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 쪽지 실제 현장 불필요; 공지 내용은 기존 실제 상태"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "주민 여러분~ 오늘 공지 있어요! 아, 이건 꼭 끝까지 들어 주세요."
```

### br_click_daily_party — 저녁에 뭐 해

```yaml
sceneID: "br_click_daily_party"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 실제 축제 기능/시간 약속 없음"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click"]
purpose: "저녁에 뭐 해"
conflictActionDecision: ["상황 또는 실제 사건 확인","저녁에 뭐 해","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 남은 장식을 정리하다 나를 발견했다."},{"who":"click","text":"오늘 저녁 뭐 해?"},{"who":"click","text":"나 아무 계획 없는데 같이 놀자!"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 실제 축제 기능/시간 약속 없음"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "오늘 저녁 뭐 해? 나 아무 계획 없는데 같이 놀자!"
```

### br_click_daily_rest — 잠깐 쉬어

```yaml
sceneID: "br_click_daily_rest"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"L","anchor":"later_context"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 전투 결과 미단정"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장 벤치"
cast: ["narr","click"]
purpose: "잠깐 쉬어"
conflictActionDecision: ["상황 또는 실제 사건 확인","잠깐 쉬어","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 음악 소리를 줄이고 옆자리를 톡톡 쳤다."},{"who":"click","text":"힘들어? 그럼 여기 앉자."},{"who":"click","text":"아무것도 안 해도 돼."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 6
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 전투 결과 미단정"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "힘들어? 그럼 여기 앉자. 아무것도 안 해도 돼."
```

### br_click_daily_return — 왔다~!

```yaml
sceneID: "br_click_daily_return"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R2","anchor":"after_settle_and_existing_guard","publicBondCandidate":2,"requiresActualCombatOwnership":true,"notes":["Candidate relation gating only after combat ownership; NPC basic pool independent.","Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 실제 귀환, 승리 단정 금지"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "귀환 장소"
cast: ["narr","click"]
purpose: "왔다~!"
conflictActionDecision: ["상황 또는 실제 사건 확인","왔다~!","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"마을로 돌아오자 딸깍이 손을 흔들었다."},{"who":"click","text":"왔다~! 나 진짜 심심했잖아."},{"who":"click","text":"일단 밥 먹었어?"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 실제 귀환, 승리 단정 금지"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "왔다~! 나 진짜 심심했잖아. 일단 밥 먹었어?"
```

### br_click_daily_night — 좀 더 놀자

```yaml
sceneID: "br_click_daily_night"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"L","anchor":"later_context"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 비경보/모닥불 가능"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "모닥불"
cast: ["narr","click"]
purpose: "좀 더 놀자"
conflictActionDecision: ["상황 또는 실제 사건 확인","좀 더 놀자","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 모닥불 옆 사람들에게 컵을 하나씩 돌렸다."},{"who":"click","text":"아~ 집에 가기 싫다. 조금만 더 놀자."},{"who":"click","text":"졸리면 먼저 가도 돼!"},{"who":"narr","text":"그래 놓고 제일 먼저 잠들었다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 7
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 비경보/모닥불 가능"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아~ 집에 가기 싫다. 조금만 더 놀자. 졸리면 먼저 가도 돼!"
```

### br_click_daily_rain — 빨래와 비

```yaml
sceneID: "br_click_daily_rain"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase"}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 날씨 시스템 요구 없음; 상황 표현 지원될 때만"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click"]
purpose: "빨래와 비"
conflictActionDecision: ["상황 또는 실제 사건 확인","빨래와 비","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"갑자기 비가 와서 딸깍과 빨래를 안고 뛰어 들어왔다."},{"who":"click","text":"아~ 아까 날씨 좋았는데!"},{"who":"click","text":"이따 또 널면 되지 뭐."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 5
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 날씨 시스템 요구 없음; 상황 표현 지원될 때만"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아~ 아까 날씨 좋았는데! 이따 또 널면 되지 뭐."
```

### br_click_daily_memo — 오늘도 추억 하나

```yaml
sceneID: "br_click_daily_memo"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"R3","anchor":"after_settle_and_existing_guard","publicBondCandidate":3,"requiresActualCombatOwnership":true,"notes":["Candidate relation gating only after combat ownership; NPC basic pool independent.","Additional candidate gate only; public bond s, not raw points; no modification of bond itself."]}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활/직업 행동 및 선택 광장 대사 후보"
event: "idle"
condition: "D AND S; 사진 시스템 없음"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click"]
purpose: "오늘도 추억 하나"
conflictActionDecision: ["상황 또는 실제 사건 확인","사진 없이 추억","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍이 장식 옆에 모인 사람들을 둘러봤다."},{"who":"click","text":"아, 오늘 이 조합 너무 좋다!"},{"who":"click","text":"다음에도 이렇게 놀자."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 7
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 조건·소품 미지원 시 독립 대사 또는 미표시. 사진 시스템 없음"
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아, 오늘 이 조합 너무 좋다! 다음에도 이렇게 놀자."
```

### br_click_pair_mungchi_01 — 축제 회의

```yaml
sceneID: "br_click_pair_mungchi_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After initial introductions; not a new forced prerequisite unless actual dependency verified."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(mungchi) 실제 정착·현장·비경보"
requiredJoins: ["mungchi"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["mungchi","click","narr"]
purpose: "축제 회의"
conflictActionDecision: ["상대의 생활 행동","축제 역할과 즐거움","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"mungchi","text":"행사 시작은 내가 알릴게!"},{"who":"click","text":"좋아! 난 끝나면 뒤풀이 공지할게."},{"who":"mungchi","text":"아직 시작도 안 했는데?"},{"who":"click","text":"그러니까 미리 사람 모아야지!"},{"who":"narr","text":"뭉치가 웃으며 빈 의자를 함께 옮긴다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 10
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","mungchi 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "좋아! 난 끝나면 뒤풀이 공지할게."
```

### br_click_pair_fox_01 — 브런치 국밥

```yaml
sceneID: "br_click_pair_fox_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"B","anchor":"both_eligible_present","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(fox) 실제 정착·현장·비경보"
requiredJoins: ["fox"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "식당"
cast: ["click","fox"]
purpose: "브런치 국밥"
conflictActionDecision: ["상대의 생활 행동","동네 식사의 생활 개그","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"click","text":"모루 언니, 오늘은 브런치 먹으러 왔어!"},{"who":"fox","text":"국밥은 있는데요."},{"who":"click","text":"그럼 국밥 브런치네! 언니, 예쁘게 좀 담아 줘."},{"who":"fox","text":"그릇은 늘 그 그릇이에요."},{"who":"click","text":"아~ 맞네. 이런 게 또 감성이잖아."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 11
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","fox 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "모루 언니, 오늘은 브런치 먹으러 왔어!"
```

### br_click_pair_bori_01 — 화장품 상담

```yaml
sceneID: "br_click_pair_bori_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After initial introductions; not a new forced prerequisite unless actual dependency verified."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(bori) 실제 정착·현장·비경보"
requiredJoins: ["bori"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장/보건소 앞"
cast: ["click","bori","narr"]
purpose: "화장품 상담"
conflictActionDecision: ["상대의 생활 행동","좋아하는 것과 안전 판단 분리","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"click","text":"보리, 나 이거 바르면 더 예뻐질까?"},{"who":"bori","text":"성분을 먼저 봐야 하는데요. 어디서 구했어요?"},{"who":"click","text":"예뻐서 샀어!"},{"who":"narr","text":"보리가 용기 표기를 확인한다."},{"who":"click","text":"아, 알았어. 확인할 때까지 안 바를게. 근데 통은 진짜 예쁘지?"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 13
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","bori 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "보리, 나 이거 바르면 더 예뻐질까?"
```

### br_click_pair_penguin_01 — 방송과 무전

```yaml
sceneID: "br_click_pair_penguin_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"L","anchor":"later_context","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After deulkkak, real external communication and actual tower."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(penguin) 실제 정착·현장·비경보"
requiredJoins: ["penguin"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["penguin","click","narr"]
purpose: "방송과 무전"
conflictActionDecision: ["상대의 생활 행동","외부 통신과 주민 방송의 분업","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"penguin","text":"지휘관님! 외부 통신 들어왔어요."},{"who":"click","text":"아, 그럼 내 쪽은 잠깐 끌게."},{"who":"narr","text":"방울이 외부 무전을 마치고 딸깍 쪽에 고개를 끄덕였다."},{"who":"click","text":"이제 우리 저녁 행사 공지해도 돼?"},{"who":"penguin","text":"네! 저도 같이 들을래요."},{"who":"click","text":"그럼 너 신청곡 먼저 받아 줄게!"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 15
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","penguin 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아, 그럼 내 쪽은 잠깐 끌게."
```

### br_click_pair_nabi_01 — 춤은 안 춰

```yaml
sceneID: "br_click_pair_nabi_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After initial introductions; not a new forced prerequisite unless actual dependency verified."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(nabi) 실제 정착·현장·비경보"
requiredJoins: ["nabi"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["click","nabi","narr"]
purpose: "춤은 안 춰"
conflictActionDecision: ["상대의 생활 행동","거절 존중/조용한 참여","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"click","text":"나비~ 오늘 저녁에 같이 춤출래?"},{"who":"nabi","text":"안 춰."},{"who":"click","text":"그럼 구경할래?"},{"who":"nabi","text":"…간식 있어?"},{"who":"click","text":"있지! 그럼 앞자리 말고 구석 자리 잡아 둘게."},{"who":"narr","text":"나비는 작게 고개를 끄덕인다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 10
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","nabi 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "나비~ 오늘 저녁에 같이 춤출래?"
```

### br_click_pair_cat_01 — 공동시설

```yaml
sceneID: "br_click_pair_cat_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","After initial introductions; not a new forced prerequisite unless actual dependency verified."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(cat) 실제 정착·현장·비경보"
requiredJoins: ["cat"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["cat","click","narr"]
purpose: "공동시설"
conflictActionDecision: ["상대의 생활 행동","맥락 충돌과 실제 공지 협의","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"cat","text":"광장은 주민 공동시설이지 개인 공연장이 아닙니다."},{"who":"click","text":"에? 그럼 쪽지도 같이 놀면 되잖아."},{"who":"cat","text":"그런 의미가 아닙니다. 시간과 음량을 먼저 정하죠."},{"who":"click","text":"좋아! 그럼 끝나고 다 같이 커피도 마시자."},{"who":"narr","text":"쪽지는 일정표를 펼친다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 14
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","cat 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "에? 그럼 쪽지도 같이 놀면 되잖아."
```

### br_click_pair_sprite_01 — 꽃 장식

```yaml
sceneID: "br_click_pair_sprite_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"L","anchor":"later_context","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(sprite) 실제 정착·현장·비경보"
requiredJoins: ["sprite"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click","sprite"]
purpose: "꽃 장식"
conflictActionDecision: ["상대의 생활 행동","자연과 패션","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"narr","text":"이슬이 떨어진 꽃잎과 작은 가지를 가져온다."},{"who":"click","text":"어머, 이거 색 너무 예쁜데? 우리 머리에 해 볼까?"},{"who":"sprite","text":"이건 벌레 붙어 있어!"},{"who":"click","text":"으아~ 잠깐만!"},{"who":"narr","text":"이슬이 벌레를 바깥에 내려놓고 꽃잎을 골라 준다."},{"who":"click","text":"아, 고마워! 너도 하나 해 주자."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 15
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","sprite 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "어머, 이거 색 너무 예쁜데? 우리 머리에 해 볼까?"
```

### br_click_pair_newt_01 — 수리의 대가

```yaml
sceneID: "br_click_pair_newt_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"L","anchor":"later_context","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(newt) 실제 정착·현장·비경보"
requiredJoins: ["newt"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["newt","click","narr"]
purpose: "수리의 대가"
conflictActionDecision: ["상대의 생활 행동","직업 분담과 놀이","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"newt","text":"이걸 고쳐 놓으면 뭘 해 줄 건가?"},{"who":"click","text":"언니 전용 음악 틀어 줄게!"},{"who":"newt","text":"술이나 한잔 사게."},{"who":"click","text":"좋아! 음악도 틀자!"},{"who":"narr","text":"영차가 헛웃음을 지으며 공구를 정리한다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 10
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","newt 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "언니 전용 음악 틀어 줄게!"
```

### br_click_pair_puppy_01 — 두 개 한정판

```yaml
sceneID: "br_click_pair_puppy_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"S5","anchor":"C2-P04","starCandidate":5,"starOwner":"puppy","requiresActualCombatOwnership":true,"notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay.","Quality pass: independent multi-line optional scene reserved for growth. Only puppy must meet proposed star/ownership; other resident keeps original NPC/ownership/presence guard; not mandatory story."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(puppy) 실제 정착·현장·비경보"
requiredJoins: ["puppy"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "상점"
cast: ["puppy","click"]
purpose: "두 개 한정판"
conflictActionDecision: ["상대의 생활 행동","상인에게 선물하는 사고의 엇갈림","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"puppy","text":"이 장식은 딱 두 개밖에 없답니다."},{"who":"click","text":"에~? 그럼 두 개 다 살래!"},{"who":"puppy","text":"두 개 다요?"},{"who":"click","text":"응! 하나는 너 줄게."},{"who":"puppy","text":"…저한테요?"},{"who":"click","text":"너도 해. 같이 하면 예쁘겠다!"}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 10
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","puppy 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "에~? 그럼 두 개 다 살래!"
```

### br_click_pair_eutteum_01 — 어디까지 이해했어

```yaml
sceneID: "br_click_pair_eutteum_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"B","anchor":"both_eligible_present","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(eutteum) 실제 정착·현장·비경보"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "연구소 앞/광장"
cast: ["eutteum","click","narr"]
purpose: "어디까지 이해했어"
conflictActionDecision: ["상대의 생활 행동","지적 우월감이 작동하지 않는 친화력","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"eutteum","text":"내가 방금 설명한 것 중 어디까지 이해했지?"},{"who":"click","text":"처음에 자기소개한 데까지!"},{"who":"narr","text":"으뜸이 잠깐 말을 멈춘다."},{"who":"click","text":"근데 너 말할 때 되게 신나 보인다. 보기 좋다~"},{"who":"eutteum","text":"…논지와는 관계없는 관찰이군."},{"who":"click","text":"그래? 근데 머리 어디서 묶었어? 진짜 예쁘다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 15
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","eutteum 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "처음에 자기소개한 데까지!"
```

### br_click_pair_chief_01 — 밤에는 줄여

```yaml
sceneID: "br_click_pair_chief_01"
placement: {"state":"draft","kind":"pair","role":"TOWN_OPTIONAL","review":"cross_review_inherited_placement_first_pass","band":"L","anchor":"later_context","notes":["Both actual resident/ownership status and present, safe facility; retain original guard and #204 overlay."]}
owner: "click"
status: "proposed"
runtimeMapping: "신규 공동 생활 사건; 상대 cast 교차 검수"
event: "optional_town_pair"
condition: "D AND S AND 상대(chief) 실제 정착·현장·비경보"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["chief","click","narr"]
purpose: "밤에는 줄여"
conflictActionDecision: ["상대의 생활 행동","오지랖과 명확한 거절 수용","함께할 방법을 찾거나 요청 수용"]
lines: [{"who":"chief","text":"밤에는 음악 좀 줄이라니까!"},{"who":"click","text":"할머니, 무슨 노래 좋아하세요?"},{"who":"chief","text":"그 얘기가 아니여!"},{"who":"click","text":"아, 알았어요! 지금 줄일게요. 내일 낮엔 틀어 드려도 돼요?"},{"who":"narr","text":"딸깍이 음량을 낮춘다."}]
cue: "초상/지문 우선, 소품/동작은 구현 후보"
estimatedReadingSeconds: 11
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "상대 부재/시설 잠금 시 미표시. 상대의 과거/내면/기존 승인 장면 변경 없음. 으뜸은 NPC 정착 이후만, 전투 소유 불필요."
crossReview: ["총괄","엔진","UX","chief 원고 담당(요청)"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "할머니, 무슨 노래 좋아하세요?"
```

### br_click_daily_brunch — 브런치 야호

```yaml
sceneID: "br_click_daily_brunch"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"W","anchor":"after_settle_next_phase","notes":["A2 art candidate, not committed; optional long scene; avoid same-visit stacking."]}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활 선택 확장 에피소드 후보; 기존 인연에서 이관, 점수/보상 없음"
event: "idle"
condition: "D AND S; 실제 방송/광장 현장 및 비경보"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 후, 전투 별 조건 없음"
location: "식당 앞 탁자/광장"
cast: ["narr","click"]
purpose: "브런치 야호"
conflictActionDecision: ["두 사람 브런치","초대를 계속 늘려 자기 몫 사라짐","지휘관도 나누고 다음 모임을 기약"]
lines: [{"who":"narr","text":"딸깍이 빵과 음료를 예쁘게 차려 놓고 손짓했다."},{"who":"click","text":"앉아! 우리 브런치 하자."},{"who":"click","text":"나 이거 차리는 데 한참 걸렸어."},{"who":"narr","text":"지나가는 주민을 보자 딸깍이 또 손을 흔들었다."},{"who":"click","text":"어머, 안 먹었어요? 여기 앉아요!"},{"who":"narr","text":"빵을 반으로, 또 반으로 나눴다. 탁자가 꽉 찼다."},{"who":"click","text":"잠깐만. 나 오늘 빵 한 입도 못 먹었어."},{"who":"narr","text":"남겨 둔 내 빵을 반으로 나눠 건넸다."},{"who":"click","text":"아~ 뭐야, 나 지금 되게 감동했잖아."},{"who":"click","text":"근데 다음엔 큰 탁자 쓰자. 사람 더 부르게!"}]
cue: "A1 선택 생활 컷: 빵을 나누고 빈 접시. P1."
estimatedReadingSeconds: 33
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "인연 단계와 무관한 선택 생활 사건; 실제 소품/방송 조건 미지원 시 초상/지문 대체. 신규 보상 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "나 오늘 빵 한 입도 못 먹었어. …아~ 뭐야, 감동했잖아. 다음엔 큰 탁자 쓰자!"
```

### br_click_daily_requests — 신청곡 받아요

```yaml
sceneID: "br_click_daily_requests"
placement: {"state":"approved","kind":"daily","role":"TOWN_OPTIONAL","review":"body_first_pass","band":"L","anchor":"later_context","notes":["A2 art candidate, not committed; optional long scene; avoid same-visit stacking."]}
owner: "click"
status: "approved"
runtimeMapping: "NPC 생활 선택 확장 에피소드 후보; 기존 인연에서 이관, 점수/보상 없음"
event: "idle"
condition: "D AND S; 실제 방송/광장 현장 및 비경보"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 후, 전투 별 조건 없음"
location: "무전탑 방송 책상"
cast: ["narr","click"]
purpose: "신청곡 받아요"
conflictActionDecision: ["평범한 주민 사연","남의 일인데도 눈물과 웃음","감사를 직접 나누자고 권함"]
lines: [{"who":"narr","text":"딸깍이 신청곡 종이를 펼쳤다. 사연도 적혀 있었다."},{"who":"narr","text":"멀리 일하러 간 친구에게 잘 지내냐고 묻는 글이었다."},{"who":"click","text":"어~ 저도 그분 요즘 못 뵀는데. 듣고 계시려나?"},{"who":"narr","text":"다음은 매일 아침밥을 챙겨 주는 이웃에게 고맙다는 글이었다."},{"who":"click","text":"아, 잠깐만. 나 오늘 화장 진짜 잘됐는데…"},{"who":"narr","text":"딸깍이 눈가를 두드리며 손을 내밀었다. 휴지를 건넸다."},{"who":"click","text":"아~ 이런 사연 너무 좋아. 두 분 서로 아시는 거죠?"},{"who":"narr","text":"딸깍이 다시 마이크를 켰다."},{"who":"click","text":"두 분, 이 방송 끝나면 같이 밥 한번 드세요."},{"who":"click","text":"저도 갈래요!"}]
cue: "A1 선택 생활 컷: 신청 사연, 휴지, 눈물 맺힌 웃음. P1."
estimatedReadingSeconds: 37
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "인연 단계와 무관한 선택 생활 사건; 실제 소품/방송 조건 미지원 시 초상/지문 대체. 신규 보상 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아, 잠깐만. 나 오늘 화장 진짜 잘됐는데… 지휘관 씨, 휴지 좀. 두 분, 같이 밥 한번 드세요!"
```

## F. 메인 반응 및 전투·성장

### br_click_progress_tapes — 확인된 사실

```yaml
sceneID: "br_click_progress_tapes"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"selected_body_or_excerpt_review","anchor":"C2-P05 운영 책임 단서 공개","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "click"
status: "proposed"
runtimeMapping: "C2-P05 운영 책임 단서 공개 뒤 선택 반응; 메인 핵심 정보 반복 없음"
event: "progress"
condition: "D AND C2-P05 운영 책임 단서 실제 공개 완료"
requiredJoins: []
requiredSeen: ["br_click_discover","deulkkak"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["click","narr"]
purpose: "확인된 사실"
conflictActionDecision: ["상황 또는 실제 사건 확인","확인된 사실","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"이건 한 번만 더 확인하고 정리해 둘게요."},{"who":"narr","text":"딸깍이 메모를 정리한다. 다음에 물어보는 사람에게도 제대로 전할 수 있도록."}]
cue: "초상/지문 우선"
estimatedReadingSeconds: 8
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 해당 장면 정보 공개 후에만 선택 표시. 늦은 해금은 현재 상태에 맞춰 중립 대체; 신규 사실/보상 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "이건 한 번만 더 확인하고 정리해 둘게요."
```

### br_click_progress_memorial — 꽃 한 송이

```yaml
sceneID: "br_click_progress_memorial"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"selected_body_or_excerpt_review","anchor":"lastline","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "click"
status: "proposed"
runtimeMapping: "lastline 후 선택 생활 반응; 숫자/정체 언급 없음"
event: "progress"
condition: "D AND lastline 실제 공개 완료 AND 추모비 현장"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장 추모비"
cast: ["narr","click"]
purpose: "꽃 한 송이"
conflictActionDecision: ["상황 또는 실제 사건 확인","꽃 한 송이","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"딸깍은 추모비 앞에 작은 꽃을 놓는다. 잠시 이름들을 바라본다."},{"who":"click","text":"…다들, 오늘은 꽃 가져왔어요."}]
cue: "초상/지문 우선"
estimatedReadingSeconds: 7
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 해당 장면 정보 공개 후에만 선택 표시. 늦은 해금은 현재 상태에 맞춰 중립 대체; 신규 사실/보상 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "…다들, 오늘은 꽃 가져왔어요."
```

### br_click_progress_tape5 — 잠깐 쉬어요

```yaml
sceneID: "br_click_progress_tape5"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"selected_body_or_excerpt_review","anchor":"C2-P05 사고 인과 공개","phaseFloorCandidate":"C2-P05","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"R"}
owner: "click"
status: "proposed"
runtimeMapping: "C2-P05 사고 인과 공개 이후 선택 반응; 사고 원인 새 설명 없음"
event: "progress"
condition: "D AND C2-P05 사고 인과 실제 공개 완료"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "무전탑"
cast: ["narr","click"]
purpose: "잠깐 쉬어요"
conflictActionDecision: ["상황 또는 실제 사건 확인","잠깐 쉬어요","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"사고에 관한 이야기가 끝나자 딸깍은 잠시 말을 멈춘다."},{"who":"click","text":"잠깐 쉬었다 들을래요? 나 물 가져올게요."},{"who":"narr","text":"딸깍이 두 잔을 가지고 돌아온다."}]
cue: "초상/지문 우선"
estimatedReadingSeconds: 8
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 해당 장면 정보 공개 후에만 선택 표시. 늦은 해금은 현재 상태에 맞춰 중립 대체; 신규 사실/보상 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "잠깐 쉬었다 들을래요? 나 물 가져올게요."
```

### br_click_progress_chief56 — 읽은 건 저예요

```yaml
sceneID: "br_click_progress_chief56"
placement: {"state":"draft","kind":"progress","role":"EXISTING_MAIN_DEDUP","review":"selected_body_or_excerpt_review","anchor":"chief56","phaseFloorCandidate":"C2-P06","notes":["Reuse existing story scene, not a second playback."],"flowCandidate":"M"}
owner: "click"
status: "proposed"
runtimeMapping: "SCENES.chief56 해당 원문 보존 참조, 신규 독립 재생 금지"
event: "progress"
condition: "기존 chief56 실제 due"
requiredJoins: []
requiredSeen: []
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장/기존 고백 장소"
cast: ["chief","click","mungchi","narr"]
purpose: "읽은 건 저예요"
conflictActionDecision: ["상황 또는 실제 사건 확인","읽은 건 저예요","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"chief","text":"용서해 달라고는 안 해. 다 끝나면 그 이름들, 내가 읽을 거여."},{"who":"click","text":"읽은 건 저예요."},{"who":"mungchi","text":"두고 나온 건 나야."},{"who":"narr","text":"지휘관이 세 사람 곁에 선다."}]
cue: "A2 원문 장면"
estimatedReadingSeconds: 9
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "기존 메인 큐 일부 인용 참조일 뿐 전체 원문을 대체하거나 독립 출력하지 않는다. 선택 인연/전투 소유 불필요."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "읽은 건 저예요."
```

### br_click_progress_ending — 이제 집으로

```yaml
sceneID: "br_click_progress_ending"
placement: {"state":"draft","kind":"progress","role":"EXISTING_MAIN_DEDUP","review":"selected_body_or_excerpt_review","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Reuse existing story scene, not a second playback."],"flowCandidate":"M"}
owner: "click"
status: "proposed"
runtimeMapping: "SCENES.ending2 해당 원문 보존 참조; 하루/41명/지휘관 및 나머지 엔딩 그대로"
event: "progress"
condition: "기존 ending2 실제 due"
requiredJoins: []
requiredSeen: []
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "기존 놀이공원 방송실"
cast: ["narr","click"]
purpose: "이제 집으로"
conflictActionDecision: ["상황 또는 실제 사건 확인","이제 집으로","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"지휘관이 출구를 연다. 방송실에서 딸깍이 마이크를 켠다."},{"who":"click","text":"안전 요원이 도착했습니다. 출구가 열렸습니다. 손님 여러분, 이제 집으로 돌아가십시오."},{"who":"narr","text":"그날 밤 기다리던 손님들이 출구로 온다. 촌장이 명부를 펴고 이름을 하나씩 읽는다. 지휘관은 말없이 한 사람씩 센다."}]
cue: "A2 기존 엔딩. 방송 완료 후 '…다들, 잘 가요.'는 총괄 검토 후보일 뿐 원문에 삽입하지 않음."
estimatedReadingSeconds: 18
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "기존 메인 큐 일부 인용 참조일 뿐 전체 원문을 대체하거나 독립 출력하지 않는다. 선택 인연/전투 소유 불필요."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "안전 요원이 도착했습니다. 출구가 열렸습니다. 손님 여러분, 이제 집으로 돌아가십시오."
```

### br_click_progress_after — 다음 아침

```yaml
sceneID: "br_click_progress_after"
placement: {"state":"draft","kind":"progress","role":"OPTIONAL_PROGRESS_REACTION","review":"selected_body_or_excerpt_review","anchor":"ending2","phaseFloorCandidate":"C2-END","notes":["Existing timing/expiry/retrospective applies; never replay stale current-tense reactions."],"flowCandidate":"T"}
owner: "click"
status: "proposed"
runtimeMapping: "엔딩 후 NPC 생활 반응; 전투 보유 불필요"
event: "progress"
condition: "D AND S AND E"
requiredJoins: []
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "광장"
cast: ["narr","click"]
purpose: "다음 아침"
conflictActionDecision: ["상황 또는 실제 사건 확인","다음 아침","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"엔딩 이후 광장. 딸깍은 작은 스피커를 닦고 빈 의자를 꺼낸다."},{"who":"click","text":"오늘 저녁 뭐 할까?"},{"who":"narr","text":"지나가던 주민에게 딸깍이 손을 흔든다."},{"who":"click","text":"같이 놀아요! 밥 먹고 오세요~"}]
cue: "초상/지문 우선"
estimatedReadingSeconds: 11
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "실제 해당 장면 정보 공개 후에만 선택 표시. 늦은 해금은 현재 상태에 맞춰 중립 대체; 신규 사실/보상 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "오늘 저녁 뭐 할까?"
```

### br_click_combat_lead — 대장 편성

```yaml
sceneID: "br_click_combat_lead"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 대장 편성 실제 완료"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "대장 편성"
conflictActionDecision: ["상황 또는 실제 사건 확인","대장 편성","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"좋아! 오늘은 몇 명이나 모일까?"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "좋아! 오늘은 몇 명이나 모일까?"
```

### br_click_combat_support — 지원 편성

```yaml
sceneID: "br_click_combat_support"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 지원 편성 실제 완료"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "지원 편성"
conflictActionDecision: ["상황 또는 실제 사건 확인","지원 편성","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"나도 같이 가는 거지? 자리 하나 남겨 줘!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "나도 같이 가는 거지? 자리 하나 남겨 줘!"
```

### br_click_combat_sortie — 일반 출격

```yaml
sceneID: "br_click_combat_sortie"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 일반 캠페인 실제 대장 참여"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "일반 출격"
conflictActionDecision: ["상황 또는 실제 사건 확인","일반 출격","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"다들 챙겼지? 그럼 출발~!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "다들 챙겼지? 그럼 출발~!"
```

### br_click_combat_endless — 원정 출격

```yaml
sceneID: "br_click_combat_endless"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 무한모드 실제 대장 참여"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "원정 출격"
conflictActionDecision: ["상황 또는 실제 사건 확인","원정 출격","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"우리 오늘 몇 명까지 모일까? 완전 기대돼!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "우리 오늘 몇 명까지 모일까? 완전 기대돼!"
```

### br_click_combat_guard — 방어전

```yaml
sceneID: "br_click_combat_guard"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 고정 방어전 실제 대장 참여"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "방어전"
conflictActionDecision: ["상황 또는 실제 사건 확인","방어전","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"여기야, 여기! 다 같이 모여 봐!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "여기야, 여기! 다 같이 모여 봐!"
```

### br_click_combat_skill — 소집 발동

```yaml
sceneID: "br_click_combat_skill"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 대장 스킬 실제 성공 및 gain>0"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "소집 발동"
conflictActionDecision: ["상황 또는 실제 사건 확인","소집 발동","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"여기 여기 붙어라~!"}]
cue: "A1 전투 컷인/마이크 스위치/손 흔듦, 실제 소집량 +N 기존 HUD·이벤트 표시"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "여기 여기 붙어라~!"
```

### br_click_combat_large — 대규모 부대

```yaml
sceneID: "br_click_combat_large"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 실제 승인 화력 규모 문턱 통과"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "대규모 부대"
conflictActionDecision: ["상황 또는 실제 사건 확인","대규모 부대","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"어머, 이 정도면 축제 아니야?"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "어머, 이 정도면 축제 아니야?"
```

### br_click_combat_trim — 정착 지원

```yaml
sceneID: "br_click_combat_trim"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 무한모드 지원 및 추가 잔류 인원>0 실제 정비"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "정착 지원"
conflictActionDecision: ["상황 또는 실제 사건 확인","정착 지원","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"에~ 벌써 가게? 다음 마을까지만 같이 가면 안 돼?"}]
cue: "정비 보고 실제 추가 잔류량 표시; 강요 없이 남는 병사 선택"
estimatedReadingSeconds: 4
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "에~ 벌써 가게? 다음 마을까지만 같이 가면 안 돼?"
```

### br_click_combat_win — 승리

```yaml
sceneID: "br_click_combat_win"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "WIN_LINES.click(기존 s>=4 가드)"
event: "combat"
condition: "O AND 실제 전투 승리·참여"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "승리"
conflictActionDecision: ["상황 또는 실제 사건 확인","승리","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"아~ 기분 좋아! 이따 다 같이 뭐 먹자!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아~ 기분 좋아! 이따 다 같이 뭐 먹자!"
```

### br_click_combat_loss — 패배

```yaml
sceneID: "br_click_combat_loss"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 실제 패배·참여"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "패배"
conflictActionDecision: ["상황 또는 실제 사건 확인","패배","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"아… 속상해. 일단 다친 데부터 보자. 돌아가자."}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아… 속상해. 일단 다친 데부터 보자. 돌아가자."
```

### br_click_combat_upgrade — 강화

```yaml
sceneID: "br_click_combat_upgrade"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 실제 강화 결과 성공"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "강화"
conflictActionDecision: ["상황 또는 실제 사건 확인","강화","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"아~ 나 점점 완벽해지는데 어떡해?"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아~ 나 점점 완벽해지는데 어떡해?"
```

### br_click_combat_call — 호출

```yaml
sceneID: "br_click_combat_call"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "MATE_LINES.call.click 후보"
event: "combat"
condition: "O AND 실제 O 이후 첫 신호"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "호출"
conflictActionDecision: ["상황 또는 실제 사건 확인","호출","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"어? 내 이름 불렀어? 나 여기 있는데~!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "어? 내 이름 불렀어? 나 여기 있는데~!"
```

### br_click_combat_star — 5성

```yaml
sceneID: "br_click_combat_star"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing star5 line separate from candidate optional star reserve; do not double-notify."]}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 실제 O 이후 5성 달성"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "5성"
conflictActionDecision: ["상황 또는 실제 사건 확인","5성","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"이거 자랑해도 돼? 나 광장에 가야겠다!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "이거 자랑해도 돼? 나 광장에 가야겠다!"
```

### br_click_combat_return — 전투 귀환

```yaml
sceneID: "br_click_combat_return"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 실제 O 및 해당 출격 참여·귀환"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "전투 귀환"
conflictActionDecision: ["상황 또는 실제 사건 확인","전투 귀환","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"다음에 또 같이 가자. 근데 지금은 밥!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "다음에 또 같이 가자. 근데 지금은 밥!"
```

### br_click_combat_send — 파견

```yaml
sceneID: "br_click_combat_send"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 실제 O 이후 파견 시작"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "파견"
conflictActionDecision: ["상황 또는 실제 사건 확인","파견","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"다녀올게~! 돌아오면 얘기해 줄 게 많겠다."}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "다녀올게~! 돌아오면 얘기해 줄 게 많겠다."
```

### br_click_combat_send_return — 파견 귀환

```yaml
sceneID: "br_click_combat_send_return"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "실제 전투/성장 트리거 후보"
event: "combat"
condition: "O AND 실제 O 및 파견 귀환"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "파견 귀환"
conflictActionDecision: ["상황 또는 실제 사건 확인","파견 귀환","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"왔다~! 나 없는 동안 뭐 재밌는 일 없었어?"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "왔다~! 나 없는 동안 뭐 재밌는 일 없었어?"
```

### br_click_combat_shout — 지원 외침

```yaml
sceneID: "br_click_combat_shout"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending"}
owner: "click"
status: "proposed"
runtimeMapping: "SHOUT_LINES.click(기존 s>=5 가드)"
event: "combat"
condition: "O AND 실제 지원 참여 및 기존 인연/외침 조건"
requiredJoins: ["click"]
requiredSeen: []
cycleLStars: "C1+C2 올3성 전투 소유 후; 실제 조건 추가"
location: "기존 출격/결과/편성/컷인 UI"
cast: ["click"]
purpose: "지원 외침"
conflictActionDecision: ["상황 또는 실제 사건 확인","지원 외침","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"click","text":"여기 있어~! 같이 가!"}]
cue: "기존 카드·초상·짧은 결과 자막; 캔버스 장문 금지"
estimatedReadingSeconds: 3
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "미소유/미참여/효과 미발동/자동 위임에서 개인 전투 발화 금지 또는 중립 시스템 문구. 패배 후 전원 귀환/회복 단정 없음. 실제 보상 추가 없음."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "여기 있어~! 같이 가!"
```

### br_click_fire — 내일 또 놀자

```yaml
sceneID: "br_click_fire"
placement: {"state":"draft","kind":"other","role":"PRESERVE_EXISTING_TRIGGER","review":"hook_semantic_review_pending","notes":["Existing ending selection preserved."]}
owner: "click"
status: "proposed"
runtimeMapping: "FIRE_LINES.click 후보; 기존 엔딩/선정 로직 보존"
event: "fire"
condition: "E AND D AND 실제 FIRE_LINES 선정 가드; 해당 선정 가능 자격"
requiredJoins: ["click"]
requiredSeen: ["br_click_discover"]
cycleLStars: "C2-P01 종료 뒤 발견 이후; 전투 별 조건 없음(선택 FIRE_LINES 예외)"
location: "마을 불꽃 이후"
cast: ["narr","click"]
purpose: "내일 또 놀자"
conflictActionDecision: ["상황 또는 실제 사건 확인","내일 또 놀자","딸깍의 반응과 관계/생활 표현"]
lines: [{"who":"narr","text":"불꽃이 사라진 뒤 딸깍이 빈 의자 두 개를 당겨 놓는다."},{"who":"click","text":"아~ 오늘은 집에 가기 아깝다."},{"who":"click","text":"내일 또 놀자. 사람 많이 불러서."},{"who":"narr","text":"딸깍이 지휘관 옆에 앉아 아직 밝은 광장을 바라본다."}]
cue: "A1 개인 후일담 또는 A2 엔딩 공동 구도 총괄 배정"
estimatedReadingSeconds: 12
skipReplay: "선택 스킵; 다시보기 읽기 전용. 필수 기존 메인 큐·획득·보상·점수·정산과 분리."
variants: "올3성 지급이 엔딩 표시 뒤라 최초 엔딩에서 선택 불가능하면 미출력. NPC 미소유 일반 후일담은 progress_after. 엔딩 재생으로 획득/점수/선정 변경 금지."
crossReview: ["총괄","엔진","UX"]
canonRefs: ["CANON.md","WRITING-GUIDE.md","BR4-CONTENT-PROGRESSION.md"]
originalLine: "신규 후보; 기존 메인 참조 시 해당 원문 보존"
compactFallback: "아~ 오늘은 집에 가기 아깝다. 내일 또 놀자. 사람 많이 불러서."
```

## G. 메인 12페이즈 참여 / 정보 가드
| 페이즈 | 딸깍의 관여 |
|---|---|
| C1-P01 모래 고개 | 비등장, 이름/초상 없음. |
| C1-P02 눈보라 기지 | 비등장, 일반 밤 방송 단서만 정본대로. |
| C1-P03 무너진 도시 | 송신탑의 불은 밤 방송의 복선. 딸깍의 존재·음성 정체·생존을 암시하는 개인 복선 아님. |
| C1-P04 버섯 숲 | 비등장, 추모비의 정보 순서 유지. |
| C1-P05 용암 협곡 | 비등장, 사고 원인 선공개 금지. |
| C1-P06 한밤 놀이공원 | 승리 파티로 완결. 딸깍 없음, 미러/새 무전 선공개 금지. |
| C2-P01 미러 모래 고개 | 우락이 회복 뒤 현실 놀이공원에서 자기 목소리를 따라온 딸깍 발견. NPC 동행 시작; 사고 책임 단서 미공개. |
| C2-P02 미러 눈보라 기지 | 방울·나비와 마지막 교대가 중심. 딸깍은 NPC 동행·생활 가능, 교대의 의미를 가로채지 않는다. |
| C2-P03 미러 버섯 숲 | 41명과 실종 단서만. 지휘관 정체 총괄 전담. |
| C2-P04 미러 용암 협곡 | 20:41·점검 연기 단초. 방송 증언이나 사고 전말은 아직 공개하지 않는다. |
| C2-P05 미러 무너진 도시 | deulkkak 운영 책임 자료와 안내 증언. 이미 만난 딸깍과 함께 진실을 확인. 전투 소유 아님. 사고 공개 후 선택 휴식, lastline 뒤 선택 추모. |
| C2-P06 미러 한밤 놀이공원 | chief56 책임 인정, tape6/ending2 귀가 방송. NPC/전투 소유 독립. 엔딩 후 방송은 살아 있는 사람들의 생활로 돌아온다. |

## H. 아트 전담 인계 (승인 후 실제 제작)
A1 소유 후보 `squad/art-concepts/br-character/click/`; 공용 manifest는 총괄. main에서 click 이름의 독립 이미지 경로 없음 확인; 기존 `squad/assets/town/portraits.webp`, `town-cast.webp`, `squad/art-src/town/cast.webp` 실제 이미지 열람(기존 9인 공용 시트). 독립 딸깍 원화가 별도로 발견되면 기존 파일을 직접 대조하여 보존 우선. 색/의상은 후보. 기본 단독 원화 먼저 사용자 검토, 같은 얼굴·헤드폰으로 파생. 아트 실제 생성/파일 납품은 별도.
| 우선 | 대상 | 내용/공개 |
|---|---|---|
| P0 | 대표 상반신·전신·초상·SD | 24세 성인, 은회색 단발, 대형 헤드폰, 스위치 작업 조끼, 당당한 미소. 건강한 여성 실루엣. 발견 전 미노출. |
| P0 | 개인 인연 CG 01~05 | 갸루피스 사진/패션 잡지와 추구미/비 오는 소풍의 럭키 마인드/생얼과 생활복/둘만의 데이트·사진 직전 설렘. 인연04·05 핵심 CG 우선. 장면별 기존 배경 재사용, 지휘관 비식별 POV, 실제 핵심 소품. 인연05는 대사보다 눈빛·홍조·거리·노을·미소 중심; 별도 셔터 전후 표정 파생 후보. |
| P0 | 히든 전투 원화 및 대장·지원 초상/스킬 컷인 | 휴대 마이크 또는 소형 확성기, 스위치 켜며 손 흔듦; 의용군이 모이는 기존 병력 표현. 가수/음파/비트 드롭 이펙트 금지. 획득 전 전투 원화 미노출. |
| P1 | 표정 | 기본 웃음, 과장 놀람, 자기애 미소, 엉뚱한 의문, 웃음 터짐, 남의 사연에 울먹임, 생얼을 가린 당황/편안한 웃음, 가까운 순간의 가벼운 홍조와 자연스러운 미소, 뜻밖의 만남과 호기심, 조용한 배웅. '유능한 프로' 한 표정에 몰지 않음. |
| P1 | 직업·생활 행동 | 음반 고르기/믹싱, 마이크/종이 신청곡, 광장 손 흔듦·갸루피스·간식·장신구, 무전탑 헤드폰/녹음. 별도 방송국 건물 불필요. |
| P1 | 스프라이트·FX | 이동/대기/기본 사격/소집 컷인, 지원 정비 작은 표정. 195×422 전투·390×844 마을 가독성/앵커/동료별 팔레트. |
| P0 | 인연04 생활복·생얼, 인연05 데이트복 | 동일 얼굴·성인 나이 보존, 04 화장/장신구를 덜어 낸 편한 복장, 05 데이트에 신경 쓴 별도 복장. 인연04 실제 열람 후에만 생활복 일상 노출 후보. |
| P1 | 브런치/신청곡 생활 컷 | 종전 인연2·4 소재는 선택 일상으로 이관. 인연 보상과 독립. |
A2 총괄: 놀이공원 발견/별도 P03 운영 책임의 단서, 촌장·뭉치 책임 인정, 엔딩 귀가 방송, 군중 공동 CG. A1은 개인 인연/히든 합류 중심. 한 sceneID 한 owner. 원본 Drive/GitHub 실제 파일·SHA·manifest·시각 검수 증거 별도 PR. 실제 없는 에셋을 완료로 기록하지 않음.

## I. 음악형 전투 백업 — 미채택, 미래 독립 캐릭터용
이전 딸깍 후보였던 BPM UP(연사력), BEAT DROP(광역 음파), ENCORE(일제 사격의 추가 타격), 리듬 주기마다 발생하는 음파와 액티브 주기 단축, 속사/카드 시너지는 가수·아이돌 등 향후 음악/무대 중심 신규 캐릭터 연구의 비채택 소재로만 보존. 딸깍 능력/원화/노래 실력에 적용 금지. 향후 캐릭터 추가/세계관·기능·밸런스 승인 없음. 동일 효과 재귀 발동/게이트·확률 탄종·성능 위험은 미래 검증 항목. #183 DLC와 자동 연결하지 않음.

## J. 총괄 인계 및 자체 검수
- 최종 인연1~5 재집필: 갸루피스→추구미 공유→비 오는 소풍에서 원영적 긍정→생얼을 보여주는 편안함→둘만의 데이트와 가까운 순간의 설렘. 파라파라 중심안 및 억지 관계 진전 폐기. 사진 축적은 일상 소품 후보일 뿐 최종 인연 결말은 아님. 종전 브런치/신청곡 사연은 선택 생활로 이관. 기존 5개 인연 ID 보존. 
- 원고 분량: 신규 문서 블록 64개(발견/정착/전투 합류 3, 인연 5, 모닥불 3, 생활 18, 공동 11, 진행 6, 전투/성장 17, 불꽃 1). 기존 메인 원문 참조도 포함하며 모두 구현된 이벤트라는 뜻이 아니다. 문서용 화자·지문 225줄. ID 및 필수 필드, 화자 배열 정적 검증.
- N3 정합 필요: CANON/CHARACTERS 기존 36세·내향적 기계 연구자 → 갸루, 정확 연령 28세 후보 검토; 연구소 담당 으뜸·무전탑 공동, 외부 통신 방울/주민 방송 딸깍, 광장 공지 쪽지, 기존 시설/해금/재화 보존. C2-P01 종료 뒤 NPC/전투 권리 분리 및 C1+C2 올3성 조건, 기존 allStars/강화 상한과 신규 판정 분리. 2회차 레벨 수 확정 후 데이터 매핑. 기존 eutteum.md 및 다른 cast의 딸깍 역할 교차 정합은 총괄 소유, 본 PR은 손대지 않음.
- NPC 인연 자격은 미승인 세부 구현 후보. 숨은 전투 보상 미노출과 미소유 인연 접근 둘 다 만족하도록 기존 관계 저장/보상/UI를 검토. 지원의 일반/방어전 효과는 미정(기본 없음), 엔진 제안 전 별도 보너스 추가 금지. 3~5%/10→15%는 예시이며 사용자가 최종 배율 승인한 바 없음. 소집량 UI +N은 실제 계산과 일치해야 한다.
- 메인 deulkkak/tape2~6/lastline/chief56/ending2 원문·41명+하루/지휘관/두 엔딩 보존. '다들, 잘 가요'는 총괄 검토 후보이며 기존 엔딩을 대체하지 않음. C1 딸깍 신원·음성·전투/미러 확증 금지. 지휘관 새 발화/외형, 하루 새 대사·얼굴 없음. 사용자 승인 범위의 인연5 데이트·설렘은 허용, 직접 고백·공식 연인 관계·노골적인 성적 표현/실존 가사·밈 복제 없음. CANON/WRITING-GUIDE의 우정·신뢰 제한과 해당 국소 예외를 N3 총괄이 정합하고 다른 캐릭터의 기존 승인 관계는 변경하지 않음.
- 실제 정적 근거: AGENTS.md, PLAN.md, WRITING-GUIDE, CANON, BR4-CONTENT-DIRECTORS, BR4-SCENARIO-PLAN, BR4-CONTENT-PROGRESSION (당시 작업 지시·계획은 archive 이력), ART-PIPELINE, STORY, CHARACTERS, SCENARIO, cast 9인 및 eutteum; story.js/roster.js/mates.js/lab.js/town.js/store.js/core.js/bond.js/ENDGAME.md와 위 이미지 조회. 승인 cast 10인 관계·역할 중심 확인이지 전체 485+ 블록 문장 재감사 아님. 새 원고의 상대 대사는 교차 검수 요청.
- 문서 스키마/ID/발화/공개·조건 검토만. 실제 전투/모바일/CI 실행 미수행; 제품 PASS 아님. 사용자 최종 인연 방향 및 집필 종결 승인(2026-12-10)에 따라 N3 총괄 정합으로 인계. 이후 아트/BR4 및 엔진 구현. 공통 정본 예외·NPC 인연 자격·카메라/생얼 공개 조건·세부 수치와 모드별 지원은 총괄 검토 대상이며 이 PR 범위에서 확정하지 않음. 직접 머지 금지.

## BG3 도트 제작용 캐릭터 SD 원화

[딸깍 SD 제작 입력·승인 범위](../../../art-concepts/bg3-sd-roster-v2/revision-v5/README.md#click) · [승인 투명 원화](../../../art-concepts/br-character/click/click-fullbody-v15-transparent.png) · [기본형](../../../art-concepts/bg3-sd-roster-v2/heroes/click/basic-v05.png). SD 원화 참조이며 설정·제품 연결은 그대로 유지한다.

## BG3 전투 도트 제작 참조

[딸깍의 기본 정면·공격 정면·후면 8프레임](../../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md#영웅-click). **이 세트가 최신 SD 정본이자 도트화 단일 입력**이다. 기존 SD 항목은 과거 이력 또는 다른 용도 참고이며 이 도트화에 대입하지 않는다. 한 손은 헤드폰, 다른 손은 화면 전방으로 음공 동작. 공용 무기 없음. 전투 판정·서사·해금·제품 적용 상태는 변경하지 않는다.

## 본편 캐릭터성·코미디 운용 (2026-12-20 사용자 방향)

공통 규칙은 [WRITING-GUIDE](../WRITING-GUIDE.md#본편-캐릭터성코미디-운용-2026-12-20-사용자-방향). 핵심 한두 가지만 남기고, 나머지 아이디어·장면 후보는 [보관 플롯](../COMEDY-PLOT-BACKLOG.md)에 둔다. 아래 대사는 방향 예시이며 확정 원고가 아니다. 기존 승인 대사·인연·해금·공개 가드는 바꾸지 않는다.

**핵심:** 정 많은 극외향 갸루. 남의 고생을 “힘들었어? 그건 오늘치 서사 적립한 거야.”로 바꿔 준다. C02에서 처음 만나므로 C01에 소급하지 않는다.

- 횟수가 아니라 크기를 키운다. 큰 고비를 넘기고 인원을 확인한 뒤 “와, 오늘은 진짜 한 달 치다.” … “…아니, 일 년 치.”
- 상대가 막 고통을 털어놓는 순간, 우락이 회복·추모·작별, C2-P05에서 자기 대기 방송을 확인하는 장면의 여운에는 쓰지 않는다.
- **보조 버릇:** 남들이 놓친 디테일을 콕 집어 “아, 여기 진짜 감동인데?”(2026년 국내 밈 ‘← 이 부분 진짜 감동’의 말투화). 막내 이슬이 “기억할 것입니다” 하면 “그것도 적립~.” 방울과의 방송 짝. ‘한 달 치 → 일 년 치’는 C2-P02 귀환에 반영했다.
