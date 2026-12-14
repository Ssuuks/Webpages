// Isolated art comparison. This route never reads or dispatches the live or fixture story state.
export function installPortraitGallery(mountVN,assets){
  const choices=[["뭉치","preview.fixture.mungchi.clean"],["영차","preview.fixture.static"],["보리","gallery.bori"],["쪽지","gallery.cat"],["모루","gallery.moru"],["나비","gallery.nabi"],["방울","gallery.bangul"],["이슬","gallery.sprite"],["짤랑","gallery.puppy"]];
  const root=document.querySelector('main'),menu=document.querySelector('#menu');
  const launch=document.createElement('button');launch.type='button';launch.textContent='캐릭터 원화 비교 (9명)';menu.append(launch);
  const area=document.createElement('section');area.hidden=true;area.id='gallery';
  area.innerHTML='<header class="gallery-controls"><label>왼쪽·가운데 <select></select></label><label>오른쪽 <select></select></label></header><div class="gallery-stage"></div>';
  root.append(area);const [left,right]=area.querySelectorAll('select'), screen=area.querySelector('.gallery-stage');
  for(const sel of [left,right]){
    if(sel===right)sel.add(new Option('없음',''));
    for(const [name,art] of choices)sel.add(new Option(name,art));
  }
  let pane;
  function paint(){
    pane?.destroy();
    const actors=[left,right].filter(sel=>sel.value).map((sel,i)=>({
      who:sel.options[sel.selectedIndex].text,slot:right.value?(i?'right':'left'):'center',art:sel.value,
      ...(sel.value==='preview.fixture.static'?{motion:'preview.fixture.motion'}:{})
    }));
    pane=mountVN(screen,{read:()=>({title:'원화 비교',cursor:0,length:1,replay:true,frame:{who:'narr',text:'인원 수를 바꿔도 각 캐릭터의 배율은 그대로예요. 정식 대사가 아닌 구도 테스트예요.',visual:{actors}}}),
      resolve:key=>assets.get(key),name:id=>id,send:()=>({ok:false}),respectReducedMotion:false,
      onExit:()=>{pane.destroy();area.hidden=true;menu.hidden=false;launch.focus();}});
  }
  left.onchange=right.onchange=paint;
  launch.onclick=()=>{menu.hidden=true;area.hidden=false;paint();left.focus();};
}