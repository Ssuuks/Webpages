// C02 VN preview only. Frame text is selected from SCENARIO.md or designated cast scenes.
// Each selection is [line prefix, quote index OR exact authored excerpt, speaker, background override?].
const f = (line, quote, who, background) => ({line, quote, who, ...(background ? {background} : {})});
const scene = (id,title,phase,after,background,frames) => ({id,title,phase,after,background,frames});
const authored = (row, who, background) => ({row, who, ...(background ? {background} : {})});
const castScene = (owner, ...args) => ({...scene(...args),cast:owner});
const afterStage = (stage, s) => ({...s,afterStage:stage});
// Small town talk or a first-use reaction: plays after that stage, and is dropped once the region is over.
// Later scenes never depend on it, so an older save is not flooded with missed talk.
const daily = (stage, s) => ({...afterStage(stage,s),optional:true});
// Opens an ammo type. Plays in the village once its stars are collected and that stage is behind; the scene itself is the unlock.
const starEvent = (stage, opens, s) => ({...afterStage(stage,s),opens});
const region = (title,mapId,count,rewardCandidates,scenes) => ({title,mapId,provisionalStageCount:count,rewardCandidates,scenes});
// Reward: [id, label, stage in region]. Without a stage it opens when the region is cleared.
export const C02_VN_PLAN = {
  'C02-P01': region('모래 고개','desert',15,[
    ['slot2','지원 2칸',10],['mg-tower','기관총탑 (실제 가용 시)'],
  ], [
    scene('prologue2','늦은 손님','entry',null,'town-plaza',[
      f('**출발.**',0,'mungchi'), f('**출발.**',1,'nabi'),
      f('**출발.**',5,'penguin'), f('**출발.**',6,'bcast'), f('**출발.**',7,'mungchi'),
    ]),
    scene('c02p01_crossing','공원의 틈','entry','prologue2','p06-plaza',[
      f('**현장.**','부대가 틈을 찾아낸다.','narr'),
      f('**현장.**',0,'mungchi'), f('**현장.**',1,'puppy'),
      f('**현장.**','짤랑은 현실 입구 쪽에 남는다.','narr'),
      f('**현장.**','부대가 통로를 건너자 침식이 훨씬 짙고, 공원 안에 있을 리 없는 모래 고개의 정류장이 보인다.','narr','p01-shuttle'),
      f('**현장.**',2,'mungchi','p01-shuttle'),
    ]),
    daily(5,castScene('eutteum','br_eutteum_pair_mungchi_01','으뜸어 사전','safeReturn','c02p01_crossing','town-plaza',[
      authored(0,'mungchi'), authored(1,'narr'), authored(2,'eutteum'), authored(3,'mungchi'), authored(4,'narr'),
    ])),
    daily(10,scene('c02p01_slot2','두 번째 명패','safeReturn','c02p01_crossing','town-hq',[
      f('- **지원 두 번째 자리.**','방울이 편성판에서 첫 명패를 빼려다 옆 칸에 새 명패를 꽂는다.','narr'),
      f('  - 방울: “앗, 속보입니다. 지원 한 자리',0,'penguin'), f('  - 쪽지: “명패한테 무전할',0,'cat'),
    ])),
    scene('c02p01_roadblock','정류장 앞','preBoss','c02p01_crossing','p01-shuttle',[
      f('**결전 직전.**','우락이가 길을 막는다.','narr'),
      f('**결전 직전.**','부대가 멈추면 방망이도 멈춘다.','narr'),
      f('**결전 직전.**','한 사람이 뒤처진 쪽으로 우락이가 자꾸 고개를 돌린다.','narr'),
      f('**결전 직전.**','뭉치는 그쪽으로 뛰어가 뒤처진 사람과 보폭을 맞춘다.','narr'),
    ]),
    scene('dawn2_1','기사님의 귀환','postClear','c02p01_crossing','p01-shuttle',[
      f('**승리 뒤.**','보리가 숨을 확인하고 처치한다.','narr'),
      f('**승리 뒤.**','사람의 모습이 돌아오자 모루가 얼굴을 알아본다.','narr'),
      f('**승리 뒤.**',0,'fox'), f('**승리 뒤.**',1,'urak'), f('**승리 뒤.**',2,'fox'),
    ]),
    castScene('puppy','br_puppy_settle','새로운 손님','safeReturn','dawn2_1','p06-entrance',[
      authored(0,'narr'), authored(1,'puppy'), authored(2,'narr','town-plaza'),
    ]),
    scene('c02p01_meal','빈 그릇','safeReturn','br_puppy_settle','town-plaza',[
      f('**현실 귀환.**',0,'urak'), f('**현실 귀환.**',1,'fox'),
    ]),
    castScene('click','br_click_discover','사람이다','safeReturn','c02p01_meal','p06-plaza',[
      authored(0,'narr'), authored(1,'click'), authored(2,'click'), authored(4,'click'),
      authored(5,'click'), authored(6,'click'),
    ]),
  ]),
  'C02-P02': region('눈보라 기지','snow',10,[['rapid','속사탄',5]],[
    scene('c02p02_relay','눈보라 속 응답','entry','br_click_discover','p02-watchtower',[
      f('**진입.**','방울이 무전으로 한 구역씩 부른다.','narr'),
      f('**진입.**','한 번 답이 온 구역에서 또 목소리가 들린다.','narr'),
      f('**진입.**','먼저 대답한 생존자가 옆 사람에게 무전기를 돌리고 있다.','narr'),
      f('**진입.**','방울은 간단히 인원수만 받으려던 손을 내리고 한 명씩 끝까지 듣는다.','narr'),
    ]),
    daily(3,castScene('click','br_click_settle','우리 동네 좋다','safeReturn','br_click_discover','town-plaza',[
      authored(0,'narr'), authored(1,'click'), authored(4,'narr'), authored(5,'click'),
    ])),
    starEvent(5,'rapid',castScene('eutteum','br_eutteum_progress_c2_01','으뜸의 속사탄','safeReturn','br_click_discover','town-hq',[
      authored(1,'eutteum'), authored(2,'mungchi'), authored(3,'eutteum'),
    ])),
    scene('dawn2_2','대답이 돌아오는 점호','postClear','br_click_discover','p02-watchtower',[
      f('나비가 먼저 총을 내리고',0,'nabi'),
      f('3. 대표 대사 후보:',0,'bingsu'), f('3. 대표 대사 후보:',1,'penguin'),
      f('3. 대표 대사 후보:',2,'nabi'),
      f('4. 보리가 생존을 확인하고','보리가 생존을 확인하고 부대가 마을로 이송한다.','narr'),
      f('4. 보리가 생존을 확인하고','기존 보건소에서 장기 요양.','narr','town-plaza'),
    ]),
  ]),
  'C02-P03': region('버섯 숲','forest',15,[
    ['dispatch','파견',3],['frost','빙결탄',5],['relics','원정 유물 소개',10],
  ],[
    scene('c02p03_approach','숲길 안내','entry','dawn2_2','p04-forest',[
      f('**숲길.**',0,'cat'), f('**숲길.**',1,'sprite'),
    ]),
    daily(3,scene('c02p03_dispatch','파견 첫 접수','safeReturn','dawn2_2','town-hq',[
      f('- **파견 첫 접수.**','쪽지가 출발표 옆에 복귀란을 긋는다.','narr'), f('- **파견 첫 접수.**',0,'cat'),
      f('- **파견 첫 접수.**',1,'mungchi'), f('- **파견 첫 접수.**',2,'sprite'),
      f('- **파견 첫 접수.**','이슬이 또박또박 ‘버섯볶음’이라고 적는다.','narr'),
      f('- **파견 첫 접수.**',3,'cat'), f('- **파견 첫 접수.**',4,'sprite'),
      f('- **파견 첫 접수.**',5,'mungchi'), f('- **파견 첫 접수.**',6,'cat'),
    ])),
    starEvent(5,'frost',castScene('eutteum','br_eutteum_progress_c2_02','으뜸의 빙결탄','safeReturn','dawn2_2','town-hq',[
      authored(0,'eutteum'), authored(2,'nabi'), authored(3,'eutteum'),
    ])),
    daily(10,scene('c02p03_relics','그건 돌이에요','safeReturn','dawn2_2','town-hq',[
      f('- **원정 유물 첫 확인.**','이건 원정에서 확인한 유물이에요.','cat'),
      f('- **원정 유물 첫 확인.**',1,'sprite'), f('- **원정 유물 첫 확인.**',2,'cat'), f('- **원정 유물 첫 확인.**',3,'sprite'),
    ])),
    scene('c02p03_trace','숲길 표식','preBoss','dawn2_2','p04-forest',[
      f('**전투 직전 · 산림 초소.**',0,'sprite'),
      f('**전투 직전 · 산림 초소.**',1,'sprite'),
    ]),
    scene('c02p03_memorial','이름을 닦는 순서','postClear','c02p03_trace','p04-memorial',[
      f('**승리 뒤 · 비석 앞.**',0,'bori'), f('**승리 뒤 · 비석 앞.**',1,'sprite'),
      f('**승리 뒤 · 비석 앞.**',2,'sprite'), f('**승리 뒤 · 비석 앞.**',3,'bori'),
      f('**승리 뒤 · 비석 앞.**',4,'sprite'), f('**승리 뒤 · 비석 앞.**',5,'bori'),
      f('**첫 번째 확인.**','쪽지가 손님 명단을 한 줄씩 짚고 지휘관이 센다. 마흔하나.','narr'),
      f('**별도 실종 단서.**','손님 명단과 별도로 그날 근무한 안전요원 한 사람의 이름은 이 숲 어디에도 없다.','narr'),
      f('**별도 실종 단서.**',0,'cat'), f('**별도 실종 단서.**',1,'mungchi'), f('**별도 실종 단서.**',2,'cat'),
      f('**귀환.** 지휘관이 늘 하던 대로',0,'cat'),
    ]),
  ]),
  'C02-P04': region('용암 협곡','lava',15,[
    ['acid','부식탄',5],['slot3','지원 3칸',10],['flame-trial','화염병 체험'],['upgrades','고급 정비'],
  ],[
    scene('c02p04_depart','협곡으로 출발','entry','c02p03_memorial','town-hq',[
      f('쪽지: “경위서엔',0,'cat','town-hq'), f('쪽지: “통로 건너',0,'cat','town-hq'),
      f('영차: “협곡 길이라면',0,'newt','town-hq'), f('뭉치: “건너편은',0,'mungchi','town-hq'),
      f('짤랑: “침식으로',0,'puppy','town-hq'), f('영차: “허허, 그래도',0,'newt','town-hq'),
      f('쪽지: “그날 흔적은',0,'cat','town-hq'), f('영차: “섞여 있을지도',0,'newt','town-hq'),
    ]),
    afterStage(5,castScene('eutteum','br_eutteum_progress_c2_04','으뜸의 부식탄','safeReturn','c02p03_memorial','town-hq',[
      authored(0,'narr'), authored(1,'eutteum'), authored(2,'narr'), authored(3,'eutteum'),
    ])),
    daily(8,castScene('click','br_click_pair_puppy_01','두 개 한정판','safeReturn','c02p03_memorial','town-plaza',[
      authored(0,'puppy'), authored(1,'click'), authored(2,'puppy'), authored(3,'click'), authored(4,'puppy'), authored(5,'click'),
    ])),
    daily(10,scene('c02p04_slot3','나까지 넷','safeReturn','c02p03_memorial','town-hq',[
      f('- **지원 세 번째 자리.**',0,'penguin'), f('- **지원 세 번째 자리.**',1,'mungchi'),
    ])),
    scene('c02p04_shutdown','멈춰도 되는 일','preBoss','c02p04_depart','p05-control',[
      f('화르륵: “새 인력이야?',0,'hareuruk'), f('영차: “그 말버릇',0,'newt'),
      f('영차: “저대로 더 넣으면',0,'newt'),
      f('쪽지: “발전소 점검을',0,'cat'), f('영차: “내 거야.',0,'newt'),
      f('쪽지: “왜 미루셨어요?',0,'cat'), f('영차: “본사에선',0,'newt'),
      f('쪽지: “사고가 난 날에도',0,'cat'), f('영차: “아니. 그날은',0,'newt'),
      f('화르륵: “점검 안 했어도',0,'hareuruk'), f('영차: “비번이었던 건',0,'newt'),
      f('화르륵: “누가 끄래?',0,'hareuruk'), f('영차: “내가. 이번엔',0,'newt'),
    ]),
    scene('c02p04_evidence','발전소에서 확인한 것','postClear','c02p04_shutdown','p05-control',[
      f('화르륵: “아직',0,'hareuruk'),
      f('(화르륵이 쓰러진다.','영차가 차단기를 끝까지 내린다.','narr'), f('영차: “됐어.',0,'newt'),
      f('쪽지: “여기도 20시 41분',0,'cat'), f('영차: “과부하가 걸렸다고',0,'newt'),
      f('쪽지: “경위서에 쓴',0,'cat'), f('모루: “근데 전기가',0,'fox'),
      f('영차: “그건 여기 기록으론',0,'newt'), f('쪽지: “손님들을 어떻게',0,'cat'),
      f('쪽지: “그 도장,',0,'cat','town-plaza'), f('영차: “숨기면',0,'newt','town-plaza'),
    ]),
  ]),
  'C02-P05': region('무너진 도시','city',15,[['burst','작렬탄',5],['mortar','박격포 (기존 방어시설 · 신규 해금 아님)']],[
    scene('c02p05_depart','그날의 안내 방송','entry','c02p04_evidence','town-hq',[
      f('**출격 전 · 마을.**',0,'cat'), f('**출격 전 · 마을.**',1,'click'), f('**출격 전 · 마을.**',2,'cat'),
      f('**출격 전 · 마을.**',3,'click'), f('**출격 전 · 마을.**',4,'cat'),
    ]),
    starEvent(5,'burst',castScene('eutteum','br_eutteum_progress_c2_05','으뜸의 작렬탄','safeReturn','c02p04_evidence','town-hq',[
      authored(0,'eutteum'), authored(1,'newt'), authored(2,'eutteum'),
    ])),
    daily(10,castScene('cat','br_cat_daily_19','회의를 만드는 회의','safeReturn','c02p04_evidence','town-hq',[
      authored(0,'narr'), authored(1,'cat'), authored(2,'narr'), authored(3,'cat'), authored(4,'cat'),
    ])),
    scene('c02p05_hq_approach','본사 문 앞','preBoss','c02p04_evidence','p03-office',[
      f('**결전 직전 · 회사 본사.**',0,'mungchi'), f('**결전 직전 · 회사 본사.**',1,'cat'),
      f('**결전 직전 · 회사 본사.**',2,'mungchi'), f('**결전 직전 · 회사 본사.**',3,'cat'),
      f('**결전 직전 · 회사 본사.**','문 앞을 와장창이 막아선다.','narr'), f('**결전 직전 · 회사 본사.**',4,'cat'),
    ]),
    scene('deulkkak','사상자 없음','postClear','c02p05_hq_approach','p03-office',[
      f('**승리 뒤 · 회사 본사.**',0,'cat'),
      f('**승리 뒤 · 회사 본사.**',1,'jangchang'),
      f('**승리 뒤 · 회사 본사.**',2,'cat'), f('**승리 뒤 · 회사 본사.**',3,'cat'),
      f('**귀환 · 마을.**',0,'chief','town-hq'), f('**귀환 · 마을.**',1,'cat','town-hq'),
    ]),
    scene('c02p05_records','20시 41분','safeReturn','deulkkak','town-hq',[
      f('쪽지: “20시 41분.',0,'cat'),
      f('영차: “그 전에 과부하가',0,'newt'),
      f('뭉치: “꽃수레가 먼저',0,'mungchi'), f('영차: “발사대가',0,'newt'),
      f('쪽지: “정전 때문에',0,'cat'),
      f('딸깍: “정문에 사람이',0,'click'),
      f('모루: “문을 닫으라고',0,'fox'), f('딸깍: “운영 쪽 무전이었어.',0,'click'),
      f('(촌장이 잠깐 고개를 든다.','촌장이 잠깐 고개를 든다.','narr'),
      f('뭉치: “난 하루 말대로',0,'mungchi'),
      f('딸깍: “난 그걸 몰랐어.',0,'click'),
      f('보리: “그럼 그 사람들은',0,'bori'),
      f('쪽지: “네. 그게 사고였어요.',0,'cat'),
      f('뭉치: “그래서 회사가',0,'mungchi'), f('쪽지: “증거가 사라진',0,'cat'),
    ]),
    scene('lastline','그날 거기 있었던 사람','safeReturn','c02p05_records','town-hq',[
      f('쪽지: “한 장 더 있어요.',0,'cat'),
      f('뭉치: “추모비에 없던',0,'mungchi'),
      f('쪽지: “네. 손님 마흔한 명',0,'cat'),
      f('뭉치: “누군지도',0,'mungchi'),
      f('쪽지: “……지휘관님이에요.',0,'cat'),
      f('(뭉치가 서류에서','뭉치가 서류에서 눈을 떼고 지휘관을 본다.','narr'),
      f('뭉치: “그런데 회사는 그때부터',0,'mungchi'),
      f('쪽지: “네. 실종된 것도',0,'cat'),
      f('딸깍: “그 방송, 지금도',0,'click'), f('뭉치: “그럼 이번엔',0,'mungchi'),
    ]),
  ]),
  'C02-P06': region('놀이공원','park',20,[
    ['shock','전격탄',5],['research','연구소',10],['execute','소멸탄 소개 후보 (지급 미정)'],['eutteum','으뜸 전투 합류'],['relic-all','유물 선택 폭'],['cap-final','최종 강화'],['click','딸깍 (전체 3성 별도)'],
  ],[
    afterStage(2,scene('chief56','출구를 닫으라 한 사람','safeReturn','lastline','town-night',[
      f('1. 밤. 촌장이',0,'chief'), f('2. 촌장 ',0,'chief'), f('3. 촌장 ',0,'chief'), f('5. 촌장 ',0,'chief'),
      f('6. 딸깍 ',0,'click'), f('6. 딸깍 ',1,'mungchi'),
    ])),
    // 촌장 고백과 마지막 퍼레이드 사이의 숨 고르기. 지역 n번째 판을 이긴 뒤 재생한다.
    starEvent(5,'shock',castScene('eutteum','br_eutteum_progress_c2_03','으뜸의 전격탄','safeReturn','chief56','town-hq',[
      authored(0,'eutteum'), authored(1,'mungchi'), authored(2,'fox'),
      authored(3,'narr','black'), authored(4,'eutteum'), authored(5,'mungchi'),
    ])),
    afterStage(10,scene('c02p05_research','으뜸의 연구소','safeReturn','chief56','town-hq',[
      f('- **연구소.** 으뜸: “연구소까지',0,'eutteum'),
      f('- **연구소.** 으뜸: “연구소까지',1,'eutteum'),
      f('- **연구소.** 으뜸: “연구소까지',2,'sprite'),
      f('- **연구소.** 으뜸: “연구소까지',3,'eutteum'),
      f('- **연구소.** 으뜸: “연구소까지',4,'sprite'),
    ])),
    daily(15,castScene('click','br_click_pair_penguin_01','방송과 무전','safeReturn','chief56','town-plaza',[
      authored(0,'penguin'), authored(1,'click'), authored(2,'narr'), authored(3,'click'), authored(4,'penguin'), authored(5,'click'),
    ])),
    scene('parade','이번에는 맨 뒤에서','preBoss','chief56','p06-entrance',[
      f('**마지막 출격.**','딸깍은 방송실로, 지휘관은 출구로, 뭉치는 수레 앞으로 간다.','narr'),
      f('- 뭉치: “수레는 내가 맡을게.',0,'mungchi'), f('- (출구. 밤 방송',0,'bcast'),
      f('- (지휘관이 출구 손잡이에','지휘관이 출구 손잡이에 손을 얹은 채 수레 쪽을 본다.','narr'),
      f('- (지휘관 시점 지문)',0,'narr'),
    ]),
    scene('ending2','폐장','ending','parade','p06-reopened',[
      f('1. 곰곰이 탈이 수레에서',0,'haru'),
      f('2. 지휘관이 출구를 연다.',0,'click'),
      f('3. 그날 밤 기다리던 손님들이','1, 2, 3… 41','narr'),
      f('4. 손님이 다 나간 광장.',0,'mungchi'),
      f('5. 출구 앞.',0,'haru'),
      f('6. 밤 방송 ',0,'bcast'),
      f('**주민 명부로 넘어가기 전.**',0,'mungchi'),
      f('7. 고갯마을.','별도 실종 기록의 지휘관 항목이 주민 명부로 옮겨진다','narr','town-plaza'),
      f('9. 화면 글 ',0,'narr','black'),
    ]),
  ]),
};
