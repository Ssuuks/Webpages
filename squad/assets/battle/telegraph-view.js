// Read-only world outline for a BR telegraph; never used in damage, AI or targeting.
export function telegraphOutline(t) {
  const {shape,x,z,ox,oz,dx,dz,length,width,radius,angle}=t;
  if(!Number.isFinite(x)||!Number.isFinite(z))return [];
  const circle=(cx,cz,r)=>Array.from({length:24},(_,i)=>{
    const a=2*Math.PI*i/24;
    return [cx+r*Math.cos(a),cz+r*Math.sin(a)];
  });
  if(shape==='circle'&&radius>0)return circle(x,z,radius);
  if(shape==='line'&&length>0&&Number.isFinite(dx)&&Number.isFinite(dz)){
    const w=(width??0.3)/2, px=-dz*w,pz=dx*w,ex=ox+dx*length,ez=oz+dz*length;
    return [[ox+px,oz+pz],[ex+px,ez+pz],[ex-px,ez-pz],[ox-px,oz-pz]];
  }
  if(shape==='cone'&&radius>0&&angle>0&&Number.isFinite(dx)&&Number.isFinite(dz)){
    const a=Math.atan2(dz,dx), half=Math.min(180,angle/2)*Math.PI/180;
    if(half>=Math.PI)return circle(ox,oz,radius);
    return [[ox,oz],...Array.from({length:17},(_,i)=>{
      const k=a+half*(i/8-1);
      return [ox+radius*Math.cos(k),oz+radius*Math.sin(k)];
    })];
  }
  // Point/summon marker, not presented as an area of damage.
  return [[x-0.4,z],[x,z+0.4],[x+0.4,z],[x,z-0.4]];
}

// The runtime judges a boss warning against the squad only, and the squad's row is fixed in the arena. A band drawn to
// its full length runs off-screen behind the squad, so its fill passed the squad long before the hit. End the visible
// band just behind the squad and let the fill reach the squad exactly at the judged moment.
export const BAND_TAIL = 1.6;
/** Distance along a boss band to the squad's row, or null for shapes without a travelling front. */
export function bandReach(t, squadZ) {
  if (t.source !== 'boss' || t.shape !== 'line' || !(t.dz < -0.05) || !Number.isFinite(squadZ)) return null;
  const reach = (t.oz - squadZ) / -t.dz;
  return reach > 0 ? Math.min(t.length, reach) : null;
}
/** The warning as shown: a boss band ends BAND_TAIL behind the squad's row; every other shape is unchanged. */
export function visibleTelegraph(t, squadZ) {
  const reach = bandReach(t, squadZ);
  return reach === null ? t : { ...t, length: Math.min(t.length, reach + BAND_TAIL) };
}
/** The growing part at progress u (0..1 of start -> judged moment). */
export function telegraphFill(t, squadZ, u) {
  return { ...t, radius: (t.radius ?? 0) * u, length: (bandReach(t, squadZ) ?? t.length ?? 0) * u };
}
/** The moment damage lands: a delayed area is judged after its warning resolves. */
export const judgedAt = t => Math.max(t.at, t.judgeAt ?? t.at);
