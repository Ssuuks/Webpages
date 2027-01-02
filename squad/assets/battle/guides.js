// In-battle guides: which rule to explain, when, and what to point at. Pure: reads the display state only.
// 보면 아는 것(×2, 벽 숫자, 톱날, 상자, 거구)은 여기에 넣지 않는다. 겪어 봐도 까닭을 알 수 없는 이 게임만의 규칙만 넣는다.
// 글은 '사실 — 할 일' 한 쌍이고 지금 엔진 규칙(catalog/battle-*.js, growth.js)과 맞아야 한다.
import {HEROES} from '../roster.js';
import {trainingCombatNotes} from '../training-guide.js';
import {battle as allies} from '../catalog/battle-allies.js';
import {ROAD} from './geometry.js';
import {canRecover} from './hud-status.js';
import {TROOP_PROMOTION_TRIAL,MAX_GROWTH_BONUS_PCT,growthPace,heroGrowthRole} from './growth.js';

/** 본 안내를 저장하는 열쇠의 앞머리. */
export const GUIDE_TIP='g:';
/** 다가오는 것은 이 거리(m) 안에서, 너무 붙기 전에 알린다. */
export const GUIDE_AHEAD=30,GUIDE_NEAR=4;
/** 들어가면 되돌릴 수 없는 길(갈림길 · 행운 길 · 미로)은 자리를 잡을 수 있게 더 일찍 알린다. */
export const GUIDE_ENTRY=45;
// 대포는 30m부터 발사할 수 있다. 첫 조우 때는 그 전에 피하는 법을 알려 준다.
export const CANNON_GUIDE_AHEAD=42;
/** 안내 사이 최소 시간(초). 급하지 않은 화면 숫자 안내(calm)는 더 띄우고 한 판에 몇 개만. 못 본 것은 다음 판에 나온다. */
export const GUIDE_GAP=1.5,CALM_GAP=8,HERO_WAIT=3,CALM_CLEAR=14,CALM_MAX=2,GUIDE_MAX=6;

const g=(head,text)=>Object.freeze({head,text});
/** 적: 화면에 처음 다가올 때. 열쇠는 적 id. */
export const FOE_GUIDES=Object.freeze({
  shield:g('방패 좀비','산탄총은 40% 덜 들어가요 — 소총과 저격수가 잘 뚫어요'),
  ice:g('얼음 좀비','쓰러지면 옆 좀비가 느려져요 — 방패처럼 단단해 산탄총은 덜 들어가요'),
  bomb:g('자폭 좀비','부대에 닿으면 터져요 — 먼저 쓰러뜨리면 옆 좀비만 다쳐요'),
  cart:g('수레 좀비','쓰러지면 그 자리에서 터져요 — 가까이 오기 전에 쏴요'),
  spit:g('독침 좀비','부대 자리로 독침을 쏴요 — 바닥에 표시가 뜨면 옆으로 비켜요'),
  toxic:g('오염 좀비','쓰러지면 독 웅덩이가 남아요 — 멀리서 잡고 웅덩이는 피해요'),
  mycelium:g('균사 좀비','닿으면 균사가 옮아요 — 3초 동안 병력이 더 줄어요. 닿기 전에 잡아요'),
  split:g('분열 좀비','쓰러지면 둘로 갈라져요 — 갈라지면 더 빨라요. 멀리 있을 때 잡아요'),
  firez:g('불 좀비','지나간 자리에 불이 남아요 — 쓰러진 자리도 타요. 비켜서 지나가요'),
  leap:g('도약 좀비','웅크렸다가 부대로 뛰어들어요 — 웅크리면 옆으로 비켜요'),
  healer:g('치유 좀비','옆 좀비의 체력을 채워요 — 먼저 잡아요'),
  thief:g('게이트 도둑','게이트 숫자를 빼앗아요 — 게이트에 닿기 전에 잡아요'),
  mole:g('땅굴 좀비','땅속으로 다가와요 — 흙이 들썩이면 옆으로 비켜요'),
  cannon:g('대포 좀비','멀리 서서 포탄을 쏴요 — 바닥에 표시가 뜬 자리에서 비켜요'),
  officer:g('지휘 좀비','옆 좀비를 더 빠르게 해요 — 먼저 잡아요'),
});
/** 길에 놓인 것. 열쇠는 화면 상태의 prop 종류. 벽 · 톱날 · 상자 · 철창은 보면 알 수 있어 뺀다. */
export const PROP_GUIDES=Object.freeze({
  door:g('장갑문','산탄총과 로켓병이 잘 뚫어요 — 소총과 저격수는 약해요'),
  shutter:g('셔터','3초마다 잠깐 열려요 — 열릴 때 지나가거나 쏴서 부숴요'),
  drum:g('폭발 드럼통','쏘면 터져 옆 좀비도 다쳐요 — 부대 가까이에서 터지면 병력도 잃어요'),
  roll:g('굴러오는 드럼통','부대 쪽으로 굴러와요 — 좀비 무리 속에 있을 때 쏘면 함께 터져요'),
  rock:g('낙석','표시가 뜬 자리에 떨어져요 — 가까이 가면 표시가 떠요. 밖으로 비켜요'),
  mine:g('지뢰','쏴도 없어지지 않아요 — 지뢰가 없는 빈틈으로 지나가요'),
  lucky:g('행운 상자','셋 중 하나만 열려요 — 병력을 잃는 꽝도 있어요'),
});
/** 길의 구간. 열쇠는 화면 상태의 목록 이름. */
export const ROAD_GUIDES=Object.freeze({
  winds:g('옆바람','바람이 옆으로 밀어요 — 반대쪽으로 끌어 버텨요'),
  flames:g('길 위의 불','1초에 병력 20%쯤을 잃어요 — 불이 없는 쪽으로 건너가요'),
  pads:g('가속 발판','밟으면 앞으로 빨라져요 — 오르기 전에 자리를 잡아요'),
});
/** 들어가면 되돌릴 수 없는 길. 본편의 갈림길은 양쪽 다 상자, 무한모드의 갈림길은 한쪽이 벽 · 장갑문 · 좀비 떼로 막히고 그 뒤에 보상이 있다. */
export const ENTRY_GUIDES=Object.freeze({
  'fork-crates':g('갈림길','체력이 큰 상자가 보상도 커요 — 들어가면 반대쪽으로 못 가요. 미리 골라요'),
  'fork-wall':g('막힌 갈림길','막힌 쪽 뒤에 보상이 있어요 — 못 뚫으면 부딪혀 병력을 잃어요. 들어가면 못 바꿔요'),
  'fork-horde':g('좀비 떼 갈림길','좀비 떼 뒤에 보상이 있어요 — 들어가면 못 바꿔요. 못 이길 것 같으면 반대쪽으로'),
  maze:g('칸막이 미로','초록 바닥에서만 옆 칸으로 가요 — 짧게 열리니 칸막이에 미리 붙어 있다가 건너요'),
  luck:g('행운 길','칸을 하나 골라 들어가요 — 들어가면 못 바꿔요. 셋 중 하나는 꽝, 병력을 잃어요'),
});
/** 갈림길의 종류. 배치기가 적어 둔 값만 본다(막은 것은 아직 화면에 안 나왔을 수 있다). */
const forkType=d=>d.kind==='horde'?'fork-horde':d.wall||d.kind==='door'?'fork-wall':'fork-crates';
const promo=TROOP_PROMOTION_TRIAL;
/** 화면 숫자 · 전투 규칙. */
export const RULE_GUIDES=Object.freeze({
  gate:g('사격 게이트','쏘는 동안 숫자가 올라가요 — 빨간 게이트도 0을 넘기면 병력을 얻어요'),
  stars:g('별 3개 기준','이기고 이만큼 남으면 별 3개 — 지금 병력이 기준을 넘으면 금색이 돼요'),
  promotion:g('새 병종 등장',`${promo[0].threshold}명을 처음 넘으면 나와요 — ${promo.slice(1).map(x=>x.threshold).join('명 · ')}명에서도 나와요. 그때 잠깐 본대 화력이 올라요`),
  recovery:g('되살릴 병력','지금 되살릴 수 있는 인원이에요 — 의무병과 회복 효과가 채워요. 게이트에서 잃은 병력은 빠져요'),
  peak:g('구간 최고 병력','특수병은 이 숫자만큼 세게 쏴요 — 지금 병력을 잃어도 특수병 화력은 그대로예요'),
  'boss-warn':g('보스 공격 예고','가득 차는 순간 피해가 들어와요 — 다 차기 전에 밖으로 비켜요'),
  'boss-push':g('보스가 밀고 있어요','붙어 있으면 병력이 줄어요 — 100%까지 쏘면 뒤로 밀려나요'),
  'boss-open':g('보스의 빈틈','지금 피해가 1.5배 이상이에요 — 이 표시가 떠 있는 동안 정면에서 쏴요'),
});
const kits=new Map(allies.filter(x=>x.namespace==='bhero').map(x=>[x.id,x.data]));
const GROWS=Object.freeze({attack:'적을 처치할수록 강해져요',defense:'앞으로 나아갈수록 강해져요',operations:'병력이 많을수록 강해져요'});
/**
 * 대장의 성장. 공통 규칙(전투 중에 강해진다)은 처음 한 번, 그 뒤에는 새 성장 유형일 때만 멈춘다.
 * 이미 아는 유형이면 brief: 멈추지 않는 한 줄. 본편과 무한모드는 문턱이 달라, 다른 쪽에서 배운 유형이면 moved로 새 기준을 한 번 알린다. 문턱과 폭은 모드별 성장 속도표에서 읽는다.
 */
export function heroGrowthGuide(id,kind,{first=false,brief=false,moved=false}={}){
  const role=heroGrowthRole('bhero:'+id),p=growthPace(kind),name=HEROES[id]?.name;
  if(!role||!name)return null;
  if(brief)return Object.freeze({text:`${name} · ${GROWS[role]}`,brief:true});
  const step=role==='attack'?`${p.kills}마리마다`:`${p.mm/1000}m마다`,crowd=kits.get('bhero:'+id)?.crowd;
  const how=role==='operations'?'병력을 잃으면 기본 공격도 약해져요'+(crowd?`\n크게 불리면 최대 +${crowd.bonusPct}%까지 더 세져요`:'')
    :`${step} 기본 공격 +${p.pct}%\n최대 +${MAX_GROWTH_BONUS_PCT}%. 출격마다 새로 쌓여요`;
  if(moved&&role!=='operations')return g(`${kind==='endless'?'침식 수색':'본편'}의 성장 기준`,`강해지는 기준이 달라요 — ${name}: ${how}`);
  return first?g('대장의 성장',`대장은 전투 중에 강해져요 — ${name}: ${GROWS[role]}\n${how}`):g(`${name} · 새로운 성장`,`${GROWS[role]} — ${how}`);
}
/** 대장 스킬. 쓰는 법은 첫 대장에서 한 번만 멈춰 알리고, 다음 대장부터는 효과만 한 줄(brief). 효과 글은 훈련소와 같은 원본을 쓴다. */
export function heroSkillGuide(id,level,{manual=true,brief=false,mode='attack'}={}){
  const n=HEROES[id]&&trainingCombatNotes(id,level,1,mode);if(!n?.skill)return null;
  if(brief)return Object.freeze({text:`${n.skillName} · ${n.leadSummary}`,brief:true});
  return g('대장 스킬',`대장마다 스킬이 하나 있어요 — ${n.skillName}: ${n.leadSummary}\n${manual?'얼굴을 눌러 써요. ‘수동’을 누르면 자동으로 바뀌어요.':'지금은 자동이라 알아서 써요'}`);
}

const world=(x,z,w,h)=>({x,z,w,h}),gateAfter=(c,n)=>c.op==='mul'?n*c.v:n+c.v;
// 오른쪽 위 칸에서 설명하는 줄만 짚는다(hud-status.js가 만드는 줄).
// 부대 옆 병력 숫자는 캔버스에 그려져 고를 요소가 없다. 화면이 렌더러에서 자리를 받는다.
export const SQUAD_COUNT='@squad-count';
const GROWTH_ROW='#hudLiveStatus .live-hud-growth-source,#hudLiveStatus .live-hud-growth-bonus';
export const GROWTH_AT=Object.freeze({attack:'#hudKills,'+GROWTH_ROW,defense:'#hudDistance,'+GROWTH_ROW,operations:SQUAD_COUNT}),PEAK_ROW='#hudLiveStatus .live-hud-growth>span:first-child';
// 칸막이가 시작하는 입구 전체를 짚는다. 안쪽 초록 바닥은 앞 게이트에 가려 안 보인다.
const laneAt=l=>world(0,l.z0+4,2*ROAD,2.2);
const hud=selector=>({hud:selector});
/**
 * 지금 보여 줄 안내 하나, 없으면 null.
 * `ctx`: seen(id) 이미 봤는지, since 마지막 안내 뒤 지난 전투 시간(초), count 이 판에서 띄운 안내 수, calm 이 판에서 띄운 화면 숫자 안내 수,
 * manual 대장 스킬 수동, shown(selector) 그 HUD 줄이 지금 보이는지.
 * 돌려주는 brief = 멈추지 않고 짧은 알림으로. also = 함께 배운 것으로 적을 열쇠(공통 규칙 · 유형).
 * at = 짚어 줄 곳: 길 위의 자리 {x,z,w,h} 또는 HUD {hud}. open = 짚을 곳이 넓을 때: 어둡게 하지 않고 글만 그쪽 끝에 둔다.
 */
export function nextGuide(s,{seen,since=Infinity,count=0,calm=0,manual=true,shown=()=>true}){
  if(!s||!['run','arena'].includes(s.phase))return null;
  const q=s.squad,out=[];
  const add=(id,guide,at,near=0,extra)=>{if(guide&&!seen(id))out.push({id,...guide,at,near,...extra});};
  if(s.phase==='run'){
    const near=z=>z-q.z,ahead=z=>near(z)>GUIDE_NEAR&&near(z)<GUIDE_AHEAD;
    // 0을 넘길 수 없는 빨간 칸(거의 안 오르는 위기 칸)으로는 가르치지 않는다.
    for(const r of s.rows??[]){
      if(r.done||!ahead(r.z))continue;
      // 짚은 칸은 고르라는 말로 읽힌다. 오르는 칸이 여럿이면 지금 병력이 더 많이 남는 칸을 짚는다(최고점은 알려 주지 않는다).
      const c=r.cells.filter(x=>x.step>0&&x.v<x.cap&&x.cap>0&&(x.op==='add'||x.op==='mul')).sort((a,b)=>gateAfter(b,q.n)-gateAfter(a,q.n))[0];
      if(c)add('gate',RULE_GUIDES.gate,world((c.x0+c.x1)/2,r.z,c.x1-c.x0,2.6),near(r.z));
    }
    for(const f of s.foes??[]){
      const z=f.lpZ??f.z, x=f.lpX??f.x, kind=f.elite??f.kind, cannon=kind==='cannon', dist=near(z);
      if(!f.alive||!Object.hasOwn(FOE_GUIDES,kind)||dist<=GUIDE_NEAR||dist>=(cannon?CANNON_GUIDE_AHEAD:GUIDE_AHEAD))continue;
      // 다른 안내가 많았거나 방금 나왔어도 첫 포격 전에 딱 한 번 알려 준다.
      add('foe-'+kind,FOE_GUIDES[kind],cannon&&f.id!==undefined?{...world(x,z,2.4,2.6),foeId:f.id}:world(x,z,2.4,2.6),dist,cannon?{must:1,open:'bottom'}:undefined);
    }
    for(const p of s.props??[]){
      // 셋 중 하나만 열리는 묶음만 행운 상자로 설명한다. 미로의 상자는 저마다 열리고, 행운 길은 입구에서 이미 알렸다.
      const lucky=p.reward?.type==='lucky';
      if(lucky&&(!(p.reward.grouped||p.reward.group)||(s.lanes??[]).some(l=>l.k==='luck'&&p.z>=l.z0&&p.z<=l.z1)))continue;
      const kind=lucky?'lucky':p.kind;
      if(p.alive&&!p.passed&&ahead(p.z)&&Object.hasOwn(PROP_GUIDES,kind))add('road-'+kind,PROP_GUIDES[kind],world((p.x0+p.x1)/2,p.z,Math.max(2,p.x1-p.x0),2.2),near(p.z));
    }
    for(const w of s.winds??[])if(ahead(w.z))add('road-winds',ROAD_GUIDES.winds,null,near(w.z),{open:'bottom'});
    for(const f of s.flames??[])if(f.road&&ahead(f.z-f.len/2))add('road-flames',ROAD_GUIDES.flames,world(f.x,f.z,f.w,1),near(f.z));
    const entry=z=>near(z)>GUIDE_NEAR&&near(z)<GUIDE_ENTRY,must={must:2};
    for(const d of s.divs??[])if(entry(d.z0)){const type=forkType(d);add('road-'+type,ENTRY_GUIDES[type],world(d.risk?d.risk*2.5:0,d.z0+6,d.risk?4.4:3,2),near(d.z0),must);}
    for(const l of s.lanes??[])if(entry(l.z0)&&!(l.k==='luck'&&s.endless?.relics?.includes('lucky')))add('road-'+l.k,ENTRY_GUIDES[l.k],laneAt(l),near(l.z0),must);
    for(const p of s.pads??[])if(ahead(p.z))add('road-pads',ROAD_GUIDES.pads,world((p.x0+p.x1)/2,p.z+p.len/2,p.x1-p.x0,1),near(p.z));
  }else if(s.boss&&!s.boss.dead){
    const b=s.boss,near=hud('#hudBossNear');
    if(b.rest>0)add('boss-open',RULE_GUIDES['boss-open'],near);
    else if(b.push)add('boss-push',RULE_GUIDES['boss-push'],near);
    // 길을 가로지르는 큰 예고가 반쯤 차서 눈에 보일 때 멈춘다. 닫은 뒤에도 비켜날 시간이 남는다.
    else if((s.newTelegraphs??[]).some(t=>{const left=(t.judgeAt??t.at)-s.t;return t.source==='boss'&&t.shape==='line'&&left>.6&&left<1;}))
      add('boss-warn',RULE_GUIDES['boss-warn'],null,0,{open:'top'});
  }
  // 스킬, 첫 포격, 되돌릴 수 없는 길은 수 제한에 밀리지 않는다: 놓치면 모른 채 지나간다.
  const h=s.hero,full=count>=GUIDE_MAX;
  // 첫 포격과 되돌릴 수 없는 길은 직전 안내와의 간격도 기다리지 않는다. 입구 안내가 더 우선이다.
  if(full||since<GUIDE_GAP)out.splice(0,out.length,...out.filter(x=>x.must));
  const priority=(a,b)=>(b.must||0)-(a.must||0)||a.near-b.near;
  if(since<GUIDE_GAP)return out.sort(priority)[0]??null;
  // 자동은 준비되자마자 써 버리므로 차기 조금 전에 알린다.
  if(h?.id&&!(h.act>0)&&!(h.cd>0)&&h.charge>=(manual?1:.85)&&!seen('skill-'+h.id))
    add('skill-'+h.id,heroSkillGuide(h.id,h.lv,{manual,brief:seen('skill'),mode:s.raid?'defense':'attack'}),hud('#skillBtn'),GUIDE_AHEAD,{also:['skill']});
  // 되돌릴 수 없는 길이 먼저다. 더 가까운 좀비 안내에 밀리면 자리를 잡을 거리가 없어진다.
  if(out.length)return out.sort(priority)[0];
  if(full)return null;

  // 급하지 않은 것: 앞이 비었을 때 하나씩. 한 판에 몰아서 설명하지 않는다.
  if(s.phase!=='run'||calm>=CALM_MAX||since<HERO_WAIT)return null;
  if((s.foes??[]).some(f=>f.alive&&Math.abs(f.z-q.z)<CALM_CLEAR))return null;
  const say=(id,guide,selector,when,also)=>{if(when&&shown(selector))add(id,guide,hud(selector),0,{calm:true,...(also?{also}:{})});};
  const gr=s.growth,armed=(q.sp??[]).some(u=>u.k!=='medic');
  // 대장이 무엇으로 강해지는지는 그 대장과 처음 나온 전투의 초반에. 알아야 그렇게 움직인다.
  // 처치 · 전진 문턱은 본편과 무한모드가 다르다. 유형을 배운 표시를 모드마다 따로 적어, 새 모드에서 새 기준을 한 번 더 알린다.
  if(h?.id&&gr?.role){
    const mode=s.endless?'endless':'campaign',type=m=>'grow-'+gr.role+(gr.role==='operations'?'':'-'+m),known=seen(type(mode));
    const moved=!known&&seen(type(mode==='endless'?'campaign':'endless')),id=known?'grow-'+h.id:type(mode);
    if(!seen(id))say(id,heroGrowthGuide(h.id,mode,{first:!seen('grow'),brief:known,moved}),GROWTH_AT[gr.role],true,known?undefined:['grow','grow-'+h.id]);
  }
  if(since>=CALM_GAP){
    say('promotion',RULE_GUIDES.promotion,'#hud',!!s.troopPromotionCue&&!(s.timedMods??[]).some(m=>m.promotion));
    say('recovery',RULE_GUIDES.recovery,'#hudRecovery',q.pool>=3&&canRecover(q));
    say('peak',RULE_GUIDES.peak,PEAK_ROW,armed&&gr?.segmentPeak>0&&q.n<gr.segmentPeak*.85);
    say('stars',RULE_GUIDES.stars,'#hudGoal',!s.raid&&s.L>1);
  }
  const pick=out[0];
  if(pick?.id==='promotion')pick.at=null;
  return pick??null;
}
