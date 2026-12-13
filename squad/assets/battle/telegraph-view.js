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
