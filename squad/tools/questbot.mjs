/* 8-E5 intent bot; simulation-only, production rules unchanged.
 * E = distinct in-range eligible targets observed; S = distinct targets for which
 * a reachable geometric intent was available, not a proof of safe completion.
 * Unsupported target types keep E/S null. Actual stats remain the authority. */
import * as C from '../tests/archived-pre-e07/core.js';
import { rng } from '../tests/bots.mjs';
const clamp=x=>Math.max(-C.EDGE,Math.min(C.EDGE,x));
const center=p=>(p.x0+p.x1)/2;
const near=(s,x,z,r)=>s.foes.filter(f=>f.alive&&Math.hypot(f.x-x,f.z-z)<=r);
function target(s,q,window,E,S){
  const sq=s.squad, dz=z=>z-sq.z, inRange=z=>dz(z)>0&&dz(z)<=window;
  const live=p=>p.alive&&!p.passed&&inRange(p.z);
  const rows=[];
  const add=(id,z,x,eligible=true)=>{
    if(!eligible)return;
    E.add(id);
    const tx=clamp(x);
    const time=dz(z)/Math.max(1,sq.vz);
    if(Math.abs(tx-sq.x)/10+.45>=time)return;
    S.add(id);rows.push({id,z,x:tx});
  };
  if(q.t==='kill'&&q.key==='drum'){
    for(const p of s.props)if(live(p)&&p.kind==='drum')add('drum:'+p.id,p.z,center(p),near(s,center(p),p.z,4).length>=2);
  }else if(q.t==='kill'&&q.key==='saw'){
    for(const w of s.saws)if(inRange(w.z)){
      const foes=near(s,w.x,w.z,3);if(!foes.length)continue;
      E.add('saw:'+w.id);
      const sx=C.sawAt(w,Math.max(0,dz(w.z)/Math.max(1,sq.vz)));
      const gap=C.radius(sq.n)+w.w/2+.35;
      const avg=foes.reduce((n,f)=>n+f.x,0)/foes.length;
      const x=sx+(avg>=sx?-gap:gap);
      if(x>=-C.EDGE&&x<=C.EDGE)add('saw:'+w.id,w.z,x);
    }
  }else if(q.t==='crate'||q.t==='treasure'){
    for(const p of s.props)if(live(p)&&(
      q.t==='treasure'?p.kind==='crate'&&p.mazeBox&&p.treasure:
      (p.kind==='crate'&&!p.luck)||p.kind==='cage'
    ))add('prop:'+p.id,p.z,center(p));
  }else if(q.t==='flip'){
    for(const r of s.rows)if(!r.done&&inRange(r.z))r.cells.forEach((c,i)=>{
      if(c.op==='add'&&c.v<0&&c.cap>0&&c.step>0)add('row:'+r.id+':'+i,r.z,center(c));
    });
  }
  rows.sort((a,b)=>a.z-b.z||String(a.id).localeCompare(String(b.id)));
  return rows[0]||null;
}
export function questBot(base,q,{seed=1,window=30}={}){
  const supported=['crate','treasure','flip'].includes(q.t)||(q.t==='kill'&&['drum','saw'].includes(q.key));
  const E=new Set(),S=new Set(),hist=[],random=rng(seed),st={overrides:0,missed:0};
  let wrongUntil=0;
  const policy=s=>{
    const inp=base(s);
    if(!supported||s.phase!=='run')return inp;
    const t=target(s,q,window,E,S);
    hist.push(t);if(hist.length>19)hist.shift();
    const seen=hist.length===19?hist[0]:null;
    if(s.tick%60===0&&random()<.1)wrongUntil=s.tick+60;
    if(!seen||!t)return inp;
    if(s.tick<wrongUntil){st.missed++;return inp;}
    st.overrides++;
    return {...C.steer(s,seen.x),skill:inp.skill};
  };
  policy.evidence=()=>({E:supported?E.size:null,S:supported?S.size:null,...st,scope:'observed eligibility and geometric reachability, not hazard-free proof'});
  return policy;
}
