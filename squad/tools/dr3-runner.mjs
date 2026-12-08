import fs from 'node:fs';
import * as C from '../assets/core.js';
import {getDefenseLayout,getFacilityResultStats,FACILITY_IDS} from '../assets/facilities.js';
import {play} from './benchlib.mjs';
import {makeBot} from '../tests/bots.mjs';
import {autoCalc,autoDefend,syncDefense,hurtLess} from '../assets/defense.js';
import {claimDirectRaidSettlement,winRaid,loseRaid,raidRecord} from '../assets/guard.js';
export const config=JSON.parse(fs.readFileSync(new URL('./dr3-config.json',import.meta.url),'utf8'));
export function compare(c,k,n=config.combat.newExploration.n,seed0=config.combat.newExploration.seedStart,ids=FACILITY_IDS,level=1){const row=C.raidRow(c,k),lv=C.buildRaid(k,c),layout=getDefenseLayout({fort:{fac:Object.fromEntries(ids.map(id=>[id,level]))}}),out=[];for(let i=0;i<n;i++)for(const trial of [false,true]){const s=C.newRaid({...row,c,k,lead:{id:'mungchi'},fixedFront:true,...(trial?{facilities:layout,facilityConfig:config.combat.effectCandidates}:{})});const r=play(lv,makeBot('sloppy0.1',seed0+i),{},{state:s,max:Math.ceil((lv.arenaZ/lv.speed+60)/C.DT)});out.push({seed:seed0+i,trial,won:r.won,t:r.t,fin:r.fin,stats:getFacilityResultStats(s),damage:s.stats.dmg});}return out;}
export const trialAuto=(d,c,k,pick={})=>autoCalc(d,c,k,pick,config.combat.effectCandidates);
export const trialAutoDefend=(d,pick={},rnd=Math.random)=>autoDefend(d,pick,rnd,config.combat.effectCandidates);
export const trialSyncDefense=d=>syncDefense(d,config.combat.effectCandidates);
export function settleTrialDirect(d,s,id,startN,rnd=Math.random){if(!['won','lost'].includes(s.phase)||!claimDirectRaidSettlement(d,s.raid.c,s.raid.k,id))return {ok:false};return {ok:true,won:s.phase==='won',...(s.phase==='won'?winRaid(d,s.raid.c,s.raid.k,raidRecord(s,startN),rnd):loseRaid(d,hurtLess(d)))};}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){const [c=1,k=6,n=config.combat.newExploration.n]=process.argv.slice(2).map(Number);console.log(JSON.stringify(compare(c,k,n)));}
