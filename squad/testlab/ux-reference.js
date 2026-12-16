// Isolated presentation fixture. Never import or dispatch to the game domain.
const root=document.querySelector('.ux445');
const manifestURL=new URL('../assets/ui/manifest.json',import.meta.url);
const data=await fetch(manifestURL).then(r=>{if(!r.ok)throw Error('UI manifest '+r.status);return r.json()});
const assets=new Map(data.assets.map(a=>[a.id,a]));
function asset(id){const a=assets.get(id);if(!a)throw Error('Missing UI asset '+id);return a}
function path(id){return new URL(asset(id).path,manifestURL).href}
function image(el,id=el.dataset.asset){el.src=path(id);el.dataset.asset=id}
function frame(el){const a=asset(el.dataset.frame);if(a.renderMode!=='fixed-ratio'||!a.contentSafeArea)throw Error('No fixed-ratio text contract: '+a.id);
 const [x,y,w,h]=a.contentSafeArea;const plane=el.querySelector('.art-plane');
 plane.style.setProperty('--ratio',a.width+'/'+a.height);
 for(const [k,v] of Object.entries({sx:x/a.width,sy:y/a.height,sw:w/a.width,sh:h/a.height}))plane.style.setProperty('--'+k,(v*100)+'%');
 image(plane.querySelector('img'),a.id)}
root.querySelectorAll('img[data-asset]').forEach(el=>image(el));root.querySelectorAll('[data-frame]').forEach(frame);
const $=id=>document.getElementById(id);
let chosen=5,coins=2450,sel=0,stats=[{name:'공격력',value:120,inc:18,level:5,cost:500},{name:'시작 병력',value:30,inc:5,level:3,cost:350},{name:'공격 속도',value:100,inc:5,level:2,cost:250}],timer;
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2200)}
function show(s){for(const k of ['stage','growth','village']){const e=$(k);e.hidden=k!==s;e.style.display=k===s?'contents':'none'}$('ref-nav').hidden=s==='village';root.querySelectorAll('#ref-nav [data-go]').forEach(e=>e.setAttribute('aria-current',e.dataset.go===s?'page':'false'));location.hash=s;$('toast').hidden=true}
function stages(){$('stages').replaceChildren(...Array.from({length:15},(_,i)=>{const n=i+1,k=n<5?'cleared':n===5?'available':'locked';const b=document.createElement('button');b.className='stage';b.setAttribute('aria-label',n+'번 작전 '+(n<5?'완료':n===5?'출격 가능':'잠금'));b.setAttribute('aria-pressed',String(n===chosen));b.disabled=n>5;const img=document.createElement('img');img.alt='';image(img,'stage.medal.'+k);const label=document.createElement('b');label.textContent=String(n).padStart(2,'0');b.append(img,label);b.onclick=()=>selectStage(n);return b}))}
function selectStage(n){chosen=n;stages();$('selected').textContent='P01 · '+String(n).padStart(2,'0');$('stageDesc').textContent=n<5?'완료한 작전 · 재도전 가능':'다음 작전 · 출격 가능';image($('selectedImg'),'stage.medal.'+(n<5?'cleared':'available'));$('actionDesc').textContent='모래 고개 · '+n+'번째 작전';$('sortie').querySelector('.art-label').textContent=n<5?'재도전':'출격'}
function renderStats(){const s=stats[sel];$('stats').replaceChildren(...stats.map((t,i)=>{const b=document.createElement('button');b.className='stat';b.setAttribute('aria-pressed',String(i===sel));const title=document.createElement('strong');title.textContent=t.name;const nums=document.createElement('span');nums.append(t.value+' → ');const next=document.createElement('b');next.className='next';next.textContent=t.value+t.inc;nums.append(next);b.append(title,nums);b.onclick=()=>{sel=i;renderStats()};return b}));$('statName').textContent=s.name;$('level').textContent='Lv. '+s.level+' → '+(s.level+1);$('current').textContent=s.value;$('next').textContent=s.value+s.inc;$('cost').textContent=s.cost.toLocaleString();$('coins').textContent=coins.toLocaleString();$('balance').textContent=coins>=s.cost?'보유 '+coins.toLocaleString()+' · 강화 후 '+(coins-s.cost).toLocaleString():'코인이 부족합니다';$('upgrade').disabled=coins<s.cost}
$('upgrade').onclick=()=>{const s=stats[sel];if(coins<s.cost)return;coins-=s.cost;s.value+=s.inc;s.level++;s.cost+=50;renderStats();toast(s.name+' 강화 완료 · 예시 상태만 변경')};
$('sortie').onclick=()=>toast('출격 선택 확인 — 실제 전투는 연결하지 않았습니다.');
root.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>show(el.dataset.go));root.querySelectorAll('[data-notice]').forEach(el=>el.onclick=()=>toast(el.dataset.notice));
if(new URLSearchParams(location.search).get('guard')==='1'){$('guard').hidden=false;root.querySelector('.village-nav').style.setProperty('--nav-count','5')}
function route(){const s=location.hash.slice(1);const k=['stage','growth','village'].includes(s)?s:'stage';if($(k).hidden||location.hash!=='#'+k)show(k)}
stages();renderStats();const s=location.hash.slice(1);show(['stage','growth','village'].includes(s)?s:'stage');window.addEventListener('hashchange',route);root.dataset.ready='true';
