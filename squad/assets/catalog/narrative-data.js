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
const assetKey={type:'string',minLength:1,maxLength:160};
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
  type:optional(enumOf(['dialogue','narration','center_text'])),
  emphasis:optional({type:'boolean'}),blackout:optional({type:'boolean'}),
  effects:optional({type:'array',items:effect,max:8}),
  text:str,expression:optional(expression),options:optional({type:'array',min:1,items:choice}),visual:optional(visual)}};
const campChoice={type:'object',fields:{choice:str,reply:optional(str),big:optional({type:'boolean'}),gain:optional(integer)}};
export const narrativeContracts={
  schemas:{'narrative-scene':{fields:{
    title:str,trigger:enumOf(['first','card','after','ending','event','followup']),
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
      'first-raid-safe-return':{fields:{}},
    },
    metric:{
      'max-cleared-level':{fields:{cycle:optional({...integer,min:1})},value:integer},
      'ended-cycles':{fields:{},value:integer},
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
