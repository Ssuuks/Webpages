// C02 무리: 1회차 길을 빌린 2회차 레벨의 빈 구간을 약한 적의 큰 무리로 채운다(CD-BAL §3.27). Pure and seeded: same level, same hordes.
// Bodies are added and the plain ones already there lose some HP. Gates, crates, the hazards already there, bosses, specials and every id on the road stay as they are.
import {MAP_FOES,mapHpScale,placeRoadTrap,seeded} from './map-types.js';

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
  cart: Object.freeze({runners:.2,lead:'cart',per:14}),
  spores:Object.freeze({runners:.15,lead:'mycelium',per:12}),
  fire: Object.freeze({runners:.1,lead:'firez',per:11,tough:1.5}),
});
// 지역마다 선두와 함정을 함께 고른다. 같은 지역에서도 이웃한 길의 대응 순서가 달라진다.
export const REGION_HORDES=Object.freeze({
  'C02-P01':['guard','rush','leap','blast','guard','crowd'],
  'C02-P02':['frost','rush','guard','frost','leap','crowd'],
  'C02-P03':['spores','leap','split','rush','toxic','crowd'],
  'C02-P04':['fire','rush','toxic','guard','split','crowd'],
  'C02-P05':['blast','cart','rush','guard','fire','crowd'],
  'C02-P06':['split','leap','rush','blast','guard','crowd'],
});
/** What else walks in the crowd: a player who has finished chapter one has met them all, and its last stages were three tenths specials while a horde had one
 *  in ten (사용자 2026-12-29: "더 많고 더 다양한적!"). Two kinds a horde, turned along the road. 도약 and 자폭 stay leads: their warnings need room. */
export const REGION_MIX=Object.freeze({
  'C02-P01':['toxic','brute','shield','split'],
  'C02-P02':['ice','brute','split','shield'],
  'C02-P03':['mycelium','toxic','split','brute'],
  'C02-P04':['firez','toxic','shield','split'],
  'C02-P05':['cart','firez','brute','shield'],
  'C02-P06':['split','ice','cart','toxic'],
});
const MIXED=.16,PUDDLE=Object.freeze({toxic:2,firez:2,brute:1}); // PUDDLE: at most this many in a horde of those that leave something burning on the road, and one brute, which alone holds a gate
// These inherited routes already have heavy pressure before their boss.
// Keep one ambush wave, rather than stacking the same burst on every cycle.
const SINGLE_AMBUSH=new Set([12,18,42,61,62,67,72,89]);
// These have their own saws, rocks or fires all along, and a squad with few upgrades lost its last way through when more came on top.
const OWN_TRAPS=new Set([42,55,61,87,62]),DENSE=new Set([61,87]); // DENSE: lighter leads as well, so that the low-growth path stays
const REGION_TRAPS={
  'C02-P01':['mine','rock','wind'],
  'C02-P02':['rock','wind','mine'],
  'C02-P03':['wind','mine','rock'],
  'C02-P04':['fire','rock','mine'],
  'C02-P05':['mine','fire','rock'],
  'C02-P06':['wind','fire','mine','rock'],
};
// 예상 병력에 따른 선두 체력 하한. 특정 무리의 선두만 버티게 하고 일반 적은 계속 쓸려 나간다.
const LEAD_HP={shield:.36,leap:.55,bomb:.65,cart:.42,split:.2,firez:.27,ice:.26,toxic:.24,mycelium:.38};
// 첫 세 판은 플레이 비교 기준으로 같은 무리와 같은 함정 위치를 쓴다.
const PASS=Object.freeze({
  'C02-P01:1':{kinds:['guard','leap','rush'],trap:'mine'},
  'C02-P01:2':{kinds:['blast','guard','rush','blast'],trap:'rock'},
  'C02-P01:6':{kinds:['leap','guard','blast','rush'],trap:'mine'},
});
/** Added plain bodies are 무리 좀비: a bite costs a share of the squad. Walkers already on the road stay ordinary foes with `soft` of their HP. */
const MOB=Object.freeze({grunt:'mob',runner:'mob-runner'}),SOFT=.6;
/** The squad hordes are sized for: few upgrades at departure, and this share of the level's par at the boss. A better squad mows them down.
 *  Size follows the troops, between the two ends of `many`. */
const SQUAD=Object.freeze({start:32,share:.55,fire:.8}),MANY=Object.freeze({at:200,power:.95,min:.25,max:1.9,few:12});
/** A saw swings over one half of the road in front of every third horde, up to `most` on a road with those already there: a squad has to move while it mows. */
const SAW=Object.freeze({every:3,most:3,ahead:9,x:2.3,sway:2});
/** A horde is as wide as the squad can sweep (m, half width) and at most eight across. Bodies within `near` m already count towards its size. */
const HALF=4.2,ACROSS=8,ROW_GAP=1.5,NEAR=14,CLEAR=6,q=v=>Math.round(v*1000)/1000,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),most=v=>Math.max(1,q(v));

/** Horde HP where a squad that has just come into chapter two (level 15-17 of 20) still loses too many on the road: same bodies, sooner down.
 *  Count and gates stay. Fitted by bots, CD-BAL §3.37. */
const ENTRY_SOFT=Object.freeze({14:.85,20:.6});
/** 게이트 앞을 막는 무리(사용자 2026-12-29: "적들이 게이트 앞에 있어야하는데 앞에서 물리치고 게이트 강화하고"). Each gate row has a horde in
 *  front of it, `back` m short of the row; nobody stands in the first `after` m behind a row, where the gate hides a horde until the squad is through.
 *  Between two rows there is one about every `every` m, `apart` m from the next. HP starts at `ease` of its full weight and rises along the road. `hold` = times the HP on the first and the last stage of the chapter, `special` and `lead` = times that for a special and for the one in front, `grown` = how it follows the size of the squad
 *  (사용자 2026-12-29: "표준강화에서도 적의 체력이 너무 약하다 그래도 몇초는 맞아줘야하는데"): at 표준 a special stands .3-.8 s under fire and the hard ones over one, where all dropped at the first bullets. The squad and a horde close 24 m in 1.6 s, so no body can stand longer than that. `size` = its share of the bodies an even spread would have; `runners` more of it are 질주병;
 *  `share` = this level's part of the bodies and their HP, fitted so that a squad reaches the boss with what the stage was made for;
 *  `press` = that part again behind the last big gate (level.peakZ, c02-growth.js), where a horde is sized for the full squad: fewer bodies there,
 *  and `firm` = times their HP, so that they stand as long under the doubled fire as the ones before the gate. */
const GUARD=Object.freeze({press:.52,firm:1.85,grown:.25,lead:3.6,special:4.4,back:10.5,after:22,every:34,apart:8,open:36,size:1,runners:.15,loose:2.4,hold:Object.freeze([1.8,1.8]),ease:.5,share:Object.freeze({1:1.87,2:0.52,5:1.38,6:0.78,9:0.81,10:1.88,11:0.85,12:0.82,14:2.15,15:1.2,16:1.05,17:0.96,18:1.14,20:1.84,21:0.84,22:0.85,23:0.36,24:0.86,25:1.65,26:0.85,27:0.87,29:0.68,30:0.69,31:0.72,32:0.82,33:0.84,34:0.67,35:0.72,36:1.15,37:0.94,38:0.7,39:0.95,40:0.67,41:1.38,42:0.83,43:0.87,44:0.92,45:1.5,46:0.68,47:1,49:0.98,50:0.88,51:0.62,52:0.94,53:0.95,54:0.72,55:1.31,56:1.3,57:0.63,58:0.21,60:0.92,61:0.59,62:0.59,63:1.03,64:1.13,65:0.69,67:0.6,68:0.79,69:0.95,70:0.63,71:0.75,72:0.73,73:0.75,74:0.43,75:0.78,76:1.35,77:0.65,79:0.65,80:1.27,81:0.79,82:0.52,84:1.25,85:1.54,86:0.76,87:0.73,88:0.95,89:0.85,90:1.33})});
/** Where the hordes stand: the end of each, and how far back it may reach. */
function guardPosts(level){
  const rows=[...new Set(level.rows.map(r=>r.z))].filter(z=>z<level.arenaZ).sort((a,b)=>a-b),posts=[];
  [...rows.slice(1),null].forEach((row,i)=>{
    const from=rows[i]+GUARD.after,to=row===null?level.arenaZ-CLEAR:row-GUARD.back;
    if(to-from<6)return;
    const n=Math.max(1,Math.round((to-from)/GUARD.every+.1));
    for(let k=1;k<=n;k++)posts.push({end:from+(to-from)*k/n,from:k===1?from:from+(to-from)*(k-1)/n+GUARD.apart});
  });
  // A few plain ones in front of the first gate as well: the start squad is small, and ten seconds of empty road are no start.
  if(rows[0]-GUARD.back-GUARD.open>8)posts.unshift({end:rows[0]-GUARD.back,from:GUARD.open,first:true});
  return posts;
}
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
  for(const k of ['saws','rocks','mines','fires','zones','flames','winds','pads'])for(const h of level[k]??[])if(Number.isFinite(h.z))spans.push([h.z-2,h.z+(h.len??0)+2]);
  return (a,b)=>spans.find(([x,y])=>a<y&&b>x);
}
// 원래 있던 장애물과 게이트를 피해 무리 사이에 한 구간씩 놓는다.
// 각 후보는 길의 절반 또는 지뢰 틈으로 통과할 수 있다. 바람은 다른 위험물 전에 끝난다.
function regionTraps(level,turn){
  if(OWN_TRAPS.has(level.L))return level;
  const order=REGION_TRAPS[level.stageId.slice(0,7)],g=seeded(level.seed^0x731a);
  const open=Math.min(...level.rows.map(r=>r.z)),limit=level.tag==='rest'||SINGLE_AMBUSH.has(level.L)?1:2;
  const out={...level};
  for(const key of ['mines','rocks','winds','fires'])out[key]=[...level[key]??[]];
  const placed=[];
  for(let i=0;i<order.length&&placed.length<limit;i++){
    const kind=order[(turn+i)%order.length],len={mine:0,rock:12,wind:16,fire:6}[kind];
    const taken=occupied(out),choices=[];
    for(let z=open+20;z+len<level.arenaZ-26;z+=2){
      if(taken(z-7,z+len+7)||placed.some(p=>Math.abs(z-p)<75))continue;
      if(level.foes.some(f=>f.z>z-2&&f.z<z+len+2))continue;
      choices.push(z);
    }
    if(!choices.length)continue;
    const z=choices[Math.floor(g()*choices.length)],side=g()<.5?-1:1;
    if(kind==='wind')out.winds.push({z,len,v:side*3});
    else if(kind==='fire')out.fires.push({z,len,w:4.4,x:side*2.6});
    else placeRoadTrap(out,kind,z,g);
    placed.push(z);
  }
  return out;
}

/** 게이트 앞마다 무리를 세운다. 이미 적이 있는 자리는 모자란 수만 채운다. */
export function addHordes(level,{turn=0,pace=HORDE_PACE[level.tag]??HORDE_PACE[''],kinds=PASS[level.stageId]?.kinds??REGION_HORDES[level.stageId.slice(0,7)]}={}){
  const g=seeded((level.seed^0x4f1d)>>>0),troops=troopWalk(level,SQUAD.start,level.par*SQUAD.share),taken=occupied(level),scale=mapHpScale(Math.min(150,Math.round(level.par/5)*5));
  const road=level.foes.filter(f=>f.z<level.arenaZ),added=[],slots=Math.max(2,Math.round((level.arenaZ-56)/pace.every));
  const pass=PASS[level.stageId];
  const dense=DENSE.has(level.L);
  if(dense)kinds=['rush','split','crowd','guard','blast'];
  const pressure=pass?1:level.tag==='rest'?.32:level.tag==='hard'?.58:.68;
  const saws=[...level.saws??[]],blocked=occupied({...level,rows:[]});
  let traps;const bodies=[];
  let id=level.nextId,end=0,ambushes=0;
  const hold=(level.par/400)**GUARD.grown*(GUARD.hold[0]+(GUARD.hold[1]-GUARD.hold[0])*(level.L-1)/89),part=GUARD.share[level.L]??1,soft=ENTRY_SOFT[level.L]??1;
  const guard=guardPosts(level),shift=guard[0].first?1:0,last=guard.length-1,even=(slots+1)/(guard.length-shift); // even: size and HP of a horde do not depend on how many there are
  for(let p=0;p<=last;p++){
    const i=p-shift,first=i<0,at=guard[p].end,n=troops(at),beat=first?pace.beat[0]:p===last?Math.max(...pace.beat):pace.beat[i%pace.beat.length],kind0=first?HORDE_KINDS.crowd:HORDE_KINDS[kinds[(i+turn)%kinds.length]];
    const ambush=kind0.lead==='leap'||kind0.lead==='bomb';
    const kind=SINGLE_AMBUSH.has(level.L)&&ambush&&ambushes>=1?HORDE_KINDS.guard:kind0;
    const full=at>(level.peakZ??Infinity),press=part*(full?GUARD.press:1);
    let want=Math.max(MANY.few,Math.round(press*GUARD.size*even*pace.size*beat*clamp((n/MANY.at)**MANY.power,MANY.min,MANY.max)));
    const half=Math.min(HALF,1+.18*Math.sqrt(n)),wide=Math.max(3,Math.round(half/HALF*ACROSS)),cx=(g()*2-1)*(HALF-half);
    // Back from the gate, past whatever lies there; a horde that finds no room comes with fewer.
    const from=Math.max(guard[p].from,end+(end?GUARD.apart:0));
    let z=0,depth=0;
    for(want=Math.min(want,wide*(1+Math.floor((at-from)/ROW_GAP)));want>=4;want=Math.floor(want*.6)){
      let hit;
      depth=(Math.ceil(want/wide)-1)*ROW_GAP;z=at-depth;
      for(let t=0;t<12&&(hit=blocked(z,z+depth));t++)z=hit[0]-depth-.1;
      if(!hit&&z>=from)break;
    }
    if(want<4)continue;
    const previous=end;
    end=z+depth;
    const count=want-road.filter(f=>f.z>z-NEAR&&f.z<end+NEAR).length;
    if(i%SAW.every===SAW.every-1&&saws.length<SAW.most&&!taken(z-SAW.ahead-4,z-2)){
      const side=g()<.5?-1:1,x=side*SAW.x;
      const length=pass?.trap==='rock'?12:0,start=z-SAW.ahead-length;
      if(pass&&!traps&&start>previous+4&&!taken(start-4,z-2)){
        traps={mines:[...level.mines??[]],rocks:[...level.rocks??[]]};
        placeRoadTrap(traps,pass.trap,start,seeded(level.seed));
      }else saws.push({id:id++,z:q(z-SAW.ahead),x,xa:x-SAW.sway,xb:x+SAW.sway,spd:4.5,dir:side,w:1.1});
    }
    if(count<4)continue;
    // The specials stand in front, the rest fills the rows behind them.
    const ready=dense?n>=60:i>1;
    if(SINGLE_AMBUSH.has(level.L)&&ready&&count>0&&ambush&&kind===kind0)ambushes++; // 첫 무리는 일반 적으로 둔다.
    const paired=!dense&&(pass||level.tag!=='rest')&&(kind.lead==='leap'||kind.lead==='bomb');
    const leads=kind.lead&&ready?Math.max(paired?2:1,Math.round(count/kind.per)):0;
    const runners=Math.round((count-leads)*Math.min(1,kind.runners+GUARD.runners)),pool=REGION_MIX[level.stageId.slice(0,7)],mixed=ready?Math.round((count-leads)*MIXED):0;
    // Runners first, then the walkers with the others spread among them.
    const list=Array.from({length:count},(_,j)=>j<leads?kind.lead:j<leads+runners?'runner':'grunt'),rest=count-leads-runners;
    const left={...PUDDLE,...(kind.lead in PUDDLE?{[kind.lead]:0}:{})},put=Math.min(mixed,rest);
    for(let k=0;k<put;k++){
      const two=[pool[(i+turn+k%2)%pool.length],pool[(i+turn+1+k%2)%pool.length],pool[(i+turn+2)%pool.length]],key=two.find(x=>x!==kind.lead&&(left[x]??1)>0);
      if(!key)break;
      if(key in left)left[key]--;
      list[leads+runners+Math.floor((k+.5)*rest/put)]=key;
    }
    const each=press*(full?GUARD.firm:1)*hold*even*n*SQUAD.fire*pace.secs*beat*(GUARD.ease+(1-GUARD.ease)*Math.min(1,z/(level.peakZ??level.arenaZ)))*(count/want)/list.reduce((a,k)=>a+MAP_FOES[k].toughness,0),per=Math.ceil(count/Math.ceil(count/wide));
    list.forEach((key,j)=>{
      const f=MAP_FOES[key],row=Math.floor(j/per),m=Math.min(per,count-row*per);
      const front=!dense&&j<leads;if(!j)bodies.push([z,soft*each/scale]);
      const weight=front?Math.max(each*GUARD.lead,n*LEAD_HP[key]*pressure*GUARD.lead):f.elite?each*GUARD.special:each;
      const hp=most(soft*weight*f.toughness*(j<leads?kind.tough??1:1)/scale);
      // 선두가 첫 줄 왼쪽에 몰리지 않게 길 양쪽으로 펼친다. 방패가 하나면 중앙에 둔다.
      const x=front?(leads===1?0:-3.6+7.2*j/(leads-1))
        :cx+(m<2?0:-half+2*half*(j%per)/(m-1));
      added.push({id:id++,kind:f.elite?'grunt':key,...(f.elite?{elite:key}:MOB[key]?{as:MOB[key]}:{}),x:q(clamp(x+(g()-.5)*.7,-4.4,4.4)),z:q(z+row*ROW_GAP+(g()-.5)*(f.elite?.8:GUARD.loose)),hp,max:hp,alive:true,awake:false,hitT:-9,cd:0,
        seed:Math.floor(g()*1000),r:f.r,spd:f.spd,home:.9,homeDist:24});
    });
  }
  // The donor's own road foes stand up as long as the horde nearest to them does, and its walkers bite like horde bodies.
  const near=z=>bodies.reduce((a,b)=>!a||Math.abs(b[0]-z)<Math.abs(a[0]-z)?b:a,null)?.[1]??0;
  const thin=f=>{
    if(f.z>=level.arenaZ||f.as)return f;
    const key=f.elite??f.kind,hp=most(Math.max(f.hp*(MOB[key]?SOFT:1),near(f.z)*(MAP_FOES[key]?.toughness??1)));
    return {...f,...(MOB[key]?{as:MOB[key]}:{}),hp,max:hp};
  };
  const filled={...level,...traps,saws,nextId:id,foes:[...level.foes.map(thin),...added].sort((a,b)=>a.z-b.z||a.id-b.id)};
  return pass?filled:regionTraps(filled,turn);
}

/** 2장 길의 자폭 좀비: 사격을 피해 비켜 오다 마지막에 달려든다. 겉모습과 체력은 같다. */
export const dodgeBombs=level=>({...level,foes:level.foes.map(f=>f.elite==='bomb'?{...f,as:'bomb-dodge'}:f)});
