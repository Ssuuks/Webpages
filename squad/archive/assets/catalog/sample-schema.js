// Representative contracts only. Domain owners extend these explicit schemas, not the compiler.
const num = (extra={}) => ({type:'number',...extra});
const ref = namespace => ({type:'ref',namespace});
const refs = namespace => ({type:'array',min:1,items:ref(namespace)});
const q = (unit,numeric={min:0}) => ({type:'quantity',unit,numeric});
const count = num({count:true});
const ratio = num({min:0});
const frac = num({probability:true});
const pair = {type:'array',min:2,max:2,items:ratio};
const rule = family => ({type:'rule',family});
export const sampleContracts = {
  schemas:{
    actor:{fields:{kitIds:refs('skill'),unlock:{type:'condition'}}},
    skill:{fields:{cooldown:q('Sec'),duration:q('Sec'),effects:refs('effect')}},
    effect:{fields:{rule:rule('effect')}},
    enemy:{fields:{behavior:rule('behavior'),radius:q('M'),speed:q('MPerSec'),home:q('MPerSec'),homeDist:q('M')}},
    gate:{fields:{rule:rule('gate'),introducedAt:count}},
    obstacle:{fields:{rule:rule('obstacle'),introducedAt:count}},
    stage:{fields:{level:count,enemyIds:refs('enemy'),gateIds:refs('gate'),obstacleIds:refs('obstacle')}},
    facility:{fields:{effects:refs('effect'),growthId:ref('growth'),auto:frac,hp:frac}},
    growth:{fields:{maxLevel:count,perLevelMultiplier:ratio}},
  },
  rules:{
    effect:{'bullet-damage-multiplier':{levelEndpoints:pair,endpointLevels:{type:'array',min:2,max:2,items:num({count:true,min:1})}},'approach-slow':{range:q('M'),maxAbsX:q('M'),fraction:frac,max:frac}},
    behavior:{'walk-home':{}},
    gate:{multiply:{}},
    obstacle:{wall:{}}
  },
  // max-cleared-level is the legacy highest unlocked level (maxL) minus one.
  variables:{fact:{},metric:{'max-cleared-level':{fields:{},value:count}}}
};
