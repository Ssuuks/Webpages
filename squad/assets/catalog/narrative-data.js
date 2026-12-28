// C01 owner registration for approved future scene data. No new manuscript.
const str={type:'string'}, integer={type:'number',count:true};
const optional=s=>({...s,optional:true});
const list=items=>({type:'array',items});
const ref=namespace=>({type:'ref',namespace});
const choice={type:'object',fields:{id:str,text:str,
  points:optional(list({type:'object',fields:{id:ref('mate'),points:integer}})),
  next:optional(ref('narrative-scene'))}};
const condition={type:'condition'};
const enumOf=values=>({type:'enum',values});
const villageFeature=enumOf(['sniper','heavy','engineer','medic','scout','bell','lamp','infirmary','mg_tower','mortar','magazine','endless','dispatch','quests','lab']);
const assetKey={type:'string',minLength:1,maxLength:160};
/* 장면·컷의 배경음악(music.js 서사곡). 없으면 story-bgm.js가 고른다 */
export const BGM_CUES=['day','tense','sad','resolve'];
const bgm=enumOf(BGM_CUES);
const expression=enumOf(['normal','happy','sad','serious','signature']);
const actor={type:'object',fields:{who:str,slot:enumOf(['left','center','right']),art:assetKey,motion:optional(assetKey),expression:optional(expression),fallbackArt:optional(assetKey)}};
const visual={type:'object',fields:{background:optional(assetKey),cg:optional(assetKey),cgMotion:optional(assetKey),
  cgMotionPresentation:optional(enumOf(['inset'])),
  actors:optional({type:'array',max:2,items:actor})}};
const effect={type:'object',fields:{
  type:enumOf(['shake','zoom','fade','flash','move','brightness']),target:str,
  intensity:optional(enumOf(['weak','medium','strong'])),duration:optional(integer),
  scale:optional({type:'number'}),direction:optional(enumOf(['in','out','left','right']))}};
const frame={type:'object',fields:{who:str,
  bgm:optional(bgm),
  framing:optional(enumOf(['full','thigh','upper'])),
  type:optional(enumOf(['dialogue','narration','center_text'])),
  emphasis:optional({type:'boolean'}),blackout:optional({type:'boolean'}),
  effects:optional({type:'array',items:effect,max:8}),
  text:str,expression:optional(expression),options:optional({type:'array',min:1,items:choice}),visual:optional(visual)}};
const campChoice={type:'object',fields:{choice:str,reply:optional(str),big:optional({type:'boolean'}),gain:optional(integer)}};
export const narrativeContracts={
  schemas:{'narrative-scene':{fields:{
    title:str,trigger:enumOf(['first','card','after','ending','event','followup']),bgm:optional(bgm),
    condition,priority:integer,frames:{type:'array',min:1,items:frame},
    camp:optional({type:'object',fields:{choices:{type:'array',min:2,max:2,items:campChoice}}}),
    stale:optional(condition),late:optional(enumOf(['defer','recall','omit'])),
    recallFrames:optional({type:'array',min:1,items:frame}),
  },semantic(d,{get,fail}){
    if(d.late==='recall'&&!d.recallFrames)fail('recallFrames','REQUIRED','recall variant required');
    for(const frames of [d.frames,d.recallFrames??[]])for(const f of frames){
      if(f.options&&new Set(f.options.map(x=>x.id)).size!==f.options.length)fail('frames','DUPLICATE','choice IDs must be unique per beat');
      if(f.visual?.cgMotionPresentation&&!f.visual.cgMotion)
        fail('frames.visual.cgMotionPresentation','INVALID_LAYOUT','motion presentation requires a motion image');
      const actors=f.visual?.actors??[];
      if(f.visual?.cg&&actors.length)fail('frames.visual','INVALID_LAYOUT','CG and actors cannot share a frame');
      if(new Set(actors.map(a=>a.slot)).size!==actors.length||new Set(actors.map(a=>a.who)).size!==actors.length)
        fail('frames.visual.actors','DUPLICATE','actor slots and identities must be unique');
      if(actors.length===2&&actors.some(a=>a.slot==='center'))
        fail('frames.visual.actors','INVALID_LAYOUT','two actors require left and right');
      for(const o of f.options??[])if(o.next&&get(o.next)?.trigger!=='followup')fail('frames','INVALID_TARGET','choice continuation must target a followup scene');
    }
  }}},
  variables:{
    fact:{
      'scene-seen':{fields:{id:str}},
      'member-owned':{fields:{id:ref('mate')}},
      'member-present':{fields:{id:ref('mate')}},
      'no-alarm':{fields:{}},
      'guard-formed':{fields:{}},
      // Village features (assets/unlocks.js). new = usable but not hired/built yet.
      'feature-new':{fields:{id:villageFeature}},
      'first-raid-safe-return':{fields:{}},
    },
    metric:{
      'max-cleared-level':{fields:{cycle:optional({...integer,min:1})},value:integer},
      'ended-cycles':{fields:{},value:integer},
      'total-stars':{fields:{},value:integer},
      'village-day':{fields:{},value:integer},
      'village-stage':{fields:{},value:integer},
      'bond-points':{fields:{id:ref('mate')},value:integer},
      'bond-stage':{fields:{id:ref('mate')},value:integer},
      'trigger-cycle':{fields:{},value:integer},
      'trigger-level':{fields:{},value:integer},
      'trigger-event':{fields:{},value:str},
    },
  },
};

// Portable VN content. Scene IDs, triggers, rewards and review metadata stay with the host.
export function vnSceneJSON({frames,camp,bgm}){
  return JSON.stringify({...(bgm?{bgm}:{}),frames,...(camp?{camp}:{})},null,2);
}
/** 이야기 편집기의 JSON을 검사해 장면으로 읽는다(잘못되면 몇 번째 컷인지 알린다). */
export function parseVNJSON(source,{single=false,resolveSpeaker=x=>x}={}){
  const value=JSON.parse(source);
  const scene=single?{frames:[value]}:Array.isArray(value)?{frames:value}:value;
  if(!Array.isArray(scene?.frames)||!scene.frames.length)throw Error('frames 배열에 최소 한 컷을 넣어 주세요.');
  for(const k of Object.keys(scene))if(!['frames','camp','bgm'].includes(k))throw Error('알 수 없는 장면 필드 '+k);
  // 장면의 bgm: 값이 없으면 그대로 두고, ""·null이면 지정 해제(자동)
  if(scene.bgm==='')scene.bgm=null;
  if(scene.bgm!=null&&!BGM_CUES.includes(scene.bgm))throw Error('bgm은 '+BGM_CUES.join(', ')+' 중 하나입니다.');
  for(const [i,f] of scene.frames.entries()){
    const fail=msg=>{throw Error((i+1)+'번째 컷 · '+msg);};
    if(!f||typeof f!=='object'||Array.isArray(f))fail('컷은 JSON 객체여야 합니다.');
    for(const k of ['framing','type','effects','emphasis','blackout','expression','visual','bgm']){
      if(f[k]==null||f[k]==='')delete f[k];
    }
    if(f.visual&&typeof f.visual==='object'){
      for(const k of ['background','cg','cgMotion','cgMotionPresentation','actors'])if(f.visual[k]==null||f.visual[k]==='')delete f.visual[k];
    }
    if(f.bgm!==undefined&&!BGM_CUES.includes(f.bgm))fail('bgm은 '+BGM_CUES.join(', ')+' 중 하나입니다.');
    if(f.framing!==undefined&&!frame.fields.framing.values.includes(f.framing))fail('framing은 full, thigh 또는 upper입니다.');
    if(Object.hasOwn(f,'speaker')){
      if(Object.hasOwn(f,'who'))fail('who와 speaker 중 하나만 사용하세요.');
      f.who=resolveSpeaker(f.speaker);delete f.speaker;
    }
    if(!Object.hasOwn(f,'who')&&['center_text','narration'].includes(f.type))f.who='narr';
    if(typeof f.who!=='string'||!f.who.trim())fail('화자 who가 필요합니다.');
    if(f.type==='dialogue'&&f.who==='narr')fail('대사에는 화자를 지정하세요.');
    if(f.type==='narration'&&f.who!=='narr')fail('지문은 who를 narr로 지정하세요.');
    if(typeof f.text!=='string')fail('text는 문자열이어야 합니다.');
    for(const k of Object.keys(f))if(!Object.hasOwn(frame.fields,k)||k==='options')fail('편집할 수 없는 필드 '+k);
    if(Object.hasOwn(f,'effects')){
      if(!Array.isArray(f.effects)||f.effects.length>8)fail('effects는 최대 8개의 배열입니다.');
      for(const x of f.effects){
        if(x&&typeof x==='object')for(const k of ['intensity','scale','direction','duration'])if(x[k]==null||x[k]==='')delete x[k];
        if(!effect.fields.type.values.includes(x?.type))fail('알 수 없는 효과');
        if(!x.target||typeof x.target!=='string')fail('효과 대상 target이 필요합니다.');
        if(x.duration!==undefined&&(!Number.isInteger(x.duration)||x.duration<50||x.duration>3000))fail('duration은 50~3000ms 정수입니다.');
        if(x.scale!==undefined&&(!Number.isFinite(x.scale)||x.scale<1||x.scale>1.3))fail('scale은 1~1.3입니다.');
      }
    }
  }
  return scene;
}
