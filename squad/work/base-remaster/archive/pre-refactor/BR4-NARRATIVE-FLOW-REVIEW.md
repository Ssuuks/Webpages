# BR4 메인 시나리오 흐름 검수 — NF

**SSOT 이전 후:** 본 검수의 133 분류는 cast의 placement.flowCandidate에 귀속되었다. 본문은 검수 이력. 이후 월드별 확정은 SCENARIO 및 cast 원본에서 관리한다. 기존 원본 수정 금지는 NF 검수 단계의 범위 제한이며 이후 승인 수정에 적용되지 않는다. [관리 계약](BR4-CONTENT-SOURCE-OF-TRUTH.md).

2026-12-10 사용자 방향: #204에 통합하여 머지하고, 월드별 상세 진행 중 구체화한다.
**본 문서는 서사 흐름/편집 방향 및 집필 인계이며, 개별 사건·대사·CG·해금 확정이 아니다.** 독립 PR 대신 #204 통합. 사용자만 머지. 최신 승인 WORLD-PLAN/CONTENT-PROGRESSION 및 #204 정본 우선. #208 배치 초안의 원본은 변경하지 않는다.

## 1. 검수 범위와 증거

- #204 검수 기준 head a84e0ec5f31d5adb484272b2ee3f1aefc1b3a17c (작성 시 미머지), #208 merge 734902f37f071a76705bcb6c5f15a3f8fecf7f93.
- main의 BR4-EVENT-PLACEMENT.md (blob 1906af3ca231fd4e55c677dcba22344ee395ba39), BR4-EVENT-UNLOCK-DRAFT.json (e4472d6752a92ed06c345c514a672f4d72770d5a), BR4-WORLD-PLAN.md (6f998b357dd53104053710c34df62552acd5bed2), CONTENT-PROGRESSION, #204 INTEGRATION/CROSS-REVIEW 및 CANON/TIMELINE/RELATIONSHIPS/WRITING-GUIDE 주요 계약, 기존 squad/lore/SCENARIO.md, squad/assets/story.js (9ec0dfdc5d9d1b22eac6cea176a20b881120b97a: SCENES/TAPES/GRAVES/ROLL) 대조.
- #208 sourceBlobs 대비 cast 11/11 일치. JSON rows의 source.line/end로 lifecycle 32 및 progress 101 (합계 133)의 lines 실제 본문과 condition 확인. 공동 이벤트는 필요한 일부 실제 본문 및 #204 교차 검수 참조. 606 전체 본문/variants/모닥불 분기 전수 검수나 보조 지침 모든 항목 완독으로 확대 해석하지 않음.
- NF1 기준 1차 확인, NF2 지정 133 본문 확인, NF3~6 월드/캐릭터/분류/개선 방향 작성, NF7 사용자 #204 통합 및 월드별 상세화 방향 인수, NF8 본 문서 통합. 12/12 실제 월드 원고 승인·최종 가드 검증은 아직 HOLD. 문서 전용; 제품/시험/인연/원고/해금 수치 불변.

## 2. 총평과 편집 원칙

세계관 및 마지막 퍼레이드 결말은 강하다. 다만 현재 확보한 원고는 주로 등장·생활·사건 이후 반응이며, 모험의 인과·캐릭터의 실제 활약·월드 간 출격 동기가 상대적으로 약하다. 캐릭터가 사건을 경험하는 것과 사건을 해결하는 것을 구별한다.

- 1회차: **돌아올 곳을 만드는 모험.** 구조→연결→건설→정착→재건→해방 및 축하. 60레벨 유지. 2회차 프롤로그가 아니라 독립 성취. 공원 격파/빈 탈/귀환/승리 파티에서 닫는다. 신규 무전·미러·인간 변이 확증은 C2-P01 이전 금지.
- 2회차: **돌아오지 못한 사람들을 위한 모험.** 평온한 마을의 별도 구조 무전, 실제 진입, 구원 가능성, 선택, 증거, 기억, 책임, 마지막 배웅. 과거 조사만이 아니라 실제 구조와 침식 근원 차단이 목적. 1회차 성과를 취소하지 않음. 회차 분량 HOLD.
- 기다림과 귀환을 편집 축으로 삼는다. 초반은 재미·전투·캐릭터 행동 중심, 애착 형성 후 무거운 감정. 슬픔 자체를 죄로 취급하거나 의지로 회복 여부를 판정하지 않는다.
- 캐릭터별 동일 분량/고백 강제 금지. 전문성은 행동과 결과로 표현한다. 기존 인연 55 및 모닥불 계약 불변. 메인 필수 장면은 실제 소유/편성/별/선택 열람과 독립; 선택 원고의 조건을 무단 변경하지 않는다.
- 기존 좋은 대사/행동 우선 활용. M/I 분류도 원고 전체 강제 재생 또는 선택 원고 개작 승인이 아님. 정확한 장면 채택·이동/대체·공개 순서·가드·대사·CG는 해당 월드 방향 승인 및 집필 단계에서 구체화.

## 3. 12월드 흐름 초안 (사건 연결 제안, 확정 설정 아님)

| 월드 | 사건/목적 | 주요 인물과 선택·활약 | 감정 흐름 | 공개/복선 | 기존 활용 ID 예시 | 다음 동기 및 문제/개선 |
|---|---|---|---|---|---|---|
| C1-P01 모래 고개 L1~10 | 피난민 구조, 휴게소·보건소·우물·수비대, 우락이 금관, 본격 마을 | 뭉치가 부르고 지휘관이 셈, 모루 식사, 보리 환자 우선 및 관찰 | 혼란→유머→위기→첫 성취 | 셔틀 표지, 첫 환자 경험, 금관 현상만 | prologue, join_mungchi, raid_form, br_fox_discover, join_fox, br_bori_discover, br_bori_settle, br_bori_progress_01, dawn1_1 | 마을의 외부 연락 필요→기지. 첫 월드 비극 설명 과다 금지; 우락이/환자 인간 정체 확증 금지. |
| C1-P02 눈보라 기지 L11~20 | 통신 확보·생존 지역 연결·빙수 격파 | 방울 통신, 나비 스스로 합류/저격, 두 사람의 대비 | 호기심→코미디→긴장→연결 | 지워진 무전·교대 단서 | br_penguin_discover, br_penguin_join, join_nabi, dawn1_2, br_penguin_pair_nabi_01/02 | 도시 물자 확보로 이어지는 구체 동기 후보. 빙수 사망 확증 및 나비 대기 명령 상세 금지. |
| C1-P03 무너진 도시 L21~30 | 물자·건설 자재 확보, 와장창 격파, 마을 조직화 | 쪽지의 업무 전문성/회의 코미디, 방울 공지 전달 | 탐험→업무 코미디→위기→성장 | 사상자 없음 허위 경위서, 송신탑 불 | br_cat_discover, join_cat, br_cat_settle, dawn1_3, br_penguin_pair_cat_02 | 식량·약초 공급 필요→숲 후보. 동일 사무실 농담 반복 금지. 사고 인과/딸깍 정체 잠금. |
| C1-P04 버섯 숲 L31~40 | 식량·약초 탐험, 이슬 안내, 뽀글이 실제 사망, 추모비 | 이슬의 탐험·채집, 보리의 생물 관찰 | 즐거움→발견→위기→여운 | 추모비/가려진 마지막 줄, 가족 공개 가드 | br_sprite_discover, join_sprite, br_sprite_progress_first_forest, dawn1_4, br_sprite_pair_bori_02 | 설비·전력 필요→협곡 후보. 밝은 탐험 뒤 추모비; 첫 회차 인간 정체 미확증. 추모비 줄 수 별도 HOLD. |
| C1-P05 용암 협곡 L41~50 | 발전소 탈환·안전 정지·부품 확보 | 영차 현장 경험·귀환 경로 확보, 주민 작업 | 활력→위기→협력→안도 | 일지 20:41, 도장/비번은 기존 공개 가드 | br_newt_discover, join_newt, br_newt_progress_lava_43, dawn1_5, br_newt_progress_lava_50 | 마지막 지역 해방 및 안전한 길 완성. C1 위험 설비 정지와 C2 책임/대피 선택을 차별화. |
| C1-P06 한밤 놀이공원 L51~60 | 짤랑 NPC·옛 동료, confession, 곰곰이 격파, 빈 탈, 귀환·축하, 으뜸 NPC | 뭉치와 짤랑의 재회/코미디, 이후 뭉치의 각오 | 즐거움→비장함→승리→축제 | 하루 약속(confession), 빈 탈. 새 신호 금지 | br_puppy_discover, join_puppy 재회 소재, confession, br_mungchi_progress_07, ending1, br_eutteum_discover | 여기서 닫는다. C2 신호는 독립 프롤로그. 짤랑 실제 전투 지급과 정착 분리. |
| C2-P01 미러 모래 고개 | 별도 구조 무전, 재방문/미러 진입, 우락이 완전 회복 | 방울 신호 추적, 모루 단골 알아봄, 보리 처치, 으뜸 연구 목표 수정 | 신기함→충격→희망 | 최초 인간 정체 확증, 녹음1 잡음 | prologue2, dawn2_1, tape1, br_bori_progress_06/07, br_fox_progress_07, br_eutteum_progress_c2_01 | 다른 생존자 구조→기지. 구조 성공을 체감; 관통 선행/작렬 후속 및 회복 장면 분리. |
| C2-P02 미러 눈보라 기지 | 생존자 구조, 빙수 교대·사망 | 나비의 자발적 구조 판단, 방울 실제 연락 | 긴장→비장함→상실 | 녹음2 잡음; 대기 명령 자기 응답은 해독 이후 | dawn2_2, tape2, br_nabi_progress_c2_20, br_penguin_progress_07, br_eutteum_progress_c2_02 | 기록을 확인할 도시. 나비가 결말 전에 선택·행동해야 함. |
| C2-P03 미러 무너진 도시 | 와장창 은폐 저지, 증거 확보, 딸깍 발견·해독 | 쪽지 기록 확보, 딸깍 자기 목소리 대면 | 통쾌함→충격→긴장 | deulkkak 녹음1~3, 촌장 등불; 자인 아직 금지 | br_click_discover, deulkkak, br_cat_progress_06, br_nabi_progress_c2_30/choice, br_click_progress_tapes, br_eutteum_progress_c2_03 | 지휘관 목소리 단서/숲의 기록으로. 딸깍 사교성과 두려움 대비. |
| C2-P04 미러 버섯 숲 | 뽀글이 잔재 확인, 추모비·지휘관 정체 | 이슬 숲 지식/기록, 보리 확인, 뭉치 공통 경험 | 발견→상실→정체 충격→소속감 | tape4/lastline, 뽀글이 실제 사망 유지 | br_sprite_progress_second_forest, lastline, br_sprite_progress_lastline, br_mungchi_progress_09, br_click_progress_memorial, br_eutteum_progress_c2_04 | 사고 원인 확인→협곡. 잔재→기록→정체 순서 후보; 이슬 가족 고백·인연5 강제 금지. |
| C2-P05 미러 용암 협곡 | 화르륵 대립·대피·설비 정지·사고 인과 규명 | 영차 사람 우선 판단, 쪽지 대피 조율, 으뜸 안전 검토 | 긴장→행동·응징→결의 | tape5 전체 인과, 영차 책임 구분 | tape5, dawn2_5, br_newt_progress_cycle2/tape5, br_cat_progress_08, br_eutteum_progress_c2_05 | 최종 반격. 책임 선언/감상 반복보다 대피 행동. |
| C2-P06 미러 한밤 놀이공원 | 치료탄 선행 검토, 촌장 자인, 최종 전투·출구·41명+하루 배웅·귀환 | 전체 동료가 작전을 성립시키고 딸깍 방송·촌장 명부·지휘관 셈·뭉치 약속에 집중 | 결의→전투→배웅→해방→일상 | chief56/parade/tape6/ending2, 최초 핵 종료, 부활 금지 | br_eutteum_progress_c2_06, chief56, parade, tape6, ending2, br_click_progress_chief56/ending, br_puppy_progress_09, br_newt_progress_ending2 | 최종 엔딩 후 무한모드. 엔딩 전원 한 줄씩 강제 금지; 으뜸 전투 지급과 딸깍 올3성 별도. |

월드 간 물자/식량/설비 등의 출격 동기는 기존 승인 목표를 인과적으로 연결하기 위한 제안이다. 실제 물자 부족 수치·새 자원·새 맵·위기/거래/분기 시스템을 확정하지 않는다.

## 4. 캐릭터별 메인 서사 흐름 (11인)

| 인물 | 등장/정착 | 후속 활약·관계 | 결실 |
|---|---|---|---|
| 뭉치 | C1-P01 유쾌한 대장, 사람을 부름 | 위기에서 앞장섬, C1-P06 confession, C2-P04 지휘관의 과거 이해, 최종 안내 | 하루와 약속 완수, 자신도 돌아와 쉴 수 있는 동료 |
| 모루 | C1-P01 휴게소·국밥 | 식사/귀환을 챙김, C2-P01 우락이 확인·보리와 협력 | 기다리는 사람을 먹이던 식당에서 함께 살아가는 식당으로 |
| 보리 | C1-P01 의료·생물 관찰 | C2-P01 회복, C2-P04 잔재/사람 구분, 으뜸과 치료탄 검토 | 환자 우선·검증·구원 가능성 |
| 방울 | C1-P02 통신·소식통 | 나비와 관계, C2 신호/연락·구조, 딸깍과 외부 통신/방송 분업 | 공동체 연결 |
| 나비 | C1-P02 스스로 합류 | C2-P02 자발적 구조 선택, P03 자기 응답 해독 후, 최종 경계 | 명령 대신 지킬 것을 스스로 선택 |
| 쪽지 | C1-P03 행정·코미디 | 기록 은폐 저지·증거 확보, 대피 조직 | 사람을 위한 조직 |
| 이슬 | C1-P04 탐험·추모비 | 뽀글이 잔재·기록, 지휘관 이름 확인, 귀환 | 과거를 잊지 않고 현재 공동체에 소속 |
| 영차 | C1-P05 현장 기술·휴식 | C2-P05 화르륵 대립·안전 정지·으뜸 협업 | 책임 실천, 내일 할 일을 내일로 남김 |
| 짤랑 | C1-P06 매표소·뭉치 재회·NPC 상점 | C2 보급·귀환에 기여할 구체 사건 보강 | 손님을 맞이하고 배웅하는 상인 |
| 으뜸 | C1 파티 후 NPC, 오만/기행 | 지역별 개발 및 보리·영차·나비·딸깍과 분업 | 기술의 목적과 현장 검증, 엔딩 전투 합류 |
| 딸깍 | C1 송신탑 불만, C2-P03 NPC | 녹음 복원·마을 사교·방송, 마지막 귀가 안내 | 기다리게 한 목소리가 보내 주는 목소리로 |

특히 짤랑·모루·방울의 실제 문제 해결을 보강한다. 쪽지는 기록과 대피, 으뜸은 각 탄종 설명의 반복 대신 사건과 연결. 새 트라우마·고백·인연5 강제 사용 금지. 으뜸의 친구 관련 생사/정체/재회 및 SALUS 개인 인연 내용의 선공개 금지.

## 5. 133개 활용 분류 초안

M 메인 핵심/기존 메인 참조, I 메인 삽입 소재, R 사건 직후 선택 반응, T 생활/후일담/기존 기능, H 중복/맥락 충돌 보류·재배치 검토. 분류는 **월드 집필의 참조 우선순위**이며 확정 채택·큐·해금 아님. 기존 소유/현장/공개 가드를 무단 완화하지 않는다. M/I에 필요한 NPC 필수 정보는 기존 메인 사건 내 독립 구성. 기존 선택 장면을 복제 재생하지 않는다.

### 생애주기 32개 (실제 ID)

| owner | 발견 | 합류 | 정착 |
|---|---|---|---|
| mungchi | br_mungchi_discover I | join_mungchi M | br_mungchi_settle T |
| fox | br_fox_discover M | join_fox I | br_fox_settle T |
| bori | br_bori_discover M | join_bori T | br_bori_settle I |
| penguin | br_penguin_discover M | br_penguin_join I | br_penguin_settle T |
| nabi | 없음 | join_nabi I | br_nabi_settle T |
| cat | br_cat_discover I | join_cat M | br_cat_settle T |
| sprite | br_sprite_discover M | join_sprite I | br_sprite_settle T |
| newt | br_newt_discover I | join_newt M | br_newt_settle T |
| puppy | br_puppy_discover M | join_puppy H | br_puppy_settle H |
| eutteum | br_eutteum_discover I | br_eutteum_join T | br_eutteum_settle T |
| click | br_click_discover M | br_click_join T | br_click_settle T |

뭉치의 발견·합류는 부르고 세는 장면 중복, 쪽지는 사무실/회사 농담 중복. 모루 구조와 전투 합류, 보리 발견/정착/별 합류 분리. 짤랑 join의 재회 및 상점 정착 소재는 C1에 적합하나 원본 join/settle이 실제 전투 소유를 전제로 하고 새 C2 합류와 충돌; 원문 폐기 아닌 NPC 사건/전투 합류 분리 검토. 으뜸·딸깍 전투 합류는 메인 필수가 아님.

### 진행 101개 (owner별 실제 ID 접두사 br_<owner>_progress_ 생략, 숫자 01 등 그대로)

| owner (수) | M | I | R | T | H |
|---|---|---|---|---|---|
| mungchi (10) | — | 07 | 01~06,08,09 | 10 | — |
| fox (8) | — | — | 02,05,07 | 01,08 | 03,04,06 |
| bori (12) | — | 01,06,07 | 02~05,08~11 | 12 | — |
| penguin (10) | — | — | 02~04,07 | 09,10 | 01,05,06,08 |
| nabi (10) | c2_20 | c2_30,c2_30_choice,c2_50,c2_end | c1_snow,c2_40 | patrol | first_residual,c1_end |
| cat (10) | — | 02,06 | 01,03,05,07~09 | 10 | 04 |
| sprite (9) | — | first_forest,second_forest,lastline | first_residual,first_return,chief | ending_two,patrol | ending_one |
| newt (10) | — | lava_43,cycle2 | lava_50,tape5,ending1 | first_raid,forge,park,ending2,patrol | — |
| puppy (10) | — | — | 07 | 01,03~05,08~10 | 02,06 |
| eutteum (6) | c2_06 | c2_01~05 | — | — | — |
| click (6) | chief56,ending | — | tapes,memorial,tape5 | after | — |
| 합계 101 | 4 | 20 | 41 | 23 | 13 |

집계는 위 행 기준 (직전 대화 요약의 I19/R42를 I20/R41로 정정). M4 중 나비 c2_20, 딸깍 chief56/ending은 기존 메인 대사 참조, 별도 재생 금지. 으뜸 6 연구 장면은 서비스 제공 보장과 선택 연출 분리. #208의 7편입/6서비스/2중복/86반응을 대체 확정하는 것이 아님.

### 중요 개별 판단 및 원고 활용

| ID 또는 묶음 | 근거/판단 |
|---|---|
| join_mungchi | “너는 숫자를 세고, 내가 사람들을 부를게.” 프롤로그부터 마지막 배웅까지 회수. |
| br_mungchi_progress_07 | 두려워도 같이 가 달라는 결정, confession 뒤 ending1 전. 기존 고백의 중복 지양. |
| br_mungchi_progress_08/09/10 | 빈 탈의 여운은 승리 축하를 잠식하지 않게; 지휘관과 무사 귀환 및 엔딩 휴식. |
| br_bori_discover / br_bori_progress_01 | 치료 우선+몬스터 호기심, 금관 변화 기록. 인간 정체 확증 없이. |
| br_bori_progress_06/07 | 구급 가방/회복 후 관찰. NPC 의료 역할로 필수 사건 성립, 소유 의존 금지. |
| br_fox_progress_07 | 기다리는 가족 심정은 선택 반응. 우락이 알아보는 행동은 기존 승인 메인 사건의 중심. |
| join_nabi / br_nabi_progress_c2_20 | 스스로 합류; “나도 거기 있었어”는 dawn2_2 기존 참조. 자기 응답 구체 내용은 deulkkak 이후. |
| br_nabi_progress_c2_30/choice | 대기했던 자기 응답과 후회; 실제 C2-P02 선택을 행동으로 먼저 표현하고 P03에서 해독 회수. |
| br_nabi_progress_first_residual | 잔재 확인 전에 “기억이야” 단정 금지. 실제 최초 잔재 확인 시점 검토. |
| br_nabi_progress_c2_end | “마지막 사람 나갈 때까지”는 실제 배웅 이전에 적합; 엔딩 완료 뒤 현재형 금지. |
| br_cat_settle / br_cat_progress_02/06 | 식사 공지의 유능함과 허당미, 빈칸을 함부로 채우지 않는 기록 윤리, 기다림 해석. |
| br_sprite_progress_first_forest / second_forest / lastline | 길 안내, 달라진 숲, “우리 마을에 같이 돌아가자”로 현재 소속감. |
| br_newt_progress_lava_43 / cycle2 / tape5 | 귀환 경로와 안전. tape5와 dawn2_5 이후 선택 반응, 책임 선언 원문과 중복 금지. |
| br_newt_progress_ending2 | “내일 할 일을 내일로 남겨 둬도 되는 날”로 책임/휴식 회수. |
| br_eutteum_progress_c2_01~06 | 연구 결과·서비스는 사건의 결과. C2-P01 관통 선행과 회복 후 수정 분리; C2-P06 보리 의료 판단과 으뜸 기술 검증. SALUS 인연 불필요. |
| br_eutteum_progress_c2_05 | 사람을 구하기 위한 기술로 구할 사람을 잃는 모순. 영차 안전 선택과 결합. |
| br_click_discover | 밝은 사교성 뒤 “들을 준비 됐어요? 저는 안 됐어요.” 기존 deulkkak과 결합, 중복 재생 금지. |
| br_click_progress_chief56 / ending | 실제 story.js와 중복 참조, 별도 재생 금지. |
| br_puppy_progress_09 | 진짜 아침·새 손님·단골, 일상 귀환의 좋은 후일담. |

### 공동 이벤트의 선택 활용 (예시, 기존 조건 유지)

- br_fox_pair_bori_01 서로 식사 돌봄(결과형/생활형 택일); br_penguin_pair_nabi_01/02 조용한 자리와 먼저 묻는 나비; br_penguin_pair_cat_02 공지 전달 개선.
- br_sprite_pair_bori_02 관찰과 기록/미확인 표시. 실제 공동 조건 및 #208 후보 단계 존중.
- br_puppy_pair_mungchi_01/02 사진 굿즈/표 검사 코미디. C1 재회 연출에 모티브 적합하지만 실제 선택 원고는 기존 소유 조건으로 C2 이후; NPC 메인에 그대로 강제 이동 금지.
- br_eutteum_pair_newt_01 문에 걸리는 장치, br_eutteum_pair_nabi_01 실제 시험 기록, br_eutteum_pair_click_01 검증/관측 분업.
- br_click_pair_penguin_01 외부 통신과 주민 방송, br_click_pair_mungchi_01 행사/뒤풀이, br_click_pair_chief_01 음악/세대차 코미디. C2 발견/정착 이후 실제 조건.
- #204 교차 검수 7장면/12줄 오버레이는 사용자 머지 후 적용. 선택 생활을 메인 필수로 전환하지 않음.

## 6. 중요 충돌 및 월드 작가 인계 (P1)

| 항목 | 기존 근거 | 처리 방향 |
|---|---|---|
| C1 승리 부정/후속 위협 | br_fox_progress_06, br_sprite_progress_ending_one, br_nabi_progress_c1_end, br_cat_progress_04; story.js ending1 | 기존 밤/다음 출격/구조 암시를 C2 별도 프롤로그 이후에만 검토. C1은 귀환과 승리 파티. |
| 방송 인지 시점 | br_puppy_progress_02, br_penguin_progress_06, 기존 prologue2 | 짤랑 방송 인지는 C2-P01; 마을 침식/파괴로 C1 성취 무효화 금지. |
| 보스 결말 및 명부 | dawn1_1/2/5, GRAVES 1회차, ROLL.state.high 및 기존 join_bori | 최신 우락이·빙수·화르륵 생사 및 C2 첫 인간 확증과 대조. C1 보리의 “이 사람들 아직 자는 거예요” 등 구 대사 자동 채택 금지. 일반 구조 결과와 확증 구분. |
| 경위서 | br_fox_progress_04의 귀가 미확인, 구 CANON/TIMELINE/SCENARIO/제품 | 승인된 사상자 없음 은폐 방향 우선. 정확 문구는 C1-P03 승인. |
| 빙수/방울 교대 | br_fox_progress_03, br_penguin_progress_01/08 | C1 구 결말·해독 전후 상황 대조, C2 실제 교대 및 녹음 확인 시점에 맞춰 보류/재배치. |
| 짤랑 NPC/전투 합류 | join_puppy, br_puppy_settle, br_puppy_progress_05/06 | C1 정착/재회와 C2 전투 지급 분리. 05는 실제 조건에 맞을 때만, 06 배웅 동기는 C2에 적합. #208 담당과 협의. |
| 무전탑 서비스 | br_penguin_progress_05 | 실제 시설과 최신 서비스 시점 확인 후. 기존 기능 권리 보존. |
| 으뜸 연구 | br_eutteum_progress_c2_01, c2_06 | 관통 선행/회복 후 작렬 연구, 치료탄 최종 전투 이전. 서비스와 선택 연출 분리. |
| 나비 엔딩 현재형 | br_nabi_progress_c2_end | 배웅 전 실제 행동으로 편입 후보. |
| 추모비·기록 숫자 | 기존 lastline/ending2/GRAVES; WORLD-PLAN §2 | 42줄 현행 유지, 43줄 제안은 별도 사용자 결정 HOLD. 손님41+하루 사망, 지휘관 생존/실종. 새 피해자 금지. |

H는 삭제 명령 아님. R/T도 최종 사건의 정확한 문맥·실제 공개/소유·현장 조건과 충돌하면 해당 월드 또는 이벤트 배치 담당이 수정 후보로 기록. 원본 cast/manifest/제품 수정 금지.

## 7. 리듬과 최소 신규 집필

C1 모래 고개 혼란/첫 성취 → 기지 호기심/통신 → 도시 업무 코미디/성장 → 숲 밝은 탐험/여운 → 협곡 협력/안도 → 공원 재회/비장/축제.
C2 회복 희망 → 교대 상실 → 은폐 응징과 해독 충격 → 기억/정체/소속 → 대피와 책임의 카타르시스 → 퍼레이드·배웅·새 일상.
첫 실행 전투 먼저, 발견은 짧은 행동, 합류에서 반복 금지, 정착은 선택, 월드 중반은 전문성과 개성, 보스 직후 결과에 집중. 중후반 감정 장면은 필요한 길이를 허용. C2-P04 잔재 확인/지휘관 정체 과밀과 C2-P06 전원 독백 과밀에 특히 주의.

최소 신규 집필 P1: 월드 간 출격 동기와 가시적 마을 성장, 개정된 C1 보스 결말, 우락이 회복, 빙수와 나비의 능동적 구조, 와장창 은폐 저지, 뽀글이 잔재 확인, 협곡 대피/정지, 최종 작전의 역할 분담. 이는 승인 골격의 사건화와 연결이며 새 세계관/새 캐릭터/새 과거/새 인연 추가가 아님. 짤랑의 보급·귀환 역할은 구체화 우선. P2의 추가 개인 서사·불필요한 설명·일률 분량은 보류.

## 8. 월드별 집필 및 후속 담당 인계

- 서사 총괄: #204 정본의 흐름 참조로 본 문서를 인수. 기존 사용자 승인 골격, 최신 WORLD-PLAN/CONTENT-PROGRESSION 우선. #208 머지 상태와 후속 정합 반영.
- 월드 담당: 본 문서 §3의 해당 월드 방향과 §5~6의 후보를 시작점으로 삼아 앞 월드의 승인 원고, 실제 사건, 해당 cast source와 본문/variants/condition을 다시 읽는다. 출격 동기→중반 사건→행동/선택→보스→귀환→다음 동기를 구체화하고, 사용자 방향 승인 후 상세 집필. 12월드 순차 진행하며 다음 월드와 연결점·복선·가드 기록. NF의 제안을 무조건 채택하거나 전체 133개를 강제 표시하지 않음.
- #208 담당: 개별 분류는 검토 후보로 인수. 13 H 및 관련 NPC 가드/기존 메인 중복을 후속 실제 원고와 대조. 기존 606 ID·55 인연·성급/시설 수치/기존 기능 권리 보존. 최종 마을 상세 배치와 밀도 검증은 별도.
- 아트 총괄: 실제 채택/승인된 사건의 CG만 요청. 기존 인연 CG 불변; 본 문서는 신규 이미지 제작 승인 아님.
- 개발 총괄: 엔진/UX/경제/저장/제품 변경 금지. 메인 12/12 상세 원고 및 이벤트/아트 등 별도 게이트를 완료한 것이 아님.
- 이 문서 머지는 12월드 상세화의 참조 방향 인수이며, 아직 미확정인 추모비 줄 수·2회차 분량·세부 장면/대사/가드를 확정하지 않는다. 30→80 원칙. 사용자만 머지.
