/* DR4–6 trial candidate: pure engine; final values require measured approval. */
export const FACILITY_IDS=Object.freeze(['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar']);
export const NEW_FACILITY_IDS=Object.freeze(['mg_tower','mortar']);
export const FACILITY_UNLOCK=Object.freeze({mg_tower:30,mortar:45});
export const FACILITY_BP=Object.freeze({mg_tower:'tower',mortar:'magazine'});
export const FACILITY_TRIAL=Object.freeze(Object.fromEntries(Object.entries({"barricade":{"hp":0.18,"auto":0.045},"tower":{"cd":420,"range":22,"damage":0.12,"mark":240,"auto":0.035,"hp":0.1},"lamp":{"range":12,"slow":0.2,"auto":0.035,"hp":0.1},"bell":{"threshold":0.55,"reserve":0.12,"auto":0.025,"hp":0.1},"magazine":{"cd":720,"duration":180,"rate":0.2,"auto":0.03,"hp":0.1},"infirmary":{"cd":180,"heal":0.035,"budget":0.16,"auto":0.03,"hp":0.1},"mg_tower":{"cd":24,"range":16,"damage":0.065,"auto":0.055,"hp":0.1,"burst":3,"burstGap":6},"mortar":{"cd":240,"min":8,"range":32,"radius":3.5,"delay":75,"damage":0.36,"auto":0.055,"hp":0.1}}).map(([id,v])=>[id,Object.freeze(v)])));
const ANCHORS={barricade:[0,-2,[[-3.3,0],[3.3,0]]],tower:[-3.9,15],lamp:[0,8,[[-4.75,0],[4.75,0]]],bell:[-3.8,-4],magazine:[3.9,15],infirmary:[3.8,-4],mg_tower:[-4.1,3],mortar:[4.1,3]};
const level=v=>Math.max(0,Math.min(3,Math.floor(Number(v)||0)));
export function getDefenseLayout(data){
 const fort=data?.fort||{},scar=Array.isArray(fort.scar)?fort.scar:[];
 return FACILITY_IDS.flatMap(id=>{const lv=level(fort.fac?.[id]);if(!lv)return [];const [x,z,parts]=ANCHORS[id],active=!scar.includes(id);return [{id,level:lv,active,slot:NEW_FACILITY_IDS.includes(id)?id:'legacy',townAnchorKey:'town:fort:'+id,battleAnchorKey:'battle:fort:'+id,x,z,parts:(parts||[[0,0]]).map(p=>p.slice()),state:active?'READY':'INACTIVE'}];});
}
export function getFacilityAutoScore(layout,T,kinds=[],config=FACILITY_TRIAL){return T*layout.reduce((a,f)=>a+(f.active?(config[f.id]?.auto||0)*f.level*(f.id==='lamp'&&kinds.includes('rush')?1.25:1):0),0);}
export function initRaidFacilities(s,layout,refD,config=FACILITY_TRIAL){
 const byId=new Map((Array.isArray(layout)?layout:[]).map(f=>[f.id,f])),n=s.squad.n,list=[];
 for(const id of FACILITY_IDS){const f=byId.get(id),lv=level(f?.level);if(!lv)continue;const [x,z,parts]=ANCHORS[id],p=config[id]||FACILITY_TRIAL[id];const hp=Math.max(1,Math.round(n*p.hp*(1+.3*(lv-1))));list.push({id,level:lv,active:f.active===true,slot:NEW_FACILITY_IDS.includes(id)?id:'legacy',x,z,parts:(parts||[[0,0]]).map(a=>a.slice()),state:f.active===true?'READY':'INACTIVE',hp,maxHp:hp,cdTicks:0,burstLeft:0,uses:0,targetId:null,contribution:{damage:0,absorbed:0,returned:0,activations:0},spec:{...p}});}
 if(!list.length)return;
 s.raid.facilities=list; // ownership remains visible even if every facility is inactive
 if(!list.some(f=>f.active))return;
 s.raid.facilityState={seq:0,initialN:n,refD,projectiles:[],supplyUntil:0,supplyRate:0,ledger:{lost:0,eligible:0,returned:0,unrecoverable:0,medReturned:0},bossBudget:0};
}
const runtime=s=>s.raid?.facilityState;
const active=(s,id)=>s.raid?.facilities?.find(f=>f.id===id&&f.state==='READY');
function event(s,f,t,extra={}){s.ev.push({t,id:f.id,tick:s.tick,seq:++runtime(s).seq,x:f.x,z:f.z,...extra});}
function activation(s,f,t,extra={}){f.uses++;f.contribution.activations++;event(s,f,t,extra);}
export function absorbFacilityContact(s,k,x,z){const f=active(s,'barricade');if(!f||k<=0)return k;const n=Math.min(k,f.hp);f.hp-=n;f.contribution.absorbed+=n;event(s,f,'fac_damage',{amount:n,hp:f.hp,hitX:x,hitZ:z});if(f.hp<=0){f.state='BROKEN';event(s,f,'fac_break',{hp:0});}return k-n;}
// Breaches after wall absorption damage one closest exposed facility; collateral does not absorb troops twice.
export function damageFacilityOnBreach(s,k,x,z){if(k<=0||!runtime(s))return;const f=s.raid.facilities.filter(f=>f.id!=='barricade'&&f.state==='READY').sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)||Math.abs(a.z-z)-Math.abs(b.z-z)||FACILITY_IDS.indexOf(a.id)-FACILITY_IDS.indexOf(b.id))[0];if(!f)return;const n=Math.min(k,f.hp);f.hp-=n;event(s,f,'fac_damage',{amount:n,hp:f.hp,hitX:x,hitZ:z});if(!f.hp){f.state='BROKEN';if(f.id==='magazine')runtime(s).supplyUntil=0;event(s,f,'fac_break',{hp:0});}}
// Existing medic/hero pool has first claim; residual integer losses are eligible only once.
export function recordFacilityLoss(s,real,poolDelta,eligible){const r=runtime(s);if(!r)return;const l=r.ledger;l.lost+=real;const remaining=eligible?Math.max(0,real-Math.min(real,Math.ceil(Math.max(0,poolDelta)))):0;l.eligible+=remaining;l.unrecoverable+=real-remaining;}
export function facilitySupplyRate(s){const r=runtime(s);return r&&s.tick<r.supplyUntil?1+r.supplyRate:1;}
export function facilityMoveRate(s,f){const lamp=active(s,'lamp');if(!lamp||Math.abs(f.z-lamp.z)>lamp.spec.range||Math.abs(f.x)>5)return 1;return 1-Math.min(.45,lamp.spec.slow*(1+.2*(lamp.level-1)));}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function targets(s,f){return s.foes.filter(o=>o.alive&&o.hp>0&&dist(f,o)<=f.spec.range&&dist(f,o)>=(f.spec.min||0)&&!(o.elite==='mole'&&!o.up)).sort((a,b)=>(f.id==='tower'?0:Number(b.facMarkUntil>s.tick)-Number(a.facMarkUntil>s.tick))||a.z-b.z||a.id-b.id);}
function damage(s,f,o,amount,hit,bossHit){const r=runtime(s),isBoss=o===s.boss,before=Math.max(0,o.hp);if(isBoss){amount=Math.min(amount,r.bossBudget);if(amount<=0)return;r.bossBudget-=Math.min(before,amount);bossHit(o,amount,f.id);}else hit(o,amount,f.id);const actual=Math.max(0,before-Math.max(0,o.hp));f.contribution.damage+=actual;if(actual>0)event(s,f,'fac_hit',{targetId:isBoss?-1:o.id,amount:actual,hitX:o.x,hitZ:o.z});}
function restoreLoss(s,f,cap,gain){const r=runtime(s),l=r.ledger,q=s.squad,want=Math.min(Math.max(0,Math.floor(cap)),l.eligible,q.n>0?Infinity:0);if(!want)return 0;const before=q.n;gain(want,f.id);const n=q.n-before;l.eligible-=n;l.returned+=n;f.contribution.returned+=n;return n;}
export function stepRaidFacilities(s,{hit,bossHit,gain}){
 const r=runtime(s);if(!r||s.squad.n<=0)return;
 if(s.boss&&s.boss.hp>0)r.bossBudget=Math.min(r.refD*.5,r.bossBudget+r.refD*.22/60);
 for(const p of r.projectiles.filter(p=>p.at<=s.tick)){const f=s.raid.facilities.find(f=>f.id===p.id);event(s,f,'fac_activate',{hitX:p.x,hitZ:p.z,radius:p.radius});const list=s.foes.filter(o=>o.alive&&o.hp>0&&dist(o,p)<=p.radius).sort((a,b)=>a.id-b.id);for(const o of list)damage(s,f,o,p.damage,hit,bossHit);if(s.boss?.hp>0&&dist(s.boss,p)<=p.radius)damage(s,f,s.boss,p.damage,hit,bossHit);}
 r.projectiles=r.projectiles.filter(p=>p.at>s.tick);
 for(const f of s.raid.facilities){
  if(f.state!=='READY')continue;const p=f.spec,lv=f.level,scale=1+.25*(lv-1);
  if(f.id==='barricade')continue;
  if(f.id==='lamp'){if(s.tick%60===0&&s.foes.some(o=>o.alive&&facilityMoveRate(s,o)<1))activation(s,f,'fac_light',{radius:p.range});continue;}
  if(f.id==='bell'){if(!f.uses&&s.squad.n<=r.initialN*p.threshold){const n=restoreLoss(s,f,Math.max(1,Math.floor(r.initialN*p.reserve*scale)),gain);if(n)activation(s,f,'fac_reserve',{amount:n});}continue;}
  if(f.cdTicks>0){f.cdTicks--;continue;}
  if(f.id==='infirmary'){const max=Math.floor(r.initialN*p.budget*scale),n=restoreLoss(s,f,Math.min(Math.max(1,Math.floor(r.initialN*p.heal*scale)),max-r.ledger.medReturned),gain);if(n){r.ledger.medReturned+=n;activation(s,f,'fac_stabilize',{amount:n});f.cdTicks=p.cd;}continue;}
  if(f.id==='magazine'){r.supplyUntil=s.tick+p.duration;r.supplyRate=p.rate*scale;f.cdTicks=p.cd;activation(s,f,'fac_supply',{untilTick:r.supplyUntil});continue;}
  let list=targets(s,f);const b=s.boss;if(b?.hp>0&&dist(f,b)<=p.range&&dist(f,b)>=(p.min||0))list.push(b);
  if(f.id==='mg_tower')list=list.filter(o=>Math.abs(o.x-f.x)<=6&&o.z>=f.z-4);
  if(!list.length){f.targetId=null;f.burstLeft=0;continue;}
  let o=list[0];if(f.id==='mortar'){const count=a=>list.filter(b=>dist(a,b)<=p.radius).length;o=list.slice().sort((a,b)=>count(b)-count(a)||Number(b.facMarkUntil>s.tick)-Number(a.facMarkUntil>s.tick)||a.z-b.z||(a.id??-1)-(b.id??-1))[0];}
  f.targetId=o===s.boss?-1:o.id;f.cdTicks=p.cd;
  if(f.id==='mg_tower'){if(!f.burstLeft)f.burstLeft=p.burst;f.burstLeft--;f.cdTicks=f.burstLeft?p.burstGap-1:Math.max(1,p.cd-(p.burst-1)*(p.burstGap-1));}
  if(f.id==='tower'){o.facMarkUntil=s.tick+p.mark;event(s,f,'fac_mark',{targetId:f.targetId,untilTick:o.facMarkUntil});}
  if(f.id==='mortar'){const at=s.tick+p.delay;r.projectiles.push({id:f.id,at,x:o.x,z:o.z,radius:p.radius,damage:r.refD*p.damage*scale});activation(s,f,'fac_projectile',{targetId:f.targetId,impactTick:at,hitX:o.x,hitZ:o.z});}
  else{activation(s,f,'fac_fire',{targetId:f.targetId,hitX:o.x,hitZ:o.z});damage(s,f,o,r.refD*p.damage*scale/(f.id==='mg_tower'?p.burst:1),hit,bossHit);}
 }
}
export function getFacilityResultStats(s){return (s.raid?.facilities||[]).map(f=>({id:f.id,level:f.level,state:f.state,...f.contribution}));}
