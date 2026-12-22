/* B11 탐색: node squad/tools/economy.mjs [--seeds 4] [--events exported.json]
   현행 지급 계약과 후반 동료 체험의 통제 시나리오. 실제 사용자 평균/전체 경제가 아님. */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { C, S, R, makeBot, play, parOf, starsOf } from './benchlib.mjs';
import { campaignParts, canLead, canSup, supLv, setLead } from '../assets/mates.js';
import { GUARD } from '../assets/guard.js';
import { DEF } from '../assets/defense.js';
import { SEND } from '../assets/send.js';
import { DECO } from '../assets/deco.js';
import { summarizeParts } from '../assets/playlog.js';

export const levelCost = (to) => Array.from({ length: to - 1 }, (_, i) => R.heroCost(i + 1)).reduce((a,b) => a+b,0);
export function baseline() {
  const campaign = [1,2].map(cycle => {
    const rows = Array.from({ length: 60 }, (_, i) => {
      const L = i + 1, p = { paid:true, won:true, cycle, L, prevStars:0 };
      return { L, first:campaignParts(p), repeat:campaignParts({...p,prevStars:1}), lost:campaignParts({...p,won:false}), duplicate:campaignParts({...p,paid:false}) };
    });
    return { cycle, rows, first:rows.reduce((sum,r)=>sum+r.first,0), repeat:rows.reduce((sum,r)=>sum+r.repeat,0) };
  });
  const joined = S.normalize({ maxL:54, stars:{}, mates:{ puppy:{ lv:1, star:1 } } });
  return {
    campaign, firstEndingGift:R.CALL.parts,
    supply:{ direct:GUARD.reward.parts, auto:DEF.reward.auto.parts, hire:DEF.reward.hire.parts, pack:R.CALL.pack, dispatch:{ parts:SEND.parts, p:SEND.pParts, duplicateDeco:SEND.pDeco }, festival:{ parts:DECO.festParts, every:DECO.festEvery }, endlessEgg:R.CALL.egg },
    consume:{ call:R.CALL.parts, unit:GUARD.unit.parts, promote:GUARD.promote.parts, gear:{ from:GUARD.gear.partsFrom, step:GUARD.gear.parts }, facility:DEF.facCost.map(x=>x.parts), repair:DEF.repair.parts, kit:DEF.kit.parts, flare:DEF.cons.flare.parts },
    puppy:{ joined:joined.mates.puppy, canLead:canLead(joined,'puppy'), hasSupportKit:canSup(joined,'puppy'), supportSlotNote:'합류는 2장 L15; 여기서는 비교를 위해 L54 저장에 미리 넣음', supportLv:supLv(joined,'puppy'), firstLeadCost:0, costs:Object.fromEntries([1,5,7,8,9].map(x=>[x,levelCost(x)])), starSignals:R.STAR_SIG.reduce((a,b)=>a+b,0), resonance10:Array.from({length:10},(_,i)=>R.resCost(i)).reduce((a,b)=>a+b,0) }
  };
}
// 동일 L54 기대 강화, 동일 봇 시드. 연속 5회 출격(패배하면 같은 레벨), 기존 대장 vs 새 대장.
// 코인 원천은 판 정산 + 신규 별만; 지원/방어/마을/추가 강화는 통제해 제외. 순경제 결론 불가.
export function experience(seed, id, heroLv) {
  const d = S.normalize({ maxL:54, stars:{}, mates:{ puppy:{ lv:1, star:1 } } });
  if (!setLead(d,id)) throw Error('mate unavailable: '+id);
  const E = C.expectAt(54,1), hero={ id, lv:heroLv }, start=C.START_N+2*E.start;
  let L=54, gross=0, wins=0;
  const starsBy={}, attempts=[];
  for(let i=1;i<=5;i++){
    const lv=C.prepareLevel(L,1);
    const r=play(lv,makeBot('sloppy0.1',C.hash('economy-experience',seed,i,L)>>>0),{start,fire:E.fire,hero},{keep:true});
    const won=!!r.won, stars=won?starsOf(parOf(lv,start,E.fire,hero),r.fin,lv):0;
    const income=C.coinsFor(lv,r.s,won,stars,10*E.coin)+Math.max(0,stars-(starsBy[L]||0))*20;
    gross+=income;
    attempts.push({ attempt:i,L,won,stars,income,gross,wins:wins+Number(won),netAfterInitialUpgrade:gross-(id==='puppy'?levelCost(heroLv):0),terminalPhase:r.s.phase });
    if(won){starsBy[L]=Math.max(starsBy[L]||0,stars);wins++;L++;}
  }
  return {seed,id,heroLv,initialUpgrade:id==='puppy'?levelCost(heroLv):0,checkpoints:attempts.filter(a=>[1,3,5].includes(a.attempt)),attempts};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=(name,def)=>{const i=process.argv.indexOf('--'+name);return i<0?def:process.argv[i+1]};
  const n=Number(arg('seeds',4));
  if(!Number.isInteger(n)||n<1||n>64)throw Error('seeds must be 1..64');
  const events=arg('events','');
  const runs=[];
  for(let seed=1;seed<=n;seed++)for(const [id,lv] of [['mungchi',5],['puppy',1],['puppy',5]])runs.push(experience(seed,id,lv));
  console.log(JSON.stringify({kind:'exploratory-controlled',baseline:baseline(),runs,observed:events?summarizeParts(JSON.parse(fs.readFileSync(events,'utf8'))):null},null,2));
}
