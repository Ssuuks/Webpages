// BG3-09 layout pilot. Presentation only: the existing lab owns the run and inputs.
import {progress} from '../assets/core.js';
import {HEROES,UNITS,biomeOf,bossNameOf} from '../assets/roster.js';
import {midBossLabel,isKingBossDef} from '../assets/c1.js';
import {bossPatternStates} from '../assets/battle/campaign-view.js';
import {patName} from '../assets/chronicle.js';
import {ICONS} from '../assets/pix/art.js';

const clamp=n=>Math.min(1,Math.max(0,Number.isFinite(n)?n:0));
const setText=(el,value)=>{const text=String(value);if(el.textContent!==text)el.textContent=text;};
const setMeter=(el,value)=>{const n=Math.round(clamp(value)*100);el.style.setProperty('--fill',n+'%');el.setAttribute('aria-valuenow',String(n));};

export function mountBattleHud(frame,{onPause,onSkill,onExit,portrait,icon,bossPatterns}){
  const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./bg3-hud.css',import.meta.url).href;document.head.append(link);
  const root=document.createElement('div');root.className='bg3-hud';root.hidden=true;
  root.innerHTML=`<div class="bg3-hud-top">
    <div class="bg3-hud-heading"><div class="bg3-hud-objective">
      <div class="bg3-hud-stage" data-h="stage"><div class="bg3-hud-bossline"><strong>전투 진행</strong><span data-h="progressPercent"></span></div><div class="bg3-hud-meter" data-h="progress" role="progressbar" aria-label="전투 진행률" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>
      <div class="bg3-hud-boss" data-h="boss" hidden><div class="bg3-hud-bossline"><strong data-h="bossName"></strong><span data-h="bossPercent"></span></div><div class="bg3-hud-meter bg3-hud-hp" data-h="bossHP" role="progressbar" aria-label="보스 체력" aria-valuemin="0" aria-valuemax="100"><i></i></div></div></div>
      <button type="button" class="bg3-hud-pause" data-h="pause" aria-label="일시정지"></button></div>
    <div class="bg3-hud-combat"><span class="bg3-hud-stat" data-icon="skull"><b data-h="kills"></b></span><span class="bg3-hud-stat bg3-hud-loss" data-icon="men"><b data-h="loss"></b></span><span class="bg3-hud-stat bg3-hud-heal" data-icon="heart"><b data-h="healed"></b></span></div>
    <div class="bg3-hud-pattern-row" data-h="patternRow" hidden><div class="bg3-hud-patterns" data-h="patterns"></div><span class="bg3-hud-pattern-name" data-h="patternName" hidden></span></div>
  </div>
  <button type="button" class="bg3-hud-skill" data-h="skill" hidden aria-label="영웅 스킬"><span class="bg3-hud-face" data-h="face"></span><span class="bg3-hud-skill-label" data-h="skillLabel"></span></button>
  <div class="bg3-hud-bottom"><div class="bg3-hud-basic"><strong data-h="level"></strong><span data-h="region"></span><span data-h="time"></span><span class="bg3-hud-stat" data-icon="coin"><b data-h="coins"></b></span></div><div class="bg3-hud-specials" data-h="specials"></div></div>
  <button type="button" class="bg3-hud-exit" data-h="exit" hidden>검수 설정으로</button>`;
  frame.append(root);
  const h=Object.fromEntries([...root.querySelectorAll('[data-h]')].map(el=>[el.dataset.h,el]));
  h.pause.onclick=onPause;h.skill.onclick=onSkill;h.exit.onclick=onExit;
  const makeIcon=(name,scale=3)=>{if(!Object.hasOwn(ICONS,name))return null;try{const el=icon?.(name,scale);if(el instanceof Node){el.setAttribute('aria-hidden','true');el.classList.add('bg3-dot');return el;}}catch{}return null;};
  for(const el of root.querySelectorAll('[data-icon]')){const dot=makeIcon(el.dataset.icon);if(dot)el.prepend(dot);}
  let active=false,heroId=null,spKey=null,patternKey=null,patternStates=[],patternTick=-1;
  const show=()=>{active=true;root.hidden=false;frame.classList.add('bg3-hud-full');};
  const hide=()=>{active=false;root.hidden=true;frame.classList.remove('bg3-hud-full');};
  function update(s,paused,loadout={}){
    if(!active||!s)return;
    root.classList.toggle('bg3-hud-paused',paused);
    // The renderer owns the cut-in lifetime, including pause and restart.
    root.classList.toggle('bg3-hud-boss-intro',!!loadout.bossIntro);
    setText(h.level,'L'+s.L);setText(h.region,biomeOf(s.L).name);const p=progress(s);setMeter(h.progress,p);setText(h.progressPercent,Math.floor(clamp(p)*100)+'%');
    h.pause.classList.toggle('paused',paused);h.pause.setAttribute('aria-label',paused?'계속하기':'일시정지');h.exit.hidden=!paused;
    const b=s.boss,live=s.phase==='arena'&&b&&!b.dead;
    h.boss.hidden=!live;h.stage.hidden=!!live;if(!live)h.patternRow.hidden=true;
    if(live){
      const hp=clamp(b.max>0?b.hp/b.max:0);
      setText(h.bossName,midBossLabel(b.def)??bossNameOf(s.L,isKingBossDef(b.def)?'super':''));setText(h.bossPercent,Math.ceil(hp*100)+'%');setMeter(h.bossHP,hp);
      const patterns=bossPatterns?.(b.def)??[],states=bossPatternStates(s,patterns.length);
      const key=JSON.stringify([s.L,b.id,b.def,patterns.map(p=>p.role)]);
      // Keep DOM identity for each pattern: a different icon's transition must
      // never restart an active warning animation.
      if(key!==patternKey||s.tick<patternTick){
        patternKey=key;patternStates=[];
        h.patterns.replaceChildren(...patterns.map((pattern,i)=>{
          const el=document.createElement('span'),role=pattern?.role,name=role?patName(1,s.L,role):'공격 '+(i+1);
          const dot=makeIcon('pat_'+(role==='double'?'slam':role));
          if(dot)el.append(dot);else{el.classList.add('text-pattern');el.textContent=name;}
          el.title=name;el.setAttribute('aria-label',name);
          return el;
        }));
      }
      patternTick=s.tick;
      if(states.some((state,i)=>state!==patternStates[i])||states.length!==patternStates.length){
        const activeNames=[];
        states.forEach((state,i)=>{
          const el=h.patterns.children[i],role=patterns[i]?.role,name=role?patName(1,s.L,role):'공격 '+(i+1);
          const suffix=state==='warn'?' 예고':state==='fire'?' 발동':'';
          if(patternStates[i]!==state){el.dataset.state=state;el.title=name+suffix;el.setAttribute('aria-label',name+suffix);}
          if(suffix)activeNames.push(name+suffix);
        });
        patternStates=states.slice();
        setText(h.patternName,activeNames.join(' · '));h.patternName.hidden=!activeNames.length;
      }
      h.patternRow.hidden=!states.length;
    }else{patternKey=null;patternStates=[];patternTick=-1;h.patternName.hidden=true;}
    const hero=s.hero,liveHero=hero&&!['won','lost'].includes(s.phase);
    h.skill.hidden=!liveHero;
    if(liveHero){
      const def=HEROES[hero.id];const ready=hero.charge>=1,using=hero.act>0;
      if(heroId!==hero.id){heroId=hero.id;h.face.replaceChildren();let face;try{face=portrait?.(hero.id);}catch{}if(face instanceof Node)h.face.append(face);else setText(h.face,def?.name?.[0]??'?');}
      h.skill.style.setProperty('--charge',(clamp(hero.charge)*100)+'%');
      h.skill.classList.toggle('ready',ready&&!using);h.skill.classList.toggle('using',using);
      h.skill.disabled=paused;setText(h.skillLabel,using?'발동 중':ready?'준비!':Math.floor(clamp(hero.charge)*100)+'%');
      h.skill.setAttribute('aria-label',(def?.skill?.name??'영웅 스킬')+' '+h.skillLabel.textContent);
    }else heroId=null;
    setText(h.coins,'획득 '+(s.stats?.coins??0));setText(h.kills,'격파 '+(s.stats?.kills??0));setText(h.loss,'손실 −'+(s.stats?.lost??0));setText(h.healed,'회복 +'+(s.stats?.healed??0));
    h.loss.setAttribute('aria-label','누적 병력 손실(게이트 등 포함) '+(s.stats?.lost??0));
    const seconds=Math.max(0,Math.floor(s.t));setText(h.time,Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
    const specials=s.squad.sp??[],key=specials.map(x=>x.k+':'+x.lv).join('|')+';'+s.squad.tier+';'+(loadout.weapon??'')+';'+(loadout.ammo??'')+';'+(loadout.ammoId??'');
    if(key!==spKey){spKey=key;const chip=(name,label,short=label,level=0)=>{const el=document.createElement('span');el.className='bg3-hud-chip';if(level>=3)el.classList.add('lv3');const dot=makeIcon(name);if(dot)el.append(dot);const b=document.createElement('b');b.textContent=dot?short:label;el.append(b);el.title=label;el.setAttribute('aria-label',label);return el;};const chips=[];if(loadout.weapon||s.squad.tier>0)chips.push(chip('gun',(loadout.weapon??'무기')+(s.squad.tier>0?' +'+s.squad.tier:'')));if(loadout.ammo)chips.push(chip('fx_'+loadout.ammoId,loadout.ammo));for(const x of specials)chips.push(chip(x.k,(UNITS[x.k]?.name??x.k)+' Lv.'+x.lv,'Lv.'+x.lv,x.lv));h.specials.replaceChildren(...chips);}
  }
  return {show,hide,update,get active(){return active;}};
}
