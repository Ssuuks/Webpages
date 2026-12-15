// Review fixture: real renderer and adopted art, synthetic non-canon lines, no game storage.
export function mountDialogueReview(root,assets,names){
  let player,cursor=0,session=0,mode='duo',left='mungchi',right='fox',background='camp',recordedChoice=null;
  const tools=document.querySelector('#reviewTools'),L=document.querySelector('#reviewLeft'),R=document.querySelector('#reviewRight');
  const M=document.querySelector('#reviewMode'),B=document.querySelector('#reviewBackground');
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
      {who:left,text:'어디부터 준비할까요?',visual,options:[{id:'guard',text:'경비부터 정비하자.'},{id:'rest',text:'우선 다 같이 쉬자.'}]},
      {who:left,text:'좋아요. 그럼 그렇게 할게요.',visual}
    ];
  }
  const read=()=>({occurrenceId:'review-'+session,sessionId:'memory',cursor,length:frames().length,title:'검수용 대화',recordedChoice:cursor===4?recordedChoice:null,frame:frames()[cursor]});
  function send(c){if(c.cursor!==cursor)return {ok:false};if(c.type==='skip-scene'){cursor=4;recordedChoice=null;}else if(c.type==='choose-scene'){recordedChoice=c.option;cursor++;}else if(c.type==='advance-scene'){if(cursor===4&&!recordedChoice)return {ok:false};cursor++;}else if(c.type==='complete-scene'){showTools();}else return {ok:false};return {ok:true};}
  function showTools(){player?.destroy();player=null;root.hidden=true;tools.hidden=false;tools.open=true;}
  function reset(){player?.destroy();session++;cursor=0;recordedChoice=null;mode=M.value;left=L.value;right=R.value===left?Object.keys(names).find(id=>id!==left):R.value;R.value=right;background=B.value;
    root.hidden=false;player=mountVN(root,{read,send,resolve:key=>assets[key],name:id=>names[id]||'',onExit:showTools,exitLabel:'메뉴'});tools.open=false;tools.hidden=true;}
  document.querySelector('#reviewStart').onclick=reset;
  document.querySelector('#reviewSwitch').onclick=()=>{M.value=M.value==='duo'?'solo':'duo';reset();};
  reset();
}
