// C02 VN preview only. Frame text is selected from SCENARIO.md or designated cast scenes.
// Each selection is [line prefix, quote index OR exact authored excerpt, speaker, background override?].
// Optional staging: {actors:['mungchi:happy','urak!king'], cue:{effects:[…]}, beats:{1:{background, actors, cue}}}.
const f = (line, quote, who, background, staging) => ({line, quote, who, ...(background ? {background} : {}), ...staging});
const scene = (id,title,phase,after,background,frames) => ({id,title,phase,after,background,frames});
const authored = (row, who, background, staging) => ({row, who, ...(background ? {background} : {}), ...staging});
const fx = (...effects) => ({effects});
const shake = (intensity = 'medium') => ({type:'shake', target:'scene', intensity});
const flash = {type:'flash', target:'scene'}, fade = {type:'fade', target:'scene'}, lit = {type:'brightness', target:'scene', duration:700};
const show = (...actors) => ({actors});
const close = (framing, actor) => ({actors:[actor],cue:{framing}});
const castScene = (owner, ...args) => ({...scene(...args),cast:owner});
const afterStage = (stage, s) => ({...s,afterStage:stage});
// Small town talk or a first-use reaction: plays after that stage, and is dropped once the region is over.
// Later scenes never depend on it, so an older save is not flooded with missed talk.
const daily = (stage, s) => ({...afterStage(stage,s),optional:true});
// Opens an ammo type. Plays in the village once its stars are collected and that stage is behind; the scene itself is the unlock.
const starEvent = (stage, opens, s) => ({...afterStage(stage,s),opens});
// Plays on the companion's join receipt, right before the join card (same contract as the C01 join scenes).
const joinEvent = (joins, s) => ({...s,joins});
const region = (title,mapId,count,rewardCandidates,scenes) => ({title,mapId,provisionalStageCount:count,rewardCandidates,scenes});
// Reward: [id, label, stage in region]. Without a stage it opens when the region is cleared.
export const C02_VN_PLAN = {
  'C02-P01': region('모래 고개','desert',15,[
    ['slot2','지원 2칸',10],['mg-tower','기관총탑'],
  ], [
    scene('prologue2','늦은 손님','entry',null,'town-plaza',[
      f('**출발.**','뭉치가 신입에게 무용담을 늘어놓고 있었다.','narr',null,show('mungchi')),
      f('**출발.**',0,'mungchi',null,show('mungchi:signature')), f('**출발.**',1,'nabi',null,close('upper','nabi')),
      f('**출발.**',2,'mungchi',null,show('mungchi','nabi')),
      f('**출발.**','방울이 둘 사이에 무전기를 마이크처럼 내밀었다.','narr',null,show('penguin')), f('**출발.**',3,'penguin'),
      f('**출발.**',4,'mungchi',null,show('mungchi:serious','nabi')), f('**출발.**',4,'nabi',null,show('mungchi:serious','nabi')),
      f('**출발.**',5,'penguin',null,show('penguin:serious')), f('**출발.**',6,'bcast'), f('**출발.**',7,'mungchi',null,close('upper','mungchi:serious')),
      f('**출발.**',8,'fox',null,show('mungchi','fox')), f('**출발.**',9,'mungchi',null,show('mungchi:signature','fox')), f('**출발.**',10,'fox',null,show('mungchi','fox:happy')),
    ]),
    scene('c02p01_crossing','공원의 틈','entry','prologue2','p06-plaza',[
      f('**현장.**','공원에 도착했다. 뭉치가 그날 탈을 내려놓았던 자리에서 멈췄다. 탈은 없었다. 방송은 거기서 가장 크게 들렸다. 바로 그 자리에 틈이 있었다.','narr',null,
        {cue:fx(fade),beats:{1:show('mungchi:serious'),2:show('mungchi:serious'),3:show('mungchi:serious')}}),
      f('**현장.**','매표소 팻말은 뒤집힌 그대로였다. 짤랑이 짐 옆에 서 있었다.','narr','p06-entrance',{beats:{1:show('puppy')}}),
      f('**현장.**',0,'mungchi','p06-entrance',show('puppy','mungchi')), f('**현장.**',1,'puppy','p06-entrance',show('puppy','mungchi')),
      f('**현장.**',2,'mungchi','p06-entrance',show('puppy','mungchi')), f('**현장.**',3,'puppy','p06-entrance',close('upper','puppy:signature')),
      f('**현장.**','짤랑은 입구에 남았다. 틈을 건넜다.','narr','p06-entrance',{actors:['puppy'],beats:{1:{background:'p06-plaza',actors:[],cue:fx(flash)}}}),
      f('**현장.**','공원 안에 있을 리 없는 모래 고개 정류장이 보였다.','narr','p01-shuttle',{cue:fx(fade)}),
      f('**현장.**',4,'mungchi','p01-shuttle',close('upper','mungchi:serious')),
      f('**현장.**','돌아갈 길부터 확인하고 정류장으로 갔다.','narr','p01-shuttle'),
    ]),
    daily(5,castScene('eutteum','br_eutteum_pair_mungchi_01','으뜸어 사전','safeReturn','c02p01_crossing','town-plaza',[
      authored(0,'mungchi'), authored(1,'narr',null,{actors:['mungchi'],beats:{1:show('mungchi','eutteum')}}), authored(2,'eutteum',null,show('mungchi','eutteum')), authored(3,'mungchi',null,show('mungchi','eutteum')), authored(4,'narr',null,show('mungchi:signature')),
    ])),
    daily(10,scene('c02p01_slot2','두 번째 명패','safeReturn','c02p01_crossing','town-hq',[
      f('- **지원 두 번째 자리.**','방울이 편성판에서 첫 명패를 빼려다 옆 칸에 새 명패를 꽂았다.','narr',null,show('penguin')),
      f('  - 방울: “앗, 속보입니다. 지원 한 자리',0,'penguin',null,show('penguin:happy','cat')), f('  - 쪽지: “명패한테 무전할',0,'cat',null,show('penguin','cat')),
    ])),
    scene('c02p01_roadblock','정류장 앞','preBoss','c02p01_crossing','p01-shuttle',[
      f('**결전 직전.** 우락이가','우락이가 길을 막아섰다.','narr',null,{actors:['urak!king'],cue:fx(shake())}),
      f('**결전 직전.** 우락이가',0,'mungchi',null,show('mungchi:serious')),
      f('**결전 직전.** 우락이가','우리가 멈추자 방망이도 멈췄다. 우락이는 자꾸 뒤처진 사람 쪽을 돌아봤다.','narr',null,show('urak!king')),
      f('**결전 직전.** 우락이가','뭉치가 뛰어가서 그 사람과 나란히 걸어왔다.','narr',null,show('mungchi','resident')),
      f('**결전 직전.** 우락이가',1,'mungchi',null,close('upper','mungchi:serious')),
      f('**결전 직전.** 우락이가',2,'urak',null,{actors:['urak!king'],cue:fx(shake('strong'))}),
    ]),
    scene('dawn2_1','기사님의 귀환','postClear','c02p01_crossing','p01-shuttle',[
      f('**승리 뒤.** 우락이가','우락이가 무릎을 꿇었다. 그래도 길은 비키지 않았다.','narr',null,{actors:['urak!king'],cue:fx(shake())}),
      f('**승리 뒤.** 우락이가',0,'urak',null,{actors:['urak!king'],cue:fx(shake('strong'))}), f('**승리 뒤.** 우락이가',1,'mungchi',null,show('mungchi')),
      f('**승리 뒤.** 우락이가','우락이가 우리를 하나씩 봤다. 방망이가 툭 떨어졌다.','narr',null,show('urak!king')),
      f('**승리 뒤.** 우락이가','모래가 우수수 쏟아졌다. 그 안에서 사람이 나왔다.','narr',null,{actors:['urak!king'],cue:fx(flash),beats:{1:show()}}),
      f('**승리 뒤.** 우락이가',2,'mungchi',null,close('upper','mungchi:serious')), f('**승리 뒤.** 우락이가',3,'urak'), f('**승리 뒤.** 우락이가',4,'urak'),
      f('**승리 뒤.** 우락이가',5,'fox',null,close('upper','fox:serious')), f('**승리 뒤.** 우락이가',6,'mungchi',null,show('fox:serious','mungchi:serious')),
      f('**승리 뒤.** 우락이가',7,'fox',null,show('fox','mungchi')), f('**승리 뒤.** 우락이가',8,'fox',null,close('upper','fox:happy')), f('**승리 뒤.** 우락이가',9,'bori',null,show('bori:serious')),
    ]),
    castScene('puppy','br_puppy_settle','새로운 손님','safeReturn','dawn2_1','p06-entrance',[
      authored(0,'narr',null,{beats:{1:show('puppy')}}), authored(1,'puppy',null,close('upper','puppy:signature')), authored(2,'narr','town-plaza',{beats:{1:show('puppy:sad')}}),
    ]),
    scene('c02p01_meal','빈 그릇','safeReturn','br_puppy_settle','town-dining',[
      f('**현실 귀환.**','다음 날, 기사님이 국밥집에 앉아 있었다.','narr'),
      f('**현실 귀환.**',0,'bori',null,show('bori:serious')), f('**현실 귀환.**',1,'urak'),
      f('**현실 귀환.**','모루가 기사님 앞에 국밥 곱빼기를 내려놓았다.','narr',null,show('fox')),
      f('**현실 귀환.**',2,'urak'), f('**현실 귀환.**',3,'fox'), f('**현실 귀환.**',4,'urak'), f('**현실 귀환.**',5,'mungchi',null,show('mungchi:happy')),
      f('**현실 귀환.**',6,'urak'), f('**현실 귀환.**',7,'fox',null,close('upper','fox:happy')),
      f('**현실 귀환.**','기사님이 빈 그릇을 두 손으로 내밀었다.','narr'),
    ]),
    castScene('click','br_click_discover','사람이다','safeReturn','c02p01_meal','p06-plaza',[
      authored(0,'narr',null,{beats:{2:show('click')}}), authored(1,'click'), authored(2,'click'), authored(3,'narr',null,show('click')), authored(4,'click'),
      authored(5,'click',null,show('click:happy')), authored(6,'click'),
    ]),
  ]),
  'C02-P02': region('눈보라 기지','snow',10,[['rapid','속사탄',5]],[
    // Before the first P02 sortie (2026-12-21 user direction). Clearing P01 grants her (2026-12-22), so scene and card come together.
    joinEvent('puppy',castScene('puppy','join_puppy','오늘부터 출격 서비스','entry','br_click_discover','town-plaza',[
      authored(0,'narr',null,{beats:{1:show('puppy')}}), authored(1,'narr',null,show('puppy:serious')), authored(2,'puppy',null,close('upper','puppy:serious')), authored(3,'puppy',null,{actors:['puppy:signature'],beats:{1:{actors:['puppy:signature'],cue:{framing:'upper'}}}}),
    ])),
    scene('c02p02_relay','눈보라 속 응답','entry','br_click_discover','p02-watchtower',[
      f('**진입.** 방울',0,'penguin','town-plaza',show('penguin:serious','nabi')), f('**진입.** 방울',1,'nabi','town-plaza',show('penguin:serious','nabi:serious')),
      f('**진입.** 방울',2,'nabi','town-plaza',close('upper','nabi:serious')),
      f('**진입.** 방울','방울이 무전으로 한 구역씩 불렀다. 대답이 온 구역에서 또 다른 목소리가 들렸다. 먼저 대답한 사람이 옆 사람에게 무전기를 돌리고 있었다.','narr','p02-outskirts',{actors:['penguin:serious'],cue:fx(fade)}),
      f('**진입.** 방울','방울이 인원수만 적으려던 손을 멈췄다.','narr','p02-outskirts',show('penguin:serious')),
      f('**진입.** 방울',3,'penguin','p02-outskirts',close('upper','penguin:serious')),
      f('**진입.** 방울',4,'penguin','p02-outskirts',show('penguin:sad','nabi')), f('**진입.** 방울',5,'nabi','p02-outskirts',show('penguin:sad','nabi')),
    ]),
    daily(3,castScene('click','br_click_settle','우리 동네 좋다','safeReturn','br_click_discover','town-plaza',[
      authored(0,'narr',null,{beats:{0:show('click'),1:show('resident')}}), authored(1,'click'), authored(4,'narr',null,show('click')), authored(5,'click',null,close('upper','click:happy')),
    ])),
    starEvent(5,'rapid',castScene('eutteum','br_eutteum_progress_c2_01','으뜸의 속사탄','safeReturn','br_click_discover','town-workshop',[
      authored(0,'narr',null,show('mungchi','eutteum')), authored(1,'eutteum',null,show('mungchi','eutteum')), authored(2,'mungchi',null,show('mungchi:happy','eutteum')), authored(3,'eutteum',null,close('upper','eutteum:serious')),
    ])),
    scene('c02p02_rollcall','아직 누굴 찾는 소리','preBoss','br_click_discover','p02-watchtower',[
      f('**결전 직전.** 눈보라','눈보라 속에서 점호 소리가 들렸다.','narr',null,{cue:fx(fade)}),
      f('**결전 직전.** 눈보라',0,'bingsu',null,{actors:['bingsu!king'],cue:fx(shake())}),
      f('**결전 직전.** 눈보라',1,'penguin',null,show('nabi:serious','penguin:serious')), f('**결전 직전.** 눈보라',2,'nabi',null,show('nabi:serious','penguin:serious')),
      f('**결전 직전.** 눈보라',3,'mungchi',null,show('nabi:serious','mungchi')),
    ]),
    scene('dawn2_2','대답이 돌아오는 점호','postClear','br_click_discover','p02-watchtower',[
      f('빙수가 무너졌다.','빙수가 무너졌다. 얼음이 떨어져 나간 자리에 사람 얼굴이 있었다. 나비가 먼저 총을 내렸다.','narr',null,{cue:fx(shake()),beats:{0:show('bingsu!king'),2:show('nabi:serious')}}),
      f('빙수가 무너졌다.',0,'nabi',null,close('upper','nabi:sad')), f('빙수가 무너졌다.','방울이 뒤늦게 알아봤다.','narr',null,show('penguin:sad')),
      // Nobody answered this roll call in C01 L35. Here the two of them do.
      f('3. 대표 대사(',0,'bingsu'), f('3. 대표 대사(',1,'nabi',null,close('upper','nabi:serious')),
      f('3. 대표 대사(',2,'penguin',null,close('upper','penguin:serious')), f('3. 대표 대사(',3,'bingsu'), f('3. 대표 대사(',4,'bingsu'),
      f('3. 대표 대사(',5,'penguin',null,show('nabi','penguin:serious')), f('3. 대표 대사(',6,'nabi',null,show('nabi','penguin:serious')),
      f('3. 대표 대사(',7,'penguin',null,close('upper','penguin:happy')),
      f('4. 보리가 숨을 확인했다','보리가 숨을 확인했다. 살아 있었다.','narr',null,show('bori:serious')), f('4. 보리가 숨을 확인했다',0,'bori',null,show('bori:serious')),
      f('4. 보리가 숨을 확인했다','들것에 태워 마을로 옮겼다.','narr'), f('4. 보리가 숨을 확인했다','보건소 침대에 눕혔다.','narr','town-plaza',show('bori:serious')),
      f('4. 보리가 숨을 확인했다',1,'bori','town-plaza',close('upper','bori:happy')),
    ]),
  ]),
  'C02-P03': region('버섯 숲','forest',15,[
    ['dispatch','파견',3],['frost','빙결탄',5],['relics','원정 유물 소개',10],
  ],[
    scene('c02p03_approach','숲길 안내','entry','dawn2_2','p04-forest',[
      f('**숲길.**',0,'cat',null,show('cat:serious')), f('**숲길.**',1,'sprite',null,show('cat:serious','sprite:serious')),
      f('**숲길.**',2,'mungchi',null,show('mungchi:serious','sprite:serious')), f('**숲길.**',3,'sprite',null,show('mungchi:serious','sprite:serious')),
      f('**숲길.**',4,'cat',null,show('cat:serious','sprite:serious')), f('**숲길.**',5,'sprite',null,close('upper','sprite:serious')),
      f('**숲길.**','이슬이 앞장섰다. 나무 사이로 추모비가 보였다.','narr',null,{actors:['sprite:serious'],beats:{1:{background:'p04-memorial',actors:[]}}}),
    ]),
    daily(3,scene('c02p03_dispatch','파견 첫 접수','safeReturn','dawn2_2','town-hq',[
      f('- **파견 첫 접수.**','쪽지가 출발표 옆에 복귀란을 그었다.','narr',null,show('cat')), f('- **파견 첫 접수.**',0,'cat'),
      f('- **파견 첫 접수.**',1,'mungchi',null,show('mungchi','sprite')), f('- **파견 첫 접수.**',2,'sprite',null,show('mungchi','sprite')),
      f('- **파견 첫 접수.**','이슬이 또박또박 ‘버섯볶음’이라고 적었다.','narr',null,show('sprite')),
      f('- **파견 첫 접수.**',3,'cat',null,show('cat','sprite')), f('- **파견 첫 접수.**',4,'sprite',null,close('upper','sprite:serious')),
      f('- **파견 첫 접수.**',5,'mungchi',null,show('cat','mungchi')), f('- **파견 첫 접수.**',6,'cat',null,close('upper','cat:happy')),
    ])),
    starEvent(5,'frost',castScene('eutteum','br_eutteum_progress_c2_02','으뜸의 빙결탄','safeReturn','dawn2_2','town-workshop',[
      authored(0,'eutteum'), authored(2,'nabi',null,close('upper','nabi')), authored(3,'eutteum',null,show('eutteum:serious')),
    ])),
    daily(7,scene('c02p03_kong','길에서 따라왔어요','safeReturn','dawn2_2','town-plaza',[
      f('- **콩이.** (`c02p03_kong`','보리가 뭔가를 안고 돌아왔다.','narr',null,show('bori:happy')),
      f('- **콩이.** (`c02p03_kong`',0,'bori',null,show('bori:happy','kongi')),
      f('- **콩이.** (`c02p03_kong`',1,'fox',null,show('fox:serious','kongi')),
      f('- **콩이.** (`c02p03_kong`',2,'bori',null,show('bori','kongi')),
    ])),
    daily(10,scene('c02p03_relics','그건 돌이에요','safeReturn','dawn2_2','town-hq',[
      f('- **원정 유물 첫 확인.**','이건 원정에서 확인한 유물이에요.','cat',null,show('cat','sprite')),
      f('- **원정 유물 첫 확인.**',1,'sprite',null,show('cat','sprite')), f('- **원정 유물 첫 확인.**',2,'cat',null,show('cat','sprite')), f('- **원정 유물 첫 확인.**',3,'sprite',null,close('upper','sprite:happy')),
    ])),
    scene('c02p03_trace','숲길 표식','preBoss','dawn2_2','p04-forest',[
      f('**전투 직전 · 산림 초소.**','이슬이 초소 문기둥 앞에 멈췄다. 손톱만 한 표식이 새겨져 있었다.','narr',null,show('sprite:serious')),
      f('**전투 직전 · 산림 초소.**',0,'sprite',null,close('upper','sprite:serious')),
      f('**전투 직전 · 산림 초소.**',1,'mungchi',null,show('sprite:serious','mungchi:serious')),
      f('**전투 직전 · 산림 초소.**',2,'sprite',null,show('sprite:happy','mungchi:serious')),
      f('**전투 직전 · 산림 초소.**','이슬이 표식을 손끝으로 문질렀다.','narr',null,show('sprite:sad','mungchi:serious')),
      f('**전투 직전 · 산림 초소.**',3,'sprite',null,close('upper','sprite:sad')),
      f('**전투 직전 · 산림 초소.**','비석 곁에 뽀글이의 잔재가 있었다. 글자 위를 덮고, 또 덮었다.','narr','p04-memorial',{actors:['bogeul!king'],cue:fx(fade)}),
      f('**전투 직전 · 산림 초소.**',4,'bogeul','p04-memorial',show('bogeul!king')),
      f('**전투 직전 · 산림 초소.**',5,'sprite','p04-memorial',close('upper','sprite:sad')),
      f('**전투 직전 · 산림 초소.**',6,'sprite','p04-memorial',close('upper','sprite:sad')),
    ]),
    scene('c02p03_memorial','이름을 닦는 순서','postClear','c02p03_trace','p04-memorial',[
      f('**승리 뒤 · 비석 앞.**',0,'bori',null,show('bori:serious')), f('**승리 뒤 · 비석 앞.**',1,'sprite',null,show('sprite:sad')),
      f('**승리 뒤 · 비석 앞.**','이슬이 비석을 짚다가 주저앉았다. 한참 울었다.','narr',null,show('sprite:sad')),
      f('**승리 뒤 · 비석 앞.**',2,'sprite',null,close('upper','sprite:sad')), f('**승리 뒤 · 비석 앞.**','보리가 이슬 옆에 앉았다.','narr',null,show('sprite:sad','bori:sad')),
      f('**승리 뒤 · 비석 앞.**',3,'bori',null,show('sprite:sad','bori:sad')),
      f('**승리 뒤 · 비석 앞.**',4,'sprite',null,show('sprite:sad','bori:sad')), f('**승리 뒤 · 비석 앞.**',5,'bori',null,show('sprite:sad','bori:sad')),
      f('**승리 뒤 · 비석 앞.**',6,'sprite',null,show('sprite:sad','bori:sad')), f('**승리 뒤 · 비석 앞.**',7,'bori',null,close('upper','bori:sad')),
      f('**승리 뒤 · 비석 앞.**',8,'sprite',null,close('upper','sprite:sad')),
      f('**첫 번째 확인.**','쪽지가 비석 맨 위를 읽었다. ‘한밤 놀이공원 — 마지막 퍼레이드의 밤. 그날 돌아오지 못한 사람들을 기억하며.’','narr',null,{actors:['cat:serious'],beats:{1:show(),2:show()}}),
      f('**첫 번째 확인.**','쪽지가 이름을 한 줄씩 짚었다. 짚을 때마다 셌다. 마흔하나. 옆에서 나도 같이 세고 있었다.','narr',null,{actors:['cat:serious'],beats:{2:{actors:[],cue:{type:'center_text',blackout:false,emphasis:true}},3:{actors:[]}}}),
      f('**별도 실종 단서.**',0,'mungchi',null,close('upper','mungchi:sad')), f('**별도 실종 단서.**',1,'sprite',null,show('sprite:sad','mungchi:sad')),
      f('**별도 실종 단서.**',2,'cat',null,show('cat:serious','mungchi:sad')), f('**별도 실종 단서.**',3,'mungchi',null,show('cat:serious','mungchi:serious')), f('**별도 실종 단서.**',4,'cat',null,show('cat:serious','mungchi:serious')),
      f('**귀환.** 지휘관이 늘 하던 대로',0,'cat'),
    ]),
  ]),
  'C02-P04': region('용암 협곡','lava',15,[
    ['acid','부식탄',5],['slot3','지원 3칸',10],['flame-trial','화염병 체험'],['upgrades','고급 정비'],
  ],[
    scene('c02p04_depart','협곡으로 출발','entry','c02p03_memorial','town-hq',[
      f('(마을. 쪽지가','쪽지가 협곡 발전소에서 챙겨 온 일지를 펼쳤다.','narr','town-hq',show('cat')),
      f('쪽지: “일지는 다',0,'cat','town-hq'), f('쪽지: “통로 건너',0,'cat','town-hq'),
      f('영차: “협곡 길이라면',0,'newt','town-hq'), f('뭉치: “건너편은',0,'mungchi','town-hq',show('mungchi:serious')),
      f('짤랑: “침식으로',0,'puppy','town-hq',{actors:['puppy:signature'],beats:{1:{actors:['puppy:signature'],cue:{framing:'upper'}}}}), f('영차: “허허, 그래도',0,'newt','town-hq',show('newt:happy')),
      f('쪽지: “그날 흔적은',0,'cat','town-hq',show('cat:serious')), f('영차: “섞여 있을지도',0,'newt','town-hq',show('newt:serious')),
    ]),
    daily(3,scene('c02p04_half','반값','safeReturn','c02p03_memorial','town-market',[
      f('- **반값.**','짤랑이 쇳조각을 세고 있었다.','narr',null,show('puppy:signature')),
      f('- **반값.**',0,'mungchi',null,show('puppy:signature','mungchi:serious')),
      f('- **반값.**',1,'puppy',null,show('puppy:happy','mungchi:serious')),
      f('- **반값.**',2,'puppy',null,close('upper','puppy:signature')),
    ])),
    afterStage(5,castScene('eutteum','br_eutteum_progress_c2_04','으뜸의 부식탄','safeReturn','c02p03_memorial','town-training',[
      authored(0,'narr',null,show('eutteum')), authored(1,'eutteum'), authored(2,'narr',null,show('eutteum')), authored(3,'eutteum',null,close('upper','eutteum:signature')),
    ])),
    daily(8,castScene('click','br_click_pair_puppy_01','두 개 한정판','safeReturn','c02p03_memorial','town-market',[
      authored(0,'puppy',null,show('puppy:signature','click')), authored(1,'click',null,show('puppy:signature','click')), authored(2,'puppy',null,show('puppy:signature','click')), authored(3,'click',null,show('puppy:signature','click:happy')), authored(4,'puppy',null,close('upper','puppy:serious')), authored(5,'click',null,show('puppy:signature','click:happy')),
    ])),
    daily(10,scene('c02p04_slot3','나까지 넷','safeReturn','c02p03_memorial','town-hq',[
      f('- **지원 세 번째 자리.**',0,'penguin',null,show('penguin:happy','mungchi')), f('- **지원 세 번째 자리.**',1,'mungchi',null,show('penguin','mungchi:happy')),
    ])),
    daily(13,scene('c02p04_watch','경계 중','safeReturn','c02p03_memorial','town-gate',[
      f('- **경계 중.**','나비가 마을 어귀에 앉아 있었다.','narr',null,show('nabi:sad')),
      f('- **경계 중.**',0,'sprite',null,show('nabi:sad','sprite')),
      f('- **경계 중.**',1,'nabi',null,close('upper','nabi:sad')),
      f('- **경계 중.**',2,'sprite',null,show('nabi:sad','sprite')),
      f('- **경계 중.**',3,'nabi',null,close('upper','nabi:sad')),
      f('- **경계 중.**','강아지 콩이도 자고 있었다.','narr',null,show('nabi:sad')),
    ])),
    scene('c02p04_shutdown','멈춰도 되는 일','preBoss','c02p04_depart','p05-control',[
      f('(통로 너머 미러 발전소.','바닥이 통째로 떨리고 있었다. 화르륵이 불을 더 밀어 넣었다.','narr',null,{cue:fx(shake()),beats:{1:show('hareuruk!king')}}),
      f('화르륵: “곱슬머리!',0,'hareuruk',null,show('hareuruk!king')), f('영차: “그 말버릇',0,'newt',null,show('cat','newt:serious')),
      f('쪽지: “아는 분이에요?',0,'cat',null,show('cat','newt:serious')), f('영차: “우리 발전소 책임자',0,'newt',null,show('cat','newt:serious')),
      f('화르륵: “잘하니까',0,'hareuruk',null,show('hareuruk!king')), f('영차: “저대로 더 넣으면',0,'newt',null,show('cat','newt:serious')),
      f('(쪽지가 책상에','쪽지가 책상에 있던 서류를 집어 들었다.','narr',null,show('cat')),
      f('쪽지: “발전소 점검을',0,'cat',null,show('cat:serious','newt:serious')), f('화르륵: “본사가 미루랬어!',0,'hareuruk',null,show('hareuruk!king')),
      f('쪽지: “…이 도장',0,'cat',null,show('cat:serious','newt:serious')), f('영차: “내 걸세.',0,'newt',null,show('cat:serious','newt:serious')),
      f('쪽지: “사고가 난 날에도',0,'cat',null,show('cat','newt:serious')), f('영차: “비번이었네.',0,'newt',null,show('cat','newt:serious')),
      f('쪽지: “그럼 영차 씨는',0,'cat',null,show('cat:sad','newt:serious')), f('영차: “아니. 도장 찍은',0,'newt',null,close('thigh','newt:serious')),
      f('영차: “그땐 나도 돌아가기만',0,'newt',null,show('cat:sad','newt:serious')),
      f('화르륵: “지금도 잘',0,'hareuruk',null,{actors:['hareuruk!king'],cue:fx(shake('strong'))}), f('영차: “내가. 이번엔',0,'newt',null,close('thigh','newt:serious')),
    ]),
    scene('c02p04_evidence','발전소에서 확인한 것','postClear','c02p04_shutdown','p05-control',[
      f('화르륵: “아직',0,'hareuruk',null,show('hareuruk!king')),
      f('(화르륵이 쓰러졌다.','화르륵이 쓰러졌다. 영차가 차단기를 끝까지 내렸다. 넘치던 불길이 잦아들었다. 화르륵의 불도 꺼졌다. 다시 켜지지 않았다.','narr',null,{cue:fx(shake()),beats:{0:show('hareuruk!king'),1:show('newt:serious'),2:show('newt:serious'),3:{actors:[],cue:fx(fade)},4:{actors:[]}}}), f('영차: “됐어.',0,'newt',null,show('newt:serious')),
      f('쪽지: “여기도 20시 41분',0,'cat',null,close('upper','cat:serious')), f('영차: “과부하가 걸렸다고',0,'newt',null,show('newt:serious')),
      f('쪽지: “경위서에 쓴',0,'cat'), f('모루: “근데 전기가',0,'fox',null,close('upper','fox:serious')),
      f('영차: “그건 여기 기록으론',0,'newt',null,show('newt:serious')), f('쪽지: “그럼 시내 회사',0,'cat'),
      f('(마을로 돌아왔다.','마을로 돌아왔다. 영차가 공구 가방을 내려놓았다.','narr','town-plaza',{cue:fx(fade),beats:{1:show('newt:serious')}}),
      f('쪽지: “그 도장,',0,'cat','town-plaza',show('newt:serious','cat')), f('영차: “숨기면',0,'newt','town-plaza',show('newt:serious','cat')),
      f('(쪽지는 대답 대신','쪽지는 대답 대신 들고 있던 서류철을 끌어안았다.','narr','town-plaza',close('upper','cat:sad')),
    ]),
  ]),
  'C02-P05': region('무너진 도시','city',15,[['burst','작렬탄',5],['mortar','박격포']],[
    scene('c02p05_depart','그날의 안내 방송','entry','c02p04_evidence','town-hq',[
      f('**출격 전 · 마을.**',0,'cat'), f('**출격 전 · 마을.**',1,'click',null,show('click:serious')), f('**출격 전 · 마을.**',2,'cat'),
      f('**출격 전 · 마을.**',3,'click',null,close('upper','click:sad')), f('**출격 전 · 마을.**',4,'cat'),
    ]),
    starEvent(5,'burst',castScene('eutteum','br_eutteum_progress_c2_05','으뜸의 작렬탄','safeReturn','c02p04_evidence','town-workshop',[
      authored(0,'eutteum'), authored(1,'newt'), authored(2,'eutteum',null,close('upper','eutteum:signature')),
    ])),
    daily(7,scene('c02p05_guest','손님이 두고 간 돈','safeReturn','c02p04_evidence','town-market',[
      f('- **손님.** (`c02p05',0,'puppy',null,show('puppy:signature','fox')),
      f('- **손님.** (`c02p05',1,'fox',null,show('puppy:signature','fox:serious')),
      f('- **손님.** (`c02p05',2,'puppy',null,close('upper','puppy:signature')),
    ])),
    daily(10,castScene('cat','br_cat_daily_19','회의를 만드는 회의','safeReturn','c02p04_evidence','town-hq',[
      authored(0,'narr',null,show('cat:happy')), authored(1,'cat',null,show('cat:happy')), authored(2,'narr',null,show('cat')), authored(3,'cat'), authored(4,'cat',null,close('upper','cat:happy')),
    ])),
    scene('c02p05_hq_approach','본사 문 앞','preBoss','c02p04_evidence','p03-office',[
      f('**결전 직전 · 회사 본사.**',0,'mungchi',null,close('thigh','mungchi:signature')), f('**결전 직전 · 회사 본사.**',1,'cat'),
      f('**결전 직전 · 회사 본사.**',2,'mungchi',null,close('upper','mungchi:sad')), f('**결전 직전 · 회사 본사.**',3,'cat'),
      f('**결전 직전 · 회사 본사.**',4,'nabi',null,show('nabi:serious')),
      f('**결전 직전 · 회사 본사.**','와장창이 문 앞을 막아섰다.','narr',null,{actors:['jangchang!king'],cue:fx(shake())}),
      f('**결전 직전 · 회사 본사.**',5,'cat',null,show('cat:serious')),
      f('**결전 직전 · 회사 본사.**','와장창이 치워 둔 장애물을 다시 길 한가운데로 밀어 넣었다.','narr',null,{actors:['jangchang!king'],cue:fx(shake('strong'))}),
      f('**결전 직전 · 회사 본사.**',6,'jangchang',null,show('jangchang!king')),
      f('**결전 직전 · 회사 본사.**','쪽지가 그 자리에 굳었다.','narr',null,show('cat:serious')),
      f('**결전 직전 · 회사 본사.**',7,'cat',null,close('upper','cat:serious')),
      f('**결전 직전 · 회사 본사.**',8,'jangchang',null,show('jangchang!king')),
      f('**결전 직전 · 회사 본사.**',9,'mungchi',null,show('cat:serious','mungchi:serious')),
      f('**결전 직전 · 회사 본사.**',10,'cat',null,show('cat','mungchi:serious')),
      f('**결전 직전 · 회사 본사.**',11,'jangchang',null,{actors:['jangchang!king'],cue:fx(shake('strong'))}),
      f('**결전 직전 · 회사 본사.**',12,'cat',null,close('upper','cat:serious')),
    ]),
    scene('deulkkak','사상자 없음','postClear','c02p05_hq_approach','p03-office',[
      f('**승리 뒤 · 회사 본사.**','쪽지가 문서 보관실에서 따로 묶인 서류철을 찾아냈다. 서류철을 넘기다 한 장에서 멈췄다.','narr','p03-archive',show('cat:serious')),
      f('**승리 뒤 · 회사 본사.**',0,'mungchi','p03-archive',show('cat:serious','mungchi:serious')), f('**승리 뒤 · 회사 본사.**',1,'cat','p03-archive',show('cat:sad','mungchi:serious')),
      f('**승리 뒤 · 회사 본사.**',2,'cat',null,show('cat:serious')),
      f('**승리 뒤 · 회사 본사.**',3,'jangchang',null,show('jangchang!king')),
      f('**승리 뒤 · 회사 본사.**','와장창의 손이 멎었다. 다시는 움직이지 않았다.','narr',null,show('jangchang!king')),
      f('**승리 뒤 · 회사 본사.**',4,'cat',null,close('upper','cat:sad')), f('**승리 뒤 · 회사 본사.**',5,'mungchi',null,show('cat:sad','mungchi:serious')),
      f('**승리 뒤 · 회사 본사.**',6,'cat',null,show('cat:sad','mungchi:serious')),
      f('**승리 뒤 · 회사 본사.**','쪽지가 서류철을 품에 안았다.','narr',null,show('cat:sad')), f('**승리 뒤 · 회사 본사.**',7,'mungchi',null,close('upper','mungchi:sad')),
      f('**승리 뒤 · 회사 본사.**',8,'cat',null,show('cat:serious','mungchi:serious')),
      f('**귀환 · 마을.**',0,'chief','town-hq',show('chief:serious')), f('**귀환 · 마을.**',1,'cat','town-hq'),
    ]),
    scene('c02p05_records','20시 41분','safeReturn','deulkkak','town-hq',[
      f('쪽지: “20시 41분.',0,'cat'),
      f('영차: “그 전에 과부하가',0,'newt',null,show('newt:serious')),
      f('뭉치: “꽃수레가 먼저',0,'mungchi',null,show('mungchi:serious')), f('영차: “과부하 때문에',0,'newt',null,show('newt:serious')),
      f('쪽지: “그런데 손님들은',0,'cat'),
      f('딸깍: “정문에 사람이',0,'click',null,show('click:serious')),
      f('모루: “문을 닫으라고',0,'fox',null,show('fox:serious')), f('딸깍: “운영 쪽 무전이었어.',0,'click',null,show('click:serious')),
      f('(촌장이 잠깐 고개를','촌장이 잠깐 고개를 들었다. 아무 말도 하지 않았다.','narr',null,show('chief:serious')),
      f('뭉치: “난 하루 말대로',0,'mungchi',null,show('mungchi:serious','click:serious')),
      f('딸깍: “…옆 출구도?',0,'click',null,show('mungchi:serious','click:sad')),
      f('보리: “그럼 남은 손님들은',0,'bori',null,close('upper','bori:sad')),
      f('(아무도 대답하지 못했다.','아무도 대답하지 못했다. 이슬은 제 손만 내려다봤다.','narr',null,{actors:[],beats:{1:close('upper','sprite:sad')}}),
      f('딸깍: “…내가 기다리라고',0,'click',null,close('upper','click:sad')),
      f('뭉치: “그런데 회사는 아무 일도',0,'mungchi',null,show('mungchi:serious')), f('쪽지: “사람도 흔적도',0,'cat',null,show('cat:sad')),
      f('모루: “…그래서 다들',0,'fox',null,close('upper','fox:sad')),
      f('딸깍: “그 방송, 지금도',0,'click',null,show('click:serious','mungchi:serious')), f('뭉치: “그럼 이번엔 그 방송',0,'mungchi',null,show('click:serious','mungchi:serious')),
    ]),
    // 정체는 회의실이 아니라 밤 모닥불 앞, 뭉치·쪽지·나 셋이 있는 데서 밝혀진다. 말없는 컷이 지휘관의 대답이다.
    scene('lastline','그날 거기 있었던 사람','safeReturn','c02p05_records','town-campfire',[
      f('(밤. 뭉치와 내가','뭉치와 내가 모닥불 앞에 앉아 있었다. 쪽지가 서류철을 안고 왔다.','narr',null,{actors:['mungchi:serious'],cue:fx(fade),beats:{1:show('cat:serious','mungchi:serious')}}),
      f('쪽지: “아까 본사에서',0,'cat',null,show('cat:serious','mungchi:serious')),
      f('뭉치: “실종 보고서?',0,'mungchi',null,show('cat:serious','mungchi:sad')),
      f('쪽지: “…아니요.',0,'cat',null,show('cat:sad','mungchi:sad')),
      f('뭉치: “누군데?',0,'mungchi',null,show('cat:serious','mungchi:serious')),
      f('(쪽지가 대답 대신','쪽지가 대답 대신 한 장을 꺼내 나한테 내밀었다. 사진 속 사람은 나였다.','narr',null,{actors:['cat:sad'],beats:{1:{actors:[],cue:{type:'center_text',blackout:false,emphasis:true}}}}),
      f('뭉치: “…이거 너잖아.',0,'mungchi',null,close('upper','mungchi:serious')),
      f('쪽지: “3년 전 그날 밤에',0,'cat',null,show('cat:sad','mungchi:serious')),
      f('뭉치: “3년 동안',0,'mungchi',null,show('mungchi:serious')), f('(생각나는 게','생각나는 게 없었다.','narr',null,show()),
      f('뭉치: “그날 왜 못',0,'mungchi',null,close('upper','mungchi:sad')), f('(그것도 생각나지','그것도 생각나지 않았다.','narr',null,show()),
      f('뭉치: “회사는 알면서',0,'mungchi',null,show('cat:sad','mungchi:serious')), f('쪽지: “…찾으면,',0,'cat',null,show('cat:sad','mungchi:serious')),
      f('뭉치: “나도 그날 공원에',0,'mungchi',null,close('upper','mungchi:sad')), f('(나는 고개를','나는 고개를 저었다.','narr',null,show('mungchi:sad')),
      f('뭉치: “너, 처음 만났을 때도',0,'mungchi',null,show('mungchi:serious')), f('쪽지: “…비석에 있던',0,'cat',null,show('cat:sad','mungchi:serious')),
      f('(모닥불 소리만','모닥불 소리만 났다.','narr',null,show()),
      f('뭉치: “…그래도 넌',0,'mungchi',null,close('upper','mungchi:sad')),
      f('(쪽지가 서류철을 처음부터','쪽지가 서류철을 처음부터 다시 넘겼다. 하루 이름은 없었다.','narr',null,show('cat:serious','mungchi:sad')),
      f('뭉치: “죽었다고 적힌',0,'mungchi',null,show('cat:serious','mungchi:serious')),
      f('뭉치: “다 놀이공원에서',0,'mungchi',null,show('mungchi:serious')), f('뭉치: “가자. 이번엔',0,'mungchi',null,close('upper','mungchi:serious')),
      f('(고개를 끄덕였다.','고개를 끄덕였다.','narr',null,show('mungchi:serious')),
    ]),
  ]),
  'C02-P06': region('놀이공원','park',20,[
    ['shock','전격탄',5],['research','연구소',10],['execute','소멸탄 소개 후보 (지급 미정)'],['eutteum','으뜸 전투 합류'],['relic-all','유물 선택 폭'],['cap-final','최종 강화'],['click','딸깍 (전체 3성 별도)'],
  ],[
    afterStage(2,scene('chief56','출구를 닫으라 한 사람','safeReturn','lastline','town-campfire',[
      f('1. 밤. 촌장이','촌장이 등불을 들고 광장 한가운데 섰다. 사람들이 모였다.','narr',null,show('chief:serious')), f('1. 밤. 촌장이',0,'chief',null,show('chief:serious')), f('2. 촌장 ',0,'chief',null,show('chief:serious')), f('3. 촌장 ',0,'chief',null,show('chief:serious')), f('4. 촌장 ',0,'chief',null,show('chief:serious')), f('5. 촌장이 나를','촌장이 나를 봤다.','narr',null,show('chief:serious')), f('5. 촌장이 나를',0,'chief',null,show('chief:serious')), f('6. 촌장 ',0,'chief',null,show('chief:serious')),
      f('7. 딸깍 ',0,'click',null,close('upper','click:sad')), f('7. 딸깍 ',1,'mungchi',null,close('upper','mungchi:sad')),
      f('7. 딸깍 ','셋이 있는 데로 가서 섰다.','narr'),
    ])),
    // 촌장 고백과 마지막 퍼레이드 사이의 숨 고르기. 지역 n번째 판을 이긴 뒤 재생한다.
    daily(3,scene('c02p06_bite','세 번째 붕대','safeReturn','chief56','town-plaza',[
      f('- **세 번째 붕대.**','보리 손에 붕대가 감겨 있었다.','narr',null,show('bori:happy')),
      f('- **세 번째 붕대.**',0,'nabi',null,show('bori:happy','nabi:serious')),
      f('- **세 번째 붕대.**',1,'bori',null,show('bori:happy','kongi')),
      f('- **세 번째 붕대.**',2,'nabi',null,show('bori:happy','nabi:serious')),
      f('- **세 번째 붕대.**',3,'bori',null,close('upper','bori')),
    ])),
    starEvent(5,'shock',castScene('eutteum','br_eutteum_progress_c2_03','으뜸의 전격탄','safeReturn','chief56','town-hq',[
      authored(0,'eutteum'), authored(1,'mungchi',null,{cue:fx(flash,shake('strong'))}), authored(2,'fox',null,{cue:fx(flash,shake('strong'))}),
      authored(3,'narr','black',{beats:{1:{background:'town-hq',cue:fx(lit)}}}), authored(4,'eutteum',null,show('eutteum:serious')), authored(5,'mungchi',null,close('upper','mungchi:sad')),
    ])),
    daily(8,scene('c02p06_late','칼같은 약속','safeReturn','chief56','town-plaza',[
      f('- **칼같은 약속.**','뭉치가 웬일로 제일 먼저 나와 있었다.','narr',null,show('mungchi:signature')),
      f('- **칼같은 약속.**',0,'mungchi',null,show('mungchi:signature')),
      f('- **칼같은 약속.**',1,'puppy',null,show('mungchi:signature','puppy:signature')),
      f('- **칼같은 약속.**',2,'mungchi',null,close('upper','mungchi:sad')),
    ])),
    afterStage(10,scene('c02p05_research','으뜸의 연구소','safeReturn','chief56','town-lab',[
      f('- **연구소.** 으뜸: “연구소까지',0,'eutteum',null,show('eutteum:signature')),
      f('- **연구소.** 으뜸: “연구소까지','책상에 약초가 수북했다.','narr',null,show('eutteum')),
      f('- **연구소.** 으뜸: “연구소까지',1,'eutteum',null,close('upper','eutteum:serious')),
      f('- **연구소.** 으뜸: “연구소까지',2,'sprite'),
      f('- **연구소.** 으뜸: “연구소까지',3,'eutteum',null,close('upper','eutteum:sad')),
      f('- **연구소.** 으뜸: “연구소까지',4,'sprite'),
    ])),
    daily(15,castScene('click','br_click_pair_penguin_01','방송과 무전','safeReturn','chief56','town-broadcast',[
      authored(0,'penguin',null,show('penguin','click')), authored(1,'click',null,show('penguin','click')), authored(2,'narr',null,show('penguin','click')), authored(3,'click',null,show('penguin','click')), authored(4,'penguin',null,show('penguin:happy','click')), authored(5,'click',null,close('upper','click:happy')),
    ])),
    // 마지막 출격 직전, 뭉치가 하루를 두고 흔들리는 밤. 엔딩을 본 저장에서 뒤늦게 나오지 않도록 지역이 끝나면 닫히는 daily로 둔다.
    daily(17,scene('c02p06_haru','데리러 갈 거야','safeReturn','chief56','town-campfire',[
      f('- **뭉치와 나.**','밤에 뭉치가 광장에 혼자 앉아 있었다. 옆에 앉았다.','narr',null,show('mungchi:sad')),
      f('- **뭉치와 나.**',0,'mungchi',null,show('mungchi:sad')),
      f('- **뭉치와 나.**','대답하지 못했다.','narr',null,show()),
      f('- **뭉치와 나.**',1,'mungchi',null,close('upper','mungchi:sad')), f('- **뭉치와 나.**',2,'mungchi',null,close('upper','mungchi:serious')),
      f('- **뭉치와 나.**','밤이 깊을 때까지 같이 앉아 있었다.','narr',null,show()),
    ])),
    scene('parade','이번에는 맨 뒤에서','preBoss','chief56','p06-entrance',[
      f('- (준비) ','마지막 출격 날, 다들 하나씩 들고 나왔다.','narr','town-plaza'),
      f('- 영차: “출구 경첩',0,'newt','town-plaza',show('fox','newt:serious')), f('- 모루: “안 열리면',0,'fox','town-plaza',show('fox:signature','newt:serious')),
      f('- 영차: “…그럼 기름은',0,'newt','town-plaza',close('thigh','newt:serious')),
      f('- 방울: “무전기는 두',0,'penguin','town-plaza',show('penguin:happy')), f('- 으뜸: “유도등 여분',0,'eutteum','town-plaza'),
      f('- 보리: “손님들, 오래',0,'bori','town-plaza'),
      f('- 보리: “으뜸 씨, 콩이',0,'bori','town-plaza',show('bori:happy','kongi')), f('- 으뜸: “세 번이나?',0,'eutteum','town-plaza',show('bori:happy','eutteum:serious')),
      f('- 보리: “다리가 여섯',0,'bori','town-plaza',show('bori:happy','kongi')),
      f('- 이슬: “비석에 있는 이름',0,'sprite','town-plaza',close('upper','sprite:serious')), f('- 쪽지: “촌장님이 부르시면',0,'cat','town-plaza'),
      f('- 짤랑: “오늘은 표',0,'puppy','town-plaza',close('upper','puppy:signature')),
      f('- 모루: “길은 제가',0,'fox','town-plaza',show('fox:serious')), f('- 나비: “……뒤는 내가',0,'nabi','town-plaza',close('upper','nabi:serious')),
      f('- 뭉치: “좋아! 손님들도',0,'mungchi','town-plaza',close('upper','mungchi:signature')), f('- (자리) ','나는 출구를 맡았다.','narr','town-plaza'),
      f('- 짤랑: “손님들이 줄',0,'puppy',null,{actors:['puppy:signature'],cue:fx(fade)}), f('- 뭉치: “짤랑, 또 괴물',0,'mungchi',null,show('puppy:signature','mungchi:happy')),
      f('- (줄) ','꽃수레 앞에 정말 사람들이 줄지어 서 있었다. 다들 꽃수레만 보고 있었다. 길이 비어 있는데 아무도 움직이지 않았다.','narr',null,{actors:[]}),
      f('- 딸깍: “…아직도',0,'click',null,close('upper','click:sad')), f('- 딸깍: “난 손님들한테',0,'click',null,show('click:serious')),
      f('- (수레) ','꽃수레에 매달린 곰곰이 탈이 손을 흔들었다.','narr'), f('- 뭉치: “…하루 탈이야.',0,'mungchi',null,close('upper','mungchi:sad')),
      f('- 뭉치: “수레는 내가 맡을게.',0,'mungchi',null,close('upper','mungchi:serious')), f('- (출구. 밤 방송',0,'bcast'),
      f('- (출구 손잡이에','출구 손잡이에 손을 얹었다. 수레 쪽을 봤다.','narr'),
      f('- (지휘관 시점 지문)',0,'narr'),
    ]),
    scene('ending2','폐장','ending','parade','p06-reopened',[
      f('1. 곰곰이 탈이 수레에서','곰곰이 탈이 수레에서 떨어졌다. 이번에는 안에서 목소리가 났다.','narr'),
      f('1. 곰곰이 탈이 수레에서',0,'haru'), f('1. 곰곰이 탈이 수레에서',1,'mungchi',null,close('upper','mungchi:sad')),
      f('2. 출구를 열었다.','출구를 열었다. 방송실에서 딸깍이 마이크를 켰다.','narr',null,{cue:fx(lit),beats:{1:show('click:serious')}}),
      f('2. 출구를 열었다.',0,'click',null,{actors:['click:serious'],beats:{1:close('upper','click:serious')}}),
      f('3. 줄 서 있던 손님들이','줄 서 있던 손님들이 출구로 왔다. 모루와 나비가 길 양옆을 지켰다. 촌장이 손님 명단을 펴고 이름을 하나씩 읽었다. 이슬이 이름을 따라 부르고, 쪽지가 한 줄씩 짚었다. 어떤 이름에서는 이슬의 목소리가 떨렸다. 한 사람씩 셌다.','narr',null,{beats:{1:show('fox:serious','nabi:serious'),2:show('chief:serious'),3:show('sprite:serious','cat:serious'),4:show('sprite:sad')}}),
      f('3. 줄 서 있던 손님들이','1, 2, 3… 41','narr',null,{cue:{type:'center_text',blackout:false,emphasis:true}}),
      f('4. 손님이 다 나간 광장.',0,'mungchi',null,close('upper','mungchi')),
      f('4. 손님이 다 나간 광장.','뭉치가 확성기를 들었다. 곰곰이 탈이 그 옆에 섰다. 뭉치가 한 손을 번쩍 들고 빙글 돌았다. 곰곰이도 똑같이 돌았다. 둘만의 마지막 퍼레이드가 빈 거리를 한 바퀴 돌았다.','narr',null,{actors:['mungchi:signature'],beats:{2:show('mungchi:happy'),3:show('mungchi:happy'),4:show('mungchi:happy')}}),
      f('5. 출구 앞.',0,'haru'),
      f('5. 출구 앞.','탈이 가벼워졌다. 뭉치 손에는 탈 머리만 남았다.','narr',null,{beats:{1:show('mungchi:sad')}}),
      f('6. 밤 방송 ',0,'bcast'), f('6. 밤 방송 ','스피커가 꺼졌다. 다시는 켜지지 않았다.','narr'),
      f('**주민 명부로 넘어가기 전.**',0,'mungchi',null,close('upper','mungchi:sad')),
      f('**주민 명부로 넘어가기 전.**','뭉치와 나란히 출구를 나섰다. 밖에서 동료들이 기다리고 있었다. 뭉치 품에는 곰곰이 탈 머리뿐이었다. 아무도 묻지 않았다.','narr',null,{beats:{0:show(),1:show('penguin:serious','bori:serious'),2:show('mungchi:sad'),3:show('penguin:sad','bori:sad')}}),
      f('**주민 명부로 넘어가기 전.**',1,'penguin',null,show('penguin:serious','bori:sad')), f('**주민 명부로 넘어가기 전.**',2,'bori',null,show('penguin:serious','bori:sad')),
      f('**주민 명부로 넘어가기 전.**',3,'fox',null,close('upper','fox:happy')),
      f('7. 고갯마을.','추모비를 광장으로 옮겼다.','narr','town-memorial',{cue:fx(fade)}),
      f('7. 고갯마을.',0,'sprite','town-square',close('upper','sprite:happy')), f('7. 고갯마을.','쪽지가 실종 보고서를 꺼냈다.','narr','town-square',show('cat')),
      f('7. 고갯마을.',1,'cat','town-square',close('upper','cat:happy')), f('7. 고갯마을.','주민 명부에 내 이름이 적혔다.','narr','town-square',show()),
      f('9. 화면 글 ',0,'narr','black'),
    ]),
  ]),
};
