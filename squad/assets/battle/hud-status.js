// Shared read-only HUD presentation; never queries or advances the battle session.
import {BOSS_PAT,HEROES,UNITS,PETS} from '../roster.js';
import {patName} from '../chronicle.js';
import {ICONS} from '../pix/art.js';
import {bossPatternStates} from './campaign-view.js';
import {heroBasicStats,statFormat} from '../training-guide.js';

const EFFECTS={
  'attack.mul':['화력 강화','gun'],'attack.speed':['공격속도 강화','fx_rapid'],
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
const ROLES={body:'본대',special:'특수병',hero:'영웅',support:'지원'};
const TARGETS=id=>{const k=id.slice(id.indexOf(':')+1);return id.startsWith('bspecial:')?UNITS[k]?.name:id.startsWith('bhero:')?HEROES[k]?.name:id.startsWith('bsupport:')?PETS[k]?.name:undefined;};
const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
// 서식기는 한 번만 만든다(toLocaleString은 부를 때마다 새로 만든다 — 같은 ECMA-402 서식이라 글자는 같다)
const NUM0=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:0});
const NUM1=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1});
const number=n=>NUM0.format(Math.max(0,n));
// Periodic hero regeneration and an active medic's separate L2 heal pulse are
// different paths. Don't present the latter as a made-up per-second rate.
// The regeneration is a share of the lost troops and slows down as they return, so only the rate now is true:
// never multiply it into a longer window (1,000 lost at 5.15%/s returns about 400 in 10 s, not 515).
const rateText=(n,pool,medic)=>{
  if(pool<=0)return '되살릴 병력 없음';
  const regen=n>0?(n<.1?'조금씩 회복 중':'초당 '+(n<10?NUM1:NUM0).format(n)+'명 회복'):'회복 수단 없음';
  return medic?(n>0?regen+' · 의무병':'의무병 회복'):regen;
};
const live=s=>s&&['run','arena','offer'].includes(s.phase);
export function growthStatusModel(s){
  const g=live(s)&&s.growth;
  if(!g)return null;
  const primary=g.role==='operations'?'병력 '+number(s.squad.n)+'명'
    :g.role==='attack'?'처치 '+number(g.eligibleKills)
    :g.role==='defense'?'진군 '+number(Math.floor(g.distanceMm/1000))+'m':'';
  const bonus=g.role==='attack'||g.role==='defense'||g.role==='operations'&&g.bonusPct>0?(g.capped?'최대 +':'+')+g.bonusPct+'%':'';
  return {primary,peak:'구간 최고 '+number(g.segmentPeak)+'명',bonus,flash:s.growthFlashUntil>s.t};
}

export function leaderStatusModel(s){
  if(!live(s))return null;
  const h=s.hero;
  const hasLeader=Number.isInteger(h?.lv)&&h.lv>0;
  const g=s.growth;
  const value=n=>Number.isFinite(n)?number(Math.floor(n)):'—';
  return {level:hasLeader?`Lv.${h.lv}`:null, primary:hasLeader?(g?.role??null):null,
    troops:`병력 ${value(s.squad?.n)}`, kills:`처치 ${value(g?.eligibleKills??s.stats?.kills)}`,
    distance:`거리 ${value(g?g.distanceMm/1000:s.squad?.z)}m`};
}

// Only the permanent level's base-attack increase: no in-run growth or temporary modifiers.
export function leaderLevelEffect(hero){
  if(!Number.isInteger(hero?.lv)||hero.lv<2)return '';
  const base=heroBasicStats(hero.id,1),current=heroBasicStats(hero.id,hero.lv);
  if(!(base?.power>0)||!Number.isFinite(current?.power))return '';
  const pct=(current.power/base.power-1)*100;
  return pct>0.005?`기본 공격 +${statFormat.format(pct)}%`:'';
}

export function hudStatusModel(s){
  const active=live(s),pool=active&&Number.isFinite(s.squad?.pool)?s.squad.pool:0;
  const rate=pool>0&&Number.isFinite(s.squad.recoveryRate)?Math.max(0,s.squad.recoveryRate):0;
  const medic=pool>0&&(s.squad.sp??[]).some(u=>u.k==='medic');
  const effects=[];
  if(active)for(const m of s.timedMods??[]){
    if(!(m.left>0)||!Number.isFinite(m.left))continue;
    for(const [i,e] of (m.effects??[]).entries()){
      const def=EFFECTS[e.kind];if(!def)continue;
      const names=e.targetIds?.length?e.targetIds.map(id=>TARGETS(id)??ROLES[e.src?.[0]]??''): (e.src??[]).map(k=>ROLES[k]??'');
      const target=[...new Set(names.filter(Boolean))].join('·');
      effects.push({key:JSON.stringify([m.mod,m.owner,m.src,i]),label:m.promotion?`${m.promotion.name} 등장! · 본대 화력 +${m.promotion.pct}%`:(target?target+' ':'')+def[0],icon:def[1],left:Math.ceil(m.left*10-(m.promotion?1e-8:0))/10});
    }
  }
  return {active,pool,rate,medic,effects};
}
function dot(name,icon){if(!Object.hasOwn(ICONS,name))return null;try{const el=icon?.(name,3);if(el){el.classList.add('live-hud-dot');el.setAttribute('aria-hidden','true');return el;}}catch{}return null;}
export function mountLiveStatus(root,icon,portrait){
  root.classList.add('live-hud-status');
  const recovery=document.createElement('div');recovery.className='live-hud-recovery';
  const medical=dot('medic',icon);if(medical)recovery.append(medical);
  const pool=document.createElement('strong'),rate=document.createElement('span');pool.dataset.liveHud='pool';rate.dataset.liveHud='rate';
  recovery.append(pool,rate);
  const effects=document.createElement('div');effects.className='live-hud-effects';effects.dataset.liveHud='effects';
  const growth=document.createElement('div');growth.className='live-hud-growth';growth.hidden=true;
  const level=portrait?.id==='skillFace' ? document.createElement('span') : null;
  const levelEffect=level?document.createElement('span'):null;
  if(level){level.className='live-hud-leader-lv';level.hidden=true;portrait.after(level);levelEffect.className='live-hud-level-effect';levelEffect.hidden=true;portrait.after(levelEffect);}
  const bonus=document.createElement('span'),peak=document.createElement('span');
  const chips=['operations','attack','defense'].map(role=>{
    const el=document.createElement('span');el.dataset.growthRole=role;return el;
  });
  growth.append(...chips,peak,bonus);
  root.replaceChildren(recovery,effects,growth);
  let key='',levelKey='';
  return (s,skillIntro=false)=>{
    const v=hudStatusModel(s);root.hidden=!v.active;
    // Hide only this row while the renderer actually displays a skill cut-in.
    // Keep updating the model so the latest values reappear on the first frame after it.
    root.classList.toggle('live-hud-skill-intro',!!skillIntro);
    setText(pool,'되살릴 병력 '+number(v.pool)+'명');setText(rate,rateText(v.rate,v.pool,v.medic));rate.classList.toggle('inactive',!(v.rate>0||v.medic));
    const g=growthStatusModel(s);
    const leader=leaderStatusModel(s);
    growth.hidden=!leader;
    if(level){
      level.hidden=!leader?.level;if(leader?.level)setText(level,leader.level);
      const nextLevel=leader?.level?`${s.hero.id}:${s.hero.lv}`:'';
      if(nextLevel!==levelKey){
        levelKey=nextLevel;
        const label=nextLevel?leaderLevelEffect(s.hero):'';
        setText(levelEffect,label);levelEffect.hidden=!label;
      }
    }
    const peakText=Number.isFinite(s?.growth?.segmentPeak)?g?.peak:'';
    setText(peak,peakText??'');peak.hidden=!peakText;
    const flash=Boolean(g?.flash&&!skillIntro);
    growth.classList.toggle('growth-highlight',flash);
    portrait?.classList.toggle('growth-highlight',flash);
    if(leader){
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
    const next=JSON.stringify(v.effects);if(key===next)return;key=next;
    const existing=new Map([...effects.children].map(el=>[el.dataset.key,el]));
    const children=v.effects.map(e=>{
      let el=existing.get(e.key);if(!el){el=document.createElement('span');el.className='live-hud-effect';el.dataset.key=e.key;const img=dot(e.icon,icon);if(img)el.append(img);const label=document.createElement('span');el.append(label);}
      setText(el.lastElementChild,e.label+' · '+e.left.toFixed(1)+'초');return el;
    });
    if(children.length!==effects.children.length||children.some((el,i)=>effects.children[i]!==el))effects.replaceChildren(...children);
  };
}
const PAT_SAME={coal:'throw',double:'slam',drumroll:'slam',firespray:'slam'};
/** Pattern role -> 9x9 icon name; roles without their own picture share a sibling's. */
export const patIcon=k=>'pat_'+(Object.hasOwn(ICONS,'pat_'+k)?k:PAT_SAME[k]??'slam');
export function bossHudModel(s){
  const b=s?.boss;if(s?.phase!=='arena'||!b||b.dead||b.hp<=0)return [];
  const roles=b.patternRoles??[],states=bossPatternStates(s,roles.length),out=[];
  // Read the authoritative telegraph progress; HP outside its window is irrelevant.
  // A duel boss names what to do now: the exposed window, the push-back, or the running act.
  if(b.rest>0)return [{key:'rest',label:'빈틈! '+b.rest.toFixed(1)+'초',icon:'star',state:'stun'}];
  if(b.stun>0)return [{key:'stun',label:s.bossChargeBlockedUntil>s.t?'돌진 저지!':'보스 멈춤',icon:'star',state:'stun'}];
  if(b.push)return [{key:'push',label:'밀어내라! '+Math.min(99,Math.floor(100*b.push.damage/Math.max(1e-9,b.push.need)))+'%',icon:'gun',state:'warn'}];
  const act=b.act&&BOSS_PAT[b.act]?.do;
  if(act)out.push({key:'act',label:act,icon:patIcon(b.act),state:'warn'});
  for(let i=0;i<roles.length;i++){
    if(act&&roles[i]===b.act)continue;
    const state=states[i];if(state==='idle')continue;
    const role=roles[i], gauge=state==='warn'&&role==='charge'?b.chargeInterrupt:null;
    const label=gauge?.need>0?patName(s.cyc??1,s.L,role)+' 예고 · 쏴서 막기 '+number(Math.max(0,Math.ceil(gauge.need-gauge.damage)))
      :patName(s.cyc??1,s.L,role)+(state==='warn'?' 예고':' 중');
    out.push({key:String(i),label,icon:patIcon(role),state});
  }
  return out;
}
const HUD_EDGE=8,HINT_TOP=124,HINT_RISE=64;
// The skill button is fixed in the same CSS coordinate space as the boss anchor.
// Include its ready/nope motion and the label below the button in the reserved box.
const centerIn=(x,width,right)=>Math.min(right-width/2,Math.max(HUD_EDGE+width/2,x));

export function mountBossStatus(root,icon,skillButton,skillModeButton){
  root.classList.add('live-hud-boss-near');
  let key='', sizing=null;
  return (s,anchor,intro=false)=>{
    const list=bossHudModel(s);
    const show=!!anchor&&!intro&&list.length>0;root.hidden=!show;
    if(!show){sizing=null;return;}
    const next=JSON.stringify(list);
    if(next!==key){
      key=next;
      const prior=new Map([...root.children].map(el=>[el.dataset.key,el]));
      const children=list.map(e=>{
        let el=prior.get(e.key);if(!el){el=document.createElement('span');el.dataset.key=e.key;const img=dot(e.icon,icon);if(img)el.append(img);el.append(document.createElement('b'));}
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
        const rects=labels.map(e=>e.getBoundingClientRect());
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
    // Anchor is already in renderer CSS coordinates, including camera and shake.
    // A running act keeps the ground in front of the boss clear (walls, soldiers, drums): its hint sits above the damage numbers.
    const above=list[0].key==='act'&&Number.isFinite(anchor.top);
    root.style.left=x+'px';root.style.top=(above?Math.max(HINT_TOP,anchor.top-HINT_RISE):anchor.y)+'px';
  };
}
