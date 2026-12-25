// In-battle guides: which rule to explain, when, and what to point at. Pure: reads the display state only.
// 보면 아는 것(×2, 벽 숫자, 톱날, 상자, 거구)은 여기에 넣지 않는다. 겪어 봐도 까닭을 알 수 없는 이 게임만의 규칙만 넣는다.
// 글은 '사실 — 할 일' 한 쌍이고 지금 엔진 규칙(catalog/battle-*.js, growth.js)과 맞아야 한다.
import {TROOP_PROMOTION_TRIAL,growthPace} from './growth.js';

/** 본 안내를 저장하는 열쇠의 앞머리. */
export const GUIDE_TIP='g:';
/** 다가오는 것은 이 거리(m) 안에서, 너무 붙기 전에 알린다. */
export const GUIDE_AHEAD=30,GUIDE_NEAR=4;
/** 안내 사이 최소 시간(초). 급하지 않은 화면 숫자 안내(calm)는 더 띄우고 한 판에 몇 개만. 못 본 것은 다음 판에 나온다. */
export const GUIDE_GAP=1.5,CALM_GAP=8,CALM_CLEAR=14,CALM_MAX=2,GUIDE_MAX=6;

const g=(head,text)=>Object.freeze({head,text});
/** 적: 화면에 처음 다가올 때. 열쇠는 적 id. */
export const FOE_GUIDES=Object.freeze({
  shield:g('방패 좀비','산탄총은 30% 덜 들어가요 — 소총과 저격수가 잘 뚫어요'),
  ice:g('얼음 좀비','산탄총은 30% 덜 들어가요 — 쓰러지면 옆 좀비가 잠깐 느려져요'),
  bomb:g('자폭 좀비','부대에 닿으면 터져요 — 먼저 쏘아 잡으면 옆 좀비만 다쳐요'),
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
  door:g('장갑문','산탄총과 로켓병이 잘 뚫어요 — 피해 1.5배예요. 저격수는 절반만 들어가요'),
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
  divs:g('갈림길','들어가면 못 바꿔요 — 체력이 큰 상자가 보상도 커요'),
  pads:g('가속 발판','밟으면 앞으로 빨라져요 — 오르기 전에 자리를 잡아요'),
});
const promo=TROOP_PROMOTION_TRIAL;
/** 화면 숫자 · 전투 규칙. */
export const RULE_GUIDES=Object.freeze({
  gate:g('사격 게이트','쏘는 동안 숫자가 올라가요 — 빨간 게이트도 0을 넘기면 병력을 얻어요'),
  skill:g('대장 스킬 준비!','얼굴을 누르면 스킬을 써요 — 위의 ‘수동’을 누르면 알아서 써요'),
  stars:g('별 3개 기준','이기고 이만큼 남으면 별 3개 — 지금 병력이 기준을 넘으면 금색이 돼요'),
  promotion:g('새 병종 등장',`${promo[0].threshold}명을 처음 넘으면 나와요 — ${promo.slice(1).map(x=>x.threshold).join('명 · ')}명에서도 나와요. 그때 잠깐 본대 화력이 올라요`),
  recovery:g('되살릴 병력','지금 되살릴 수 있는 인원이에요 — 의무병과 회복 효과가 채워요. 게이트에서 잃은 병력은 빠져요'),
  peak:g('구간 최고 병력','특수병은 이 숫자만큼 세게 쏴요 — 지금 병력을 잃어도 특수병 화력은 그대로예요'),
  'boss-warn':g('보스 공격 예고','가득 차는 순간 피해가 들어와요 — 다 차기 전에 밖으로 비켜요'),
  'boss-push':g('보스가 밀고 있어요','붙어 있으면 병력이 줄어요 — 100%까지 쏘면 뒤로 밀려나요'),
  'boss-open':g('보스의 빈틈','지금 피해가 1.5배 이상이에요 — 이 표시가 떠 있는 동안 정면에서 쏴요'),
});
const NAMED=Object.freeze({attack:'공격형',defense:'방어형',operations:'운영형'});
/** 대장 성장 안내: 문턱과 폭은 모드별 성장 속도표에서 읽는다. */
export function growthGuide(role,kind){
  const p=growthPace(kind),more=`대장 기본 공격이 ${p.pct}%씩, 최대 +100%까지 올라요`;
  if(role==='attack')return g(`${NAMED[role]} 대장의 성장`,`적 ${p.kills}마리마다 더 세져요 — ${more}`);
  if(role==='defense')return g(`${NAMED[role]} 대장의 성장`,`${p.mm/1000}m 나아갈 때마다 세져요 — ${more}`);
  return g(`${NAMED.operations} 대장의 성장`,'병력이 많을수록 더 세져요 — 대장 기본 공격이 지금 병력을 따라가요');
}

const world=(x,z,w,h)=>({x,z,w,h});
// 오른쪽 위 칸에서 설명하는 줄만 짚는다(hud-status.js가 만드는 줄).
export const GROWTH_ROW='#hudLiveStatus .live-hud-growth-source,#hudLiveStatus .live-hud-growth-bonus',PEAK_ROW='#hudLiveStatus .live-hud-growth>span:first-child';
const hud=selector=>({hud:selector});
/**
 * 지금 보여 줄 안내 하나, 없으면 null.
 * `ctx`: seen(id) 이미 봤는지, since 마지막 안내 뒤 지난 전투 시간(초), count 이 판에서 띄운 안내 수, calm 이 판에서 띄운 화면 숫자 안내 수,
 * manual 대장 스킬 수동, shown(selector) 그 HUD 줄이 지금 보이는지.
 * 돌려주는 at = 짚어 줄 곳: 길 위의 자리 {x,z,w,h} 또는 HUD {hud}. open = 짚을 곳이 넓을 때: 어둡게 하지 않고 글만 그쪽 끝에 둔다.
 */
export function nextGuide(s,{seen,since=Infinity,count=0,calm=0,manual=true,shown=()=>true}){
  if(!s||!['run','arena'].includes(s.phase)||since<GUIDE_GAP||count>=GUIDE_MAX)return null;
  const q=s.squad,out=[];
  const add=(id,guide,at,near=0,extra)=>{if(guide&&!seen(id))out.push({id,...guide,at,near,...extra});};
  if(s.phase==='run'){
    const near=z=>z-q.z,ahead=z=>near(z)>GUIDE_NEAR&&near(z)<GUIDE_AHEAD;
    for(const r of s.rows??[]){
      if(r.done||!ahead(r.z))continue;
      const c=r.cells.find(x=>x.step>0&&x.v<x.cap&&(x.op==='add'||x.op==='mul'));
      if(c)add('gate',RULE_GUIDES.gate,world((c.x0+c.x1)/2,r.z,c.x1-c.x0,2.6),near(r.z));
    }
    for(const f of s.foes??[])if(f.alive&&ahead(f.z)&&Object.hasOwn(FOE_GUIDES,f.elite??f.kind))
      add('foe-'+(f.elite??f.kind),FOE_GUIDES[f.elite??f.kind],world(f.x,f.z,2.4,2.6),near(f.z));
    for(const p of s.props??[]){
      const kind=p.reward?.type==='lucky'?'lucky':p.kind;
      if(p.alive&&!p.passed&&ahead(p.z)&&Object.hasOwn(PROP_GUIDES,kind))add('road-'+kind,PROP_GUIDES[kind],world((p.x0+p.x1)/2,p.z,Math.max(2,p.x1-p.x0),2.2),near(p.z));
    }
    for(const w of s.winds??[])if(ahead(w.z))add('road-winds',ROAD_GUIDES.winds,null,near(w.z),{open:'bottom'});
    for(const f of s.flames??[])if(f.road&&ahead(f.z-f.len/2))add('road-flames',ROAD_GUIDES.flames,world(f.x,f.z,f.w,1),near(f.z));
    for(const d of s.divs??[])if(ahead(d.z0))add('road-divs',ROAD_GUIDES.divs,world(0,d.z0+6,3,2),near(d.z0));
    for(const p of s.pads??[])if(ahead(p.z))add('road-pads',ROAD_GUIDES.pads,world((p.x0+p.x1)/2,p.z+p.len/2,p.x1-p.x0,1),near(p.z));
  }else if(s.boss&&!s.boss.dead){
    const b=s.boss,near=hud('#hudBossNear');
    if(b.rest>0)add('boss-open',RULE_GUIDES['boss-open'],near);
    else if(b.push)add('boss-push',RULE_GUIDES['boss-push'],near);
    // 길을 가로지르는 큰 예고가 반쯤 차서 눈에 보일 때 멈춘다. 닫은 뒤에도 비켜날 시간이 남는다.
    else if((s.newTelegraphs??[]).some(t=>{const left=(t.judgeAt??t.at)-s.t;return t.source==='boss'&&t.shape==='line'&&left>.6&&left<1;}))
      add('boss-warn',RULE_GUIDES['boss-warn'],null,0,{open:'top'});
  }
  const h=s.hero;
  if(manual&&h&&h.charge>=1&&!(h.act>0)&&!(h.cd>0))add('skill',RULE_GUIDES.skill,hud('#skillBtn'),GUIDE_AHEAD);
  if(out.length)return out.sort((a,b)=>a.near-b.near)[0];

  // 화면 숫자: 앞이 비었을 때 하나씩. 한 판에 몰아서 설명하지 않는다.
  if(s.phase!=='run'||calm>=CALM_MAX||since<CALM_GAP)return null;
  if((s.foes??[]).some(f=>f.alive&&Math.abs(f.z-q.z)<CALM_CLEAR))return null;
  const say=(id,guide,selector,when)=>{if(when&&shown(selector))add(id,guide,hud(selector),0,{calm:true});};
  const gr=s.growth,armed=(q.sp??[]).some(u=>u.k!=='medic');
  say('promotion',RULE_GUIDES.promotion,'#hud',!!s.troopPromotionCue&&!(s.timedMods??[]).some(m=>m.promotion));
  if(gr?.bonusPct>0&&gr.role)say('growth-'+gr.role,growthGuide(gr.role,s.endless?'endless':'campaign'),GROWTH_ROW,true);
  say('recovery',RULE_GUIDES.recovery,'#hudRecovery',q.pool>=3&&(q.autoRecoveryRate>0||(q.sp??[]).some(u=>u.k==='medic')));
  say('peak',RULE_GUIDES.peak,PEAK_ROW,armed&&gr?.segmentPeak>0&&q.n<gr.segmentPeak*.85);
  say('stars',RULE_GUIDES.stars,'#hudGoal',s.L>1);
  const pick=out[0];
  if(pick?.id==='promotion')pick.at=null;
  return pick??null;
}
