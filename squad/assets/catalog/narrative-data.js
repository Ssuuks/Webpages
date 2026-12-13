// C01 owner registration for approved future scene data. No new manuscript.
const str={type:'string'}, integer={type:'number',count:true};
const optional=s=>({...s,optional:true});
const list=items=>({type:'array',items});
const ref=namespace=>({type:'ref',namespace});
const choice={type:'object',fields:{id:str,text:str,
  points:optional(list({type:'object',fields:{id:ref('mate'),points:integer}})),
  next:optional(ref('narrative-scene'))}};
const frame={type:'object',fields:{who:str,text:str,options:optional({type:'array',min:1,items:choice})}};
const condition={type:'condition'};
const enumOf=values=>({type:'enum',values});
export const narrativeContracts={
  schemas:{'narrative-scene':{fields:{
    title:str,trigger:enumOf(['first','card','after','ending','event','followup']),
    condition,priority:integer,frames:{type:'array',min:1,items:frame},
    stale:optional(condition),late:optional(enumOf(['defer','recall','omit'])),
    recallFrames:optional({type:'array',min:1,items:frame}),
  },semantic(d,{get,fail}){
    if(d.late==='recall'&&!d.recallFrames)fail('recallFrames','REQUIRED','recall variant required');
    for(const frames of [d.frames,d.recallFrames??[]])for(const f of frames){
      if(f.options&&new Set(f.options.map(x=>x.id)).size!==f.options.length)fail('frames','DUPLICATE','choice IDs must be unique per beat');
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
