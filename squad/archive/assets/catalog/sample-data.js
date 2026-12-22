// Source-derived representative subset; not a complete release catalog or runtime integration.
// Source anchors are legacy symbols (fixed product oracle and K01 main documented in handoff).
import { compileCatalog } from '../../../assets/catalog/compile.js';
import { sampleContracts } from './sample-schema.js';
const d=(namespace,key,source,data)=>({namespace,id:namespace+':'+key,source,data});
const q=(value,unit)=>({value,unit});
export function representativeDefinitions() {
  return [
    d('actor','mungchi','roster.js#HEROES.mungchi',{kitIds:['skill:mungchi-horn'],unlock:{kind:'compare',metric:{kind:'max-cleared-level'},op:'gte',value:1}}),
    d('skill','mungchi-horn','roster.js#HEROES.mungchi.skill',{cooldown:q(16,'Sec'),duration:q(5,'Sec'),effects:['effect:horn-bullet-damage']}),
    d('effect','horn-bullet-damage','roster.js#HEROES.mungchi.num.dmg',{rule:{kind:'bullet-damage-multiplier',levelEndpoints:[1.12,1.25],endpointLevels:[1,5]}}),
    d('enemy','grunt','core.js#FOE_BASE.grunt/foesUpdate',{behavior:{kind:'walk-home'},radius:q(.42,'M'),speed:q(3.2,'MPerSec'),home:q(.9,'MPerSec'),homeDist:q(24,'M')}),
    d('gate','mul','core.js#UNLOCK/applyOp',{rule:{kind:'multiply'},introducedAt:2}),
    d('obstacle','wall','core.js#UNLOCK/wallProp',{rule:{kind:'wall'},introducedAt:3}),
    // Availability subset, NOT an authored encounter layout. G01 retains seed generation.
    d('stage','campaign-3','core.js#UNLOCK/buildLevel',{level:3,enemyIds:['enemy:grunt'],gateIds:['gate:mul'],obstacleIds:['obstacle:wall']}),
    d('facility','lamp','facilities.js#FACILITY_TRIAL.lamp',{effects:['effect:lamp-slow'],growthId:'growth:lamp',auto:.035,hp:.1}),
    d('effect','lamp-slow','facilities.js#facilityMoveRate',{rule:{kind:'approach-slow',range:q(12,'M'),maxAbsX:q(5,'M'),fraction:.2,max:.45}}),
    d('growth','lamp','facilities.js#level/facilityMoveRate',{maxLevel:3,perLevelMultiplier:.2}),
  ];
}
export function createRepresentativeCatalog() {
  return compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:representativeDefinitions()},sampleContracts);
}
