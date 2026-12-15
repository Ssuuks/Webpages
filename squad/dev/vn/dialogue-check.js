// Review fixture: real renderer and adopted art, synthetic non-canon lines, no game storage.
export function mountDialogueReview(root,assets,names){
  let player,cursor=0,session=0,mode='duo',left='mungchi',right='fox',background='camp',recordedChoice=null;
  const tools=document.querySelector('#reviewTools'),L=document.querySelector('#reviewLeft'),R=document.querySelector('#reviewRight');
  const M=document.querySelector('#reviewMode'),B=document.querySelector('#reviewBackground'),S=document.querySelector('#reviewSurface');
  const $=id=>document.getElementById(id), surfaces=['scrPast','scrRoll','scrEnding','scrStory'];
  for(const id of Object.keys(names)){for(const sel of [L,R]){const o=document.createElement('option');o.value=id;o.textContent=names[id];sel.append(o);}}
  L.value=left;R.value=right;
  const actor=(who,slot)=>({who,slot,art:'actor:'+who});
  function frames(){
    const actors=mode==='solo'?[actor(left,'center')]:[actor(left,'left'),actor(right,'right')];
    const visual={background,actors};
    return [
      {who:left,text:'드디어 첫 마을에 도착했어요. 이제 여기서 함께 지낼 수 있겠네요.',visual},
      {who:mode==='solo'?left:right,text:'수고했어요. 오늘은 잠깐 쉬었다가, 내일 다시 준비해요.',visual},
      {who:'narr',text:'저녁빛이 천막 사이로 내려앉았다. 사람들의 목소리가 서서히 잦아들었다.',visual},
      {who:left,text:'내일은 어떤 일을 먼저 해야 할까요? 이야기를 길게 이어갈 때에도 대사창의 높이는 그대로 유지됩니다. 아래 문장까지 모두 표시할 수 있도록 한 번 더 탭해야 다음 대사로 진행합니다. 이 문장은 실제 게임 원고가 아닌 검수 전용 예문입니다.',visual},
      {who:left,text:'어디부터 준비할까요?',visual,...(S.value==='bond'?{}:{options:[{id:'guard',text:'경비부터 정비하자.'},{id:'rest',text:'우선 다 같이 쉬자.'}]})},
      {who:left,text:'좋아요. 그럼 그렇게 할게요.',visual}
    ];
  }
  const read=()=>({occurrenceId:'review-'+session,sessionId:'memory',cursor,length:frames().length,title:'검수용 대화',recordedChoice:cursor===4?recordedChoice:null,frame:frames()[cursor]});
  function send(c){if(c.cursor!==cursor)return {ok:false};if(c.type==='skip-scene'){cursor=4;recordedChoice=null;}else if(c.type==='choose-scene'){recordedChoice=c.option;cursor++;}else if(c.type==='advance-scene'){if(cursor===4&&!recordedChoice&&S.value!=='bond')return {ok:false};if(cursor>=frames().length-1){showTools();return {ok:true};}cursor++;}else if(c.type==='complete-scene'){showTools();}else return {ok:false};return {ok:true};}
  function showTools(){player?.destroy();player=null;root.hidden=true;for(const id of surfaces)$(id).hidden=true;tools.hidden=false;tools.open=true;}
  function element(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;}
  function openSurface(kind){
    const close=showTools;
    const show=id=>{$(id).hidden=false;tools.hidden=true;};
    if(kind==='past'){
      $('pastMeta').textContent='검수용 기록 · 실제 해금 조건은 제품에서 확인';
      const list=$('pastList');list.replaceChildren(element('h3','', '1회차 1장 · 모래 고개'));
      for(const title of ['수를 세는 사람','뭉치 합류','무너진 휴게소','첫 마을의 새벽']){
        const btn=element('button','btn past-row',title);btn.type='button';btn.onclick=()=>{S.value='bond';reset();};list.append(btn);
      }
      $('scrPast').querySelector('.back').onclick=close;show('scrPast');
    }else if(kind==='roll'){
      $('rollMeta').textContent='검수용 주민 명부 · 마을 사람 128명';
      $('rollList').replaceChildren(element('h3','','1장 · 모래 고개'));
      for(const [nm,id,lv] of [['주민 A','mungchi',1],['주민 B','fox',5],['주민 C','bori',10]]){
        const row=element('div','roll-card'),face=element('div','roll-face'),im=element('img');im.src=assets['actor:'+id];im.style.cssText='width:100%;height:100%;object-fit:cover;object-position:top';face.append(im);
        const body=element('div','roll-body'),header=element('div');header.append(element('b','',nm),element('span','roll-lv','레벨 '+lv));body.append(header,element('div','muted','검수용 장소 · 구조 기록 · 주민'),element('p','roll-line','“다시 함께 살아갈 수 있겠네요.”'));row.append(face,body);$('rollList').append(row);
      }
      $('rollGraves').replaceChildren(element('h3','','기억할 이름 — 돌아오지 못한 사람'),element('p','muted','검수용 기록 · 실제 주민 원고가 아닙니다.'));
      $('scrRoll').querySelector('.back').onclick=close;show('scrRoll');
    }else if(kind==='ending'){
      $('endTitle').textContent='작전 완료!';$('endLine').textContent='여섯 지역을 모두 되찾았어요. (검수용 예문)';
      $('endStats').replaceChildren();
      for(const [label,value] of [['1회차 별','★ 345 / 345'],['총 처치','12,345'],['잡은 보스','23'],['최대 병력','256명']]){
        const row=element('div');row.append(element('span','',label),element('b','',value));$('endStats').append(row);
      }
      $('endNextInfo').textContent='다음 회차는 준비 중이에요.';$('endEndlessInfo').textContent='원정 지도는 준비 중이에요.';$('endNext').textContent='마을로';$('endEndless').hidden=true;
      for(const id of ['endNext','endMenu'])$(id).onclick=close;show('scrEnding');
    }else{
      $('storyBox').className='story-box'+(kind==='band'?' st-band':'');
      $('storyTag').textContent=kind==='band'?'1회차 1장 · 모래 고개':'이야기 저장';
      $('storySkip').hidden=true;$('storyLine').hidden=kind==='band';$('storyBand').hidden=kind!=='band';
      $('storyFace').hidden=true;$('storyWho').textContent='';$('storyText').textContent='이야기를 저장하지 못했어요. 다시 시도해 주세요.';
      $('storyBand').replaceChildren();
      const title=element('div','band-title','장 완료 · 검수용 안내'),list=element('ul');
      for(const [name,where] of [['새 정착지','마을에서 확인하세요.'],['시설 이용','관련 메뉴에서 확인하세요.']]){
        const li=element('li');li.append(element('b','',name),element('span','',where));list.append(li);
      }
      $('storyBand').append(title,list);$('storyDots').textContent='';$('storyNext').textContent=kind==='band'?'탭해서 닫아요':'탭해서 저장 다시 시도';
      $('scrStory').onclick=close;show('scrStory');
    }
  }
  function reset(){showTools();session++;cursor=0;recordedChoice=null;mode=M.value;left=L.value;right=R.value===left?Object.keys(names).find(id=>id!==left):R.value;R.value=right;background=B.value;
    const kind=S.value;
    if(!['dialogue','camp','bond'].includes(kind)){openSurface(kind);return;}
    if(kind==='camp'){mode='solo';background='campfire';cursor=4;}
    root.hidden=false;player=mountVN(root,{read:()=>({...read(),replay:kind==='bond',skippable:kind==='dialogue'}),send,resolve:key=>assets[key],name:id=>names[id]||'',onExit:showTools,exitLabel:'메뉴'});tools.open=false;tools.hidden=true;}
  document.querySelector('#reviewStart').onclick=reset;
  document.querySelector('#reviewSwitch').onclick=()=>{M.value=M.value==='duo'?'solo':'duo';reset();};
  reset();
}
