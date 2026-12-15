// Synthetic text and staging, not story canon. No live product owners are called.
import {compileCatalog} from '../../assets/catalog/compile.js';
import {narrativeContracts} from '../../assets/catalog/narrative-data.js';
import {createScene, reduceScene, sceneQuery} from '../../assets/domain/scene.js';
import {defaults} from '../../assets/store.js';

const actor=(who,slot,art,motion)=>({who,slot,art,...(motion?{motion}:{})});
const background='background.c1-p01.battle.far';
export const ID='narrative-scene:vn-preview';
const single={background,actors:[actor('mungchi','center','preview.fixture.mungchi.clean')]};
const duo={background,actors:[
  actor('mungchi','left','preview.fixture.mungchi.clean'),
  actor('fixture','right','preview.fixture.static','preview.fixture.motion')
]};
export const fixture={namespace:'narrative-scene',id:ID,source:'dev/vn demo only',data:{
  title:'바람이 잦아들면',trigger:'event',condition:{kind:'always'},priority:0,frames:[
    {who:'narr',text:'모래바람이 잦아들자, 언덕 아래로 작은 불빛이 보였다.',visual:{background}},
    {who:'mungchi',text:'여기예요! 바람이 잦아들었으니 이제 서로 목소리가 들리겠네요.',visual:single},
    {who:'fixture',text:'잘 들려요. 잠깐 멈출까요, 아니면 불빛을 따라 걸을까요?',visual:duo},
    {who:'mungchi',text:'어느 쪽이 좋을까요?',visual:duo,options:[
      {id:'stay',text:'잠깐 여기서 쉬자.'},{id:'walk',text:'불빛 쪽으로 가 보자.'}
    ]},
    {who:'narr',text:'언덕 너머로 저녁빛이 번졌다.',visual:{background,cg:'preview.fixture.cg'}},
    {who:'mungchi',text:'좋아요. 다음에 이 풍경을 또 보고 싶네요.',visual:single}
  ]
}};
export function createVNFixture(){
  const catalog=compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:[fixture]},narrativeContracts);
  let scene=createScene(), active=null, seq=0;
  const d=defaults();
  const ctx=()=>({receipt:false,internal:true,active,progress:{},defense:{},relationship:{},
    roster:{members:{},ownedSlots:0,deck:{lead:'',support:[]}},
    village:{town:d.town,send:d.send,quest:d.quest,lab:d.lab}});
  function send(cmd){
    const r=reduceScene(scene,ctx(),cmd,catalog);
    if(r.ok){scene=r.scene;active=r.active;}
    // Never dispatch any production owner steps, including settlement or relationships.
    return {ok:r.ok,code:r.code};
  }
  function open(replay=false){
    if(active)return false;
    if(!replay){
      scene=createScene();
      const r=send({type:'enqueue-scenes',where:{kind:'event',event:'vn-preview'}});
      if(!r.ok)return false;
    }
    return send({type:replay?'replay-scene':'start-scene',id:ID,sessionId:'preview-'+(++seq)}).ok;
  }
  return {send,open,view:()=>sceneQuery(scene,ctx(),catalog)};
}
