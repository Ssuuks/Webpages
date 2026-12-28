// C02 무리: 1회차 길을 빌린 2회차 레벨의 빈 구간을 약한 적의 큰 무리로 채운다(CD-BAL §3.27). Pure and seeded: same level, same hordes.
// Bodies are added and the plain ones already there lose some HP. Gates, crates, the hazards already there, bosses, specials and every id on the road stay as they are.
import {MAP_FOES,mapHpScale,seeded} from './map-types.js';

/** One rhythm per road tag. `every` = metres between hordes, `size` = bodies a horde aims for, `beat` = its size and HP step by step (the last horde
 *  before the boss is always the big one), `secs` = seconds of the expected squad's fire a horde holds near the boss. */
export const HORDE_PACE=Object.freeze({
  '':  Object.freeze({every:34,size:20,secs:1.8,beat:Object.freeze([.7,1,.8,1.7])}),
  rest:Object.freeze({every:44,size:16,secs:1.4,beat:Object.freeze([.8,1,1.5])}),
  hard:Object.freeze({every:30,size:18,secs:1.7,beat:Object.freeze([.7,1,1.6])}),
});
/** What walks among the plain bodies: `runners` = share of 질주병, `lead` = a special at the head of the horde, one per `per` bodies,
 *  `tough` = times the HP its kind has in the horde, so that it lives long enough to do what it does. */
export const HORDE_KINDS=Object.freeze({
  crowd:Object.freeze({runners:.1}),
  rush: Object.freeze({runners:.7}),
  guard:Object.freeze({runners:0,lead:'shield',per:8}),
  frost:Object.freeze({runners:.1,lead:'ice',per:11,tough:1.5}),
  leap: Object.freeze({runners:.1,lead:'leap',per:9,tough:1.8}),
  split:Object.freeze({runners:.1,lead:'split',per:10}),
  toxic:Object.freeze({runners:.1,lead:'toxic',per:11,tough:1.2}),
  blast:Object.freeze({runners:.2,lead:'bomb',per:11,tough:1.8}),
  fire: Object.freeze({runners:.1,lead:'firez',per:11,tough:1.5}),
});
/** Which hordes a region sends, dealt in turn; each stage starts one further on. */
export const REGION_HORDES=Object.freeze({
  'C02-P01':Object.freeze(['crowd','rush','guard']),
  'C02-P02':Object.freeze(['crowd','frost','rush','guard']),
  'C02-P03':Object.freeze(['crowd','leap','guard','split']),
  'C02-P04':Object.freeze(['crowd','toxic','rush','split']),
  'C02-P05':Object.freeze(['crowd','blast','rush','fire']),
  'C02-P06':Object.freeze(['rush','split','crowd','guard','blast']),
});
/** Added plain bodies are 무리 좀비: a bite costs a share of the squad. Walkers already on the road stay ordinary foes with `soft` of their HP. */
const MOB=Object.freeze({grunt:'mob',runner:'mob-runner'}),SOFT=.6;
/** The squad hordes are sized for: few upgrades at departure, and this share of the level's par at the boss. A better squad mows them down.
 *  HP starts at `ease` of its full weight and rises along the road, most of it near the boss, where the squad has grown or has not; size follows the troops, between the two ends of `many`. */
const SQUAD=Object.freeze({start:32,share:.55,fire:.8}),EASE=.08,MANY=Object.freeze({at:200,power:.95,min:.25,max:1.9,few:12}),LEAD_FROM=60;
/** A saw swings over one half of the road in front of every third horde, up to `most` on a road with those already there: a squad has to move while it mows. */
const SAW=Object.freeze({every:3,most:3,ahead:9,x:2.3,sway:2});
/** A horde is as wide as the squad can sweep (m, half width) and at most eight across. Bodies within `near` m already count towards its size. */
const HALF=4.2,ACROSS=8,ROW_GAP=1.5,NEAR=14,FIRST=38,CLEAR=6,q=v=>Math.round(v*1000)/1000,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),most=v=>Math.max(1,q(v));

/** Troops a run that takes the better cell each time has along the road, scaled so that it reaches the boss with `end`. */
export function troopWalk(level,start,end){
  const worth=(c,n)=>c.op==='add'?n+(c.v+c.cap)/2:c.op==='mul'?n*c.v:c.op==='div'?n/c.v:n;
  let n=start;
  const steps=level.rows.filter(r=>r.z<level.arenaZ).sort((a,b)=>a.z-b.z).map(r=>({z:r.z,n:n=Math.max(1,...r.cells.map(c=>worth(c,n)))}));
  // Growth multiplies, so the correction is a share of the way in logs: it keeps the start and the end.
  const k=Math.log(Math.max(1.1,end/start))/(Math.log(n/start)||1);
  return z=>{const s=steps.filter(x=>x.z<z).at(-1);return s?start*(s.n/start)**k:start;};
}
/** Stretches no horde may stand on: gate rows with room to pick a cell, props and road hazards. */
function occupied(level){
  const spans=[...level.rows.map(r=>[r.z-9,r.z+2]),...(level.props??[]).map(p=>[p.z-3,p.z+2]),...(level.divs??[]).map(d=>[d.z0-2,d.z1+2])];
  for(const k of ['saws','rocks','mines','fires','zones','flames'])for(const h of level[k]??[])if(Number.isFinite(h.z))spans.push([h.z-2,h.z+(h.len??0)+2]);
  return (a,b)=>spans.find(([x,y])=>a<y&&b>x);
}
/** 빈 구간마다 약한 적의 무리를 세운다. 이미 적이 있는 자리는 모자란 수만 채운다. */
export function addHordes(level,{turn=0,pace=HORDE_PACE[level.tag]??HORDE_PACE[''],kinds=REGION_HORDES[level.stageId.slice(0,7)]}={}){
  const g=seeded((level.seed^0x4f1d)>>>0),troops=troopWalk(level,SQUAD.start,level.par*SQUAD.share),taken=occupied(level),scale=mapHpScale(Math.min(150,Math.round(level.par/5)*5));
  const road=level.foes.filter(f=>f.z<level.arenaZ),added=[],slots=Math.max(2,Math.round((level.arenaZ-56)/pace.every)),step=(level.arenaZ-56)/slots;
  // A small squad needs its few guns to raise the first gates: nothing stands before the first row.
  const open=Math.min(...level.rows.map(r=>r.z));
  const saws=[...level.saws??[]];
  let id=level.nextId,end=0;
  for(let i=0;i<=slots;i++){
    if(FIRST+i*step<open)continue;
    const at=FIRST+i*step,n=troops(at),beat=i===slots?Math.max(...pace.beat):pace.beat[i%pace.beat.length],kind=HORDE_KINDS[kinds[(i+turn)%kinds.length]];
    const want=Math.max(MANY.few,Math.round(pace.size*beat*clamp((n/MANY.at)**MANY.power,MANY.min,MANY.max))),half=Math.min(HALF,1+.18*Math.sqrt(n)),wide=Math.max(3,Math.round(half/HALF*ACROSS)),cx=(g()*2-1)*(HALF-half);
    const depth=(Math.ceil(want/wide)-1)*ROW_GAP;
    let z=Math.max(end+8,at-depth/2),hit;
    for(let t=0;t<12&&(hit=taken(z,z+depth));t++)z=hit[1]+.1;
    if(hit||z+depth>level.arenaZ-CLEAR)continue;
    end=z+depth;
    const count=want-road.filter(f=>f.z>z-NEAR&&f.z<end+NEAR).length;
    if(i%SAW.every===SAW.every-1&&saws.length<SAW.most&&!taken(z-SAW.ahead-4,z-2)){
      const side=g()<.5?-1:1,x=side*SAW.x;
      saws.push({id:id++,z:q(z-SAW.ahead),x,xa:x-SAW.sway,xb:x+SAW.sway,spd:4.5,dir:side,w:1.1});
    }
    if(count<4)continue;
    // The specials stand in front, the rest fills the rows behind them.
    const leads=kind.lead&&n>=LEAD_FROM?Math.max(1,Math.round(count/kind.per)):0,runners=Math.round((count-leads)*kind.runners),list=Array.from({length:count},(_,j)=>j<leads?kind.lead:j<leads+runners?'runner':'grunt');
    const each=n*SQUAD.fire*pace.secs*beat*(EASE+(1-EASE)*(z/level.arenaZ)**3)*(count/want)/list.reduce((a,k)=>a+MAP_FOES[k].toughness,0),per=Math.ceil(count/Math.ceil(count/wide));
    list.forEach((key,j)=>{
      const f=MAP_FOES[key],row=Math.floor(j/per),m=Math.min(per,count-row*per),hp=most(each*f.toughness*(j<leads?kind.tough??1:1)/scale),x=cx+(m<2?0:-half+2*half*(j%per)/(m-1));
      added.push({id:id++,kind:f.elite?'grunt':key,...(f.elite?{elite:key}:{as:MOB[key]}),x:q(clamp(x+(g()-.5)*.7,-4.4,4.4)),z:q(z+row*ROW_GAP+(g()-.5)*.8),hp,max:hp,alive:true,awake:false,hitT:-9,cd:0,
        seed:Math.floor(g()*1000),r:f.r,spd:f.spd,home:.9,homeDist:24});
    });
  }
  const thin=f=>f.z<level.arenaZ&&!f.elite&&!f.as&&MOB[f.kind]?{...f,hp:most(f.hp*SOFT),max:most(f.max*SOFT)}:f;
  return {...level,saws,nextId:id,foes:[...level.foes.map(thin),...added].sort((a,b)=>a.z-b.z||a.id-b.id)};
}

/** 2장 길의 자폭 좀비: 사격을 피해 비켜 오다 마지막에 달려든다. 겉모습과 체력은 같다. */
export const dodgeBombs=level=>({...level,foes:level.foes.map(f=>f.elite==='bomb'?{...f,as:'bomb-dodge'}:f)});
