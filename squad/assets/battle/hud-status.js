// Shared read-only HUD presentation; never queries or advances the battle session.
import {BOSS_PAT,HEROES,UNITS,PETS,AMMO,GUNS} from '../roster.js';
import {patName} from '../chronicle.js';
import {ICONS} from '../pix/art.js';
import {bossPatternStates} from './campaign-view.js';
import {heroBasicStats,statFormat,powerFormat} from '../training-guide.js';

const EFFECTS={
  'attack.mul':['화력 강화','gun'],'attack.speed':['공격 속도 강화','fx_rapid'],
  'heal.periodic':['지속 회복','medic'],'heal.mul':['회복량 강화','heart'],
  'loss.reduce':['피해 감소','shield'],'loss.contact':['충돌 손실 감소','shield'],
  'loss.evade':['피해 회피','shield'],'loss.revive':['병력 복귀','medic'],
  'death.guard':['특수병 보호','shield'],'gain.mul':['얻는 병력 증가','men'],
  'gate.reduce':['게이트 손실 감소','shield'],'gate.bonus':['게이트 보너스','men'],
  'attack.rider':['추가 공격','gun'],'attack.profile':['공격 방식 변화','gun'],
  'facility.attack':['시설 화력 강화','gun'],'facility.dur':['시설이 더 튼튼해짐','shield'],
  'kit.charge':['스킬 충전 강화','star'],'kit.duration':['스킬 지속 강화','star'],
  'support.amp':['지원 효과 강화','star'],'field.cross':['통과 보너스','star'],
  'foe.move':['적 이동 속도 변화','star'],'boss.rate':['보스 공격 속도 변화','star']
};
const GROWTH_CAUSE={operations:'병력 성장',attack:'처치 성장',defense:'진군 성장'};
const ROLES={body:'본대',special:'특수병',hero:'대장',support:'지원'};
const TARGETS=id=>{const k=id.slice(id.indexOf(':')+1);return id.startsWith('bspecial:')?UNITS[k]?.name:id.startsWith('bhero:')?HEROES[k]?.name:id.startsWith('bsupport:')?PETS[k]?.name:undefined;};
const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
// 서식기는 한 번만 만든다(toLocaleString은 부를 때마다 새로 만든다 — 같은 ECMA-402 서식이라 글자는 같다)
const NUM0=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:0});
const RATE=new Intl.NumberFormat('ko-KR',{minimumFractionDigits:1,maximumFractionDigits:1});
// '처치 44' -> 이름은 작게, 값은 크게. 글자는 그대로 이어져 읽힌다.
const setPair=(el,text)=>{
  if(el.dataset.pair===text)return;el.dataset.pair=text;
  const cut=text.search(/Lv\d|[+−\d—]/),value=document.createElement('b');
  value.textContent=cut<0?'':text.slice(cut);el.replaceChildren(cut<0?text:text.slice(0,cut),value);
};
// 왼쪽 칸은 한 줄만: 등장 이름은 길 위 큰 글자가 이미 알리고, 여럿에게 걸린 효과는 대상 나열을 뺀다.
const shortEffect=label=>label.replace(/^.* · /,'');
const number=n=>NUM0.format(Math.max(0,n));
// Render individual real modifier values; don't add or multiply independent effects in the HUD.
const MULTIPLIER_WORDS={
  'attack.mul':'화력','attack.speed':'공격 속도','heal.mul':'회복량','gain.mul':'증원 병력',
  'facility.attack':'시설 화력','facility.dur':'시설 내구도','kit.charge':'스킬 충전',
  'kit.duration':'스킬 지속','support.amp':'지원 효과','foe.move':'적 이동속도','boss.rate':'보스 공격 속도'
};
const signedPct=v=>`${v<0?'−':'+'}${statFormat.format(Math.abs(v)*100)}%`;
function effectDescription(e,fallback){
  const v=e.value;if(!Number.isFinite(v))return fallback;
  if(MULTIPLIER_WORDS[e.kind])return `${MULTIPLIER_WORDS[e.kind]} ${signedPct(v-1)}`;
  if(e.kind==='loss.reduce')return `피해 −${statFormat.format(v*100)}%`;
  if(e.kind==='loss.contact')return `충돌 손실 −${statFormat.format(v*100)}%`;
  if(e.kind==='gate.reduce')return `게이트 손실 −${statFormat.format(v*100)}%`;
  if(e.kind==='loss.evade')return `피해 회피 ${statFormat.format(v*100)}%`;
  if(e.kind==='heal.periodic')return e.of==='segmentPeak'?`구간 최고 병력 ${powerFormat.format(v*100)}%/초 회복`:e.of==='lost'?`손실 병력 ${statFormat.format(v*100)}%/초 회복`:`초당 ${statFormat.format(v)}명 회복`;
  if(e.kind==='gate.bonus')return e.of==='gain'?`게이트 증원 ${signedPct(v)}`:`게이트 증원 +${statFormat.format(v)}명`;
  return fallback;
}
// Committed results only: this is presentation, not a reward calculator.
export function battleRewardNoticeModel(e, displayLevel = n => n) {
  if (e?.t === 'spUp' && UNITS[e.k] && Number.isFinite(e.lv))
    return {kind:'upgrade',text:`${UNITS[e.k].name} Lv${displayLevel(e.lv)} 강화!`};
  if (e?.t === 'crate' && e.type === 'lucky' && Number.isInteger(e.size) && e.size >= 0 && e.size <= 3) {
    const terms=[];
    if(Number.isSafeInteger(e.troops)&&e.troops!==0)terms.push(`병력 ${e.troops>0?'+':'−'}${number(Math.abs(e.troops))}`);
    if(Number.isSafeInteger(e.rank)&&e.rank>0)terms.push(`무기 ${e.rank}단계`);
    if(Number.isSafeInteger(e.stars)&&e.stars>0)terms.push(`무기 ★${e.stars}`);
    if(AMMO[e.ammo])terms.push(`${AMMO[e.ammo].name}${Number.isFinite(e.ammoLevel)?' Lv'+displayLevel(e.ammoLevel):' 강화'}`);
    if(GUNS[e.gun])terms.push(`${GUNS[e.gun].name}${Number.isFinite(e.gunLevel)?' Lv'+displayLevel(e.gunLevel):' 강화'}`);
    if(Number.isSafeInteger(e.coin)&&e.coin>0)terms.push(`코인 +${number(e.coin)}`);
    const grade=['꽝! 독가스','행운 소!','행운 중!','행운 대!'][e.size];
    const text=grade+' · '+(terms.length?terms.join(' · '):'변화 없음');
    return {kind:e.size===0?'bad':'lucky',text};
  }
  return null;
}
// A notice earns its visible reading time. The pause/choice/guide/intro
// overlays suspend it instead of letting a result expire out of sight.
export function mountBattleRewardNotice(root, seconds = 2.8) {
  let scope=null, active=null, queue=[];
  const reset=()=>{scope=null;active=null;queue=[];root.hidden=true;};
  const adopt=screen=>{if(screen!==scope){reset();scope=screen;}};
  return {
    reset,
    push(screen, item) {
      if(!screen || !item)return;
      adopt(screen);
      const next={...item,left:seconds};
      if(!active)active=next;
      else if(queue.length<24)queue.push(next);
    },
    update(screen,dt,visible,keep) {
      if(!keep||!screen){reset();return;}
      adopt(screen);
      if(!visible){root.hidden=true;return;}
      if(active&&!root.hidden)active.left-=Math.max(0,dt);
      if(!active||active.left<=0)active=queue.shift()??null;
      root.hidden=!active;
      if(active){setText(root,active.text);root.dataset.kind=active.kind;}
    },
  };
}

// Actual current auto recovery capacity (periodic regeneration + auto heal pulses).
// Round down; a positive rate below display precision still means recovery is active.
const rateText=n=>{const tenths=Math.floor(Math.max(0,n)*10+1e-9);return n>0&&tenths===0?'<0.1명/초':RATE.format(tenths/10)+'명/초';};
const live=s=>s&&['run','arena','offer'].includes(s.phase);
export function growthStatusModel(s){
  const g=live(s)&&s.growth;
  if(!g)return null;
  const primary=g.role==='operations'?'병력 '+number(s.squad.n)+'명'
    :g.role==='attack'?'처치 '+number(g.eligibleKills)
    :g.role==='defense'?'진군 '+number(Math.floor(g.distanceMm/1000))+'m':'';
  // Operations' basic DPS is 0.20 × current troops (before level/cards/temporary
  // modifiers), not a capped step bonus. Compare to the actual segment start.
  // Click has a separate crowd bonus; keep its real capped bonus display intact.
  const troopBased=g.role==='operations'&&s.hero?.id!=='click'&&Number.isFinite(g.segmentStart)&&g.segmentStart>0;
  const bonus=troopBased?signedPct(s.squad.n/g.segmentStart-1):
    (g.role==='attack'||g.role==='defense'||g.role==='operations'&&g.bonusPct>0)?(g.capped?'최대 +':'+')+g.bonusPct+'%':'';
  return {primary,peak:'구간 최고 '+number(g.segmentPeak)+'명',bonus,troopBased,flash:s.growthFlashUntil>s.t};
}

export function leaderStatusModel(s){
  if(!live(s))return null;
  const h=s.hero;
  const hasLeader=Number.isInteger(h?.lv)&&h.lv>0;
  const g=s.growth;
  const value=n=>Number.isFinite(n)?number(Math.floor(n)):'—';
  return {level:hasLeader?`Lv${h.lv}`:null, primary:hasLeader?(g?.role??null):null,
    troops:`병력 ${value(s.squad?.n)}`, kills:`처치 ${value(g?.eligibleKills??s.stats?.kills)}`,
    distance:`거리 ${value(g?g.distanceMm/1000:s.squad?.z)}m`};
}

// Only the permanent level's base-attack increase: no in-run growth or temporary modifiers.
export function leaderLevelEffect(hero){
  if(!Number.isInteger(hero?.lv)||hero.lv<2)return '';
  const base=heroBasicStats(hero.id,1),current=heroBasicStats(hero.id,hero.lv);
  if(!(base?.power>0)||!Number.isFinite(current?.power))return '';
  const pct=(current.power/base.power-1)*100;
  return pct>=0.05?`기본 공격 +${statFormat.format(pct)}%`:'';
}

export function hudStatusModel(s){
  const active=live(s),pool=active&&Number.isFinite(s.squad?.pool)?s.squad.pool:0;
  const raw=s?.squad?.autoRecoveryRate??s?.squad?.recoveryRate;
  const rate=pool>0&&Number.isFinite(raw)?Math.max(0,raw):0;
  const medic=pool>0&&(s.squad.sp??[]).some(u=>u.k==='medic');
  const effects=[];
  if(active)for(const m of s.timedMods??[]){
    if(!(m.left>0)||!Number.isFinite(m.left))continue;
    for(const [i,e] of (m.effects??[]).entries()){
      const def=EFFECTS[e.kind];if(!def)continue;
      const names=e.targetIds?.length?e.targetIds.map(id=>TARGETS(id)??ROLES[e.src?.[0]]??''): (e.src??[]).map(k=>ROLES[k]??'');
      const target=[...new Set(names.filter(Boolean))].join('·');
      effects.push({key:JSON.stringify([m.mod,m.owner,m.src,i]),label:m.promotion?`${m.promotion.name} 등장! · 본대 화력 +${m.promotion.pct}%`:(target?target+' ':'')+effectDescription(e,def[0]),icon:def[1],left:Math.ceil(m.left*10-(m.promotion?1e-8:0))/10});
    }
  }
  return {active,pool,rate,medic,effects};
}
function dot(name,icon){if(!Object.hasOwn(ICONS,name))return null;try{const el=icon?.(name,3);if(el){el.classList.add('live-hud-dot');el.setAttribute('aria-hidden','true');return el;}}catch{}return null;}
/* slots(제품 전투 화면): 구간 최고와 전투 중 기본 공격 증가는 root(오른쪽), 효과·영웅·처치·거리는 각자 자리로 보낸다.
   없으면(Test Lab) 예전 한 묶음 그대로 쓴다. */
export function mountLiveStatus(root,icon,portrait,slots){
  root.classList.add('live-hud-status');
  const recovery=document.createElement('div');recovery.className='live-hud-recovery';
  const medical=dot('medic',icon);if(medical)recovery.append(medical);
  const pool=document.createElement('strong'),rate=document.createElement('span');pool.dataset.liveHud='pool';rate.dataset.liveHud='rate';
  recovery.append(pool,rate);
  const effects=slots?.effects??document.createElement('div');effects.className='live-hud-effects';effects.dataset.liveHud='effects';
  const growth=document.createElement('div');growth.className='live-hud-growth';growth.hidden=true;
  const level=portrait?.id==='skillFace' ? document.createElement('span') : null;
  const levelEffect=level?document.createElement('span'):null;
  if(level){level.className='live-hud-leader-lv';level.hidden=true;levelEffect.className='live-hud-level-effect';levelEffect.hidden=true;if(!slots){portrait.after(level);portrait.after(levelEffect);}}
  const bonus=document.createElement('span'),peak=document.createElement('span'),source=document.createElement('span');
  bonus.className='live-hud-growth-bonus';source.className='live-hud-growth-source';source.hidden=true;
  const chips=['operations','attack','defense'].map(role=>{
    const el=document.createElement('span');el.dataset.growthRole=role;return el;
  });
  if(slots){
    root.classList.add('live-hud-side');
    growth.append(peak,source,bonus);root.replaceChildren(growth);
    slots.hero.replaceChildren(...[level,levelEffect].filter(Boolean));
  }else{
    growth.append(...chips,peak,bonus);root.replaceChildren(recovery,effects,growth);
  }
  const effectHeading=slots?document.createElement('span'):null;
  if(effectHeading){effectHeading.className='live-hud-effect-heading';effectHeading.textContent='일시 강화';}
  const spans=new Map();   // 효과마다 처음 본 남은 시간 = 막대의 가득 찬 길이
  let key='',levelKey='';
  return (s,skillIntro=false)=>{
    const v=hudStatusModel(s);root.hidden=!v.active;
    // Hide only this row while the renderer actually displays a skill cut-in.
    // Keep updating the model so the latest values reappear on the first frame after it.
    root.classList.toggle('live-hud-skill-intro',!!skillIntro);
    if(!slots){setText(pool,'되살릴 병력 '+number(v.pool)+'명');rate.hidden=!(v.rate>0);setText(rate,v.rate>0?rateText(v.rate):'');}
    const g=growthStatusModel(s);
    const leader=leaderStatusModel(s);
    growth.hidden=!leader;
    if(level){
      level.hidden=!leader?.level;if(leader?.level){if(slots)setPair(level,[HEROES[s.hero.id]?.name,leader.level].filter(Boolean).join(' '));else setText(level,leader.level);}
      const nextLevel=leader?.level?`${s.hero.id}:${s.hero.lv}`:'';
      if(nextLevel!==levelKey){
        levelKey=nextLevel;
        const label=nextLevel?leaderLevelEffect(s.hero):'';
        if(slots)setPair(levelEffect,label.replace('기본 공격 ','기본 공격력 '));else setText(levelEffect,label);levelEffect.hidden=!label;
      }
    }
    const peakText=Number.isFinite(s?.growth?.segmentPeak)?g?.peak:'';
    if(!slots)setText(peak,peakText??'');peak.hidden=!peakText;
    const flash=Boolean(g?.flash&&!skillIntro);
    growth.classList.toggle('growth-highlight',flash);
    portrait?.classList.toggle('growth-highlight',flash);
    if(slots){
      // 영웅 레벨의 고정 효과는 위쪽, 전투 중 기본 공격 피해 증가는 성장 이름 아래에 둔다.
      const cause=g?.bonus?(g.troopBased?'병력 비례 · 구간 시작 대비':GROWTH_CAUSE[leader?.primary]):null,lead=!!cause;
      bonus.title=g?.troopBased?'구간 시작 병력 대비 기본 공격 피해 변화 (대장 레벨·강화·별도 보너스 제외)':'이번 전투에서 성장으로 추가되는 대장 기본 공격 피해';
      setPair(bonus,lead?(g.troopBased?'기본 피해 ':'추가 피해 ')+g.bonus.replace('최대 ',''):'');bonus.hidden=!lead;
      setText(source,lead?cause+(g.bonus.startsWith('최대')?' · 최대':''):'');source.hidden=!lead;
      bonus.classList.toggle('growth-max',lead&&g.bonus.startsWith('최대'));
      if(peakText)setPair(peak,g.peak.replace(/명$/,''));
      growth.hidden=!peakText&&!lead;
      slots.hero.hidden=!leader?.level;
      slots.hero.classList.toggle('growth-highlight',false);
      setPair(slots.kills,leader?.kills??'');slots.kills.hidden=!leader;
      slots.kills.classList.toggle('growth-linked',!!lead&&leader.primary==='attack');
      slots.distance.classList.toggle('growth-linked',!!lead&&leader.primary==='defense');
      setText(slots.distance,leader&&!s.raid?leader.distance.replace('거리 ',''):'');   // 방어전은 제자리라 거리가 없다
    }else if(leader){
      [leader.troops,leader.kills,leader.distance].forEach((value,i)=>{
        const el=chips[i];setText(el,value);
        el.classList.toggle('growth-linked',el.dataset.growthRole===leader.primary);
      });
      setText(bonus,g?.bonus??'');bonus.hidden=!g?.bonus;
      // The bonus reads next to the number it grows from, so a wrapped row never leaves a lone percent.
      const linked=chips.find(el=>el.dataset.growthRole===leader.primary);
      if(linked&&linked.nextSibling!==bonus)linked.after(bonus);
    }
    effects.hidden=!v.effects.length;
    if(slots){
      for(const k of spans.keys())if(!v.effects.some(e=>e.key===k))spans.delete(k);
      for(const e of v.effects)spans.set(e.key,Math.max(spans.get(e.key)??0,e.left));
    }
    const next=JSON.stringify(v.effects);if(key===next)return;key=next;
    const existing=new Map([...effects.children].map(el=>[el.dataset.key,el]));
    const children=v.effects.map(e=>{
      let el=existing.get(e.key);if(!el){el=document.createElement('span');el.className='live-hud-effect';el.dataset.key=e.key;const img=dot(e.icon,icon);if(img)el.append(img);const label=document.createElement('span');el.append(label);if(slots){const value=document.createElement('b'),track=document.createElement('i'),time=document.createElement('b');value.className='live-hud-effect-value';track.className='live-hud-effect-track';time.className='live-hud-effect-time';el.append(value,track,time);}}
      if(slots){
        const time=el.lastElementChild,label=el.querySelector(':scope > span'),value=el.querySelector('.live-hud-effect-value');
        const desc=shortEffect(e.label).replace('특수병·대장','특수·대장').replace('공격 속도','공속'),suffix=desc.match(/\s([+−-]?\d[\d.,]*%)$/);
        setText(label,suffix?desc.slice(0,suffix.index):desc);setText(value,suffix?suffix[1]:'');value.hidden=!suffix;
        el.title=e.label;setText(time,Math.ceil(e.left)+'초');
        el.style.setProperty('--left',(e.left/spans.get(e.key)).toFixed(3));
      }else setText(el.lastElementChild,e.label+' · '+e.left.toFixed(1)+'초');
      return el;
    });
    if(effectHeading&&children.length)children.unshift(effectHeading);
    if(children.length!==effects.children.length||children.some((el,i)=>effects.children[i]!==el))effects.replaceChildren(...children);
  };
}
/** 부대 아래 되살릴 병력과 현재 자동 회복량(명/초). 인원 없으면 숨긴다. */
export function recoveryHudModel(s){
  const v=hudStatusModel(s);if(!(v.pool>=1))return null;
  return {pool:number(Math.floor(v.pool))+'명',rate:v.rate>0?rateText(v.rate):null};
}
/* 되살릴 병력: 부대 숫자 칸 바로 밑, 부대 반대쪽 끝에 맞춘다(부대를 덮지 않게). anchor는 렌더러가 그 프레임에 그린 칸 자리. */
export function mountRecovery(root){
  const cross=document.createElement('i'),pool=document.createElement('b'),rate=document.createElement('span');
  root.replaceChildren(cross,pool,rate);
  let sig='',width=0,place='';
  return (s,anchor)=>{
    const v=anchor?recoveryHudModel(s):null;root.hidden=!v;if(!v)return;
    setText(pool,v.pool);rate.hidden=v.rate===null;setText(rate,v.rate??'');
    const next=(v.pool+'|'+v.rate).replace(/\d/g,'0');   // 숫자만 바뀌면 폭은 같다(고정폭 숫자)
    if(next!==sig||!width){sig=next;width=root.offsetWidth;}
    const w=root.ownerDocument.defaultView.innerWidth;
    const x=anchor.side<0?anchor.right-width:anchor.side>0?anchor.left:(anchor.left+anchor.right-width)/2;
    const at=`translate(${Math.round(Math.max(4,Math.min(w-width-4,x)))}px,${Math.round(anchor.y+2)}px)`;
    if(at!==place)root.style.transform=place=at;
    const alpha=anchor.alpha<1?anchor.alpha.toFixed(2):'';if(root.style.opacity!==alpha)root.style.opacity=alpha;
  };
}
const PAT_SAME={coal:'throw',jab:'volley',double:'slam',drumroll:'slam',firespray:'slam'};
/** Pattern role -> 9x9 icon name; roles without their own picture share a sibling's. */
export const patIcon=k=>'pat_'+(Object.hasOwn(ICONS,'pat_'+k)?k:PAT_SAME[k]??'slam');
const TACTICS={
  escort:['snowball','눈덩이부터 깨라'],
  swap:['split','본체가 자리를 바꾼다'],
  swapped:['split','바뀐 본체를 쏴라'],
  twin:['throw','두 통을 쏴서 터뜨려라'],
};
const COUNTER_SUCCESS={shatter:'얼음판 붕괴!',reveal:'본체 발견!',steam:'증기 폭발!'};
function counterHint(c, tactic){
  const lane=x=>x<0?'왼쪽':x>0?'오른쪽':'가운데';
  if(c?.kind==='intermission')return ['slam','다음 더 빠름 · 안전 '+lane(c.x)];
  if(c?.kind==='barrage'){
    return [c.name?'slam':'wall',(c.name??'철거')+' '+c.row+'/'+c.total+' · 안전 '+lane(c.x)+(c.next===null?' · 마지막!':' → '+lane(c.next))];
  }
  if(c?.kind==='ice')return ['snowball',c.side===0?'양쪽 금 간 얼음을 밟아라':c.side<0?'오른쪽 얼음도 깨라!':'왼쪽 얼음도 깨라!'];
  if(c?.kind==='spores')return ['split',c.aligned?'포자가 붙었다! 유지!':tactic==='swapped'?'교대! 본체에 포자를 붙여라':'반대로 흐르는 포자를 맞혀라'];
  if(c?.kind==='vent')return ['throw',c.aimed?'증기 틈에서 빠져나와!':'증기 틈으로 불을 유도하라'];
}
export function bossHudModel(s){
  const b=s?.boss;if(s?.phase!=='arena'||!b||b.dead||b.hp<=0)return [];
  const roles=b.patternRoles??[],states=bossPatternStates(s,roles.length),out=[];
  // Read the authoritative telegraph progress; HP outside its window is irrelevant.
  // A duel boss names what to do now: the exposed window, the push-back, or the running act.
  if(b.counter?.kind==='exhausted')return [{key:'act',label:'탈진! 집중 사격 '+b.rest.toFixed(1)+'초',icon:'star',state:'stun'}];
  const success=COUNTER_SUCCESS[b.counter?.kind];
  if(success)out.push({key:'act',label:success,icon:'star',state:'stun'});
  if(success&&b.rest>0)return out;
  if(b.rest>0)return [{key:'rest',label:'빈틈! '+b.rest.toFixed(1)+'초',icon:'star',state:'stun'}];
  if(b.stun>0)return [{key:'stun',label:s.bossChargeBlockedUntil>s.t?'돌진 저지!':'보스 멈춤',icon:'star',state:'stun'}];
  if(b.push)return [{key:'push',label:'밀어내라! '+Math.min(99,Math.floor(100*b.push.damage/Math.max(1e-9,b.push.need)))+'%',icon:'gun',state:'warn'}];
  const tactic=counterHint(b.counter,b.tactic)??TACTICS[b.tactic];
  const act=tactic?.[1]??(b.act&&BOSS_PAT[b.act]?.do);
  if(act&&!success)out.push({key:'act',label:act,icon:patIcon(tactic?.[0]??b.act),state:'warn'});
  for(let i=0;i<roles.length;i++){
    if(act&&roles[i]===b.act)continue;
    const state=states[i];if(state==='idle')continue;
    const role=roles[i], gauge=state==='warn'&&role==='charge'?b.chargeInterrupt:null;
    const label=gauge?.need>0?patName(role)+' 예고 · 쏴서 막기 '+number(Math.max(0,Math.ceil(gauge.need-gauge.damage)))
      :patName(role)+(state==='warn'?' 예고':' 중');
    out.push({key:String(i),label,icon:patIcon(role),state});
  }
  return out;
}
const HUD_EDGE=8,HINT_TOP=124,HINT_RISE=64;
// The skill button is fixed in the same CSS coordinate space as the boss anchor.
// Include its ready/nope motion and the label below the button in the reserved box.
const centerIn=(x,width,right)=>Math.min(right-width/2,Math.max(HUD_EDGE+width/2,x));

/** 보스 머리 위 예고 · 남은 저지 피해 표시를 화면에 붙이고, 매 프레임 부를 갱신 함수를 돌려준다. */
export function mountBossStatus(root,icon,skillButton,skillModeButton){
  root.classList.add('live-hud-boss-near');
  let key='', sizing=null;
  return (s,anchor,intro=false)=>{
    const list=bossHudModel(s);
    // The conductor starts marching before the entrance banner slides away.
    const show=!!anchor&&(!intro||s.boss?.counter?.march===true)&&list.length>0;root.hidden=!show;
    if(!show){sizing=null;return;}
    const next=JSON.stringify(list);
    if(next!==key){
      key=next;
      const prior=new Map([...root.children].map(el=>[el.dataset.key,el]));
      const children=list.map(e=>{
        let el=prior.get(e.key);
        // The same slot can move on to another act: a kept icon would show the last attack over the rest.
        if(!el||el.dataset.icon!==e.icon){el=document.createElement('span');el.dataset.key=e.key;el.dataset.icon=e.icon;const img=dot(e.icon,icon);if(img)el.append(img);el.append(document.createElement('b'));}
        if(el.dataset.state!==e.state)el.dataset.state=e.state;
        setText(el.lastElementChild,e.label);return el;
      });
      if(children.length!==root.children.length||children.some((el,i)=>root.children[i]!==el))root.replaceChildren(...children);
    }
    // The Lab still paints at its supplied anchor. Only the live product has a skill button.
    let x=anchor.x;
    if(skillButton){
      const {innerWidth:w,innerHeight:h}=root.ownerDocument.defaultView;
      const hidden=skillButton.hidden,extra=!!skillButton.querySelector?.('.live-hud-level-effect:not([hidden])'),sig=JSON.stringify([w,h,hidden,next,extra,skillModeButton&&!skillModeButton.hidden,skillButton.querySelector?.('#skillLbl')?.textContent]);
      if(sizing?.sig!==sig||!sizing.width){
        const full=w-2*HUD_EDGE;
        root.style.maxWidth=full+'px';
        const labels=[...(skillButton.querySelectorAll?.('#skillLbl,.live-hud-level-effect:not([hidden]),.live-hud-leader-lv:not([hidden])')??[]),...(skillModeButton&&!skillModeButton.hidden?[skillModeButton]:[])];
        const rects=labels.filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());
        const left=Math.min(skillButton.offsetLeft,...rects.map(r=>r.left));
        const right=hidden?w-HUD_EDGE:Math.max(2*HUD_EDGE,left-12);
        const half=hidden?0:skillButton.offsetHeight/2;
        const y=hidden?0:skillButton.offsetTop;
        sizing={sig,full,applied:full,width:root.offsetWidth,height:root.offsetHeight,
          right,top:Math.min(y-half-8,...rects.map(r=>r.top-4)),bottom:Math.max(y+half+12,...rects.map(r=>r.bottom+4)),narrowWidth:null};
      }
      x=centerIn(x,sizing.width,w-HUD_EDGE);
      const avoid=!hidden && anchor.y<sizing.bottom && anchor.y+sizing.height>sizing.top &&
        x+sizing.width/2>sizing.right;
      const max=avoid?sizing.right-HUD_EDGE:sizing.full;
      if(sizing.applied!==max){root.style.maxWidth=max+'px';sizing.applied=max;}
      if(avoid){
        sizing.narrowWidth??=root.offsetWidth;
        x=centerIn(anchor.x,sizing.narrowWidth,sizing.right);
      }
    }
    // The lab has no skill controls. Keep long counter instructions inside its frame.
    if(!skillButton&&s.boss.counter&&root.parentElement?.clientWidth)
      x=centerIn(x,root.offsetWidth,root.parentElement.clientWidth-HUD_EDGE);
    // Anchor is already in renderer CSS coordinates, including camera and shake.
    // A running act keeps the ground in front of the boss clear (walls, soldiers, drums): its hint sits above the damage numbers.
    const above=list[0].key==='act'&&Number.isFinite(anchor.top);
    const fallback=(s.boss.counter||s.boss.tactic)&&list[0].key==='act'?HINT_TOP:anchor.y;
    root.style.left=x+'px';root.style.top=(above?Math.max(HINT_TOP,anchor.top-HINT_RISE):fallback)+'px';
  };
}
